/**
 * v7.3.1 — 盤點: taking stock of the old pile. Pure.
 *
 * The learning lane (lib/lane.js) gave the day back to the words being
 * learned. What it left is the pile: a thousand cards, most of them written
 * by a placement test, overdue by one to three months. At a fifth of the
 * day's reviews it is never worked through — and nobody knows which of those
 * words are still known and which were never known at all.
 *
 * A review is the wrong tool for that question: it asks each word at its own
 * rung (spelling, for many), takes fifteen seconds, and moves the card on the
 * scheduler's terms. Taking stock asks the quickest thing that can separate
 * "still there" from "gone" — the word, four meanings, a tap — at three to
 * four seconds a word (v7.4.1: five words and seven meanings on one screen,
 * each word judged on its own — lib/stockScreen.js):
 *
 *   right and quick    still there. Nothing about the card changes but its
 *                      due date: it waits as long again as it has already
 *                      lasted without a real review (at least a month, at
 *                      most a year), so a word that keeps passing is checked
 *                      after about one, two, four, eight months, then yearly
 *                      (stockDue). Its rung, its memory strength, its history
 *                      stay as they were: recognising a word is no proof it
 *                      can be spelled, and when it does come due it is asked
 *                      at its own rung.
 *   right but slow     there, barely: two to three weeks. (v7.4.1: not on the
 *                      screen of five, where every right answer is a pass —
 *                      see groupVerdict.)
 *   wrong / 不認得      gone. It is taught on the spot and scheduled as a miss
 *                      is: it joins the learning lane, and the review asks it
 *                      again. Not an open mistake in the notebook, and not a
 *                      miss to tell the tutor about — twenty-five of those a
 *                      day would bury the real ones; if the review finds the
 *                      word missed again, that miss is logged as any other.
 *
 * It does NOT go through progress.gradeCard, and that is the point of having
 * it apart: sixty recognition answers a day would use up the day's review
 * cap, read as "retention 90%" to the pace of new words, fill the week's
 * paper and the day's listening with words nobody is studying, and promote a
 * card to "mastered" on a tap.
 *
 * How many a day (stockCount). Every miss here is one more word in the lane,
 * and the lane is what the day's reviews are spent on first. While the lane
 * does not fit in a day (more due there than the review cap), forty; with
 * room, sixty; a hundred while the pile is very large. At a hundred a day
 * whatever the lane held, one learner's lane grew from 173 to 300 due and her
 * new words never left the floor.
 *
 * What the simulation shows (the three learners' cards, the app's own stores,
 * two and sixteen weeks, 2026-12-15) — and what the screens may therefore say:
 *
 *   · a word missed here is asked by the review after a median of three to
 *     six days, not the next day: it waits its turn in the lane;
 *   · the period does not end. The placement pile is worked through in about
 *     five to ten weeks; after that it goes on as a daily check of the thirty
 *     to seventy-five words that have waited more than a fortnight for the
 *     fifth of the day the review keeps for them. So no screen promises "all
 *     done" or counts the days left (a count of days was wrong by half).
 */
import { GRADE } from './srs.js'
import { inLane } from './lane.js'

const DAY = 86400000

/** Overdue by more than this, a card is in the pile. */
export const PILE_DAYS = 14
/** A right answer slower than this is "barely". */
export const SLOW_MS = 6000

/**
 * Is this card in the pile? Overdue for more than a fortnight, not being
 * learned (a missed word or a recent lesson word belongs to the review: one
 * easy tap must not send a word learned last month three months away).
 */
export function inPile (c, now, placed) {
  if (!c || c.state !== 'review') return false
  if (c.dueAt > now - PILE_DAYS * DAY) return false
  return !inLane(c, now, placed)
}

/** The day's count while the words being learned do not fit in a day. */
export const STOCK_BUSY = 40
/** … with room for them. */
export const STOCK_DAY = 60
/** … and while the pile is very large (more than STOCK_LARGE_PILE). */
export const STOCK_LARGE = 100
export const STOCK_LARGE_PILE = 1200

