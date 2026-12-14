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
 * four seconds a word:
 *
 *   right and quick    still there. Nothing about the card changes but its
 *                      due date, which is spread over the coming one to four
 *                      months so the pile does not come back in one evening
 *                      (the window is sized to the pile and to what a day can
 *                      take). Its rung, its memory strength, its history stay
 *                      as they were: recognising a word is no proof it can
 *                      be spelled, and when it does come due it is asked at
 *                      its own rung.
 *   right but slow     there, barely: two to three weeks.
 *   wrong / 不知道      gone. An ordinary miss: it joins the learning lane and
 *                      is taught and asked again from tomorrow.
 *
 * It does NOT go through progress.gradeCard, and that is the point of having
 * it apart: sixty recognition answers a day would use up the day's review
 * cap, read as "retention 90%" to the pace of new words, fill the week's
 * paper and the day's listening with words nobody is studying, and promote a
 * card to "mastered" on a tap.
 *
 * Simulated over eight weeks on the three learners' cards together with the
 * lane: the pile goes from 748 / 1,794 / 435 to about 50, at four to six
 * minutes a day, with no second pile forming behind it.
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

/** How many to check in a day: more while the pile is very large. */
export function stockCount (pileSize) {
  if (pileSize <= 0) return 0
  return Math.min(pileSize, pileSize > 1200 ? 100 : 60)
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

/** 'pass' | 'slow' | 'miss' */
export function stockVerdict ({ correct, unknown = false, ms = 0 }) {
  if (!correct || unknown) return 'miss'
  return ms >= SLOW_MS ? 'slow' : 'pass'
}

/** A number in [0, 1) that is always the same for one word on one day — the spread needs no dice. */
export function unitOf (wordId, salt = 0) {
  let h = (Math.imul((Number(wordId) | 0) ^ 0x9e3779b9, 2654435761) + Math.imul((Number(salt) | 0) + 1, 40503)) >>> 0
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13
  return (h >>> 0) / 4294967296
}

/**
 * When a word that was right comes due again.
 * @returns {number} a time
 */
export function stockDue (wordId, verdict, { now, pileSize, reviewCap, salt = 0 }) {
  const u = unitOf(wordId, salt)
  const days = verdict === 'slow' ? 14 + u * 7 : 30 + u * spreadDays(pileSize, reviewCap)
  return now + Math.round(days * DAY)
}

/** The pile out of the due cards, in the order they came in (weakest memory first: what is gone is found early). */
export function pileOf (due, { now, placed }) {
  return due.filter(c => inPile(c, now, placed))
}

/** The miss is the scheduler's business; this is only the grade it is given. */
export const STOCK_MISS = GRADE.AGAIN
