/**
 * v7: the week's paper (lib/exam.js) — when it is open (Friday to Sunday
 * from v7.1), what goes in it, how it is marked, and the two rules that make
 * three review-free days safe: Thursday's pull-forward and the streak's rest
 * days.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import GRAMMAR from '../src/data/grammar.js'
import { makeForms } from '../src/lib/forms.js'
import { taskFor } from '../src/lib/tasks.js'
import { LADDER } from '../src/lib/wordsrs.js'
import {
  isExamDay, isLastClassDay, weekKey, weekStart, nextMonday, isMonthlyWeek, examState, composeExam, examMode,
  scoreExam, addExam, gradeOf, gradeLine, pullForward, streakWithRest, EXAM_SIZE, examMinutes, nextClassDayWord,
  classDayTrack, TRACK_ANCHOR, dayTrack, withDayTrack
} from '../src/lib/exam.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json'); const seed = read('src/data/words.seed.json')
const forms = makeForms({ raw: WORDFORMS, base, affix: read('src/data/affix.json') })
const wordOf = id => { const b = base.find(w => w.id === id); return b && seed[id] ? { id, headword: b.h, family: b.f || [], ...seed[id] } : null }
let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const DAY = 864e5
const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h).getTime()

/* ---- the calendar ---- */
const THU = at(2026, 12, 3); const FRI = at(2026, 12, 4); const SAT = at(2026, 12, 5); const SUN = at(2026, 12, 6); const MON = at(2026, 12, 7)
ok(!isExamDay(THU) && isExamDay(FRI) && isExamDay(SAT) && isExamDay(SUN) && !isExamDay(MON), 'Friday, Saturday and Sunday are the exam days (v7.1)')
ok(isExamDay(at(2026, 12, 4, 0)) && !isExamDay(at(2026, 12, 3, 23)) && !isExamDay(at(2026, 12, 7, 0)), 'from Friday 00:00 to Monday 00:00, local time')
ok(isLastClassDay(THU) && !isLastClassDay(FRI) && !isLastClassDay(MON), 'Thursday is the last class day')
ok(weekKey(SAT) === '2026-11-30' && weekKey(SUN) === '2026-11-30' && weekKey(FRI) === '2026-11-30' && weekKey(MON) === '2026-12-07', 'a week is named by its Monday; Friday to Sunday belong to it')
ok(weekStart(at(2026, 12, 6, 23)) === at(2026, 11, 30, 0) && nextMonday(SAT) === at(2026, 12, 7, 0), 'the week runs Monday 00:00 to Monday 00:00')
ok(isMonthlyWeek(FRI) && isMonthlyWeek(SAT) && !isMonthlyWeek(at(2026, 12, 12)) && isMonthlyWeek(at(2027, 1, 2)), 'the first Friday of a month opens the monthly paper')
ok(!isMonthlyWeek(at(2027, 5, 1)) && isMonthlyWeek(at(2027, 5, 7)), 'a month that begins on a Saturday: the paper of Friday the 30th is a weekly one, the next is the monthly')

let st = examState({ now: FRI, exams: [] })
ok(st.open && st.examDay && !st.done && st.week === '2026-11-30', 'the paper is open on Friday')
ok(examState({ now: SAT, exams: [] }).open && examState({ now: SUN, exams: [] }).open, 'and on Saturday and Sunday')
st = examState({ now: SUN, exams: [{ week: '2026-11-30', pct: 80 }] })
ok(!st.open && st.done.pct === 80, 'taken on Friday, it is done on Saturday and Sunday too')
ok(examState({ now: at(2026, 12, 11), exams: [{ week: '2026-11-30', pct: 80 }] }).open, 'and open again the next Friday')
ok(!examState({ now: THU, exams: [] }).open && !examState({ now: MON, exams: [] }).open && !examState({ now: FRI, exams: [], enabled: false }).open, 'closed Monday to Thursday and when switched off')

