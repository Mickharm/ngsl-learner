import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import GRAMMAR, { GRAMMAR_BY_ID } from '@/data/grammar'
import { newCard, schedule, GRADE, STATE, isMastered, gradeFromRatio, CONCEPT_SRS } from '@/lib/srs'
import { pickGrammar, noteSlot } from '@/lib/grammarPlan'
import { idbGet, idbPut, STORE } from '@/lib/idb'
import { useAuth } from './auth'
import { useProgress } from './progress'

/**
 * Grammar points run on the same SRS engine as vocabulary, but the "card" is a
 * concept rather than a word, and a review means re-doing its drills. A point
 * is only introduced once the learner's vocabulary has reached its band, so
 * grammar never runs ahead of the words needed to practise it.
 */

const BAND_GATE = { B1: 0, B2: 400, B3: 1100 }

export const useGrammar = defineStore('grammar', () => {
  const auth = useAuth()
  const progress = useProgress()

  const rows = ref(new Map())    // grammarId -> record
  const loaded = ref(false)
  /**
   * v7.3: the slots taken so far (lib/grammarPlan.js) — this learner, this
   * device, like the confusion and 應答 records. Not in the settings row: that
   * row is written whole, and a routine write from a phone that last read it
   * days ago would put back old settings over newer ones. A second device
   * that does not know the last turn opens a new point where a review was
   * due; nothing is lost by that.
   */
  const slotLog = ref([])
  const logKey = () => `grammarLog:${auth.userId}`

  async function load () {
    slotLog.value = []
    if (!auth.userId) { loaded.value = true; return }
    try { const saved = await idbGet(STORE.META, logKey()); if (Array.isArray(saved)) slotLog.value = saved } catch { /* no store: an empty log */ }
    // The essentials store shares this table; ids are g01… vs e01… so each
    // side filters by its own prefix rather than needing a second table.
    const { data } = await supabase
      .from('grammar_progress').select('*')
      .eq('user_id', auth.userId)
      .like('grammar_id', 'g%')
    const next = new Map()
    for (const r of data || []) {
      next.set(r.grammar_id, {
        grammarId: r.grammar_id,
        state: r.state,
        ease: r.ease,
        intervalDays: r.interval_days,
        stepIndex: r.step_index,
        dueAt: new Date(r.due_at).getTime(),
        reps: r.reps,
        lapses: r.lapses,
        streak: r.streak,
        correct: r.correct,
        attempts: r.attempts,
        lastReviewedAt: null,
        introducedAt: null,
        wordId: r.grammar_id
      })
    }
    rows.value = next
    loaded.value = true
  }

  async function persist (rec) {
    if (!auth.userId) return
    await supabase.from('grammar_progress').upsert({
      user_id: auth.userId,
      grammar_id: rec.grammarId,
      state: rec.state,
      ease: rec.ease,
      interval_days: rec.intervalDays,
      step_index: rec.stepIndex,
      due_at: new Date(rec.dueAt).toISOString(),
      reps: rec.reps,
      lapses: rec.lapses,
      streak: rec.streak,
      correct: rec.correct,
      attempts: rec.attempts
    }, { onConflict: 'user_id,grammar_id' }).then(() => {}, () => {})
  }

  function recOf (id) { return rows.value.get(id) || null }

  /** Grammar points whose band the learner's vocabulary has reached. */
  const available = computed(() => {
    const seen = progress.stats.seen
    return GRAMMAR.filter(g => seen >= (BAND_GATE[g.band] ?? 0))
  })

  const dueList = computed(() => {
    const now = progress.now
    return available.value
      .filter(g => {
        const r = rows.value.get(g.id)
        return r && r.dueAt <= now
      })
      .sort((a, b) => rows.value.get(a.id).dueAt - rows.value.get(b.id).dueAt)
  })

  /** The next unseen point in study order. */
  const nextNew = computed(() => available.value.find(g => !rows.value.has(g.id)) || null)

  /**
   * What today's grammar slot should be.
   *
   * There is exactly one slot and it runs every other day, so "due reviews
   * always win" starves the syllabus: point 1 comes back, wins the slot, gets
   * rescheduled, comes back again — and points 2-30 never open. v7.3: "a new
   * point unless two are due" starved it just the same (two were always due);
   * the slot now alternates new and review, and the review is the weakest due
   * point (lib/grammarPlan.js).
   */
  const accuracyOf = id => { const r = rows.value.get(id); return r?.attempts ? r.correct / r.attempts : 1 }
  const todayPoint = computed(() => pickGrammar({
    due: dueList.value, next: nextNew.value, log: slotLog.value, accuracy: accuracyOf
  }))

  const stats = computed(() => {
    let started = 0, mastered = 0, correct = 0, attempts = 0
    for (const r of rows.value.values()) {
      started++
      if (isMastered(r)) mastered++
      correct += r.correct
      attempts += r.attempts
    }
    return { total: GRAMMAR.length, started, mastered, correct, attempts, accuracy: attempts ? correct / attempts : null }
  })

  /**
   * Record a completed drill set. `ratio` is the share answered correctly,
   * which maps onto the same four-grade scale the vocabulary cards use.
   * `slot` (v7.3): this was the day's grammar slot — it takes a turn in the
   * alternation. A point practised again from the notebook or the course list
   * is graded all the same but takes no turn: it would otherwise count as the
   * review, and the weakest point would lose its turn to a new one.
   */
  function submit (grammarId, { correct, total, slot = true }) {
    const g = GRAMMAR_BY_ID[grammarId]
    if (!g) return null

    const grade = gradeFromRatio(correct, total)

    const isNew = !rows.value.has(grammarId)
    const base = rows.value.get(grammarId) || { ...newCard(grammarId), grammarId, correct: 0, attempts: 0 }
    const scheduled = schedule(base, grade, Date.now(), CONCEPT_SRS)
    const rec = {
      ...scheduled,
      grammarId,
      correct: base.correct + correct,
      attempts: base.attempts + total
    }

    const next = new Map(rows.value)
    next.set(grammarId, rec)
    rows.value = next
    persist(rec)
    // whose turn the next slot is (todayPoint)
    if (slot) {
      slotLog.value = noteSlot(slotLog.value, { id: grammarId, isNew, day: progress.dayKey })
      if (auth.userId) idbPut(STORE.META, JSON.parse(JSON.stringify(slotLog.value)), logKey())
    }

    progress.bumpDay({ grammar_correct: correct, grammar_total: total })
    if (grade === GRADE.AGAIN) progress.logError('grammar', grammarId, { correct, total })
    else progress.resolveErrorsFor('grammar', grammarId)  // passed since: no longer an open mistake

    return { rec, grade }
  }

  /**
   * A single answer about a point that was NOT today's point — it came up in
   * the interleaved round. It does not reschedule the point (one item is too
   * little evidence for that), but it counts toward the point's accuracy, and
   * a miss pulls the point back to tomorrow if it was due later: mixing it up
   * with another rule is exactly the signal the mixed round exists to find.
   */
  function observe (grammarId, correct) {
    const base = rows.value.get(grammarId)
    if (!base) return
    const now = Date.now()
    const rec = { ...base, correct: base.correct + (correct ? 1 : 0), attempts: base.attempts + 1 }
    if (!correct && rec.dueAt > now + 86400000) rec.dueAt = now + 86400000
    const next = new Map(rows.value)
    next.set(grammarId, rec)
    rows.value = next
    persist(rec)
    progress.bumpDay({ grammar_correct: correct ? 1 : 0, grammar_total: 1 })
  }

  /** Points already met, in syllabus order — the pool for the mixed round. */
  const learned = computed(() => GRAMMAR.filter(g => rows.value.has(g.id)))

  /** pointId → share of answers wrong (0..1); unknown points count as 0. */
  const weakness = computed(() => {
    const out = {}
    for (const [id, r] of rows.value) out[id] = r.attempts ? 1 - r.correct / r.attempts : 0
    return out
  })

  return { rows, loaded, load, recOf, available, dueList, nextNew, todayPoint, stats, submit, observe, learned, weakness, all: GRAMMAR, STATE }
})
