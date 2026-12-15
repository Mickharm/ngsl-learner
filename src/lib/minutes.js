/**
 * v7.3.1 — the minutes the home screen SHOWS. Pure.
 *
 * The day's plan (session.fixedMinutes) prices a review at 0.7 minutes and a
 * new word at 1.4. Read against the learners' own rows (2026-12-14) that is
 * four to five times too much: the median review is answered in 3 to 5
 * seconds, a new word takes about half a minute, and a day planned at
 * "約 60 分鐘" is over in 16 to 21.
 *
 * The plan is left alone — it is what sizes the listening period, and changing
 * its prices would change how long listening is. What is shown is counted
 * apart, here, from what was measured:
 *
 *   stock-taking   four seconds a word
 *   review         the learner's own median time to answer — never counted
 *                  under six seconds — plus three to read what the sheet
 *                  says. All three learners' medians (3–5 s) are under that
 *                  floor today, so each of them is shown nine seconds a
 *                  review: the floor is what is displayed, the measurement
 *                  only matters for a learner slower than that.
 *   new word       half a minute
 *   the series     its five minutes (v7.4): an episode is mostly sound that
 *                  plays at its own speed — twenty lines heard, then read,
 *                  its sayings and five questions — and was written to fill
 *                  them; nothing was planned generously to be scaled down
 *   the rest       about a third of the minutes the plan gives them
 */

/** Minutes one word of the stock-taking takes (four seconds). */
export const STOCK_MINUTES = 0.07
/** Seconds for one new word: met, then tested. */
export const NEW_SECONDS = 30
/** Seconds spent on the answer sheet after a review. */
export const FEEDBACK_SECONDS = 3
/** A learner with too few timed reviews to take a median of. */
export const REVIEW_SECONDS = 12
export const REVIEW_SECONDS_MIN = 6
export const REVIEW_SECONDS_MAX = 30
/** Fewer timed reviews than this are not a measurement. */
export const REVIEW_SAMPLE_MIN = 10
/** The share of its planned minutes a taught period (grammar, a story, listening…) really takes. */
export const OTHER_SHARE = 0.35

/**
 * Seconds this learner takes to answer one review: the median `elapsed_ms` of
 * their reviews (a new word's first test is not a review), kept between 6 and
 * 30 seconds — one card left open over lunch is not a pace, and a median
 * under six seconds (where all three learners are today) is counted as six.
 * The time on the answer sheet is not in it (see FEEDBACK_SECONDS).
 *
 * @param {Array<{mode?:string, elapsed_ms?:number|null}>} rows  review_log rows
 * @returns {number} seconds
 */
export function reviewSeconds (rows) {
  const ms = []
  for (const r of rows || []) {
    if (!r || r.mode === 'learn') continue
    // a row written before the time was kept has none (null is not zero seconds)
    if (r.elapsed_ms == null) continue
    const t = Number(r.elapsed_ms)
    if (Number.isFinite(t) && t > 0) ms.push(t)
  }
  if (ms.length < REVIEW_SAMPLE_MIN) return REVIEW_SECONDS
  ms.sort((a, b) => a - b)
  const mid = ms.length >> 1
  const median = ms.length % 2 ? ms[mid] : (ms[mid - 1] + ms[mid]) / 2
  return Math.min(REVIEW_SECONDS_MAX, Math.max(REVIEW_SECONDS_MIN, median / 1000))
}

/**
 * Minutes one period is shown to take.
 *
 * @param {string} key  the period (session.js PHASES)
 * @param {number} n    words, for the stock-taking, the review and new words; the period's planned minutes otherwise
 * @param {number} [answerSeconds]  reviewSeconds() of this learner
 * @returns {number} minutes, not rounded
 */
export function shownFor (key, n, answerSeconds = REVIEW_SECONDS) {
  const count = Math.max(0, Number(n) || 0)
  if (key === 'stock') return count * STOCK_MINUTES
  if (key === 'review') return count * (answerSeconds + FEEDBACK_SECONDS) / 60
  if (key === 'learn') return count * NEW_SECONDS / 60
  if (key === 'series') return count
  return count * OTHER_SHARE
}
