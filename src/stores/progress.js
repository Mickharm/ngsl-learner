import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { supabase, isOnline } from '@/lib/supabase'
import { idbGetAll, idbPutMany, idbPut, idbGet, idbDelete, idbClear, STORE } from '@/lib/idb'
import { newCard, GRADE, STATE } from '@/lib/srs'
import {
  scheduleWord, migrateLegacy, isMasteredV2, retrievabilityV2, dueSoonest,
  ladderOf, isV2, easeToDifficulty, V2_BASE, reviewedToday
} from '@/lib/wordsrs'
import { measuredRetention } from '@/lib/pacing'
import { placementStamps, metForStage } from '@/lib/lane'
import { stockDue, inPile } from '@/lib/inventory'
import { recordConfusion, topConfusions, settleConfusion, pruneConfusions, contrastRound, isRealConfusion } from '@/lib/confusion'
import { recordPart2, missedPart2 } from '@/lib/part2'
import { mergeDayRow, rebaseDayRow, floorRow, isBehind } from '@/lib/dayRow'
import { localDay, dayEnd } from '@/lib/day'
import { daysWith, historyFrom, needsAnchor, pointsOf } from '@/lib/round'
import PART2 from '@/data/part2'
import { useWords } from './words'
import { STAGE_SIZE, STAGE_UNLOCK_RATIO } from '@/config'
import AFFIX from '@/data/affix.json'
const AFFIX_FAMILIES = AFFIX.families
import { useAuth } from './auth'
import { useSettings } from './settings'

/* ---------- date helpers (all in the learner's local day) ---------- */
export const todayKey = (d = new Date()) => localDay(d)
function daysBetween (aKey, bKey) {
  return Math.round((new Date(bKey + 'T00:00:00') - new Date(aKey + 'T00:00:00')) / 86400000)
}

/* ---------- row <-> card mapping ---------- */
function rowToCard (r) {
  return {
    wordId: r.word_id,
    state: r.state,
    ease: r.ease,
    intervalDays: r.interval_days,
    stepIndex: r.step_index,
    dueAt: new Date(r.due_at).getTime(),
    reps: r.reps,
    lapses: r.lapses,
    streak: r.streak,
    lastGrade: r.last_grade,
    lastReviewedAt: r.last_reviewed_at ? new Date(r.last_reviewed_at).getTime() : null,
    introducedAt: r.introduced_at ? new Date(r.introduced_at).getTime() : null
  }
}
function cardToRow (c, userId) {
  return {
    user_id: userId,
    word_id: c.wordId,
    state: c.state,
    ease: c.ease,
    interval_days: c.intervalDays,
    step_index: c.stepIndex,
    due_at: new Date(c.dueAt).toISOString(),
    reps: c.reps,
    lapses: c.lapses,
    streak: c.streak,
    last_grade: c.lastGrade,
    last_reviewed_at: c.lastReviewedAt ? new Date(c.lastReviewedAt).toISOString() : null,
    introduced_at: c.introducedAt ? new Date(c.introducedAt).toISOString() : null
  }
}

/**
 * The kinds of error_log row the notebook reads (open rows). Anything else is
 * a detail row (logDetail) and is never loaded as an open mistake.
 */
const OPEN_KINDS = Object.freeze(['word', 'cloze', 'listen', 'grammar', 'article', 'write', 'parts', 'essential', 'spelling'])

