/**
 * The week's test (v7; Friday to Sunday from v7.1). Pure.
 *
 * "六日不用複習，變成一次的考試這種感覺."  (v7)
 * "1-4 是練習，5-7 選一天考試."           (v7.1, 2026-12-12)
 *
 * Monday to Thursday are class days. Friday, Saturday and Sunday have no
 * timetable: there is one paper for the week — taken on any one of the three
 * days, once — and nothing else is asked of the learner. It is
 * not a reward and not a punishment: a test is the most effective review
 * there is (the testing effect holds in real classrooms, not only in labs:
 * Roediger et al. 2011; McDaniel et al. 2011), a weekly one is what
 * Rosenshine's review principle asks for, and a cumulative one — this week's
 * material mixed with older — is what keeps the older material alive
 * (Lawrence 2013; Khanna et al. 2013).
 *
 * What makes it a test rather than another review round:
 *
 *   · no feedback until the paper is handed in. Then everything: the score,
 *     each miss with its cause, and the misses go to Monday's review.
 *   · recall-heavy. A multiple-choice vocabulary score overstates what is
 *     known (Stoeckel, McLean & Nation 2021), so a word is asked one step
 *     above where it stands: a word that is only recognised has to be picked
 *     out of its family in a sentence; a word that can be picked has to be
 *     spelled; a word that can be spelled has to be typed, or turned into
 *     another part of speech.
 *   · cumulative: about 60% this week's words, 40% older, the older ones
 *     chosen from what is weakest and what the exam days would have let slip.
 *   · the first paper of each month is longer and reaches further back.
 *
 * Every answer is a review for the scheduler (the caller grades the card),
 * so the three days without reviews are not three days without retrieval.
 */
import { LADDER, ladderOf, retrievabilityV2, clozeSentences } from './wordsrs.js'
import { shuffle, hashSeed } from './game.js'
import { clozeVariants } from './tasks.js'
import { derivedItems, permuteOptions } from './grammarGames.js'
import { STATE } from './srs.js'

const DAY = 86400000

