#!/usr/bin/env node
/**
 * v7.3.1 — taking stock of the old pile (lib/inventory.js).
 *   node scripts/test-inventory.mjs
 */
import { inPile, stockCount, spreadDays, stockVerdict, unitOf, stockDue, pileOf, PILE_DAYS, SLOW_MS, STOCK_BUSY, STOCK_DAY, STOCK_LARGE, STOCK_LARGE_PILE } from '../src/lib/inventory.js'
import { placementStamps, inLane, orderReviews } from '../src/lib/lane.js'
import { GRADE, STATE } from '../src/lib/srs.js'
import { dueSoonest } from '../src/lib/wordsrs.js'

let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}
const DAY = 86400000
const NOW = new Date(2026, 11, 15, 20, 30).getTime()
const card = (wordId, o = {}) => ({
  wordId, state: STATE.REVIEW, ease: 5, intervalDays: 12, stepIndex: 102, reps: 1, lapses: 0, streak: 1,
  lastGrade: GRADE.GOOD, lastReviewedAt: NOW - 120 * DAY, introducedAt: NOW - 120 * DAY, dueAt: NOW - 100 * DAY, ...o
})
const TEST_AT = NOW - 120 * DAY
const deck = []
for (let id = 1; id <= 800; id++) deck.push(card(id, { introducedAt: TEST_AT, lastReviewedAt: TEST_AT, dueAt: TEST_AT + 12 * DAY }))
const placed = placementStamps(deck)

/* ---- what is in the pile ---- */
ok(inPile(deck[0], NOW, placed), 'a placement card three months overdue is in the pile')
ok(!inPile(card(1, { introducedAt: TEST_AT, dueAt: NOW - (PILE_DAYS - 1) * DAY }), NOW, placed) && inPile(card(1, { introducedAt: TEST_AT, dueAt: NOW - (PILE_DAYS + 1) * DAY }), NOW, placed), `overdue by more than ${PILE_DAYS} days`)
ok(!inPile(card(1, { introducedAt: TEST_AT, dueAt: NOW + DAY }), NOW, placed), 'a card not due is not')
ok(!inPile(card(1, { introducedAt: TEST_AT, lastGrade: GRADE.AGAIN }), NOW, placed), 'a missed word is the review\'s, however overdue')
ok(!inPile(card(900, { introducedAt: NOW - 40 * DAY, dueAt: NOW - 30 * DAY }), NOW, placed), 'so is a word from a lesson six weeks ago: one tap must not send it months away')
ok(inPile(card(900, { introducedAt: NOW - 200 * DAY, dueAt: NOW - 30 * DAY }), NOW, placed), 'an old lesson word a month overdue is in the pile')
ok(!inPile({ ...card(1), state: STATE.NEW }, NOW, placed) && !inPile(null, NOW, placed), 'no card, or one not started: no')
for (const c of deck.slice(0, 50)) ok(!(inPile(c, NOW, placed) && inLane(c, NOW, placed)), 'never both in the pile and in the lane')

