/**
 * v9.0 — the 20 spelling units (src/data/spelling.js).
 *
 *   node scripts/test-spelling-units.mjs
 *
 * The app makes the questions from these units, so a wrong entry becomes a wrong question: every word has to be a
 * word of the list, really have the unit's sound where the unit says it is, and no wrong spelling may turn out to
 * be another word.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import UNITS, { respell } from '../src/data/spelling.js'
import { simplifiedIn } from '../src/lib/hant.js'

const url = f => new URL('../' + f, import.meta.url)
const read = f => JSON.parse(readFileSync(url(f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
const byHead = new Map(base.map(b => [b.h, b]))
const known = new Set(base.flatMap(b => [b.h, ...(b.f || [])]).map(x => x.toLowerCase()))

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }

/** The dictionary writes one sound in several ways (ɛ or e, ɝː or ɜːr, ʃn or ʃən, a final l or əl). */
const V = 'aeiouæɑɔəɜɪʊʌ'
const even = ipa => ipa.replace(/[/ˈˌ.ː\u032C]/g, '').replace(/ɛ/g, 'e').replace(/ɝ/g, 'ɜr').replace(/ɚ/g, 'ər').replace(/r+/g, 'r')
  .replace(/([ʃʒ])n/g, '$1ən')
  .replace(new RegExp(`([bdfɡkmnpstvzʃʒθðŋr])l(?![${V}])`, 'g'), '$1əl')
  .replace(new RegExp(`([dstz])n(?![${V}])`, 'g'), '$1ən')