/** Local-time date parts, so "Friday" is the learner's Friday. */
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Days with no timetable, only the paper (Date#getDay: 5 Fri, 6 Sat, 0 Sun). v7.1: Friday joined. */
export const EXAM_DAYS = Object.freeze([5, 6, 0])
/** The last class day before them (Thursday): it pulls in what would fall due on the exam days. */
export const LAST_CLASS_DAY = 4
/** How far the exam days start into the week, counted from Monday. */
const EXAM_FROM = 4

export function isExamDay (now = Date.now()) { return EXAM_DAYS.includes(new Date(now).getDay()) }
export function isLastClassDay (now = Date.now()) { return new Date(now).getDay() === LAST_CLASS_DAY }

/**
 * The next class day, as the learner would say it (v8.0 QA): 明天 from Sunday to Wednesday; on Thursday the
 * next day is the paper and class resumes on Monday — 下星期一; on Friday and Saturday 星期一. With the paper
 * switched off (`enabled` false) every day is a class day: always 明天.
 */
export function nextClassDayWord (now = Date.now(), { enabled = true } = {}) {
  if (!enabled) return '明天'
  const d = new Date(now).getDay()
  return d === LAST_CLASS_DAY ? '下星期一' : d === 5 || d === 6 ? '星期一' : '明天'
}

/**
 * v8.0 — the day's track (session.js trackFor), 'A' (文法日) or 'B', alternating by CLASS day: by calendar
 * parity a Thursday and the Monday after it could both be A. Class days are counted from a fixed anchor, the
 * v8.0 release day (Wednesday 2026-12-16), which keeps the track it had under the calendar parity (B), so no
 * learner's day changes under them on the day they update. A class day is Monday to Thursday, or any day with
 * the weekend paper off (`enabled` false) — then this is the old calendar parity exactly. A day of the paper
 * keeps the track of the class day before it (it has no tracks: it is the paper).
 */
export const TRACK_ANCHOR = '2026-12-16'
const dayNumber = key => Math.floor(Date.parse(`${key}T00:00:00Z`) / 86400000)
const isClassDayNumber = (n, enabled) => !enabled || !EXAM_DAYS.includes(new Date(n * 86400000).getUTCDay())
/** Class days from the anchor to `dayKey` (YYYY-MM-DD): after the anchor up to the day, or minus those after the day up to the anchor. */
export function classDaysFromAnchor (dayKey, { enabled = true } = {}) {
  const a = dayNumber(TRACK_ANCHOR)
  const d = dayNumber(dayKey)
  let k = 0
  if (d >= a) { for (let n = a + 1; n <= d; n++) if (isClassDayNumber(n, enabled)) k++ } else { for (let n = d + 1; n <= a; n++) if (isClassDayNumber(n, enabled)) k-- }
  return k
}
export function classDayTrack (dayKey, { enabled = true } = {}) {
  const anchorA = dayNumber(TRACK_ANCHOR) % 2 === 0   // the calendar parity's track of the anchor
  return (Math.abs(classDaysFromAnchor(dayKey, { enabled })) % 2 === 0) === anchorA ? 'A' : 'B'
}

/**
 * v8.0 — the track a day's state (session.js `phase`) runs on. It is decided on the day's first look and kept
 * with the day: computed live, switching the weekend paper off or on mid-day recounted the class days, flipped
 * today's track and reopened a finished day with the other track's periods. A state saved before the track was
 * kept (or not fixed yet) falls back to computing it.
 */
export function dayTrack (state, { enabled = true } = {}) {
  const t = state?.track
  return t === 'A' || t === 'B' ? t : classDayTrack(state?.day, { enabled })
}
/** The day's state with its track fixed: the same object when it already has one. */
export function withDayTrack (state, { enabled = true } = {}) {
  if (state?.track === 'A' || state?.track === 'B') return state
  return { ...state, track: classDayTrack(state.day, { enabled }) }
}

/** The Monday (local midnight) of the week `now` falls in. */
export function weekStart (now = Date.now()) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}
/** A week's name: the date of its Monday, e.g. '2026-11-30'. Its Friday, Saturday and Sunday belong to it. */
export function weekKey (now = Date.now()) { return ymd(new Date(weekStart(now))) }

/** The first week whose exam days open (on the Friday) in a new month carries the monthly paper. */
export function isMonthlyWeek (now = Date.now()) {
  const fri = new Date(weekStart(now) + EXAM_FROM * DAY + 12 * 3600000)
  return fri.getDate() <= 7
}

/** Midnight that starts next Monday: what the exam days end at. */
export function nextMonday (now = Date.now()) { return weekStart(now) + 7 * DAY }

/**
 * Where the learner stands with this week's paper.
 * @param {Array<{week:string}>} exams  past results (settings.exams)
 */
export function examState ({ now = Date.now(), exams = [], enabled = true } = {}) {
  const week = weekKey(now)
  const done = (exams || []).find(e => e.week === week) || null
  const examDay = isExamDay(now)
  return { enabled, examDay, open: enabled && examDay && !done, done, week, monthly: isMonthlyWeek(now) }
}

export const EXAM_SIZE = Object.freeze({
  weekly: { listen: 5, dictation: 4, vocab: 18, grammar: 10 },
  monthly: { listen: 6, dictation: 5, vocab: 26, grammar: 14 }
})
/** About how long an item takes, in seconds, by section (a listening item is heard before it is answered). */
const ITEM_SECONDS = Object.freeze({ listen: 40, dictation: 45, vocab: 30, grammar: 30 })
/** About how long the paper takes, in minutes: the weekly one about 20, the monthly one about 28. */
export function examMinutes (monthly = false) {
  const size = monthly ? EXAM_SIZE.monthly : EXAM_SIZE.weekly
  return Math.round(Object.entries(size).reduce((a, [k, n]) => a + n * ITEM_SECONDS[k], 0) / 60)
}

