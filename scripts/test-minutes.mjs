#!/usr/bin/env node
/**
 * v7.3.1 — the minutes the home screen shows (lib/minutes.js).
 *   node scripts/test-minutes.mjs
 */
import {
  reviewSeconds, shownFor, STOCK_MINUTES, NEW_SECONDS, FEEDBACK_SECONDS, REVIEW_SECONDS,
  REVIEW_SECONDS_MIN, REVIEW_SECONDS_MAX, REVIEW_SAMPLE_MIN, OTHER_SHARE
} from '../src/lib/minutes.js'

let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}
const near = (a, b) => Math.abs(a - b) < 1e-9
const rows = (list, mode = 'meaning') => list.map(ms => ({ mode, elapsed_ms: ms, grade: 2 }))

/* ---- the learner's own seconds per review ---- */
ok(reviewSeconds([]) === REVIEW_SECONDS && reviewSeconds(null) === REVIEW_SECONDS && reviewSeconds(undefined) === REVIEW_SECONDS, 'no rows: twelve seconds')
ok(reviewSeconds(rows(new Array(REVIEW_SAMPLE_MIN - 1).fill(9000))) === REVIEW_SECONDS, 'too few timed reviews are not a measurement')
ok(reviewSeconds(rows(new Array(REVIEW_SAMPLE_MIN).fill(9000))) === 9, 'ten of them are')
ok(reviewSeconds(rows([8000, 9000, 9000, 10000, 11000, 12000, 13000, 14000, 15000, 16000, 300000])) === 12, 'the median: one card left open for five minutes does not move it')
ok(reviewSeconds(rows([8000, 9000, 9000, 10000, 11000, 13000, 13000, 14000, 15000, 16000])) === 12, 'an even count: between the two in the middle')
ok(reviewSeconds(rows(new Array(20).fill(1500))) === REVIEW_SECONDS_MIN && reviewSeconds(rows(new Array(20).fill(95000))) === REVIEW_SECONDS_MAX, 'kept between 6 and 30 seconds')
// a new word's first test is not a review; rows without a time (the server's older rows, a void item) are left out
const mixed = [...rows(new Array(12).fill(10000)), ...rows(new Array(30).fill(40000), 'learn'), ...new Array(30).fill({ mode: 'spell', elapsed_ms: null }), { mode: 'spell' }, null, { mode: 'cloze', elapsed_ms: 0 }, { mode: 'cloze', elapsed_ms: 'x' }]
ok(reviewSeconds(mixed) === 10, 'learn rows and rows without a time are not counted', String(reviewSeconds(mixed)))
ok(reviewSeconds([...rows(new Array(5).fill(10000)), ...rows(new Array(30).fill(40000), 'learn')]) === REVIEW_SECONDS, '… and do not make up the sample either')
ok(reviewSeconds(rows(['9000', '9000', '9000', '9000', '9000', '9000', '9000', '9000', '9000', '9000'])) === 9, 'a number that arrived as text is still a number')

/* ---- what a period is shown to take ---- */
ok(near(shownFor('stock', 60), 60 * STOCK_MINUTES) && Math.round(shownFor('stock', 60)) === 4 && Math.round(shownFor('stock', 100)) === 7, 'the stock-taking: four seconds a word — 60 words about 4 minutes, 100 about 7')
ok(near(shownFor('review', 40, 12), 40 * (12 + FEEDBACK_SECONDS) / 60) && shownFor('review', 40, 12) === 10, 'forty reviews at twelve seconds and three for the sheet: ten minutes')
ok(near(shownFor('review', 40), shownFor('review', 40, REVIEW_SECONDS)), 'no measurement given: the fallback')
ok(shownFor('learn', 8) === 8 * NEW_SECONDS / 60 && shownFor('learn', 8) === 4, 'eight new words: four minutes')
ok(near(shownFor('grammar', 14), 14 * OTHER_SHARE) && near(shownFor('listen', 20), 7) && near(shownFor('summary', 3), 3 * OTHER_SHARE), 'every other period: about a third of its planned minutes')
ok(shownFor('series', 5) === 5, 'v7.4: an episode of the series is shown at its five minutes (it is mostly sound, played at its own speed)')
ok(shownFor('stock', 0) === 0 && shownFor('review', -4, 12) === 0 && shownFor('learn', undefined) === 0 && shownFor('parts', NaN) === 0, 'nothing to do is no minutes, whatever is handed in')
// the day the three learners have now: no new words, forty reviews, a class day's taught periods (the plan said 60 and more)
const day = shownFor('stock', 60) + shownFor('review', 40, 12) + shownFor('learn', 0) + [7, 14, 12, 4, 6, 3].reduce((a, m, i) => a + shownFor(['parts', 'grammar', 'read', 'play', 'listen', 'summary'][i], m), 0)
ok(day > 25 && day < 35, 'such a day is shown as about half an hour, not an hour', day.toFixed(1))

console.log(`minutes: ${n} checks ok`)