export const useProgress = defineStore('progress', () => {
  const auth = useAuth()
  const wordStore = useWords()
  const settings = useSettings()

  /** wordId -> card */
  const cards = ref(new Map())
  const today = ref(blankDay(todayKey()))
  const history = ref([])          // daily_log rows since historyFrom(): the points of a round are summed from them
  const errors = ref([])           // open error_log rows
  const loaded = ref(false)
  const syncing = ref(false)
  /**
   * v9: the points of the first day, as long as the round has no anchor (lib/round.js): { day, points }, or null. A
   * first start without a connection cannot write one, and what is practised then is not to be taken for v8's.
   */
  const early = ref(null)

  /**
   * The clock the due lists run on.
   *
   * `Date.now()` inside a computed is read once and cached until some other
   * dependency changes. A home-screen app is not reloaded for days, so the
   * morning after, "what is due" was still last night's answer — usually
   * nothing — and the review phase showed as empty until the first new word
   * was graded and invalidated the cache by accident. Everything that asks
   * "is it due / what day is it" reads this ref instead; it ticks every
   * minute and whenever the app comes back to the foreground.
   */
  const now = ref(Date.now())
  const dayKey = computed(() => todayKey(new Date(now.value)))
  function tick () { now.value = Date.now() }

  /** Graded reviews of the last 30 days: what retention is measured on. */
  const reviews = ref([])
  /**
   * v7: every word / listening miss of the last 30 days, resolved or not —
   * what the notebook's diagnosis counts by cause (lib/explain.js). `errors`
   * holds only the open ones, and a miss that has since been put right is
   * still evidence of what kind of mistake the learner makes.
   */
  const missLog = ref([])
  /** target|chosen → { n, last, clean } (lib/confusion.js); this device, this learner. */
  const confusions = ref({})
  /** 應答聽力 record: item id → { right, wrong, last, lastRight } */
  const part2Log = ref({})

  /**
   * Mutations that could not reach Supabase yet. Every item carries the id of
   * the learner who made it (`uid`): the login screen is a profile picker, so
   * one device serves several accounts, and before v6.1 a queue left by one
   * learner (offline, or signed out within a second of answering) was flushed
   * under whoever signed in next.
   */
  let outbox = []
  let flushTimer = null
  const mine = i => !i.uid || i.uid === auth.userId

  // `loaded` means "loaded for the learner who is signed in". The moment that
  // changes, what is in memory is someone else's deck: nothing may plan a day
  // from it (session.js fixes the day's pace on `loaded`), and v9: it goes at
  // once — with a slow network a lesson opens before their own has been read.
  // (Not when somebody is only signed out: a session renewed silently in the
  // middle of a lesson does that, and it is the same learner a moment later.)
  let whose = auth.userId
  watch(() => auth.userId, uid => {
    loaded.value = false
    if (uid && whose && uid !== whose) forget()
    if (uid) whose = uid
  }, { flush: 'sync' })

  function blankDay (day) {
    return {
      day,
      new_count: 0,
      review_count: 0,
      correct_count: 0,
      total_count: 0,
      grammar_correct: 0,
      grammar_total: 0,
      article_done: false,
      article_correct: 0,
      article_total: 0,
      seconds: 0,
      completed: false
    }
  }

  /*
   * Today's row (daily_log) — v7.0.5.
   *
   * The row is written whole (upsert), so whatever is written must already
   * contain what the server has. Until 7.0.5 the outbox held only a marker
   * ("today changed") and the counts lived in memory: a page that reloaded
   * with the marker still queued skipped reading the server's row and then
   * wrote its own blank one over it — the day's answers back to 0. A reload
   * right after an answer was enough (and every update reloaded the page in
   * the middle of a lesson). Now:
   *
   *   · `dayKnown`: today.value is built on the server's row for the day;
   *   · counts added and fields set before that row was read are kept apart
   *     (`dayAdds`, `daySets`) and put on top of it when it arrives;
   *   · the queued item carries all of it, so a reload starts where the page
   *     stopped;
   *   · nothing is written for a day whose row has not been read.
   *
   * v9: points are counted from these rows, so
   *   · the row is read again before every write, and what this device added
   *     since it last saw it (`dayBase`) goes on top (lib/dayRow.js
   *     rebaseDayRow): the last of two devices to write used to win;
   *   · today's row and the ones before it are also kept on this device
   *     (keepToday, keepHistory): a start without a connection used to know
   *     none, and a paper finished then would have closed the day at zero.
   *     What is shown from the copy is not `known`: only what is added to it
   *     is sent;
   *   · counts only grow. A tab of v8 left open somewhere writes the day whole,
   *     with its own few, every ten seconds: the larger ones that this device
   *     has seen (`dayBase`, known or not) are kept, and put back.
   */
  const dayKnown = ref(false)
  let dayBase = null
  let dayAdds = {}
  let daySets = {}
  /**
   * What goes to IndexedDB must be plain data. A ref's value is a reactive
   * proxy, and so is every nested object read through it (so `{ ...ledger }`
   * is a plain shell around proxies); a proxy cannot be structured-cloned and
   * the write fails without a sound. What is kept here is small: copy it.
   */
  const plain = v => JSON.parse(JSON.stringify(v))
  function keepToday () { if (auth.userId) idbPut(STORE.META, plain(today.value), `today:${auth.userId}`) }
  function keepHistory () { if (auth.userId) idbPut(STORE.META, plain(history.value), `history:${auth.userId}`) }
  function freshDay (day = todayKey()) {
    // midnight with the app open: yesterday counts for the round before the server has been asked again
    if (today.value.day < day) { history.value = [...daysWith(history.value, today.value).values()]; keepHistory() }
    today.value = blankDay(day)
    dayKnown.value = false; dayBase = null; dayAdds = {}; daySets = {}
  }
  /** Nothing of the last learner stays in memory — nor goes into the next one's copies. */
  function forget () {
    cards.value = new Map()
    today.value = blankDay(todayKey())
    dayKnown.value = false; dayBase = null; dayAdds = {}; daySets = {}
    history.value = []
    early.value = null
    errors.value = []
    missLog.value = []
    reviews.value = []
  }
  function rollDay () { if (today.value.day !== todayKey()) freshDay() }
  const queuedDays = day => outbox.filter(i => mine(i) && i.kind === 'day' && i.day === day)
  /** A queued day on top of the server's row of it (lib/dayRow.js). */
  const onTop = (server, item) => (item.known && item.row
    ? rebaseDayRow(server, { mine: item.row, base: item.base, sent: queuedDays(item.day).map(i => i.wrote).filter(Boolean) }, item.day, blankDay)
    : mergeDayRow(floorRow(server, item.base), item, item.day, blankDay))
  /**
   * `row` is what the server has for today now: what this device adds is counted from it — in the queue as well,
   * whose newest item is what a reload starts from.
   */
  function countFrom (row) {
    dayKnown.value = true; dayBase = { ...row }; dayAdds = {}; daySets = {}
    const last = queuedDays(row.day).at(-1)
    if (last) Object.assign(last, { known: true, base: dayBase, row: { ...today.value }, adds: {}, sets: {} })
  }
  /** The server's row with this device's unsent changes on top. */
  function adoptDay (server) {
    const day = today.value.day; const seen = dayBase
    today.value = onTop(server, { day, known: dayKnown.value, row: today.value, base: seen, adds: dayAdds, sets: daySets })
    countFrom({ ...blankDay(day), ...(floorRow(server, seen) || {}) })
    if (queuedDays(day).length) idbPut(STORE.META, outbox, 'outbox')
    else if (isBehind(server, seen)) queueDay()
    keepToday()
  }
  function restoreDay (q) {
    today.value = { ...blankDay(q.day), ...(q.row || {}) }
    dayKnown.value = !!q.known
    dayBase = q.base || null
    dayAdds = { ...(q.adds || {}) }
    daySets = { ...(q.sets || {}) }
  }
  function queueDay () {
    keepToday()
    enqueue({ kind: 'day', day: today.value.day, known: dayKnown.value, base: dayBase, row: { ...today.value }, adds: { ...dayAdds }, sets: { ...daySets } })
  }
  /**
   * Rows of earlier days as they will be once the queue is sent (answers given offline before midnight).
   * `kept`: these are not the server's, but this device's own copies, and what is queued is in them already.
   */
  function withQueuedDays (rows, { kept = false } = {}) {
    const newest = new Map()
    for (const i of outbox) if (mine(i) && i.kind === 'day' && i.day && i.day !== todayKey()) newest.set(i.day, i)
    let out = rows
    for (const [day, i] of newest) {
      const row = rows.find(r => r.day === day)
      out = [...daysWith(out, kept && i.row ? floorRow(i.row, row) : onTop(row, i)).values()]
    }
    return out
  }

  /* ------------------------------------------------------------------ *
   * load
   * ------------------------------------------------------------------ */
  async function load () {
    // The card mirror and the queue belong to whoever used this device last.
    // If that is someone else, their mirror is not this learner's deck (it is
    // rebuilt from the server below) and their queued writes stay queued,
    // tagged, until they sign in again.
    const owner = await idbGet(STORE.META, 'owner')
    const sameOwner = !owner || !auth.userId || owner === auth.userId
    const cached = sameOwner ? await idbGetAll(STORE.CARDS) : []
    cards.value = new Map(cached.map(c => [c.wordId, migrateLegacy(c)]))
    if (!sameOwner) {
      forget()
      await idbClear(STORE.CARDS)
    }
    // The queue is read from disk once. On a refresh the copy in memory is
    // the newer one: enqueue() does not wait for its own write to land.
    // (After the other learner's day has been cleared: before it, the answers
    // this learner still had in the queue for today were cleared with it.)
    if (!loaded.value) {
      const savedOutbox = await idbGet(STORE.META, 'outbox')
      outbox = Array.isArray(savedOutbox) ? savedOutbox.map(i => (i.uid ? i : { ...i, uid: owner || auth.userId || null })) : []
      // the last day practised on this device: today, or the newest of the days before it
      const left = auth.userId ? await idbGet(STORE.META, `today:${auth.userId}`) : null
      if (auth.userId) {
        const rows = await idbGet(STORE.META, `history:${auth.userId}`)
        history.value = withQueuedDays([...daysWith(Array.isArray(rows) ? rows : [], left?.day < todayKey() ? left : null).values()], { kept: true })
        early.value = (await idbGet(STORE.META, `early:${auth.userId}`)) || null
      }
      // today's row as this device left it — before any network, so a launch
      // with no connection starts from it too (v7.0.5)
      const q = [...outbox].reverse().find(i => mine(i) && i.kind === 'day' && i.day === todayKey() && i.row)
      if (q) restoreDay(q)
      else if (left?.day === todayKey()) restoreDay({ day: left.day, row: left, base: left })
    }
    if (auth.userId) {
      await idbPut(STORE.META, auth.userId, 'owner')
      confusions.value = pruneConfusions((await idbGet(STORE.META, `confusions:${auth.userId}`)) || {})
      part2Log.value = (await idbGet(STORE.META, `part2:${auth.userId}`)) || {}
    }
    tick()

    if (!auth.userId) { loaded.value = true; return }

    try {
      const rows = []
      let from = 0
      const page = 1000
      for (;;) {
        const { data, error } = await supabase
          .from('card_progress')
          .select('*')
          .eq('user_id', auth.userId)
          .order('word_id')
          .range(from, from + page - 1)
          .retry(isOnline())   // without a connection: the device's copy at once
        if (error) throw error
        if (!data?.length) break
        rows.push(...data)
        if (data.length < page) break
        from += page
      }
      const next = new Map()
      // Legacy SM-2 rows are converted in memory; they are written back in v2
      // form the next time each word is answered, so there is nothing to run
      // on the database before this version goes live.
      for (const r of rows) next.set(r.word_id, migrateLegacy(rowToCard(r)))
      // Anything still queued locally is newer than what the server returned.
      for (const q of outbox.filter(mine)) {
        if (q.kind === 'card') next.set(q.card.wordId, migrateLegacy(q.card))
        else if (q.kind === 'card-delete') next.delete(q.wordId)
      }
      cards.value = next
      await idbClear(STORE.CARDS)
      await idbPutMany(STORE.CARDS, [...next.values()])

      // today's row: the server's, with this device's unsent counts on top
      // (restored above); with nothing unsent, simply the server's
      await loadDay()
      await loadHistory()
      await loadErrors()
      await loadReviews()
      flush()
    } catch { /* offline: run from the local mirror */ }
    tick()
    loaded.value = true
  }

  /**
   * Bring the stores up to date without a page reload: the day has changed,
   * or the app was in the background long enough that another device may
   * have been used. Same merge as load() — the server's rows, then whatever
   * is still queued here on top.
   */
  let refresher = null
  /** v9: the day is not fixed while this runs (stores/session.js): another device may have practised already. */
  const refreshing = ref(false)
  function refresh () {
    if (!auth.userId || !loaded.value) return Promise.resolve()
    if (refresher) return refresher
    refreshing.value = true
    refresher = (async () => {
      try { await flush(); await load() } finally { refresher = null; refreshing.value = false }
    })()
    return refresher
  }

  let hiddenAt = 0
  const AWAY_MS = 5 * 60_000
  async function wake () {
    // going to the background is when iOS may end the page: send what is queued
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') { hiddenAt = Date.now(); flush(); return }
    const away = hiddenAt ? Date.now() - hiddenAt : 0
    hiddenAt = 0
    const dayChanged = todayKey() !== today.value.day
    tick()
    if (dayChanged) freshDay()
    if (dayChanged || away > AWAY_MS) await refresh()
  }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    setInterval(() => {
      const before = dayKey.value
      tick()
      // midnight passed with the app open on screen
      if (dayKey.value !== before) wake()
    }, 60_000)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('pageshow', e => { if (e.persisted) wake() })
  }

  async function loadReviews (days = 30) {
    if (!auth.userId) return
    const since = new Date(Date.now() - days * 86400000).toISOString()
    const { data } = await supabase
      // v7.3.1: elapsed_ms too — how long this learner's reviews take is what the home screen's minutes are counted from (lib/minutes.js)
      .from('review_log').select('word_id, grade, mode, elapsed_ms, reviewed_at')
      .eq('user_id', auth.userId)
      .gte('reviewed_at', since)
      .order('reviewed_at', { ascending: false })
      .limit(4000)
    const server = data || []
    // rows still in the queue are not on the server yet
    const pending = outbox.filter(i => mine(i) && i.kind === 'review').map(i => i.row)
    reviews.value = [...pending, ...server]
  }

  /** Read today's row and put this device's unsent changes on top. False when it could not be read. */
  async function loadDay () {
    const uid = auth.userId
    if (!uid) return false
    rollDay()
    const key = today.value.day
    const { data, error } = await supabase
      .from('daily_log').select('*')
      .eq('user_id', uid).eq('day', key).maybeSingle()
    // offline or refused: keep what is here (it used to be replaced by a blank day)
    if (error || today.value.day !== key || auth.userId !== uid) return false
    adoptDay(data)
    return true
  }

  let historySince = ''
  async function loadHistory () {
    const uid = auth.userId
    if (!uid) return
    // v9: 120 days, or as far back as the round goes (lib/round.js): it may take half a year
    const from = historyFrom(settings.state.rounds)
    const { data, error } = await supabase
      .from('daily_log').select('*')
      .eq('user_id', uid)
      .gte('day', from)
      .order('day')
    // a failed request keeps what is here (it used to empty it)
    if (error || auth.userId !== uid) return
    // (an earlier day of which the server has less than it had: see above)
    const kept = new Map(history.value.map(r => [r.day, r]))
    history.value = withQueuedDays(data || []).map(r => floorRow(r, kept.get(r.day)))
    for (const r of data || []) {
      const was = kept.get(r.day)
      if (r.day < todayKey() && isBehind(r, was) && !queuedDays(r.day).length) enqueue({ kind: 'day', day: r.day, known: true, base: plain(was), row: plain(was), adds: {}, sets: {} })
    }
    historySince = from
    keepHistory()
  }
  // the settings came in after the rows, with a last paper from before them
  watch(() => historyFrom(settings.state.rounds, now.value), from => { if (loaded.value && historySince && from < historySince) loadHistory() })

  async function loadErrors () {
    if (!auth.userId) return
    const { data } = await supabase
      .from('error_log').select('*')
      .eq('user_id', auth.userId)
      .in('kind', OPEN_KINDS)
      .is('resolved_at', null)
      .order('created_at', { ascending: false })
      .limit(300)
    const rows = data || []
    // Listening misses from before they could be acted on: keep the newest
    // 30 words' worth and close the rest, so they stop crowding the window.
    const keep = new Set()
    const stale = []
    for (const e of rows) {
      if (e.kind !== 'listen') continue
      if (keep.size < 30 || keep.has(e.ref_id)) keep.add(e.ref_id)
      else stale.push(e.id)
    }
    if (stale.length) {
      supabase.from('error_log').update({ resolved_at: new Date().toISOString() }).in('id', stale).then(() => {}, () => {})
    }
    const gone = new Set(stale)
    // rows queued here and not yet on the server are still open mistakes
    const onServer = new Set(rows.map(e => `${e.kind}|${e.ref_id}|${Date.parse(e.created_at)}`))
    const pending = errors.value.filter(e =>
      String(e.id).startsWith('local-') && !onServer.has(`${e.kind}|${e.ref_id}|${Date.parse(e.created_at)}`))
    errors.value = [...pending, ...rows.filter(e => !gone.has(e.id))]

    // the 30-day picture, for the diagnosis (best effort: the page works without it)
    try {
      const since = new Date(Date.now() - 30 * 86400000).toISOString()
      const { data: hist } = await supabase
        .from('error_log').select('kind, ref_id, payload, created_at')
        .eq('user_id', auth.userId).in('kind', ['word', 'listen'])
        .gte('created_at', since).order('created_at', { ascending: false }).limit(800)
      const seen = new Set((hist || []).map(e => `${e.kind}|${e.ref_id}|${Date.parse(e.created_at)}`))
      const local = missLog.value.filter(e => e.local && !seen.has(`${e.kind}|${e.ref_id}|${Date.parse(e.created_at)}`))
      missLog.value = [...local, ...(hist || [])]
    } catch { /* offline */ }
  }

  /* ------------------------------------------------------------------ *
   * outbox — every write goes through here so offline never loses data
   * ------------------------------------------------------------------ */
  function enqueue (item) {
    outbox.push({ ...item, uid: auth.userId || null })
    idbPut(STORE.META, outbox, 'outbox')
    clearTimeout(flushTimer)
    flushTimer = setTimeout(flush, 900)
  }

  /** The flush in flight: a second caller (the reload before an update) waits for it rather than for nothing. */
  let flushing = null
  function flush () {
    if (syncing.value) return flushing || Promise.resolve()
    if (!auth.userId || !outbox.length) return Promise.resolve()
    // only this learner's writes; anyone else's wait for them to sign in
    const batch = outbox.filter(mine)
    if (!batch.length) return Promise.resolve()
    syncing.value = true
    flushing = send(batch).finally(() => { flushing = null })
    return flushing
  }

  async function settle (items) {
    if (!items.length) return
    const sent = new Set(items)
    outbox = outbox.filter(i => !sent.has(i))
    await idbPut(STORE.META, outbox, 'outbox')
  }

  async function send (batch) {
    const uid = auth.userId
    try {
      const cardRows = batch.filter(i => i.kind === 'card').map(i => cardToRow(i.card, auth.userId))
      const logRows = batch.filter(i => i.kind === 'review').map(i => ({ ...i.row, user_id: auth.userId }))
      const errRows = batch.filter(i => i.kind === 'error').map(i => ({ ...i.row, user_id: auth.userId }))
      const deletedIds = batch.filter(i => i.kind === 'card-delete').map(i => i.wordId)

      if (deletedIds.length) {
        const { error } = await supabase.from('card_progress')
          .delete().eq('user_id', auth.userId).in('word_id', deletedIds)
        if (error) throw error
      }

      if (cardRows.length) {
        // Keep only the latest row per word — upsert cannot take duplicates.
        const byWord = new Map()
        for (const r of cardRows) byWord.set(r.word_id, r)
        const { error } = await supabase.from('card_progress')
          .upsert([...byWord.values()], { onConflict: 'user_id,word_id' })
        if (error) throw error
      }
      // v7.3: each kind comes off the queue as soon as its own rows are in. They used to be settled
      // together after all three inserts, so an error_log insert that failed sent the review_log rows
      // of the same batch again on every retry (duplicate reviews in the statistics).
      await settle(batch.filter(i => i.kind === 'card' || i.kind === 'card-delete'))
      if (logRows.length) {
        const { error } = await supabase.from('review_log').insert(logRows)
        if (error) throw error
      }
      await settle(batch.filter(i => i.kind === 'review'))
      if (errRows.length) {
        const { error } = await supabase.from('error_log').insert(errRows)
        if (error) throw error
      }
      await settle(batch.filter(i => i.kind === 'error'))

      // the newest item of each day; items from before 7.0.5 carry no day (they mean today)
      rollDay()   // midnight may have passed since they were queued: then they are an earlier day's
      const days = new Map()
      for (const i of batch) if (i.kind === 'day') days.set(i.day || today.value.day, i)
      for (const [day, item] of days) {
        // read, then written: another device may have added to the day since (v9)
        let row
        if (day === today.value.day) {
          // what is in memory is the newest — once it has seen the server's row
          if (!(await loadDay()) || today.value.day !== day || auth.userId !== uid) throw new Error('daily_log: today not read yet')
          row = { ...today.value }
        } else {
          // an earlier day's answers (offline at midnight)
          const { data, error } = await supabase.from('daily_log').select('*')
            .eq('user_id', uid).eq('day', day).maybeSingle()
          if (error) throw error
          row = onTop(data, item)
          Object.assign(item, { known: true, base: { ...blankDay(day), ...(data || {}) }, row, adds: {}, sets: {} })
        }
        // should the answer to the write be lost, the next try sees that this row is there
        item.wrote = { ...row }
        await idbPut(STORE.META, outbox, 'outbox')
        const { error } = await supabase.from('daily_log')
          .upsert({ ...row, user_id: uid }, { onConflict: 'user_id,day' })
        if (error) throw error
        if (day === today.value.day && auth.userId === uid) countFrom(row)
      }

      await settle(batch)
    } catch {
      // Leave the queue intact and retry on the next write or app start.
    } finally {
      syncing.value = false
    }
  }

  /* ------------------------------------------------------------------ *
   * queries
   * ------------------------------------------------------------------ */
  function cardOf (wordId) {
    return cards.value.get(wordId) || null
  }

  const seenIds = computed(() => new Set(cards.value.keys()))

  /** v7.3: the instants a placement test wrote its cards at (lib/lane.js) — those words were not met in a lesson. */
  const placedAt = computed(() => placementStamps(cards.value.values()))

  const dueCards = computed(() => {
    const t = now.value
    return dueSoonest([...cards.value.values()].filter(c => c.dueAt <= t), t)
  })

  /**
   * v9: everything that falls due before midnight, weakest first — what the day's review is fixed from
   * (stores/session.js). "Due now" at a look at eight in the morning leaves out the words due at noon, and
   * somebody who practises at nine in the evening would not be asked them until the next day.
   */
  const dueByTonight = computed(() => {
    const end = dayEnd(dayKey.value)
    return dueSoonest([...cards.value.values()].filter(c => c.dueAt < end), end)
  })

  /** Words held, weakest memory first — what a short listening day is topped up with. */
  const weakestIds = computed(() => {
    const t = now.value
    return [...cards.value.values()]
      .filter(c => c.state !== STATE.NEW)
      .map(c => ({ id: c.wordId, r: retrievabilityV2(c, t) }))
      .sort((a, b) => a.r - b.r)
      .slice(0, 60)
      .map(x => x.id)
  })

  /** Measured retention: the last 30 days for the picture, the last 7 for pacing. */
  const retention30 = computed(() => measuredRetention(reviews.value, { now: now.value, days: 30 }))
  const retention7 = computed(() => measuredRetention(reviews.value, { now: now.value, days: 7 }))

  const learningCards = computed(() =>
    [...cards.value.values()].filter(c => c.state === STATE.LEARNING || c.state === STATE.RELEARNING)
  )

  const stats = computed(() => {
    let mastered = 0, review = 0, learning = 0, lapsedTotal = 0
    for (const c of cards.value.values()) {
      if (isMasteredV2(c)) mastered++
      else if (c.state === STATE.REVIEW) review++
      else learning++
      lapsedTotal += c.lapses
    }
    return { seen: cards.value.size, mastered, review, learning, lapses: lapsedTotal }
  })

  /** The furthest stage the learner has unlocked (0-based). */
  const unlockedStage = computed(() => {
    let stage = 0
    for (;;) {
      const from = stage * STAGE_SIZE + 1
      const to = from + STAGE_SIZE - 1
      let graduated = 0
      for (let id = from; id <= to; id++) {
        const c = cards.value.get(id)
        // Answered at least once after being introduced — a word that was
        // only ever shown does not open the next stage. v7.3: a word missed
        // later still counts as met (lib/lane.js metForStage).
        if (c && metForStage(c, ladderOf(c))) graduated++
      }
      if (graduated / STAGE_SIZE >= STAGE_UNLOCK_RATIO && to < 2801) stage++
      else break
      if (stage > 56) break
    }
    return stage
  })

  /**
   * Next words to introduce. Walks forward from rank 1, skipping anything
   * already seen, and refuses to run more than one stage ahead of what the
   * learner has actually consolidated.
   */
  /**
   * Today's new words: the rank spine, plus words built on stems the learner
   * already holds.
   *
   * Pure rank order put achieve (#745) and achievement (#1998) 1,253 ranks —
   * about 125 days — apart, so the second one arrived as an unrelated word to
   * be memorised from scratch. A derived word whose stem is already known is
   * nearly free to learn and is the single biggest scoring block in TOEIC
   * Part 5, so it is worth taking out of rank order. Capped at a third of the
   * day, because the rank list is still what sets the pace.
   */
  function newCandidates (n, maxRank = 2801) {
    if (n <= 0) return []
    const hardCap = Math.min(2801, maxRank || 2801)
    const limit = Math.min(hardCap, (unlockedStage.value + 1) * STAGE_SIZE + STAGE_SIZE)

    const seen = new Set()
    const eligible = id => id <= hardCap && !cards.value.has(id) && !seen.has(id)

    const derivedCap = Math.min(n, Math.max(1, Math.floor(n / 3)))

    const spine = []
    for (let id = 1; id <= limit && spine.length < n - derivedCap; id++) {
      if (!eligible(id)) continue
      seen.add(id); spine.push(id)
    }

    // Stems already held, plus the ones about to be introduced today.
    const stems = [...new Set([...cards.value.keys(), ...spine])].sort((a, b) => a - b)
    const derived = []
    for (const stem of stems) {
      if (derived.length >= derivedCap) break
      for (const id of AFFIX_FAMILIES[stem] || []) {
        if (derived.length >= derivedCap) break
        if (!eligible(id)) continue
        seen.add(id); derived.push(id)
      }
    }

    const out = [...spine, ...derived]
    // Derivations ran short (early days, or the stems have none) — top up from
    // the rank list so the learner never gets a short day.
    for (let id = 1; id <= limit && out.length < n; id++) {
      if (!eligible(id)) continue
      seen.add(id); out.push(id)
    }
    return out.slice(0, n).sort((a, b) => a - b)
  }

  /**
   * Drop cards the placement test created but the learner never actually
   * studied, so re-taking the test genuinely re-places them.
   *
   * markKnown skips ids already present, so without this a second placement
   * could only ever add words — a frontier set too low the first time stayed
   * too low for ever. Anything with a real review behind it is left alone.
   */
  function clearUntouchedPrefill () {
    const next = new Map()
    const gone = []
    for (const [id, c] of cards.value) {
      // v7.3.1: a card the stock-taking has passed looks untouched in every other field — only its due date
      // moved (stockAnswer). markKnown writes a due date at most 14 days after the introduction; a pass puts
      // it at least 40 days after. A word the learner has just shown they know is not thrown away by a retake.
      const untouched = c.reps <= 1 && c.lapses === 0 && c.streak <= 1 &&
        c.state === STATE.REVIEW && c.lastReviewedAt === c.introducedAt &&
        c.dueAt <= c.introducedAt + 15 * 86400000
      if (untouched) gone.push(id)
      else next.set(id, c)
    }
    if (!gone.length) return 0
    cards.value = next
    for (const id of gone) enqueue({ kind: 'card-delete', wordId: id })
    for (const id of gone) idbDelete(STORE.CARDS, id)
    return gone.length
  }

  /* ------------------------------------------------------------------ *
   * mutations
   * ------------------------------------------------------------------ */
  /**
   * One measured review of a word. `level` is the ladder rung the answer was
   * given at (see lib/wordsrs.js); omitted, the card's own rung is assumed.
   * Call this once per word per sitting — repeats inside a sitting are
   * practice and must not reach the scheduler.
   */
  function gradeCard (wordId, grade, { mode = 'card', elapsedMs = null, level, keepRung = false, hold = false, capDays, cause = '', given = '', confusedWith = null, task = '', sent = '', hinted = false, guessed = false, unknown = false } = {}) {
    const existing = cards.value.get(wordId) || newCard(wordId)
    // The word has had today's review already: this answer is practice. It
    // changes nothing in the schedule and nothing in the day's counts.
    if (reviewedToday(existing)) return existing
    const wasNew = existing.state === STATE.NEW
    // what each screen hands in: lib/wordsrs.js worthOf
    const updated = scheduleWord(existing, grade, Date.now(), { level, keepRung, hold, capDays })

    const next = new Map(cards.value)
    next.set(wordId, updated)
    cards.value = next
    idbPutMany(STORE.CARDS, [updated])

    enqueue({ kind: 'card', card: updated })
    const row = { word_id: wordId, grade, mode, elapsed_ms: elapsedMs, reviewed_at: new Date().toISOString() }
    enqueue({ kind: 'review', row })
    reviews.value = [row, ...reviews.value]

    bumpDay({
      new_count: wasNew ? 1 : 0,
      review_count: wasNew ? 0 : 1,
      total_count: 1,
      // v9: HARD — right, but slow or with a hint — is right (and a point). Through v8 it was counted as wrong,
      // so the share of right answers shown for the days before the update is lower than it really was.
      correct_count: grade >= GRADE.HARD ? 1 : 0
    })

    if (grade === GRADE.AGAIN) {
      // v7: the cause is what the notebook's 診斷 tab counts (lib/explain.js)
      const payload = { mode }
      if (cause) payload.cause = cause
      if (given) payload.given = String(given).slice(0, 40)
      if (confusedWith) payload.other = confusedWith
      // v7.3: what the answer event already knew and the row used to drop — for the analysis between
      // content updates (which kind of task, on which sentence, guessed or hinted, how long it took)
      if (task) payload.task = String(task)
      if (sent) payload.sent = String(sent)
      if (hinted) payload.hinted = 1
      if (guessed) payload.guessed = 1
      if (unknown) payload.unknown = 1
      if (Number.isFinite(elapsedMs)) payload.ms = Math.round(elapsedMs)
      logError('word', String(wordId), payload)
    }
    return updated
  }

  /**
   * v7.3.1 — one answer of the stock-taking (lib/inventory.js, whose head says
   * why this is not gradeCard). `verdict` is stockVerdict()'s.
   *
   *   pass / slow   the word is still there: ONLY its due date moves. No rung,
   *                 no memory strength, no rep, no "reviewed today" — a tap on
   *                 one of four meanings is no proof the word can be spelled.
   *   miss          scheduled as gradeCard schedules a miss, so it joins the
   *                 learning lane — and that is all. It is NOT an open mistake
   *                 (no `word` row): twenty-five a day would push a learner
   *                 past the 300 open rows the notebook loads and crowd out
   *                 her real mistakes, and every later miss of such a word
   *                 would read as "missed again" and ask the tutor at once.
   *                 If the review finds it missed, that miss is logged as usual.
   *
   * Either way NO review_log row and no review counted: sixty of these a day
   * would use up the review cap, read as "retention 90%" to the pace of new
   * words, and fill the week's paper with words nobody is studying. What was
   * answered is kept in a detail row (kind `stock`, born resolved).
   *
   * The caller is not trusted. Nothing is written unless the card is in the
   * pile at this moment and its new due date is a date ahead — so a second
   * call for the same word (a double tap, a re-render, another tab) is a
   * no-op: the first took the card out of the pile; and a call without the
   * pile's size cannot write NaN.
   *
   * @param {number} wordId
   * @param {'pass'|'slow'|'miss'} verdict
   * @param {object} o
   * @param {number} o.pileSize   the pile when the batch was fixed (sizes the spread)
   * @param {number} o.reviewCap  the day's review cap (the same)
   * @param {boolean} [o.unknown] 不認得 rather than a wrong pick: no rung is lost
   * @param {string} [o.given]    what was picked instead
   * @param {number|null} [o.other]  the word whose meaning that was
   * @param {number} [o.ms]       from the word being shown to the answer
   * @returns {object|null} the card as it is now; null when nothing was written
   */
  function stockAnswer (wordId, verdict, { pileSize, reviewCap, unknown = false, given = '', other = null, ms = 0 } = {}) {
    const existing = cards.value.get(wordId)
    const at = Date.now()
    if (!existing || !inPile(existing, at, placedAt.value)) return null
    let updated
    if (verdict === 'miss') {
      updated = scheduleWord(existing, GRADE.AGAIN, at, { level: ladderOf(existing), keepRung: !!unknown })
    } else if (verdict === 'pass' || verdict === 'slow') {
      // today as a number: where in the window a word lands is fixed for the day and different the next (inventory.js unitOf)
      const d = new Date(at)
      const salt = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
      updated = { ...existing, dueAt: stockDue(wordId, verdict, { now: at, since: existing.lastReviewedAt, pileSize, reviewCap, salt }) }
    } else return null
    if (!Number.isFinite(updated.dueAt) || updated.dueAt <= at) return null

    const next = new Map(cards.value)
    next.set(wordId, updated)
    cards.value = next
    idbPutMany(STORE.CARDS, [updated])
    enqueue({ kind: 'card', card: updated })

    // every answer, for the analysis between content updates; for a miss, what was answered instead
    const detail = { v: verdict, ms: Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0 }
    if (verdict === 'miss') {
      if (unknown) detail.unknown = 1
      if (given) detail.given = String(given).slice(0, 40)
      if (other) detail.other = other
    }
    logDetail('stock', String(wordId), detail)
    return updated
  }

  /**
   * Placement test result. A word marked "already known" still enters the
   * rotation — just far out — so a wrong self-assessment surfaces within a
   * fortnight instead of never.
   */
  function markKnown (wordIds, { intervalDays = 12 } = {}) {
    const now = Date.now()
    const next = new Map(cards.value)
    const rows = []
    for (const id of wordIds) {
      if (next.has(id)) continue
      // Written straight as a v2 card on rung 2: a claimed-known word is first
      // checked by recall (picture → English), not by recognition.
      const c = {
        ...newCard(id, now),
        state: STATE.REVIEW,
        intervalDays,
        ease: 4,
        stepIndex: V2_BASE + 2,
        reps: 1,
        streak: 1,
        lastGrade: GRADE.GOOD,
        lastReviewedAt: now,
        introducedAt: now,
        dueAt: now + Math.min(intervalDays, 14) * 86400000
      }
      next.set(id, c)
      rows.push(c)
      enqueue({ kind: 'card', card: c })
    }
    cards.value = next
    idbPutMany(STORE.CARDS, rows)
    return rows.length
  }

  function bumpDay (patch) {
    rollDay()
    const d = { ...today.value }
    for (const [k, v] of Object.entries(patch)) {
      if (typeof v === 'number') {
        d[k] = (d[k] || 0) + v
        if (!dayKnown.value) dayAdds[k] = (dayAdds[k] || 0) + v
      } else {
        d[k] = v
        if (!dayKnown.value) daySets[k] = v
      }
    }
    today.value = d
    const points = pointsOf(patch)
    if (points && auth.userId && needsAnchor(settings.state.rounds) && (early.value?.day || d.day) === d.day) {
      early.value = { day: d.day, points: (early.value?.points || 0) + points }
      idbPut(STORE.META, plain(early.value), `early:${auth.userId}`)
    }
    queueDay()
  }

  function setDay (patch) {
    rollDay()
    today.value = { ...today.value, ...patch }
    if (!dayKnown.value) Object.assign(daySets, patch)
    queueDay()
  }

  function logError (kind, refId, payload = {}) {
    const row = { kind, ref_id: String(refId), payload, created_at: new Date().toISOString() }
    errors.value = [{ ...row, id: `local-${Date.now()}-${Math.random()}` }, ...errors.value]
    if (kind === 'word' || kind === 'listen') missLog.value = [{ ...row, local: true }, ...missLog.value]
    enqueue({ kind: 'error', row })
  }

  /**
   * v7.3 — a detail for the analysis between content updates, not a mistake
   * to work off: which grammar item was missed and what was picked, which
   * Part 2 trap caught the learner. Written ALREADY RESOLVED and kept out of
   * `errors`: the notebook loads the newest 300 open rows, and open rows that
   * nothing ever closes push the real ones out of that window (it happened
   * with listening misses, see listenErrors). The payload is copied to plain
   * values — a reactive object in the outbox makes the whole write fail.
   */
  function logDetail (kind, refId, payload = {}) {
    if (OPEN_KINDS.includes(kind)) return
    let plain = {}
    try { plain = JSON.parse(JSON.stringify(payload)) } catch { return }
    const at = new Date().toISOString()
    enqueue({ kind: 'error', row: { kind, ref_id: String(refId), payload: plain, created_at: at, resolved_at: at } })
  }

  async function resolveError (id) {
    errors.value = errors.value.filter(e => e.id !== id)
    if (!auth.userId || String(id).startsWith('local-')) return
    await supabase.from('error_log').update({ resolved_at: new Date().toISOString() }).eq('id', id)
  }

  /**
   * Words missed by ear, one entry per word (the newest miss), newest first.
   *
   * These rows were written from the first listening release on, and nothing
   * ever read them: the notebook listed word / grammar / reading / talk
   * mistakes only, so a word the learner could read but not hear was logged
   * and never asked again, and the open rows piled up until they pushed the
   * others out of the 300-row window the notebook loads. Now they are a tab
   * of the notebook, they lead the next listening round (lib/listening.js
   * listenTargets), and getting the word right by ear resolves them.
   */
  const listenErrors = computed(() => {
    const seen = new Set()
    const out = []
    for (const e of errors.value) {
      if (e.kind !== 'listen') continue
      const id = Number(e.ref_id)
      if (!Number.isFinite(id) || seen.has(id)) continue
      // a word whose data is not on this device cannot be played back or asked
      if (!wordStore.get(id)?.meanings?.length) continue
      seen.add(id); out.push({ ...e, wordId: id })
    }
    return out
  })

  /** Units (字首字尾 / 基礎知識 / 拼字規律) whose last sitting failed and have not been passed since. */
  const unitErrors = computed(() => {
    const seen = new Set()
    return errors.value.filter(e => {
      if (!['parts', 'essential', 'spelling'].includes(e.kind)) return false
      const k = `${e.kind}:${e.ref_id}`
      if (seen.has(k)) return false
      seen.add(k); return true
    })
  })

  /** Resolve every open row of one kind about one thing. */
  function resolveErrorsFor (kind, refId) {
    const open = errors.value.filter(e => e.kind === kind && String(e.ref_id) === String(refId))
    if (!open.length) return 0
    const ids = open.map(e => e.id)
    errors.value = errors.value.filter(e => !ids.includes(e.id))
    const remote = ids.filter(id => !String(id).startsWith('local-'))
    if (auth.userId && remote.length) {
      supabase.from('error_log').update({ resolved_at: new Date().toISOString() }).in('id', remote).then(() => {}, () => {})
    }
    return open.length
  }
  const clearListenErrors = wordId => resolveErrorsFor('listen', wordId)

  /**
   * Words that are currently weak.
   *
   * Two signals feed this, and using only one of them was a bug: `lapses` is
   * incremented only when a card fails from the REVIEW state, so pressing
   * 忘記 on a brand-new word logged an error (and bumped the tab badge) while
   * leaving lapses at 0 — the notebook showed a count with nothing in it.
   *
   * A word leaves the list once it has been answered correctly twice running
   * and has no unresolved error rows, so the notebook reflects what still
   * needs work rather than growing forever.
   */
  const troubleWordIds = computed(() => {
    const ids = new Set()

    for (const e of errors.value) {
      if (e.kind !== 'word' && e.kind !== 'cloze') continue
      const id = Number(e.ref_id)
      if (Number.isFinite(id)) ids.add(id)
    }
    for (const c of cards.value.values()) {
      if (c.lapses > 0 && c.streak < 2) ids.add(c.wordId)
    }

    // Anything already relearned drops out, whichever signal put it there.
    for (const id of [...ids]) {
      const c = cards.value.get(id)
      if (c && c.streak >= 2 && c.lastGrade >= GRADE.GOOD && !hasOpenError(id)) ids.delete(id)
    }
    return ids
  })

  function hasOpenError (wordId) {
    return errors.value.some(
      e => (e.kind === 'word' || e.kind === 'cloze') && Number(e.ref_id) === wordId
    )
  }

  /** Weakest first: most lapses, then highest difficulty. */
  const troubleWords = computed(() => {
    const out = []
    for (const id of troubleWordIds.value) {
      const c = cards.value.get(id) || newCard(id)
      out.push(c)
    }
    return out.sort((a, b) => (b.lapses - a.lapses) || (hardness(b) - hardness(a))).slice(0, 60)
  })

  /**
   * v7 — leeches: words missed three times or more that are still not
   * holding. Reviewing them again the same way is what has already failed
   * three times; the notebook gives them a different treatment.
   */
  const leeches = computed(() =>
    [...cards.value.values()]
      .filter(c => (c.lapses || 0) >= 3 && !isMasteredV2(c))
      .sort((a, b) => b.lapses - a.lapses)
      .slice(0, 20)
  )

  /** FSRS difficulty, whichever format the card is in. */
  function hardness (c) {
    if (!c || c.state === STATE.NEW) return 0
    return isV2(c) ? c.ease : easeToDifficulty(c.ease)
  }

  /* ---------------- confusions & 應答聽力: this learner, this device ---------------- */

  function noteConfusion (targetId, chosenId) {
    const next = recordConfusion(confusions.value, targetId, chosenId)
    if (next === confusions.value) return
    confusions.value = next
    if (auth.userId) idbPut(STORE.META, plain(next), `confusions:${auth.userId}`)
  }
  function settlePair (a, b) {
    const next = settleConfusion(confusions.value, a, b)
    confusions.value = next
    if (auth.userId) idbPut(STORE.META, plain(next), `confusions:${auth.userId}`)
  }
  // every pick is kept in the ledger; only real confusions are listed and counted
  const confusedPairs = computed(() =>
    topConfusions(confusions.value, { now: now.value, limit: 40 })
      .filter(p => isRealConfusion(p, wordStore.get(p.a), wordStore.get(p.b)))
      .slice(0, 12)
  )
  /** The pairs the notebook lists: only ones a fair two-way question can be asked about. */
  const drillablePairs = computed(() =>
    contrastRound(confusedPairs.value, id => wordStore.get(id), { maxPairs: 12, seed: 1 }).map(r => ({ a: r.a, b: r.b, n: r.n }))
  )
  const part2Missed = computed(() => missedPart2(PART2, part2Log.value))

  function notePart2 (id, correct) {
    const next = recordPart2(part2Log.value, id, correct)
    part2Log.value = next
    if (auth.userId) idbPut(STORE.META, plain(next), `part2:${auth.userId}`)
  }

  /**
   * v7.3: this word's misses of the last `days` days BEFORE TODAY — how many,
   * and what was answered instead. From missLog (resolved or not): a word got
   * right once in between is still a word that keeps being missed. It is what
   * the tutor is told (lib/tutor.js). Today's own misses are left out: a
   * second one, minutes after the first, is not "missed again in two weeks".
   */
  function recentMisses (wordId, days = 14) {
    const day0 = new Date(now.value); day0.setHours(0, 0, 0, 0)
    const until = day0.getTime()
    const since = until - days * 86400000
    const given = []
    let n = 0
    for (const e of missLog.value) {
      if (e.kind !== 'word' || Number(e.ref_id) !== Number(wordId)) continue
      const at = Date.parse(e.created_at)
      if (!(at >= since && at < until)) continue
      n++
      if (e.payload?.given) given.push(String(e.payload.given))
    }
    return { n, given }
  }

  /** Clear the open word-level errors once a word is answered well again. */
  function clearWordErrors (wordId) {
    const open = errors.value.filter(
      e => (e.kind === 'word' || e.kind === 'cloze') && Number(e.ref_id) === wordId
    )
    for (const e of open) resolveError(e.id)
  }

  const dayAccuracy = computed(() => {
    const t = today.value
    return t.total_count ? t.correct_count / t.total_count : null
  })

  async function resetAll () {
    if (!auth.userId) return
    await supabase.from('card_progress').delete().eq('user_id', auth.userId)
    await supabase.from('review_log').delete().eq('user_id', auth.userId)
    await supabase.from('daily_log').delete().eq('user_id', auth.userId)
    await supabase.from('error_log').delete().eq('user_id', auth.userId)
    await supabase.from('grammar_progress').delete().eq('user_id', auth.userId)
    cards.value = new Map()
    freshDay()
    countFrom(blankDay(today.value.day))   // the server's rows are gone: a blank day is what it has
    history.value = []
    early.value = null
    errors.value = []
    reviews.value = []
    missLog.value = []
    confusions.value = {}
    part2Log.value = {}
    outbox = outbox.filter(i => !mine(i))
    await idbPut(STORE.META, outbox, 'outbox')
    await idbClear(STORE.CARDS)
    await idbDelete(STORE.META, `confusions:${auth.userId}`)
    await idbDelete(STORE.META, `part2:${auth.userId}`)
    await idbDelete(STORE.META, `today:${auth.userId}`)
    await idbDelete(STORE.META, `history:${auth.userId}`)
    await idbDelete(STORE.META, `early:${auth.userId}`)
  }

  return {
    cards, today, history, early, errors, loaded, syncing, placedAt,
    now, dayKey, tick, wake, refresh, refreshing, dayKnown,
    reviews, retention30, retention7, weakestIds,
    listenErrors, unitErrors, resolveErrorsFor, clearListenErrors,
    missLog, leeches, recentMisses,
    confusions, confusedPairs, drillablePairs, noteConfusion, settlePair, part2Log, part2Missed, notePart2,
    seenIds, dueCards, dueByTonight, learningCards, stats, unlockedStage, dayAccuracy,
    troubleWords, troubleWordIds, clearWordErrors,
    load, loadDay, loadHistory, loadErrors, flush,
    cardOf, newCandidates, clearUntouchedPrefill, gradeCard, stockAnswer, markKnown, bumpDay, setDay, logDetail,
    logError, resolveError, resetAll,
    retrievability: retrievabilityV2, hardness, daysBetween
  }
})
