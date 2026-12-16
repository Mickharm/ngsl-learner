import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useProgress, todayKey } from './progress'
import { useSettings } from './settings'
import { useWords } from './words'
import { useGrammar } from './grammar'
import { useEssentials } from './essentials'
import { useParts } from './parts'
import { useAuth } from './auth'
import { reviewedToday } from '@/lib/wordsrs'
import { paceToday, PACE_VERSION, reopensLesson } from '@/lib/pacing'
import { laneDue, orderReviews } from '@/lib/lane'
import { inPile, pileOf, stockCount } from '@/lib/inventory'
import { reviewSeconds, shownFor, STOCK_MINUTES } from '@/lib/minutes'
import { listenTargets } from '@/lib/listening'
import { scoped, adopt } from '@/lib/userScope'
import { examState, isLastClassDay, pullForward, examMinutes, classDayTrack, dayTrack, withDayTrack } from '@/lib/exam'
import { prefetch, prefetchesSpeech } from '@/lib/tts'
import { dayAudioPlan, reviewSentences, learnTiers, partsWords, grammarSentences, storySentences, listenSentences, listenWarm, seriesSentences } from '@/lib/dayAudio'
import { planStory, storyLevel, storyKeys } from '@/lib/storyPlan'
import { seriesKey, readLog, writeLog, nextEpisode, logOpen, logFinish, canStartNew } from '@/lib/series'
import { readCoachNote } from '@/lib/coachNote'
import { supabase, isOnline } from '@/lib/supabase'
import PART2 from '@/data/part2'
import SERIES_INDEX from '@/data/series-index'

/**
 * The day's quest. Seven phases, each unlocked by the one before it, so the
 * learner cannot binge new words while a review backlog rots — the single
 * failure mode that kills vocabulary apps.
 *
 * Phase state lives in localStorage keyed by date: it is UI position, not
 * learning data, and does not deserve a round trip to the database.
 */

/**
 * The dashboard itself is the day's briefing, so it is not a step in its own
 * list — the quest is the things the learner actually has to do.
 *
 * `track` decides which days a phase runs on. Words come every day; the four
 * taught phases alternate, because running all of them daily cost 54 minutes
 * before a single card was reviewed, which by itself overran a 60-minute
 * budget. Alternating halves that to 27-30 and hands the difference back to
 * review, which is the part that actually decides whether anything sticks.
 *
 *   A 日：文法 + 閱讀      B 日：基礎知識 + 主題對話
 *
 * Both tracks keep a reading or production task, so no day is recognition-only.
 */
export const TRACK = Object.freeze({ BOTH: 'both', A: 'A', B: 'B' })

/*
 * v2 order: review BEFORE new words. Retrieving yesterday's words first is
 * the warm-up, and it keeps a new batch from crowding out the words that are
 * about to be forgotten. Reading is now the bundled Story Time (levelled and
 * coverage-checked); the AI article stays reachable from inside it.
 */
/** v7: the whole of an exam day — Friday to Sunday from v7.1 (lib/exam.js). Done once, it is done for all three. */
export const EXAM_PHASE = Object.freeze({ key: 'exam', label: '週考', route: '/exam', minutes: 25, track: 'both' })

export const PHASES = [
  // v7.3.1: taking stock of the old pile (lib/inventory.js), before the review — which no longer serves
  // it. On the timetable only on the days whose plan has one (fixStock); its real length is counted per word.
  { key: 'stock',      label: '盤點',       route: '/stock?phase=1',   minutes: 5,  track: TRACK.BOTH },
  { key: 'review',     label: '複習挑戰',   route: '/review',          minutes: 15, track: TRACK.BOTH },
  { key: 'learn',      label: '新單字',     route: '/learn',           minutes: 15, track: TRACK.BOTH },
  // v3: word parts every day, short. US classrooms run word study as a daily
  // strand of 10-15 minutes rather than a unit taught once; here one unit is
  // a guess, a short teach and an 8-item game round.
  { key: 'parts',      label: '字首字尾',   route: '/parts?phase=1',   minutes: 7,  track: TRACK.BOTH },
  // v7.0.5: ?phase=1 on every period a screen can also be opened from 課本目錄
  // for — opened from there it is practice: it does not tick the period or
  // hand on to the next one (listening used to hand on to 結算 mid-day)
  { key: 'grammar',    label: '文法',       route: '/grammar?phase=1',    minutes: 14, track: TRACK.A },
  { key: 'essentials', label: '基礎知識',   route: '/essentials?phase=1', minutes: 12, track: TRACK.B },
  // v5: a bounded role-play with the AI instead of one sentence per word
  { key: 'write',      label: '主題對話',   route: '/talk?phase=1',       minutes: 12, track: TRACK.B },
  { key: 'read',       label: '讀故事',     route: '/story?phase=1',   minutes: 12, track: TRACK.A },
  // v7.4: one episode of the graded series every class day (listen, read, its sayings, five questions) —
  // the most input with sound the day has. Five minutes, counted like any fixed period: listening, the
  // elastic one, gives them back, so the day is no longer for it.
  { key: 'series',     label: '影集',       route: '/series?phase=1',  minutes: 5,  track: TRACK.BOTH },
  // v4: a game on today's words, near the end of the day so it is a spaced
  // second retrieval rather than more of the same minute. The game rotates
  // daily; the route is filled in by todayPhases.
  { key: 'play',       label: '遊戲時間',   route: '/games',           minutes: 4,  track: TRACK.BOTH },
  // Listening runs every day and is the phase that flexes: it takes whatever
  // minutes the rest of the day did not use, so a light day is not a short
  // day and a heavy one does not overrun. Half a TOEIC score is listening and
  // the app had none of it.
  { key: 'listen',     label: '聽力',     route: '/listen?phase=1', minutes: 10, track: TRACK.BOTH, elastic: true },
  { key: 'summary',    label: '結算',     route: '/summary',    minutes: 3,  track: TRACK.BOTH }
]

