/**
 * v7.2.0 — every English text the app itself holds and can speak, with the
 * voice it is spoken in. These are the texts recorded ahead (tools/voice/);
 * what is not listed here — the talk partner's replies, an article, a custom
 * scene — is written on the spot and still made by Gemini.
 *
 * The text is kept exactly as the screen hands it to speak() (trimmed, as
 * audioTts trims it): that string is what the clip is named after.
 *
 *   node scripts/speech-texts.mjs [out.json]     list them (counts on stdout)
 *
 * A text this misses is not a fault at run time — it falls back to Gemini as
 * before 7.2 — but scripts/test-recorded.mjs holds the list and the files
 * together, so a sentence added to the data is noticed before it ships.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CJK = /[　-〿㐀-鿿＀-￯]/
/** A whole sentence a button could speak: starts like one, ends like one, nothing typeset in it. */
const sentenceLike = s => typeof s === 'string' && s.length >= 6 && s.length <= 240 && /^["“‘']?[A-Z]/.test(s) && /[.?!]["”’']?$/.test(s) &&
  !CJK.test(s) && !/[✗❌✅`＿…→_]|\.\.\./.test(s)

/** @returns {Promise<Array<{text:string, voice:'normal'|'second'|'third'|'fourth', src:string[], word:boolean}>>} */
export async function speechTexts (root = ROOT) {
  const imp = p => import(pathToFileURL(join(root, p)).href)
  const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
  const base = read('src/data/words.base.json')
  const seed = read('src/data/words.seed.json')
  const { default: GRAMMAR } = await imp('src/data/grammar.js')
  const { default: STUDIO } = await imp('src/data/grammar-studio.js')
  const { default: STORIES } = await imp('src/data/stories.js')
  const { default: PART2 } = await imp('src/data/part2.js')
  const TALK = await imp('src/data/talk-topics.js')
  const MORPH = await imp('src/data/morphology.js')
  const ESS = await imp('src/data/essentials.js')
  const { default: SERIES, CAST } = await imp('src/data/series.js')
  const { default: SONGS } = await imp('src/data/songs.js')
  const { default: CLIPS } = await imp('src/data/clips.js')
  const { default: GRAMMAR_TIPS } = await imp('src/data/grammar-tips.js')
  const { default: ESSENTIAL_TIPS } = await imp('src/data/essentials-tips.js')
  const { solved: sentenceOf } = await imp('src/lib/grammarGames.js')
  const { sentencesOf, toOrder } = await imp('src/lib/talk.js')
  const da = await imp('src/lib/dayAudio.js')

  const headwords = new Set(base.map(b => String(b.h).toLowerCase()))
  const words = base.filter(b => seed[b.id]).map(b => ({ id: b.id, headword: b.h, ...seed[b.id] }))
  const out = new Map()
  function add (text, src, voice = 'normal') {
    if (typeof text !== 'string') return
    const t = text.trim()
    if (!t || CJK.test(t) || !/[A-Za-z]/.test(t)) return
    const k = `${voice}\n${t}`
    if (!out.has(k)) out.set(k, { text: t, voice, src: [] })
    const e = out.get(k)
    if (!e.src.includes(src)) e.src.push(src)
  }
  /** Walk a data object: `answer` strings are what DrillRunner speaks, sentence-like strings what the buttons do. */
  function harvest (o, src, key = '') {
    if (key === 'wrong') return   // a wrong sentence is shown, never spoken
    // nor is a wrong option (v9: "Please give me many water." was on the list)
    if (o && Array.isArray(o.options) && Number.isInteger(o.answer)) o = { ...o, options: [o.options[o.answer]] }
    if (typeof o === 'string') { if (sentenceLike(o) || (key === 'answer' && !CJK.test(o) && / /.test(o))) add(o, src); return }
    if (Array.isArray(o)) { for (const x of o) harvest(x, src, key); return }
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) harvest(v, src, k)
  }

  /** v9: after an example question the whole sentence is read aloud, with the right option in it (FollowUp.vue). */
  function solved (drills, src) {
    for (const d of drills || []) {
      if (!/_{2,}/.test(d.q || '') || !Array.isArray(d.options)) continue
      // (with no word in the gap — 「—」 — the sentence is read without one)
      const whole = sentenceOf({ type: 'choice', ...d })
      // 'We read 9:08 as "nine oh eight".' cannot be read aloud without saying it twice: only the answer is
      add(/\bread\b.*"/.test(whole) ? d.options[d.answer] : whole, src)
    }
  }

  for (const b of base) add(String(b.h), 'word')
  for (const w of words) for (const e of w.examples || []) add(e?.en, 'example')
  for (const w of words) for (const c of w.confusables || []) if (c?.kind === 'colloc' && c.word) add(String(c.word), 'colloc')
  for (const p of GRAMMAR) {
    for (const s of da.grammarSentences(p, STUDIO)) add(s, 'grammar')
    harvest(p, 'grammar+'); harvest(STUDIO[p.id], 'grammar+')
    solved(p.drills, 'grammar!'); solved(p.extra, 'grammar!')
    const tip = GRAMMAR_TIPS[p.id]
    for (const [en] of tip?.eg || []) add(en, 'grammar')
    solved(tip?.more, 'grammar!'); harvest(tip?.more, 'grammar+')
  }
  for (const s of STORIES) for (const x of da.storySentences(s)) add(x, 'story')
  for (const it of PART2) {
    add(it.q, 'part2')
    // an answer is heard in the second voice during the round, and in the first on the sheet afterwards
    for (const o of [it.right, ...(it.wrong || [])]) { add(o?.[0], 'part2', 'second'); add(o?.[0], 'part2') }
  }
  for (const t of TALK.TALK_TOPICS || []) {
    add(t.opener?.en, 'talk')
    for (const l of t.script || []) add(l?.en, 'talk')
    // v9: after the talk one sentence of an answer is put in order, and then read aloud by itself
    for (const s of t.samples || []) for (const x of [s, ...sentencesOf(s).filter(x => toOrder({ said: '', better: x }))]) add(x, 'talk')
  }
  for (const u of MORPH.UNITS || []) for (const w of da.partsWords(u)) add(w, 'parts')
  for (const u of Object.values(ESS.ESSENTIAL_BY_ID || {})) {
    for (const row of u.table?.rows || []) { const c = row?.[0]; if (typeof c === 'string' && /^[A-Za-z]/.test(c)) add(c.split(' ')[0], 'essentials') }
    harvest(u, 'essentials+')
    solved(u.drills, 'essentials!')
    const tip = ESSENTIAL_TIPS[u.id]
    for (const [en] of tip?.eg || []) add(en, 'essentials')
    solved(tip?.more, 'essentials!'); harvest(tip?.more, 'essentials+')
  }
  // v9: the listening ladder — every line in its speaker's voice; a word on the chips that is no headword
  // ("bought", "chairs") as a short text of its own
  for (const k of CLIPS) {
    for (const l of k.lines) add(l.en, 'clip', CAST[l.who].voice)
    for (const w of [...k.keys, ...k.decoys]) add(w, 'clip word')
  }
  // v7.4: the series — every line in its speaker's voice; each saying and its example, and the reply
  // questions, in the first voice; the responses in the second and the first, as Part 2's are
  for (const ep of SERIES) {
    for (const p of ep.pages) for (const l of p.lines) add(l.en, 'series', CAST[l.who].voice)
    for (const p of ep.phrases) { add(p.en, 'series'); add(p.ex, 'series') }
    for (const r of ep.replies) {
      add(r.q, 'series')
      for (const o of [r.right, ...r.wrong]) { add(o[0], 'series', 'second'); add(o[0], 'series') }
    }
  }
  // the songs of the week: our sayings and examples; the words only of a song in the public domain (spoken)
  for (const s of SONGS) {
    for (const p of s.phrases) { add(p.en, 'song'); add(p.ex, 'song') }
    if (s.public_domain) for (const l of s.lyrics || []) add(l, 'song')
  }
  add("Ted took the ten o'clock train to the airport.", 'settings')

  const list = [...out.values()]
  // a text that is exactly a headword plays the word's file, whatever screen asked (audioTts.headwordOf)
  for (const e of list) e.word = e.voice === 'normal' && headwords.has(e.text.toLowerCase().replace(/[.!?,;:]+$/, ''))
  return list
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const list = await speechTexts()
  const by = {}
  for (const e of list) { const k = (e.word ? 'word' : e.src[0]) + (e.voice !== 'normal' ? ` (${e.voice} voice)` : ''); by[k] = (by[k] || 0) + 1 }
  console.log(by)
  console.log(`${list.length} texts, ${list.filter(e => !e.word).length} sentences and phrases, ${list.reduce((n, e) => n + e.text.length, 0)} characters`)
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(list))
}
