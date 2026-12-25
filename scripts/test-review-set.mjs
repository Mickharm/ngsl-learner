#!/usr/bin/env node
/**
 * v9 — the review several words at a time (lib/reviewSet.js), built from the bundled dictionary:
 *
 *   · every question has exactly one right answer: thousands of screens from random decks are searched for a second
 *     one, by rules written out again here;
 *   · the words of one lesson never stand all on one screen, and rarely come in the order they came in last;
 *   · the match after new words is never laid out as the words were met, nor as the last one was;
 *   · a set has its share of every kind, and no two screens of a kind in a row while there is a choice.
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import { makeForms } from '../src/lib/forms.js'
import { GRADE, newCard } from '../src/lib/srs.js'
import { scheduleWord, ladderOf, V2_BASE } from '../src/lib/wordsrs.js'
import { chipOf, chipParts } from '../src/lib/stockScreen.js'
import {
  itemOf, setsIn, dealSets, buildSet, rescueSet, learnGroups, learnMatch, takeChip, shuffleNot, intoScreens,
  MATCH_WORDS, MATCH_CHIPS, GAP_ROWS, GAP_SPARE, SAME_DAY, RESCUE_MATCH, RESCUE_BUILD
} from '../src/lib/reviewSet.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seedData = read('src/data/words.seed.json')
const forms = makeForms({ raw: WORDFORMS, base, affix: read('src/data/affix.json') })
const related = forms.related
const words = base.filter(b => seedData[b.id]).map(b => ({ id: b.id, headword: b.h, family: b.f || [], ...seedData[b.id] }))
const byId = new Map(words.map(w => [w.id, w]))

let n = 0
const ok = (cond, name) => { n++; if (!cond) { console.error(`✗ ${typeof name === 'function' ? name() : name}`); process.exit(1) } }

let state = 20261225
const rand = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296 }
const int = k => Math.floor(rand() * k)
const pick = (list, k) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a.slice(0, k) }

/* ---------------- could a learner be right with another answer? (not imported: written out again) ---------------- */
const clean = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '')
const meaningsOf = w => w.meanings.flatMap(m => clean(m.zh).split(/[;；，,、/]/)).map(x => x.replace(/[\s.…]/g, '')).filter(Boolean)
const same = (x, y) => { const a = x.length > 1 ? x.replace(/的$|地$/, '') : x; const b = y.length > 1 ? y.replace(/的$|地$/, '') : y; return a.includes(b) || b.includes(a) }
const share = (a, b) => meaningsOf(a).some(x => meaningsOf(b).some(y => same(x, y)))
const ipa = w => String(w.ipa || '').replace(/[/ˈˌ.\s]/g, '')

