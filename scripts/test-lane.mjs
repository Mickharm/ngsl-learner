#!/usr/bin/env node
/**
 * v7.3 — the repair of the new-word gate (lib/lane.js), the stage rule and the
 * unit a kind of lesson takes (lib/unitPlan.js). Decks are built here the way the three
 * learners' decks were found on 2026-12-14: a placement test's thousand cards
 * overdue, a few dozen lesson words, a few misses never asked again.
 *
 *   node scripts/test-lane.mjs
 */
import { placementStamps, inLane, orderReviews, laneDue, metForStage, LANE_DAYS, BATCH_MIN, BATCH_GAP_MS, REST_SHARE } from '../src/lib/lane.js'
import { pickUnit, noteTurn } from '../src/lib/unitPlan.js'
import { paceToday } from '../src/lib/pacing.js'
import { GRADE, STATE, schedule, newCard, gradeFromRatio, CONCEPT_SRS } from '../src/lib/srs.js'
import { dueSoonest, ladderOf } from '../src/lib/wordsrs.js'

let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}
const DAY = 86400000
const NOW = new Date(2026, 11, 15, 20, 30).getTime()
const V2 = 100
const card = (wordId, o = {}) => ({
  wordId, state: STATE.REVIEW, ease: 5, intervalDays: 12, stepIndex: V2 + 2, reps: 1, lapses: 0, streak: 1,
  lastGrade: GRADE.GOOD, lastReviewedAt: NOW - 40 * DAY, introducedAt: NOW - 40 * DAY, dueAt: NOW - 20 * DAY, ...o
})

/* ---- a deck like the ones found ---- */
const TEST_AT = NOW - 120 * DAY          // the placement test: one instant for every word
const deck = []
for (let id = 1; id <= 1000; id++) deck.push(card(id, { introducedAt: TEST_AT, lastReviewedAt: TEST_AT, dueAt: TEST_AT + 12 * DAY }))
// lesson words: eight a day on four days, five weeks ago (each word its own instant)
for (let i = 0; i < 32; i++) deck.push(card(1001 + i, { introducedAt: NOW - (35 + (i >> 3)) * DAY + i * 1000, lastReviewedAt: NOW - 30 * DAY, dueAt: NOW - 27 * DAY, stepIndex: V2 + 1, reps: 2 }))
// placement words answered wrong weeks ago and never asked again
for (let id = 1; id <= 20; id++) Object.assign(deck[id - 1], { lastGrade: GRADE.AGAIN, lapses: 1, reps: 2, stepIndex: V2, lastReviewedAt: NOW - 25 * DAY, dueAt: NOW - 24 * DAY })
// a lesson word from long ago, held well, simply due
deck.push(card(2000, { introducedAt: NOW - 200 * DAY, lastReviewedAt: NOW - 30 * DAY, dueAt: NOW - 1 * DAY, intervalDays: 29, reps: 6, stepIndex: V2 + 3 }))
// and words not due at all
for (let i = 0; i < 10; i++) deck.push(card(2100 + i, { introducedAt: NOW - 3 * DAY + i, lastReviewedAt: NOW - 1 * DAY, dueAt: NOW + 2 * DAY }))

const placed = placementStamps(deck)
ok(placed.size === 1 && placed.has(TEST_AT), 'the placement test is found by its one instant')
ok(placementStamps(deck.slice(0, BATCH_MIN - 1)).size === 0 && placementStamps(deck.slice(0, BATCH_MIN)).size === 1, `${BATCH_MIN} cards at one instant are a test; fewer are not`)
ok(placementStamps([{ introducedAt: null }, { introducedAt: null }, {}]).size === 0 && placementStamps([]).size === 0, 'cards without a date are nobody\'s batch')
// a small test: the placement screen writes its words band by band, a few milliseconds apart, under thirty a band
{
  const T = NOW - 50 * DAY
  const small = []
  for (let band = 0; band < 7; band++) for (let k = 0; k < 9; k++) small.push(card(3000 + band * 10 + k, { introducedAt: T + band * 3, lastReviewedAt: T + band * 3 }))
  const st = placementStamps(small)
  ok(st.size === 7 && small.every(c => st.has(c.introducedAt)), 'a small test (7 bands of 9 words, milliseconds apart) is one burst: all 63 are placement words', `${st.size} stamps`)
  ok(small.every(c => !inLane(c, NOW, st)), '… and none of them is read as a lesson word')
  // a lesson: one word every few seconds — never a burst, however many
  const lesson = []; for (let k = 0; k < 40; k++) lesson.push(card(4000 + k, { introducedAt: T + k * 4000 }))
  ok(placementStamps(lesson).size === 0, 'forty lesson words, four seconds apart, are not a test')
  ok(placementStamps([...small, ...lesson.map(c => ({ ...c, introducedAt: c.introducedAt + DAY }))]).size === 7, 'a test and lessons in one deck: only the test')
  const edge = []; for (let k = 0; k < 30; k++) edge.push(card(5000 + k, { introducedAt: T + k * BATCH_GAP_MS }))
  const apart = []; for (let k = 0; k < 30; k++) apart.push(card(5100 + k, { introducedAt: T + k * (BATCH_GAP_MS + 1) }))
  ok(placementStamps(edge).size === 30 && placementStamps(apart).size === 0, `a burst holds while each card follows the last within ${BATCH_GAP_MS} ms`)
  // two tests months apart are two bursts, each judged on its own
  const two = [...small, ...small.slice(0, 20).map(c => ({ ...c, wordId: c.wordId + 500, introducedAt: c.introducedAt + 30 * DAY }))]
  ok(placementStamps(two).size === 7, 'a second, smaller burst (20 cards) is not a test by itself')
}

