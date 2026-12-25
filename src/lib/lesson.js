/**
 * v9 — 今日一課: which questions, in what order. Pure.
 *
 * Every lesson has one shape, whatever its kind: the rule on a card, five questions on it, up to four on
 * sub-rules missed in earlier units of the same kind, one line at the end. Until v8 a grammar lesson was a page to
 * read and nineteen questions; now it is four minutes that should leave one rule behind.
 *
 * The questions come from the kind's own file (`source`: lib/grammarGames.js, partsGames.js, spellingGames.js):
 *
 *   bank (unit)            every question there is about a unit
 *   prepare (q, seed, { skip })   a question as it is asked: options mixed, tiles laid out. `skip`: the words the
 *                          lesson asks about elsewhere
 *   tip (q, answer)        the one line after a mistake
 *   example (q, answer, { seen, seed })   the example question after it, or null when none is left
 *   proof (q)              the sentence or word that shows it, { en, zh }, or null: what stands there when none is left
 *   note (q, chose)        the whole explanation, for who asks: { word?, en?, zh?, why?: { option, text }, lines: [] }
 *   card (unit)            what the rule card shows
 *   speech (unit)          what a lesson on it may say, to fetch ahead
 *
 * A question is plain JSON, so that a lesson that was left can be taken up again (session.keep):
 *
 *   { kind, unit, key, sub, type, about?, late?, far?, item }
 *
 *   key     which question it is within its unit, the same every time (the tallies remember it)
 *   sub     the sub-rule it tests; its tally is kept under `unit:sub` (lib/subs.js)
 *   about   the word it is about: one word is asked once in a lesson
 *   late    the card gives its answer away: it is asked last, if at all
 *   far     about a word the learner has not met yet
 */
import { shuffle, hashSeed } from './game.js'
import { refOf, weakSubs } from './subs.js'

export const OWN = 5
export const EARLIER = 4
/** Example questions in one lesson; after that a mistake shows its reason only. */
export const FOLLOWS = 3

/** What makes a lesson something to look at … */
const VISUAL = new Set(['picture', 'timeline', 'meaning'])
/** … and what takes the longest: at most two of these. */
const LONG = new Set(['order', 'blocks', 'sort', 'build', 'split'])
/** One tap and two to four short options: what an answer sheet has room for. */
const QUICK = new Set(['choice', 'judge', 'hear', 'gap', 'part', 'pos'])
const isQuick = q => QUICK.has(q.type)

/** Sub-rules that are only a list of phrases: a second question on one would be the same question again. */
const ONCE = new Set(['e12:c'])

const effort = q => (VISUAL.has(q.type) ? 0 : LONG.has(q.type) ? 2 : 1)

/** Of one type at most: with four gap-fills in five questions, two of them stand side by side. */
const SAME = 3

/**
 * `want` questions of one unit. Every sub-rule comes once before any comes twice; the types differ as far as they
 * can; what was missed before comes first, and what was asked last time only when there is nothing else; one quick
 * question of each sub-rule is left for the example after a mistake.
 */
export function pickOwn (bank, { subs = {}, seed = 1, want = OWN } = {}) {
  const left = shuffle(bank, seed)
  const out = []
  const count = f => out.filter(f).length
  const cost = q => {
    const ref = refOf(q.unit, q.sub)
    const s = subs[ref]
    const same = count(o => o.sub === q.sub)
    let c = 100 * same + 30 * count(o => o.type === q.type)
    if (same && ONCE.has(ref)) c += 1000
    if (q.about && out.some(o => o.about === q.about)) c += 800
    if (count(o => o.type === q.type) >= SAME) c += 150
    if (LONG.has(q.type) && count(o => LONG.has(o.type)) >= 2) c += 200
    if (VISUAL.has(q.type) && count(o => VISUAL.has(o.type)) < 2) c -= 25
    if (s?.miss?.includes(q.key)) c -= 60
    else if (s?.asked?.includes(q.key)) c += 60
    if (q.late) c += 45
    if (q.far) c += 50
    if (isQuick(q) && !left.some(o => o !== q && o.sub === q.sub && isQuick(o))) c += 120
    return c
  }
  while (out.length < want && left.length) {
    let best = 0
    for (let i = 1; i < left.length; i++) if (cost(left[i]) < cost(left[best])) best = i
    out.push(left.splice(best, 1)[0])
  }
  return out
}

