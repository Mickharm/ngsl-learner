/**
 * Pins the Word Parts course and the anatomy shown on every word card.
 *
 * A wrong split teaches a wrong rule, so this is strict: every example must
 * spell its word exactly from its pieces, use only parts the course defines,
 * and build on a base the learner can actually look up and read a meaning
 * for. The anatomy checks pin the cases where a naive split misleads.
 */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { PARTS, UNITS, EXAMPLES, EXAMPLE_BY_WORD, BASE_ZH, EXTRA_BASES, parseParts } from '../src/data/morphology.js'
import { makeAnatomy } from '../src/lib/anatomy.js'
import { partsSource, meaningsOverlap, alike } from '../src/lib/partsGames.js'

const base = JSON.parse(fs.readFileSync(new URL('../src/data/words.base.json', import.meta.url), 'utf8'))
const affix = JSON.parse(fs.readFileSync(new URL('../src/data/affix.json', import.meta.url), 'utf8'))
const heads = new Set(base.map(w => w.h.toLowerCase()))
const forms = new Set(base.flatMap(w => w.f || []))

let pass = 0
const fails = []
function ok (cond, msg) { if (cond) pass++; else fails.push(msg) }

/* ---------- parts table ---------- */
for (const [id, p] of Object.entries(PARTS)) {
  ok(['prefix', 'suffix', 'root'].includes(p.kind), `${id}: bad kind`)
  ok(p.zh && p.label, `${id}: needs label and zh`)
  if (p.kind === 'suffix') ok(['n.', 'adj.', 'v.', 'adv.'].includes(p.pos), `${id}: suffix needs the part of speech it makes`)
  if (p.of) ok(PARTS[p.of], `${id}: variant of unknown ${p.of}`)
}

/* ---------- units ---------- */
const ids = new Set()
for (const u of UNITS) {
  ok(!ids.has(u.id), `duplicate unit ${u.id}`); ids.add(u.id)
  ok(/^p\d\d$/.test(u.id), `unit id ${u.id} must be pNN (grammar_progress prefix)`)
  ok(u.title && u.hook, `${u.id}: title and hook`)
  ok(u.ex.length >= 8, `${u.id}: at least 8 examples for a game round (${u.ex.length})`)
  for (const p of u.parts) ok(PARTS[p], `${u.id}: unknown part ${p}`)
  const seen = new Set()
  for (const [w, spec, zh, pos] of u.ex) {
    ok(!seen.has(w), `${u.id}: duplicate example ${w}`); seen.add(w)
    ok(zh && pos, `${u.id}/${w}: needs zh and pos`)
    const tiles = parseParts(spec)
    ok(tiles.map(t => t.text).join('') === w, `${u.id}/${w}: pieces spell "${tiles.map(t => t.text).join('|')}"`)
    ok(tiles.length >= 2, `${u.id}/${w}: needs at least two pieces`)
    for (const t of tiles) {
      if (t.kind === 'base') {
        ok(heads.has(t.ref) || forms.has(t.ref) || EXTRA_BASES[t.ref], `${u.id}/${w}: base "${t.ref}" is not an NGSL word`)
        ok(BASE_ZH[t.ref], `${u.id}/${w}: base "${t.ref}" has no bundled meaning`)
      } else if (t.kind !== 'link') {
        ok(PARTS[t.ref], `${u.id}/${w}: unknown part ${t.ref}`)
      }
    }
    // the unit's own parts must actually appear (compounds have none)
    if (u.parts.length) {
      ok(tiles.some(t => u.parts.includes(t.ref) || u.parts.includes(PARTS[t.ref]?.of)), `${u.id}/${w}: uses none of the unit's parts`)
    }
  }
  for (const [w, why] of u.traps || []) {
    ok(!EXAMPLE_BY_WORD.has(w), `${u.id}: trap ${w} is also taught as a real example`)
    ok(why && why.includes(w), `${u.id}: trap ${w} must explain itself by name`)
  }
}
ok(UNITS.length >= 15, `course has ${UNITS.length} units`)

/* ---------- anatomy over the whole word list ---------- */
const { anatomy } = makeAnatomy({ base, affix })
let partsN = 0
for (const w of base) {
  const a = anatomy(w.h)
  if (!a) continue
  partsN++
  ok(a.tiles.length >= 2 && a.tiles.map(t => t.text).join('') === w.h.toLowerCase(), `${w.h}: parts spell ${a.tiles.map(t => t.text).join('|')}`)
  for (const t of a.tiles) if (t.kind !== 'link' && t.kind !== 'base') ok(t.gloss, `${w.h}: part ${t.ref} has no meaning`)
}