/* ---- how many a day, and how far the right ones go ---- */
ok(stockCount(0) === 0 && stockCount(7) === 7 && stockCount(435) === 60 && stockCount(748) === 60 && stockCount(1794) === 100 && stockCount(1200) === 60, 'sixty a day, a hundred while the pile is very large, never more than there are')
// v7.3.1: fewer while the words being learned do not fit in a day — every miss here is one more of them
ok(STOCK_BUSY === 40 && STOCK_DAY === 60 && STOCK_LARGE === 100 && STOCK_LARGE_PILE === 1200, 'forty, sixty, a hundred; very large is over 1,200')
ok(stockCount(748, { laneDue: 61, cap: 60 }) === 40 && stockCount(1794, { laneDue: 173, cap: 40 }) === 40 && stockCount(435, { laneDue: 41, cap: 40 }) === 40, 'the lane is over the day\'s cap: forty, however large the pile')
ok(stockCount(748, { laneDue: 60, cap: 60 }) === 60 && stockCount(1794, { laneDue: 80, cap: 80 }) === 100 && stockCount(1794, { laneDue: 0, cap: 40 }) === 100, 'the lane fits (at the cap is still a fit): sixty, or a hundred of a very large pile')
ok(stockCount(25, { laneDue: 500, cap: 40 }) === 25 && stockCount(40, { laneDue: 500, cap: 40 }) === 40 && stockCount(41, { laneDue: 500, cap: 40 }) === 40 && stockCount(0, { laneDue: 500, cap: 40 }) === 0, 'never more than there are, and nothing of an empty pile')
ok(stockCount(748) === 60 && stockCount(748, {}) === 60 && stockCount(748, { laneDue: 61 }) === 40 && stockCount(748, { cap: 10 }) === 60, 'not told about the lane: as if it were empty, against a cap of sixty')
ok(stockCount(-5) === 0 && stockCount(undefined) === 0 && stockCount(NaN, { laneDue: 3 }) === 0 && stockCount(7.9) === 7, 'a size that is not a count of cards gives no cards that are not there')
// the three learners' piles on 2026-12-14, at the caps the simulation recommended
ok(spreadDays(748, 60) === 55 && spreadDays(1794, 80) === 99 && spreadDays(435, 60) === 45, 'the windows the simulation used: 30–85, 30–129 and 30–75 days', `${spreadDays(748, 60)} ${spreadDays(1794, 80)} ${spreadDays(435, 60)}`)
ok(spreadDays(748, 40) > spreadDays(748, 60), 'a smaller daily cap needs a longer window')
ok(spreadDays(5, 60) === 45 && spreadDays(100000, 40) === 180, 'never under 45 days, never over 180')
ok(stockVerdict({ correct: true, ms: 2500 }) === 'pass' && stockVerdict({ correct: true, ms: SLOW_MS }) === 'slow' && stockVerdict({ correct: true, ms: SLOW_MS - 1 }) === 'pass', 'right and quick passes; right at six seconds is slow')
ok(stockVerdict({ correct: false, ms: 900 }) === 'miss' && stockVerdict({ correct: true, unknown: true, ms: 900 }) === 'miss' && stockVerdict({ correct: false, unknown: true }) === 'miss', 'wrong or 不知道 is a miss')

