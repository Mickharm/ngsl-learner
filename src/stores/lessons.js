import { defineStore } from 'pinia'
import { ref, shallowRef, computed, watch } from 'vue'
import { supabase, isOnline } from '@/lib/supabase'
import { idbGet, idbPut, idbDelete, STORE } from '@/lib/idb'
import { newCard, schedule, GRADE, isMastered, gradeFromRatio, CONCEPT_SRS } from '@/lib/srs'
import { localDay } from '@/lib/day'
import { noteAnswer, noteShown } from '@/lib/subs'
import { pickUnit, noteTurn } from '@/lib/unitPlan'
import { useAuth } from './auth'
import { useProgress } from './progress'

/**
 * Every lesson unit the learner has done, whatever its kind, and how each sub-rule in it stands.
 *
 * One row per unit in the table grammar_progress (user_id + grammar_id): grammar points are g01…, the basics e01…,
 * word parts p01…, spelling patterns sp01…. They run on the same spaced repetition as the words; the "card" is a
 * rule, and a review of it is a lesson. stores/grammar.js, essentials.js, parts.js and spelling.js each show one
 * kind (lessonKind below).
 *
 * v9: the rows have a copy on the device (`lessons:<uid>`). Until v8 they were read at the start and nowhere kept,
 * and written once without looking whether it had worked: without a connection every lesson looked new, a finished
 * one was gone after a reload, and a read that failed emptied the list. Now a row stays marked `unsent` until the
 * server has it, and goes with every chance there is: the next answer, the connection coming back, the app being
 * put away or opened again.
 *
 * Kept here and not in the outbox of stores/progress.js: a lesson row the server refuses would hold up the words
 * and the day behind it.
 *
 * The tallies per sub-rule (lib/subs.js) stay on this device. A second one asks other questions; nothing is lost. So
 * does whose turn it is, a new unit's or a review's (lib/unitPlan.js): a second device that does not know the last
 * turn opens a new unit where a review was due.
 */

const DAY = 86400000

const fromRow = r => ({
  id: r.grammar_id, state: r.state, ease: r.ease, intervalDays: r.interval_days, stepIndex: r.step_index,
  dueAt: new Date(r.due_at).getTime(), reps: r.reps, lapses: r.lapses, streak: r.streak, correct: r.correct, attempts: r.attempts
})
const toRow = (r, uid) => ({
  user_id: uid, grammar_id: r.id, state: r.state, ease: r.ease, interval_days: r.intervalDays, step_index: r.stepIndex,
  due_at: new Date(r.dueAt).toISOString(), reps: r.reps, lapses: r.lapses, streak: r.streak, correct: r.correct, attempts: r.attempts
})
const blank = id => ({ ...newCard(id), id, correct: 0, attempts: 0 })