/** What takes up the line, counted as in test-tips.mjs: all but spaces and the English in backticks. */
const size = s => [...s.replace(/`[^`]*`/g, '').replace(/\s/g, '')].length
const HAN = /[\u4E00-\u9FFF]/
/** Traditional Chinese, typeset as in Taiwan: full-width marks, a space between Chinese and English, none beside a mark. */
function line (s, max, tag, bare = false) {
  ok(typeof s === 'string' && HAN.test(s) && !simplifiedIn(s), () => `${tag}: Traditional Chinese (${simplifiedIn(s || '') || 'no Chinese'}) — ${s}`)
  // each piece of English is one mark: a run in backticks, or a sound between slashes (in a title also bare letters)
  let t = s.replace(/`[^`]*`|\/[^/\s]+\//g, '\u0001')
  if (bare) t = t.replace(/[A-Za-z_]+/g, '\u0001')
  ok(size(s) <= max || (bare && size(s.replace(/[A-Za-z_]|\/[^/]+\//g, '')) <= max), () => `${tag}: at most ${max} characters (${size(s)}) — ${s}`)
  ok(!t.includes('`') && !/[A-Za-z]/.test(t), () => `${tag}: English in backticks — ${s}`)
  ok(!/[,.;:!?()[\]"'~+/]/.test(t), () => `${tag}: full-width punctuation — ${s}`)
  ok(!/[\u4E00-\u9FFF]\u0001|\u0001[\u4E00-\u9FFF]/.test(t), () => `${tag}: a space between Chinese and English — ${s}`)
  ok(!/\s[\u3000-\u303F\uFF00-\uFFEF]|[\u3000-\u303F\uFF00-\uFFEF]\s|\s\s|^\s|\s$/.test(t), () => `${tag}: no space beside a full-width mark — ${s}`)
  ok(!/[。；，、：]$/.test(s), () => `${tag}: no mark at the end — ${s}`)
}
const split = p => p[1] === '_'
/** The letters come twice and the first place is meant, as spelling.js says: sep-a-rate. */
const FIRST = new Set(['separate'])
const isSpelling = p => /^[a-z]+$/.test(p) || /^[aeiouy]_e$/.test(p)

ok(UNITS.length === 20, `20 units (${UNITS.length})`)
const titles = new Set()
const table = []
UNITS.forEach((u, i) => {
  const id = `sp${String(i + 1).padStart(2, '0')}`
  ok(u.id === id, `unit ${i + 1} is ${id}, in this order (${u.id})`)
  ok(!titles.has(u.title), `${id}: its title is not another unit's`)
  titles.add(u.title)
  line(u.title, 14, `${id} title`, true)

  ok(u.rule.length >= 1 && u.rule.length <= 3, `${id}: one to three lines of rule`)
  for (const r of u.rule) line(r, 24, `${id} rule`)
  const letters = Object.keys(u.subs)
  ok(letters.length >= 2 && letters.length <= 4 && letters.join('') === 'abcd'.slice(0, letters.length), `${id}: two to four sub-rules, a, b, c … (${letters})`)
  for (const k of letters) line(u.subs[k], 26, `${id} ${k}`)
  ok(new Set(Object.values(u.subs)).size === letters.length, `${id}: no two sub-rules with the same tip`)

  // the spellings: taught, not taught, and which wrong one to offer for which
  ok(u.pats.length && u.rivals.length && new Set([...u.pats, ...u.rivals]).size === u.pats.length + u.rivals.length, `${id}: pats and rivals, none in both`)
  ok([...u.pats, ...u.rivals].every(isSpelling), `${id}: spellings are letters, or a vowel with a silent e`)
  ok(Object.keys(u.vs).join() === u.pats.join(), `${id}: wrong spellings for each pat, in the same order`)
  const offered = new Set(Object.values(u.vs).flat())
  ok([...offered].every(s => u.pats.includes(s) || u.rivals.includes(s)) && u.rivals.every(s => offered.has(s)), `${id}: every wrong spelling is a pat or a rival, every rival is offered`)
  ok(!u.sounds || Object.keys(u.sounds).join() === u.pats.join(), `${id}: sounds, where given, cover every pat`)
  if (u.sounds) for (const s of Object.values(u.sounds)) ok(u.sound.split(', ').includes(s), `${id}: /${s}/ is among its sounds (${u.sound})`)

  // the words
  const heads = u.words.map(x => x.w)
  ok(heads.length >= 12 && heads.length <= 24, `${id}: 12 to 24 words (${heads.length})`)
  ok(new Set(heads).size === heads.length, `${id}: no word twice`)
  ok(heads.every((w, k) => byHead.has(w) && seed[byHead.get(w).id] && (!k || byHead.get(w).id > byHead.get(heads[k - 1]).id)), () => `${id}: headwords of the list, common first (${heads.filter((w, k) => !byHead.has(w) || (k && byHead.get(w).id <= byHead.get(heads[k - 1])?.id))})`)
  for (const s of letters) { const c = u.words.filter(x => x.sub === s).length; ok(c >= 4, `${id}: at least 4 words for ${s} (${c})`) }
  for (const p of u.pats) ok(u.words.some(x => x.pat === p), `${id}: a word with ${p}`)
  const doubled = u.pats.every(p => p.length === 2 && p[0] === p[1])
  for (const { w, pat, sub, not = [] } of u.words) {
    const tag = `${id} ${w}`
    ok(letters.includes(sub) && u.pats.includes(pat), `${tag}: its sub-rule and its spelling belong to the unit (${sub}, ${pat})`)
    ok(respell(w, pat, pat) === w, `${tag}: ${pat} occurs in it`)
    ok(split(pat) || w.split(pat).length === 2 || FIRST.has(w), `${tag}: ${pat} occurs once, or it is not clear which one is meant`)
    const ipa = even(seed[byHead.get(w).id].ipa)
    const sounds = (u.sounds?.[pat] ?? u.sound).split(', ').map(even)
    // where the letters end or begin the word, so must the sound
    const ends = w.endsWith(pat); const begins = w.startsWith(pat)
    ok(sounds.some(s => split(pat) ? new RegExp(`${s}[^${V}]+$`).test(ipa) : ends ? ipa.endsWith(s) : begins ? ipa.startsWith(s) : ipa.includes(s)), () => `${tag}: ${pat} is /${sounds.join(', ')}/ in /${ipa}/`)
    // the wrong spellings the app will show
    ok(not.every(s => u.vs[pat].includes(s)), `${tag}: "not" names spellings that would be offered (${not})`)
    const wrong = u.vs[pat].filter(s => !not.includes(s)).map(s => respell(w, pat, s)).filter(Boolean)
    ok(new Set(wrong).size === wrong.length && wrong.length >= (doubled ? 1 : 2), () => `${tag}: enough wrong spellings (${wrong})`)
    for (const x of wrong) ok(!known.has(x), () => `${tag}: "${x}" is a word too, it cannot be a wrong answer`)
  }
  ok(u.odd.length <= 4 && new Set(u.odd.map(x => x.w)).size === u.odd.length, `${id}: at most four exceptions, each once`)
  for (const { w, note } of u.odd) {
    ok(byHead.has(w) && !heads.includes(w), `${id}: the exception ${w} is a headword and not one of its words`)
    line(note, 20, `${id} ${w}`)
  }
  table.push(`  ${id} ${String(heads.length).padStart(2)} words (${letters.map(s => u.words.filter(x => x.sub === s).length).join('+')})  ${u.title}`)
})
ok(respell('night', 'igh', 'i_e') === 'nite' && respell('time', 'i_e', 'ie') === 'tiem' && respell('raise', 'ai', 'a_e') === 'rase' && respell('teacher', 'ea', 'e_e') === '', 'respell writes a spelling in and out')

/* ---- against the sound chunks, once they are there (scripts/build-spell.mjs): reported, not failed ---- */
let chunks = 'no chunk data yet'
if (existsSync(url('src/lib/spell.js')) && existsSync(url('src/data/spell-data.js'))) {
  const { loadSpell, spellOf } = await import('../src/lib/spell.js')
  await loadSpell()
  const odd = []; let fit = 0; let none = 0
  for (const u of UNITS) {
    for (const { w, pat } of u.words) {
      const parts = spellOf(w)?.chunks?.map(c => c.text)
      if (!parts || parts.join('') !== w) { none++; continue }
      const at = split(pat) ? w.search(new RegExp(`${pat[0]}[^aeiou]+e`)) : w.indexOf(pat)
      const to = split(pat) ? w.indexOf('e', at + 1) + 1 : at + pat.length
      const edges = parts.reduce((a, p) => [...a, a.at(-1) + p.length], [0])
      const one = edges.some((e, k) => e <= at && to <= edges[k + 1])
      // i_e of a short word is its vowel and the e that ends it; the two letters of hap·py stand on both sides
      const vowel = split(pat) && edges.includes(at) && edges.includes(at + 1) && to === w.length
      const twin = pat.length === 2 && pat[0] === pat[1] && edges.includes(at + 1)
      if (one || vowel || twin) fit++
      else odd.push(`${u.id} ${parts.join('·')} [${pat}]`)
    }
  }
  chunks = `${fit} fit the sound chunks, ${none} have none, ${odd.length} do not fit${odd.length ? ': ' + odd.join(', ') : ''}`
}

console.log(table.join('\n'))
console.log(`spelling units: ${UNITS.length}, ${UNITS.reduce((s, u) => s + u.words.length, 0)} entries, ${new Set(UNITS.flatMap(u => u.words.map(x => x.w))).size} different words; ${chunks} — ${n} checks ok`)