/* ---- the spread ---- */
const us = []; for (let id = 1; id <= 2801; id++) us.push(unitOf(id, 20261215))
ok(us.every(u => u >= 0 && u < 1), 'a number in [0, 1)')
ok(unitOf(77, 3) === unitOf(77, 3) && unitOf(77, 3) !== unitOf(77, 4) && unitOf(77, 3) !== unitOf(78, 3), 'the same for one word on one day, different otherwise')
const bins = new Array(10).fill(0); for (const u of us) bins[Math.floor(u * 10)]++
ok(Math.min(...bins) > 220 && Math.max(...bins) < 340, 'even over the range (ten bins of 2,801 words)', bins.join(' '))
const o = { now: NOW, pileSize: 748, reviewCap: 60, salt: 20261215 }
const days = id => (stockDue(id, 'pass', o) - NOW) / DAY
const all = []; for (let id = 1; id <= 748; id++) all.push(days(id))
ok(Math.min(...all) >= 30 && Math.max(...all) <= 85, 'a pass comes back in 30 to 85 days (this pile, this cap)', `${Math.min(...all).toFixed(1)}–${Math.max(...all).toFixed(1)}`)
// the point of the spread: no evening on which the pile comes back
const perDay = new Map(); for (const d of all) perDay.set(Math.floor(d), (perDay.get(Math.floor(d)) || 0) + 1)
ok(Math.max(...perDay.values()) <= 30, 'no day gets more than a small share of the pile back', `most on one day: ${Math.max(...perDay.values())} of 748`)
const slow = []; for (let id = 1; id <= 300; id++) slow.push((stockDue(id, 'slow', o) - NOW) / DAY)
ok(Math.min(...slow) >= 14 && Math.max(...slow) <= 21, 'a slow pass comes back in two to three weeks')
ok(Number.isInteger(stockDue(5, 'pass', o)), 'a whole number of milliseconds')
// expanding: a word waits as long again as it has lasted since its last real review (30–365 days, ±15%)
{
  const after = (lastedDays, id = 9) => (stockDue(id, 'pass', { ...o, since: NOW - lastedDays * DAY }) - NOW) / DAY
  const span = (lasted) => { const v = []; for (let id = 1; id <= 2801; id++) v.push(after(lasted, id)); return [Math.min(...v), Math.max(...v)] }
  const [a1, b1] = span(60)
  ok(a1 >= 60 * 0.85 - 0.01 && b1 <= 60 * 1.15 + 0.01, 'lasted 60 days without a review: back in about 60 (51–69)', `${a1.toFixed(1)}–${b1.toFixed(1)}`)
  const [a2, b2] = span(10)
  ok(a2 >= 30 * 0.85 - 0.01 && b2 <= 30 * 1.15 + 0.01, 'lasted only 10 days: still at least about a month', `${a2.toFixed(1)}–${b2.toFixed(1)}`)
  const [a3, b3] = span(900)
  ok(a3 >= 365 * 0.85 - 0.01 && b3 <= 365 * 1.15 + 0.01, 'lasted years: about a year, never more', `${a3.toFixed(1)}–${b3.toFixed(1)}`)
  // the same word passing again and again: the gaps grow (taking stock never moves lastReviewedAt)
  let t = NOW; const since = NOW - 45 * DAY; const gaps = []
  for (let k = 0; k < 6; k++) { const due = stockDue(77, 'pass', { now: t, since, salt: k }); gaps.push(Math.round((due - t) / DAY)); t = due }
  ok(gaps.every((g, i) => i === 0 || g > gaps[i - 1] || g >= 365 * 0.85), 'passing again and again: each gap longer than the last, up to a year', gaps.join(' → '))
  ok((stockDue(5, 'slow', { ...o, since: NOW - 300 * DAY }) - NOW) / DAY <= 21, 'a slow pass is two to three weeks whatever the history')
  ok(after(60, 5) === after(60, 5), 'the same for one word on one day')
  ok((stockDue(5, 'pass', { ...o, since: null }) - NOW) / DAY >= 30 && (stockDue(5, 'pass', { ...o, since: NOW + DAY }) - NOW) / DAY >= 30, 'no last review, or one in the future: the first rule, still at least a month')
  // sixty words passed on one evening, all last seen on the same day 110 days ago (the worst case: one placement batch):
  // they come back over a month, not on one evening (a pile is worked through 40–100 a day, so this is a day's batch)
  const back = new Map(); for (let id = 1; id <= 60; id++) { const d = Math.floor(after(110, id * 37)); back.set(d, (back.get(d) || 0) + 1) }
  ok(back.size >= 20 && Math.max(...back.values()) <= 8, 'one evening\'s passes do not come back on one evening', `${back.size} days, at most ${Math.max(...back.values())} on one`)
}

/* ---- the pile and the review do not share cards ---- */
const due = dueSoonest(deck.filter(c => c.dueAt <= NOW), NOW)
const pile = pileOf(due, { now: NOW, placed })
ok(pile.length === 800 && pile[0].wordId === due[0].wordId, 'the pile, in the order the due cards came in')
const rest = due.filter(c => !inPile(c, NOW, placed))
ok(orderReviews(rest, { cap: 40, now: NOW, placed }).length === 0, 'a deck that is all pile leaves the review empty: the review is given what is not in the pile')

console.log(`inventory: ${n} checks ok`)
