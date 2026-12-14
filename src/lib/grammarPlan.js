/**
 * v7.3 — which point takes the grammar slot. Pure.
 *
 * Through 7.2: "a new point, unless two or more points are due". The slot
 * comes twice a week, and every miss in the mixed round or the week's paper
 * pulls its point due again — so two or more were always due, and the rule
 * always chose a review. Two learners stood at point 8 of 30 and one at
 * point 3 for five weeks; simulated forward on their rows, it opened no new
 * point in eight weeks.
 *
 * Now the slot alternates: a new point, a review, a new point. With two slots
 * a week that is one new point every week (8 in 8 weeks, simulated) and every
 * week one review. The review is not the point due longest but the WEAKEST
 * due point — by the learner's own share of right answers — that was not the
 * review of the last two turns: the point missed most is the one the slot is
 * for, and no point is drilled three turns running while others wait (the
 * median wait of a reviewed point: 15 days, against 33 for "oldest first").
 */

const KEEP = 8

/**
 * @param {object} a
 * @param {Array<{id:string}>} a.due    points met and due, longest-waiting first
 * @param {{id:string}|null} a.next     the next point not met yet (null: all met, or its band is not open)
 * @param {Array<{id:string, k:'n'|'r'}>} [a.log]  the slots taken so far, oldest first (noteSlot)
 * @param {(id:string) => number} [a.accuracy]  share of answers right on a point, 0..1
 * @returns {{id:string}|null}
 */
export function pickGrammar ({ due = [], next = null, log = [], accuracy = () => 1 }) {
  const turns = Array.isArray(log) ? log : []
  const lately = turns.filter(e => e?.k === 'r').slice(-2).map(e => e.id)
  const rested = due.filter(g => !lately.includes(g.id))
  // Array.prototype.sort is stable: among equally weak points, the one due longest
  const review = [...(rested.length ? rested : due)].sort((a, b) => accuracy(a.id) - accuracy(b.id))[0] || null
  if (!next) return review
  if (!review) return next
  // nothing recorded yet: the weeks before this rule were all reviews
  return turns.at(-1)?.k === 'n' ? review : next
}

/** The log with one more slot; the last few are enough. */
export function noteSlot (log, { id, isNew, day = '' }) {
  const turns = Array.isArray(log) ? log : []
  return [...turns, { id: String(id), k: isNew ? 'n' : 'r', d: day }].slice(-KEEP)
}
