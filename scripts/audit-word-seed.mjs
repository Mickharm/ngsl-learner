/**
 * v7 — a second reader for the bundled dictionary.
 *
 * The dictionary (src/data/words.seed.json) was written by one model and
 * checked for STRUCTURE by scripts/test-seed.mjs: every sentence contains its
 * word, every collocation contains its word, all of it is Traditional
 * Chinese. Structure does not catch "a gentle remind" — a collocation that
 * contains the word and is not English — or a usage note that states a rule
 * the wrong way round.
 *
 * So a different, stronger model reads every entry and is asked for one
 * thing: definite errors. Most of what it finds is one word from right
 * ("come back to office"), so the same reader is then asked for the
 * correction, and the correction has to pass the checks the original did
 * (the sentence still contains the word, Traditional Chinese, length). What
 * cannot be corrected is removed — a missing collocation costs nothing, a
 * wrong one teaches a mistake:
 *
 *   sentence     corrected; else dropped, if the word still has two left
 *   collocation  corrected; else dropped
 *   usage note   corrected; else blanked
 *   mnemonic     blanked unless a truthful one is offered
 *   relative     dropped
 *
 *   … --out audit.json                      1. read every entry, write the findings
 *   … --fix audit.json --out fixes.json     2. ask for a correction of each finding
 *   … --apply audit.json --fixes fixes.json --touched ids.txt
 *                                           3. correct or remove; list the words changed
 *   … --out audit2.json --ids "$(cat ids.txt)"   4. read the changed words again
 *   … --apply audit2.json                   5. what is still flagged is removed
 *
 * (1, 2, 4 need GEMINI_API_KEY or --keyfile.) Resumable. The findings are kept
 * beside the build, not shipped.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { simplifiedIn } from '../src/lib/hant.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SEED = join(root, 'src/data/words.seed.json')
const base = JSON.parse(readFileSync(join(root, 'src/data/words.base.json'), 'utf8'))
const seed = JSON.parse(readFileSync(SEED, 'utf8'))
const arg = (name, dflt = '') => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : dflt }

/* ---------------- apply ---------------- */
if (arg('apply')) {
  const found = JSON.parse(readFileSync(arg('apply'), 'utf8'))
  const byHead = new Map(base.map(w => [w.h.toLowerCase(), w.id]))
  const n = { collocation: 0, usage: 0, mnemonic: 0, example: 0, family: 0, skipped: 0 }
  const flat = t => String(t || '').trim().toLowerCase().replace(/[.!?…\s]+$/, '')
  // the reader often copies the whole line — "make a choice" = 做選擇 — where the English was asked for
  const english = t => { const q = String(t || '').match(/"([^"]+)"/); return q ? q[1] : String(t || '').split(' = ')[0] }
  const same = (a, b) => flat(a) === flat(b) || flat(a) === flat(english(b))
  const left = []   // flagged and still in the dictionary
  const touched = new Set()
  // corrections, by what they correct
  const fixes = new Map()
  const keyOf = f => `${String(f.headword || '').toLowerCase()}|${f.field}|${['usage', 'mnemonic'].includes(f.field) ? '' : flat(english(f.text))}`
  if (arg('fixes')) for (const x of JSON.parse(readFileSync(arg('fixes'), 'utf8')).fixes || []) fixes.set(keyOf(x), x)
  const baseOf = new Map(base.map(w => [w.id, w]))
  const clean = t => String(t || '').replace(/\s+/g, ' ').trim()
  const zhOk = t => /[\u4e00-\u9fff]/.test(t) && !simplifiedIn(t)
  const wordsIn = t => (String(t).match(/[A-Za-z']+/g) || [])
  n.fixed = 0; n.kept = 0
  /** Put the correction in. false when there is none or it does not pass. */
  const correct = (f, e, id) => {
    const x = fixes.get(keyOf(f)); if (!x) return false
    const b = baseOf.get(id)
    const forms = new Set([b.h.toLowerCase(), ...(b.f || []).map(v => String(v).toLowerCase())])
    const has = t => wordsIn(t).some(w => forms.has(w.toLowerCase()))
    const en = clean(x.en); const zh = clean(x.zh)
    if (f.field === 'example') {
      const k = e.examples.findIndex(o => same(o.en, f.text))
      const len = wordsIn(en).length
      if (k < 0 || !en || !has(en) || len < 3 || len > 18 || !zhOk(zh) || /[\u4e00-\u9fff]/.test(en)) return false
      if (e.examples.some((o, i) => i !== k && flat(o.en) === flat(en))) return false
      e.examples[k] = e.examples[k].m ? { en, zh, m: e.examples[k].m } : { en, zh }
      return true
    }
    if (f.field === 'collocation') {
      const k = e.confusables.findIndex(c => c.kind === 'colloc' && same(c.word, f.text))
      const phrase = en.replace(/[.!?…\s]+$/, ''); const len = wordsIn(phrase).length
      if (k < 0 || !has(phrase) || len < 2 || len > 5 || !zhOk(zh)) return false
      if (e.confusables.some((c, i) => i !== k && c.kind === 'colloc' && flat(c.word) === flat(phrase))) return false
      e.confusables[k] = { word: phrase, diff: zh, kind: 'colloc' }
      return true
    }
    if (f.field === 'usage') { if (!e.usage || !zhOk(zh) || zh.length > 80) return false; e.usage = zh; return true }
    if (f.field === 'mnemonic') { if (!e.mnemonic || !zhOk(zh) || zh.length > 90) return false; e.mnemonic = zh; return true }
    return false
  }
  for (const f of found.issues || []) {
    const id = byHead.get(String(f.headword || '').toLowerCase()); const e = id && seed[id]
    if (!e) { n.skipped++; continue }
    const before = JSON.stringify(n)
    // the second reader disagreed with the first: the original stands
    if (fixes.get(keyOf(f))?.keep) { n.kept++; continue }
    if (correct(f, e, id)) { n.fixed++; touched.add(id); continue }
    if (f.field === 'collocation') {
      const before = e.confusables.length
      e.confusables = e.confusables.filter(c => !(c.kind === 'colloc' && same(c.word, f.text)))
      if (e.confusables.length < before) n.collocation++; else n.skipped++
    } else if (f.field === 'family') {
      const before = e.confusables.length
      e.confusables = e.confusables.filter(c => !(c.kind === 'family' && same(c.word, f.text)))
      if (e.confusables.length < before) n.family++; else n.skipped++
    } else if (f.field === 'usage') { if (e.usage) { e.usage = ''; n.usage++ } else n.skipped++
    } else if (f.field === 'mnemonic') { if (e.mnemonic) { e.mnemonic = ''; n.mnemonic++ } else n.skipped++
    } else if (f.field === 'example') {
      const k = e.examples.findIndex(x => same(x.en, f.text))
      // a word keeps at least two sentences, one of them in its first sense
      const rest = e.examples.filter((_, i) => i !== k)
      if (k >= 0 && rest.length >= 2 && rest.some(x => !x.m)) { e.examples = rest; n.example++ } else n.skipped++
    } else n.skipped++
    if (n.skipped > JSON.parse(before).skipped) left.push({ id, headword: f.headword, field: f.field, text: f.text, problem: f.problem })
    else touched.add(id)
  }
  writeFileSync(SEED, JSON.stringify(seed))
  console.log(`audit applied: ${JSON.stringify(n)} — ${touched.size} words changed`)
  if (arg('left')) writeFileSync(arg('left'), JSON.stringify(left, null, 1))
  if (arg('touched')) writeFileSync(arg('touched'), [...touched].join(','))
  console.log(`left as they were: ${left.length}${left.length ? ` (words: ${[...new Set(left.map(x => x.id))].join(',')})` : ''}`)
  process.exit(0)
}

/* ---------------- read ---------------- */
const KEY = process.env.GEMINI_API_KEY || (existsSync(arg('keyfile')) ? readFileSync(arg('keyfile'), 'utf8').trim() : '')
if (!KEY) { console.error('set GEMINI_API_KEY or pass --keyfile <path>'); process.exit(1) }
const OUT = arg('out', 'seed-audit.json')
const MODEL = arg('model', 'gemini-pro-latest')
const JOBS = Number(arg('jobs', '4'))
const BATCH = Number(arg('batch', '20'))
const state = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { model: MODEL, done: [], issues: [] }

const SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      headword: { type: 'STRING' },
      field: { type: 'STRING', description: 'collocation | usage | example | mnemonic | family' },
      text: { type: 'STRING', description: 'the exact English text of the item (for usage/mnemonic: empty)' },
      problem: { type: 'STRING', description: 'what is wrong, in one short sentence' }
    },
    required: ['headword', 'field', 'text', 'problem']
  }
}
const SYSTEM = `You are a strict proofreader of English teaching material for Mandarin-speaking learners (CEFR A2–B1). You are given dictionary entries. Report ONLY definite errors — things a careful native-speaker teacher would refuse to print:

- collocation: not natural, correct English as a phrase (e.g. "a gentle remind", "make a different"), or its Chinese gloss is wrong.
- example: ungrammatical or clearly unnatural English, or the Chinese translation says something different.
- usage: the note states a rule that is false or misleading (e.g. says a verb takes "to" when it does not), or contradicts the entry's own examples.
- mnemonic: invents an etymology that is false (a word part that does not exist or does not mean that), or is nonsense.
- family: the listed relative is not a real common English word, is not related, or its part of speech is wrong.

Do NOT report: style preferences, a collocation that is merely less common, American vs British differences, sentences that are simple, glosses that are correct but could be fuller, anything you are not sure about. Most entries have no errors — an empty list is the normal answer. "text" must be copied exactly from the entry.`

