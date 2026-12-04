/**
 * v7 extra grammar drills (src/data/grammar-extra-b{1,2,3}.js): 14 more per
 * point, in the three base shapes the Studio already derives its games from.
 * A `choice` drill carries `why`: one line per option saying what picking it
 * would mean — the misconception behind each distractor — so a wrong answer
 * is told why THAT answer is wrong, not only what the right one was.
 *
 *   node scripts/test-grammar-extra.mjs          all three files
 *   node scripts/test-grammar-extra.mjs b1       one file (while writing it)
 */
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import GRAMMAR from '../src/data/grammar.js'
import { makeLookup } from '../src/lib/lexicon.js'
import { tapFromCorrection } from '../src/lib/grammarGames.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const base = JSON.parse(readFileSync(join(root, 'src/data/words.base.json'), 'utf8'))
const lookup = makeLookup(base)
const only = process.argv[2]
const BANDS = { b1: 'B1', b2: 'B2', b3: 'B3' }
let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim()
const hasZh = s => /[一-鿿]/.test(String(s))

const PER = { choice: 8, order: 3, correct: 3 }
let total = 0
const seenQ = new Set()
for (const [key, band] of Object.entries(BANDS)) {
  if (only && only !== key) continue
  const file = join(root, `src/data/grammar-extra-${key}.js`)
  ok(existsSync(file), `${file} exists`)
  const EXTRA = (await import(pathToFileURL(file).href)).default
  const points = GRAMMAR.filter(g => g.band === band)
  ok(Object.keys(EXTRA).length === points.length, `${key}: one entry per ${band} point (${Object.keys(EXTRA).length}/${points.length})`)
  let unknown = 0; let words = 0
  for (const g of points) {
    const list = EXTRA[g.id]
    ok(Array.isArray(list), `${g.id} has extra drills`)
    const own = new Set((g.drills || []).map(d => norm(d.q || d.answer)))
    const count = t => list.filter(d => d.type === t).length
    for (const [t, want] of Object.entries(PER)) ok(count(t) >= want, `${g.id} has at least ${want} ${t} drills (have ${count(t)})`)
    const pos = [0, 0, 0, 0]
    for (const [i, d] of list.entries()) {
      const tag = `${g.id}+${i} (${d.type})`
      ok(['choice', 'order', 'correct'].includes(d.type), `${tag} type known`)
      const text = d.type === 'choice' ? d.q : d.answer
      ok(!seenQ.has(norm(text)) && !own.has(norm(text)), `${tag} is not a repeat: ${text}`)
      seenQ.add(norm(text))
      if (d.type === 'choice') {
        ok((d.q.match(/_____/g) || []).length === 1, `${tag} has exactly one blank (five underscores): ${d.q}`)
        ok(Array.isArray(d.options) && d.options.length === 4 && new Set(d.options.map(norm)).size === 4, `${tag} has four distinct options`)
        ok(Number.isInteger(d.answer) && d.answer >= 0 && d.answer < 4, `${tag} answer in range`)
        ok(hasZh(d.explain) && d.explain.length >= 8, `${tag} explains the right answer in Chinese`)
        ok(Array.isArray(d.why) && d.why.length === 4, `${tag} has why[4]`)
        d.why.forEach((w, k) => {
          if (k === d.answer) ok(w === '', `${tag} why[answer] is empty`)
          else ok(hasZh(w) && w.length >= 6, `${tag} why[${k}] says why "${d.options[k]}" is wrong`)
        })
        ok(hasZh(d.zh || ''), `${tag} has zh: the Chinese of the completed sentence`)
        pos[d.answer]++
        for (const t of norm(d.q.replace('_____', d.options[d.answer])).split(' ')) { words++; if (!/^\d/.test(t) && !lookup(t)) unknown++ }
      } else if (d.type === 'order') {
        ok(Array.isArray(d.tokens) && d.tokens.length >= 4 && d.tokens.length <= 9, `${tag} has 4–9 tokens`)
        ok(norm(d.tokens.join(' ')).split(' ').sort().join(' ') === norm(d.answer).split(' ').sort().join(' '), `${tag} tokens spell the answer: ${d.answer}`)
        ok(d.tokens.join(' ').toLowerCase() !== d.answer.toLowerCase().replace(/[.?!]$/, ''), `${tag} tokens are not already in order`)
        ok(hasZh(d.zh), `${tag} has zh`)
        for (const t of norm(d.answer).split(' ')) { words++; if (!/^\d/.test(t) && !lookup(t)) unknown++ }
      } else {
        ok(d.wrong && d.answer && norm(d.wrong) !== norm(d.answer), `${tag} wrong differs from answer`)
        ok(hasZh(d.explain) && d.explain.length >= 8, `${tag} explains the fix in Chinese`)
        for (const t of norm(d.answer).split(' ')) { words++; if (!/^\d/.test(t) && !lookup(t)) unknown++ }
      }
    }
    ok(Math.max(...pos) <= Math.ceil(count('choice') * 0.5), `${g.id}: the right answer is not always in the same position (${pos.join('/')})`)
    ok(list.filter(d => d.type === 'correct').some(d => tapFromCorrection(d)), `${g.id}: at least one correction is a one-word fix (becomes a tap-the-error game)`)
    total += list.length
  }
  const share = unknown / Math.max(1, words)
  ok(share <= 0.1, `${key}: at most 10% of the words are outside the NGSL list (${(share * 100).toFixed(1)}%)`)
  console.log(`grammar-extra ${key}: ${Object.values(EXTRA).reduce((a, l) => a + l.length, 0)} drills, ${(share * 100).toFixed(1)}% off-list words`)
}
console.log(`grammar-extra: ${total} drills — ${n} checks ok`)
