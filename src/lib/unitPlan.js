/**
 * Which unit a kind of lesson takes when its turn has come (文法, 拼字規律, 基礎知識, 字首字尾). Pure.
 *
 * The rule was "a new unit, unless two or more are due". But every miss in a lesson or in the paper brings its unit
 * back, so two or more were always due, and the rule always chose a review: under v7.2 two learners stood at grammar
 * point 8 of 30, and one at point 3, for five weeks. Grammar has alternated since v7.3; the other three kinds kept the
 * old rule until v9, and there the review was the first one due in course order. Simulated on the real stores at 70%
 * right, 180 days opened 6 of 13, 6 of 15 and 8 of 20 of their units, and asked unit 1 every other time.
 *
 * Now they all alternate: a new unit, a review, a new unit. The review is not the unit due longest but the WEAKEST one
 * due, by the learner's own share of right answers: the unit missed most is the one the turn is for. It then rests for
 * two reviews at least, and for as many as half the units that are due: with every unit opened, the same three would
 * else be the weakest for good, and come round and round.
 */

const KEEP = 16
const REST = 2

/**
 * @param {object} a
 * @param {Array<{id:string}>} a.due    units met and due, longest-waiting first
 * @param {{id:string}|null} a.next     the next unit not met yet (null: all met, or not open yet)
 * @param {Array<{id:string, k:'n'|'r'}>} [a.log]  the turns this kind has taken, oldest first (noteTurn)
 * @param {(id:string) => number} [a.accuracy]  share of answers right on a unit, 0..1
 * @returns {{id:string}|null}
 */
export function pickUnit ({ due = [], next = null, log = [], accuracy = () => 1 }) {
  const turns = Array.isArray(log) ? log : []
  const lately = turns.filter(e => e?.k === 'r').slice(-Math.max(REST, Math.floor(due.length / 2))).map(e => e.id)
  const rested = due.filter(u => !lately.includes(u.id))
  // Array.prototype.sort is stable: among equally weak units, the one due longest
  const review = [...(rested.length ? rested : due)].sort((a, b) => accuracy(a.id) - accuracy(b.id))[0] || null
  if (!next) return review
  if (!review) return next
  // nothing recorded yet: the weeks before this rule were all reviews
  return turns.at(-1)?.k === 'n' ? review : next
}

/** The log with one more turn; the last few are enough. */
export function noteTurn (log, { id, isNew, day = '' }) {
  const turns = Array.isArray(log) ? log : []
  return [...turns, { id: String(id), k: isNew ? 'n' : 'r', d: day }].slice(-KEEP)
}
