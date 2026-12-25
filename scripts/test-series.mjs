/**
 * v7.4.0 — the graded series (src/data/series.js) and the songs of the week (src/data/songs.js), held to the
 * rules they were written to, with the app's own lexicon: an edit that raises the level, drops a target
 * word or a saying from the dialogue, or puts a song's lyrics in, is stopped here. (The writers' checker
 * also had warnings and cross-batch rules; these are its hard rules, on what is bundled.)
 *
 *   node scripts/test-series.mjs
 */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import SERIES, { CAST } from '../src/data/series.js'
import INDEX from '../src/data/series-index.js'
import SONGS from '../src/data/songs.js'
import STORIES, { LEVEL_CAP } from '../src/data/stories.js'
import { KIND_TIP, trapText } from '../src/data/part2.js'
import { makeLookup, wordTokens } from '../src/lib/lexicon.js'
import { isHant } from '../src/lib/hant.js'
import { VOICE_KEYS } from '../src/lib/audioTts.js'
import { layoutPart2 } from '../src/lib/part2.js'
import {
  nextEpisode, episodeAfter, logOpen, logFinish, newFinishedOn, canStartNew, starsFor, linesOf, speakersOf, voiceOf, sourceLine, replyItem, episodeAudio,
  songOfWeek, earlierSongs, songOpen, answerSlot, withAnswerAt
} from '../src/lib/series.js'

const base = JSON.parse(fs.readFileSync(new URL('../src/data/words.base.json', import.meta.url), 'utf8'))
const lookup = makeLookup(base)
const headById = new Map(base.map(w => [w.id, w.h]))

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }

/**
 * Known at every level, as the stories' test has it: numbers, days, months — and the words of a conversation
 * that NGSL leaves to its supplements (greetings, interjections), the places the series is set in, ordinals.
 * The spoken contractions (you'll, we'd, hadn't …) are NOT here: the lexicon resolves them since v7.4.
 */
const BASIC = new Set(['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'thousand', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'january', 'february', 'march',
  'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'ok', 'okay', 'hi', 'hello', 'hey', 'bye',
  'yeah', 'oh', 'wow', 'um', 'uh', 'hmm', 'taiwan', 'taipei', 'american', 'america', 'english', 'chinese',
  'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'])