const line = w => {
  const e = seed[w.id]
  const col = e.confusables.filter(c => c.kind === 'colloc').map(c => `"${c.word}" = ${c.diff}`).join(' | ')
  const fam = e.confusables.filter(c => c.kind === 'family').map(c => `${c.word} (${c.diff})`).join(' | ')
  return `### ${w.h}  [${e.meanings.map(m => `${m.pos} ${m.zh}`).join('; ')}]
examples: ${e.examples.map(x => `"${x.en}" = ${x.zh}`).join(' | ')}
collocations: ${col || '-'}
family: ${fam || '-'}
usage: ${e.usage || '-'}
mnemonic: ${e.mnemonic || '-'}`
}

async function ask (words) {
  return post({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: `Proofread these ${words.length} entries. Return a JSON array of definite errors (empty if none).\n\n${words.map(line).join('\n\n')}` }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: SCHEMA, maxOutputTokens: 32768 }
  })
}

async function post (body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body) }).catch(() => null)
    if (res?.ok) {
      const json = await res.json()
      const text = (json?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('')
      try { const out = JSON.parse(text); if (Array.isArray(out)) return out } catch { /* ask again */ }
    }
    if (attempt >= 4) return null
    await new Promise(r => setTimeout(r, (res?.status === 429 ? 20000 : 3000) * (attempt + 1)))
  }
}

