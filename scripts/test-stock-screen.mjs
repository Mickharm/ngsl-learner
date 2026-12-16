#!/usr/bin/env node
/**
 * v7.4.1 — 盤點, five words a screen (lib/stockScreen.js), built from the
 * bundled dictionary:
 *
 *   · seven different meanings on a full screen, exactly five of them right —
 *     each word's own, the one the 7.3.1 four-choice showed for it;
 *   · no two words of a screen share a meaning, and the two spares are a
 *     meaning of none of them;
 *   · the same learner, day and batch give the same screens (whatever order
 *     the deck is read in);
 *   · ceil(n / 5) screens, the last one smaller, and it works;
 *   · the right meanings are in each of the seven places as often.
 *
 *   node scripts/test-stock-screen.mjs
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import { makeForms } from '../src/lib/forms.js'
import { taskFor, fullGloss } from '../src/lib/tasks.js'
import { posOf } from '../src/lib/game.js'
import { stockScreens, stockScreen, stockGroups, chipOf, clash, GROUP_SIZE, SPARE } from '../src/lib/stockScreen.js'
import { groupVerdict, stockVerdict, SLOW_MS } from '../src/lib/inventory.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
const forms = makeForms({ raw: WORDFORMS, base, affix: read('src/data/affix.json') })
const related = forms.related

let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${typeof name === 'function' ? name() : name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}

const words = base.filter(b => seed[b.id]).map(b => ({ id: b.id, headword: b.h, family: b.f || [], ...seed[b.id], enriched: true }))
const byHead = new Map(words.map(w => [w.headword.toLowerCase(), w]))
ok(words.length > 2000, `the dictionary is there (${words.length} words)`)

let s = 12345
const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
const pick = (arr, k) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a.slice(0, k) }

/* ---- the rule, written out again here (not imported), to check the module against ---- */
const gloss = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim()
const senses = w => (w.meanings || []).map(m => gloss(m.zh)).filter(Boolean)
const shown = w => fullGloss(w).split('；').filter(Boolean)
const near = (x, y) => x === y || x.includes(y) || y.includes(x)
/** a meaning `a` shows is a meaning of `b`, or the other way round */
const shares = (a, b) => shown(a).some(x => senses(b).some(y => near(x, y))) || shown(b).some(x => senses(a).some(y => near(x, y)))

/** Everything a screen must be. */
function screenOk (sc, group, tag) {
  const k = group.length
  ok(sc.words.length === k && sc.words.every((w, i) => w.id === group[i].id), () => `${tag}: the screen's words are the group's, in its order`)
  ok(sc.chips.length === k + SPARE, () => `${tag}: ${k} words and ${k + SPARE} meanings (${sc.chips.length})`)
  ok(new Set(sc.chips.map(c => c.zh)).size === sc.chips.length && sc.chips.every(c => c.zh), () => `${tag}: every meaning on the screen is a different string — ${sc.chips.map(c => c.zh).join(' | ')}`)
  ok(sc.chips.filter(c => c.own).length === k, () => `${tag}: exactly ${k} of them are right`)
  for (const w of sc.words) {
    const word = group.find(x => x.id === w.id)
    const c = sc.chips[w.chip]
    ok(c && c.id === w.id && c.own && c.zh === fullGloss(word), () => `${tag}: ${w.headword}'s meaning is where the screen says, and says what 7.3.1 said (${c?.zh} / ${fullGloss(word)})`)
    ok(sc.chips.filter(x => x.zh === fullGloss(word)).length === 1, () => `${tag}: ${w.headword} has one meaning that fits`)
  }
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) ok(!shares(group[i], group[j]), () => `${tag}: ${group[i].headword} (${fullGloss(group[i])}) and ${group[j].headword} (${fullGloss(group[j])}) share a meaning on one screen`)
  for (const c of sc.chips.filter(x => !x.own)) {
    const d = byHead.get(words.find(x => x.id === c.id)?.headword.toLowerCase())
    ok(d && !group.some(g => g.id === d.id), () => `${tag}: a spare is a word of the dictionary that is not on the screen`)
    ok(!group.some(g => shares(g, d)), () => `${tag}: the spare ${c.zh} is a meaning of none of the screen's words (${group.map(fullGloss).join(' | ')})`)
    ok(!group.some(g => related(g.headword, d.headword)), () => `${tag}: the spare ${c.zh} is no relative's (${d.headword})`)
  }
}

