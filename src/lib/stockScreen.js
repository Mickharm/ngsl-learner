/**
 * v7.4.1 — 盤點, five words a screen. Pure: StockView renders what this
 * returns; scripts/test-stock-screen.mjs builds thousands of them.
 *
 * 7.3.1 asked the pile one word at a time: the word, four meanings, a tap.
 * The owner asked for "several at once" (2026-12-15), and a year-long
 * simulation (outside the repo, _work/coach/sim-732) settled the shape: five
 * words and seven meanings on one screen, two of the seven belonging to none
 * of the five, and a 不認得 for every word.
 *
 *   · Why seven and not six. With one spare meaning, a word the learner does
 *     not know, among four that they do, is matched by elimination half the
 *     time; with two spares, a third of the time — and 不認得 costs less than
 *     a guess.
 *   · Each word is judged on its own: its answer is the meaning tapped while
 *     it is the current word. A meaning already matched stays on the screen
 *     (dimmed) and can still be tapped; for another word it is simply wrong,
 *     because it belongs to the word it matched.
 *   · No "slow" (inventory.js groupVerdict): on a screen of five the learner
 *     reads them all before the first tap, so the time to one answer says
 *     little about that word.
 *
 * A meaning says what 7.3.1's four meanings said (tasks.js fullGloss: the
 * first gloss of up to two senses). Two rules keep exactly one right meaning
 * for every word on the screen:
 *
 *   · no two words of a screen share a meaning: a sense one word's meaning
 *     shows may not be, contain, or be contained in a sense of another word on
 *     the screen ("人" beside "靈魂；人"). A word that would is swapped with a
 *     later one of the batch (stockGroups);
 *   · the two spare meanings are drawn the way the four-choice draws its wrong
 *     ones (game.js meaningOptions): seeded, the screen's parts of speech
 *     first, no relative of a word on the screen and no meaning of one. Then
 *     the seven are dealt in a seeded, uniform order — the lesson of 7.3.1,
 *     whose right meaning sat in the last place two times out of three.
 *
 * Everything is seeded by the learner, the day and the screen's words, and
 * the deck the spares come from is read in id order: the same batch gives the
 * same screens, so a reload (or leaving and coming back) shows the screen that
 * was left, with the answers already given marked where they were.
 */
import { posOf, shuffle, hashSeed } from './game.js'
import { means } from './alike.js'
import { fullGloss } from './tasks.js'

/** Words on a screen. */
export const GROUP_SIZE = 5
/** Meanings on a screen that belong to none of its words. */
export const SPARE = 2

/** The first gloss of a sense, as tasks.js takes it: "（在）……之上；在" → "……之上". */
const firstGloss = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim()

const chips = new WeakMap()
/** What a word's meaning says on the screen — the right option of the 7.3.1 four-choice. */
export function chipOf (w) {
  if (!w || typeof w !== 'object') return ''
  if (!chips.has(w)) chips.set(w, fullGloss(w))
  return chips.get(w)
}

/** The meanings on it, each with its mark, for a line of its own where one is not enough: 其他的；/ 其他的人或物, not 物 alone. */
export const chipParts = zh => String(zh).match(/[^；]+；?/g) || []

const shownOf = w => chipOf(w).split('；').filter(Boolean)
/** Every sense the word has, shown or not. */
const sensesOf = w => (w?.meanings || []).map(m => firstGloss(m.zh)).filter(Boolean)
const touch = (xs, ys) => xs.some(x => ys.some(y => x === y || x.includes(y) || y.includes(x)))

/**
 * Can these two not share a screen? One of them shows a meaning that is (or
 * holds, or is held in) a meaning of the other: the learner matching the
 * other would find two meanings that fit.
 */
export function clash (a, b) {
  return touch(shownOf(a), sensesOf(b)) || touch(shownOf(b), sensesOf(a)) || means(a, chipOf(b)) || means(b, chipOf(a))
}

/**
 * The batch in screens of `size`, in its own order, no two words of a screen
 * sharing a meaning — and ceil(n / size) of them, the last one smaller.
 *
 * Each word goes to the first screen with room that it fits; a word that
 * clashes with a screen waits for the next one, and a later word takes its
 * place. A word that fits nowhere with room (the batch's last few) is traded
 * with a word of a full screen that fits both ways. Only a batch where that
 * is impossible — one meaning shared by more words than there are screens —
 * gets a screen more.
 *
 * @param {Array} words  merged words ({ id, headword, meanings }), in the batch's order
 * @param {number} [size]
 * @returns {Array<Array>} the words of each screen, each in the batch's order
 */
