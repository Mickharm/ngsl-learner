/**
 * v9 — the rules of a day (lib/day.js): five stations, whose turn it is, what is fixed at the first look, a v8 day
 * read as a v9 one, where a station hands on to.
 *
 *   node scripts/test-day.mjs
 */
import assert from 'node:assert/strict'
import {
  localDay, dayEnd, STATIONS, TYPES, TURNS, NOT_BUILT, stationOf, pickType, DAY_V, blankDay, readDay, dayFromV8, finishStation,
  setsOf, WARM_WORDS, freezeReview, reviewTodo, reviewPart, buildStations, isLeft, nextAfter,
  practised, daysThisMonth, daysAway, WELCOME_AFTER, missedToday, firstSpelled
} from '../src/lib/day.js'
import { orderReviews } from '../src/lib/lane.js'
import { daysWith } from '../src/lib/round.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }
const DAY = 86400000
const NOW = new Date(2026, 11, 28, 9, 0).getTime()          // Monday 28 December, nine in the morning
const TODAY = '2026-12-28'

/* ---- dates ---- */
eq([localDay(NOW), localDay(new Date(2027, 0, 5, 0, 0).getTime()), localDay(new Date(2026, 11, 31, 23, 59).getTime())], [TODAY, '2027-01-05', '2026-12-31'], 'the learner\'s own date')
eq([dayEnd(TODAY), dayEnd('2026-12-31')], [new Date(2026, 11, 29).getTime(), new Date(2027, 0, 1).getTime()], 'a day ends at the next midnight')

/* ---- the stations and what takes turns ---- */
eq(STATIONS.map(s => s.key), ['review', 'learn', 'listen', 'lesson', 'read'], 'five stations, in this order')
for (const [station, cycle] of Object.entries(TURNS)) for (const t of cycle) ok(TYPES[t]?.station === station && /^\/\w+\?phase=1$/.test(TYPES[t].route), `${t} belongs to ${station} and has a screen`)
eq(['review', 'grammar', 'parts', 'spelling', 'series', 'talk', 'write', 'article', 'read'].map(stationOf), ['review', 'lesson', 'lesson', 'lesson', 'read', 'read', 'read', 'read', 'read'], 'a station, a type or an old period name')
eq(['stock', 'play', 'summary', 'exam', undefined].map(stationOf), [null, null, null, null, null], 'anything else is not part of the day')

const all = t => ({ id: t + '1', title: t })
{
  const seen = (station, skip) => { const out = []; let turn = 0; for (let i = 0; i < 12; i++) { const t = pickType(station, turn, all, skip); out.push(t.type); turn = t.at + 1 } return out }
  const times = (k, l) => Array(k).fill(l).flat()
  eq(seen('lesson', []), times(2, TURNS.lesson), 'the lessons in turn: 文法 拼字 基礎 文法 拼字 零件')
  eq(seen('lesson', ['spelling']), times(3, ['grammar', 'essentials', 'grammar', 'parts']), 'a type without a screen is passed over')
  eq(seen('read', []), times(3, ['series', 'story', 'series', 'talk']), 'and what is read: 影集 故事 影集 對話')
  for (const t of NOT_BUILT) ok(!seen('lesson', undefined).includes(t), `${t} is not offered before it is built`)
  const none = t => (t === 'series' ? null : all(t))
  eq(pickType('read', 0, none), { type: 'story', at: 1, id: 'story1', title: 'story' }, 'no episode left: the story')
  eq(pickType('read', 2, none).type, 'talk', '… and after it the talk')
  eq(pickType('read', 0, () => null), null, 'nothing at all: the station is empty')
  eq([pickType('lesson', undefined, all, []).at, pickType('lesson', NaN, all, []).at, pickType('lesson', -3, all, []).at], [0, 0, 0], 'no turns yet: the first')
  eq(pickType('lesson', 600, all, []), { type: 'grammar', at: 600, id: 'grammar1', title: 'grammar' }, 'turns only ever grow')
}

