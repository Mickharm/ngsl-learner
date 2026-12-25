/**
 * v9 — the words of a paper (lib/paper.js). Pure.
 *
 * Asked is what stayed of what was practised: words answered right at least twice, those of this round first, each
 * at the rung it last PASSED — a card stands one above that. Among them up to six that were missed during the round
 * and have been put right since, and three not seen for three weeks. Only when there are not enough: words answered
 * right once, then any word learned.
 */
import { LADDER, V2_BASE, PRODUCE_FROM, ladderOf, isMasteredV2, modeFor, reviewedToday } from './wordsrs.js'
import { GRADE, STATE } from './srs.js'
import { shuffle } from './game.js'

const DAY = 86400000
export const MISSED_MAX = 6
export const OLD_COUNT = 3
export const OLD_DAYS = 21
/** Spelled or typed: at most this many, or the paper takes too long on a phone. */
export const PRODUCE_MAX = 5

/**
 * How often a card has certainly been answered right. A wrong answer at the introduction is not counted as a lapse,
 * so one is taken off; and a placement test writes one right answer that nobody gave.
 */
export function timesRight (c, placed) {
  const claimed = placed?.has(c.introducedAt) && !(c.lapses > 0) ? 1 : 0
  return Math.max(0, (c.reps || 0) - (c.lapses || 0) - 1, (c.streak || 0) - claimed)
}

/** The rung it last passed; a mastered word, its own. */
export const rungToAsk = c => (isMasteredV2(c) ? ladderOf(c) : Math.max(0, ladderOf(c) - 1))

/**
 * @param {object} ctx
 * @param {Iterable<object>} ctx.cards
 * @param {(id:number) => object} ctx.wordOf
 * @param {Array} [ctx.reviews]   review_log rows of the last 30 days
 * @param {Set<number>} [ctx.placed]  placementStamps()
 * @param {Set<number>} [ctx.skip]    not these: today's review
 * @param {number} ctx.now
 * @param {number} [ctx.since]    when the round began
 * @param {number} ctx.seed
 * @param {number} ctx.want
 * @returns {Array<{ type:'word', id:number, mode:string, level:number, seed:number, turn:number }>}
 */
export function wordItems ({ cards, wordOf, reviews = [], placed, skip = new Set(), now, since = 0, seed = 1, want }) {
  const held = shuffle([...cards].filter(c =>
    c && c.state !== STATE.NEW && !skip.has(c.wordId) && !reviewedToday(c, now) && modeFor(c, wordOf(c.wordId))), seed)

  const missed = new Set()
  for (const r of reviews) if (Number(r.grade) === GRADE.AGAIN && new Date(r.reviewed_at).getTime() >= since) missed.add(r.word_id)

  const fine = c => c.lastGrade !== GRADE.AGAIN
  const twice = held.filter(c => fine(c) && timesRight(c, placed) >= 2)
  const practised = c => (c.lastReviewedAt || 0) >= since

  const picked = new Set()
  const take = (list, n) => { for (const c of list) { if (n <= 0 || picked.size >= want) return; if (!picked.has(c)) { picked.add(c); n-- } } }
  take(twice.filter(c => now - (c.lastReviewedAt || 0) >= OLD_DAYS * DAY), OLD_COUNT)
  take(twice.filter(c => practised(c) && missed.has(c.wordId)), MISSED_MAX)
  take(twice.filter(c => practised(c) && !missed.has(c.wordId)), want)
  take(twice.filter(c => !missed.has(c.wordId)), want)
  take(held.filter(c => fine(c) && timesRight(c, placed) >= 1), want)
  take(held, want)

  let produced = 0
  return [...picked].map((c, i) => {
    const word = wordOf(c.wordId)
    const at = rung => modeFor({ ...c, stepIndex: V2_BASE + rung }, word)
    let mode = at(rungToAsk(c))
    if (LADDER.find(l => l.key === mode).level >= PRODUCE_FROM && ++produced > PRODUCE_MAX) mode = at(PRODUCE_FROM - 1)
    // `turn`: the sentence whose turn it is; the review after the paper moves on to the next (v7.3)
    return { type: 'word', id: c.wordId, mode, level: LADDER.find(l => l.key === mode).level, seed: seed + c.wordId * 7 + i, turn: c.reps || 0 }
  }).sort((a, b) => a.level - b.level)   // easier kinds first: the paper warms up
}

/**
 * 訂正: a missed item as a `follow` (components/ui/FollowUp.vue). It was put together when the item was answered
 * (lib/followup.js, by WordGame) and is kept with the answer: the paper may be finished another day. An answer
 * from before v9 has none: the word and its meaning.
 */
export const followFor = (item, { follow, given, right, cause }) => follow || { cause, ref: `word:${item.id}`, src: 'paper', mine: given, right, reason: '', q: null }