export function stockGroups (words, size = GROUP_SIZE) {
  const n = words.length
  if (!n) return []
  const count = Math.ceil(n / size)
  const last = n - size * (count - 1)
  const groups = Array.from({ length: count }, () => [])
  const room = k => (k < count - 1 ? size : k === count - 1 ? last : size)
  const fits = (grp, w, but = null) => grp.every(x => x === but || !clash(x, w))
  const open = k => groups[k].length < room(k)

  for (const w of words) {
    const k = groups.findIndex((grp, i) => open(i) && fits(grp, w))
    if (k >= 0) { groups[k].push(w); continue }
    // trade: w into a screen in place of a word u that can go where there is room
    let done = false
    for (let a = 0; a < groups.length && !done; a++) {
      for (let j = groups[a].length - 1; j >= 0 && !done; j--) {
        const u = groups[a][j]
        if (!fits(groups[a], w, u)) continue
        const b = groups.findIndex((grp, i) => i !== a && open(i) && fits(grp, u))
        if (b < 0) continue
        groups[a][j] = w
        groups[b].push(u)
        done = true
      }
    }
    if (done) continue
    // nowhere: one screen more
    groups.push([w])
  }
  const at = new Map(words.map((w, i) => [w.id, i]))
  return groups.filter(g => g.length).map(g => g.sort((x, y) => at.get(x.id) - at.get(y.id)))
}

/**
 * One screen: its words, and their meanings with `spare` more, in a seeded
 * order.
 *
 * @param {Array} group  the screen's words (stockGroups)
 * @param {object} o
 * @param {Array} [o.pool]     words the spare meanings are drawn from (the learner's deck)
 * @param {number} [o.seed]
 * @param {(a:string, b:string) => boolean} [o.related]  forms.related: a relative's gloss is the word's own in another part of speech
 * @param {number} [o.spare]
 * @param {boolean} [o.ready]  `pool` is already the deck in id order, every word with a meaning (stockScreens)
 * @param {(a:object, b:object) => boolean} [o.same]  two words that may not share a screen; the review's rule is stricter (reviewSet.js)
 * @returns {{ words: Array<{ id:number, headword:string, chip:number }>, chips: Array<{ id:number, zh:string, own:boolean }> }}
 *   `chip`: where the word's own meaning is among `chips`; a chip's `id` is the word whose meaning it is
 */
export function stockScreen (group, { pool = [], seed = 1, related = () => false, spare = SPARE, ready = false, same = clash } = {}) {
  const on = new Set(group.map(w => w.id))
  const pos = new Set(group.map(posOf).filter(Boolean))
  // the deck in id order, so that the order the cards were read in decides nothing; then a seeded order
  const order = shuffle(ready ? pool : deckOf(pool), seed)
  const extra = []
  const fit = c => !on.has(c.id) && !group.some(g => related(g.headword, c.headword)) &&
    !group.some(w => same(w, c)) && !extra.some(e => same(e, c))
  // a part of speech of the screen first, then anything — each in the seeded order
  for (const c of order) { if (extra.length >= spare) break; if (pos.has(posOf(c)) && fit(c)) extra.push(c) }
  for (const c of order) { if (extra.length >= spare) break; if (!pos.has(posOf(c)) && fit(c)) extra.push(c) }
  const dealt = shuffle([
    ...group.map(w => ({ id: w.id, zh: chipOf(w), own: true })),
    ...extra.map(w => ({ id: w.id, zh: chipOf(w), own: false }))
  ], hashSeed(`${seed}:order`))
  return {
    words: group.map(w => ({ id: w.id, headword: w.headword, chip: dealt.findIndex(c => c.id === w.id) })),
    chips: dealt
  }
}

/**
 * The batch's screens. `seed` is the learner and the day; each screen is
 * seeded by that, its place and its words.
 *
 * @param {Array} words  the batch's words in its order; a word with no meaning to show is left out
 * @param {object} o     as stockScreen, and `size`
 * @returns {Array<{ key:number, words:Array, chips:Array }>}
 */
export function stockScreens (words, { pool = [], seed = '', related = () => false, size = GROUP_SIZE, spare = SPARE } = {}) {
  const ok = words.filter(w => w && chipOf(w))
  const deck = deckOf(pool)
  return stockGroups(ok, size).map((group, k) => ({
    key: k,
    ...stockScreen(group, { pool: deck, seed: hashSeed(`${seed}|${k}|${group.map(w => w.id).join(',')}`), related, spare, ready: true })
  }))
}

/** The words a spare meaning can come from, in id order. */
function deckOf (pool) {
  return pool.filter(w => w && chipOf(w)).sort((a, b) => a.id - b.id)
}