/* ---- a station is finished ---- */
{
  const day = { ...blankDay(TODAY), types: { lesson: { type: 'grammar', at: 6, id: 'g07', title: '' }, read: { type: 'talk', at: 3, id: null, title: '' } } }
  const a = finishStation(day, 'grammar', { lesson: 6, read: 3 })
  ok(a.day.done.lesson && a.turns.lesson === 7 && a.turns.read === 3, 'its turn moves on')
  const b = finishStation(a.day, 'lesson', a.turns)
  eq(b.turns, a.turns, 'once a day, however often it is finished')
  eq(finishStation(day, 'lesson', { lesson: 7, read: 3 }).turns.lesson, 7, 'the other device had finished it already: still one turn')
  eq(finishStation(day, 'lesson', { lesson: 9, read: 3 }).turns.lesson, 9, '… and a turn never goes back')
  const other = finishStation(day, 'parts', { lesson: 6, read: 3 })
  ok(other.day.done.lesson && other.turns.lesson === 6, 'a lesson of another type ticks the station; the turn waits for its own type')
  eq(finishStation(day, 'write', { read: 3 }).turns.read, 4, 'the talk under its v8 name')
  const rev = finishStation(day, 'review', { lesson: 6 })
  ok(rev.day.done.review && rev.turns.lesson === 6, 'a station without turns')
  const same = finishStation(day, 'play', { lesson: 6 })
  ok(same.day === day, 'a name outside the day changes nothing')
  ok(!day.done.lesson, 'the day given is not changed in place')
}

/* ---- the day of the update ---- */
{
  const pace = { count: 5, v: 2 }
  const v8 = { day: TODAY, done: { review: true, grammar: true, write: true, play: true, stock: true, summary: true }, startedAt: 5, seconds: 640, pace, newIds: [7, 8], stockDone: 60, seriesId: 'd17', coach: { note: null }, exam: { x: 1 }, track: 'A' }
  const d = readDay(v8, TODAY)
  eq(d.done, { review: true, lesson: true, read: true }, 'review, a lesson and a text done: those three; games, stock and summary are dropped')
  ok(d.v === DAY_V && d.seconds === 640 && d.startedAt === 5 && d.pace === pace && d.seriesId === 'd17' && d.coach, 'time, pace, the episode and the note are kept')
  eq(d.newIds, [7, 8], 'the words being learned stay the same')
  ok(!('track' in d) && !('exam' in d), 'what v9 does not know is left behind')
  ok(d.noWarm, 'the old pile was asked already: no warm-up')
  eq([d.types.lesson.type, d.types.read.type], ['grammar', 'talk'], 'which lesson and which text it was')
  eq(finishStation(d, 'lesson', { lesson: 0, read: 0 }).turns, { lesson: 0, read: 0 }, 'stations done under v8 do not move their turns')
  ok(dayFromV8({ day: TODAY, done: {}, stockDone: 5 }).noWarm && dayFromV8({ day: TODAY, done: { stock: true } }).noWarm && !dayFromV8({ day: TODAY, done: {} }).noWarm, 'no warm-up after any of the old stock-taking')
  eq(['read', 'series', 'write'].map(k => dayFromV8({ day: TODAY, done: { [k]: true } }).types.read.type), ['story', 'series', 'talk'], 'read ← any of read, series, write')
  eq(['grammar', 'essentials', 'parts'].map(k => dayFromV8({ day: TODAY, done: { [k]: true } }).done.lesson), [true, true, true], 'lesson ← any of the three')
  eq(dayFromV8({ day: TODAY, done: { listen: true, learn: true } }).done, { listen: true, learn: true }, 'listening and new words')
  eq(readDay(v8, '2026-12-29'), blankDay('2026-12-29'), 'a day that is over is over')
  eq([readDay(null, TODAY), readDay(undefined, TODAY)], [blankDay(TODAY), blankDay(TODAY)], 'nothing stored')
  const v9 = { ...blankDay(TODAY), done: { review: true }, kept: { x: 1 } }
  eq(readDay(v9, TODAY), v9, 'a v9 day is read as it was left')
}

