/**
 * v7.3 — the learning lane: which due cards are the day's first business, and
 * which of them may hold back new words.
 *
 * What went wrong (found in the learners' own rows, 2026-12-14). All three had
 * a placement test mark one to two thousand words "known" in one go. Those
 * cards fell due together, and from then on:
 *
 *   · new words were held "until the backlog is cleared" — a backlog of 26, 56
 *     and 11 times the daily cap, growing faster than forty reviews a day
 *     clear it. Nobody had been given a new word for five weeks;
 *   · the queue was served weakest memory first, and a card two months overdue
 *     is always the weakest: 70–88% of every day's reviews went to that pile,
 *     while the words learned in class waited a median of 25 days for a first
 *     review that was scheduled after 3;
 *   · a word answered wrong fell due the next day and was not asked again for
 *     weeks, behind the same pile.
 *
 * So the due cards are two different things, and they are told apart here:
 *
 *   the lane    words being learned — the last answer was wrong, or the word
 *               was met in a lesson in the last 60 days. Forgetting is steep
 *               there; a review a week late is a word learned twice.
 *   the rest    words held for a long time, and words the placement test took
 *               on trust. A week more changes little.
 *
 * The lane is served first (the rest keeps a fifth of the day so it still
 * moves), and only the lane can hold back new words. Simulated over eight
 * weeks on the three learners' cards with the app's own scheduler, against the
 * rules as they were and against five other repairs: 25–29 new words a week
 * instead of none, and fewer wrong answers (30% against 38%), because what is
 * asked is what is about to be forgotten rather than what already was.
 *
 * Pure.
 */
import { GRADE } from './srs.js'

const DAY = 86400000

/** A lesson word stays in the lane this long after it was first met. */
export const LANE_DAYS = 60
/** This many cards introduced in one burst are a placement test, not a lesson. */
export const BATCH_MIN = 30
/** Cards belong to one burst while each was written within this long of the one before. */
export const BATCH_GAP_MS = 1000
/** The share of the day's reviews kept for the cards outside the lane. */
export const REST_SHARE = 0.2

/**
 * The instants at which a placement test wrote its cards. The test writes
 * its words band by band in one go (7 to 14 calls of markKnown, each stamping
 * its words with one instant, all inside a few milliseconds); a lesson never
 * introduces thirty words inside a second of each other. So: instants that
 * follow each other within BATCH_GAP_MS are one burst, and a burst of
 * BATCH_MIN cards or more is a test. (Counting per instant alone misread a
 * small test, whose bands hold fewer than thirty words each.)
 *
 * @param {Iterable<object>} cards
 * @returns {Set<number>}
 */
export function placementStamps (cards) {
  const n = new Map()
  for (const c of cards) if (c?.introducedAt) n.set(c.introducedAt, (n.get(c.introducedAt) || 0) + 1)
  const out = new Set()
  let burst = []; let size = 0
  const close = () => { if (size >= BATCH_MIN) for (const t of burst) out.add(t); burst = []; size = 0 }
  for (const t of [...n.keys()].sort((a, b) => a - b)) {
    if (burst.length && t - burst[burst.length - 1] > BATCH_GAP_MS) close()
    burst.push(t); size += n.get(t)
  }
  close()
  return out
}

/**
 * Is this card being learned? (See the head of this file.)
 *
 * @param {object} c       a card
 * @param {number} now
 * @param {Set<number>} placed  placementStamps() of the whole deck
 */
export function inLane (c, now, placed) {
  if (!c) return false
  if (c.lastGrade === GRADE.AGAIN) return true
  if (!c.introducedAt || placed?.has(c.introducedAt)) return false
  return now - c.introducedAt < LANE_DAYS * DAY
}

/**
 * The day's reviews out of everything due: the lane and the rest, each in the
 * order it came in (weakest memory first — wordsrs.dueSoonest). The rest
 * keeps REST_SHARE of the day while it has cards; either side takes what the
 * other leaves.
 *
 * They are dealt four of the lane, one of the rest, and so on — not all of
 * the lane and then the rest. The cap is the day's, and a sitting left half
 * way is planned again from what remains: with the rest at the end, a learner
 * who stops after twenty cards and comes back would give it a fifth of the
 * remaining twenty, and one who never finishes would give it nothing. Dealt
 * this way, any part of the day holds the same mix. A short lane is still
 * done within its first cards, never spread through the sitting.
 *
 * @param {object[]} due   due cards, weakest first
 * @param {object} o
 * @param {number} o.cap   reviews the day still allows
 * @param {number} o.now
 * @param {Set<number>} o.placed
 * @param {number} [o.share]
 * @returns {object[]}
 */
export function orderReviews (due, { cap, now, placed, share = REST_SHARE }) {
  const room = Math.max(0, Math.floor(cap))
  if (!room) return []
  const lane = []; const rest = []
  for (const c of due) (inLane(c, now, placed) ? lane : rest).push(c)
  const keep = Math.min(Math.round(room * share), rest.length)
  const first = lane.slice(0, room - keep)
  const others = rest.slice(0, room - first.length)
  // lane cards between two of the rest: 4 at a fifth
  const run = share > 0 && share < 1 ? Math.max(1, Math.round((1 - share) / share)) : first.length
  const out = []
  let i = 0; let j = 0
  while (i < first.length || j < others.length) {
    for (let k = 0; k < run && i < first.length; k++) out.push(first[i++])
    if (j < others.length) out.push(others[j++])
  }
  return out
}

/** How many due cards are in the lane — what the new-word pace is measured against. */
export function laneDue (due, { now, placed }) {
  let n = 0
  for (const c of due) if (inLane(c, now, placed)) n++
  return n
}

/**
 * Has this word been met for real — the thing a stage needs 80% of before the
 * next one opens?
 *
 * Through 7.2: in review and on rung 1 or higher. A wrong answer drops a card
 * to rung 0, so a word that had been known for months stopped counting the day
 * it was missed: eleven such misses in ranks 651–700 closed every stage above
 * them, and a learner holding 2,461 words was offered none of the 340 left.
 * Met now means: on rung 1 or higher (answered right when it was introduced,
 * or since), or missed at some point after having been held, or answered more
 * than once. Not met: a word whose only answer so far, at its introduction,
 * was wrong or a guess.
 */
export function metForStage (c, rung) {
  if (!c || c.state !== 'review') return false
  return rung >= 1 || (c.lapses || 0) > 0 || (c.reps || 0) > 1
}