/** The rung a word is ASKED at in the paper: one above where it stands, never a bare recognition. */
export function examMode (card, word, forms) {
  const level = ladderOf(card)
  let ask = Math.min(4, Math.max(2, level + 1))
  if (ask === 4 && !clozeVariants(word, forms).length) ask = 3
  if (ask === 3 && !/^[a-z]+$/i.test(word.headword || '')) ask = 2
  return LADDER[ask].key
}

/**
 * Compose the paper.
 *
 * @param {object} a
 * @param {number} a.now
 * @param {Iterable} a.cards        the learner's cards
 * @param {Array}  a.reviews        review_log rows of the last weeks ({ word_id, grade, reviewed_at })
 * @param {(id:number)=>object} a.wordOf
 * @param {object} a.forms
 * @param {Array}  a.grammar        learned grammar points, syllabus order
 * @param {object} [a.weakness]     pointId → 0..1
 * @param {boolean} [a.monthly]
 * @returns {{ week, monthly, seed, sections: Array<{ key, title, note, items: Array }>, total:number }}
 */
export function composeExam ({ now = Date.now(), cards, reviews = [], wordOf, forms, grammar = [], weakness = {}, monthly = isMonthlyWeek(now) }) {
  const week = weekKey(now)
  const seed = hashSeed(week)
  const size = monthly ? EXAM_SIZE.monthly : EXAM_SIZE.weekly
  const from = weekStart(now)
  const horizon = nextMonday(now)
  // rank memories as they stood when the exam days began, so the paper is the
  // same whichever day (and hour) it is opened
  const ref = from + EXAM_FROM * DAY

  const held = [...cards].filter(c => c && c.state !== STATE.NEW)
    .map(c => ({ card: c, word: wordOf(c.wordId) }))
    .filter(x => x.word?.meanings?.length)

  // this week: met this week, or reviewed this week (missed ones first)
  const seenAt = new Map(); const missed = new Set()
  for (const r of reviews) {
    const at = typeof r.reviewed_at === 'number' ? r.reviewed_at : Date.parse(r.reviewed_at)
    if (!(at >= from)) continue
    seenAt.set(r.word_id, Math.max(seenAt.get(r.word_id) || 0, at))
    if (Number(r.grade) === 0) missed.add(r.word_id)
  }
  const isNewThisWeek = c => (c.introducedAt || 0) >= from
  const thisWeek = held.filter(x => isNewThisWeek(x.card) || seenAt.has(x.card.wordId))
  const older = held.filter(x => !isNewThisWeek(x.card) && !seenAt.has(x.card.wordId))

  const rank = list => shuffle(list, seed + 1).sort((a, b) =>
    (missed.has(b.card.wordId) - missed.has(a.card.wordId)) ||
    (isNewThisWeek(b.card) - isNewThisWeek(a.card)))
  // older: what the exam days would let slip (due before Monday), then the weakest memories
  const risk = x => (x.card.dueAt <= horizon ? 1 : 0)
  const rankOld = list => shuffle(list, seed + 2).sort((a, b) =>
    (risk(b) - risk(a)) || (retrievabilityV2(a.card, ref) - retrievabilityV2(b.card, ref)))

  const wantWords = size.vocab + size.listen + size.dictation
  const fromWeek = Math.round(wantWords * (monthly ? 0.4 : 0.6))
  const picked = []
  const take = (list, n) => { for (const x of list) { if (picked.length >= n) break; if (!picked.includes(x)) picked.push(x) } }
  take(rank(thisWeek), fromWeek)
  take(rankOld(older), wantWords)
  take(rank(thisWeek), wantWords)          // a thin deck: fill from whatever there is

  // hand the words out: dictation needs a sentence, listening needs nothing special
  const pool = shuffle(picked, seed + 3)
  const dictation = []; const listen = []; const vocab = []
  for (const x of pool) {
    const hasSentence = clozeSentences(x.word).length > 0
    if (dictation.length < size.dictation && hasSentence && x.word.headword.length >= 4) dictation.push(x)
    else if (listen.length < size.listen) listen.push(x)
    else if (vocab.length < size.vocab) vocab.push(x)
  }
  // leftovers go to vocabulary until it is full
  for (const x of pool) { if (vocab.length >= size.vocab) break; if (![...dictation, ...listen, ...vocab].includes(x)) vocab.push(x) }

  const wordItem = (x, mode, i) => ({
    type: 'word', wordId: x.card.wordId, mode, level: ladderOf(x.card),
    // v7.3: `reps`, not `reps + 1`. Answering the paper adds one to reps, so with `+ 1` the review after the
    // paper asked the paper's own sentence again; now the paper uses the sentence whose turn it is and the
    // next review moves on.
    seed: seed + x.card.wordId * 7 + i, turn: (x.card.reps || 0)
  })
  const listenItems = [
    ...listen.map((x, i) => wordItem(x, 'listen', i)),
    ...dictation.map((x, i) => wordItem(x, 'dictation', i))
  ]
  const vocabItems = vocab.map((x, i) => wordItem(x, examMode(x.card, x.word, forms), i))
  // easier formats first within the section, so the paper warms up
  const ORDER = { recall: 0, spell: 1, cloze: 2 }
  vocabItems.sort((a, b) => ORDER[a.mode] - ORDER[b.mode])

  // grammar: choices only (TOEIC Part 5 shape), the newest points and the weakest over-sampled
  const grammarItems = []
  if (grammar.length) {
    const weight = (p, i) => 1 + 3 * (weakness[p.id] || 0) + (i >= grammar.length - 3 ? 2 : 0)
    const bag = []
    grammar.forEach((p, i) => { for (let k = 0; k < Math.round(weight(p, i) * 2); k++) bag.push(p) })
    const order = shuffle(bag, seed + 5)
    const used = new Map()
    for (const p of order) {
      if (grammarItems.length >= size.grammar) break
      const choices = shuffle(derivedItems(p).filter(it => it.type === 'choice'), seed + p.order)
      const k = used.get(p.id) || 0
      if (!choices[k]) continue
      used.set(p.id, k + 1)
      // a grammar item keeps its own type ('choice'): GrammarGame draws it as is
      grammarItems.push(permuteOptions(choices[k], seed + grammarItems.length * 13))
    }
  }

  const sections = [
    { key: 'listen', title: '聽力', note: '只聽不看：先選意思，再把聽到的字打出來', items: listenItems },
    { key: 'vocab', title: '字彙', note: '句子裡選字、拼字、打字——比平常高一階', items: vocabItems },
    { key: 'grammar', title: '文法', note: '學過的文法點混在一起出', items: grammarItems }
  ].filter(s => s.items.length)
  return { week, monthly, seed, sections, total: sections.reduce((n, s) => n + s.items.length, 0) }
}

