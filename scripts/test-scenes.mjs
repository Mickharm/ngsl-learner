/**
 * v9.0 — the scenes of the third listening step (src/data/clips-series.js), held to the episodes they point into
 * and to the rules they were written to. An edit of an episode that moves a line, or takes out a word a scene asks
 * for, is stopped here, and so is a question whose answer is already on the screen.
 *
 *   node scripts/test-scenes.mjs
 *
 * What cannot be counted was tried on readers: that nobody guesses the options without the sound, and that with the
 * dialogue exactly one of them is right. After an edit of a question, try it on somebody again.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import SCENES from '../src/data/clips-series.js'
import SERIES, { CAST } from '../src/data/series.js'
import { makeLookup, wordTokens } from '../src/lib/lexicon.js'
import { simplifiedIn } from '../src/lib/hant.js'

const at = f => new URL('../' + f, import.meta.url)
const base = JSON.parse(readFileSync(at('src/data/words.base.json'), 'utf8'))
const seed = JSON.parse(readFileSync(at('src/data/words.seed.json'), 'utf8'))
const lookup = makeLookup(base)
const headById = new Map(base.map(w => [w.id, w.h]))
const NAMES = Object.keys(CAST)

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const fields = o => Object.keys(o).join(' ')
const right = q => q.options[q.answer]
const wrong = q => q.options.filter((_, i) => i !== q.answer)

/* ---- Chinese ---- */
const HAN = /[㐀-鿿]/
/** What is wrong with a line of Chinese, or ''. */
function fault (t) {
  if (!HAN.test(t)) return 'no Chinese'
  if (simplifiedIn(t)) return `simplified ${simplifiedIn(t)}`
  if (/[,.;:!?()"'\d]/.test(t)) return 'a digit or a half-width mark'
  if (/[A-Za-z][㐀-鿿]|[㐀-鿿][A-Za-z]/.test(t)) return 'no space between Chinese and a name'
  return /\s\s|^\s|\s$|\s[^A-Za-z㐀-鿿]|[^A-Za-z㐀-鿿]\s/.test(t) ? 'a space too many' : ''
}
/** What two lines can have in common: neighbouring pairs of characters, and names. */
const pieces = t => new Set([...(t.match(/[A-Za-z]+/g) || []), ...t.split(/[^㐀-鿿]+/).flatMap(r => [...r].slice(1).map((ch, i) => r[i] + ch))])
const shared = (a, b) => { const p = pieces(b); return [...pieces(a)].filter(x => p.has(x)) }
/** Pairs that say nothing by standing in two places. */
const EMPTY = new Set(['什麼', '真的', '這裡', '得很'])
const NUMBER = /[一二三四五六七八九十兩半百]/g

/** The situation line: a place, then who is heard. A new place is added here on purpose, with a look at whether it tells what they do. */
const PLACES = ['家裡', 'Ray 家裡', '辦公室裡', '美國的辦公室裡', '公司一樓', '會議室裡', '線上會議室裡', '電話中', '視訊中', '小麵店裡',
  '夜市裡', '山路上', '山上', '飯店裡', '台北的機場裡', '美國的機場裡', '車子裡']
const ONE = `(?:${NAMES.join('|')})`
const SITUATION = new RegExp(`^(?:${PLACES.join('|')})，(${ONE}(?:、${ONE})*) 和(?:太太)? (${ONE})(?:，留言的是 (${ONE}))?。$`)

/* ---- how words sound: the phonemes of the list, and how many of them have to change ---- */
const LONG = ['aɪ', 'aʊ', 'ɔɪ', 'eɪ', 'oʊ', 'tʃ', 'dʒ', 'ɜr', 'ər', 'ɔr', 'ɑr', 'ɛr', 'ɪr', 'ʊr']
/** An inflected form is taken as its headword. */
function sounds (word) {
  let s = String(seed[lookup(word)]?.ipa || '').replace(/[/ˈˌ.()ː\s\u032C]/g, '').replace(/ɹ/g, 'r').replace(/ɚ/g, 'ər').replace(/ɝ/g, 'ɜr')
    .replace(/g/g, 'ɡ').replace(/ɛ/g, 'e').replace(/er/g, 'ɛr')
  const out = []
  while (s) { const p = LONG.find(x => s.startsWith(x)) || s[0]; out.push(p); s = s.slice(p.length) }
  return out
}
/** 0 = the same, 1 = nothing in common. */
function apart (a, b) {
  let row = [0, ...b.map((_, j) => j + 1)]
  a.forEach((x, i) => { const next = [i + 1]; b.forEach((y, j) => next.push(Math.min(row[j] + (x === y ? 0 : 1), row[j + 1] + 1, next[j] + 1))); row = next })
  return row[b.length] / Math.max(a.length, b.length)
}
const HALF = 0.5

/** Its parts of speech in the list. A participle can stand where an adjective does, an -ing form where a noun does. */
function kinds (word) {
  const o = new Set((seed[lookup(word)]?.meanings || []).map(m => m.pos.replace(/v[ti]\./, 'v.')))
  if (/(ed|en)$/.test(word)) o.add('adj.')
  if (/ing$/.test(word)) o.add('n.')
  return o
}

/** A question with three options. */
function choice (tag, q, max) {
  ok(q.options.length === 3 && new Set(q.options).size === 3, `${tag}: three different options`)
  ok([0, 1, 2].includes(q.answer), `${tag}: an answer 0, 1 or 2 (${q.answer})`)
  for (const o of q.options) ok(o.length <= max && !/[，。？！]$/.test(o), `${tag}: at most ${max} characters and no mark at the end (${o}, ${o.length})`)
  ok(q.q_zh.endsWith('？'), `${tag}: the question ends with ？ (${q.q_zh})`)
  for (const t of [q.q_zh, ...q.options]) ok(!fault(t), `${tag}: ${fault(t)} — ${t}`)
}

/* ---- two pages of every episode, in order ---- */
ok(SCENES.length === SERIES.length * 2, `two scenes for each of ${SERIES.length} episodes (${SCENES.length})`)
SERIES.forEach((e, i) => {
  const two = SCENES.slice(i * 2, i * 2 + 2)
  ok(two.every(c => c.ep === e.id) && two[0].page < two[1].page, `${e.id}: its two pages, in order (${two.map(c => c.id).join(', ')})`)
})

const decoys = new Map()
for (const c of SCENES) {
  const tag = c.id
  ok(fields(c) === 'id ep page ctx_zh topic keys decoys details gaps', `${tag}: its fields, in order (${fields(c)})`)
  ok(fields(c.topic) === 'q_zh options answer' && c.details.every(d => fields(d) === 'q_zh options answer line') && c.gaps.every(g => fields(g) === 'line word wrong'), `${tag}: the fields of its questions and blanks`)
  const ep = SERIES.find(e => e.id === c.ep); const lines = ep.pages[c.page]?.lines
  ok(lines && c.id === `${c.ep}p${c.page + 1}`, `${tag}: page ${c.page} is there, and the id counts it from 1`)
  const who = [...new Set(lines.map(l => l.who))]
  ok(lines.length >= 4 && lines.length <= 6 && who.length >= 2, `${tag}: 4–6 lines, at least two people (${lines.length}, ${who.join(' ')})`)
  const said = lines.flatMap(l => wordTokens(l.en)).map(w => w.toLowerCase())
  const same = (a, b) => a === b || (!!lookup(a) && lookup(a) === lookup(b)) // in any form: buy = bought
  const times = w => said.filter(s => same(s, w.toLowerCase())).length

  // the situation line: the place, and the people who are heard
  const m = SITUATION.exec(c.ctx_zh)
  ok(m && c.ctx_zh.length <= 24 && !fault(c.ctx_zh), `${tag}: the place and the people, nothing else, at most 24 characters (${c.ctx_zh}, ${c.ctx_zh.length}) ${fault(c.ctx_zh)}`)
  const named = [...m[1].split('、'), m[2], m[3]].filter(Boolean)
  ok([...named].sort().join() === [...who].sort().join(), `${tag}: names exactly those who speak (${named.join(' ')} / ${who.join(' ')})`)

  // the topic
  choice(`${tag} topic`, c.topic, 10)
  ok(c.topic.q_zh === '他們在講什麼？', `${tag}: the topic question (${c.topic.q_zh})`)
  const hint = shared(right(c.topic), c.ctx_zh)
  ok(hint.every(x => NAMES.includes(x)), `${tag}: a word of the right topic is in the situation line (${hint.join(' ')})`)
  ok(!hint.length || c.topic.options.every(o => NAMES.some(x => o.includes(x))), `${tag}: only the right topic names somebody of the situation line (${right(c.topic)})`)

  // the words
  ok(c.keys.length === 4 && c.keys.every((k, i) => /^[a-z]+$/.test(k) && !c.keys.slice(0, i).some(x => same(x, k))), `${tag}: four different words in small letters (${c.keys})`)
  for (const k of c.keys) ok(said.includes(k), `${tag}: "${k}" is said, in this form`)
  ok(c.decoys.length === 3 && new Set(c.decoys).size === 3, `${tag}: three different words that are not said (${c.decoys})`)
  c.decoys.forEach((d, i) => {
    decoys.set(d, (decoys.get(d) || 0) + 1)
    ok(headById.get(lookup(d)) === d && lookup(d) <= 2000, `${tag}: "${d}" is a headword within rank 2000 (${lookup(d)})`)
    ok(existsSync(at(`public/audio/w2/${d}.m4a`)), `${tag}: "${d}" has a recording`)
    ok(!times(d), `${tag}: "${d}" is not said in any form`)
    // nobody can hear it all the same: as a word that sounds alike, inside one, or across two
    const p = sounds(d)
    const heard = lines.flatMap(l => l.en.split(/[.?!,]/)).filter(t => ` ${wordTokens(t).flatMap(sounds).join(' ')} `.includes(` ${p.join(' ')} `))
    ok(p.length && !heard.length, `${tag}: "${d}" can be heard in "${heard[0]?.trim()}"`)
    // (a word of two sounds, like "to", is half like a great many: it only counts for the first)
    const near = said.filter(w => sounds(w).length > (i ? 2 : 1)).map(w => [apart(p, sounds(w)), w]).sort((x, y) => x[0] - y[0])[0]
    if (i === 0) ok(near[0] <= HALF, `${tag}: "${d}", the first, sounds like a word that is said (nearest: ${near[1]}, ${near[0].toFixed(2)})`)
    else ok(near[0] >= HALF, `${tag}: "${d}" belongs to the scene and sounds like nothing in it (${near[1]}, ${near[0].toFixed(2)})`)
  })

  // the two questions
  ok(c.details.length === 2 && c.details[0].q_zh !== c.details[1].q_zh, `${tag}: two different questions`)
  c.details.forEach((q, i) => {
    const t = `${tag} detail ${i + 1}`
    const other = c.details[1 - i]
    choice(t, q, 14)
    ok(Number.isInteger(q.line) && lines[q.line], `${t}: line ${q.line} is there`)
    const plain = s => s.replace(/[^A-Za-z㐀-鿿]/g, '')
    ok(!ep.quiz.some(x => plain(x.q_zh) === plain(q.q_zh)), `${t}: not a question of the episode's own quiz (${q.q_zh})`)
    const seen = [c.ctx_zh, right(c.topic), q.q_zh, other.q_zh, right(other)]
    const told = shared(right(q), seen.join('｜')).filter(x => !NAMES.includes(x) && !EMPTY.has(x) && !wrong(q).some(o => pieces(o).has(x)))
    ok(!told.length, `${t}: the answer is already on the screen (${right(q)}: ${told.join(' ')})`)
    // three numbers of a kind: the right one is the number of its line
    const digits = right(q).match(NUMBER)
    if (digits && new Set(q.options.map(o => o.replace(NUMBER, ''))).size === 1) {
      ok(digits.every(x => lines[q.line].zh.includes(x)), `${t}: the number of line ${q.line} (${right(q)} / ${lines[q.line].zh})`)
    }
  })

  // the blanks
  ok(c.gaps.length === 2 && c.gaps[0].line !== c.gaps[1].line, `${tag}: two blanks, in two lines`)
  for (const g of c.gaps) {
    const t = `${tag} blank "${g.word}"`
    ok(lines[g.line] && wordTokens(lines[g.line].en).includes(g.word), `${t}: stands in line ${g.line}, written like this`)
    ok(times(g.word) === 1, `${t}: said once in the scene, in any form, so no other line shows it (${times(g.word)})`)
    ok(!c.keys.some(k => same(k, g.word.toLowerCase())), `${t}: not one of the words shown before`)
    ok(g.wrong.length === 2 && g.wrong[0] !== g.wrong[1], `${t}: two different wrong words`)
    for (const w of g.wrong) {
      ok(!times(w) && ![...c.keys, ...c.decoys].some(k => same(k, w.toLowerCase())), `${t}: "${w}" is neither said nor shown before`)
      ok(/^[A-Z]/.test(w) === /^[A-Z]/.test(g.word), `${t}: "${w}" begins like the right one, small or capital`)
      ok(lookup(w) && [...kinds(w)].some(k => kinds(g.word).has(k)), `${t}: "${w}" is of the list and of the same kind (${[...kinds(g.word)]} / ${[...kinds(w)]})`)
    }
  }
}

/* ---- all of them ---- */
for (const [d, k] of decoys) ok(k <= 2, `"${d}" is the unsaid word of ${k} scenes: two at most`)
const topics = SCENES.map(c => right(c.topic))
ok(new Set(topics).size === topics.length, `every scene has a topic of its own (${topics.filter((t, i) => topics.indexOf(t) !== i)})`)
const spread = [c => c.topic, c => c.details[0], c => c.details[1]].map(of => [0, 1, 2].map(p => SCENES.filter(c => of(c).answer === p).length))
spread.forEach((s, i) => ok(Math.max(...s) - Math.min(...s) <= 2, `${['topics', 'first questions', 'second questions'][i]}: right answers evenly in the three places (${s.join('/')})`))
const all = SCENES.flatMap(c => [c.topic, ...c.details])
const longest = all.filter(q => wrong(q).every(o => o.length < right(q).length)).length
ok(longest <= all.length / 3, `the longest option is the right one no more often than chance would have it (${longest} of ${all.length})`)

console.log(`scenes: ${n} checks ok (${SCENES.length} scenes of ${SERIES.length} episodes, ${all.length} questions; right answers ${spread.map(s => s.join('/')).join(', ')}; the longest option is right in ${longest})`)