/** Another chip that would be a right meaning of this word. */
const secondChip = (w, chips, ear) => chips.find(c => c.id !== w.id && (share(w, byId.get(c.id)) || related(w.headword, byId.get(c.id).headword) || c.zh === chipOf(w) || (ear && ipa(w) && ipa(w) === ipa(byId.get(c.id)))))
/** "My ＿ works at a local bank": is it a sentence of this word as well, in any of its forms? */
const lettersOf = t => t.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
const alsoIts = (s, o) => o.examples.some(e => [o.headword, ...o.family].some(f => lettersOf(`${s.before} ${f} ${s.after}`) === lettersOf(e.en)))
/** Another word of the bank that would stand in this sentence as well. */
const SMALL = /^(a|an|the|this|that|at|in|on|to|of|for|from|by|with|and|or|but|so|if|as|be|do|have|will|can|could|should|may|must|he|she|it|we|you|they|i|some|any|no|every|each|all)$/
const secondWord = (w, s, bank) => bank.find(b => {
  if (b.id === w.id) return false
  const o = byId.get(b.id)
  return alsoIts(s, o) || share(w, o) || related(w.headword, o.headword) || (SMALL.test(w.headword) && SMALL.test(o.headword)) ||
    meaningsOf(o).some(g => clean(s.zh).includes(g)) || ` ${s.en.toLowerCase()} `.match(/[a-z']+/g).includes(o.headword)
})

/* ---------------- random days ---------------- */
const DAY = 864e5
const NOW = new Date(2026, 11, 27, 20, 0).getTime()
/** A card as it is after some reviews, met on `day`, on rung `level`. */
const cardOf = (id, level, met, last) => ({ ...scheduleWord(newCard(id, met), GRADE.GOOD, last, { level: 0 }), stepIndex: V2_BASE + level, introducedAt: met, lastReviewedAt: last, reps: 1 + int(9) })
/** The rungs as the learners' decks have them: most words low, some at the top. */
const rung = () => { const r = rand(); return r < 0.28 ? 0 : r < 0.5 ? 1 : r < 0.72 ? 2 : r < 0.9 ? 3 : 4 }

function randomDay (count) {
  const deck = pick(words, 150 + int(500))
  const due = deck.slice(0, count).map((w, i) => {
    const met = NOW - (3 + Math.floor(i / 3)) * DAY           // three words a lesson
    return { card: cardOf(w.id, rung(), met, NOW - (1 + int(2)) * DAY + i * 6e4), word: w }
  })
  return { deck, items: due.map(d => itemOf(d.card, d.word, {})).filter(Boolean) }
}

/** One set, screen by screen: everything a screen must be. */
let gaps = 0; let matches = 0; let ears = 0; let singles = 0; let alone = 0; let rowsAsked = 0
function setOk (screens, items, warm, tag) {
  const on = screens.filter(s => s.kind !== 'warm').flatMap(s => s.items.map(i => i.id))
  ok(on.length === items.length && new Set(on).size === on.length, () => `${tag}: every word of the set is asked once (${on.length} of ${items.length})`)
  ok(new Set(screens.map(s => s.key)).size === screens.length, () => `${tag}: every screen has a key of its own`)
  const w0 = screens.filter(s => s.kind === 'warm').flatMap(s => s.items.map(i => i.id))
  ok(w0.length === warm.length && screens.findIndex(s => s.kind !== 'warm') >= screens.filter(s => s.kind === 'warm').length % screens.length, () => `${tag}: the warm-up comes first`)
  for (const sc of screens) {
    const days = sc.items.map(i => i.day).filter(Boolean)
    if (sc.kind !== 'warm') ok(days.every(d => days.filter(x => x === d).length <= SAME_DAY), () => `${tag}: at most ${SAME_DAY} words of a lesson on a screen`)
    if (sc.kind === 'match' || sc.kind === 'warm') {
      ok(sc.words.length === sc.items.length && sc.words.length <= MATCH_WORDS && (sc.kind === 'warm' || sc.words.length >= 2), () => `${tag}: a match has 2–${MATCH_WORDS} words`)
      ok(sc.chips.length === Math.min(MATCH_CHIPS, sc.words.length + 3) && new Set(sc.chips.map(c => c.zh)).size === sc.chips.length, () => `${tag}: ${sc.words.length} words, ${sc.chips.length} different meanings`)
      for (const r of sc.words) {
        const w = byId.get(r.id)
        ok(sc.chips.filter(c => c.id === w.id && c.own && c.zh === chipOf(w)).length === 1, () => `${tag}: ${w.headword}'s meaning is there once`)
        const two = secondChip(w, sc.chips, r.ear)
        ok(!two, () => `${tag}: ${w.headword} (${chipOf(w)}) could also be ${two.zh} (${byId.get(two.id).headword})`)
        ok(r.ear === (sc.kind === 'match' && sc.items.find(i => i.id === r.id).mode === 'listen'), () => `${tag}: rung 1 is asked by ear`)
        if (r.ear) ears++
      }
      if (sc.words.length > 2) ok(sc.chips.filter(c => c.own).map(c => c.id).join() !== sc.words.map(x => x.id).join(), () => `${tag}: the meanings do not lie in the order of the words`)
      matches++
    } else if (sc.kind === 'gap') {
      ok(sc.rows.length === sc.items.length && sc.rows.length >= 2 && sc.rows.length <= GAP_ROWS && sc.bank.length === sc.rows.length + GAP_SPARE, () => `${tag}: ${sc.rows.length} sentences, ${sc.bank.length} words`)
      ok(new Set(sc.bank.map(b => b.text)).size === sc.bank.length, () => `${tag}: the words of the bank differ`)
      for (const r of sc.rows) {
        const w = byId.get(r.id)
        ok(r.s && r.s.zh && r.s.before + r.s.answer + r.s.after === r.s.en && sc.bank.filter(b => b.id === w.id).length === 1, () => `${tag}: ${w.headword} has its sentence, and is in the bank`)
        const two = secondWord(w, r.s, sc.bank)
        ok(!two, () => `${tag}: "${r.s.en}" (${r.s.zh}) could also take ${two.text}`)
        rowsAsked++
      }
      if (sc.rows.length > 2) ok(sc.bank.filter(b => sc.rows.some(r => r.id === b.id)).map(b => b.id).join() !== sc.rows.map(r => r.id).join(), () => `${tag}: the bank is not in the order of the sentences`)
      gaps++
    } else {
      ok(sc.items.length === 1, () => `${tag}: ${sc.kind} is one word`)
      if (sc.kind === 'one') singles++
    }
  }
}

const t0 = Date.now()
let sets = 0; let twice = 0; let avoidable = 0; let shareOk = 0; let shareAll = 0
for (let k = 0; k < 900; k++) {
  const { deck, items } = randomDay(5 + int(44))
  const count = setsIn(items.length)
  const seed = NOW + k * 86399 + int(1e6)
  const dealt = dealSets(items, count, seed)
  ok(dealt.length === count && dealt.flat().length === items.length && new Set(dealt.flat()).size === items.length, `day ${k}: every word is dealt to one of ${count} sets`)
  const size = dealt.map(s => s.length)
  ok(Math.max(...size) - Math.min(...size) <= 8, `day ${k}: the sets are about equally full (${size.join('/')})`)
  // the kinds are spread: no set has none of a kind there are enough of
  for (const kind of ['match', 'gap', 'spell', 'use']) {
    const all = items.filter(i => i.kind === kind).length
    if (all < count) continue
    shareAll++
    if (dealt.every(s => s.some(i => i.kind === kind))) shareOk++
  }
  dealt.forEach((set, i) => {
    const warm = pick(deck.slice(-60), 10)
    const screens = buildSet({ items: set, warm, pool: deck, seed: seed + i, related })
    setOk(screens, set, warm, `day ${k} set ${i + 1}`)
    sets++
    const look = screens.map(s => (s.kind === 'warm' ? 'match' : s.kind))
    look.forEach((l, j) => {
      if (!j || l !== look[j - 1] || (screens[j].kind === 'warm')) return
      twice++
      // could it have been helped? not when one look has more screens than all the others can keep apart
      const rest = look.slice(screens.filter(s => s.kind === 'warm').length)
      const most = Math.max(...[...new Set(rest)].map(x => rest.filter(y => y === x).length))
      if (most <= Math.ceil(rest.length / 2) - 1) avoidable++
    })
    for (const g of screens) if (g.kind === 'one') alone++
  })
}
const ms = (Date.now() - t0) / sets
ok(shareOk / shareAll === 1, `every set has its share of each kind (${shareOk} of ${shareAll})`)
// (a few times the words of a lesson would come as they came last otherwise: that weighs more)
ok(avoidable <= sets * 0.006, `two screens of a kind in a row only when it cannot be helped (${twice} times in ${sets} sets, ${avoidable} avoidable)`)
ok(gaps > 1500 && matches > 3000 && ears > 3000, `${sets} sets: ${matches} match screens (${ears} words by ear), ${gaps} gap screens (${rowsAsked} sentences), ${singles} words left over`)
ok(ms < 60, `a set is laid out in ${ms.toFixed(1)} ms`)

/* ---------------- two words with one sentence between them ---------------- */
{
  // "My ＿ works at a local bank" is a sentence of mother and of wife. Too few for the random days to bring two such
  // words together, so they are: both due, and one of them only in the deck
  const spots = new Map()
  for (const w of words) {
    for (const f of new Set([w.headword, ...w.family].map(lettersOf))) {
      for (const e of w.examples) {
        const t = ` ${lettersOf(e.en)} `
        for (let i = t.indexOf(` ${f} `); f && i >= 0; i = t.indexOf(` ${f} `, i + 1)) { const key = `${t.slice(0, i)} ＿ ${t.slice(i + f.length + 2)}`; spots.set(key, (spots.get(key) || new Set()).add(w)) }
      }
    }
  }
  const twins = [...spots.values()].filter(s => s.size > 1).flatMap(s => [...s].flatMap(a => [...s].filter(b => b !== a).map(b => [a, b])))
  const recall = w => Array.from({ length: 9 }, (_, turn) => itemOf({ ...cardOf(w.id, 2, NOW - (4 + int(30)) * DAY, NOW - DAY), reps: turn }, w)).filter(i => i.kind === 'gap')
  let shared = 0
  for (const [a, b] of twins) {
    for (const item of recall(a).filter(i => alsoIts(i.s, b)).slice(0, 3)) {
      const more = pick(words, 5).filter(w => w !== a && w !== b)
      const rest = more.map(w => recall(w)[0]).filter(Boolean)
      const mate = recall(b)[0]
      if (mate) setOk(buildSet({ items: [item, mate, ...rest], pool: [a, b, ...more, ...pick(words, 16)], seed: NOW + shared * 977, related }), [item, mate, ...rest], [], `${a.headword} and ${b.headword}`)
      setOk(buildSet({ items: [item, ...rest], pool: [a, b, ...more, ...pick(words, 16)], seed: NOW + shared * 977, related }), [item, ...rest], [], `${a.headword}, with ${b.headword} in the deck`)
      shared++
    }
  }
  ok(twins.length > 40 && shared > 40, `words that have one sentence between them were tried (${twins.length} pairs, ${shared} sentences)`)
  console.log(`  one sentence, two words: ${twins.length} pairs, ${shared} sentences asked beside the other word`)
}

/* ---------------- three words learned together, 200 reviews ---------------- */
{
  let together = 0; let sameOrder = 0; let inRow = 0; let onOne = 0
  for (let k = 0; k < 200; k++) {
    const { deck, items } = randomDay(30 + int(12))
    const three = items.filter(i => i.day === items[6].day)
    ok(three.length === 3, 'three words of one lesson are due')
    // all on one rung: the hardest case, they want to be on one screen
    const lvl = int(5)
    const all = items.map(i => (i.day === items[6].day ? itemOf(cardOf(i.id, lvl, NOW - 5 * DAY, i.last), i.word) : i))
    const last = all.filter(i => i.day === items[6].day).sort((a, b) => a.last - b.last).map(i => i.id).join()
    let left = all; const seq = []
    // as the view does it: the first set is asked, the rest is dealt again
    for (let sets = setsIn(all.length), s = 0; s < sets; s++) {
      const set = dealSets(left, sets - s, NOW + k * 7e5 + s * 2e5)[0]
      const screens = buildSet({ items: set, pool: deck, seed: NOW + k * 7e5 + s * 2e5 + 17, related })
      for (const sc of screens) {
        const mine = sc.items.filter(i => i.day === items[6].day)
        if (mine.length === 3) onOne++
        if (mine.length === 2) together++
        seq.push(...sc.items)
      }
      left = left.filter(i => !set.includes(i))
    }
    ok(seq.length === all.length, 'the sets of a day ask every word once')
    const now = seq.filter(i => i.day === items[6].day).map(i => i.id).join()
    if (now === last) sameOrder++
    const at = seq.map((i, j) => (i.day === items[6].day ? j : -1)).filter(j => j >= 0)
    if (at[2] - at[0] === 2) inRow++
  }
  ok(onOne === 0, `never all three on one screen (${onOne} of 200)`)
  ok(sameOrder <= 60, `the three come in the order of their last review ${sameOrder} times in 200 (by chance alone: 33)`)
  ok(inRow <= 10, `all three one after another: ${inRow} times in 200`)
  console.log(`  a lesson of three, 200 reviews: ${together} times two on a screen, ${sameOrder} times in the last order, ${inRow} times in a row`)
}

/* ---------------- the match after new words, 200 times ---------------- */
for (const size of [3, 4, 5]) {
  const group = pick(words.filter(w => /^[a-z]{4,}$/.test(w.headword)), 40).reduce((g, w) => (g.length < size && !g.some(x => share(x, w) || related(x.headword, w.headword)) ? [...g, w] : g), [])
  ok(group.length === size, `${size} new words`)
  const met = group.map(w => w.id).join()
  const rows = new Set(); const cols = new Set(); let last = ''; let before = null
  for (let k = 0; k < { 3: 200, 4: 600, 5: 2400 }[size]; k++) {
    const m = learnMatch(group, { pool: words, seed: NOW + k * 100003, last, related })
    const r = m.words.map(w => w.id).join(); const c = m.chips.filter(x => x.own).map(x => x.id).join()
    ok(r !== met && c !== met, `${size} words, run ${k}: neither column is in the order the words were met`)
    if (before) ok(r !== before.r && c !== before.c, `${size} words, run ${k}: neither column as the time before`)
    ok(m.chips.length === size + (size > 4 ? 1 : 2) && m.chips.every(x => x.zh), 'the words and a meaning or two that fit none')
    for (const w of group) { const two = secondChip(w, m.chips, false); ok(!two, () => `${w.headword} could also be ${two.zh}`) }
    rows.add(r); cols.add(c); last = m.pattern; before = { r, c }
  }
  const orders = { 3: 6, 4: 24, 5: 120 }[size]
  ok(rows.size === orders - 1 && cols.size === orders - 1, `${size} words: every order but the learning order comes up (${rows.size} and ${cols.size} of ${orders - 1})`)
}
{
  /* Which meanings are right in it. A word's own; and of two new words that mean the same (although 雖然, though 雖然；不過)
     the learner cannot know whose is whose, so either is right for either. Only of those: 「由…製成」 is no meaning of be
     (是；成為), for all that they have a character in common. */
  const whole = g => (g.length > 1 ? g.replace(/[的地得了]$/, '') : g)
  const says = (w, o) => clean(chipOf(o)).replace(/[\s.…]/g, '').split('；').some(p => meaningsOf(w).some(g => whole(g) === whole(p)))
  const one = (a, b) => a === b || (says(a, b) && says(b, a))
  let boards = 0; let twins = 0
  const board = (group, k) => {
    const m = learnMatch(group, { pool: words, seed: NOW + k * 7, related }); boards++
    const start = Object.fromEntries(group.map(w => [w.id, w.id]))
    for (const w of group) {
      for (const c of m.chips) {
        const right = !!takeChip(start, m.words, w.id, c.id); const o = byId.get(c.id)
        ok(right === (group.includes(o) && one(w, o)), () => `${w.headword}: 「${c.zh}」 is ${right ? 'taken' : 'not taken'}`)
        if (right && o !== w) twins++
        if (!c.own) ok(!share(w, o), () => `${w.headword} could also be ${c.zh}`)
      }
    }
    // tapped at random: whatever is taken first, every word still finds a meaning that is its own
    let own = start; const open = [...group]; const taken = []
    for (let t = 0; open.length && t < 400; t++) {
      const w = open[int(open.length)]; const c = m.chips[int(m.chips.length)]
      if (taken.includes(c.id)) continue
      const next = takeChip(own, m.words, w.id, c.id)
      if (!next) continue
      own = next; taken.push(c.id); open.splice(open.indexOf(w), 1)
      ok(own[w.id] === c.id && open.every(x => !taken.includes(own[x.id]) && one(x, byId.get(own[x.id]))), () => `${group.map(x => x.headword)}: after ${w.headword} took 「${c.zh}」 each has one left`)
    }
    ok(!open.length, () => `${group.map(x => x.headword)}: all are matched in the end`)
  }
  // the groups as they come, by rank, with some words known already
  for (let k = 0; k < 6000; k++) { const at = int(words.length - 14); board(pick(words.slice(at, at + 14), 3 + int(3)).sort((a, b) => a.id - b.id), k) }
  // every pair that means the same, with whatever comes next; and three of which only the middle one is like both
  const byGloss = new Map()
  for (const w of words) for (const g of new Set(meaningsOf(w).map(whole))) byGloss.set(g, [...(byGloss.get(g) || []), w])
  const likeOf = w => [...new Set(meaningsOf(w).map(whole).flatMap(g => byGloss.get(g)))].filter(o => o !== w && one(w, o))
  let pairs = 0; let chains = 0
  for (const w of words) {
    const like = likeOf(w)
    for (const o of like) if (o.id > w.id) { pairs++; board([w, o, words[(o.id + 7) % words.length]].filter((x, i, l) => l.indexOf(x) === i), pairs) }
    const far = like.flatMap(a => like.filter(b => b.id > a.id && !one(a, b)).map(b => [a, b]))[0]
    if (far) { chains++; for (let t = 0; t < 6; t++) board([far[0], w, far[1]], t) }
  }
  ok(pairs > 80 && chains > 5 && twins > 200, `words that mean the same were tried (${pairs} pairs, ${chains} chains of three)`)
  const be = byId.get(base.find(b => b.h === 'be').id); const of = byId.get(base.find(b => b.h === 'of').id)
  ok(!one(be, of) && !takeChip({ [be.id]: be.id, [of.id]: of.id }, learnMatch([be, of], { pool: words, related }).words, be.id, of.id), '「…的；由…製成」 is not right for be')
  console.log(`  the match after new words: ${boards} boards, ${pairs} pairs of one meaning, ${chains} chains`)
}
ok(learnGroups(0).length === 0 && [1, 2, 3, 4, 5].every(k => learnGroups(k).join() === String(k)), 'a few words are one group')
for (let k = 6; k <= 40; k++) { const g = learnGroups(k); ok(g.reduce((a, b) => a + b, 0) === k && g.every(x => x >= 3 && x <= 5), `${k} words in groups of 3–5 (${g.join('+')})`) }

/* ---------------- odds and ends ---------------- */
for (const w of words) { const p = chipParts(chipOf(w)); ok(p.join('') === chipOf(w) && p.length <= 2 && p.every(x => [...x].length <= 9), () => `${w.headword}: 「${chipOf(w)}」 is broken between its meanings, and each fits a line`) }
ok(shuffleNot([1, 2], 7, [[1, 2]]).join() === '2,1' && shuffleNot([1], 7, [[1]]).join() === '1' && shuffleNot([], 7, [[]]).length === 0, 'a shuffle that must differ, does, if it can')
ok([0, 1, 5, 12, 17, 18, 30, 40, 100].map(setsIn).join() === '0,1,1,1,1,2,3,3,8', 'sets of about twelve')
{
  // the smallest deck there is: one lesson of three words
  const w = pick(words, 3)
  const items = w.map((x, i) => itemOf(cardOf(x.id, 0, NOW - DAY, NOW - DAY + i), x))
  const small = buildSet({ items, pool: w, seed: 5, related })
  ok(small.flatMap(s => s.items).length === 3 && small.every(s => s.kind === 'one' || s.chips.length >= s.words.length), 'a deck of three words still makes its screens')
  // a word the dictionary has nothing for cannot be asked
  ok(itemOf(newCard(1), { id: 1, headword: 'x', meanings: [], examples: [] }) === null && itemOf(null, null) === null, 'a word without a meaning is left out')
  // the lesson of a word from the placement test is no lesson
  const c = cardOf(w[0].id, 0, NOW - 3 * DAY, NOW - DAY)
  ok(itemOf(c, w[0]).day && !itemOf(c, w[0], { placed: new Set([c.introducedAt]) }).day, 'words marked known in one go were not learned together')
}
{
  // the rescue
  const { deck, items } = randomDay(40)
  const some = k => pick(items, k).map((item, i) => ({ item, asked: i % 2 === 0, right: i % 4 === 0 }))
  ok(rescueSet(some(1), { pool: deck, seed: 3, related }).length === 0 && rescueSet([], {}).length === 0, 'one miss has had its question already')
  for (let k = 0; k < 200; k++) {
    const missed = some(2 + int(9))
    const screens = rescueSet(missed, { pool: deck, seed: k, related })
    const back = screens.flatMap(s => s.items.map(i => i.id))
    ok(screens.length >= 1 && new Set(back).size === back.length && back.every(id => missed.some(m => m.item.id === id)), 'the rescue brings back missed words, each once')
    ok(screens.filter(s => s.kind === 'match').every(s => s.words.length <= RESCUE_MATCH && s.words.every(w => !secondChip(byId.get(w.id), s.chips, false))) && screens.filter(s => s.kind === 'spell').length <= RESCUE_BUILD, 'one right meaning each; two words to build at most')
    const seen = missed.filter(m => m.item.kind === 'spell' || m.item.kind === 'use')
    const need = seen.filter(m => !m.right); const built = screens.filter(s => s.kind === 'spell').map(s => s.items[0].id)
    ok(need.length ? built.length === Math.min(need.length, RESCUE_BUILD) && built.every(id => need.some(m => m.item.id === id)) : built.length === Math.min(1, seen.length), 'built once more: what was not built right in its example, else one word at most')
  }
}
ok(intoScreens([], { size: 5, clash: () => false }).length === 0, 'nothing makes no screens')

console.log(`review set: ${sets} sets — ${n} checks ok; ${matches} match (${ears} by ear), ${gaps} gap, ${singles} single; ${twice} times two of a kind in a row; ${ms.toFixed(1)} ms a set`)
