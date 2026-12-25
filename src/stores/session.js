import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useProgress, todayKey } from './progress'
import { useSettings } from './settings'
import { useWords } from './words'
import { useGrammar } from './grammar'
import { useEssentials } from './essentials'
import { useParts } from './parts'
import { useSpelling } from './spelling'
import { useLessons } from './lessons'
import { useAuth } from './auth'
import { reviewedToday, ladderOf } from '@/lib/wordsrs'
import { paceToday, PACE_VERSION } from '@/lib/pacing'
import { laneDue, orderReviews } from '@/lib/lane'
import { inPile, pileOf, stockCount } from '@/lib/inventory'
import {
  TYPES, SET_WORDS, WELCOME_AFTER, readDay, blankDay, stationOf, pickType, finishStation, freezeReview, reviewTodo as leftOf,
  reviewPart, buildStations, isLeft, nextAfter, daysThisMonth, daysAway
} from '@/lib/day'
import { pointsOf, daysWith, roundState, lastRound, needsAnchor, anchorRow, paperRow, mergeRounds } from '@/lib/round'
import { runKey, runOf, scorePaper, missedOf } from '@/lib/paper'
import { reviewMinutes, learnMinutes, fixedMinutes } from '@/lib/minutes'
import { LEVELS, levelOf, dayNo, sittingDone } from '@/lib/listenLadder'
import { listenAhead } from '@/lib/listenClips'
import { scoped, adopt } from '@/lib/userScope'
import { prefetch, prefetchesSpeech } from '@/lib/tts'
import { dayAudioPlan, reviewSounds, learnTiers, storySentences, seriesSentences } from '@/lib/dayAudio'
import { planStory, storyLevel, storyKeys } from '@/lib/storyPlan'
import { seriesKey, readLog, writeLog, nextEpisode, logOpen, logFinish, canStartNew } from '@/lib/series'
import { readCoachNote } from '@/lib/coachNote'
import { supabase, isOnline } from '@/lib/supabase'
import { GRAMMAR_BY_ID } from '@/data/grammar'
import SERIES_INDEX from '@/data/series-index'

/**
 * Today: the five stations, what each has in it, and where the learner stands in the round.
 *
 * The rules are in lib/day.js (the day), lib/round.js (points, rounds) and lib/paper.js; this store gives them the
 * learner's data and keeps the result. The day's state lives in localStorage, per learner and date: it says where
 * somebody is on this device, it is not learning data, and it does not deserve a round trip to the database.
 *
 * The blocks marked W2 to W5 belong to the station they name.
 */
const LS_KEY = 'ngsl.session'

/** The day's state, per learner (see lib/userScope.js for why). */
function readPhaseState (uid) {
  let raw = null
  try { raw = JSON.parse(localStorage.getItem(scoped(LS_KEY, uid)) || 'null') } catch { /* ignore */ }
  return readDay(raw, todayKey())
}
/** A paper begun and not finished, on this device (lib/paper.js). */
function readRun (uid) { try { return JSON.parse(localStorage.getItem(runKey(uid)) || 'null') } catch { return null } }
const copy = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)))