const split = w => anatomy(w).tiles.map(t => t.text).join('|')
const PIN = {
  achievement: 'achieve|ment',
  unemployment: 'un|employ|ment',
  successfully: 'success|ful|ly',
  decision: 'deci|sion',
  impossible: 'im|possible',
  possibly: 'possib|ly',
  beautiful: 'beauti|ful',
  transport: 'trans|port',
  weekend: 'week|end'
}
for (const [w, want] of Object.entries(PIN)) ok(split(w) === want, `${w} should split ${want}, got ${split(w)}`)
for (const w of ['hardly', 'nearly', 'restore', 'modify']) ok(anatomy(w) === null, `${w} must not be shown as a sum of parts`)
ok(anatomy('decision').tiles[0].base === 'decide', 'a respelled base names the word it came from')
ok(anatomy('beautiful').tiles[0].gloss === '美', 'a curated base carries its meaning')
ok(anatomy('important') === null, 'a word without parts has none')

/* ---------- the questions made from the course (which of them are asked: scripts/test-lesson.mjs) ---------- */
for (const u of UNITS) {
  const bank = partsSource.bank(u.id)
  const kinds = new Set(bank.map(q => q.type))
  ok(['meaning', 'build', 'split'].every(k => kinds.has(k)), `${u.id}: at least three kinds of question (${[...kinds]})`)
  // 是零件嗎: with no imposter in the unit, or one among ten, 是 is the answer without looking
  const traps = bank.filter(q => q.type === 'trap').map(q => u.ex.some(e => e[0] === q.about))
  ok(traps.filter(Boolean).length === traps.filter(x => !x).length, `${u.id}: as many real parts as imposters (${traps})`)
  for (const q0 of bank) for (let seed = 1; seed <= 40; seed++) {
    const { type, item } = partsSource.prepare(q0, seed)
    if (type === 'build') {
      ok(item.answer.join('') === item.word, `${u.id}/${item.word}: its pieces spell the word`)
      ok(item.answer.every(p => item.bank.includes(p)) && new Set(item.bank).size === item.bank.length, `${u.id}/${item.word}: every piece is there, once`)
      // (instruct is in instruction, but there are three places to fill)
      const other = u.ex.find(([w, spec]) => alike(w, item.word) && parseParts(spec).length === item.answer.length && parseParts(spec).every(t => item.bank.includes(t.text)))
      ok(!other && item.bank.length >= item.answer.length + 2, `${u.id}/${item.word}: ${other?.[0]} could be built as well (${item.bank})`)
    }
    // decision 結尾是 -sion, not the first name of its part
    if (type === 'pos') ok(item.prompt.startsWith(q0.about) && q0.about.endsWith(/ -([a-z]+)/.exec(item.prompt)[1]), `${u.id}/${q0.key}: ${item.prompt}`)
    if (type === 'split') ok(item.cuts.length >= 1 && item.cuts.every(c => c > 0 && c < item.tiles.map(t => t.text).join('').length), `${u.id}/${q0.key}: cuts within the word`)
    // v7.0.5: never a second option with the answer's meaning ("不" next to "不、沒有")
    if (type === 'meaning' || type === 'part') {
      const right = item.options[item.answer]
      const clash = item.options.filter(o => o !== right && meaningsOverlap(o, right))
      ok(!clash.length, `${u.id}/${q0.key} seed ${seed}: offers ${clash.join(' / ')} next to ${right}`)
      ok(item.options.length === 4, `${u.id}/${q0.key} seed ${seed}: four options (${item.options})`)
      // … nor one that is true of the word in other characters (a writer is 做這件事的人 and …的人)
      const says = type === 'part' ? Object.keys(PARTS).filter(id => PARTS[id].kind === PARTS[item.focus].kind).map(id => [id, PARTS[id].zh.replace(/（[^）]*）/g, '')]) : u.ex.map(e => [e[0], e[2]])
      const twin = item.options.filter(o => o !== right && says.some(([id, zh]) => zh === o && alike(id, type === 'part' ? item.focus : item.word)))
      ok(!twin.length, `${u.id}/${q0.key} seed ${seed}: ${twin.join(' / ')} is true of it as well`)
    }
  }
}
ok(meaningsOverlap('不', '不、沒有') && meaningsOverlap('做這件事的人', '做這件事的人／機器') && !meaningsOverlap('再一次', '之前'), 'synonyms are recognised')

if (fails.length) {
  console.error(fails.slice(0, 40).join('\n'))
  console.error(`\nmorphology: ${fails.length} failures`)
  process.exit(1)
}
console.log(`morphology: ${UNITS.length} units, ${EXAMPLES.length} examples; ${partsN} of ${base.length} words shown in parts — ${pass} checks ok`)