ok(inLane(deck[0], NOW, placed), 'a word answered wrong is in the lane, wherever it came from')
ok(!inLane(deck[500], NOW, placed), 'a placement word never missed is not')
ok(inLane(deck[1005], NOW, placed), 'a word met in a lesson five weeks ago is')
ok(!inLane(deck.find(c => c.wordId === 2000), NOW, placed), 'a lesson word from 200 days ago is not')
ok(inLane(card(1, { introducedAt: NOW - (LANE_DAYS - 1) * DAY }), NOW, placed) && !inLane(card(1, { introducedAt: NOW - (LANE_DAYS + 1) * DAY }), NOW, placed), `the lane is ${LANE_DAYS} days long`)
ok(!inLane(card(1, { introducedAt: null }), NOW, placed) && inLane(card(1, { introducedAt: null, lastGrade: GRADE.AGAIN }), NOW, placed), 'an old-format card with no date: only a miss puts it in')
ok(!inLane(null, NOW, placed) && !inLane(card(1), NOW, undefined) === false, 'no card: no; no batch list: lesson rules apply')

/* ---- the gate: what holds back new words ---- */
const due = dueSoonest(deck.filter(c => c.dueAt <= NOW), NOW)
ok(due.length === 1033, 'the deck has 1,033 cards due', String(due.length))
const lane = laneDue(due, { now: NOW, placed })
ok(lane === 52, 'of which 52 are being learned (32 lesson words, 20 misses)', String(lane))
const before = paceToday({ newPerDay: 8, dueCount: due.length, reviewCap: 40, retention: null, sample: 0 })
const after = paceToday({ newPerDay: 8, dueCount: lane, reviewCap: 40, retention: 0.73, sample: 160 })
ok(after.count === 4 && after.reason === 'backlog', 'counted on the lane: 52 against a cap of 40 halves the new words — it does not stop them', JSON.stringify(after))
ok(paceToday({ newPerDay: 8, dueCount: 20, reviewCap: 40, retention: 0.73, sample: 160 }).count === 8, 'and once the lane fits in a day, the setting is back')
ok(before.count === 2, 'even counted on everything, the floor now gives a quarter', JSON.stringify(before))

