#!/usr/bin/env node
/**
 * v9 — the sound chunks of the words (src/data/spell-data.js, lib/spell.js,
 * speakPart in lib/tts.js):
 *
 *   · every headword has chunks, and together they are the word;
 *   · their places lie inside the recording, in order, with no gap a learner
 *     would hear as a hole, and long enough to be heard;
 *   · two to four wrong spellings each: never the right one, never another
 *     word of the list that sounds the same;
 *   · options and tiles are mixed fairly, tiles never stand in the right
 *     order, and where they stand never tells which one is right;
 *   · mistakes of the kinds learners make are marked chunk by chunk;
 *   · every mistake gets a reason, 26 characters at most, never empty;
 *   · a chunk is cut out of the recording without a click, stops what plays,
 *     and gives way to the whole word when the file is missing.
 *
 *   node scripts/test-spell.mjs
 *
 * How the places sit on the sound itself was measured in Chromium and WebKit
 * when the data was made; here only the lengths of the files are read.
 */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { loadSpell, spellOf, chunkTexts, chunkStarts, chunkTiles, checkChunks, spellReason, isVariant } from '../src/lib/spell.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}
const some = list => `${list.length}: ${list.slice(0, 8).join(', ')}`

/* ---- before the data is there: nothing breaks ---- */
ok(spellOf('night') === null && chunkTexts('night') === null && spellReason('night', 'nite') === '', 'without data: null, and no line')
ok([chunkTiles('night'), checkChunks('night', 'nite'), chunkStarts('night')].every(x => Array.isArray(x) && !x.length), 'without data: empty lists')
await Promise.all([loadSpell(), loadSpell()])
ok(spellOf('zzyzx') === null && spellOf('') === null && spellOf(undefined) === null, 'an unknown word has none')

/* ---- the words ---- */
const words = base.map(b => ({ h: b.h, ipa: seed[b.id]?.ipa || '', s: spellOf(b.h) }))
const plain = words.filter(w => /^[a-z]+$/.test(w.h))
ok(plain.length === words.length && plain.length === 2801, `all headwords are plain letters (${plain.length} of ${words.length})`)
const without = words.filter(w => !w.s).map(w => w.h)
ok(!without.length, 'every headword has chunks', some(without))
const broken = words.filter(w => w.s.chunks.map(c => c.text).join('') !== w.h || w.s.chunks.some(c => !c.text || !c.ipa)).map(w => w.h)
ok(!broken.length, 'the chunks together are the word, each with letters and a sound', some(broken))
ok(words.every(w => w.s.tricky < w.s.chunks.length && w.s.stress < w.s.chunks.length), 'the hard and the stressed chunk exist')
ok(Object.isFrozen(spellOf('night')) && Object.isFrozen(spellOf('night').chunks[0]) && spellOf('Night ') === spellOf('night'), 'one frozen answer, whatever the case')
const symbols = new Set(words.flatMap(w => [...w.ipa.replace(/ɝ/g, 'ɜr').replace(/ɚ/g, 'ər').replace(/ɛ/g, 'e')]))
const odd = words.filter(w => w.s.chunks.some(c => [...c.ipa].some(ch => !symbols.has(ch)))).map(w => w.h)
ok(!odd.length, 'the sounds are written with the signs of the cards', some(odd))
const same = (h, list) => ok(chunkTexts(h).join('·') === list, `${h} is ${list}`, chunkTexts(h).join('·'))
for (const l of ['to·night', 'n·igh·t', 'b·oar·d', 'c·our·se', 'thr·ough', 'l·e·ngth', 'cr·i·me', 'eigh·t', 'b·e', 'let·ter', 'an·swer', 'busi·ness', 'jour·nal', 'na·tion', 'pic·ture', 'gov·ern·ment'].filter(l => spellOf(l.replace(/·/g, '')))) same(l.replace(/·/g, ''), l)