/* ---- composing ---- */
const ids = base.map(w => w.id).filter(id => seed[id]).slice(0, 260)
const mk = (id, i) => {
  const thisWeek = i % 3 === 0
  return {
    wordId: id, state: 'review', stepIndex: 100 + (i % 5), intervalDays: 2 + (i % 20), ease: 5,
    reps: 1 + (i % 6), lapses: 0, streak: 1, lastGrade: 2,
    introducedAt: thisWeek ? SAT - 3 * DAY : SAT - 40 * DAY,
    lastReviewedAt: SAT - (2 + (i % 9)) * DAY, dueAt: SAT + ((i % 11) - 4) * DAY
  }
}
const cards = ids.map(mk)
const reviews = cards.filter((c, i) => i % 7 === 0).map((c, i) => ({ word_id: c.wordId, grade: i % 3 === 0 ? 0 : 2, reviewed_at: new Date(SAT - 2 * DAY).toISOString() }))
const learned = GRAMMAR.slice(0, 8)
const paper = composeExam({ now: SAT, cards, reviews, wordOf, forms, grammar: learned, weakness: { g02: 0.6 }, monthly: false })
const sec = k => paper.sections.find(s => s.key === k)
ok(paper.sections.map(s => s.key).join() === 'listen,vocab,grammar', 'three sections, in order')
ok(sec('listen').items.length === EXAM_SIZE.weekly.listen + EXAM_SIZE.weekly.dictation, `listening: ${sec('listen').items.length} items`)
ok(sec('vocab').items.length === EXAM_SIZE.weekly.vocab && sec('grammar').items.length === EXAM_SIZE.weekly.grammar, 'vocabulary and grammar are full')
ok(paper.total === paper.sections.reduce((a, s) => a + s.items.length, 0), 'total adds up')
const wordItems = [...sec('listen').items, ...sec('vocab').items]
ok(new Set(wordItems.map(i => i.wordId)).size === wordItems.length, 'no word is asked twice')
const byId = new Map(cards.map(c => [c.wordId, c]))
const fresh = wordItems.filter(i => byId.get(i.wordId).introducedAt >= weekStart(SAT) || reviews.some(r => r.word_id === i.wordId)).length
ok(fresh / wordItems.length >= 0.5 && fresh / wordItems.length <= 0.7, `about 60% of the words are this week's (${Math.round(fresh / wordItems.length * 100)}%)`)
ok(wordItems.length - fresh >= 8, 'and the rest are older — the paper is cumulative')

for (const it of sec('vocab').items) {
  const c = byId.get(it.wordId); const level = c.stepIndex - 100
  const asked = LADDER.find(l => l.key === it.mode).level
  ok(asked >= 2, `${it.wordId}: never a bare recognition in the vocabulary section (${it.mode})`)
  ok(asked >= Math.min(level + 1, 4) - 1, `${it.wordId}: asked at or above its rung (${level} → ${it.mode})`)
  const t = taskFor({ word: wordOf(it.wordId), mode: it.mode, pool: ids.slice(0, 200).map(wordOf), forms, seed: it.seed, turn: it.turn })
  ok(t.kind && (t.options || t.tiles || t.accept.length), `${it.wordId}: the item can be asked (${t.kind})`)
}
const made = sec('vocab').items.filter(i => i.mode === 'spell' || i.mode === 'cloze').length
ok(made / sec('vocab').items.length >= 0.4, `the vocabulary section is recall-heavy (${made}/${sec('vocab').items.length} produced)`)
ok(sec('listen').items.filter(i => i.mode === 'dictation').length === EXAM_SIZE.weekly.dictation, 'listening includes dictation')
for (const it of sec('listen').items.filter(i => i.mode === 'dictation')) {
  ok(taskFor({ word: wordOf(it.wordId), mode: 'dictation', pool: [], forms, seed: 1, turn: it.turn }).kind === 'dictation', `${it.wordId}: has a sentence to dictate`)
}
for (const g of sec('grammar').items) {
  ok(g.type === 'choice' && g.options.length >= 3 && g.options.length <= 4 && Number.isInteger(g.answer) && learned.some(p => p.id === g.pointId), 'grammar items are choices from learned points')
  ok(!g.why || (g.why.length === g.options.length && g.why[g.answer] === ''), 'reasons travel with their options through the shuffle')
}
ok(new Set(sec('grammar').items.map(g => g.q)).size === sec('grammar').items.length, 'no grammar item twice')
ok(new Set(sec('grammar').items.map(g => g.pointId)).size >= 4, 'grammar is spread over the learned points')