/**
 * How many to check in a day (see the head of this file): forty while the
 * lane is over the day's review cap, otherwise sixty — a hundred while the
 * pile is very large — and never more than there are.
 *
 * @param {number} pileSize
 * @param {object} [o]
 * @param {number} [o.laneDue]  due cards that are being learned (lane.js laneDue)
 * @param {number} [o.cap]      the day's review cap
 */
export function stockCount (pileSize, { laneDue = 0, cap = 60 } = {}) {
  const pile = Math.floor(Number(pileSize) || 0)
  if (pile <= 0) return 0
  const day = laneDue > cap ? STOCK_BUSY : pile > STOCK_LARGE_PILE ? STOCK_LARGE : STOCK_DAY
  return Math.min(pile, day)
}

/**
 * Days over which the words that passed are spread (after the first 30): long
 * enough that what comes back on a class day stays under about a third of the
 * day's reviews — three quarters of the pile pass, and there are four class
 * days in seven.
 */
export function spreadDays (pileSize, reviewCap) {
  const perDay = Math.max(1, Math.round(Math.max(1, reviewCap) * 0.3)) * 4 / 7
  return Math.min(180, Math.max(45, Math.ceil(pileSize * 0.75 / perDay)))
}

/** 'pass' | 'slow' | 'miss' — one word on its own screen (7.3.1). */
export function stockVerdict ({ correct, unknown = false, ms = 0 }) {
  if (!correct || unknown) return 'miss'
  return ms >= SLOW_MS ? 'slow' : 'pass'
}

/**
 * 'pass' | 'miss' — a word answered on the screen of five (v7.4.1,
 * lib/stockScreen.js). No "slow": the learner reads all five before the first
 * tap, so the time to one answer says little about that word. Every right
 * answer is a pass; a wrong one or 不認得 is a miss, as before.
 */
export function groupVerdict ({ correct, unknown = false }) {
  return correct && !unknown ? 'pass' : 'miss'
}

/** A number in [0, 1) that is always the same for one word on one day — the spread needs no dice. */
export function unitOf (wordId, salt = 0) {
  let h = (Math.imul((Number(wordId) | 0) ^ 0x9e3779b9, 2654435761) + Math.imul((Number(salt) | 0) + 1, 40503)) >>> 0
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13
  return (h >>> 0) / 4294967296
}

/** A pass waits at least this long, and at most this long. */
export const PASS_MIN_DAYS = 30
export const PASS_MAX_DAYS = 365

/**
 * When a word that was right comes due again.
 *
 * v7.3.1 (2026-12-15) — expanding: a word waits as long again as it has
 * already lasted since its last real review (`since`, the card's
 * lastReviewedAt, which taking stock never changes), clamped to 30–365 days,
 * ±15% so that words checked on one evening do not return on one evening.
 * A year-long simulation on the three learners' decks: with the first rule
 * (30 days + a window sized to the pile) every passed word came back every one
 * to three months for good — a second wave, a pile growing again to 500–1,000
 * by the second year, and a tenth of old words waiting 110–235 days or more.
 * With this rule the pile stays at 100–340 and the longest waits at 15–80
 * days, at no cost in daily time. A card without a last review (none in the
 * real decks) falls back to the first rule.
 *
 * @param {number} wordId
 * @param {'pass'|'slow'} verdict
 * @param {{ now:number, since?:number|null, pileSize?:number, reviewCap?:number, salt?:number }} o
 * @returns {number} a time
 */
export function stockDue (wordId, verdict, { now, since = null, pileSize = 0, reviewCap = 60, salt = 0 }) {
  const u = unitOf(wordId, salt)
  if (verdict === 'slow') return now + Math.round((14 + u * 7) * DAY)
  const lasted = Number.isFinite(since) && since < now ? (now - since) / DAY : null
  const days = lasted === null
    ? PASS_MIN_DAYS + u * spreadDays(pileSize, reviewCap)
    : Math.min(PASS_MAX_DAYS, Math.max(PASS_MIN_DAYS, lasted)) * (0.85 + u * 0.3)
  return now + Math.round(days * DAY)
}

/** The pile out of the due cards, in the order they came in (weakest memory first: what is gone is found early). */
export function pileOf (due, { now, placed }) {
  return due.filter(c => inPile(c, now, placed))
}

/** The miss is the scheduler's business; this is only the grade it is given. */
export const STOCK_MISS = GRADE.AGAIN