/* ---- the places ---- */
/** The length the browsers give the decoded clip: the sample count in the file's gapless tag (they agree on all 2,801). */
function clip (h) {
  const m = readFileSync(join(root, `public/audio/w2/${h}.m4a`)).toString('latin1').match(/ 0{8} [0-9A-F]{8} [0-9A-F]{8} ([0-9A-F]{16})/)
  return m ? parseInt(m[1], 16) / 24000 : 0
}
const VOWEL = /[aeiouæɑɔəɜɪʊʌ]/
const late = []; const mixed = []; const holes = []; const short = []; const deaf = []
for (const w of words) {
  const len = existsSync(join(root, `public/audio/w2/${w.h}.m4a`)) ? clip(w.h) : 0
  const cs = w.s.chunks
  let heard = 0
  cs.forEach((c, i) => {
    if (!(c.from >= 0 && c.to > c.from) || c.to > len + 1e-6) late.push(`${w.h} ${c.text} ${c.from}–${c.to} of ${len.toFixed(3)}`)
    if (i && (c.from < cs[i - 1].from || c.to < cs[i - 1].to)) mixed.push(w.h)
    if (c.from - heard > 0.08) holes.push(`${w.h} before ${c.text}`)
    heard = Math.max(heard, c.to)
    if (Math.round((c.to - c.from) * 1000) < 100) short.push(`${w.h} ${c.text} ${Math.round((c.to - c.from) * 1000)} ms`)
    if (!VOWEL.test(c.ipa) && !cs.some((v, k) => Math.abs(k - i) === 1 && VOWEL.test(v.ipa) && c.from <= v.from + 0.06 && c.to >= v.to - 0.041)) deaf.push(`${w.h} ${c.text}`)
  })
  if (len - heard > 0.08) holes.push(`${w.h} at the end`)
}
ok(!late.length, 'every chunk lies inside the recording', some(late))
ok(!mixed.length, 'one after the other', some(mixed))
ok(!holes.length, 'no gap of more than 80 ms', some(holes))
ok(!short.length, 'every chunk lasts at least 100 ms', some(short))
ok(!deaf.length, 'a consonant alone is heard with its vowel', some(deaf))
const starts = words.filter(w => { const s = chunkStarts(w.h); return s.length !== w.s.chunks.length || s[0] !== 0 || s.some((x, i) => i && x <= s[i - 1]) }).map(w => w.h)
ok(!starts.length, 'the chunks of a word light up one after the other', some(starts))

/* ---- the wrong spellings ---- */
const sound = ipa => ipa.replace(/[/ˈˌ.()ː]/g, '').replace(/ɛ/g, 'e').replace(/ɝ/g, 'ɜr').replace(/ɚ/g, 'ər')
const soundOf = new Map(words.map(w => [w.h, sound(w.ipa)]))
const withPart = (w, i, x) => w.s.chunks.map((c, k) => (k === i ? x : c.text)).join('')
const few = []; const right = []; const twins = []
for (const w of words) {
  w.s.chunks.forEach((c, i) => {
    if (c.wrong.length < 2 || c.wrong.length > 4 || new Set(c.wrong).size !== c.wrong.length || c.wrong.some(x => !/^[a-z]+$/.test(x))) few.push(`${w.h} ${c.text} (${c.wrong})`)
    for (const x of c.wrong) {
      const whole = withPart(w, i, x)
      if (x === c.text || whole === w.h || isVariant(w.h, whole)) right.push(`${w.h}: ${x}`)
      if (soundOf.has(whole) && soundOf.get(whole) === soundOf.get(w.h)) twins.push(`${w.h}: ${whole}`)
    }
  })
}
ok(!few.length, 'two to four different wrong spellings for every chunk', some(few))
ok(!right.length, 'none is right, none makes the other accepted spelling', some(right))
ok(!twins.length, 'none makes a word of the list that sounds the same', some(twins))
ok(isVariant('color', 'colour') && isVariant('gray', 'Grey') && !isVariant('color', 'color') && !isVariant('night', 'nite') && !isVariant('night', ''), 'the other accepted spelling is known')
ok(spellOf('tonight').chunks[1].wrong.slice(0, 3).some(x => x === 'nite') && spellOf('decision').chunks[2].wrong.includes('tion'), 'the likely ones are there (nite, decition)')