ok(JSON.stringify(composeExam({ now: SUN, cards, reviews, wordOf, forms, grammar: learned, weakness: { g02: 0.6 }, monthly: false })) === JSON.stringify(paper), 'the same paper on Sunday as on Saturday')
ok(JSON.stringify(composeExam({ now: FRI, cards, reviews, wordOf, forms, grammar: learned, weakness: { g02: 0.6 }, monthly: false })) === JSON.stringify(paper), 'and on Friday')
ok(JSON.stringify(composeExam({ now: at(2026, 12, 12), cards, reviews, wordOf, forms, grammar: learned })) !== JSON.stringify(paper), 'a different one next week')
const monthly = composeExam({ now: SAT, cards, reviews, wordOf, forms, grammar: learned, monthly: true })
ok(monthly.total > paper.total && monthly.monthly, `the monthly paper is longer (${monthly.total} vs ${paper.total})`)
const thin = composeExam({ now: SAT, cards: cards.slice(0, 7), reviews: [], wordOf, forms, grammar: [] })
ok(thin.total === 7 && !thin.sections.some(s => s.key === 'grammar'), 'a thin deck gives a short paper, not a crash')
ok(composeExam({ now: SAT, cards: [], reviews: [], wordOf, forms, grammar: [] }).total === 0, 'no cards, no paper')

/* ---- the rung a word is asked at ---- */
const w = wordOf(ids[30])
ok(examMode({ stepIndex: 100, state: 'review' }, w, forms) === 'recall' && examMode({ stepIndex: 101, state: 'review' }, w, forms) === 'recall', 'recognised → picked out of a sentence')
ok(examMode({ stepIndex: 102, state: 'review' }, w, forms) === 'spell', 'picked → spelled')
ok(['cloze', 'spell'].includes(examMode({ stepIndex: 104, state: 'review' }, w, forms)), 'spelled → typed (when it has a sentence)')

/* ---- marking ---- */
const answers = []
paper.sections.forEach(s => s.items.forEach((_, i) => answers.push({ section: s.key, index: i, correct: i % 4 !== 0, cause: s.key === 'vocab' && i % 4 === 0 ? (i % 8 === 0 ? 'family' : 'spelling') : '' })))
const res = scoreExam(paper, answers)
ok(res.total === paper.total && res.right === answers.filter(a => a.correct).length, 'right answers are counted')
ok(res.sections.vocab[1] === EXAM_SIZE.weekly.vocab && res.sections.vocab[0] < res.sections.vocab[1], 'per section')
ok(res.causes.family >= 1 && res.causes.spelling >= 1, 'misses are counted by cause')
ok(res.pct === Math.round(res.right / res.total * 100) && res.grade === gradeOf(res.pct).key, 'a percentage and a grade')
ok(gradeOf(95).seal === '優' && gradeOf(80).seal === '良' && gradeOf(62).seal === '可' && gradeOf(30).seal === '再', 'four seals')
ok(scoreExam(paper, []).pct === 0, 'an empty paper scores 0')
// v7.3: a listening item whose sound could not be played is in neither side of the fraction
{
  const firstListen = answers.findIndex(a => a.section === 'listen')
  const withVoid = answers.map((a, i) => (i === firstListen ? { section: a.section, index: a.index, correct: false, void: true } : a))
  const v = scoreExam(paper, withVoid)
  const wasRight = answers[firstListen].correct ? 1 : 0
  ok(v.total === res.total - 1 && v.right === res.right - wasRight, 'an item nobody heard is not counted, right or wrong')
  ok(v.sections.listen[1] === res.sections.listen[1] - 1 && v.sections.vocab[1] === res.sections.vocab[1], '… in its own section only')
  ok(v.pct === Math.round(v.right / v.total * 100), '… and the percentage is of what could be answered')
  const allVoid = scoreExam(paper, answers.map(a => ({ section: a.section, index: a.index, correct: false, void: true })))
  ok(allVoid.total === 0 && allVoid.pct === 0, 'a paper with no sound at all is 0 of 0, not a crash')
}
let book = addExam([], res, { at: SAT, ms: 600000 })
ok(book.length === 1 && book[0].week === '2026-11-30' && book[0].pct === res.pct && book[0].ms === 600, 'the result is kept, small')
book = addExam(book, { ...res, pct: 99 }, { at: SUN })
ok(book.length === 1 && book[0].pct === 99, 'one result per week')
for (let i = 1; i <= 70; i++) book = addExam(book, { ...res, week: weekKey(SAT + i * 7 * DAY) }, { at: SAT + i * 7 * DAY })
ok(book.length === 60 && book[59].week > book[0].week, 'sixty weeks are kept, oldest dropped, in order')