const KINDS = new Set(Object.keys(KIND_TIP))
const TRAPS = new Set(['wh', 'yesno', 'echo', 'sound', 'tense', 'subject', 'off'])
const SLANG = /\b(gonna|wanna|gotta|kinda|sorta|ain't|dunno|lemme|gimme|y'all|outta|cuz|'cause|ya)\b/i
const CJK = /[㐀-鿿]/

/* ---- the cast: four people, four voices ---- */
ok(JSON.stringify(Object.keys(CAST)) === JSON.stringify(['Kai', 'Emma', 'Ray', 'Lin']), 'the cast is Kai, Emma, Ray and Lin')
ok(CAST.Kai.voice === 'second' && CAST.Emma.voice === 'normal' && CAST.Ray.voice === 'third' && CAST.Lin.voice === 'fourth', 'Kai second, Emma normal, Ray third, Lin fourth')
ok(new Set(Object.values(CAST).map(c => c.voice)).size === 4 && Object.values(CAST).every(c => VOICE_KEYS.includes(c.voice) && c.zh && isHant(c.zh)), 'four different recorded voices, each with a role in Chinese')

/* ---- every episode ---- */
const storyLines = new Set(STORIES.flatMap(s => s.pages.flatMap(p => p.lines.map(l => l.en.toLowerCase()))))
// (v9: the six stories built on missed words repeat what has been met before, on purpose)
const storyTargets = new Set(STORIES.filter(s => !s.missed).flatMap(s => s.words))
const seenLines = new Set(); const seenTitles = new Set(); const seenTargets = new Map()
ok(SERIES.length >= 16, `${SERIES.length} episodes`)
SERIES.forEach((s, idx) => {
  const tag = `${s.id} "${s.title}"`
  ok(/^d\d{2}$/.test(s.id) && s.id === 'd' + String(s.ep).padStart(2, '0') && s.ep === idx + 1, `${tag}: id d01, d02 … matching its episode number, in order`)
  ok(LEVEL_CAP[s.level], `${tag}: a known level`)
  ok(s.title && s.title_zh && s.cover && s.scene_zh && isHant(s.scene_zh + s.title_zh) && s.scene_zh.length <= 40, `${tag}: title, Chinese title, cover and a one-line scene in Traditional Chinese`)
  ok(!seenTitles.has(s.title.toLowerCase()), `${tag}: title not repeated`); seenTitles.add(s.title.toLowerCase())

  const pages = s.pages
  ok(pages.length >= 4 && pages.length <= 5, `${tag}: 4–5 pages (has ${pages.length})`)
  ok(new Set(pages.map(p => p.scene)).size === pages.length && pages.every(p => p.scene && p.lines.length >= 1 && p.lines.length <= 5), `${tag}: every page has its own scene and one to five lines`)
  const lines = linesOf(s)
  ok(lines.length >= 12 && lines.length <= 20, `${tag}: 12–20 lines (has ${lines.length})`)
  const speakers = speakersOf(s)
  ok(speakers.length >= 2 && speakers.length <= 3, `${tag}: two or three speakers (${speakers.join(', ')})`)
  for (const sp of speakers) ok(CAST[sp] && s.names.includes(sp), `${tag}: speaker ${sp} is in the cast and in names`)
  for (const l of lines) {
    const at = `${tag}: "${l.en}"`
    ok(l.who && l.en && l.zh && /[.?!]$/.test(l.en), `${at} has a speaker, English and Chinese, and ends with . ? or !`)
    ok(!/["“”]/.test(l.en) && !/\d/.test(l.en) && !CJK.test(l.en) && !SLANG.test(l.en), `${at}: no quotation marks, digits, Chinese, gonna/wanna`)
    ok(CJK.test(l.zh) && isHant(l.zh), `${at}: its Chinese is Traditional`)
    ok(wordTokens(l.en).length <= 18, `${at}: at most 18 words (${wordTokens(l.en).length})`)
    const k = l.en.toLowerCase()
    ok(!storyLines.has(k) && !seenLines.has(k), `${at}: a line of its own (not in another episode or a story)`); seenLines.add(k)
  }

  // the level: 150–250 words, 98% of them within the level by the app's own lexicon
  const names = new Set(s.names.map(x => x.toLowerCase()))
  const gloss = Object.keys(s.gloss || {}).map(x => x.toLowerCase())
  const cap = LEVEL_CAP[s.level]
  const tokens = wordTokens(lines.map(l => l.en).join(' '))
  const counted = tokens.filter(t => { const k = t.toLowerCase(); return !names.has(k) && !names.has(k.replace(/['’]s$/, '')) })
  ok(counted.length >= 150 && counted.length <= 250, `${tag}: 150–250 words of dialogue (has ${counted.length})`)
  const over = text => wordTokens(text).filter(t => {
    const k = t.toLowerCase().replace(/’/g, "'")
    if (names.has(k) || names.has(k.replace(/'s$/, '')) || BASIC.has(k) || BASIC.has(k.replace(/s$/, '')) || gloss.some(g => k.startsWith(g))) return false
    const id = lookup(k)
    return !id || id > cap
  }).map(t => { const id = lookup(t); return id ? `${t}(#${id} ${headById.get(id)})` : `${t}(?)` })
  const hard = over(lines.map(l => l.en).join(' '))
  const coverage = 1 - hard.length / counted.length
  ok(coverage >= 0.98, `${tag}: ${(coverage * 100).toFixed(1)}% of the words within level ${s.level} (need 98%) — above it: ${[...new Set(hard)].join(', ')}`)

  // five target words, NGSL, within the level, in the dialogue, nobody else's
  ok(s.words.length === 5, `${tag}: five target words`)
  for (const w of s.words) {
    const id = lookup(w)
    ok(id && id <= cap, `${tag}: target "${w}" is an NGSL word within the level`)
    ok(tokens.some(t => lookup(t) === id || t.toLowerCase() === w), `${tag}: target "${w}" is in the dialogue`)
    ok(!storyTargets.has(w) && !seenTargets.has(w), `${tag}: target "${w}" is not already a story's or ${seenTargets.get(w)}'s`); seenTargets.set(w, s.id)
  }
  ok(gloss.length <= 3, `${tag}: at most three glossed words`)
  for (const g of gloss) {
    const id = lookup(g)
    ok(!id || id > cap, `${tag}: gloss "${g}" is above the level (else it needs no gloss)`)
    ok(tokens.some(t => t.toLowerCase().startsWith(g)) && isHant(s.gloss[g]), `${tag}: gloss "${g}" is used, its meaning in Traditional Chinese`)
  }
  for (const nm of s.names) ok(speakers.includes(nm) || tokens.some(t => t.toLowerCase().replace(/'s$/, '') === nm.toLowerCase()), `${tag}: ${nm} speaks or is mentioned`)

  // three or four sayings, each in the dialogue as written — the episode screen shows the line it came from
  ok(s.phrases.length >= 3 && s.phrases.length <= 4, `${tag}: three or four sayings (has ${s.phrases.length})`)
  for (const p of s.phrases) {
    ok(p.en && p.zh && p.use_zh && p.ex && p.ex_zh && isHant(p.zh + p.use_zh + p.ex_zh), `${tag}: saying "${p.en}" has en, zh, use_zh, ex, ex_zh in Traditional Chinese`)
    ok(!!sourceLine(s, p), `${tag}: saying "${p.en}" is in the dialogue as written ("${p.form || p.en}")`)
    ok(/[.?!]$/.test(p.ex) && !/\d/.test(p.ex) && !SLANG.test(p.ex) && !seenLines.has(p.ex.toLowerCase()), `${tag}: the example of "${p.en}" is a full new sentence, no digits, no gonna/wanna`)
    ok(over(p.ex).length === 0, `${tag}: the example of "${p.en}" is within the level — ${over(p.ex).join(', ')}`)
  }
  if (s.notes_zh) ok(isHant(s.notes_zh), `${tag}: the usage note is Traditional Chinese`)

  // three questions in the stories' shape, the right answer written first (the screen shuffles)
  ok(s.quiz.length === 3, `${tag}: three questions`)
  for (const q of s.quiz) {
    ok(q.q && q.q_zh && q.explain_zh && isHant(q.q_zh + q.explain_zh), `${tag}: "${q.q}" has its Chinese and an explanation`)
    ok(q.options.length === 3 && new Set(q.options).size === 3 && q.answer === 0, `${tag}: "${q.q}" has three different options, the right one first`)
    ok(!/\d/.test([q.q, ...q.options].join(' ')) && over([q.q, ...q.options].join(' ')).length === 0, `${tag}: "${q.q}" — no digits, within the level: ${over([q.q, ...q.options].join(' ')).join(', ')}`)
  }

  // two "what do you say back" items in Part 2's shape
  ok(s.replies.length === 2, `${tag}: two reply items`)
  s.replies.forEach((r, k) => {
    const at = `${tag}: reply "${r.q}"`
    ok(KINDS.has(r.kind), `${at}: kind "${r.kind}" is one Part 2 knows`)
    ok(r.zh && r.right?.length === 2 && r.wrong?.length === 2 && r.wrong.every(w => w.length >= 3), `${at}: q, zh, right [en, zh], wrong [[en, zh, trap, cue?] × 2]`)
    for (const w of r.wrong) {
      ok(TRAPS.has(w[2]) && ((w[2] !== 'echo' && w[2] !== 'sound') || w[3]), `${at}: trap "${w[2]}" is one Part 2 knows, with its cue word where it needs one`)
      ok(trapText(w[2], w[3]).length > 4, `${at}: the trap is explained`)
    }
    const all = [r.q, r.right[0], ...r.wrong.map(w => w[0])]
    ok(all.every(t => /[.?!]$/.test(t) && !/\d/.test(t) && !SLANG.test(t)) && new Set(all.map(t => t.toLowerCase())).size === 4, `${at}: four different lines, each ending . ? !, no digits, no gonna/wanna`)
    ok(isHant(r.zh + r.right[1] + r.wrong.map(w => w[1]).join('')), `${at}: Chinese is Traditional`)
    ok(over(all.join(' ')).length === 0, `${at}: within the level — ${over(all.join(' ')).join(', ')}`)
    const laid = layoutPart2(replyItem(s, k), 7)
    ok(laid.options.length === 3 && laid.options.filter(o => o.correct).length === 1 && laid.options.filter(o => !o.correct).every(o => o.why), `${at}: laid out as Part 2 is — three options, one right, each wrong one with its reason`)
  })

  // what the screen plays: every line in its speaker's voice
  const audio = episodeAudio(s, CAST)
  ok(audio.lines.length === lines.length && audio.lines.every((it, i) => it.voice === voiceOf(CAST, lines[i].who)), `${tag}: the lines are played in their speakers' voices`)
})

/* ---- the index the timetable reads agrees with the episodes ---- */
ok(JSON.stringify(INDEX) === JSON.stringify(SERIES.map(e => ({ id: e.id, ep: e.ep, title: e.title, title_zh: e.title_zh, cover: e.cover }))), 'src/data/series-index.js lists every episode as series.js has it (regenerate both together)')

/* ---- the day's episode, the log, the stars (lib/series.js) ---- */
{
  let log = {}
  ok(nextEpisode(INDEX, log)?.id === 'd01', 'the first episode comes first')
  log = logOpen(log, 'd01')
  ok(nextEpisode(INDEX, log)?.id === 'd01' && log.d01.opens === 1 && !log.d01.stars, 'opened and left: still the next one')
  log = logFinish(log, 'd01', '2026-12-17', 2)
  ok(nextEpisode(INDEX, log)?.id === 'd02' && log.d01.stars === 2 && log.d01.at === '2026-12-17', 'finished: the next one is next')
  log = logFinish(log, 'd01', '2026-12-20', 1)
  ok(log.d01.stars === 2 && log.d01.at === '2026-12-20', 'a replay keeps the best stars')
  const all = Object.fromEntries(INDEX.map(e => [e.id, { stars: 1 }]))
  ok(nextEpisode(INDEX, all) === null && episodeAfter(INDEX, INDEX.at(-1).id) === null && episodeAfter(INDEX, 'd01')?.id === 'd02', 'after the last one: none')
  ok(starsFor(5) === 3 && starsFor(4) === 2 && starsFor(3) === 2 && starsFor(2) === 1 && starsFor(0) === 1, 'stars: five right 3, three or four 2, else 1')
}

/* ---- v8.0: one NEW episode a calendar day (lib/series.js canStartNew) ---- */
{
  let log = {}
  ok(canStartNew(log, '2026-12-17'), 'nothing watched: a new one may be begun')
  log = logOpen(log, 'd01')
  ok(canStartNew(log, '2026-12-17'), 'opened and left unfinished: still allowed (nothing new was finished)')
  log = logFinish(log, 'd01', '2026-12-17', 2)
  ok(log.d01.first === '2026-12-17' && newFinishedOn(log, '2026-12-17') && !canStartNew(log, '2026-12-17'), 'a new one finished today: no second new one today')
  ok(canStartNew(log, '2026-12-18') && canStartNew(log, '2026-12-19'), 'the next calendar day — a Friday or a Saturday too — the next one opens')
  log = logFinish(log, 'd02', '2026-12-19', 3)
  log = logFinish(log, 'd01', '2026-12-21', 1)
  ok(log.d01.first === '2026-12-17' && log.d01.at === '2026-12-21' && canStartNew(log, '2026-12-21'), 'a replay of an old one on Monday is not a new one: a new one may still be begun')
  ok(!canStartNew(log, '2026-12-19') && log.d02.first === '2026-12-19', 'the day d02 was first finished is that day')
  // a log written before v8.0 has no `first`
  const old = { d01: { stars: 2, at: '2026-12-15', opens: 1 }, d02: { stars: 1, at: '2026-12-16', opens: 2 } }
  ok(!canStartNew(old, '2026-12-16') && canStartNew(old, '2026-12-17'), 'an old entry counts by the day it was last finished')
  const replayed = logFinish(old, 'd01', '2026-12-17', 3)
  ok(replayed.d01.first === '2026-12-15' && canStartNew(replayed, '2026-12-17'), 'replaying an old entry takes its last-finished day as its first — the replay does not block a new one')
}

/* ---- the songs ---- */
{
  const ids = SONGS.map(s => s.id)
  ok(ids.join() === 'm01,m02,m03,m04,m05,m06', 'six songs, m01 to m06')
  ok(SONGS.map(s => s.week).join() === '2026-12-14,2026-12-21,2026-12-28,2027-01-04,2027-01-11,2027-01-18', 'one a week, from 14 December')
  ok(SONGS.every(s => new Date(`${s.week}T12:00:00`).getDay() === 1), 'every week starts on a Monday')
  for (const s of SONGS) {
    const tag = `${s.id} "${s.title}"`
    ok(s.title && s.artist && (s.year === null || Number.isInteger(s.year)) && s.intro_zh && isHant(s.intro_zh), `${tag}: title, artist, year (or none), an introduction in Traditional Chinese`)
    ok(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(s.link.url) && s.link.channel, `${tag}: the link is an https YouTube watch URL (${s.link.url}), with its channel`)
    if (!s.public_domain) ok(!('lyrics' in s) && !('lyrics_zh' in s) && !('lyrics_note_zh' in s), `${tag}: not in the public domain — no lyrics`)
    else ok(!s.lyrics || (s.lyrics.length === (s.lyrics_zh || []).length && s.lyrics.every(l => l && !/\d/.test(l))), `${tag}: public domain — each line of the words has its Chinese`)
    ok(s.phrases.length >= 3 && s.phrases.every(p => p.en && p.zh && p.use_zh && p.ex && p.ex_zh && /[.?!]$/.test(p.ex) && isHant(p.zh + p.use_zh + p.ex_zh)), `${tag}: its sayings have en, zh, use_zh, an example sentence and its Chinese`)
    ok(s.listening_zh.length >= 1 && s.listening_zh.every(isHant), `${tag}: what to listen for, in Traditional Chinese`)
    ok(s.quiz.length === 3 && s.quiz.every(q => q.q && q.q_zh && q.explain_zh && q.options.length === 3 && new Set(q.options).size === 3 && q.answer === 0), `${tag}: three questions, three different options each, the right one first`)
  }
  ok(songOfWeek(SONGS, '2026-12-03')?.id === 'm01', 'before the first week: the first song')
  ok(songOfWeek(SONGS, '2026-12-14')?.id === 'm01' && songOfWeek(SONGS, '2026-12-20')?.id === 'm01' && songOfWeek(SONGS, '2026-12-21')?.id === 'm02', 'a new song every Monday')
  ok(songOfWeek(SONGS, '2027-03-01')?.id === 'm06', 'after the last one the newest stays')
  ok(earlierSongs(SONGS, '2026-12-29').map(s => s.id).join() === 'm02,m01' && earlierSongs(SONGS, '2026-12-03').length === 0, 'the earlier songs: those whose week has passed, newest first')
  ok(songOpen(SONGS, 'm01', '2026-12-30') && !songOpen(SONGS, 'm05', '2026-12-30') && songOpen(SONGS, 'm01', '2026-12-03') && !songOpen(SONGS, 'zz', '2026-12-30'), 'a song whose week has not come cannot be opened')
}

/* ---- where the right answers land (v7.4.0): balanced, every set of three uses each place once ---- */
{
  const q = [0, 0, 0]; const r = [0, 0, 0]; const g = [0, 0, 0]
  for (const e of SERIES) {
    const per = new Set(); for (let k = 0; k < 3; k++) { const x = answerSlot(e.ep, k); q[x]++; per.add(x) }
    ok(per.size === 3, `${e.id}: its three questions put the answer in three different places`)
    for (let k = 0; k < 2; k++) { const m = (e.ep - 1) * 2 + k; r[answerSlot(1000 + Math.floor(m / 3), m % 3)]++ }
  }
  for (const s of SONGS) { const per = new Set(); for (let k = 0; k < 3; k++) { const x = answerSlot(s.id.charCodeAt(2) * 11 + s.id.charCodeAt(1), k); g[x]++; per.add(x) } ok(per.size === 3, `${s.id}: three places`) }
  const even = (a, total) => a.every(x => Math.abs(x - total / 3) <= Math.max(2, total * 0.08))
  ok(even(q, SERIES.length * 3) && even(r, SERIES.length * 2) && even(g, SONGS.length * 3), 'over the series and the songs, each place is the answer about a third of the time: ' + JSON.stringify({ q, r, g }))
  ok(JSON.stringify(withAnswerAt([2, 0, 1], 0, 2)) === '[2,1,0]' && JSON.stringify(withAnswerAt([0, 1, 2], 0, 0)) === '[0,1,2]' && JSON.stringify(withAnswerAt([1, 2, 0], 0, 1)) === '[1,0,2]', 'withAnswerAt moves only the answer')
}

console.log(`series: ${n} checks ok (${SERIES.length} episodes, ${SONGS.length} songs)`)
