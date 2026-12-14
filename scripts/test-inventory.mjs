#!/usr/bin/env node
/**
 * v7.3.1 — taking stock of the old pile (lib/inventory.js).
 *   node scripts/test-inventory.mjs
 */
import { inPile, stockCount, spreadDays, stockVerdict, unitOf, stockDue, pileOf, PILE_DAYS, SLOW_MS } from '../src/lib/inventory.js'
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

/* ---- the pile and the review do not share cards ---- */
const due = dueSoonest(deck.filter(c => c.dueAt <= NOW), NOW)
const pile = pileOf(due, { now: NOW, placed })
ok(pile.length === 800 && pile[0].wordId === due[0].wordId, 'the pile, in the order the due cards came in')
const rest = due.filter(c => !inPile(c, NOW, placed))
ok(orderReviews(rest, { cap: 40, now: NOW, placed }).length === 0, 'a deck that is all pile leaves the review empty: the review is given what is not in the pile')

console.log(`inventory: ${n} checks ok`)