export const useSession = defineStore('session', () => {
  const progress = useProgress()
  const settings = useSettings()
  const words = useWords()
  const grammar = useGrammar()
  const essentials = useEssentials()
  const parts = useParts()
  const spelling = useSpelling()
  const lessons = useLessons()
  const auth = useAuth()

  adopt(LS_KEY, auth.userId, auth.user?.email)
  const phase = ref(readPhaseState(auth.userId))
  const activeTimer = ref(null)

  function save () {
    try { localStorage.setItem(scoped(LS_KEY, auth.userId), JSON.stringify(phase.value)) } catch { /* ignore */ }
  }
  function put (patch) { phase.value = { ...phase.value, ...patch }; save() }

  // another learner signed in on this device: their day, not the last one's
  watch(() => auth.userId, uid => {
    adopt(LS_KEY, uid, auth.user?.email)
    phase.value = readPhaseState(uid)
    paperRun.value = readRun(uid)
    seriesLog.value = readLog(seriesKey(uid))
  }, { flush: 'sync' })
  // the day changed while the app stayed open (progress.now is the clock); the settings are read again, because the
  // turns may have moved on another device since
  watch(() => progress.dayKey, () => { rollIfNewDay(); if (auth.userId) settings.load() })

  function rollIfNewDay () {
    if (phase.value.day !== todayKey()) { phase.value = blankDay(todayKey()); save() }
  }
  /** Today's state — never yesterday's, whoever asks first after midnight. */
  const day = () => { rollIfNewDay(); return phase.value }

  /**
   * v7.0.5 — the learner's data is in: cards, today's log, the grammar /
   * essentials / parts rows, the dictionary. App.vue marks it (bootUserData)
   * and holds every lesson screen until it is set.
   *
   * Every screen decides something the moment it opens — "nothing due, so
   * this is done, go on" (review), "these are today's new words" (learn),
   * "this is today's unit" (grammar, essentials, parts). Opened before the
   * stores had loaded, it decided from empty ones. That happened every time
   * the page reloaded inside a lesson — and the page reloaded whenever a new
   * version finished downloading, a few seconds after the app was opened:
   * right about when the first review word had been answered. The review was
   * marked done with one word answered and the learner was sent on to new
   * words (2026-12-07, all three learners, every morning after a deploy).
   *
   * v9: `whole` — every load has come to an end. App.vue lets a lesson open
   * after twelve seconds of waiting (`ready`), but a day is not fixed from
   * half of the data unless a lesson has to begin (fixDay).
   *
   * And never from nothing: a device without a copy, started without a
   * connection, knows no word and no day. To every screen that looks like
   * somebody who has just begun — home sent them to the placement test, whose
   * cards then went over the learner's own on the server.
   */
  const waitedFor = ref(null)
  const bootedFor = ref(null)
  const wholeFor = ref(null)
  const knows = computed(() => progress.cards.size > 0 || progress.dayKnown)
  /** Which lessons were done is known (stores/lessons.js), and not just being read again. */
  const lessonsKnown = computed(() => lessons.known && !lessons.reading)
  function markBooted (uid, whole = true) {
    if (!uid) return
    waitedFor.value = uid
    if (!whole) return
    wholeFor.value = uid
    fixDay()   // (booted a second time, when the connection is back, nothing else says that the data has come in)
  }
  watch(() => [waitedFor.value, knows.value], ([uid, known]) => { if (known && uid === auth.userId) bootedFor.value = uid }, { flush: 'sync' })
  const ready = computed(() => !!auth.userId && bootedFor.value === auth.userId)
  /** Nothing could be read, and the device has nothing either. */
  const noData = computed(() => !!auth.userId && waitedFor.value === auth.userId && !ready.value)

  /* ================ the day, decided at its first look ================ */

  /** Today's daily_log row; nothing while the one in memory is still yesterday's. */
  const todayRow = computed(() => (progress.today.day === progress.dayKey ? progress.today : {}))

  /**
   * How many new words today can afford (lib/pacing.js): the setting, lowered
   * when the review queue does not fit in a day or recent reviews are being
   * missed. Decided once, on the day's first look at the queue — if it were
   * live, clearing sixty reviews would bring the new words straight back and
   * the point of holding them would be lost.
   */
  const livePace = computed(() => {
    const auto = settings.state.autoPace !== false
    return {
      ...paceToday({
        newPerDay: settings.state.newPerDay,
        // v7.3: only the words being learned can hold back new ones (lib/lane.js)
        dueCount: laneDue(progress.dueCards, { now: progress.now, placed: progress.placedAt }),
        dueAll: progress.dueCards.length,
        reviewCap: settings.state.reviewCap,
        retention: progress.retention7.retention,
        sample: progress.retention7.n,
        auto
      }),
      auto, v: PACE_VERSION
    }
  })
  // `v`: a pace decided under older rules is decided again; so is one the settings have been changed under
  const paceKept = p => !!p && p.v === PACE_VERSION && p.base === settings.state.newPerDay && p.auto === (settings.state.autoPace !== false)
  const pace = computed(() => (paceKept(day().pace) ? phase.value.pace : livePace.value))

  /**
   * Everything due before midnight that is not of the old pile (v7.3.1: the pile is asked the quick way, in the
   * warm-up; what was not known there joins the lane and comes here) and has not had today's review.
   */
  const notYetReviewed = computed(() =>
    progress.dueByTonight.filter(c => !inPile(c, progress.now, progress.placedAt) && !reviewedToday(c, progress.now)))
  /**
   * What the review would be if it were fixed now. The words being learned first, a fifth of the day kept for the
   * rest, each weakest first (lib/lane.js orderReviews). The cap is the day's, not the sitting's: reviews already
   * given today count against it (v7.0.5).
   */
  const liveReview = computed(() => {
    const given = todayRow.value.review_count || 0
    return freezeReview({
      due: orderReviews(notYetReviewed.value, { cap: Math.max(0, settings.state.reviewCap - given), now: progress.now, placed: progress.placedAt }).map(c => c.wordId),
      pile: stockPile.value.map(c => c.wordId),
      given,
      warm: !day().noWarm && !phase.value.stockDone
    })
  })

  /** What the rotating stations would be if they were fixed now (`opens`: in the W5 block). */
  const liveTypes = computed(() => {
    const out = {}
    for (const k of ['lesson', 'read']) out[k] = pickType(k, settings.state.turns?.[k], t => opens[t]?.() || null)
    return out
  })
  const types = computed(() => ({ ...liveTypes.value, ...day().types }))

  /**
   * The day's first look: the pace, the review and the two types are written down.
   *
   * Not before the learner's data is all in, and not while it is being read again (the app comes back the next
   * morning: another device may have practised already). `force`: a lesson is opening or closing and cannot wait —
   * a network that neither answers nor fails must not hold the day; then the copy on the device decides. (Never
   * nothing at all: the day would stay empty until midnight.)
   */
  function fixDay ({ force = false } = {}) {
    const d = day()
    if (!auth.userId || !knows.value) return
    if (!force && (!progress.loaded || !settings.loaded || progress.refreshing || settings.reading || wholeFor.value !== auth.userId)) return
    const next = { ...d }
    if (!paceKept(d.pace)) next.pace = livePace.value
    if (!d.review) next.review = liveReview.value
    for (const k of ['lesson', 'read']) {
      const t = liveTypes.value[k]
      if (d.types?.[k] || !t) continue
      // which lesson is next is not known without its rows: the type is fixed, the unit stays open until they are in
      next.types = { ...next.types, [k]: k === 'lesson' && !lessonsKnown.value ? { ...t, id: null, title: '' } : t }
    }
    if (next.types?.read?.type === 'series' && !next.seriesId) next.seriesId = next.types.read.id
    if (['pace', 'review', 'types', 'seriesId'].some(k => next[k] !== d[k])) { phase.value = next; save() }
  }
  /** A type fixed without its unit or title gets them when they are known. */
  function fillType (station, { id, title }) {
    const t = phase.value.types?.[station]
    if (t && !t.id && id) put({ types: { ...phase.value.types, [station]: { ...t, id, title: title || '' } } })
  }

  /** The day's review, { warm, due }: word ids, fixed for the day. What is left of it is `reviewTodo`. */
  const reviewDay = computed(() => day().review || liveReview.value)
  // the cap was changed in the settings: it counts for today as long as the review has not begun
  watch(() => settings.state.reviewCap, () => {
    const d = phase.value
    if (!d.review || d.done.review || reviewBegun.value) return
    const next = { ...d }
    delete next.review
    phase.value = next
    fixDay()
  })

  /* W2: review ================================================================ */

  /** What is left of today's review: a word reviewed meanwhile (another device, the paper) is not asked again. */
  const reviewTodo = computed(() => leftOf(reviewDay.value, { cardOf: progress.cardOf, now: progress.now, placed: progress.placedAt }))
  /** … as cards, in order. */
  const reviewCards = computed(() => reviewTodo.value.due.map(id => progress.cardOf(id)).filter(Boolean))
  /** Has any of it been answered — or has its screen said how far it is? */
  const reviewBegun = computed(() => !!phase.value.part?.review || ['due', 'warm'].some(k => reviewTodo.value[k].length < reviewDay.value[k].length))

  /** Words due today for somebody who wants to go on: beyond the day's share — and those left when it was ended early. */
  const reviewMore = computed(() => {
    const has = new Set(phase.value.done.review ? [] : reviewDay.value.due)
    return notYetReviewed.value.filter(c => !has.has(c.wordId))
  })
  /** One more set of them: the station is open again. @returns how many words were added */
  function addReview (n = SET_WORDS) {
    fixDay({ force: true })
    const more = orderReviews(reviewMore.value, { cap: n, now: progress.now, placed: progress.placedAt }).map(c => c.wordId)
    if (!more.length || !phase.value.review) return 0
    const { review, done: { review: ended, ...done }, part: { review: _, ...part } = {} } = phase.value
    // ended early: what was left is not all put back, only this set
    const left = new Set(ended ? reviewTodo.value.due : [])
    put({ review: { ...review, due: [...review.due.filter(id => !left.has(id)), ...more] }, done, part })
    return more.length
  }

  const reviewFacts = computed(() => {
    const all = reviewDay.value
    const left = reviewTodo.value
    const given = todayRow.value.review_count || 0
    return {
      title: all.due.length ? `${all.due.length} 個字` : all.warm.length ? `${all.warm.length} 個舊字` : '',
      minutes: reviewMinutes(left, id => ladderOf(progress.cardOf(id))),
      // nothing here because the day's share was given on another device: done, not "nothing today"
      empty: !all.due.length && !all.warm.length && !given,
      done: all.due.length ? !left.due.length : !left.warm.length && (all.warm.length > 0 || given > 0),
      begun: reviewBegun.value,
      part: reviewPart(all, left)
    }
  })

  /** Today's new words as they would be planned now — less what has been learned today, here or on another device. */
  const planNew = () => progress.newCandidates(Math.max(0, pace.value.count - (todayRow.value.new_count || 0)), settings.target)
  /** New word ids of today. */
  const newIds = computed(() => (day().newIds?.length ? phase.value.newIds : planNew()))
  /**
   * True when the setting cannot change today's plan any more. The list is
   * frozen only once the learner has actually answered a new card. Freezing on
   * mere arrival at the screen made the daily-count setting look broken:
   * change it, and the home page kept showing the old number with no way to
   * tell why.
   */
  const newCountLocked = computed(() => (todayRow.value.new_count || 0) > 0 || !!phase.value.done.learn)
  // Re-plan today when the target changes and nothing has been answered yet.
  // (Not before today's log is in, which is what says so. The settings come first at every start — the defaults, then
  // the learner's own — and through v8 that was taken for a change: opened again in the middle of the new words, the
  // app had others.)
  watch([() => settings.state.newPerDay, () => settings.state.autoPace], () => {
    if (progress.loaded && !newCountLocked.value && phase.value.newIds?.length) put({ newIds: null })
  })
  /**
   * Freeze the new-word selection so a mid-session grade cannot shuffle it.
   * Until the first answer lands, the list is re-planned on every entry, so
   * opening the screen and backing out does not commit the learner to a count
   * they have since changed.
   */
  function lockNewIds () {
    if (!day().newIds?.length || !newCountLocked.value) put({ newIds: planNew() })
    return phase.value.newIds
  }
  const learnFacts = computed(() => {
    const ids = newIds.value
    const left = ids.filter(id => !progress.cards.has(id)).length
    const learned = todayRow.value.new_count > 0
    return {
      title: ids.length ? `${ids.length} 個新字` : '',
      minutes: learnMinutes(left),
      empty: !ids.length && !learned,
      done: !left && (ids.length > 0 || learned),
      begun: left < ids.length,
      part: ids.length ? { done: ids.length - left, total: ids.length } : null
    }
  })

  /**
   * Every word the day touches — what the article, the game, the talk and the
   * listening are built from: today's new words, the day's review, and
   * whatever else was answered today. In id order, so the set does not
   * reshuffle as words move from due to answered (the listening round is
   * seeded on it; v7.0.5).
   */
  const dayWordIds = computed(() => {
    const answered = []
    for (const c of progress.cards.values()) if (reviewedToday(c, progress.now)) answered.push(c.wordId)
    return [...new Set([...newIds.value, ...reviewDay.value.due, ...answered])].sort((a, b) => a - b)
  })

  /* ---------------- 大掃除: the old pile in one go (views/StockView.vue, from the games tab) ---------------- */

  /** The pile: overdue for more than a fortnight and not being learned (lib/inventory.js). Weakest memory first. */
  const stockPile = computed(() => pileOf(progress.dueCards, { now: progress.now, placed: progress.placedAt }))
  /** How many a batch has: fewer while the words being learned do not fit in a day (stockCount). */
  const stockMore = computed(() => stockCount(stockPile.value.length, {
    laneDue: laneDue(progress.dueCards, { now: progress.now, placed: progress.placedAt }), cap: settings.state.reviewCap
  }))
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
  const stockBatch = computed(() => day().stockBatch || null)
  /** `on`: the day the screen was opened on (see markDone). `pile`: its size when these words were taken. */
  function keepStockBatch (ids, pile, on) {
    if (on && on !== day().day) return
    put({ stockBatch: { ids: [...ids], pile, got: {} } })
  }
  /** `got`: the answer, { id, v }, kept with the batch it belongs to. */
  function addStock (n = 1, on, got = null) {
    if (on && on !== day().day) return
    const b = phase.value.stockBatch
    const mine = got && b?.ids?.includes(got.id)
    put({ stockDone: (phase.value.stockDone || 0) + n, ...(mine ? { stockBatch: { ...b, got: { ...b.got, [got.id]: got.v } } } : {}) })
  }

  /* W4: listen ================================================================ */

  /**
   * What clips are dealt from (lib/listenLadder.js dealClips). `skip`: those a paper begun and not finished will ask
   * about. The station's own are fixed when it opens: its screen keeps them with the day ({ picks, at, … }).
   */
  const listenDeal = () => ({
    listen: settings.state.listen, day: dayNo(day().day), watched: seriesLog.value,
    skip: (runOf(paperRun.value, round.value.n)?.items || []).filter(i => i.type === 'listen').map(i => i.id)
  })
  const listenFacts = computed(() => ({
    title: `${day().kept?.listen?.picks?.length || LEVELS[levelOf(settings.state.listen)].n} 段短對話`,
    minutes: fixedMinutes('listen'),
    // (played on another device: its results say so)
    done: sittingDone(settings.state.listen, dayNo(day().day))
  }))

  /* W5: lesson ================================================================ (and 主題對話) */

  /**
   * What each type opens today: { id, title }, or null when it has nothing. Asked when the day is fixed; the
   * rotation passes over a type without anything (lib/day.js pickType).
   */
  const LESSONS = { grammar, spelling, essentials, parts }
  const opens = {
    ...Object.fromEntries(Object.entries(LESSONS).map(([type, store]) => [type, () => store.todayUnit])),
    // the situation is chosen on its own screen (planTalk); without a Gemini key it runs from a script
    talk: () => ({ title: '' }),
    /* W3 */
    series: () => seriesToday.value && { id: seriesToday.value.id, title: `第 ${seriesToday.value.ep} 集　${seriesToday.value.title_zh}` },
    story: () => ({ title: '' })
  }
  /**
   * Today's lesson, { type, id, title }. The unit is fixed with the day: the stores' own "today's" moves on as soon
   * as it is finished. (`at` null: it was done before the update to v9, which one is not kept.)
   */
  const lesson = computed(() => {
    const t = types.value.lesson
    if (!t || t.id || t.at == null) return t || null
    const live = opens[t.type]?.()
    return { ...t, id: live?.id || null, title: live?.title || '' }
  })
  watch(() => [lessonsKnown.value, phase.value.types?.lesson], () => {
    if (lessonsKnown.value && lesson.value && !phase.value.done.lesson) fillType('lesson', lesson.value)
  })
  /** Its screen opens: the unit is fixed now, whatever is still being read. @returns its id; null when today's lesson is of another type */
  function fixLesson (type) {
    fixDay({ force: true })
    const l = lesson.value
    if (l?.type !== type) return null
    fillType('lesson', l)
    return l.id
  }
  /** Today's grammar point, for the article written about it (ArticleView); null when the lesson is of another type. */
  const grammarPoint = computed(() => (lesson.value?.type === 'grammar' ? GRAMMAR_BY_ID[lesson.value.id] || null : null))

  /** What a rotating station is today, in words: 「文法　英文的骨架」. */
  const factsOf = t => ({ title: t ? [TYPES[t.type].label, t.title].filter(Boolean).join('　') : '', minutes: t ? fixedMinutes(t.type) : 0, empty: !t })
  const lessonFacts = computed(() => factsOf(lesson.value))
  /** Every lesson done and when it was last finished, for the paper. (Finished on another device: worked out from when it is due again.) */
  const lessonRows = () => Object.entries(LESSONS).flatMap(([kind, store]) => store.learned.map(u => store.recOf(u.id)).map(r =>
    ({ kind, id: r.id, at: r.at ?? r.dueAt - (r.state === 'review' ? r.intervalDays : 1) * 86400000, correct: r.correct, attempts: r.attempts })))
  /** The questions of each kind are a chunk of its own; `speech(id)` of each lists what a lesson on a unit may say. */
  const SOURCES = {
    grammar: () => import('@/lib/grammarGames').then(m => m.grammarSource),
    essentials: () => import('@/lib/grammarGames').then(m => m.essentialsSource),
    parts: () => import('@/lib/partsGames').then(m => m.partsSource),
    spelling: () => import('@/lib/spellingGames').then(m => m.spellingSource())
  }

  /* W3: read ================================================================ */

  /** What this learner has watched, on this device: { [id]: { stars, at, opens } } (lib/series.js). */
  const seriesLog = ref(readLog(seriesKey(auth.userId)))
  /** The next episode: the first without stars (null when every episode written so far has them). */
  const seriesEpisode = computed(() => nextEpisode(SERIES_INDEX, seriesLog.value))
  /**
   * v8.0: a new episode may be begun today — none was finished for the first time today (lib/series.js
   * canStartNew). On the session's clock, the day fixSeries fixes on and noteSeriesFinish logs (todayKey());
   * progress.dayKey only ticks every 60 s, so it lagged them for up to a minute after midnight. Read to re-run on the tick.
   */
  const seriesNewOpen = computed(() => { void progress.dayKey; return canStartNew(seriesLog.value, day().day) })
  /**
   * The day's episode. Once fixed — with the day, or when its screen opens — it is kept: finished, it has stars and
   * the next one becomes "next", which must not become today's. One new episode a day.
   */
  const seriesToday = computed(() => {
    const id = day().seriesId
    // v8.0: not fixed yet, and a new one was already finished today (from 課本目錄): none today
    return (id && SERIES_INDEX.find(e => e.id === id)) || (seriesNewOpen.value ? seriesEpisode.value : null)
  })
  /** Its screen opens: today's episode is fixed. `on`: the day the screen was opened on. */
  function fixSeries (on) {
    if (on && on !== day().day) return seriesToday.value
    if (!phase.value.seriesId && seriesEpisode.value && seriesNewOpen.value) put({ seriesId: seriesEpisode.value.id })
    return seriesToday.value
  }
  function noteSeriesOpen (id) {
    seriesLog.value = logOpen(readLog(seriesKey(auth.userId)), id)
    writeLog(seriesKey(auth.userId), seriesLog.value)
  }
  function noteSeriesFinish (id, stars) {
    const isToday = types.value.read?.type === 'series' && seriesToday.value?.id === id
    seriesLog.value = logFinish(readLog(seriesKey(auth.userId)), id, todayKey(), stars)
    writeLog(seriesKey(auth.userId), seriesLog.value)
    // today's episode, opened from 課程 or from here: the station has nothing else to offer
    if (isToday) markDone('series')
  }

  /** Today's story: the one the day was given, else by the rule its screen uses (lib/storyPlan.js). The stories are a chunk of their own. */
  async function storyToday () {
    const list = (await import('@/data/stories')).default || []
    const given = types.value.read?.type === 'story' && list.find(s => s.id === types.value.read.id)
    if (given) return given
    const at = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') } catch { return {} } }
    const keys = storyKeys(auth.userId)
    return planStory({ day: todayKey(), stories: list, level: storyLevel(progress.stats.seen), stars: at(keys.stars), log: at(keys.log) }).story
  }
  // the row says which story it is once the chunk is in
  watch(() => [phase.value.types?.read, progress.loaded], async () => {
    const t = phase.value.types?.read
    if (t?.type !== 'story' || t.id || t.at == null || !progress.loaded) return
    const s = await storyToday().catch(() => null)
    if (s && phase.value.types?.read === t) fillType('read', { id: s.id, title: s.title_zh || s.title })
  }, { immediate: true })
  const readFacts = computed(() => factsOf(types.value.read))

  /* ================ the stations ================ */

  const stations = computed(() => buildStations({ ...day(), types: types.value }, {
    review: reviewFacts.value, learn: learnFacts.value, listen: listenFacts.value, lesson: lessonFacts.value, read: readFacts.value
  }))
  const nextStation = computed(() => stations.value.find(isLeft) || null)
  const allDone = computed(() => !nextStation.value)
  /** What nextRoute leads to, as the button at the end of a station says it. */
  const nextName = computed(() => (allDone.value ? '今天練了什麼' : '下一站'))
  const completedCount = computed(() => stations.value.filter(s => s.state === 'done').length)
  /** Minutes of the stations not done yet. */
  const minutesLeft = computed(() => stations.value.filter(isLeft).reduce((a, s) => a + s.minutes, 0))
  const isDone = key => stations.value.find(s => s.key === stationOf(key))?.state === 'done'

  /**
   * A station is finished: ticked, and its turn moves on, once a day.
   *
   * @param {string} key  a station, a type or a period name of v8 (lib/day.js stationOf); any other name is not of the day
   * @param {string} [on] the day the screen was opened on: a lesson begun before midnight and finished after it is
   *   not the new day's (v7.0.5)
   */
  function markDone (key, on) {
    if (on && on !== day().day) return
    fixDay({ force: true })   // its turn is known before it moves
    const { day: next, turns } = finishStation(phase.value, key, settings.state.turns)
    if (next === phase.value) return
    phase.value = next
    save()
    if (turns !== settings.state.turns) settings.set({ turns })
  }
  /** How far a station is, as its screen counts it: { done, total }. */
  function setPart (key, { done, total }, on) {
    const k = stationOf(key)
    if (!k || (on && on !== day().day)) return
    put({ part: { ...phase.value.part, [k]: { done, total } } })
  }
  /**
   * Where a station hands on to: the first one left after it, wrapping round; /done only when none is left. When
   * the only one left is the one being left unfinished, home: its own route would be a button that does nothing.
   */
  function nextRoute (key) {
    const at = stationOf(key)
    const next = nextAfter(stations.value, at)
    return !next ? '/done' : next.key === at ? '/' : next.route
  }

  /** A screen's own state, kept with the day (plain JSON). null, or none: `kept` gives null. */
  function keep (key, value, on) {
    if (on && on !== day().day) return
    put({ kept: { ...phase.value.kept, [key]: copy(value) } })
  }
  const kept = key => copy(day().kept?.[key])

  /* ================ points, rounds, the paper ================ */

  const pointsToday = computed(() => pointsOf(todayRow.value))
  /** Right answers other than words and lessons: listening, texts, talk, the warm-up. */
  function addRight (right, total = right) {
    if (total > 0) progress.bumpDay({ article_correct: Math.max(0, right), article_total: total })
  }

  const rows = computed(() => daysWith(progress.history, progress.today))
  /**
   * Everybody's first round starts at zero, with the first answer given in v9. The row that says so is written once
   * the settings and the day have really been read; until then the round is counted from what it will be.
   */
  const anchor = computed(() => {
    const day = progress.early?.day || progress.today.day
    return anchorRow(day, pointsOf(rows.value.get(day)) - (progress.early?.points || 0))
  })
  const anchorDue = computed(() => !!auth.userId && settings.synced && progress.loaded && progress.dayKnown && needsAnchor(settings.state.rounds))

  const paperRun = ref(readRun(auth.userId))
  /** The unfinished paper as it is now; null when there is none any more. */
  function savePaper (run) {
    paperRun.value = run
    try { if (run) localStorage.setItem(runKey(auth.userId), JSON.stringify(run)); else localStorage.removeItem(runKey(auth.userId)) } catch { /* private mode */ }
  }

  /** { n, points, goal, left, ready, last } (lib/round.js) · later: put off · open: { done, total } of a paper begun, or null */
  const round = computed(() => {
    const r = roundState({ rounds: needsAnchor(settings.state.rounds) ? [anchor.value] : settings.state.rounds, days: rows.value })
    const run = runOf(paperRun.value, r.n)
    return { ...r, later: settings.state.paperLater === r.n, open: run ? { done: run.answers.length, total: run.items.length } : null }
  })
  /** 今天先照常練習: the paper is not the first thing offered again until it is begun. Kept with the round, not the day. */
  function putOffPaper () { settings.set({ paperLater: round.value.n }) }
  /** @returns this round's paper as far as it was written, or null: then one is composed from paperContext() */
  function openPaper () {
    const run = runOf(paperRun.value, round.value.n)
    // one of an earlier round: that round was closed with a paper on another device
    if (!run && paperRun.value) savePaper(null)
    return run
  }
  /** What the paper's providers need (lib/paperWords.js, paperLessons.js, paperListen.js). */
  function paperContext () {
    const last = lastRound(settings.state.rounds)
    const cards = [...progress.cards.values()]
    return {
      n: round.value.n, from: last?.id || '', now: Date.now(),
      since: last ? last.at || new Date(`${last.day}T00:00:00`).getTime() : 0,
      /* W2 */
      cards, reviews: progress.reviews, placed: progress.placedAt, wordOf: id => words.get(id),
      skip: new Set([...reviewDay.value.due, ...newIds.value]),
      /* W5 */
      lessons: lessonRows(), met: w => progress.cards.has(words.lookup(w)), zhOf: words.zhOf,
      /* W4: `heard`: today's station is in the middle of these */
      listen: settings.state.listen, heard: (day().kept?.listen?.picks || []).map(p => p.id)
    }
  }
  /** Marked and stored; the next round begins. @returns the score (lib/paper.js) with its row; null when nothing in it could be asked */
  function finishPaper (run) {
    const score = scorePaper(run)
    if (!score.total) { savePaper(null); return null }
    // `opened`: what was gained before the paper and beside it — not in it
    const row = paperRow({ n: run.n, opened: round.value.points - score.right, p0: pointsToday.value, result: score, ms: run.spent })
    settings.set({ rounds: mergeRounds(settings.state.rounds, [row]) })
    settings.persist()
    const done = { ...score, row }
    savePaper(missedOf(run).length ? { ...run, done, fixed: 0 } : null)
    return done
  }
  /**
   * The finished paper whose mistakes have not all been gone through: 訂正 is part of it and waits as the paper
   * itself did — the app put away on the result, or a call in the middle, must not end it. `left`: how many.
   */
  const paperDone = computed(() => {
    const r = paperRun.value
    return r?.done ? { ...r, left: missedOf(r).length - (r.fixed || 0) } : null
  })

  /** 「這個月練了 N 天」 */
  const monthDays = computed(() => daysThisMonth(rows.value, progress.dayKey))
  /** The first day back after three days away or more. */
  const welcomeBack = computed(() => (daysAway(rows.value, progress.dayKey) || 0) >= WELCOME_AFTER)

  /* ---------------- v7.5: 本期觀察, the coach's note (lib/coachNote.js) ---------------- */

  /**
   * The newest note the coach left this learner, as read today. Null when there is none, when the table
   * is not there yet, or when today's read has not been made (or could not be: offline). Kept with the
   * rest of the day's state, so it is read once a day: a new note comes with an update of the question
   * bank, not in the middle of a day.
   */
  const coachNote = computed(() => day().coach?.note || null)
  let coachReading = null
  /** Today's read, unless it has been made. Never rejects; a read that was no answer (offline, the server) is not kept. */
  function loadCoachNote () {
    const uid = auth.userId
    const on = day().day
    if (!uid || phase.value.coach) return Promise.resolve()
    const key = `${uid}|${on}`
    if (coachReading?.key === key) return coachReading.done
    const done = readCoachNote(supabase, uid, { online: isOnline() }).then(r => {
      // kept only for the learner and the day it was asked for
      if (r.keep && auth.userId === uid && phase.value.day === on && !phase.value.coach) put({ coach: { note: r.note } })
    }).catch(() => {}).finally(() => { if (coachReading?.done === done) coachReading = null })
    coachReading = { key, done }
    return done
  }

  /* ---------------- time on task ---------------- */

  const TICK_S = 10
  /** A lesson screen is open. (Not the home page: looking at it is not practice.) */
  function startClock () {
    fixDay({ force: true })
    if (activeTimer.value) return
    if (!phase.value.startedAt) put({ startedAt: Date.now() })
    activeTimer.value = setInterval(() => {
      // time with the app in the background is not study time
      if (typeof document !== 'undefined' && document.hidden) return
      put({ seconds: (day().seconds || 0) + TICK_S })
      // v9: added, not set — a second device used to write its own shorter time over the day's
      progress.bumpDay({ seconds: TICK_S })
    }, TICK_S * 1000)
  }
  function stopClock () {
    if (activeTimer.value) { clearInterval(activeTimer.value); activeTimer.value = null }
  }
  const minutesToday = computed(() => Math.round(Math.max(day().seconds || 0, todayRow.value.seconds || 0) / 60))

  /* ---------------- what the day needs on the device ---------------- */

  /** Make sure every word the day needs has translations/examples ready. */
  async function prepareData (onProgress) {
    const missing = words.missing([...new Set([...dayWordIds.value, ...reviewDay.value.warm])])
    if (!missing.length) return 0
    return words.ensureEnriched(missing, { onProgress })
  }

  /**
   * v7.0.5 — make the rest of the day's sentences ahead of time (iOS 27, where
   * every sentence is a Gemini request; elsewhere this does nothing). Called
   * each time a lesson opens (App.vue): the plan is the day as it stands then
   * — what is done is left out, what is already on the device is skipped by
   * the prefetcher. v7.3: also on devices that speak with their own voice —
   * there the prefetcher takes the recordings and leaves the rest (lib/tts.js).
   */
  async function warmDayAudio () {
    if (!ready.value || !prefetchesSpeech()) return
    let SERIES = null
    let story = null
    let clips = null
    let source = null
    try {
      const read = types.value.read?.type
      const got = await Promise.all([
        lesson.value?.id ? SOURCES[lesson.value.type]() : null,
        read === 'series' ? import('@/data/series') : null,
        read === 'story' ? storyToday() : null,
        isDone('listen') ? null : listenAhead({ ...listenDeal(), kept: kept('listen') }).catch(() => null)
      ])
      source = got[0]; SERIES = got[1]; story = got[2]; clips = got[3]
    } catch { /* a chunk that cannot load (offline, just after a deploy): plan without it */ }
    if (!ready.value) return
    const wordOf = id => words.get(id)
    const list = dayAudioPlan({
      stations: stations.value,
      parts: {
        /* W2 */
        review: () => reviewSounds({ cards: reviewCards.value, wordOf, find: words.find, forms: words.forms, frames: words.frames }),
        learn: () => learnTiers({ ids: newIds.value, wordOf, collocOf: id => words.links(id).colloc.map(c => c.en) }),
        /* W4 */
        listen: () => clips || [],
        /* W5 */
        lesson: () => source?.speech(lesson.value.id) || [],
        /* W3 */
        story: () => storySentences(story),
        // the day's episode, every line in its speaker's voice
        series: () => {
          const ep = SERIES?.default?.find(e => e.id === seriesToday.value?.id)
          return ep ? seriesSentences(ep, SERIES.CAST) : []
        }
      }
    })
    if (list.length) prefetch(list, { plan: true })
  }

  /** The progress was cleared (SettingsView): the day and the unfinished paper were built from the old cards. */
  function resetToday () {
    phase.value = blankDay(todayKey())
    save()
    savePaper(null)
    fixDay()
  }

  // Last, because they run at once: everything they read is declared by now.
  watch(() => [wholeFor.value, progress.loaded, settings.loaded, progress.refreshing, settings.reading, progress.dayKey, auth.userId,
    settings.state.newPerDay, settings.state.autoPace], () => fixDay(), { immediate: true })
  watch(anchorDue, due => {
    if (due) settings.set({ rounds: [anchor.value] })
  }, { immediate: true })

  return {
    // the day (lib/day.js)
    stations, nextStation, nextName, allDone, completedCount, minutesLeft, markDone, setPart, nextRoute, isDone, keep, kept,
    types, lesson, reviewDay, reviewTodo, reviewCards, reviewMore, addReview, pace, newIds, newCountLocked, lockNewIds, dayWordIds,
    phase, fixDay, rollIfNewDay, resetToday, ready, noData, markBooted,
    // points, rounds, the paper (lib/round.js, lib/paper.js)
    round, pointsToday, addRight, putOffPaper, openPaper, savePaper, paperContext, finishPaper, paperDone, monthDays, welcomeBack,
    // the stations' own
    fixLesson, grammarPoint, listenDeal,
    seriesLog, seriesEpisode, seriesNewOpen, seriesToday, fixSeries, noteSeriesOpen, noteSeriesFinish,
    stockPile, stockMore, stockBatch, keepStockBatch, addStock,
    coachNote, loadCoachNote, startClock, stopClock, minutesToday, prepareData, warmDayAudio
  }
})