/* ---- tiles ---- */
/** Can the word be read off, one tile after another, from left to right? */
const readable = (tiles, parts) => { let at = 0; for (const t of tiles) if (t.text === parts[at]) at++; return at >= parts.length }
/** Another way to lay the word with these tiles? */
function otherWays (tiles, parts, word) {
  const ways = new Set(); const used = tiles.map(() => false)
  const go = (sofar, list) => {
    if (list.length === parts.length) { if (sofar === word && list.join('·') !== parts.join('·')) ways.add(list.join('·')); return }
    tiles.forEach((t, i) => { if (!used[i] && word.startsWith(sofar + t.text)) { used[i] = true; go(sofar + t.text, [...list, t.text]); used[i] = false } })
  }
  go('', []); return [...ways]
}
const badTiles = []; const off = []; const ways = []; const rank = [0, 0, 0]; let sets = 0; const firsts = [0, 0, 0]
for (const w of words) {
  const parts = chunkTexts(w.h)
  for (let k = 0; k < 6; k++) {
    const t = chunkTiles(w.h, { seed: k * 97 + 3 }); const texts = t.map(x => x.text)
    const extra = [...texts]; const all = parts.every(p => { const i = extra.indexOf(p); if (i < 0) return false; extra.splice(i, 1); return true })
    const hard = w.s.chunks[w.s.tricky]
    if (!all || extra.length !== 2 || extra.some(x => !hard.wrong.includes(x)) || new Set(t.map(x => x.key)).size !== t.length) badTiles.push(w.h)
    if (parts.length > 1 && readable(t, parts)) off.push(w.h)
    if (!k) ways.push(...otherWays(t, parts, w.h).map(x => `${w.h}: ${x}`))
    // among the tiles for one place — right, wrong, wrong — the right one stands first as often as the others
    const mine = texts.filter(x => x === hard.text || extra.includes(x))
    if (mine.length === 3) { rank[mine.indexOf(hard.text)]++; sets++ }
    if (parts.length > 2) firsts[texts[0] === hard.text ? 0 : extra.includes(texts[0]) ? 1 : 2]++
  }
}
ok(!badTiles.length, 'the tiles are the chunks and two wrong spellings of the hard one', some(badTiles))
ok(!off.length, 'never in the right order', some(off))
ok(!ways.length, 'only one way to lay the word', some(ways))
ok(rank.every(x => Math.abs(x / sets - 1 / 3) < 0.015), 'where a tile stands does not tell whether it is right', rank.map(x => (x / sets).toFixed(3)).join(' '))
ok(Math.abs(firsts[1] / firsts[0] - 2) < 0.2, 'nor does being the first tile (two wrong ones, one right)', firsts.join(' '))
ok(chunkTiles('tonight', { decoys: 0 }).map(x => x.text).join() === 'night,to' && chunkTiles('eye', { decoys: 2 }).length === 3, 'two chunks without wrong ones; one chunk')
const five = chunkTiles('recognize', { decoys: 6 }).map(x => x.text)
ok(five.length === 9 && spellOf('recognize').chunks[1].wrong.slice(0, 3).every(x => five.includes(x)), 'more wrong ones: of the hard chunk first, then of the others')