export const GRADES = Object.freeze([
  { min: 90, key: 'A', seal: '優', line: '這一週學的，幾乎都留住了。' },
  { min: 75, key: 'B', seal: '良', line: '大部分都留住了，錯的那幾題下週一會先回來。' },
  { min: 60, key: 'C', seal: '可', line: '有一半以上留住了。下週放慢一點，先把錯的補起來。' },
  { min: 0, key: 'D', seal: '再', line: '這一週的份量可能太多了。錯的都排進下週一，新字量會自動調低。' }
])
export const gradeOf = pct => GRADES.find(g => pct >= g.min) || GRADES[GRADES.length - 1]
/** A grade's line for its paper: the monthly paper speaks of 這個月, not 這一週 (v8.0 QA) */
export const gradeLine = (pct, monthly = false) => (monthly ? gradeOf(pct).line.replace('這一週', '這個月') : gradeOf(pct).line)
/**
 * The colour of a grade's seal, the same on every screen (v8.0 QA): a paper that has been marked gets the
 * teacher's red, whatever the grade — 再 included. The black (ink) seal is for a paper not yet taken (試, 月).
 * (A seal under 40 pt is the small red ring in any case — components/ui/Seal.vue.)
 */
export const GRADE_SEAL_TONE = 'red'

/**
 * Mark the paper.
 * @param {object} paper   composeExam()
 * @param {Array<{ section:string, index:number, correct:boolean, cause?:string, void?:boolean }>} answers
 *   `void` (v7.3): a listening item whose sound could not be played — it is in neither side of the fraction
 */