/* ---- Thursday: young cards due Friday to Sunday are pulled in ---- */
const young = { state: 'review', stepIndex: 101, intervalDays: 3, dueAt: FRI + 2 * 3600e3 }
ok(pullForward(young, THU), 'a young card due on Friday is pulled into Thursday')
ok(pullForward({ ...young, dueAt: SUN + 3600e3 }, THU), 'and one due on Sunday')
ok(!pullForward({ ...young, dueAt: THU - 3600e3 }, THU), 'one already due is not (it is in the queue anyway)')
ok(!pullForward({ ...young, dueAt: MON + 3600e3 }, THU), 'one due on Monday waits')
ok(!pullForward({ state: 'review', stepIndex: 104, intervalDays: 30, dueAt: SAT }, THU), 'a mature card can wait three days')
ok(pullForward({ state: 'review', stepIndex: 104, intervalDays: 5, dueAt: SUN }, THU), 'a top-rung card with a short memory cannot')
ok(!pullForward({ state: 'new', stepIndex: 100, dueAt: SAT }, THU), 'a new card is not a review')

/* ---- the streak rests Friday to Sunday ---- */
const days = (...d) => new Set(d)
ok(streakWithRest(days('2026-12-03', '2026-12-02', '2026-12-01'), MON) === 3, 'Thu-Wed-Tue done, Friday to Sunday empty, Monday morning: still 3')
ok(streakWithRest(days('2026-12-07', '2026-12-03', '2026-12-02'), MON) === 3, 'Monday done: 3, the exam days neither count nor break')
ok(streakWithRest(days('2026-12-07', '2026-12-04', '2026-12-03'), MON) === 3, 'a Friday with the paper counts')
ok(streakWithRest(days('2026-12-07', '2026-12-06', '2026-12-03'), MON) === 3, 'so does a Sunday')
ok(streakWithRest(days('2026-12-03', '2026-12-01'), MON) === 1, 'a missed class day still breaks it')
ok(streakWithRest(days('2026-12-03', '2026-12-02'), MON, { rest: false }) === 0, 'with the paper off, Friday to Sunday are ordinary days')
ok(streakWithRest(days(), MON) === 0 && streakWithRest(days('2026-12-05'), SUN) === 1 && streakWithRest(days('2026-12-03'), SAT) === 1, 'edges')

