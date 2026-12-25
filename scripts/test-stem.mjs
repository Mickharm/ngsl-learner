/**
 * v9 — lib/stem.js: the sentence with the right option in it is the text shown, spoken and recorded.
 *
 *   node scripts/test-stem.mjs
 */
import assert from 'node:assert/strict'
import { stemPieces, wholeSentence } from '../src/lib/stem.js'
import GRAMMAR from '../src/data/grammar.js'
import TIPS from '../src/data/grammar-tips.js'
import E_TIPS from '../src/data/essentials-tips.js'
import { ESSENTIAL_BY_ID } from '../src/data/essentials.js'

let n = 0
const is = (stem, text, want) => { assert.equal(wholeSentence(stem, text), want); n++ }
is('She ___ the offer.', 'accepts', 'She accepts the offer.')
is('_____ you at the office?', 'were', 'Were you at the office?')
is('"___ it cold?" he asked.', 'is', '"Is it cold?" he asked.')
is('I called. ___ was home.', 'nobody', 'I called. Nobody was home.')
is('He is ___ home ___ night.', 'at / at', 'He is at home at night.')
is('The store opens at 9 a.m. ___ weekdays.', 'on', 'The store opens at 9 a.m. on weekdays.')
is('We have lunch at ___.', '12:00 p.m.', 'We have lunch at 12:00 p.m.')
is('Mr. ___ is late.', 'Hall', 'Mr. Hall is late.')
is('The `board` said no.', '', 'The board said no.')
assert.deepEqual(stemPieces('a ___ `b`'), [{ t: 'a ' }, { gap: 0 }, { t: ' ' }, { mark: 'b' }]); n++

// every gap-fill of the lessons gives one clean sentence
const all = [
  ...GRAMMAR.flatMap(p => [...p.drills, ...p.extra, ...(TIPS[p.id]?.more || [])]),
  ...Object.values(ESSENTIAL_BY_ID).flatMap(u => [...u.drills, ...(E_TIPS[u.id]?.more || [])])
].filter(d => /_{2,}/.test(d.q || '') && Array.isArray(d.options))
for (const d of all) {
  const s = wholeSentence(d.q, d.options[d.answer])
  assert.ok(!/_|undefined|\.\.(?!\.)| {2}| [,.?!]/.test(s), s); n++
}
console.log(`stem: ${all.length} gap-fills of the lessons, ${n} checks ok`)
