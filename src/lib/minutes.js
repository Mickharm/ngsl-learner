/**
 * The minutes the home page shows (v9). Pure, and for display only: nothing is planned from them.
 *
 * Measured in v8: a new word takes about half a minute, a word of the old pile four seconds, five to a screen. In v9
 * by the robot, waiting as long as somebody needs who reads a hundred words a minute: a word asked together with
 * others five to six seconds, one that is spelled or used seven to twelve, a new word thirty; the example questions
 * and the rescue of a set with four mistakes, a minute. The day's clips are measured: 2.7 at a brisk reader's pace,
 * three short ones or two long ones. ESTIMATES, until they have been measured: the minutes of the lessons and texts,
 * which were rewritten.
 */
import { setsOf } from './day.js'

export const SECONDS = Object.freeze({
  tap: 6,        // rungs 0–2: several words on a screen
  spell: 13,     // rungs 3 and 4: spelled, typed
  warm: 4,
  follow: 50,    // a set's example questions and its rescue
  learn: 30
})
/** By type (今日一課, 讀・看・說) or station. (series, story: measured, somebody who reads 100 words a minute; the lessons and talk: worked out from what they show, for the same reader, replies typed on a phone.) */
const FIXED = Object.freeze({ listen: 3, grammar: 3, spelling: 3, essentials: 3, parts: 3, series: 4, story: 4, talk: 5 })
export const PAPER_MINUTES = 12
/** One word of 大掃除 (StockView). */
export const STOCK_MINUTES = SECONDS.warm / 60

/**
 * @param {{ warm:number[], due:number[] }} review   the words (day.js)
 * @param {(id:number) => number} rungOf
 */
export function reviewMinutes (review, rungOf) {
  const words = review.due.reduce((a, id) => a + (rungOf(id) >= 3 ? SECONDS.spell : SECONDS.tap), 0)
  const follow = review.due.length ? setsOf(review) * SECONDS.follow : 0
  return (words + review.warm.length * SECONDS.warm + follow) / 60
}
export const learnMinutes = n => n * SECONDS.learn / 60
export const fixedMinutes = key => FIXED[key] || 0