/* ---- the review of the day ---- */
const card = (id, dueAt, extra = {}) => ({ wordId: id, state: 'review', stepIndex: 101, dueAt, reps: 4, lapses: 0, lastGrade: 2, streak: 3, introducedAt: NOW - 30 * DAY, lastReviewedAt: NOW - 5 * DAY, intervalDays: 5, ...extra })
const pileCard = id => card(id, NOW - 40 * DAY, { introducedAt: NOW - 200 * DAY, lastReviewedAt: NOW - 60 * DAY })
{
  const due = Array.from({ length: 40 }, (_, i) => i + 1)
  const pile = Array.from({ length: 200 }, (_, i) => 1000 + i)
  const r = freezeReview({ due, pile })
  ok(setsOf(r) === 3 && r.warm.length === 3 * WARM_WORDS, '40 words: three sets, ten old words to warm up each')
  eq(r.warm, pile.slice(0, 30), 'the weakest of the pile first')
  eq([1, 12, 17, 18, 30, 60].map(k => setsOf({ due: due.concat(pile).slice(0, k), warm: [] })), [1, 1, 1, 2, 3, 5], 'about twelve words a set, never none')
  eq(freezeReview({ due: [], pile }).warm.length, WARM_WORDS, 'nothing due, a pile left: one warm-up set')
  eq(freezeReview({ due: [], pile, given: 40 }).warm, [], '… but not after a review on another device: the day is done')
  eq(freezeReview({ due, pile, warm: false }).warm, [], 'no warm-up twice in a day')
  eq(freezeReview({ due, pile: pile.slice(0, 4) }).warm.length, 4, 'the end of the pile')
  eq([setsOf(null), setsOf({ warm: [], due: [] })], [0, 0], 'no review')
}
{
  // frozen in the morning; looked at again in the course of the day
  const cards = new Map([
    [1, card(1, NOW - DAY)], [2, card(2, NOW + 5 * 3600e3)], [3, card(3, NOW - DAY)], [4, card(4, NOW - DAY)], [5, card(5, NOW - 2 * DAY)],
    [90, pileCard(90)], [91, pileCard(91)]
  ])
  const review = { warm: [90, 91], due: [1, 2, 3, 4, 5, 6] }
  const at = (now = NOW) => reviewTodo(review, { cardOf: id => cards.get(id), now, placed: new Set() })
  eq(at(), { warm: [90, 91], due: [1, 2, 3, 4, 5] }, 'due by tonight, one of them only at two in the afternoon; a word no longer held is left out')
  cards.set(3, card(3, NOW + 6 * DAY, { lastReviewedAt: NOW + 600e3 }))                   // reviewed today, on the other device
  cards.set(4, card(4, NOW - 1, { lastReviewedAt: NOW + 600e3, lastGrade: 0 }))          // missed today: due again, but it had its review
  cards.set(91, { ...pileCard(91), dueAt: NOW + 60 * DAY })                              // recognised in the warm-up
  eq(at(NOW + 3600e3), { warm: [90], due: [1, 2, 5] }, 'one review per word per day; what is left keeps its order')
  eq(reviewPart(review, at()), { done: 0, total: 1 }, 'a set begun is not a set done')
  eq(reviewPart({ warm: [], due: Array(36).fill(0) }, { warm: [], due: Array(20).fill(0) }), { done: 1, total: 3 }, '16 of 36 words: one of three sets')
  eq(reviewPart({ warm: [], due: Array(36).fill(0) }, { warm: [], due: [1] }), { done: 2, total: 3 }, 'one word left: not all of them')
  eq(reviewPart({ warm: [], due: Array(36).fill(0) }, { warm: [], due: [] }), { done: 3, total: 3 }, 'none left')
  eq(reviewPart({ warm: [], due: [] }, { warm: [], due: [] }), null, 'no review')
}
{
  // after any number of days away the day is the size it always is
  const size = off => {
    const due = Array.from({ length: 25 + off * 20 }, (_, i) => card(i + 1, NOW - (i % (off + 1)) * DAY))
    return freezeReview({ due: orderReviews(due, { cap: 40, now: NOW, placed: new Set() }).map(c => c.wordId) }).due.length
  }
  eq([size(1), size(5), size(30), size(120)], [40, 40, 40, 40], 'one day off or four months: forty words, the cap')
}