/* ---- the order of the day's reviews ---- */
const day = orderReviews(due, { cap: 40, now: NOW, placed })
const isLane = c => inLane(c, NOW, placed)
ok(day.length === 40, 'a full day')
ok(day.filter(isLane).length === 32 && day.filter(c => !isLane(c)).length === 8, `the lane takes four fifths, the rest keeps ${REST_SHARE * 100}%`, `${day.filter(isLane).length} + ${day.filter(c => !isLane(c)).length}`)
ok(day.every((c, i) => isLane(c) === (i % 5 !== 4)), 'dealt four of the lane, one of the rest', day.map(c => (isLane(c) ? 'L' : 'r')).join(''))
ok(new Set(day.map(c => c.wordId)).size === 40, 'no card twice')
const laneOrder = due.filter(isLane).map(c => c.wordId); const restOrder = due.filter(c => !isLane(c)).map(c => c.wordId)
ok(day.filter(isLane).every((c, i) => c.wordId === laneOrder[i]) && day.filter(c => !isLane(c)).every((c, i) => c.wordId === restOrder[i]), 'inside each part, the order it came in (weakest memory first)')
// a sitting left half way: what remains is planned again on what remains of the cap — the day keeps its mix
for (const stop of [3, 10, 20, 30, 37]) {
  const done = day.slice(0, stop); const gone = new Set(done.map(c => c.wordId))
  const again = orderReviews(due.filter(c => !gone.has(c.wordId)), { cap: 40 - stop, now: NOW, placed })
  const whole = [...done, ...again]
  const r = whole.filter(c => !isLane(c)).length
  ok(whole.length === 40 && new Set(whole.map(c => c.wordId)).size === 40 && r >= 7 && r <= 9, `stopped after ${stop} and resumed: still about a fifth for the rest`, `${40 - r} + ${r}`)
}
// through 7.2 the same day was the forty weakest of everything
const old = due.slice(0, 40)
ok(old.filter(isLane).length < 32, 'the old order gave the lane less', `${old.filter(isLane).length} of 40`)
// the lane is small: the rest takes what it leaves
const small = due.filter(c => !isLane(c)).concat(due.filter(isLane).slice(0, 5))
const d2 = orderReviews(dueSoonest(small, NOW), { cap: 40, now: NOW, placed })
ok(d2.length === 40 && d2.filter(isLane).length === 5 && d2.slice(0, 6).filter(isLane).length === 5, 'a short lane: all of it within the first six cards, and the rest fills the day', d2.map(c => (isLane(c) ? 'L' : 'r')).join(''))
// nothing but lane: it takes the whole day
const d3 = orderReviews(due.filter(isLane), { cap: 40, now: NOW, placed })
ok(d3.length === 40 && d3.every(isLane), 'no other cards due: the lane takes the whole day')
// fewer other cards than their share
const d4 = orderReviews([...due.filter(isLane), ...due.filter(c => !isLane(c)).slice(0, 3)], { cap: 40, now: NOW, placed })
ok(d4.length === 40 && d4.filter(c => !isLane(c)).length === 3, 'three other cards due: three places, not eight')
ok(orderReviews(due, { cap: 0, now: NOW, placed }).length === 0 && orderReviews(due, { cap: -3, now: NOW, placed }).length === 0, 'the cap already used up: nothing')
ok(orderReviews([], { cap: 40, now: NOW, placed }).length === 0, 'nothing due: nothing')
ok(orderReviews(due, { cap: 7, now: NOW, placed }).length === 7 && orderReviews(due, { cap: 7, now: NOW, placed }).filter(c => !isLane(c)).length === 1, 'a small remaining cap keeps its fifth too')
ok(orderReviews(due, { cap: 2000, now: NOW, placed }).length === due.length && new Set(orderReviews(due, { cap: 2000, now: NOW, placed }).map(c => c.wordId)).size === due.length, 'a cap above everything due: everything, once')
ok(orderReviews(due, { cap: 40, now: NOW, placed, share: 0 }).every(isLane) && orderReviews(due, { cap: 40, now: NOW, placed, share: 1 }).every(c => !isLane(c)), 'a share of nothing or of everything is honoured')
ok(orderReviews(due, { cap: 2, now: NOW, placed }).every(isLane), 'a cap of 2: a fifth rounds to nothing, both go to the lane')

/* ---- the stage rule ---- */
const rung = c => ladderOf(c)
ok(metForStage(card(1, { stepIndex: V2 + 2 }), 2), 'a placement card (rung 2) has been met')
ok(metForStage(card(1, { stepIndex: V2 + 1, reps: 1 }), 1), 'a new word answered right once has been met')
ok(!metForStage(card(1, { stepIndex: V2, reps: 1, lapses: 0 }), 0), 'a new word shown and not yet answered right has not')
ok(metForStage(card(1, { stepIndex: V2, reps: 5, lapses: 1, lastGrade: GRADE.AGAIN }), 0), 'a word known for months and missed yesterday is still a word that was met (this closed every stage above rank 700 for one learner)')
ok(metForStage(card(1, { stepIndex: V2, reps: 2, lapses: 0 }), 0), 'answered more than once: met')
ok(!metForStage({ ...card(1), state: STATE.NEW }, 3) && !metForStage(null, 3), 'no card, or a card not started: not met')
ok(rung(card(1, { stepIndex: V2 + 2 })) === 2, 'the rung is read the way the app reads it')

