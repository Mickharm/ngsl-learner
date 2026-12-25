/**
 * v7.0.5 — the day's row is never written over with less than the server
 * already has; v9 — nor with what another device added in the meantime.
 *
 *   node scripts/test-day-row.mjs
 *
 * (The stores' own path — a reload with today's write still queued, two
 * devices, midnight — is in test-stores.mjs.)
 */
import assert from 'node:assert/strict'
import { mergeDayRow, rebaseDayRow, floorRow, isBehind } from '../src/lib/dayRow.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const blank = day => ({ day, new_count: 0, review_count: 0, correct_count: 0, total_count: 0, seconds: 0, article_done: false, article_correct: 0, article_total: 0, completed: false })

const server = { day: '2026-12-07', new_count: 8, review_count: 20, correct_count: 22, total_count: 28, seconds: 1500, article_done: false, article_correct: 0, article_total: 0, completed: false, user_id: 'u' }

// answers given on a device that had not read the row yet (a reload, offline): added on top
{
  const r = mergeDayRow(server, { adds: { review_count: 3, total_count: 3, correct_count: 2 } }, '2026-12-07', blank)
  ok(r.review_count === 23 && r.total_count === 31 && r.correct_count === 24 && r.new_count === 8, 'counts made before the row was read are added to it, not written over it')
}
// what is set (time on task, the article's score, completed) is the larger / either
{
  const r = mergeDayRow(server, { sets: { seconds: 900, completed: true, article_correct: 4, article_total: 6, article_done: true } }, '2026-12-07', blank)
  ok(r.seconds === 1500, 'a shorter clock on this device does not shorten the day')
  ok(r.completed === true && r.article_done === true && r.article_correct === 4 && r.article_total === 6, 'flags and scores set here are kept')
  const back = mergeDayRow({ ...server, completed: true }, { sets: { completed: false } }, '2026-12-07', blank)
  ok(back.completed === true, 'a flag already on stays on')
}
// no row on the server yet: this device's counts are the day
{
  const r = mergeDayRow(null, { adds: { total_count: 5, new_count: 5 }, sets: { seconds: 300 } }, '2026-12-08', blank)
  ok(r.day === '2026-12-08' && r.total_count === 5 && r.new_count === 5 && r.seconds === 300 && r.review_count === 0, 'a new day starts from this device\'s counts')
}
// nothing to add: the server's row as it is (the case that used to write zeros)
{
  const r = mergeDayRow(server, {}, '2026-12-07', blank)
  ok(r.total_count === 28 && r.review_count === 20 && r.seconds === 1500, 'with nothing new, the row is the server\'s — never a blank day')
}

/* ---- v9: one day on two devices ---- */
{
  const day = '2026-12-07'
  const at = (o = {}) => ({ ...server, ...o })
  const pick = r => [r.review_count, r.correct_count, r.total_count, r.article_correct, r.seconds]
  // both read the same row; the tablet wrote three answers, now the phone writes five
  const base = at()
  const phone = at({ review_count: 25, correct_count: 26, total_count: 33, seconds: 1560 })
  const theirs = at({ review_count: 23, correct_count: 24, total_count: 31, article_correct: 4, seconds: 1540 })
  ok(pick(rebaseDayRow(theirs, { mine: phone, base }, day, blank)).join() === '28,28,36,4,1600', 'what each added since it last looked is in the row, time too')
  ok(pick(rebaseDayRow(base, { mine: phone, base }, day, blank)).join() === pick(phone).join(), 'nobody wrote in between: this device\'s row as it is')
  // the write arrived, the answer to it did not: the server's row is one this device has sent
  const sent = at({ review_count: 24, correct_count: 25, total_count: 32 })
  ok(pick(rebaseDayRow(sent, { mine: phone, base, sent: [sent] }, day, blank)).join() === pick(phone).join(), 'a write that arrived unheard is not counted twice')
  ok(rebaseDayRow(sent, { mine: phone, base }, day, blank).review_count === 29, '(it would have been)')
  // no row (deleted, or a new day), and a write queued by v8, which did not say what it was built on
  ok(pick(rebaseDayRow(null, { mine: phone, base: null, sent: [] }, day, blank)).join() === pick(phone).join(), 'no row on the server: this device\'s counts are the day')
  ok(pick(rebaseDayRow(theirs, { mine: phone }, day, blank)).join() === '25,26,33,4,1560', 'not known what it was built on: the larger of each count, never less')
  ok(rebaseDayRow(at({ completed: true }), { mine: at({ article_done: true }), base }, day, blank).completed === true && rebaseDayRow(theirs, { mine: at({ article_done: true }), base }, day, blank).article_done === true, 'a flag is on if it is on in either')
  // counts only grow: a device whose row was read again (smaller) takes nothing away
  ok(rebaseDayRow(theirs, { mine: at({ review_count: 10 }), base }, day, blank).review_count === 23, 'less than it was built on adds nothing')
  // … and nor does an old app that writes the day over with its own few
  const few = at({ new_count: 0, review_count: 1, correct_count: 1, total_count: 1, seconds: 40, completed: true })
  ok(pick(rebaseDayRow(few, { mine: phone, base }, day, blank)).join() === pick(phone).join() && rebaseDayRow(few, { mine: phone, base }, day, blank).completed === true, 'the server has less than it had: what was seen there counts, and what was added since')
  ok(pick(rebaseDayRow(few, { mine: base, base }, day, blank)).join() === pick(base).join() && isBehind(few, base) && !isBehind(theirs, base) && !isBehind(null, base) && !isBehind(few, null), 'that is noticed')
  ok(pick(floorRow(at({ review_count: 30, seconds: 40 }), base)).join() === '30,22,28,0,1500' && floorRow(null, base) === null && floorRow(few, null) === few, 'each count by itself; a row that is gone stays gone')
  ok(rebaseDayRow(null, { mine: base, base }, day, blank).total_count === 0, 'progress that was reset elsewhere does not come back')
  ok(rebaseDayRow(theirs, { mine: phone, base }, day, blank).user_id === 'u' && rebaseDayRow(theirs, { mine: phone, base }, day, blank).day === day, 'the rest of the row stays')
}

console.log(`day-row: ${n} checks ok`)
