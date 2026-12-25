/**
 * A set of the review: about twelve words, dealt to screens of several words (v9). Pure.
 *
 * Until v8 the day's forty words came one by one, each on a screen of its own, in the order of the due list. The
 * learners got tired, and they learned the order: three words met together came back one after another, as they had
 * been met. So here
 *
 *   · recognising is done several words at a time: match (word or sound → meaning) and gap (sentences and a bank);
 *     only spelling and using a word have a screen to themselves;
 *   · screens of a kind do not follow each other if that can be helped;
 *   · words of one lesson are kept apart — two at most on a screen — and never come in the order they came in last;
 *   · every shuffle is seeded from the clock by the caller: nothing here repeats what it did yesterday.
 *
 * What may not stand beside a word because it could be right as well is decided in lib/alike.js.
 */
import { shuffle, hashSeed, rng, posOf } from './game.js'
import { modeFor, spellHow, plainSentences } from './wordsrs.js'
import { stockScreen, chipOf } from './stockScreen.js'
import { alike, couldFit, means, sameSound } from './alike.js'
import { localDay, SET_WORDS } from './day.js'

/** Words on a match screen, and meanings: two or three belong to none of them. */
export const MATCH_WORDS = 5
export const MATCH_CHIPS = 7
/** Sentences on a gap screen, and words in its bank that fit none of them. */
export const GAP_ROWS = 4
export const GAP_SPARE = 2
/** Words of one lesson on a screen. */
export const SAME_DAY = 2
/** Example questions after a mistake in one set: after that a miss is shown with its meaning and waits for the rescue. */
export const FOLLOWS = 4
/** … of which the warm-up may use this many: the words of the day come after it. */
export const WARM_FOLLOWS = 2
/** What the rescue at the end of a set takes: words to match, words to build. */
export const RESCUE_MATCH = 5
export const RESCUE_BUILD = 2

/* ---------------- what each card is asked ---------------- */

/** The sentence whose turn it is: each review of a word has its next one. */
export function sentenceAt (word, turn) {
  const all = plainSentences(word)
  return all.length ? all[((turn % all.length) + all.length) % all.length] : null
}

/**
 * One due card, fixed for the set. The answer changes the card, so everything that depends on it — what is asked,
 * which sentence, which seed — is read once.
 *
 * @returns {{ id, word, mode, kind:'match'|'gap'|'spell'|'use'|'one', ear:boolean, how:string, s:object|null, turn:number,
 *   day:string|null, last:number }|null}  null: a word without a meaning cannot be asked
 *   `how`: 'spell' | 'chunk' on the spelling rung · `day`: of its lesson, null for a word from the placement test
 */
export function itemOf (card, word, { reviews = [], placed = null } = {}) {
  const mode = card && word ? modeFor(card, word) : null
  if (!mode || !chipOf(word)) return null
  const turn = card.reps || 0
  const s = mode === 'recall' ? sentenceAt(word, turn) : null
  return {
    id: word.id, word, mode, turn, s,
    kind: mode === 'meaning' || mode === 'listen' ? 'match' : mode === 'recall' ? (s ? 'gap' : 'one') : mode === 'spell' ? 'spell' : 'use',
    ear: mode === 'listen',
    how: mode === 'spell' ? spellHow(card, reviews) : '',
    day: card.introducedAt && !placed?.has(card.introducedAt) ? localDay(card.introducedAt) : null,
    last: card.lastReviewedAt || 0
  }
}

/* ---------------- the sets of a day ---------------- */

/** How many sets are in this many words. */
export const setsIn = n => (n > 0 ? Math.max(1, Math.round(n / SET_WORDS)) : 0)

/** Seconds, roughly: a set of nothing but spelling is a long one. */
const COST = { match: 7, gap: 10, one: 8, spell: 18, use: 20 }

/** Words of one lesson change places among themselves; everything else stays where it is in the day's order. */
function mixLessons (items, seed) {
  const at = new Map()
  items.forEach((it, i) => { if (it.day) at.set(it.day, [...(at.get(it.day) || []), i]) })
  const out = [...items]
  for (const [day, places] of at) shuffle(places, hashSeed(`${day}|${seed}`)).forEach((from, k) => { out[places[k]] = items[from] })
  return out
}