/* ---- an answer, chunk by chunk ---- */
const marks = (h, t) => checkChunks(h, t).map(c => (c.typed || '–') + (c.ok ? '✓' : '✗')).join(' ')
for (const [h, t, want] of [
  // the right letters in another order …
  ['tonight', 'tonigth', 'to✓ nigth✗'], ['answer', 'anwser', 'an✓ wser✗'], ['crime', 'crmie', 'cr✓ m✗ ie✗'],
  ['journal', 'jounarl', 'joun✗ arl✗'], ['board', 'borad', 'b✓ ora✗ d✓'], ['course', 'crouse', 'c✓ rou✗ se✓'],
  // … or its chunks (tiles in each other's places)
  ['through', 'oughthr', 'ough✗ thr✗'], ['tonight', 'nightto', 'night✗ to✗'],
  // … and another spelling of the same sound
  ['foundation', 'foundtion', 'foun✓ d✗ tion✓'], ['decision', 'desition', 'de✓ si✗ tion✗'],
  ['recognize', 'reguonize', 'reg✗ uo✗ nize✓'], ['counsel', 'consuel', 'cons✗ uel✗'],
  ['necessary', 'necesary', 'nec✓ e✗ sar✓ y✓'], ['tomorrow', 'tomorow', 'to✓ mo✗ row✓'], ['government', 'goverment', 'gov✓ er✗ ment✓'],
  ['tonight', 'Tonight ', 'to✓ night✓'], ['color', 'colour', 'col✓ our✓'], ['night', '', '–✗ –✗ –✗'], ['night', '不知道', '–✗ –✗ –✗']
]) if (spellOf(h)) ok(marks(h, t) === want, `${h}, written ${t || '(nothing)'}: ${want}`, marks(h, t))
// one wrong tile is found again in the letters alone (lowcation is low · ca · tion, not lo · wca · tion) …
const oneWrong = words.flatMap(w => w.s.chunks.flatMap((c, i) => c.wrong.map(x => ({ w, i, x, typed: withPart(w, i, x), tiles: w.s.chunks.map((y, k) => (k === i ? x : y.text)) }))))
const misread = oneWrong.filter(({ w, i, typed }) => checkChunks(w.h, typed).some((r, k) => r.ok === (k === i)))
ok(misread.length < 5, `the chunk that is wrong is the one that is marked (${oneWrong.length} mistakes, ${misread.length} read another way)`, some(misread.map(m => m.typed)))
ok(JSON.stringify(checkChunks('tonight', ['to', 'nite'])) === '[{"text":"to","typed":"to","ok":true},{"text":"night","typed":"nite","ok":false}]', 'tiles are judged as they stand')
const lost = words.filter(w => !checkChunks(w.h, w.h).every(c => c.ok) || w.s.chunks.some((c, i) => c.wrong.some(x => { const r = checkChunks(w.h, withPart(w, i, x)); return r.every(y => y.ok) || r.map(y => y.typed).join('') !== withPart(w, i, x) }))).map(w => w.h)
ok(!lost.length, 'the right word is all right; every mistake is marked, and no letter of it is lost', some(lost))