/* ---- random batches from random decks: every screen as it must be ---- */
const all = words
let screens = 0; let short = 0; let withPos = 0; let full = 0
const t0 = Date.now()
for (let b = 0; b < 160; b++) {
  const size = b < 8 ? b + 1 : b % 9 === 0 ? 100 : b % 5 === 0 ? 40 : 60 + (b % 4)
  const deck = pick(all, 400 + Math.floor(rand() * 2400))
  const batch = pick(deck, size)
  const out = stockScreens(batch, { pool: deck, seed: `learner-${b % 3}|2026-12-${10 + (b % 20)}`, related })
  ok(out.length === Math.ceil(size / GROUP_SIZE), () => `batch ${b}: ${size} words make ${Math.ceil(size / GROUP_SIZE)} screens (${out.length})`)
  ok(out.slice(0, -1).every(sc => sc.words.length === GROUP_SIZE) && out.at(-1).words.length === size - GROUP_SIZE * (out.length - 1), () => `batch ${b}: every screen has five words but the last`)
  const seen = out.flatMap(sc => sc.words.map(w => w.id))
  ok(seen.length === size && new Set(seen).size === size && batch.every(w => seen.includes(w.id)), () => `batch ${b}: every word of the batch is on one screen, once`)
  out.forEach((sc, k) => {
    const group = sc.words.map(w => batch.find(x => x.id === w.id))
    ok(group.every((w, i) => i === 0 || batch.indexOf(group[i - 1]) < batch.indexOf(w)), () => `batch ${b} screen ${k}: the words are listed in the batch's order`)
    screenOk(sc, group, `batch ${b} screen ${k}`)
    screens++
    if (sc.words.length < GROUP_SIZE) short++
    if (sc.words.length === GROUP_SIZE) full++
    // the spares lean towards the screen's own parts of speech, as the four-choice's wrong options do
    const p = new Set(group.map(posOf))
    if (sc.chips.filter(c => !c.own).every(c => p.has(posOf(words.find(x => x.id === c.id))))) withPos++
  })
}
const ms = Date.now() - t0
ok(screens > 1500 && short > 20, `many screens were built (${screens}, ${short} of them smaller than five)`)
ok(withPos / screens > 0.95, `the spare meanings share a part of speech with the screen's words (${(withPos / screens * 100).toFixed(1)}%)`)
ok(ms / 160 < 400, `a batch's screens are built in well under a second (${Math.round(ms / 160)} ms a batch, here)`)