export const useLessons = defineStore('lessons', () => {
  const auth = useAuth()
  const progress = useProgress()

  /** unit id → { id, state, ease, intervalDays, dueAt, reps, …, correct, attempts, at?, unsent? }. `at`: last finished on this device */
  const rows = shallowRef(new Map())
  const subs = shallowRef({})
  /** The turns each kind of lesson has taken: { [kind]: [{ id, k, d }] } */
  const turns = shallowRef({})
  /** The rows are this learner's: read from the server, or left here by an earlier read. Before that every lesson looks new. */
  const known = ref(false)
  const reading = ref(false)

  const rowsKey = uid => `lessons:${uid}`
  const subsKey = uid => `subs:${uid}`
  const turnsKey = uid => `lessonTurns:${uid}`
  const oldTurnsKey = uid => `grammarLog:${uid}`   // v7.3–v8: grammar's alone

  // another learner signed in: nothing of the last one stays (only signed out: see stores/progress.js)
  let whose = auth.userId
  watch(() => auth.userId, uid => {
    if (uid && uid !== whose) { rows.value = new Map(); subs.value = {}; turns.value = {}; known.value = false }
    if (uid) whose = uid
  }, { flush: 'sync' })

  function keep () { if (whose) idbPut(STORE.META, [...rows.value.values()], rowsKey(whose)) }

  let reader = null
  /** The copy on this device, then the server's rows with what it does not have yet on top. A read that fails changes nothing. */
  function load () {
    const uid = auth.userId
    if (!uid) return Promise.resolve()
    if (reader?.uid === uid) return reader.done
    reading.value = true
    const mine = { uid }
    mine.done = read(uid).catch(() => {}).finally(() => { if (reader === mine) { reader = null; reading.value = false } })
    reader = mine
    return mine.done
  }
  async function read (uid) {
    if (!known.value) {
      const [kept, tally, took, old] = await Promise.all([rowsKey, subsKey, turnsKey, oldTurnsKey].map(key => idbGet(STORE.META, key(uid))))
      if (auth.userId !== uid) return
      turns.value = { ...(Array.isArray(old) ? { grammar: old } : {}), ...(took && typeof took === 'object' ? took : {}), ...turns.value }
      if (Array.isArray(kept)) { rows.value = new Map([...kept.map(r => [r.id, r]), ...rows.value]); known.value = true }
      if (tally && typeof tally === 'object') subs.value = { ...tally, ...subs.value }
    }
    const { data, error } = await supabase.from('grammar_progress').select('*').eq('user_id', uid).retry(isOnline())
    if (error || auth.userId !== uid) return
    const next = new Map((data || []).map(r => [r.grammar_id, fromRow(r)]))
    for (const [id, r] of rows.value) {
      const theirs = next.get(id)
      // done here and not sent yet — unless another device has done it more often since
      if (r.unsent && !(theirs?.reps > r.reps)) next.set(id, r)
      else if (theirs && r.at && theirs.reps === r.reps) theirs.at = r.at
    }
    rows.value = next
    known.value = true
    keep()
    send()
  }

  let sending = false
  async function send () {
    const uid = auth.userId
    const batch = uid && !sending ? [...rows.value.values()].filter(r => r.unsent) : []
    if (!batch.length) return
    sending = true
    let sent = false
    try {
      const { error } = await supabase.from('grammar_progress').upsert(batch.map(r => toRow(r, uid)), { onConflict: 'user_id,grammar_id' })
      sent = !error && auth.userId === uid
    } catch { /* they stay marked */ }
    sending = false
    if (!sent) return
    const next = new Map(rows.value)
    // (one that was changed while it was under way goes once more)
    for (const r of batch) if (next.get(r.id) === r) next.set(r.id, { ...r, unsent: false })
    rows.value = next
    keep()
    send()
  }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('online', load)
    document.addEventListener('visibilitychange', send)
  }
  // back after a while, or a new day: another device may have done a lesson
  watch(() => progress.refreshing, on => { if (on) load() })

  function put (rec) {
    rows.value = new Map(rows.value).set(rec.id, { ...rec, unsent: true })
    keep()
    send()
  }

  /**
   * A lesson on this unit is finished: `correct` of `total` of its own questions decide when it comes back, on the
   * same four grades as a word. A second sitting on the same day proves nothing about remembering, so it moves the
   * unit no further away; failed, it still comes back tomorrow.
   */
  function submit (id, { correct, total }) {
    const now = Date.now()
    const had = rows.value.get(id)
    const base = had || blank(id)
    const grade = gradeFromRatio(correct, total)
    const again = !!had?.at && localDay(had.at) === localDay(now)
    // (when it was last done is not in the table: no bonus for a unit that was long overdue, on any device)
    const next = again ? { ...base } : schedule({ ...base, lastReviewedAt: null }, grade, now, CONCEPT_SRS)
    if (again && grade === GRADE.AGAIN) next.dueAt = Math.min(base.dueAt, now + DAY)
    put({ ...next, at: now, correct: base.correct + correct, attempts: base.attempts + total })
    return grade
  }

  /**
   * One answer about a unit outside a lesson on it (an earlier weak sub-rule, the paper). It does not reschedule the
   * unit — one question is too little to say so — but it counts, and a miss brings the unit back tomorrow.
   */
  function observe (id, right) {
    const base = rows.value.get(id)
    if (!base) return
    const soon = Date.now() + DAY
    put({ ...base, correct: base.correct + (right ? 1 : 0), attempts: base.attempts + 1, dueAt: right ? base.dueAt : Math.min(base.dueAt, soon) })
  }

  function saveSubs () { if (whose) idbPut(STORE.META, subs.value, subsKey(whose)) }
  /** @param {{ ref:string, key:string, right:boolean, day:string }} a */
  function noteSub (a) { subs.value = noteAnswer(subs.value, a); saveSubs() }
  function noteExample (a) { subs.value = noteShown(subs.value, a); saveSubs() }

  /** The day's lesson of this kind was `id`. */
  function noteLesson (kind, id, isNew) {
    turns.value = { ...turns.value, [kind]: noteTurn(turns.value[kind], { id, isNew, day: progress.dayKey }) }
    if (whose) idbPut(STORE.META, turns.value, turnsKey(whose))
  }

  /** The progress was cleared (SettingsView): nothing here may bring it back. */
  async function forgetAll () {
    rows.value = new Map(); subs.value = {}; turns.value = {}
    if (whose) await Promise.all([rowsKey, subsKey, turnsKey, oldTurnsKey].map(key => idbDelete(STORE.META, key(whose))))
  }

  return { rows, subs, turns, known, reading, load, submit, observe, noteSub, noteExample, noteLesson, forgetAll }
})