/** Too many words of one lesson for the screens they would be on? */
const crowd = (list, it, size) => list.filter(x => x.kind === it.kind && x.day === it.day).length > SAME_DAY * Math.max(1, Math.ceil(list.filter(x => x.kind === it.kind).length / size))

/**
 * The words that are left, dealt to `n` sets: the most urgent first, but every set with its share of each kind, and
 * the sets about equally long. Only the first is asked; the next is dealt anew from what is left by then.
 *
 * @param {Array} items  itemOf(), in the day's order
 */
export function dealSets (items, n, seed = 1) {
  const sets = Array.from({ length: Math.max(1, n) }, () => [])
  const load = sets.map(() => 0)
  const list = mixLessons(items, seed)
  for (const kind of ['use', 'spell', 'gap', 'one', 'match']) {
    const mine = list.filter(it => it.kind === kind)
    const each = Math.floor(mine.length / sets.length)
    const want = sets.map(() => each)
    // what does not divide goes to the shortest sets
    for (let k = mine.length - each * sets.length; k > 0; k--) {
      const j = load.map((l, i) => [l + want[i] * COST[kind], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).find(([, i]) => want[i] === each)[1]
      want[j]++
    }
    let i = 0
    want.forEach((w, k) => { sets[k].push(...mine.slice(i, i += w)); load[k] += w * COST[kind] })
  }
  // a crowd of one lesson: one of them changes places with a word of a later set
  sets.forEach((set, k) => {
    for (const kind of ['match', 'gap']) {
      const size = kind === 'match' ? MATCH_WORDS : GAP_ROWS
      for (let guard = 0; guard < 12; guard++) {
        const a = [...set].reverse().find(it => it.kind === kind && it.day && crowd(set, it, size))
        if (!a) break
        let done = false
        for (let j = k + 1; j < sets.length && !done; j++) {
          const b = sets[j].find(it => it.kind === kind && it.day !== a.day && !crowd([...set.filter(x => x !== a), it], it, size))
          if (!b) continue
          set[set.indexOf(a)] = b
          sets[j][sets[j].indexOf(b)] = a
          done = true
        }
        if (!done) break
      }
    }
  })
  return sets
}

/* ---------------- a set in screens ---------------- */

/** May these two not be on one match screen? */
const matchClash = (a, b, related) => alike(a.word, b.word) || related(a.word.headword, b.word.headword) || sameSound(a.word, b.word)
/** … on one gap screen: one of them might stand in the other's sentence. */
const gapClash = (a, b, related) => couldFit(a.word, a.s, b.word, related) || couldFit(b.word, b.s, a.word, related)

/**
 * Words into as few screens as they fit on, about equally full: at most `size` on one, at most two of a lesson,
 * none beside a word it clashes with. A word that fits nowhere has a screen to itself.
 */
export function intoScreens (items, { size, clash, seed = 1 }) {
  if (!items.length) return []
  const days = new Map()
  for (const it of items) if (it.day) days.set(it.day, (days.get(it.day) || 0) + 1)
  const least = Math.max(Math.ceil(items.length / size), Math.ceil(Math.max(0, ...days.values()) / SAME_DAY))
  let best = null
  for (let n = least; n <= Math.min(items.length, least + 2) && !(best && best.left === 0); n++) {
    for (let t = 0; t < 24; t++) {
      // the words of a crowded lesson first: they have the fewest places to go
      const order = shuffle(items, seed + t * 7919 + n).sort((a, b) => (days.get(b.day) || 0) - (days.get(a.day) || 0))
      const groups = Array.from({ length: n }, () => [])
      const alone = []
      for (const it of order) {
        const room = groups.filter(g => g.length < size && g.every(x => !clash(x, it)) && (!it.day || g.filter(x => x.day === it.day).length < SAME_DAY))
        const g = room.sort((a, b) => a.length - b.length || a.filter(x => x.day && x.day === it.day).length - b.filter(x => x.day && x.day === it.day).length)[0]
        if (g) g.push(it); else alone.push([it])
      }
      const all = [...groups.filter(g => g.length), ...alone]
      // words left alone on a screen, then screens
      const left = all.filter(g => g.length === 1).length
      if (!best || left < best.left || (left === best.left && all.length < best.all.length)) best = { left, all }
      if (best.left === 0 && best.all.length === least) break
    }
  }
  return best.all
}

/** A shuffle that is none of the orders in `not`, as long as there is another. */
export function shuffleNot (list, seed, not = [], idOf = x => x) {
  const avoid = not.filter(o => o?.length === list.length).map(o => o.join())
  let least = null
  for (let k = 0; k < 80; k++) {
    const out = shuffle(list, seed + k * 7919)
    const n = avoid.indexOf(out.map(idOf).join())
    if (n < 0) return out
    // two words have only two orders: rather the one listed last in `not` than the first
    if (!least || n > least.n) least = { n, out }
  }
  return least?.out || [...list]
}

/** Seven meanings for the words of a match screen (fewer for fewer words), and which one is whose. */
export function matchScreen (items, { pool = [], seed = 1, related = () => false } = {}) {
  const words = items.map(it => it.word)
  const sc = stockScreen(words, { pool, seed, related, spare: Math.min(3, MATCH_CHIPS - words.length), same: (a, b) => alike(a, b) || sameSound(a, b) })
  // not in the order of the words: each meaning straight across from its word would be no question
  const own = sc.chips.filter(c => c.own)
  const deal = shuffleNot(own, seed + 5, [words.map(w => w.id)], c => c.id)
  let k = 0
  const chips = sc.chips.map(c => (c.own ? deal[k++] : c))
  return { words: items.map(it => ({ id: it.id, headword: it.word.headword, ear: !!it.ear })), chips }
}

/** The sentences of a gap screen, and the bank: their words and two that fit none of them. */
export function gapScreen (items, { pool = [], seed = 1, related = () => false, spare = GAP_SPARE } = {}) {
  const on = new Set(items.map(it => it.id))
  const kinds = new Set(items.map(it => posOf(it.word)))
  const extra = []
  const deck = shuffle([...pool].filter(w => w && chipOf(w)).sort((a, b) => a.id - b.id), seed)
  const fits = w => !on.has(w.id) && !items.some(it => couldFit(it.word, it.s, w, related)) && !extra.some(e => alike(e, w) || related(e.headword, w.headword))
  for (const same of [true, false]) for (const w of deck) { if (extra.length >= spare) break; if (kinds.has(posOf(w)) === same && fits(w)) extra.push(w) }
  // as with the meanings: the words do not lie in the order of their sentences
  const own = shuffleNot(items.map(it => it.word), seed + 5, [items.map(it => it.id)], w => w.id)
  let k = 0
  const bank = shuffle([...own, ...extra], seed + 6).map(w => (on.has(w.id) ? own[k++] : w)).map(w => ({ id: w.id, text: String(w.headword).toLowerCase() }))
  return { rows: items.map(it => ({ id: it.id, s: it.s })), bank }
}

const LOOK = { warm: 'match', match: 'match', gap: 'gap', spell: 'spell', use: 'use', one: 'one' }

/** How well these screens stand in this order: 0 is perfect. */
function strain (screens, lessons, before) {
  let n = 0
  let look = before
  const seq = []
  for (const sc of screens) {
    if (LOOK[sc.kind] === look) n += 10
    look = LOOK[sc.kind]
    seq.push(...sc.items)
  }
  seq.forEach((it, i) => { if (i && it.day && it.day === seq[i - 1].day) n += 1 })
  for (const was of lessons) {
    const now = seq.filter(it => it.day === was[0].day)
    if (now.every((it, i) => it === was[i])) n += 100     // as they came last time
    else for (let i = 1; i < now.length; i++) if (was.indexOf(now[i]) === was.indexOf(now[i - 1]) + 1) n += 0.5
  }
  return n
}

/**
 * Screens in an order in which no look follows itself, as long as there is one: at each step any look will do that
 * leaves the rest an order of that kind.
 */
function inTurn (screens, r, before) {
  const by = new Map()
  for (const sc of shuffle(screens, Math.floor(r() * 1e9))) by.set(LOOK[sc.kind], [...(by.get(LOOK[sc.kind]) || []), sc])
  const out = []
  let last = before
  for (let left = screens.length - 1; left >= 0; left--) {
    const looks = [...by.keys()].filter(l => by.get(l).length)
    const free = looks.filter(l => l !== last)
    // after taking `l`: no look may have more screens than there are places apart for them
    const good = free.filter(l => looks.every(x => (x === l ? by.get(x).length - 1 <= Math.floor(left / 2) : by.get(x).length <= Math.ceil(left / 2))))
    const most = list => [...list].sort((a, b) => by.get(b).length - by.get(a).length)[0]
    last = good.length ? good[Math.floor(r() * good.length)] : most(free.length ? free : looks)
    out.push(by.get(last).pop())
  }
  return out
}

/**
 * The order of the screens, and of the words on each: the best of many, then places are changed as long as it gets
 * no worse.
 *
 * @param {Array<{ kind, items }>} screens
 * @param {string} [before]  the look of the screen that comes before them
 */
export function arrange (screens, seed = 1, before = '') {
  const lessons = new Map()
  for (const it of screens.flatMap(sc => sc.items)) if (it.day) lessons.set(it.day, [...(lessons.get(it.day) || []), it])
  const was = [...lessons.values()].filter(l => l.length > 1).map(l => l.sort((a, b) => a.last - b.last))
  const r = rng(seed)
  const mix = list => shuffle(list, Math.floor(r() * 1e9))
  let best = screens; let least = Infinity
  const weigh = next => { const n = strain(next, was, before); if (n <= least) { best = next; least = n } }
  for (let k = 0; k < 80 && least > 0; k++) weigh(inTurn(screens, r, before).map(sc => ({ ...sc, items: mix(sc.items) })))
  for (let k = 0; k < 300 && least > 0; k++) {
    const next = [...best]
    const i = Math.floor(r() * next.length); const j = Math.floor(r() * next.length)
    if (i !== j) [next[i], next[j]] = [next[j], next[i]]
    else next[i] = { ...next[i], items: mix(next[i].items) }
    weigh(next)
  }
  return best
}

/**
 * The screens of one set.
 *
 * @param {object} a
 * @param {Array} a.items   the set's words (itemOf)
 * @param {Array} [a.warm]  merged words of the old pile to warm up with, ten at most
 * @param {Array} a.pool    the learner's words: where wrong meanings and wrong words come from
 * @param {number} a.seed   from the clock
 * @param {Function} [a.related]  forms.related
 * @returns {Array<{ key:string, kind:'warm'|'match'|'gap'|'spell'|'use'|'one', items:Array, words?, chips?, rows?, bank? }>}
 */
export function buildSet ({ items, warm = [], pool = [], seed = 1, related = () => false }) {
  const o = { pool, seed, related }
  const warmed = intoScreens(warm.filter(w => chipOf(w)).map(word => ({ id: word.id, word, day: null, last: 0 })), { size: MATCH_WORDS, clash: (a, b) => matchClash(a, b, related), seed })
    .map(g => ({ kind: 'warm', items: g }))
  const groups = [
    ...intoScreens(items.filter(it => it.kind === 'match'), { size: MATCH_WORDS, clash: (a, b) => matchClash(a, b, related), seed: seed + 1 })
      .map(g => ({ kind: g.length > 1 ? 'match' : 'one', items: g })),
    ...intoScreens(items.filter(it => it.kind === 'gap'), { size: GAP_ROWS, clash: (a, b) => gapClash(a, b, related), seed: seed + 2 })
      .map(g => ({ kind: g.length > 1 ? 'gap' : 'one', items: g })),
    ...items.filter(it => it.kind !== 'match' && it.kind !== 'gap').map(it => ({ kind: it.kind, items: [it] }))
  ]
  return [...warmed, ...arrange(groups, seed + 3, warmed.length ? 'match' : '')].map((sc, k) => {
    const mix = { ...o, seed: hashSeed(`${seed}|${k}`) }
    return {
      ...sc, key: `${k}:${sc.items.map(it => it.id).join('.')}`,
      ...(sc.kind === 'warm' || sc.kind === 'match' ? matchScreen(sc.items, mix) : sc.kind === 'gap' ? gapScreen(sc.items, mix) : {})
    }
  })
}

/**
 * The end of a set with two misses or more: 把剛剛錯的救回來. What was missed on the recognising rungs once more on
 * one screen, what could not be spelled once more from its chunks. Those that had no example question come first.
 *
 * Whoever got the example right has just built the word, with its letters before their eyes: two minutes later again,
 * and again for the next one, is where people begin to tap without reading. So such a word is brought back only when
 * no other needs it, and then one: from memory this time, which is what it is for.
 *
 * @param {Array<{ item, asked:boolean, right?:boolean }>} missed  in the order they were missed; `right`: its example was
 */
export function rescueSet (missed, { pool = [], seed = 1, related = () => false } = {}) {
  if (missed.length < 2) return []
  const made = it => it.kind === 'spell' || it.kind === 'use'
  const all = [...missed].sort((a, b) => a.asked - b.asked)
  const list = all.map(m => m.item)
  const build = all.filter(m => made(m.item)); const open = build.filter(m => !m.right)
  const again = open.length ? open.slice(0, RESCUE_BUILD) : build.slice(0, 1)
  const groups = intoScreens(list.filter(it => !made(it)).slice(0, RESCUE_MATCH).map(it => ({ ...it, day: null, ear: false })),
    { size: MATCH_WORDS, clash: (a, b) => matchClash(a, b, related), seed })
  const out = groups.map(items => ({ kind: 'match', items }))
  for (const { item: it } of again) out.splice(Math.min(out.length, 1), 0, { kind: 'spell', items: [it] })
  return out.map((sc, k) => ({ ...sc, key: `r${k}`, ...(sc.kind === 'match' ? matchScreen(sc.items, { pool, seed: seed + k, related }) : {}) }))
}

/* ---------------- new words ---------------- */

/**
 * New words are met in groups of three to five: guessed, met, matched, built. Four at a time; what is left over
 * makes a group of three or five, never one of one or two (unless there are no more).
 */
export function learnGroups (n) {
  if (n <= 0) return []
  if (n <= 5) return [n]
  const count = Math.max(1, Math.round(n / 4))
  return Array.from({ length: count }, (_, k) => Math.floor(n / count) + (k < n % count ? 1 : 0))
}

/** Each of them means what the other's chip says (although 雖然, though 雖然；不過): nobody can know whose is whose. */
const twins = (a, b) => means(a, chipOf(b)) && means(b, chipOf(a))

/**
 * The match that follows. The words do not stand in the order they were met in, nor do their meanings; and neither
 * column looks as it did in the match before, whichever words that had.
 *
 * @param {Array} words    merged words, in the order they were met
 * @param {string} [last]  `pattern` of the last one
 * @returns {{ words, chips, pattern:string }}   a word's `ok`: whose meanings are right for it (takeChip)
 */
export function learnMatch (words, { pool = [], seed = 1, last = '', related = () => false } = {}) {
  const met = words.map((_, i) => i)
  const [rowsWas, chipsWas] = String(last).split('|').map(p => (p ? p.split(',').map(Number) : null))
  const rows = shuffleNot(met, seed, [rowsWas, met])
  const own = shuffleNot(met, seed + 101, [chipsWas, met])
  const sc = stockScreen(rows.map(i => words[i]), { pool, seed: seed + 7, related, spare: words.length > 4 ? 1 : 2, same: (a, b) => alike(a, b) })
  let k = 0
  return {
    words: rows.map(i => ({ id: words[i].id, headword: words[i].headword, ear: false, ok: words.filter((w, k) => k === i || twins(w, words[i])).map(w => w.id) })),
    chips: sc.chips.map(c => { if (!c.own) return c; const w = words[own[k++]]; return { id: w.id, zh: chipOf(w), own: true } }),
    pattern: `${rows.join()}|${own.join()}`
  }
}

/**
 * This chip for this word: is it right? Its own is; and of two words that mean the same either may take the other's,
 * which leaves its own to the other — so that whatever is taken first, every word finds one.
 *
 * @param {Object<number, number>} own  word → the chip that is its own now (at first each its own)
 * @param {Array<{ id:number, ok?:number[] }>} words
 * @returns {Object<number, number>|null}  whose chip is whose after it; null: wrong
 */
export function takeChip (own, words, id, chip) {
  if (own[id] === chip) return own
  const right = (w, c) => !!w?.ok?.includes(c)
  const other = words.find(w => own[w.id] === chip)
  return right(words.find(w => w.id === id), chip) && right(other, own[id]) ? { ...own, [id]: chip, [other.id]: own[id] } : null
}
