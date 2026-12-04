/**
 * v7: the bundled dictionary (src/data/words.seed.json) is fit to teach from.
 *
 * It was written by a model (scripts/build-word-seed.mjs) and every task in
 * the app trusts it: a cloze cuts a sentence AT the word, a collocation task
 * blanks the word out of a phrase, the sheet after a miss quotes the usage
 * note. So the file is held to what those tasks assume, word by word, and to
 * being Traditional Chinese throughout.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { simplifiedIn } from '../src/lib/hant.js'
import { normalizeWord } from '../src/lib/gemini.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const base = JSON.parse(readFileSync(join(root, 'src/data/words.base.json'), 'utf8'))
const seed = JSON.parse(readFileSync(join(root, 'src/data/words.seed.json'), 'utf8'))
let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }
const zh = t => /[一-鿿]/.test(String(t || ''))

ok(Object.keys(seed).length === base.length, `every one of the ${base.length} words has an entry (${Object.keys(seed).length})`)
const tally = { ex3: 0, col2: 0, fam: 0, usage: 0, hook: 0, senses2: 0, taggedSense: 0 }
for (const b of base) {
  const e = seed[b.id]
  ok(e, () => `${b.h} (#${b.id}) is in the dictionary`)
  const forms = new Set([b.h.toLowerCase(), ...(b.f || []).map(f => String(f).toLowerCase())])
  const has = text => (String(text).toLowerCase().match(/[a-z']+/g) || []).some(t => forms.has(t))

  ok(e.meanings.length >= 1 && e.meanings.length <= 3, () => `${b.h}: 1–3 meanings`)
  for (const m of e.meanings) ok(zh(m.zh) && (m.pos === '' || /^[a-z]+\.$/.test(m.pos)), () => `${b.h}: a meaning is a tagged Chinese gloss (${m.pos} ${m.zh})`)
  ok(e.examples.length >= 2 && e.examples.length <= 4, () => `${b.h}: 2–4 sentences (${e.examples.length})`)
  for (const x of e.examples) {
    ok(has(x.en), () => `${b.h}: its sentence contains it — "${x.en}"`)
    ok(zh(x.zh), () => `${b.h}: the sentence is translated`)
    ok(x.m === undefined || (Number.isInteger(x.m) && x.m >= 1 && x.m < e.meanings.length), () => `${b.h}: the sense a sentence uses exists (${x.m})`)
    if (x.m) tally.taggedSense++
  }
  ok(new Set(e.examples.map(x => x.en.toLowerCase())).size === e.examples.length, () => `${b.h}: no sentence twice`)
  for (const c of e.confusables) {
    ok(c.word && zh(c.diff), () => `${b.h}: a link has a word and a Chinese note (${JSON.stringify(c)})`)
    if (c.kind === 'colloc') ok(has(c.word) && (c.word.match(/[A-Za-z']+/g) || []).length >= 2, () => `${b.h}: a collocation contains the word and is more than the word — "${c.word}"`)
    if (c.kind === 'family') ok(/^[a-z]+$/.test(c.word) && !forms.has(c.word) && /^(n|v|adj|adv)\. /.test(c.diff), () => `${b.h}: a relative is another word with its part of speech — ${c.word} ${c.diff}`)
    ok(c.kind === undefined || c.kind === 'colloc' || c.kind === 'family', () => `${b.h}: link kind known (${c.kind})`)
  }
  ok(e.ipa === '' || /^\/.+\/$/.test(e.ipa), () => `${b.h}: ipa in slashes`)
  const bad = simplifiedIn(JSON.stringify(e))
  ok(!bad, () => `${b.h}: Traditional Chinese throughout (found ${bad})`)
  // the stored entry is exactly what the checker would store again
  const again = normalizeWord({
    ...e,
    examples: e.examples.map(x => ({ ...x, sense: (x.m || 0) + 1 })),
    collocations: e.confusables.filter(c => c.kind === 'colloc').map(c => ({ en: c.word, zh: c.diff })),
    family: e.confusables.filter(c => c.kind === 'family').map(c => { const [pos, ...rest] = c.diff.split(' '); return { word: c.word, pos, zh: rest.join(' ') } }),
    confusables: e.confusables.filter(c => !c.kind)
  }, b)
  ok(JSON.stringify(again) === JSON.stringify(e), () => `${b.h}: passes the checker unchanged`)

  if (e.examples.length >= 3) tally.ex3++
  if (e.confusables.filter(c => c.kind === 'colloc').length >= 2) tally.col2++
  if (e.confusables.some(c => c.kind === 'family')) tally.fam++
  if (e.usage) tally.usage++
  if (e.mnemonic) tally.hook++
  if (e.meanings.length >= 2) tally.senses2++
}
const share = k => tally[k] / base.length
ok(share('ex3') > 0.97, `nearly every word has three sentences (${(share('ex3') * 100).toFixed(1)}%)`)
ok(share('col2') > 0.95, `nearly every word has collocations (${(share('col2') * 100).toFixed(1)}%)`)
ok(share('usage') > 0.8, `most words carry a usage note (${(share('usage') * 100).toFixed(1)}%)`)
console.log(`seed: ${base.length} words — ${n} checks ok\n  3 sentences ${tally.ex3} · collocations ${tally.col2} · relatives ${tally.fam} · usage note ${tally.usage} · hook ${tally.hook} · 2+ senses ${tally.senses2} · sentences on a later sense ${tally.taggedSense}`)
