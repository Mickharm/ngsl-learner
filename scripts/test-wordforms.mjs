/**
 * v7 word-form families (src/data/wordforms.js): the table behind "choice or
 * choose?" — which words share a stem, and what part of speech each one is.
 * Content integrity only; the logic that uses it is tested in test-forms.mjs.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import RAW from '../src/data/wordforms.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const base = JSON.parse(readFileSync(join(root, 'src/data/words.base.json'), 'utf8'))
const heads = new Set(base.map(w => w.h))
const POS = new Set(['n', 'v', 'adj', 'adv'])
let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }

const lines = String(RAW).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
ok(lines.length >= 450, `at least 450 families (have ${lines.length})`)

const seen = new Map()
let covered = 0
for (const [i, line] of lines.entries()) {
  const members = line.split(/\s+/).map(t => t.split(':'))
  ok(members.length >= 2 && members.length <= 7, `line ${i + 1} has 2–7 members: ${line}`)
  for (const [w, pos, extra] of members) {
    ok(/^[a-z]+$/.test(w || ''), `line ${i + 1}: "${w}" is one lowercase word (${line})`)
    ok(POS.has(pos) && extra === undefined, `line ${i + 1}: "${w}" has a part of speech n|v|adj|adv (${line})`)
    ok(!seen.has(w), `"${w}" appears once only (line ${i + 1} and line ${seen.get(w)})`)
    seen.set(w, i + 1)
  }
  const kinds = new Set(members.map(m => m[1]))
  ok(kinds.size >= 2, `line ${i + 1} mixes at least two parts of speech: ${line}`)
  const inList = members.filter(m => heads.has(m[0])).length
  ok(inList >= 1, `line ${i + 1} has at least one NGSL headword: ${line}`)
  covered += inList
}

/* the pairs the table exists for */
const fam = w => lines.find(l => l.split(/\s+/).some(t => t.split(':')[0] === w)) || ''
const together = (a, b) => fam(a) && fam(a) === fam(b)
for (const [a, b] of [
  ['choose', 'choice'], ['succeed', 'success'], ['decide', 'decision'], ['different', 'difference'],
  ['advise', 'advice'], ['sell', 'sale'], ['live', 'life'], ['economy', 'economic'], ['strong', 'strength'],
  ['long', 'length'], ['die', 'death'], ['know', 'knowledge'], ['believe', 'belief'], ['happy', 'happiness'],
  ['analyze', 'analysis'], ['able', 'ability'], ['important', 'importance'], ['safe', 'safety'],
  ['grow', 'growth'], ['lose', 'loss'], ['think', 'thought'], ['apply', 'application'], ['explain', 'explanation'],
  ['produce', 'product'], ['employ', 'employee'], ['manage', 'management'], ['compete', 'competition'],
  ['efficient', 'efficiency'], ['respond', 'response'], ['fly', 'flight']
]) ok(together(a, b), `${a} and ${b} are in one family`)

const pct = Math.round((covered / heads.size) * 100)
ok(covered >= 1100, `at least 1100 NGSL headwords belong to a family (have ${covered})`)
console.log(`wordforms: ${lines.length} families, ${seen.size} words, ${covered} NGSL headwords (${pct}%) — ${n} checks ok`)
