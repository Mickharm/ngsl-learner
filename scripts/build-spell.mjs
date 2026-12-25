/**
 * Writes src/data/spell-data.js: every headword as sound chunks — letters,
 * sound, place in the recording, the hard one with its reason, and wrong
 * spellings for each.
 *
 *   node scripts/build-spell.mjs <work dir> [--print word …]
 *
 * <work dir> holds sounds.json and lexicon.json from scripts/build-spell.py
 * (needed again only when a headword is recorded anew). `--print` shows words
 * instead of writing the file.
 *
 * What is decided by hand is in scripts/spell/: breaks.txt (syllables),
 * lines.txt (hard chunk and reason), wrongs.txt (mistakes people make) and a
 * few layouts and sounds in chunks.mjs.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { seedSounds, printed } from './spell/letters.mjs'
import { readBreaks, read, oneSyllable, chunksOf, cutsOf, ipaOf, said } from './spell/chunks.mjs'
import { segmentsOf, markMagic, Counts } from './spell/count.mjs'
import { Teach, LIMIT } from './spell/teach.mjs'
import { Wrongs } from './spell/wrong.mjs'

const work = process.argv[2]
if (!work) { console.error('node scripts/build-spell.mjs <work dir> [--print word …]'); process.exit(1) }
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const data = f => json(new URL(`../src/data/${f}`, import.meta.url))
const sounds = json(path.join(work, 'sounds.json')); const lexicon = json(path.join(work, 'lexicon.json'))
const seed = data('words.seed.json'); const breaks = readBreaks()

/** The other accepted spellings: never offered as a mistake. */
const VARIANTS = `analyze analyse apologize apologise behavior behaviour catalog catalogue center centre characterize characterise check cheque
cigarette cigaret color colour connection connexion criticize criticise defense defence dialog dialogue disk disc draft draught emphasize emphasise
favor favour favorite favourite fulfill fulfil gray grey harbor harbour hello hallo honor honour humor humour inquiry enquiry install instal
judgment judgement labor labour license licence meter metre mom mum neighbor neighbour neighborhood neighbourhood offense offence organization organisation
organize organise practice practise program programme realize realise recognize recognise reflection reflexion specialize specialise summarize summarise
theater theatre tire tyre adviser advisor among amongst okay ok toward towards while whilst whilst while learned learnt smelled smelt`.split(/\s+/)
const variants = new Map(); for (let i = 0; i < VARIANTS.length; i += 2) variants.set(VARIANTS[i], VARIANTS[i + 1])

const words = data('words.base.json').map(b => {
  const reading = read(b.h, sounds[b.h])
  const chunks = chunksOf(b.h, reading, breaks.get(b.h) || oneSyllable(reading.units))
  const prints = said(b.h, printed(reading.sounds, seedSounds(seed[b.id].ipa)))
  const ipas = chunks.map((c, i) => ipaOf(b.h, c, i, prints))
  const segs = chunks.map((c, i) => segmentsOf(b.h, chunks, i, reading, prints))
  const one = !breaks.has(b.h)
  markMagic(segs, one)
  return { h: b.h, chunks, ipas, segs, cuts: cutsOf(reading, chunks), T: reading.T, stress: Math.max(0, chunks.findIndex(c => c.vowel >= 0 && reading.sounds[c.vowel].st === 1)), one }
})
const counts = new Counts()
for (const w of words) counts.add(w.h, w.chunks, w.ipas, w.segs)
const teach = new Teach(words, counts); const wrongs = new Wrongs(words, counts, lexicon, variants)
/**
 * The same chunk gets the same wrong spellings in as many words as possible
 * (a smaller file): the commonest list in which nothing is wrong for this
 * word. Lists by hand, and the best of the hard chunk, stay.
 */
function share () {
  const key = (w, i) => `${w.chunks[i].text} ${w.ipas[i]}`
  const all = words.flatMap(w => w.chunks.map((c, i) => ({ w, i, key: key(w, i), may: new Set(wrongs.candidates(w, i).map(x => x.text)), hand: wrongs.hand.has(w.h + '|' + c.text) })))
  for (let round = 0; round < 3; round++) {
    const lists = new Map()
    for (const { w, i, key } of all) { if (!lists.has(key)) lists.set(key, new Map()); const m = lists.get(key); const l = w.wrong[i].join(); m.set(l, (m.get(l) || 0) + 1) }
    for (const { w, i, key, may, hand } of all) {
      if (hand) continue
      const own = w.wrong[i]
      const best = [...lists.get(key)].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0].split(',')).find(l => l.every(x => may.has(x)) && (i !== w.tricky || (l.length >= own.length && l.includes(own[0]))))
      if (best) w.wrong[i] = best
    }
  }
}
const faults = []
for (const w of words) {
  Object.assign(w, teach.of(w))
  w.wrong = w.chunks.map((c, i) => wrongs.of(w, i, i === w.tricky ? 4 : 3))
}
share()
for (const w of words) {
  if ([...w.why].length > LIMIT) faults.push(`${w.h}: the reason is too long (${w.why})`)
  w.wrong.forEach((l, i) => {
    const c = w.chunks[i]
    if (l.length < 2) faults.push(`${w.h}: ${c.text} has too few wrong spellings (${l}): add some to wrongs.txt`)
    for (const x of l) if (x === c.text || w.h.slice(0, c.at) + x + w.h.slice(c.at + c.text.length) === variants.get(w.h)) faults.push(`${w.h}: ${x} for ${c.text} is right`)
  })
}
if (faults.length) { console.error(faults.join('\n')); process.exit(1) }
export { words, counts, lexicon }

