/**
 * v7.0.5 — the day's row and the weekend results are never written over
 * with less than the server already has.
 *
 *   node scripts/test-day-row.mjs
 *
 * (The store-level path — a reload with today's write still queued — is
 * played in a real browser by _work/repro: the server's counts survive it.)
 */
import assert from 'node:assert/strict'
import { mergeDayRow } from '../src/lib/dayRow.js'
import { mergeExams, addExam } from '../src/lib/exam.js'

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

// the weekend results: a result kept only on this device survives a load
{
  const mine = addExam([], { week: '2026-12-07', pct: 82, monthly: false, sections: {}, causes: {} }, { at: Date.parse('2026-12-12T11:00:00+08:00') })
  const theirs = [{ week: '2026-11-30', pct: 70 }]
  const merged = mergeExams(theirs, mine)
  ok(merged.length === 2 && merged.map(e => e.week).join() === '2026-11-30,2026-12-07', 'a paper finished while its upload failed is not dropped by the server\'s copy')
  ok(mergeExams([{ week: '2026-12-07', pct: 90 }], [{ week: '2026-12-07', pct: 82 }])[0].pct === 90, 'the same week on both: the server\'s row')
  ok(mergeExams(undefined, undefined).length === 0, 'nothing on either side')
}

console.log(`day-row: ${n} checks ok`)