/**
 * One question each on the sub-rules that do not hold yet, from other units of the same kind (one kind at a time:
 * a spelling lesson that ends in grammar is two lessons). Nothing is made up when none is weak.
 */
export function pickEarlier (source, { units, subs = {}, seed = 1, want = EARLIER, before = [] }) {
  const out = []
  for (const w of weakSubs(subs, units)) {
    if (out.length >= want) break
    const s = subs[refOf(w.unit, w.sub)]
    const rank = q => (s.asked.includes(q.key) ? 2 : 0) - (s.miss.includes(q.key) ? 1 : 0)
    const one = shuffle(source.bank(w.unit), hashSeed(`${seed}|${w.unit}`))
      .filter(q => q.sub === w.sub && !LONG.has(q.type) && !(q.about && [...before, ...out].some(o => o.about === q.about)))
      .sort((a, b) => rank(a) - rank(b))[0]
    if (one) out.push(one)
  }
  return out
}

function * orders (list) {
  if (list.length < 2) { yield list; return }
  for (let i = 0; i < list.length; i++) for (const rest of orders([...list.slice(0, i), ...list.slice(i + 1)])) yield [list[i], ...rest]
}
/** Never two of a type in a row if it can be helped, nor two of one sub-rule; the light ones first. `last`: the type before. */
export function arrange (list, last = '') {
  let best = list
  let least = Infinity
  for (const o of orders(list)) {
    let c = 0
    o.forEach((q, i) => {
      if (q.type === (i ? o[i - 1].type : last)) c += 100
      if (i && q.sub === o[i - 1].sub && q.unit === o[i - 1].unit) c += 8
      c += effort(q) * (o.length - i) * 2 + (q.late ? (o.length - i) * 3 : 0)
    })
    if (c < least) { least = c; best = o }
  }
  return best
}

/**
 * The questions of a lesson, as they are asked.
 *
 * @param {object} source
 * @param {{ unit:string, units?:string[], subs?:object, seed:number }} a   `units`: the units of this kind done before
 */
export function composeLesson (source, { unit, units = [], subs = {}, seed }) {
  const own = arrange(pickOwn(source.bank(unit), { subs, seed }))
  const earlier = arrange(pickEarlier(source, { units: units.filter(u => u !== unit), subs, seed, before: own }), own.at(-1)?.type)
  const all = [...own, ...earlier]
  const skip = all.map(q => q.about).filter(Boolean)
  return all.map(q => source.prepare(q, hashSeed(`${seed}|${q.unit}|${q.key}`), { skip }))
}

export const keyOf = q => `${q.unit}:${q.key}`

/**
 * What stands on the sheet after a mistake (components/ui/FollowUp.vue).
 *
 * @param {object} q    the question as it was asked
 * @param {{ mine:string, right:string, chose?:any }} a   what was answered and what is right, as the sheet shows them;
 *   `chose`: what was picked, as the source knows it
 * @param {object} c
 * @param {object} c.source
 * @param {object} [c.subs]    the tallies: what was asked today does not come as an example
 * @param {string[]} [c.used]  keyOf() of everything this lesson asks or has shown
 * @param {boolean} [c.ask]    false: the reason only
 */
export function followFor (q, a, { source, subs = {}, used = [], seed = 1, ask = true, src = 'lesson' }) {
  const ref = refOf(q.unit, q.sub)
  const seen = new Set([...used, ...(subs[ref]?.asked || []).map(k => `${q.unit}:${k}`), keyOf(q)])
  const example = ask ? source.example(q, a, { seen, seed }) : null
  // (the ✓ line may say the same already)
  const proof = ask && !example ? source.proof(q) : null
  const evidence = proof && proof.en !== a.right ? proof : null
  return { cause: 'rule', ref, src, mine: a.mine, right: a.right, reason: source.tip(q, a), q: example, ...(evidence ? { evidence } : {}) }
}