/* ---------- the file ---------- */

/** Numbers as text: one letter below 80, two from there on; ids always two. */
const DIGITS = [...Array(94).keys()].map(i => String.fromCharCode(33 + i)).filter(c => !'`\\$\'"'.includes(c)).join('')
const num = v => { if (v < 0 || v >= 80 + 9 * 89) throw new Error(`${v} does not fit`); return v < 80 ? DIGITS[v] : DIGITS[80 + Math.floor((v - 80) / 89)] + DIGITS[(v - 80) % 89] }
const id = v => DIGITS[Math.floor(v / 89)] + DIGITS[v % 89]
const STEP = 5; const LAP = 40        // ms a unit; two chunks may overlap by up to 40 units (the doubled t of let·ter)

/** Distinct entries, the frequent ones first: small numbers and a small file. */
function table (list) {
  const n = new Map(); for (const x of list) n.set(x, (n.get(x) || 0) + 1)
  const all = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0]); const at = new Map(all.map((x, i) => [x, i]))
  return { all, of: x => at.get(x) }
}
const VOWEL = /[aeiouæɑɔəɜɪʊʌ]/
const entry = (w, i) => `${w.chunks[i].text} ${w.ipas[i]} ${w.wrong[i].join(',')}`

function encode () {
  const chunks = table(words.flatMap(w => w.chunks.map((c, i) => entry(w, i))))
  const split = y => { const m = y.match(/^(.*)，([a-z、]+) 也是$/); return m ? [m[1], m[2].split('、').join(' ')] : [y, ''] }
  const heads = table(words.map(w => split(w.why)[0]))
  const rows = words.map(w => {
    const ids = w.chunks.map((c, i) => id(chunks.of(entry(w, i)))).join('')
    // places: of the chunks with a vowel; the others are heard together with their neighbour (see spell.js)
    const q = w.cuts.map(c => [Math.round(c.from / STEP), Math.round(c.to / STEP)]); const T = Math.floor(w.T / STEP)
    const own = w.chunks.map((c, i) => i).filter(i => VOWEL.test(w.ipas[i]))
    let places = ''
    own.forEach((i, k) => {
      if (i > 0) places += k ? num(q[own[k - 1]][1] - q[i][0] + LAP) : num(q[i][0])
      places += num(Math.min(i === w.chunks.length - 1 ? T : q[i][1], T) - q[i][0])
    })
    if (own.at(-1) !== w.chunks.length - 1) {
      places += num(T - q[own.at(-1)][1])
      const late = q.at(-1)[0] - q[own.at(-1)][0]                                   // a short vowel is played with a bit of what is before it (some): the last chunk is not
      if (late > 1) places += num(late)
    }
    const [head, like] = split(w.why)
    return { a: DIGITS[w.tricky * 8 + w.stress] + ids, b: places, c: id(heads.of(head)) + like }
  })
  const col = k => rows.map(r => r[k]).join('\n')
  return `/**
 * Written by scripts/build-spell.mjs — do not edit. Read through src/lib/spell.js.
 * PIECES: letters, sound, wrong spellings. WORDS: hard and stressed chunk, chunks. PLACES: in the recording, ${STEP} ms a unit.
 * HEADS and WHYS: the reason lines. VARIANTS: other accepted spellings.
 */
export const DIGITS = ${JSON.stringify(DIGITS)}
export const PIECES = \`${chunks.all.join('\n')}\`
export const WORDS = \`${col('a')}\`
export const PLACES = \`${col('b')}\`
export const HEADS = \`${heads.all.join('\n')}\`
export const WHYS = \`${col('c')}\`
export const VARIANTS = \`${VARIANTS.join(' ')}\`
`
}

if (process.argv[1].endsWith('build-spell.mjs')) {
  const at = process.argv.indexOf('--print')
  if (at > 0) {
    for (const w of words) if (process.argv.slice(at + 1).includes(w.h)) console.log([w.h, w.chunks.map(c => c.text).join('·'), w.ipas.join('·'), w.chunks[w.tricky].text, w.why, w.wrong.map((l, i) => `${w.chunks[i].text}: ${l.join(' ')}`).join('; '), w.cuts.map(c => `${Math.round(c.from)}–${Math.round(c.to)}`).join(' ')].join(' | '))
  } else {
    const out = encode()
    fs.writeFileSync(new URL('../src/data/spell-data.js', import.meta.url), out)
    console.log(`spell-data.js: ${words.length} words, ${words.reduce((n, w) => n + w.chunks.length, 0)} chunks, ${words.filter(w => w.why).length} reasons, ${Math.round(out.length / 1024)} KB, gzipped ${(zlib.gzipSync(out, { level: 9 }).length / 1024).toFixed(1)} KB`)
  }
}