/* ---- a new unit, a review ---- */
const G = id => ({ id })
const acc = { g01: 0.9, g02: 0.55, g03: 0.61, g04: 0.58, g05: 0.8 }
const accuracy = id => acc[id] ?? 1
const dueG = ['g05', 'g02', 'g03', 'g04'].map(G)   // longest-waiting first
const next = G('g09')
ok(pickUnit({ due: dueG, next, log: [], accuracy }).id === 'g09', 'nothing recorded yet: a new point (the weeks before were all reviews)')
ok(pickUnit({ due: dueG, next, log: undefined, accuracy }).id === 'g09' && pickUnit({ due: dueG, next, log: 'x', accuracy }).id === 'g09', 'a missing or broken log is an empty one')
let log = noteTurn([], { id: 'g09', isNew: true, day: '2026-12-15' })
ok(pickUnit({ due: dueG, next: G('g10'), log, accuracy }).id === 'g02', 'after a new point: a review — the weakest due point, not the one due longest')
log = noteTurn(log, { id: 'g02', isNew: false, day: '2026-12-17' })
ok(pickUnit({ due: dueG, next: G('g10'), log, accuracy }).id === 'g10', 'after a review: a new point')
log = noteTurn(log, { id: 'g10', isNew: true })
ok(pickUnit({ due: dueG, next: G('g11'), log, accuracy }).id === 'g04', 'the next review is not the one just reviewed, though it is still the weakest')
log = noteTurn(noteTurn(log, { id: 'g04', isNew: false }), { id: 'g11', isNew: true })
ok(pickUnit({ due: dueG, next: G('g12'), log, accuracy }).id === 'g03', '… nor the one before it')
log = noteTurn(noteTurn(log, { id: 'g03', isNew: false }), { id: 'g12', isNew: true })
ok(pickUnit({ due: dueG, next: G('g13'), log, accuracy }).id === 'g02', 'two turns later it may come back')
ok(pickUnit({ due: [G('g02')], next: G('g13'), log: [{ id: 'g02', k: 'r' }, { id: 'g12', k: 'n' }], accuracy }).id === 'g02', 'the only due point is reviewed again rather than nothing')
ok(pickUnit({ due: [], next, log: [{ id: 'g08', k: 'n' }], accuracy }).id === 'g09', 'nothing due: a new point, whoever\'s turn it was')
ok(pickUnit({ due: dueG, next: null, log: [{ id: 'g02', k: 'r' }], accuracy }).id === 'g04', 'every point met: reviews only, still not the same one twice')
ok(pickUnit({ due: [], next: null, log: [], accuracy }) === null, 'nothing due and nothing new: no slot')
ok(pickUnit({ due: [G('a'), G('b'), G('c')], next: null, log: [] }).id === 'a', 'equally weak points: the one due longest')
// eight weeks of two slots: one new point a week
{
  let lg = []; let opened = 0; let nextN = 9; const reviewed = []
  for (let slot = 0; slot < 16; slot++) {
    const p = pickUnit({ due: dueG, next: G('g' + String(nextN).padStart(2, '0')), log: lg, accuracy })
    const isNew = !dueG.some(g => g.id === p.id)
    if (isNew) { opened++; nextN++ } else reviewed.push(p.id)
    lg = noteTurn(lg, { id: p.id, isNew })
  }
  ok(opened === 8 && reviewed.length === 8, 'sixteen slots: eight new points and eight reviews', `${opened} new, ${reviewed.length} reviews`)
  ok(reviewed.every((id, i) => id !== reviewed[i - 1] && id !== reviewed[i - 2]), 'no point is the review twice in three turns', reviewed.join(' '))
  ok(lg.length === 16, 'the log keeps the last sixteen turns')
}
// a kind whose turn comes every sixth lesson, 13 units, right 60–90% of the time: the course goes on, and nothing is asked again and again
for (const p of [0.6, 0.75, 0.9]) {
  const units = Array.from({ length: 13 }, (_, i) => G(`e${i + 1}`)); const rows = new Map(); let lg = []; const took = []
  let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 }
  for (let turn = 0; turn < 40; turn++) {
    const t = NOW + turn * 6 * 86400000
    const due = units.filter(u => rows.get(u.id)?.dueAt <= t).sort((a, b) => rows.get(a.id).dueAt - rows.get(b.id).dueAt)
    const u = pickUnit({ due, next: units.find(u => !rows.has(u.id)) || null, log: lg, accuracy: id => rows.get(id).correct / rows.get(id).attempts })
    if (!u) continue
    const right = Array.from({ length: 5 }, rnd).filter(x => x < p).length; const had = rows.get(u.id)
    rows.set(u.id, { ...schedule(had || newCard(u.id, t), gradeFromRatio(right, 5), t, CONCEPT_SRS), correct: (had?.correct || 0) + right, attempts: (had?.attempts || 0) + 5 })
    lg = noteTurn(lg, { id: u.id, isNew: !had }); took.push(u.id)
    if (turn === 25) ok(rows.size === 13, `${p}: 26 turns open all 13 units`, `${rows.size}: ${took.join(' ')}`)
  }
  ok(took.every((id, i) => i < 2 || id !== took[i - 1] || id !== took[i - 2]), `${p}: no unit three turns running`, took.join(' '))
  ok(Math.max(...units.map(u => took.slice(0, 26).filter(id => id === u.id).length)) <= 4, `${p}: none comes more than four times while others are new`, took.join(' '))
  const after = took.slice(26)
  ok(after.length < 8 || new Set(after).size >= 6, `${p}: with all of them open it is not the same few that come`, after.join(' '))
}
ok(noteTurn(null, { id: 'g01', isNew: true })[0].k === 'n' && noteTurn('x', { id: 7, isNew: false })[0].id === '7', 'noteTurn starts a log from nothing')

console.log(`lane: ${n} checks ok`)
