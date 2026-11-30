/**
 * v6.2.0 audio-file speech: the parts that decide *whether* and *what* to play.
 * Audibility itself can only be checked on the phone.
 */
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { speechIsSilent } from '../src/lib/tts.js'
import { setHeadwords, headwordOf, wordUrl, pickTtsModel, pcmToChannel, ttsPrompt, fadeEdges, keepAliveSamples } from '../src/lib/audioTts.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let n = 0
const ok = (cond, msg) => { assert.ok(cond, msg); n++ }

/* which devices switch automatically */
const IOS27 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'
const IOS26 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
const IPAD27 = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15'
const MAC27 = IPAD27
const CRIOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'
ok(speechIsSilent(IOS27, 5), 'the reported iPhone (Safari 27.2) switches to audio')
ok(!speechIsSilent(IOS26, 5), 'iOS 26 — the other learner, working — keeps system speech')
ok(speechIsSilent(IPAD27, 5), 'an iPad (desktop UA, touch) on 27 switches')
ok(!speechIsSilent(MAC27, 0), 'a Mac on Safari 27 is not assumed broken')
ok(!speechIsSilent(CRIOS, 5), 'Chrome on iOS reports no Version/ and is left to the setting')
ok(!speechIsSilent(ANDROID, 5), 'Android keeps system speech')
ok(!speechIsSilent('', 0), 'no UA → system speech')

/* what counts as a headword */
const base = JSON.parse(readFileSync(join(root, 'src/data/words.base.json'), 'utf8'))
setHeadwords(base.map(w => w.h))
ok(headwordOf('be') === 'be', 'a headword is a headword')
ok(headwordOf('  Be. ') === 'be', 'case, spaces and end punctuation are ignored')
ok(headwordOf('to be') === null, 'a phrase is not a headword (goes to Gemini)')
ok(headwordOf('xyzzy') === null, 'an unknown word is not a headword')
ok(headwordOf('') === null, 'empty is not a headword')
ok(wordUrl('be').endsWith('audio/words/be.m4a'), 'file path')

/* every headword has its file */
const dir = join(root, 'public/audio/words')
ok(existsSync(dir), 'public/audio/words exists (run scripts/build-word-audio.mjs on a Mac)')
const files = new Set(readdirSync(dir))
const missing = base.filter(w => !files.has(`${w.h}.m4a`)).map(w => w.h)
ok(missing.length === 0, `every headword has audio — missing ${missing.length}: ${missing.slice(0, 10).join(', ')}`)
ok(files.size === base.length, `no stray files (${files.size} files, ${base.length} words)`)

/* model choice */
ok(pickTtsModel(['gemini-2.5-pro-preview-tts', 'gemini-2.5-flash-preview-tts']) === 'gemini-2.5-flash-preview-tts', 'flash over pro')
ok(pickTtsModel(['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview']) === 'gemini-3.1-flash-tts-preview', 'newest flash first')
ok(pickTtsModel([]) === null, 'none → null')

/* prompt */
ok(ttsPrompt('Hello there.', 1).endsWith('\nHello there.'), 'text is passed verbatim at the end')
ok(/slowly/.test(ttsPrompt('x', 0.7)), 'slow rate asks for slow speech')
ok(!/slowly/.test(ttsPrompt('x', 0.9)), 'default rate is not slow')

/* PCM */
const pcm = new ArrayBuffer(6)
const v = new DataView(pcm)
v.setInt16(0, 0, true); v.setInt16(2, 16384, true); v.setInt16(4, -32768, true)
const ch = pcmToChannel(pcm)
ok(ch.length === 3 && ch[0] === 0 && ch[1] === 0.5 && ch[2] === -1, 'PCM16 LE → float')
ok(pcmToChannel(new ArrayBuffer(5)).length === 2, 'odd trailing byte dropped')

/* no pop at the edges */
const flat = fadeEdges(new Float32Array(24000).fill(0.8), 24000)
ok(flat[0] === 0 && flat[flat.length - 1] === 0, 'first and last samples are silent (no step → no pop)')
ok(Math.abs(flat[12000] - 0.8) < 1e-6, 'the middle is untouched')
ok(flat[100] > 0 && flat[100] < 0.8 && flat[23900] > 0 && flat[23900] < 0.8, 'edges ramp rather than cut')
ok(flat.slice(23280).every((v, i, a) => i === 0 || v <= a[i - 1] + 1e-7), 'the fade-out only goes down')
ok(fadeEdges(new Float32Array(3).fill(1), 24000).length === 3, 'a buffer shorter than the fades is handled')

/* keep-alive: inaudible, but not silence */
const ka = keepAliveSamples(48000)
const peak = ka.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
ok(peak > 0, 'keep-alive is not exact zero (zero counts as silence and the output would still close)')
ok(peak <= 3e-5 && 20 * Math.log10(peak) < -88, `keep-alive peaks at ${(20 * Math.log10(peak)).toFixed(1)} dBFS — far below hearing`)
ok(ka.filter(v => v !== 0).length > 47000, 'nearly every sample is non-zero')

console.log(`audio-tts: ${n} checks passed`)