/** Minutes one listening item costs a beginner: play twice, answer, read the fix. */
const LISTEN_ITEM_MINUTES = 0.6
const LISTEN_MIN_MINUTES = 6
const LISTEN_MAX_MINUTES = 20

/**
 * Which track a date falls on. Keyed off the date itself rather than a stored
 * counter so a skipped day cannot desync the two, and so the same day always
 * resolves the same way on both devices.
 *
 * v8.0: the tracks alternate by CLASS day, not by calendar day — by calendar
 * parity a Thursday and the Monday after it (the weekend between them is the
 * paper) could both be 文法日. Class days are counted from a fixed anchor, the
 * v8.0 release day (Wednesday 2026-12-16), which keeps the track it had under
 * the old rule, so no learner's day changes under them on the day they update.
 * With the weekend paper off (`enabled` false) every day is a class day: the
 * same as the old calendar parity.
 */
export function trackFor (dayKey = todayKey(), { enabled = true } = {}) {
  return classDayTrack(dayKey, { enabled }) === 'A' ? TRACK.A : TRACK.B
}

const LS_KEY = 'ngsl.session'

/** The quest's game for a given day: one of the four that run on today's words. */
export const QUEST_GAMES = ['rain', 'memory', 'bubbles', 'match']
export function questGame (dayKey = todayKey()) {
  const days = Math.floor(Date.parse(`${dayKey}T00:00:00Z`) / 86400000)
  return QUEST_GAMES[((days % QUEST_GAMES.length) + QUEST_GAMES.length) % QUEST_GAMES.length]
}

/** The day's phase state, per learner (see lib/userScope.js for why). */
function readPhaseState (uid) {
  try {
    const raw = JSON.parse(localStorage.getItem(scoped(LS_KEY, uid)) || 'null')
    if (raw?.day === todayKey()) return raw
  } catch { /* ignore */ }
  return { day: todayKey(), done: {}, startedAt: null, seconds: 0 }
}