/* ---- words that share a meaning are never on one screen; the swap keeps the number of screens ---- */
{
  const heads = ['person', 'people', 'soul', 'okay', 'alright', 'on', 'at', 'no', 'not', 'there', 'cent', 'can', 'for', 'to', 'with']
  const crowd = heads.map(h => byHead.get(h)).filter(Boolean)
  ok(crowd.length >= 12, `the words that share the most meanings are in the dictionary (${crowd.length})`)
  ok(clash(byHead.get('person'), byHead.get('soul')) && clash(byHead.get('okay'), byHead.get('alright')) && !clash(byHead.get('person'), byHead.get('okay')), 'person and soul (人 / 靈魂；人) share a meaning; okay and alright are the same meaning; person and okay do not')
  const filler = pick(all.filter(w => !crowd.some(c => shares(c, w))), 40)
  for (let t = 0; t < 40; t++) {
    const batch = pick([...pick(crowd, 6 + (t % 7)), ...pick(filler, 4 + (t % 17))], 100)
    const out = stockScreens(batch, { pool: all, seed: `crowd|${t}`, related })
    ok(out.length === Math.ceil(batch.length / GROUP_SIZE), () => `a crowded batch (${batch.length} words) still makes ceil(n / 5) screens (${out.length})`)
    out.forEach((sc, k) => screenOk(sc, sc.words.map(w => batch.find(x => x.id === w.id)), `crowded batch ${t} screen ${k}`))
  }
  // "swap a word with a later one in the batch": two words that share a meaning, side by side at the head of a batch
  const [p1, p2] = [byHead.get('person'), byHead.get('soul')]
  const rest = filler.slice(0, 8)
  const g = stockGroups([p1, p2, ...rest])
  ok(g[0].includes(p1) && !g[0].includes(p2) && g[1].includes(p2) && g[0].length === 5 && g[0][4] === rest[3], 'soul waits for the second screen, and the next word that fits takes its place on the first', g.map(x => x.map(w => w.headword).join(',')).join(' / '))
  // at the very end: the last two share a meaning — one of them is traded with a word of the screen before
  const tail = stockGroups([...rest.slice(0, 5), p1, p2])
  ok(tail.length === 2 && tail.every(x => !x.some((w, i) => x.some((v, j) => i < j && shares(w, v)))), 'the last two of a batch share a meaning: still two screens, one of them on each', tail.map(x => x.map(w => w.headword).join(',')).join(' / '))
  // a batch that cannot be spread (every word shares one meaning): one word a screen, and nothing breaks
  const same = ['person', 'people', 'soul'].map(h => byHead.get(h))
  const lone = stockScreens(same, { pool: all, seed: 'same', related })
  ok(lone.length === 3 && lone.every(sc => sc.words.length === 1 && sc.chips.length === 1 + SPARE), 'three words of one meaning: three screens of one (only then is there a screen more than ceil(n / 5))')
}

/* ---- the same learner, day and batch: the same screens ---- */
{
  const deck = pick(all, 1800)
  const batch = pick(deck, 60)
  const a = stockScreens(batch, { pool: deck, seed: 'learner-a|2026-12-16', related })
  const b = stockScreens([...batch], { pool: [...deck].reverse(), seed: 'learner-a|2026-12-16', related })
  // a reload reads the dictionary again: other objects, the same words
  const c = stockScreens(batch.map(w => ({ ...w })), { pool: pick(deck, deck.length).map(w => ({ ...w })), seed: 'learner-a|2026-12-16', related })
  ok(JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) === JSON.stringify(c), 'the same batch, learner and day: the same screens, the same meanings in the same places — whatever order the deck is read in')
  const d = stockScreens(batch, { pool: deck, seed: 'learner-a|2026-12-17', related })
  const e = stockScreens(batch, { pool: deck, seed: 'learner-b|2026-12-16', related })
  const differ = (x, y) => x.filter((sc, k) => JSON.stringify(sc.chips) !== JSON.stringify(y[k].chips)).length
  ok(differ(a, d) >= 10 && differ(a, e) >= 10, `another day, or another learner, deals the meanings again (${differ(a, d)}, ${differ(a, e)} of 12 screens differ)`)
  // the groups depend on the batch only: the same words in the same screens on any day
  ok(a.every((sc, k) => sc.words.map(w => w.id).join() === d[k].words.map(w => w.id).join()), 'the words of each screen are the batch\'s, whatever the day')
  // what stockScreen is handed decides it: one screen built twice is one screen
  const g0 = a[0].words.map(w => batch.find(x => x.id === w.id))
  ok(JSON.stringify(stockScreen(g0, { pool: deck, seed: 77, related })) === JSON.stringify(stockScreen(g0, { pool: deck, seed: 77, related })), 'one screen, the same seed: the same screen')
}