export function scoreExam (paper, answers) {
  const sections = {}
  const causes = {}
  let right = 0; let total = 0
  for (const s of paper.sections) {
    const mine = answers.filter(a => a.section === s.key)
    const r = mine.filter(a => a.correct).length
    const n = Math.max(0, s.items.length - mine.filter(a => a.void).length)
    sections[s.key] = [r, n]
    right += r; total += n
    for (const a of mine) if (!a.correct && a.cause) causes[a.cause] = (causes[a.cause] || 0) + 1
  }
  const pct = total ? Math.round((right / total) * 100) : 0
  return { week: paper.week, monthly: !!paper.monthly, pct, right, total, sections, causes, grade: gradeOf(pct).key }
}

/** Keep the record small: it rides in the learner's settings row. */
/**
 * The weekly results of two copies of the settings, one row per week (v7.0.5).
 * A paper finished while its upload failed lives only in this device's copy;
 * the server's copy, which wins on load, must not drop it.
 */
export function mergeExams (server = [], local = []) {
  const byWeek = new Map()
  for (const e of server || []) if (e?.week) byWeek.set(e.week, e)
  for (const e of local || []) if (e?.week && !byWeek.has(e.week)) byWeek.set(e.week, e)
  return [...byWeek.values()].sort((a, b) => (a.week < b.week ? -1 : 1)).slice(-60)
}

export function addExam (exams, result, { at = Date.now(), ms = 0 } = {}) {
  const row = { week: result.week, day: ymd(new Date(at)), monthly: result.monthly ? 1 : 0, pct: result.pct, s: result.sections, c: result.causes, ms: Math.round(ms / 1000) }
  return [...(exams || []).filter(e => e.week !== result.week), row].sort((a, b) => (a.week < b.week ? -1 : 1)).slice(-60)
}

/**
 * Should a card be pulled into Thursday's review because the exam days
 * (Friday to Sunday) have none? Only young memories: a word on a recognition
 * rung, or with under a week of stability, due before Monday. A mature card
 * can wait three days (the optimal gap grows with the retention goal —
 * Cepeda et al. 2008); a three-day-old one cannot.
 */
export function pullForward (card, now = Date.now()) {
  if (!card || card.state === STATE.NEW) return false
  if (card.dueAt <= now || card.dueAt >= nextMonday(now)) return false
  return ladderOf(card) <= 2 || (card.intervalDays || 0) < 7
}

/**
 * The streak, with the exam days as rest days: a Friday, Saturday or Sunday
 * with nothing done neither counts nor breaks it; one WITH work counts.
 * @param {Set<string>} done   'YYYY-MM-DD' days with work
 */
export function streakWithRest (done, now = Date.now(), { rest = true } = {}) {
  const key = t => ymd(new Date(t))
  const isRest = t => rest && isExamDay(t)
  const at = new Date(now); at.setHours(12, 0, 0, 0)
  let t = at.getTime()
  let n = 0
  // today not started yet does not break yesterday's streak
  if (!done.has(key(t))) t -= DAY
  for (let guard = 0; guard < 800; guard++) {
    if (done.has(key(t))) n++
    else if (!isRest(t)) break
    t -= DAY
  }
  return n
}