export const useSession = defineStore('session', () => {
  const progress = useProgress()
  const settings = useSettings()
  const words = useWords()
  const grammar = useGrammar()
  const essentials = useEssentials()
  const parts = useParts()
  const auth = useAuth()

  adopt(LS_KEY, auth.userId, auth.user?.email)
  const phase = ref(readPhaseState(auth.userId))
  const activeTimer = ref(null)

  function save () {
    try { localStorage.setItem(scoped(LS_KEY, auth.userId), JSON.stringify(phase.value)) } catch { /* ignore */ }
  }

  // another learner signed in on this device: their day, not the last one's
  watch(() => auth.userId, uid => {
    adopt(LS_KEY, uid, auth.user?.email)
    phase.value = readPhaseState(uid)
  })
  // the day changed while the app stayed open (progress.now is the clock)
  watch(() => progress.dayKey, () => rollIfNewDay())

  /**
   * v7.0.5 — the learner's data is in: cards, today's log, the grammar /
   * essentials / parts rows, the dictionary. App.vue marks it (bootUserData)
   * and holds every lesson screen until it is set.
   *
   * Every phase decides something the moment it opens — "nothing due, so this
   * period is done, go on" (review), "these are today's new words" (learn),
   * "this is today's unit" (grammar, essentials, parts). Opened before the
   * stores had loaded, it decided from empty ones. That happened every time
   * the page reloaded inside a lesson — and the page reloaded whenever a new
   * version finished downloading, a few seconds after the app was opened:
   * right about when the first review word had been answered. The review was
   * marked done with one word answered and the learner was sent on to new
   * words (2026-12-07, all three learners, every morning after a deploy).
   */
  const bootedFor = ref(null)
  function markBooted (uid) { if (uid) bootedFor.value = uid }
  const ready = computed(() => !!auth.userId && bootedFor.value === auth.userId)

  function rollIfNewDay () {
    if (phase.value.day !== todayKey()) {
      phase.value = { day: todayKey(), done: {}, startedAt: null, seconds: 0 }
      save()
    }
  }

  /* ---------------- the day's plan ---------------- */

  /**
   * Today's list is frozen only once the learner has actually answered a new
   * card. Freezing on mere arrival at the screen made the daily-count setting
   * look broken: change it, and the dashboard kept showing the old number with
   * no way to tell why.
   */
  const learnStarted = computed(() => (progress.today.new_count || 0) > 0)

  /**
   * How many new words today can afford (lib/pacing.js): the setting, lowered
   * when the review queue does not fit in a day or recent reviews are being
   * missed. Decided once, on the day's first look at the queue — if it were
   * live, clearing sixty reviews would bring the new words straight back and
   * the point of holding them would be lost.
   */
  const livePace = computed(() => paceToday({
    newPerDay: settings.state.newPerDay,
    // v7.3: only the words being learned can hold back new ones (lib/lane.js)
    dueCount: laneDue(progress.dueCards, { now: progress.now, placed: progress.placedAt }),
    dueAll: progress.dueCards.length,
    reviewCap: settings.state.reviewCap,
    retention: progress.retention7.retention,
    sample: progress.retention7.n,
    auto: settings.state.autoPace !== false
  }))
  // `v`: a pace decided under older rules (stored this morning, before the app updated) is decided again —
  // otherwise the day the gate is repaired would still be a day without new words
  const paceKept = (p, auto) => !!p && p.v === PACE_VERSION && p.base === settings.state.newPerDay && p.auto === auto
  const pace = computed(() => {
    const p = phase.value.pace
    if (paceKept(p, settings.state.autoPace !== false)) return p
    return { ...livePace.value, auto: settings.state.autoPace !== false, v: PACE_VERSION }
  })
  function fixPace () {
    rollIfNewDay()
    if (!progress.loaded || !auth.userId) return
    const auto = settings.state.autoPace !== false
    const was = phase.value.pace
    if (paceKept(was, auto)) return
    const next = { ...phase.value, pace: { ...livePace.value, auto, v: PACE_VERSION } }
    // the day the rules changed: an empty lesson ticked off under the old ones is open again (lib/pacing.js)
    if (reopensLesson(was, next.pace, { learnedToday: progress.today.new_count || 0, learnDone: !!next.done?.learn })) {
      const done = { ...next.done }; delete done.learn
      next.done = done
      delete next.newIds
    }
    phase.value = next
    save()
  }
  watch(() => [progress.loaded, progress.dayKey, auth.userId, settings.state.newPerDay, settings.state.autoPace], fixPace, { immediate: true })

  /** New word ids to introduce today. */
  const newIds = computed(() => {
    rollIfNewDay()
    if (phase.value.newIds?.length) return phase.value.newIds
    return progress.newCandidates(pace.value.count, settings.target)
  })

  /** True when the setting cannot change today's plan any more. */
  const newCountLocked = computed(() =>
    learnStarted.value || !!phase.value.done?.learn
  )

  // Re-plan today when the target changes and nothing has been answered yet.
  watch(() => [settings.state.newPerDay, settings.state.autoPace], () => {
    if (newCountLocked.value) return
    if (!phase.value.newIds?.length) return
    const next = { ...phase.value }
    delete next.newIds
    phase.value = next
    save()
  })

  /** v7: where the learner stands with this week's paper. */
  const exam = computed(() => examState({
    now: progress.now, exams: settings.state.exams || [], enabled: settings.state.weekendExam !== false
  }))
  /** Friday to Sunday (v7.1) with the paper switched on: no timetable. */
  const examDay = computed(() => exam.value.enabled && exam.value.examDay)

  /* ---------------- v7.3.1: taking stock of the old pile (lib/inventory.js) ---------------- */

  /** The pile: overdue for more than a fortnight and not being learned. Weakest memory first. */
  const stockPile = computed(() => pileOf(progress.dueCards, { now: progress.now, placed: progress.placedAt }))
  /** Answers given in the stock-taking today, on this device (every answer takes its card out of the pile). */
  const stockDone = computed(() => { rollIfNewDay(); return phase.value.stockDone || 0 })
  /**
   * The day's stock plan: whether there is a period today, and how many words
   * (lib/inventory.js stockCount: fewer while the words being learned do not
   * fit in a day). Decided ONCE, on the first look at the pile after the
   * learner's cards are in — the way the day's pace is (fixPace) — and kept
   * with the day. Read live, a card crossing the fourteen-day line at noon put
   * a new first period in front of a day half done and locked every row after
   * it, and the count moved while it was being worked through. What it was
   * decided from is kept beside it (pile, lane, cap), for the next analysis.
   */
  function fixStock () {
    rollIfNewDay()
    if (!progress.loaded || !auth.userId) return
    if (phase.value.stock) return
    // A day already under way when there is no plan yet — the app updated mid-day, or this is the second device
    // of a day practised on the first — gets no 盤點 period: put first, it would lock every row not yet done
    // (and reopen a finished day). Tomorrow decides afresh. 再盤一批 is not offered either; nothing is lost.
    if (Object.keys(phase.value.done || {}).length || (progress.today.day === progress.dayKey && (progress.today.total_count || 0) > 0)) {
      phase.value = { ...phase.value, stock: { on: false, count: 0, pile: stockPile.value.length, lane: 0, cap: settings.state.reviewCap, late: true } }
      save()
      return
    }
    const pile = stockPile.value.length
    const lane = laneDue(progress.dueCards, { now: progress.now, placed: progress.placedAt })
    const cap = settings.state.reviewCap
    const count = stockCount(pile, { laneDue: lane, cap })
    phase.value = { ...phase.value, stock: { on: count > 0, count, pile, lane, cap } }
    save()
  }
  watch(() => [progress.loaded, progress.dayKey, auth.userId], fixStock, { immediate: true })
  /** Is the stock-taking a period today? (false until the day's plan is fixed: an unloaded deck has no pile to show) */
  const stockOn = computed(() => { rollIfNewDay(); return !!phase.value.stock?.on })
  /** The day's count, as fixed. */
  const stockPlan = computed(() => { rollIfNewDay(); return phase.value.stock?.count || 0 })
  /** How many are still to do today. */
  const stockToday = computed(() => (stockOn.value ? Math.min(stockPile.value.length, Math.max(0, stockPlan.value - stockDone.value)) : 0))
  /** 再盤一批: the day's count once more, off the pile as it is now. */
  const stockMore = computed(() => Math.min(stockPile.value.length, stockPlan.value))
  /**
   * v7.4.1 — the batch on the screen, kept with the day: its words in order,
   * the pile when they were taken (it sizes the spread of a pass, stockDue),
   * and how each word answered so far was answered ({ [id]: 'pass' | 'miss' }).
   * The screens are built from it (lib/stockScreen.js, seeded by the learner
   * and the day), so leaving and coming back — or a reload — shows the same
   * screen, with the answers already given marked where they were. A word is
   * never answered twice: progress.stockAnswer writes nothing for a card that
   * is no longer in the pile.
   */
  const stockBatch = computed(() => { rollIfNewDay(); return phase.value.stockBatch || null })
  /**
   * @param {number[]} ids
   * @param {number} pile  the pile's size when they were taken
   * @param {string} [day] the day the screen was opened on (see markDone)
   */
  function keepStockBatch (ids, pile, day) {
    rollIfNewDay()
    if (day && day !== phase.value.day) return
    phase.value = { ...phase.value, stockBatch: { ids: [...ids], pile, got: {} } }
    save()
  }
  /**
   * @param {number} [n]
   * @param {string} [day] the day the screen was opened on (see markDone)
   * @param {{ id:number, v:string }} [got] v7.4.1: the answer, kept with the batch it belongs to
   */
  function addStock (n = 1, day, got = null) {
    rollIfNewDay()
    if (day && day !== phase.value.day) return
    const next = { ...phase.value, stockDone: (phase.value.stockDone || 0) + n }
    const b = next.stockBatch
    if (got && b?.ids?.includes(got.id)) next.stockBatch = { ...b, got: { ...(b.got || {}), [got.id]: got.v } }
    phase.value = next
    save()
  }

  /**
   * Cards due for review, capped. v7.3: the words being learned first, a fifth
   * of the day kept for the rest, each weakest first (lib/lane.js). Through 7.2
   * it was "learning-step cards, then weakest first" — but no card is ever in a
   * learning step (the scheduler has none), and the weakest are always the
   * oldest overdue: the words learned last week never got their turn.
   *
   * v7: on the last class day — Thursday from v7.1 — young cards that would
   * fall due on Friday to Sunday are brought in after the due ones
   * (lib/exam.js `pullForward`) — the exam days have no review to catch them,
   * and a three-day-old memory does not wait until Monday. They ride on up to
   * a quarter over the cap.
   *
   * v7.3.1: the pile is not served here any more. At a fifth of the day it was
   * never worked through; the stock-taking asks it the quick way and sends
   * back what was not known (a miss there joins the lane, and is asked here
   * when its turn comes — within days).
   */
  const reviewCards = computed(() => {
    // v7.0.5: the cap is the day's, not the sitting's — reviews already given
    // today count against it. Answered cards stop being due, so a review
    // reopened (or reloaded) half-way used to fill back up to a full cap.
    const given = progress.today.day === progress.dayKey ? (progress.today.review_count || 0) : 0
    const cap = Math.max(0, settings.state.reviewCap - given)
    const due = progress.dueCards.filter(c => !inPile(c, progress.now, progress.placedAt))
    const out = orderReviews(due, { cap, now: progress.now, placed: progress.placedAt })
    if (exam.value.enabled && isLastClassDay(progress.now)) {
      const room = Math.max(0, Math.ceil(settings.state.reviewCap * 1.25) - given - out.length)
      // not a word already answered today (a miss is due tomorrow — Friday — and would come straight back)
      const ahead = [...progress.cards.values()]
        .filter(c => pullForward(c, progress.now) && !reviewedToday(c, progress.now))
        .sort((a, b) => a.dueAt - b.dueAt)
        .slice(0, room)
      out.push(...ahead)
    }
    return out
  })

  const reviewIds = computed(() => reviewCards.value.map(c => c.wordId))

  /**
   * Every word the day touches — what the article, the game, the talk and the
   * listening are built from. v7.0.5: with the words already answered today.
   * Built from what is still DUE, the reviewed words dropped out as the review
   * went on, and by the listening period "today's words" were the new ones
   * only. In id order, so the set does not reshuffle as words move from due
   * to answered (the listening round is seeded on it).
   */
  const dayWordIds = computed(() => {
    const t = progress.now
    const answered = []
    for (const c of progress.cards.values()) if (reviewedToday(c, t)) answered.push(c.wordId)
    return [...new Set([...newIds.value, ...reviewIds.value, ...answered])].sort((a, b) => a - b)
  })

  /**
   * Today's track, and the phases that belong to it. v8.0: fixed on the day's first look, once the learner's
   * settings are in, and kept with the day (lib/exam.js dayTrack) — toggling the weekend paper mid-day recounted
   * the class days, flipped the track and reopened a finished day. A day saved without one computes it.
   */
  const track = computed(() => { rollIfNewDay(); return dayTrack(phase.value, { enabled: exam.value.enabled }) === 'A' ? TRACK.A : TRACK.B })
  function fixTrack () {
    rollIfNewDay()
    if (!settings.loaded || !auth.userId) return
    const next = withDayTrack(phase.value, { enabled: exam.value.enabled })
    if (next !== phase.value) { phase.value = next; save() }
  }
  watch(() => [settings.loaded, auth.userId, progress.dayKey, phase.value.day, phase.value.track], fixTrack, { immediate: true })
  /**
   * v7.4.0 — the day the app updated, after the periods that come after 影集 were done: the new period would
   * stand in front of them, lock them and reopen a finished day (the same as 盤點 on its update day, fixStock).
   * It is left out of that day. On an ordinary day those periods cannot be done before 影集 is opened (which
   * fixes `seriesId`) or skipped (done).
   */
  const seriesLate = computed(() => {
    rollIfNewDay()
    const d = phase.value.done || {}
    return !d.series && !phase.value.seriesId && ['play', 'listen', 'summary'].some(k => d[k])
  })
  const todayPhases = computed(() => {
    // v7: an exam day (Friday to Sunday) is one paper and nothing else
    if (examDay.value) return [{ ...EXAM_PHASE, label: exam.value.monthly ? '月考' : EXAM_PHASE.label, minutes: examMinutes(exam.value.monthly) }]
    // v7.3.1: the stock-taking is a period on the days whose plan says so (fixStock) — from the day's first
    // look at the pile to midnight, whatever the pile does meanwhile
    return PHASES.filter(p => (p.track === TRACK.BOTH || p.track === track.value) && (p.key !== 'stock' || stockOn.value) && (p.key !== 'series' || !seriesLate.value))
      .map(p => p.key === 'play' ? { ...p, route: `/games/${questGame(phase.value.day)}?phase=1`, game: questGame(phase.value.day) } : p)
  })
  function runsToday (key) {
    return todayPhases.value.some(p => p.key === key)
  }

  /* ---------------- v7.4: the series (lib/series.js) ---------------- */

  /** What this learner has watched, on this device: { [id]: { stars, at, opens } }. */
  const seriesLog = ref(readLog(seriesKey(auth.userId)))
  watch(() => auth.userId, uid => { seriesLog.value = readLog(seriesKey(uid)) })
  /** The next episode: the first without stars (null when every episode written so far has them). */
  const seriesEpisode = computed(() => nextEpisode(SERIES_INDEX, seriesLog.value))
  /** v8.0: a new episode may be begun today — none was finished for the first time today (lib/series.js canStartNew) */
  // v8.0: on the session's clock — the day fixSeries fixes on and noteSeriesFinish logs (todayKey()); progress.dayKey
  // only ticks every 60 s, so it lagged them for up to a minute after midnight. Read to re-run on the tick.
  const seriesNewOpen = computed(() => { void progress.dayKey; rollIfNewDay(); return canStartNew(seriesLog.value, phase.value.day) })
  /**
   * The day's episode. Once its period has been opened (fixSeries) it is kept for the day: finished, it has
   * stars and the next one becomes "next" — which must not become today's. One episode a class day.
   */
  const seriesToday = computed(() => {
    rollIfNewDay()
    const id = phase.value.seriesId
    // v8.0: not fixed yet, and a new one was already finished today (from 課本目錄): none today
    return (id && SERIES_INDEX.find(e => e.id === id)) || (seriesNewOpen.value ? seriesEpisode.value : null)
  })
  /** The period opens: today's episode is fixed for the day. `day`: the day the screen was opened on. */
  function fixSeries (day) {
    rollIfNewDay()
    if (day && day !== phase.value.day) return seriesToday.value
    if (!phase.value.seriesId && seriesEpisode.value && seriesNewOpen.value) {
      phase.value = { ...phase.value, seriesId: seriesEpisode.value.id }
      save()
    }
    return seriesToday.value
  }
  function noteSeriesOpen (id) {
    seriesLog.value = logOpen(readLog(seriesKey(auth.userId)), id)
    writeLog(seriesKey(auth.userId), seriesLog.value)
  }
  function noteSeriesFinish (id, stars) {
    seriesLog.value = logFinish(readLog(seriesKey(auth.userId)), id, todayKey(), stars)
    writeLog(seriesKey(auth.userId), seriesLog.value)
  }

  /* ---------------- v7.5: 本期觀察, the coach's note (lib/coachNote.js) ---------------- */

  /**
   * The newest note the coach left this learner, as read today. Null when there is none, when the table
   * is not there yet, or when today's read has not been made (or could not be: offline). Kept with the
   * rest of the day's state, so it is read once a day: a new note comes with an update of the question
   * bank, not in the middle of a day.
   */
  const coachNote = computed(() => { rollIfNewDay(); return phase.value.coach?.note || null })
  let coachReading = null
  /** Today's read, unless it has been made. Never rejects; a read that was no answer (offline, the server) is not kept. */
  function loadCoachNote () {
    rollIfNewDay()
    const uid = auth.userId
    const day = phase.value.day
    if (!uid || phase.value.coach) return Promise.resolve()
    const key = `${uid}|${day}`
    if (coachReading?.key === key) return coachReading.done
    const done = readCoachNote(supabase, uid, { online: isOnline() }).then(r => {
      // kept only for the learner and the day it was asked for
      if (!r.keep || auth.userId !== uid || phase.value.day !== day || phase.value.coach) return
      phase.value = { ...phase.value, coach: { note: r.note } }
      save()
    }).catch(() => {}).finally(() => { if (coachReading?.done === done) coachReading = null })
    coachReading = { key, done }
    return done
  }

  const grammarPoint = computed(() => runsToday('grammar') ? grammar.todayPoint : null)
  const essentialUnit = computed(() => runsToday('essentials') ? essentials.todayUnit : null)
  const partsUnit = computed(() => runsToday('parts') ? parts.todayUnit : null)

  /**
   * Everything except the elastic phase.
   *
   * Per-item costs are deliberately higher than the first pass used. 0.35 min
   * per review card assumed a reader who can take in an English example
   * sentence at a glance; this learner reads one in 10-20 seconds.
   */
  // the day's reviews, given and still to give: the plan does not shrink (and
  // listening grow) as the review is worked through (v7.0.5)
  const reviewsGiven = computed(() => (progress.today.day === progress.dayKey ? progress.today.review_count || 0 : 0))
  const fixedMinutes = computed(() =>
    newIds.value.length * 1.4 +
    (reviewCards.value.length + reviewsGiven.value) * 0.7 +
    // v7.3.1: the stock-taking by the word (four seconds), not its nominal minutes — and the day's whole
    // count, done and still to do, for the same reason as the reviews above
    (runsToday('stock') ? stockPlan.value * STOCK_MINUTES : 0) +
    todayPhases.value
      // (an episode period with no episode left takes no minutes: the listening gets them)
      .filter(p => p.key !== 'learn' && p.key !== 'review' && p.key !== 'stock' && !p.elastic && (p.key !== 'series' || !!seriesToday.value))
      .reduce((a, p) => a + p.minutes, 0)
  )

  /**
   * The listening phase absorbs the shortfall against the daily target.
   *
   * Early on the deck is empty, so the fixed phases finish in half the time
   * the learner set aside; months later the review queue alone fills an hour.
   * A fixed phase list cannot be right at both ends, so one phase flexes and
   * the rest stay predictable.
   */
  const listenMinutes = computed(() => {
    if (!runsToday('listen')) return 0
    const target = settings.state.dailyMinutes || 60
    const spare = target - fixedMinutes.value
    return Math.max(LISTEN_MIN_MINUTES, Math.min(LISTEN_MAX_MINUTES, Math.round(spare)))
  })

  /**
   * Listening is two parts since v6.1: the word/sentence round, and a short
   * 應答聽力 round (question → pick the response). The second takes about
   * three tenths of the phase's minutes, at roughly a minute an item with
   * its explanation.
   */
  const part2Count = computed(() => Math.max(3, Math.min(8, Math.round(listenMinutes.value * 0.3))))
  const listenCount = computed(() =>
    Math.max(6, Math.min(24, Math.round((listenMinutes.value * 0.7) / LISTEN_ITEM_MINUTES)))
  )

  /** The words today's listening is about: old misses, today's words, the weakest (lib/listening.js). */
  const listenWordIds = computed(() => listenTargets({
    missedIds: progress.listenErrors.map(e => e.wordId),
    dayIds: dayWordIds.value,
    weakIds: progress.weakestIds,
    want: 10,
    usable: id => !!words.get(id)?.meanings?.length
  }))

  const plan = computed(() => ({
    examDay: examDay.value,
    newCount: newIds.value.length,
    reviewCount: reviewCards.value.length,
    // v7.3.1: the pile, and how many of it are still to do today
    stockLeft: stockPile.value.length,
    stockCount: stockToday.value,
    grammar: grammarPoint.value,
    essential: essentialUnit.value,
    parts: partsUnit.value,
    listenCount: listenCount.value,
    part2Count: part2Count.value,
    pace: pace.value,
    track: track.value,
    estimatedMinutes: examDay.value ? examMinutes(exam.value.monthly) : Math.round(fixedMinutes.value + listenMinutes.value),
    // v7.3.1: what the home screen shows instead (measured; declared below, after the periods' status)
    shownMinutes: shownMinutes.value
  }))

  /* ---------------- phase gating ---------------- */

  function isDone (key) { rollIfNewDay(); return !!phase.value.done[key] }

  /**
   * @param {string} key
   * @param {string} [day] the day the screen was opened on: a period begun
   *   before midnight and finished after it is not the new day's (v7.0.5)
   */
  function markDone (key, day) {
    rollIfNewDay()
    if (day && day !== phase.value.day) return
    phase.value = { ...phase.value, done: { ...phase.value.done, [key]: true } }
    save()
  }

  /**
   * Freeze the new-word selection so a mid-session grade cannot shuffle it.
   * Until the first answer lands, the list is re-planned on every entry, so
   * opening the screen and backing out does not commit the learner to a count
   * they have since changed.
   */
  function lockNewIds () {
    rollIfNewDay()
    if (!phase.value.newIds?.length || !newCountLocked.value) {
      phase.value = { ...phase.value, newIds: progress.newCandidates(pace.value.count, settings.target) }
      save()
    }
    return phase.value.newIds
  }

  /**
   * A phase opens only when every phase before it is finished — or is empty,
   * which counts as finished. Gating each phase on its immediate predecessor
   * alone let a later phase unlock while an earlier one still showed a lock,
   * which reads as a broken chain.
   */
  const phaseStatus = computed(() => {
    rollIfNewDay()
    const empty = {
      // the pile is gone and nothing of it was done today
      stock: stockPile.value.length === 0 && !stockDone.value,
      learn: newIds.value.length === 0,
      review: reviewCards.value.length === 0,
      grammar: !grammarPoint.value,
      essentials: !essentialUnit.value,
      parts: !partsUnit.value,
      play: (progress.stats.seen || 0) < 6,
      // 應答聽力 needs no deck, but is only worth it once some words are known
      listen: listenWordIds.value.length < 2 && (progress.stats.seen || 0) < 30,
      write: false,
      read: false,
      // every episode written so far has been watched (the next batch is on its way)
      series: !seriesToday.value,
      summary: false,
      // nothing learned yet → nothing to examine
      exam: (progress.stats.seen || 0) < 6
    }
    // the paper is done for the WEEK, whichever exam day it was taken on
    const doneNow = key => !!phase.value.done[key] || (key === 'exam' && !!exam.value.done)

    let chainOpen = true
    let currentTaken = false

    return todayPhases.value.map(p => {
      const done = doneNow(p.key)
      const unlocked = chainOpen
      // An empty phase (nothing due, no grammar left) counts as satisfied and
      // does not block the phases behind it.
      if (!(done || empty[p.key])) chainOpen = false

      const current = unlocked && !done && !empty[p.key] && !currentTaken
      if (current) currentTaken = true

      return { ...p, done, unlocked, current, empty: !!empty[p.key] }
    })
  })

  const currentPhase = computed(() => phaseStatus.value.find(p => p.current) || phaseStatus.value.at(-1))

  /**
   * v7.3.1 — the minutes the home screen shows (lib/minutes.js): counted from
   * what was measured, for display only. fixedMinutes and listenMinutes are
   * the plan and stay as they are: they decide how long listening is.
   */
  const reviewSecs = computed(() => reviewSeconds(progress.reviews))
  /**
   * What one period is shown to take: what is left of it — or, `whole`, the
   * day's whole count (the day's total must not shrink as it is worked through).
   */
  function shownMinutesOf (p, whole = false) {
    if (p.key === 'stock') return shownFor('stock', whole ? stockPlan.value : stockToday.value)
    if (p.key === 'review') return shownFor('review', reviewCards.value.length + (whole ? reviewsGiven.value : 0), reviewSecs.value)
    if (p.key === 'learn') return shownFor('learn', newIds.value.length)
    return shownFor(p.key, p.elastic ? listenMinutes.value : p.minutes)
  }
  /** The day's total: every period that has something in it today, done or not. */
  const shownMinutes = computed(() => examDay.value
    ? examMinutes(exam.value.monthly)
    : Math.round(phaseStatus.value.filter(p => p.done || !p.empty).reduce((a, p) => a + shownMinutesOf(p, true), 0)))

  /**
   * Where a phase hands off to. Views used to hardcode the next route, which
   * meant the chain had to be edited in six files whenever the day's shape
   * changed — and silently broke the moment a phase stopped running daily.
   *
   * v7.3: the next period that is not done yet. No screen asks whether its
   * period is already done — it opens the next unit, the next grammar point —
   * so a period finished out of order (or a lesson reopened on the day the
   * pacing rules changed, see fixPace) used to hand off into a period the
   * learner had finished, and 下一節 by 下一節 the day was done twice.
   */
  function nextRoute (key) {
    const list = todayPhases.value
    const i = list.findIndex(p => p.key === key)
    if (i < 0) return '/'
    const next = list.slice(i + 1).find(p => !phase.value.done?.[p.key])
    return next ? next.route : '/'
  }

  const completedCount = computed(() => phaseStatus.value.filter(p => p.done).length)
  // a period with nothing in it (no words due) is never opened, so never marked
  // done: it must not keep the day from being over (v7.0.5 — after the summary
  // the home screen had no card at all on such a day)
  const allDone = computed(() => phaseStatus.value.every(p => p.done || p.empty))

  /* ---------------- time on task ---------------- */

  function startClock () {
    rollIfNewDay()
    if (activeTimer.value) return
    if (!phase.value.startedAt) {
      phase.value = { ...phase.value, startedAt: Date.now() }
      save()
    }
    activeTimer.value = setInterval(() => {
      // time with the app in the background is not study time
      if (typeof document !== 'undefined' && document.hidden) return
      phase.value = { ...phase.value, seconds: (phase.value.seconds || 0) + 10 }
      save()
      progress.setDay({ seconds: phase.value.seconds })
    }, 10000)
  }

  function stopClock () {
    if (activeTimer.value) { clearInterval(activeTimer.value); activeTimer.value = null }
  }

  const minutesToday = computed(() => Math.round((phase.value.seconds || 0) / 60))

  /**
   * Today's listening score.
   *
   * Kept in the local phase state rather than daily_log: that table has no
   * listen columns yet, and a failed upsert would take the whole day's row
   * down with it. Wrong answers still reach the error book, which is where
   * they are actually acted on.
   */
  function setListenResult (r) {
    rollIfNewDay()
    phase.value = { ...phase.value, listen: r }
    save()
  }
  const listenResult = computed(() => { rollIfNewDay(); return phase.value.listen || null })

  /** Make sure every word the day needs has translations/examples ready. */
  async function prepareData (onProgress) {
    const ids = dayWordIds.value
    const missing = words.missing(ids)
    if (!missing.length) return 0
    return words.ensureEnriched(missing, { onProgress })
  }

  /**
   * v7.0.5 — make the rest of the day's sentences ahead of time (iOS 27, where
   * every sentence is a Gemini request; elsewhere this does nothing). Called
   * each time a period opens (App.vue): the plan is the day as it stands then
   * — what is done is left out, what is already on the device is skipped by
   * the prefetcher. The listening round was only planned once it was at most
   * two periods away (each sentence was a paid request, and the round is built
   * from the day's words as they are by then). v7.3: its sentences are
   * recorded files now, so everything a round could play for the day's words
   * is fetched with the rest of the day (dayAudio.listenWarm); the round as it
   * would be dealt right now leads, so its clips come first.
   * v7.3: also on devices that speak with their own voice — there the
   * prefetcher takes the recordings and leaves the rest (lib/tts.js).
   */
  async function warmDayAudio () {
    if (!ready.value || examDay.value || !prefetchesSpeech()) return
    let STORIES = []
    let STUDIO = {}
    let SERIES = null
    try {
      const [st, gs, se] = await Promise.all([import('@/data/stories'), import('@/data/grammar-studio'), import('@/data/series')])
      STORIES = st.default || []; STUDIO = gs.default || {}; SERIES = se
    } catch { /* a chunk that cannot load (offline, just after a deploy): plan without it */ }
    if (!ready.value) return
    const status = phaseStatus.value
    const ahead = status.filter(p => !p.done && !p.empty).map(p => p.key)
    const listenAt = ahead.indexOf('listen')
    const wordOf = id => words.get(id)
    const seed = Number(todayKey().replace(/-/g, '')) % 100000
    const readLS = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') } catch { return {} } }
    const list = dayAudioPlan({
      phases: status,
      parts: {
        review: () => reviewSentences({ cards: reviewCards.value, wordOf, forms: words.forms, frames: words.frames }),
        learn: () => learnTiers({ ids: newIds.value, wordOf, collocOf: id => words.links(id).colloc.map(c => c.en) }),
        parts: () => partsWords(partsUnit.value),
        grammar: () => grammarSentences(grammarPoint.value, STUDIO),
        read: () => {
          const keys = storyKeys(auth.userId)
          const { story } = planStory({ day: todayKey(), stories: STORIES, level: storyLevel(progress.stats.seen), stars: readLS(keys.stars), log: readLS(keys.log) })
          return storySentences(story)
        },
        // the day's episode, every line in its speaker's voice
        series: () => {
          const ep = SERIES?.default?.find(e => e.id === seriesToday.value?.id)
          return ep ? seriesSentences(ep, SERIES.CAST) : []
        },
        listen: () => {
          if (listenAt < 0) return []
          const dayWords = words.getMany(listenWordIds.value).filter(w => w.enriched)
          return {
            first: listenSentences({
              dayWords,
              pool: words.getMany([...progress.cards.keys()]).filter(w => w.enriched && w.meanings.length),
              count: dayWords.length < 2 ? 0 : listenCount.value,
              part2: PART2, part2Count: part2Count.value, part2Log: progress.part2Log,
              known: new Set(progress.cards.keys()), lookup: words.lookup, seed
            }),
            later: listenWarm({ dayWords })
          }
        }
      }
    })
    if (list.length) prefetch(list, { plan: true })
  }

  function resetToday () {
    phase.value = { day: todayKey(), done: {}, startedAt: null, seconds: 0 }
    save()
    fixStock()   // the day starts over: its stock plan is decided again
  }

  return {
    PHASES, TRACK, phase, newIds, reviewCards, reviewIds, dayWordIds, grammarPoint, essentialUnit, partsUnit, plan,
    seriesLog, seriesEpisode, seriesNewOpen, seriesToday, fixSeries, noteSeriesOpen, noteSeriesFinish,
    coachNote, loadCoachNote,
    stockPile, stockDone, stockToday, stockMore, addStock, fixStock, shownMinutesOf, stockBatch, keepStockBatch,
    exam, examDay,
    learnStarted, newCountLocked, track, todayPhases, runsToday, nextRoute,
    phaseStatus, currentPhase, completedCount, allDone, minutesToday,
    fixedMinutes, listenMinutes, listenCount, part2Count, listenWordIds, pace, listenResult, setListenResult,
    isDone, markDone, lockNewIds, startClock, stopClock, prepareData, resetToday, rollIfNewDay,
    ready, markBooted, warmDayAudio
  }
})