/* ---------------- fix: a correction for each finding ---------------- */
if (arg('fix')) {
  const found = JSON.parse(readFileSync(arg('fix'), 'utf8'))
  const byHead = new Map(base.map(w => [w.h.toLowerCase(), w]))
  const st = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { model: MODEL, done: [], fixes: [] }
  const fixed = new Set(st.done)
  const byWord = new Map()
  for (const f of found.issues || []) {
    const w = byHead.get(String(f.headword || '').toLowerCase()); if (!w || fixed.has(w.id) || f.field === 'family') continue
    if (!byWord.has(w.id)) byWord.set(w.id, { w, items: [] })
    byWord.get(w.id).items.push(f)
  }
  const FIX_SCHEMA = {
    type: 'ARRAY',
    items: {
      type: 'OBJECT',
      properties: {
        headword: { type: 'STRING' },
        field: { type: 'STRING', description: 'copied from the problem: example | collocation | usage | mnemonic' },
        text: { type: 'STRING', description: 'the original text, copied exactly from the problem' },
        en: { type: 'STRING', description: 'corrected English (sentence or collocation). Empty for usage/mnemonic, or to delete the item.' },
        zh: { type: 'STRING', description: 'Traditional Chinese (Taiwan): translation / gloss / the corrected note. Empty to delete the item.' }
      },
      required: ['headword', 'field', 'text', 'en', 'zh']
    }
  }
  const FIX_SYSTEM = `You are correcting an English dictionary for Mandarin-speaking learners in Taiwan (CEFR A2–B1). Each entry is followed by problems a proofreader found in it. Return one correction per problem:

- example: a correct, natural sentence that keeps the SAME form of the headword in the SAME meaning, changing as little as possible (usually an article, a word, or the punctuation); 6–14 words, everyday vocabulary. "zh" is its natural Traditional Chinese translation. If only the translation was wrong, keep the English and correct the translation.
- collocation: the correct natural phrase, 2–5 words, which must contain the headword itself in one of its own forms; "zh" is its short Chinese gloss. If the idea needs a different word (e.g. "reminder" instead of "remind"), give instead another very common collocation of the headword that the entry does not already list.
- usage: "en" empty. "zh" is one sentence in Traditional Chinese, at most 45 characters, about the single most common mistake Taiwanese learners make with this word. It must be true as worded — say 通常 or 多半 rather than 一定 when there are exceptions — and must agree with the entry's own examples and collocations. English words may appear in it.
- mnemonic: "en" empty. Return "zh" empty to delete it, unless a short truthful memory aid is obvious (real word parts, real related words).

Copy "headword", "field" and "text" from the problem. Write Chinese as it is written in Taiwan (Traditional characters; 軟體 not 软件).`
  const jobs = [...byWord.values()]
  const batches = []
  for (let i = 0; i < jobs.length; i += 8) batches.push(jobs.slice(i, i + 8))
  console.log(`fix: ${jobs.length} words with findings to correct (${st.done.length} done), ${MODEL}`)
  let cursor = 0; const t0 = Date.now()
  await Promise.all(Array.from({ length: JOBS }, async () => {
    while (cursor < batches.length) {
      const b = batches[cursor++]
      const text = b.map(({ w, items }) => `${line(w)}\nproblems:\n${items.map(f => `- field: ${f.field} | text: ${f.text || '(the note above)'} | problem: ${f.problem}`).join('\n')}`).join('\n\n')
      const out = await post({
        systemInstruction: { parts: [{ text: FIX_SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: `Correct these ${b.reduce((k, x) => k + x.items.length, 0)} problems. Return a JSON array, one correction per problem.\n\n${text}` }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: FIX_SCHEMA, maxOutputTokens: 32768 }
      })
      if (out) { st.fixes.push(...out); st.done.push(...b.map(x => x.w.id)) }
      writeFileSync(OUT, JSON.stringify(st, null, 1))
      if (cursor % 5 === 0 || cursor >= batches.length) console.log(`  ${Math.min(cursor, batches.length)}/${batches.length} batches · ${st.fixes.length} corrections · ${Math.round((Date.now() - t0) / 1000)} s`)
    }
  }))
  console.log(`fix: ${st.fixes.length} corrections for ${st.done.length} words`)
  process.exit(0)
}

const done = new Set(state.done)
const LIMIT = Number(arg('limit', '0'))
const ONLY = arg('ids') ? new Set(arg('ids').split(',').map(Number)) : null
const todo = base.filter(w => seed[w.id] && !done.has(w.id) && (!ONLY || ONLY.has(w.id))).slice(0, LIMIT || undefined)
const batches = []
for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH))
console.log(`audit: ${done.size} words read, ${todo.length} to go (${MODEL}, ${JOBS} jobs × ${BATCH})`)
let cursor = 0; const t0 = Date.now()
await Promise.all(Array.from({ length: JOBS }, async () => {
  while (cursor < batches.length) {
    const b = batches[cursor++]
    const out = await ask(b)
    if (out) {
      const heads = new Set(b.map(w => w.h.toLowerCase()))
      state.issues.push(...out.filter(f => heads.has(String(f.headword || '').toLowerCase())))
      state.done.push(...b.map(w => w.id))
    }
    if (cursor % 5 === 0 || cursor === batches.length) {
      writeFileSync(OUT, JSON.stringify(state, null, 1))
      console.log(`  ${Math.min(cursor, batches.length)}/${batches.length} batches · ${state.issues.length} findings · ${Math.round((Date.now() - t0) / 1000)} s`)
    }
  }
}))
writeFileSync(OUT, JSON.stringify(state, null, 1))
const by = {}
for (const f of state.issues) by[f.field] = (by[f.field] || 0) + 1
console.log(`audit: ${state.done.length}/${ONLY ? ONLY.size : base.length} words read, ${state.issues.length} findings ${JSON.stringify(by)}`)