/**
 * What a store of one kind of lesson has.
 *
 * @param {Array<{ id:string, title:string }>} units   in the order they are taught
 * @param {string} kind    the kind its open mistakes are kept under (stores/progress.js OPEN_KINDS)
 * @param {{ open?: (unit:object) => boolean }} [o]   which units may come by now
 */
export function lessonKind (units, kind, { open = () => true } = {}) {
  const lessons = useLessons()
  const progress = useProgress()

  const recOf = id => lessons.rows.get(id) || null
  const learned = computed(() => units.filter(u => recOf(u.id)))
  const available = computed(() => units.filter(open))
  /** Due, the one waiting longest first. */
  const dueList = computed(() => available.value
    .filter(u => recOf(u.id)?.dueAt <= progress.now)
    .sort((a, b) => recOf(a.id).dueAt - recOf(b.id).dueAt))
  /** The next one never opened, in study order. */
  const nextNew = computed(() => available.value.find(u => !recOf(u.id)) || null)
  /** A new unit and a review in turn; the review is the weakest one due (lib/unitPlan.js says why). */
  const accuracy = id => { const r = recOf(id); return r?.attempts ? r.correct / r.attempts : 1 }
  const todayUnit = computed(() => pickUnit({ due: dueList.value, next: nextNew.value, log: lessons.turns[kind], accuracy }))
  const stats = computed(() => {
    const recs = learned.value.map(u => recOf(u.id))
    const sum = k => recs.reduce((a, r) => a + r[k], 0)
    const attempts = sum('attempts')
    return {
      total: units.length, started: recs.length, mastered: recs.filter(isMastered).length,
      correct: sum('correct'), attempts, accuracy: attempts ? sum('correct') / attempts : null
    }
  })

  /**
   * `slot`: this was the day's lesson, it takes a turn. A unit practised again from 錯題本 or 課程 is graded all the
   * same but takes none: it would otherwise count as the review, and the weakest unit would lose its turn to a new one.
   */
  function submit (id, { correct, total, slot = true }) {
    const unit = units.find(u => u.id === id)
    if (!unit || !total) return null
    const isNew = !recOf(id)
    const grade = lessons.submit(id, { correct, total })
    if (slot) lessons.noteLesson(kind, id, isNew)
    if (grade === GRADE.AGAIN) progress.logError(kind, id, { correct, total, title: unit.title })
    else progress.resolveErrorsFor(kind, id)   // passed since: no longer an open mistake
    return grade
  }

  return { all: units, recOf, learned, available, dueList, nextNew, todayUnit, stats, submit, observe: lessons.observe }
}