/* ---- the last screen, smaller ---- */
{
  const deck = pick(all, 900)
  for (const size of [1, 2, 3, 4, 6, 7, 39, 41, 62, 99]) {
    const batch = pick(deck, size)
    const out = stockScreens(batch, { pool: deck, seed: `last|${size}`, related })
    const lastOne = out.at(-1)
    const k = size % GROUP_SIZE || GROUP_SIZE
    ok(out.length === Math.ceil(size / GROUP_SIZE) && lastOne.words.length === k && lastOne.chips.length === k + SPARE, () => `${size} words: the last screen has ${k} words and ${k + SPARE} meanings (${lastOne.words.length}, ${lastOne.chips.length})`)
    screenOk(lastOne, lastOne.words.map(w => batch.find(x => x.id === w.id)), `${size} words, the last screen`)
  }
  ok(stockScreens([], { pool: deck, seed: 'none' }).length === 0, 'no words: no screens')
  // a deck too small to give two spares: what it can, and the screen still works
  const tiny = pick(all, 5)
  const few = stockScreens(tiny, { pool: tiny, seed: 'tiny', related })
  ok(few.length === 1 && few[0].chips.length === 5 && few[0].chips.every(c => c.own), 'a deck with nothing else in it: the five meanings and no spare (nothing to draw from)')
  // a word with no meaning to show is left out (the 7.3.1 screen passed it over too)
  const bare = { id: 999999, headword: 'zzz', meanings: [] }
  const withBare = stockScreens([bare, ...pick(deck, 4)], { pool: deck, seed: 'bare', related })
  ok(withBare.length === 1 && withBare[0].words.length === 4 && !withBare[0].words.some(w => w.id === bare.id), 'a word without a meaning is not put on a screen')
}

/* ---- where the right meanings are: each of the seven places as often ---- */
{
  const deck = pick(all, 2000)
  const batch = pick(deck, 60)
  const at = [0, 0, 0, 0, 0, 0, 0]
  const bySlot = Array.from({ length: GROUP_SIZE }, () => [0, 0, 0, 0, 0, 0, 0])
  let total = 0
  for (let day = 0; day < 1500; day++) {
    for (const sc of stockScreens(batch, { pool: deck, seed: `learner|day-${day}`, related })) {
      if (sc.chips.length !== 7) continue
      sc.words.forEach((w, slot) => { at[w.chip]++; bySlot[slot][w.chip]++; total++ })
    }
  }
  const share = at.map(x => x / total)
  ok(share.every(x => Math.abs(x - 1 / 7) < 0.006), `the right meanings are in each of the seven places a seventh of the time — ${share.map(x => (x * 100).toFixed(1) + '%').join(' / ')}`)
  for (const [slot, row] of bySlot.entries()) {
    const sum = row.reduce((a, x) => a + x, 0)
    ok(row.every(x => Math.abs(x / sum - 1 / 7) < 0.012), `the ${slot + 1}. word's meaning is in each place as often — ${row.map(x => (x / sum * 100).toFixed(1) + '%').join(' / ')}`)
  }
  // and over many batches and decks, not one: the first word's meaning is not drawn to the first place
  const first = [0, 0, 0, 0, 0, 0, 0]; let m = 0
  for (let t = 0; t < 400; t++) {
    const d2 = pick(all, 600 + (t % 7) * 300)
    for (const sc of stockScreens(pick(d2, 20), { pool: d2, seed: `t${t}`, related })) { if (sc.chips.length === 7) { first[sc.words[0].chip]++; m++ } }
  }
  ok(first.every(x => Math.abs(x / m - 1 / 7) < 0.02), `over many batches too — ${first.map(x => (x / m * 100).toFixed(1) + '%').join(' / ')}`)
}

/* ---- what a word's meaning says is what the 7.3.1 four-choice said ---- */
for (const w of pick(all, 300)) {
  const t = taskFor({ word: { ...w, examples: [] }, mode: 'meaning', pool: all.slice(0, 400), forms, seed: w.id })
  ok(t.kind === 'word' && t.options.find(o => o.correct).zh === chipOf(w), () => `${w.headword}: the screen says ${chipOf(w)}, the four-choice said ${t.options.find(o => o.correct).zh}`)
}

/* ---- the verdict on a screen of five: no "slow" ---- */
ok(groupVerdict({ correct: true }) === 'pass' && groupVerdict({ correct: true, ms: SLOW_MS * 3 }) === 'pass', 'a right answer is a pass, however long it took (7.3.1 would have said slow)', stockVerdict({ correct: true, ms: SLOW_MS * 3 }))
ok(groupVerdict({ correct: false }) === 'miss' && groupVerdict({ correct: false, unknown: true }) === 'miss' && groupVerdict({ correct: true, unknown: true }) === 'miss', 'a wrong meaning or 不認得 is a miss')

console.log(`stock screen: ${n} checks ok (${screens} screens from random decks)`)