/* ---- the list on the home page ---- */
{
  const day = { ...blankDay(TODAY), types: { lesson: { type: 'parts', at: 5 }, read: { type: 'series', at: 0 } } }
  const facts = {
    review: { title: '40 個字', minutes: 9.4, begun: false, part: { done: 0, total: 3 } },
    learn: { empty: true }, listen: { title: '', minutes: 3.5 }, lesson: { title: '字首字尾　un-', minutes: 4 }, read: { title: '影集　第 3 集', minutes: 0.2 }
  }
  const list = buildStations(day, facts)
  eq(list.map(s => s.state), ['todo', 'empty', 'todo', 'todo', 'todo'], 'nothing done yet; no new words today')
  eq(list.map(s => s.route), ['/review', '/learn', '/listen?phase=1', '/parts?phase=1', '/series?phase=1'], 'the type decides the screen')
  eq(list.map(s => s.minutes), [9, 0, 4, 4, 1], 'whole minutes, never 0 for something to do')
  const begun = buildStations({ ...day, part: { review: { done: 1, total: 3 } } }, facts)
  eq([begun[0].state, begun[0].part], ['part', { done: 1, total: 3 }], 'one set of three')
  eq(buildStations({ ...day, done: { review: true, learn: true } }, facts).map(s => s.state).slice(0, 2), ['done', 'done'], 'done is done, also where nothing was to do')
  eq(buildStations(day, { ...facts, review: { ...facts.review, done: true } })[0].state, 'done', 'done by what the synced data says (the other device)')

  const states = (...s) => STATIONS.map((x, i) => ({ key: x.key, state: s[i] }))
  eq(nextAfter(states('done', 'todo', 'todo', 'todo', 'todo'), 'review').key, 'learn', 'the next one')
  eq(nextAfter(states('done', 'empty', 'done', 'part', 'todo'), 'review').key, 'lesson', 'past what is empty or done')
  eq(nextAfter(states('todo', 'done', 'done', 'done', 'done'), 'listen').key, 'review', 'round to the start')
  eq(nextAfter(states('part', 'done', 'done', 'done', 'empty'), 'review').key, 'review', 'only the station itself is left: it comes last')
  eq(nextAfter(states('done', 'empty', 'done', 'done', 'done'), 'read'), null, 'nothing is left')
  eq(nextAfter(states('todo', 'todo', 'todo', 'todo', 'todo'), null).key, 'review', 'from outside the day: the first')
  eq(['todo', 'part', 'done', 'empty'].map(state => isLeft({ state })), [true, true, false, false], 'what is left')
}

/* ---- days practised: no streak, no hollow dots ---- */
{
  const rows = [
    { day: '2026-12-01', total_count: 30 }, { day: '2026-12-02', seconds: 40 }, { day: '2026-12-03', article_total: 5 },
    { day: '2026-12-04', grammar_total: 9 }, { day: '2026-12-22', seconds: 300 }, { day: '2026-11-30', total_count: 9 }
  ]
  ok(!practised({ seconds: 59 }) && practised({ seconds: 60 }) && !practised(null) && !practised({}), 'a minute with a lesson open, or an answer')
  const days = daysWith(rows, { day: TODAY, total_count: 0, seconds: 0 })
  eq([daysThisMonth(days, TODAY), daysThisMonth(days, '2026-11-30')], [4, 1], 'this month only; the app opened for 40 seconds is not a day')
  eq(daysThisMonth(daysWith(rows, { day: TODAY, total_count: 1 }), TODAY), 5, 'today counts from its first answer')
  eq([daysAway(days, TODAY), daysAway(days, '2026-12-23'), daysAway(new Map(), TODAY)], [5, 0, null], 'days away; nobody has been away on their first day')
  ok(daysAway(days, TODAY) >= WELCOME_AFTER && daysAway(days, '2026-12-25') < WELCOME_AFTER, 'welcome back after three days or more, not after a weekend')
}

/* ---- /done ---- */
{
  const at = (h, d = 0) => new Date(2026, 11, 28 - d, h).toISOString()
  const reviews = [
    { word_id: 1, mode: 'spell', grade: 0, reviewed_at: at(8) }, { word_id: 2, mode: 'meaning', grade: 0, reviewed_at: at(8.5) },
    { word_id: 1, mode: 'spell', grade: 0, reviewed_at: at(8.7) }, { word_id: 3, mode: 'recall', grade: 0, reviewed_at: at(9, 1) },
    { word_id: 4, mode: 'spell', grade: 2, reviewed_at: at(8) },
    { word_id: 5, mode: 'spell', grade: 2, reviewed_at: at(8) }, { word_id: 5, mode: 'cloze', grade: 1, reviewed_at: at(8, 9) },
    { word_id: 6, mode: 'chunk', grade: 1, reviewed_at: at(8) }, { word_id: 7, mode: 'spell', grade: 0, reviewed_at: at(8) },
    { word_id: 8, mode: 'spell', grade: 2, reviewed_at: at(8) }
  ]
  const late = new Date(2026, 11, 28, 20).getTime()
  eq(missedToday(reviews, late).slice().sort(), [1, 2, 7], 'missed today, each once; yesterday\'s misses are yesterday\'s')
  eq(missedToday(reviews, late)[0], 1, 'the latest first')
  // 4: three answers ever, this is the spelling. 5: spelled before. 8: twelve answers, most from before the log begins
  const reps = { 4: 3, 5: 6, 6: 3, 7: 3, 8: 12 }
  eq(firstSpelled(reviews, id => ({ reps: reps[id] || 0 }), late).sort(), [4, 6], 'spelled right for the first time — only where that is certain')
}

console.log(`day: ${n} checks ok`)