/* ---- the reason ---- */
const HAN = /[\u4E00-\u9FFF]/
const line = (h, t) => ({ h, t, r: spellReason(h, t) })
const all = words.flatMap(w => [line(w.h), line(w.h, 'x'), line(w.h, '不知道'), line(w.h, w.h), ...w.s.chunks.flatMap((c, i) => c.wrong.map(x => line(w.h, withPart(w, i, x))))])
const mute = all.filter(x => !HAN.test(x.r)).map(x => `${x.h} ${x.t}`); const long = all.filter(x => [...x.r].length > 26).map(x => `${x.h}: ${x.r}`)
ok(!mute.length, 'no mistake without a line', some(mute))
ok(!long.length, 'at most 26 characters', some(long))
for (const [h, t, want] of [
  ['tonight', 'tonigth', '順序是 g-h-t'], ['crime', 'crmie', '順序是 i-m-e'], ['journal', 'jounarl', '順序是 jour-nal'], ['board', 'borad', '順序是 o-a-r'],
  ['course', 'crouse', '順序是 o-u-r'], ['quite', 'quiet', 'quite 是相當，quiet 是安靜'], ['happen', 'hapen', 'p 要寫兩次'], ['water', 'watter', 't 只寫一次'],
  ['necessary', 'neccessary', '一個 c，兩個 s'], ['through', 'trough', 'thr 念 /θr/'], ['through', 'oughthr', '順序是 thr-ough'],
  ['soon', 'soone', '字尾沒有 e'], ['here', 'heree', 'e 只寫一次'], ['people', 'peopl', '字尾還有一個 e'], ['therefore', 'therefor', 'there＋fore，字尾有 e'], ['employee', 'employe', 'e 要寫兩次'],
  // (f 念 /f/ would explain nothing)
  ['chief', 'chie', '少了一個 f'], ['help', 'hilp', '是 e，不是 i'], ['potentially', 'poteantially', '多了一個 a'], ['student', 'studunt', 'dent 念 /dənt/']
]) ok(spellReason(h, t) === want, `${h}, written ${t}: ${want}`, spellReason(h, t))
{
  const pairs = words.map(w => ({ h: w.h, why: w.s.why, twin: w.s.why.match(/ 是.*，([a-z]+) 是/)?.[1] })).filter(x => x.twin)
  const not = pairs.filter(x => spellReason(x.h, x.twin) !== x.why || spellReason(x.h) !== x.why)
  ok(pairs.length > 50 && !not.length, `two words that sound alike are named to whoever wrote the other one (${pairs.length})`, not.map(x => x.h).join())
  ok(spellReason('site', 'siete') === '多了一個 e' && spellReason('advise', 'advize') === '是 s，不是 z', '… and to nobody else')
}
ok(/^igh 念 \/aɪ\/，[a-z]+、[a-z]+ 也是$/.test(spellOf('tonight').why) && /^tion 念 \/ʃən\//.test(spellReason('nation', 'nasion')), 'igh 念 /aɪ/，right、might 也是', spellOf('tonight').why)
// a line about a sound is about the chunk that was wrong — always, where the tiles are known
const astray = oneWrong.filter(({ w, i, tiles }) => { const r = spellReason(w.h, tiles); const m = r.match(/^([a-z]+) 念 \//); return m && r !== w.s.why ? m[1] !== w.s.chunks[i].text : r === w.s.why && i !== w.s.tricky && !/兩|一個|字尾/.test(r) && !r.includes(`，${tiles.join('')} 是`) }).map(m => `${m.tiles.join('·')}: ${spellReason(m.w.h, m.tiles)}`)
ok(!astray.length, 'the line speaks of the chunk that was wrong', some(astray))
ok(spellReason('location', ['low', 'ca', 'tion']) === 'lo 念 /loʊ/' && spellReason('no', ['ng', 'o']) === '多了一個 g', 'location from low · ca · tion, no from ng · o', spellReason('location', ['low', 'ca', 'tion']))
// what a line says of letters and sounds is so: the letters stand in the word, the sound in the word's own sounds, the examples are words of the list (or forms of them: said)
const heads = new Set(base.flatMap(b => [b.h, ...(b.f || [])])); const untrue = []
for (const w of words) {
  const m = w.s.why.match(/^([a-z]+) 念 \/([^/]+)\//); const like = w.s.why.match(/，([a-z]+(?:、[a-z]+)?) 也是$/)
  const ipa = w.s.chunks.map(c => c.ipa).join('')
  if (m && (!w.h.includes(m[1]) || !ipa.includes(m[2]))) untrue.push(`${w.h}: ${w.s.why}`)
  if (like && like[1].split('、').some(x => !heads.has(x) || x === w.h || (m && !x.includes(m[1])))) untrue.push(`${w.h}: ${w.s.why}`)
}
ok(!untrue.length, 'the lines are true to the letters and the sounds', some(untrue))

/* ---- the file ---- */
const file = readFileSync(join(root, 'src/data/spell-data.js')); const kb = gzipSync(file, { level: 9 }).length / 1024
ok(kb < 64, `the data stays small (${kb.toFixed(1)} KB gzipped)`)
ok(!/spell-data/.test(readFileSync(join(root, 'src/lib/spell.js'), 'utf8').replace(/import\('\.\.\/data\/spell-data\.js'\)|src\/data\/spell-data\.js/g, '')), 'and is only loaded when it is asked for')

/* ---- a chunk is played (lib/tts.js speakPart), on a pretended device ---- */
const RATE = 48000; const played = []; let files = true; const said = []
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
class Buf { constructor (len) { this.length = len; this.sampleRate = RATE; this.duration = len / RATE; this.d = new Float32Array(len) } getChannelData () { return this.d } }
class Ctx {
  constructor () { this.state = 'running'; this.destination = {} }
  createBuffer (ch, len) { return new Buf(len) }
  decodeAudioData (bytes, done) { const b = new Buf(RATE / 2); b.d.fill(0.5); done(b) }     // half a second of sound, no silence anywhere
  createBufferSource () { const s = { connect () {}, start () { played.push(s.buffer); s.t = setTimeout(() => s.onended?.(), 25) }, stop () { clearTimeout(s.t); s.stopped = true } }; return s }
}
globalThis.window = { AudioContext: Ctx, addEventListener () {}, __ttsTrace: [], speechSynthesis: { speaking: false, pending: false, getVoices: () => [{ lang: 'en-US', name: 'x', voiceURI: 'x', localService: true }], addEventListener () {}, cancel () {}, speak (u) { said.push(u.text); setTimeout(() => u.onend?.(), 5) } } }
globalThis.location = { hash: '#/learn' }
globalThis.SpeechSynthesisUtterance = class { constructor (t) { this.text = t } }
globalThis.fetch = async () => ({ ok: files, status: files ? 200 : 404, arrayBuffer: async () => new ArrayBuffer(8) })
const { setHeadwords } = await import('../src/lib/audioTts.js')
const { speakPart, speak } = await import('../src/lib/tts.js')
setHeadwords(base.map(b => b.h))
const trace = globalThis.window.__ttsTrace

let began = 0
ok(await speakPart('night', 0.1, 0.3, { onStart: () => { began++ } }) === true && began === 1, 'speakPart resolves when the chunk is over')
const cut = played.at(-1)
ok(cut.length === 0.2 * RATE, 'exactly the stretch asked for', `${cut.length}`)
ok(cut.d[0] === 0 && cut.d.at(-1) === 0 && cut.d[Math.round(0.004 * RATE)] > 0.2 && cut.d[Math.round(0.004 * RATE)] < 0.3 && cut.d[Math.round(0.009 * RATE)] === 0.5 && cut.d.at(-Math.round(0.009 * RATE)) === 0.5, 'faded in and out over 8 ms, untouched between')
ok(trace.length === 1 && trace[0].text === 'night' && trace[0].part.join() === '0.1,0.3' && trace[0].ended === true, 'the robot sees which stretch, and that it has ended', JSON.stringify(trace))
ok(await speak('night') === true && played.at(-1).length === RATE / 2 && played.at(-1).d.every(x => x === 0.5), 'the recording itself is not changed by it')
const [a, b] = [speakPart('night', 0, 0.2), sleep(8).then(() => speakPart('night', 0.2, 0.4))]
ok(await a === false && await b === true && trace.at(-2).ended === false && trace.at(-1).ended === true, 'a newer tap stops the older sound', JSON.stringify(trace.slice(-2)))
await speakPart('night', 0.1, 0.3, { rate: 0.7 })
ok(Math.abs(played.at(-1).length / RATE - 0.2 * 0.9 / 0.7) < 0.03, 'slowed like the word, when the learner has set it slow', `${played.at(-1).length / RATE}`)
const before = played.length
ok(await speakPart('night', 0.7, 0.9) === true && played.length === before + 1 && played.at(-1).length === RATE / 2, 'a place outside the recording: the whole word')
files = false
ok(await speakPart('month', 0.1, 0.3) === true && said.at(-1) === 'month' && played.length === before + 1, 'no file: the whole word, in the device\'s own voice', said.join())
ok(await speakPart('', 0, 1) === false, 'nothing to say')

console.log(`spell: ${words.length} words, ${words.reduce((x, w) => x + w.s.chunks.length, 0)} chunks, ${words.filter(w => w.s.why).length} lines, ${kb.toFixed(1)} KB gzipped — ${n} checks ok`)
process.exit(0)   // (the pretended sounds leave their timers behind)