/* ---- v8.0 QA: what the screens say about the next class day, and how long a paper takes ---- */
ok(nextClassDayWord(at(2026, 12, 2)) === '明天' && nextClassDayWord(at(2026, 12, 6)) === '明天', 'Wednesday and Sunday: 明天')
ok(nextClassDayWord(at(2026, 12, 3)) === '下星期一', 'Thursday: the next day is the paper, class is 下星期一')
ok(nextClassDayWord(at(2026, 12, 4)) === '星期一' && nextClassDayWord(at(2026, 12, 5)) === '星期一', 'Friday and Saturday: 星期一')
ok(nextClassDayWord(at(2026, 12, 3), { enabled: false }) === '明天', 'with the paper off every day is a class day')
ok(examMinutes(false) === 20 && examMinutes(true) > examMinutes(false), `the weekly paper about 20 minutes, the monthly one longer (${examMinutes(true)})`)

ok(gradeLine(95, true).includes('這個月') && !gradeLine(95, true).includes('這一週') && gradeLine(95) === gradeOf(95).line, 'the monthly paper says 這個月')

/* ---- v8.0: the tracks alternate by class day (session.js trackFor) ---- */
{
  const key = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10)
  const calendar = k => (Math.floor(Date.parse(`${k}T00:00:00Z`) / DAY) % 2 === 0 ? 'A' : 'B')
  ok(TRACK_ANCHOR === '2026-12-16' && classDayTrack('2026-12-16') === calendar('2026-12-16'), 'the release day keeps the track it had by calendar parity')
  ok(classDayTrack('2026-12-17') !== classDayTrack('2026-12-21'), 'a Thursday and the Monday after it are on different tracks')
  // over a year either side: consecutive class days always differ; the paper's days do not count
  let last = null; let flips = 0; let classDays = 0
  for (let i = -400; i <= 400; i++) {
    const k = key(2026, 12, 16 + i)
    const wd = new Date(`${k}T00:00:00Z`).getUTCDay()
    if (wd === 5 || wd === 6 || wd === 0) continue
    const t = classDayTrack(k)
    if (last !== null) { flips += t !== last ? 1 : 0; classDays++ }
    last = t
  }
  ok(flips === classDays, `every class day has the other track from the class day before it (${flips} of ${classDays})`)
  let same = true
  for (let i = -60; i <= 60; i++) { const k = key(2026, 12, 16 + i); if (classDayTrack(k, { enabled: false }) !== calendar(k)) same = false }
  ok(same, 'with the weekend paper off every day is a class day: the calendar parity')
}

/* ---- v8.0: the day's track is kept with the day (session.js phase.track) ---- */
{
  // a Monday whose track differs with the paper on and off: toggling it mid-day must not flip the day
  let day = null
  for (let i = 0; i < 30 && !day; i++) {
    const k = new Date(Date.UTC(2026, 11, 21 + i)).toISOString().slice(0, 10)
    if (classDayTrack(k, { enabled: true }) !== classDayTrack(k, { enabled: false })) day = k
  }
  ok(day, 'some class day has a different track with the weekend paper off')
  const fresh = { day, done: { review: true } }
  ok(dayTrack(fresh, { enabled: true }) === classDayTrack(day) && dayTrack(fresh, { enabled: false }) === classDayTrack(day, { enabled: false }),
    'a day saved without a track computes it (the state of the day the app updated)')
  const fixed = withDayTrack(fresh, { enabled: true })
  ok(fixed.track === classDayTrack(day) && fixed.done.review && fixed !== fresh && !('track' in fresh), 'the first look fixes the track, keeping the rest of the day')
  ok(dayTrack(fixed, { enabled: false }) === fixed.track && dayTrack(fixed, { enabled: true }) === fixed.track, 'switching the weekend paper mid-day keeps the day\'s track')
  ok(withDayTrack(fixed, { enabled: false }) === fixed, 'a fixed track is never decided again that day')
  ok(dayTrack({ day, track: 'X' }, { enabled: true }) === classDayTrack(day), 'a stored value that is not a track is ignored')
}

console.log(`exam: ${n} checks ok (weekly ${paper.total} items, monthly ${monthly.total})`)
