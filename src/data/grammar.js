import b1 from './grammar-b1.js'
import b2 from './grammar-b2.js'
import b3 from './grammar-b3.js'
import x1 from './grammar-extra-b1.js'
import x2 from './grammar-extra-b2.js'
import x3 from './grammar-extra-b3.js'

/**
 * 30 grammar points, ordered so that each one only depends on the ones before
 * it. `order` is the study sequence; `band` gates when it unlocks relative to
 * vocabulary progress.
 */
/**
 * v7: each point also carries `extra` — fourteen more drills (eight choices,
 * three orderings, three corrections), written to answer "題目太少、錯了不知道
 * 為什麼". A choice among them has `why`: one line per option on what picking
 * it would mean. The six original drills stay as `drills`; rounds draw from
 * both (lib/grammarGames.js), so a point no longer shows the same six items
 * every time it comes back.
 */
const EXTRA = { ...x1, ...x2, ...x3 }
const GRAMMAR = [...b1, ...b2, ...b3].map((g, i) => ({ ...g, order: i + 1, extra: EXTRA[g.id] || [] }))

export default GRAMMAR

export const GRAMMAR_BY_ID = Object.fromEntries(GRAMMAR.map(g => [g.id, g]))

export const GRAMMAR_BY_BAND = GRAMMAR.reduce((acc, g) => {
  ;(acc[g.band] ||= []).push(g)
  return acc
}, {})

export const DRILL_COUNT = GRAMMAR.reduce((n, g) => n + g.drills.length + g.extra.length, 0)
