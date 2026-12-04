/**
 * v7 — build the bundled dictionary: src/data/words.seed.json.
 *
 * Until v7 a word's meanings and sentences were made by Gemini on the
 * learner's phone the first time the word was needed: a wait before every new
 * batch, nothing offline, and two learners could be taught the same word from
 * different sentences. The whole list is now generated once, checked, and
 * shipped with the app.
 *
 *   GEMINI_API_KEY=… node scripts/build-word-seed.mjs            everything still missing
 *   … --ids 1-200            only these ranks        … --redo 12,40     regenerate these
 *   … --model gemini-3.8-flash   (default: the fast tier)   … --jobs 3
 *
 * Resumable: results are written after every batch; a word is kept only if it
 * passes `accept()` below, otherwise it is asked for again (up to 3 rounds).
 * scripts/test-seed.mjs is the gate the result has to pass.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { enrichWords, normalizeWord } from '../src/lib/gemini.js'
import { simplifiedIn } from '../src/lib/hant.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'src/data/words.seed.json')
const base = JSON.parse(readFileSync(join(root, 'src/data/words.base.json'), 'utf8'))
const arg = (name, dflt = '') => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : dflt }
const KEY = process.env.GEMINI_API_KEY || (existsSync(arg('keyfile')) ? readFileSync(arg('keyfile'), 'utf8').trim() : '')
if (!KEY) { console.error('set GEMINI_API_KEY or pass --keyfile <path>'); process.exit(1) }
const MODEL = arg('model', '')
const JOBS = Number(arg('jobs', '3'))
const BATCH = Number(arg('batch', '10'))

const parseIds = s => s.split(',').flatMap(p => { const [a, b] = p.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a] })
const seed = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const redo = new Set(arg('redo') ? parseIds(arg('redo')) : [])
const scope = arg('ids') ? new Set(parseIds(arg('ids'))) : null

/** Good enough to teach from? Returns '' or the reason it is not. */
export function accept (n) {
  if (!n.meanings.length) return 'no meaning'
  if (n.examples.length < 2) return `only ${n.examples.length} usable example(s)`
  const text = JSON.stringify(n)
  const s = simplifiedIn(text)
  if (s) return `simplified character ${s}`
  return ''
}

const todo = base.filter(w => (!scope || scope.has(w.id)) && (redo.has(w.id) || !seed[w.id]))
console.log(`seed: ${Object.keys(seed).length} done, ${todo.length} to do (model ${MODEL || 'fast tier'}, ${JOBS} jobs × ${BATCH})`)

const sleep = ms => new Promise(r => setTimeout(r, ms))
let done = 0; let rejected = 0; const t0 = Date.now()
const save = () => writeFileSync(OUT, JSON.stringify(seed))

async function batch (words, round) {
  let raw
  for (let attempt = 0; ; attempt++) {
    try { raw = await enrichWords(words.map(w => w.h), { key: KEY, model: MODEL }); break } catch (e) {
      if (attempt >= 5) { console.log(`  gave up on ${words.map(w => w.h).join(',')}: ${e.message}`); return words }
      await sleep(e.status === 429 ? 20000 * (attempt + 1) : 2500 * (attempt + 1))
    }
  }
  const again = []
  words.forEach((w, i) => {
    const n = raw[i] ? normalizeWord(raw[i], w) : null
    const why = n ? accept(n) : 'missing'
    if (why) { again.push(w); rejected++; if (round >= 2) console.log(`  ✗ ${w.h}: ${why}`) } else { seed[w.id] = n; done++ }
  })
  return again
}

let queue = [...todo]
for (let round = 0; round < 3 && queue.length; round++) {
  const batches = []
  for (let i = 0; i < queue.length; i += BATCH) batches.push(queue.slice(i, i + BATCH))
  const next = []
  let cursor = 0
  await Promise.all(Array.from({ length: JOBS }, async () => {
    while (cursor < batches.length) {
      const b = batches[cursor++]
      next.push(...await batch(b, round))
      if (cursor % 5 === 0 || cursor === batches.length) {
        save()
        console.log(`  round ${round + 1}: ${Math.min(cursor, batches.length)}/${batches.length} batches · ${done} words · ${Math.round((Date.now() - t0) / 1000)} s`)
      }
    }
  }))
  queue = next
}
save()
console.log(`seed: ${Object.keys(seed).length}/${base.length} words in the file; ${queue.length} still failing${queue.length ? ': ' + queue.map(w => w.h).join(', ') : ''}; ${rejected} rejections along the way`)
