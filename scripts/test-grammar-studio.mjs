/**
 * Grammar Studio: the content of its items, and the tap-the-word questions made from the correction drills.
 * (Which questions a lesson asks, and how they are mixed: scripts/test-lesson.mjs.)
 */
import assert from 'node:assert/strict'
import GRAMMAR from '../src/data/grammar.js'
import STUDIO, { TENSES, ROLES } from '../src/data/grammar-studio.js'
import { tapFromCorrection, grammarSource } from '../src/lib/grammarGames.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim()

/* ---- content ---- */
ok(Object.keys(STUDIO).length === GRAMMAR.length, 'one studio entry per grammar point')
for (const g of GRAMMAR) {
  const s = STUDIO[g.id]
  ok(s, `${g.id} has studio content`)
  const d = s.discover
  ok(d && d.q && Array.isArray(d.options) && d.options.length >= 2, `${g.id} discover has a question and options`)
  ok(Number.isInteger(d.answer) && d.answer >= 0 && d.answer < d.options.length, `${g.id} discover answer in range`)
  ok(new Set(d.options).size === d.options.length, `${g.id} discover options distinct`)
  ok(d.why && d.why.length > 10, `${g.id} discover explains the rule`)
  ok(Array.isArray(d.shown) && d.shown.length >= 1, `${g.id} discover shows sentences to notice from`)

  if (s.model) {
    ok(['slots', 'timeline'].includes(s.model.kind), `${g.id} model kind`)
    if (s.model.kind === 'timeline') ok(TENSES[s.model.tense], `${g.id} timeline tense known`)
    if (s.model.kind === 'slots') for (const [r] of s.model.slots) ok(ROLES[r], `${g.id} slot role ${r} known`)
  }

  ok(s.items.length >= 3, `${g.id} has at least three studio items`)
  for (const [i, it] of s.items.entries()) {
    const tag = `${g.id}#${i} (${it.type})`
    ok(['picture', 'timeline', 'meaning', 'blocks'].includes(it.type), `${tag} type known`)
    ok(it.explain && it.explain.length > 3, `${tag} has an explanation`)
    if (it.type === 'picture' || it.type === 'meaning') {
      ok(it.options.length >= 2 && new Set(it.options).size === it.options.length, `${tag} options distinct`)
      ok(Number.isInteger(it.answer) && it.answer < it.options.length, `${tag} answer in range`)
      if (it.type === 'picture') ok(it.q, `${tag} has a situation`)
      if (it.type === 'meaning') ok(it.s && it.q, `${tag} has a sentence and a question`)
    }
    if (it.type === 'timeline') {
      ok(TENSES[it.answer], `${tag} timeline answer is a known zone`)
      ok(it.s && it.zh, `${tag} has sentence and translation`)
    }
    if (it.type === 'blocks') {
      ok(it.blocks.length >= 2, `${tag} has blocks`)
      for (const [text, role] of it.blocks) ok(text && ROLES[role], `${tag} block "${text}" role ${role}`)
      ok(new Set(it.blocks.map(b => b[0])).size === it.blocks.length, `${tag} blocks distinct (else the order is ambiguous)`)
    }
  }
}

/* ---- tap derivation: applying the fix reproduces the answer ---- */
let taps = 0
for (const g of GRAMMAR) {
  for (const d of g.drills.filter(x => x.type === 'correct')) {
    const t = tapFromCorrection(d)
    if (!t) continue
    taps++
    const fixed = t.tokens.map((w, i) => (i === t.wrongIndex ? t.fix : w)).filter(Boolean).join(' ')
    ok(norm(fixed) === norm(d.answer), `${g.id} tap fix reproduces the answer: "${fixed}" vs "${d.answer}"`)
  }
}
ok(taps >= 20, `most correction drills become tap-the-error games (got ${taps})`)
ok(tapFromCorrection({ wrong: 'Is raining outside now.', answer: 'It is raining outside now.' }) === null, 'a missing word is not a tap game')

/* ---- the right option moves about ---- */
{
  const places = [0, 0, 0, 0]
  for (const g of GRAMMAR) for (const seed of [1, 2, 3]) for (const q of grammarSource.bank(g.id)) { const { item } = grammarSource.prepare(q, seed); if (item.options && item.type !== 'timeline') places[item.answer]++ }
  const first = places[0] / places.reduce((a, b) => a + b, 0)
  ok(first > 0.2 && first < 0.45, `not mostly first (${(first * 100).toFixed(0)}% of ${places.reduce((a, b) => a + b, 0)})`)
}

console.log(`grammar studio: ${n} checks ok`)
