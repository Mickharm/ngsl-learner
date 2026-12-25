#!/usr/bin/env node
/**
 * The minutes the home page shows (lib/minutes.js, v9).
 *   node scripts/test-minutes.mjs
 */
import { SECONDS, STOCK_MINUTES, PAPER_MINUTES, reviewMinutes, learnMinutes, fixedMinutes } from '../src/lib/minutes.js'
import { freezeReview, TYPES, STATIONS } from '../src/lib/day.js'

let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}
const near = (a, b) => Math.abs(a - b) < 1e-9
const review = (due, warm = 0) => ({ due: Array.from({ length: due }, (_, i) => i), warm: Array.from({ length: warm }, (_, i) => 1000 + i) })

/* ---- the review: by the word and its rung, and by the set ---- */
ok(near(reviewMinutes(review(12), () => 1) * 60, 12 * SECONDS.tap + SECONDS.follow), 'a set of twelve on group screens, and what follows its mistakes')
ok(near(reviewMinutes(review(12), () => 3) * 60, 12 * SECONDS.spell + SECONDS.follow) && SECONDS.spell > SECONDS.tap, 'spelled words take longer')
ok(near(reviewMinutes(review(12, 10), id => (id < 6 ? 2 : 4)) * 60, 6 * SECONDS.tap + 6 * SECONDS.spell + 10 * SECONDS.warm + SECONDS.follow), 'a warm-up word four seconds; the rung decides the rest')
ok(near(reviewMinutes(review(0, 10), () => 0) * 60, 10 * SECONDS.warm), 'a warm-up alone has no mistakes to follow up')
ok(reviewMinutes(review(0), () => 0) === 0, 'nothing to review: no minutes')
ok(near(reviewMinutes(review(36), () => 0) * 60, 36 * SECONDS.tap + 3 * SECONDS.follow), 'three sets, three times the questions after them')

/* ---- the others ---- */
ok(learnMinutes(8) === 4 && learnMinutes(0) === 0, 'eight new words: four minutes')
for (const k of ['listen', ...Object.keys(TYPES)]) ok(fixedMinutes(k) >= 3 && fixedMinutes(k) <= 5, `${k}: three to five minutes`, String(fixedMinutes(k)))
ok(fixedMinutes('play') === 0, 'what is not part of the day has none')
ok(near(STOCK_MINUTES * 60, 4) && PAPER_MINUTES === 12, 'the old pile by the word; the paper')

/* ---- the day of the spec: 20 to 25 minutes at a cap of 40 ---- */
{
  const pile = Array.from({ length: 300 }, (_, i) => 5000 + i)
  // 40 due words on rungs 0–4 as the learners have them: about a quarter is spelled
  const rung = id => (id % 4 === 0 ? 3 : id % 3)
  const day = freezeReview({ due: review(40).due, pile })
  const all = [reviewMinutes(day, rung), learnMinutes(5), fixedMinutes('listen'), fixedMinutes('grammar'), fixedMinutes('series')]
  const sum = all.reduce((a, b) => a + b, 0)
  ok(all.length === STATIONS.length && sum >= 20 && sum <= 26, 'forty reviews with their warm-up, five new words, and the other three', all.map(m => m.toFixed(1)).join(' + ') + ' = ' + sum.toFixed(1))
}

console.log(`minutes: ${n} checks ok`)
