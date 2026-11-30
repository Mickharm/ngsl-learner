/**
 * v6.2.0 audio-file speech: the parts that decide *whether* and *what* to play.
 * Audibility itself can only be checked on the phone.
 */
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { speechIsSilent } from '../src/lib/tts.js'
import { setHeadwords, headwordOf, wordUrl, pickTtsModel, pcmToChannel, ttsRequest, fadeEdges, readWav, stretch, tempoFor } from '../src/lib/audioTts.js'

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
ok(/^gemini-3\.8-flash/.test(pickTtsModel(['gemini-2.5-pro-preview-tts', 'gemini-3.1-flash-tts-preview', 'gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'])), 'the current line-up picks a 3.8 flash model')
ok(pickTtsModel([]) === null, 'none → null')

/* the request: the sentence and nothing else (Gemini 3.8 reads every word it is given) */
const SENT = 'She has lived here for three years.'
const reqBody = ttsRequest(SENT, 'Kore')
ok(reqBody.contents.length === 1 && reqBody.contents[0].parts.length === 1, 'one part')
ok(reqBody.contents[0].parts[0].text === SENT, 'the text is exactly the sentence — no instruction to be read aloud')
ok(!/read|aloud|say|slowly|clearly/i.test(JSON.stringify(reqBody).replace(SENT, '')), 'no instruction anywhere else in the body')
ok(reqBody.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName === 'Kore', 'voice is passed')
ok(!('systemInstruction' in reqBody), 'no system instruction')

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

/* Gemini 3.8 answers with a WAV file: header, samples, C2PA trailer */
function wav ({ samples, channels = 1, rate = 24000, dataSize, trailer = null, bits = 16, riffChunkTrailer = true }) {
  const data = Buffer.alloc(samples.length * 2)
  samples.forEach((v, i) => data.writeInt16LE(v, i * 2))
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(0xFFFFFFFF, 4); head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(channels, 22)
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * channels * 2, 28)
  head.writeUInt16LE(channels * 2, 32); head.writeUInt16LE(bits, 34)
  head.write('data', 36); head.writeUInt32LE(dataSize ?? data.length, 40)
  const parts = [head, data]
  if (trailer) {
    if (riffChunkTrailer) { const h = Buffer.alloc(8); h.write('C2PA', 0); h.writeUInt32LE(trailer.length, 4); parts.push(h) }
    parts.push(trailer)
  }
  const b = Buffer.concat(parts)
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
// speech-like samples, and a trailer that is loud when played as samples
const speech = Array.from({ length: 4800 }, (_, i) => Math.round(9000 * Math.sin(i / 7)))
const jumbf = Buffer.concat([Buffer.from([0, 0, 0x17, 0x70]), Buffer.from('jumb'), Buffer.alloc(5992, 0x7f)])
const same = (r, want = speech) => {
  if (!r || !r.pcm || r.pcm.byteLength !== want.length * 2) return false
  const v = new DataView(r.pcm)
  return want.every((x, i) => v.getInt16(i * 2, true) === x)
}

ok(readWav(new ArrayBuffer(4800)) === null, 'bare PCM (3.1 and earlier) is not mistaken for a WAV')
ok(same(readWav(wav({ samples: speech }))), 'a plain WAV gives back exactly its samples, header gone')
ok(same(readWav(wav({ samples: speech, trailer: jumbf }))), 'a C2PA chunk after the samples is dropped (the static at the end)')
ok(same(readWav(wav({ samples: speech, trailer: jumbf, dataSize: 0xFFFFFFFF }))), '… also when the data size is a streaming placeholder (0xFFFFFFFF)')
ok(same(readWav(wav({ samples: speech, trailer: jumbf, dataSize: 0 }))), '… or 0')
ok(same(readWav(wav({ samples: speech, trailer: jumbf, dataSize: speech.length * 2 + 8 + jumbf.length }))), '… or wrongly counts the trailer in')
ok(same(readWav(wav({ samples: speech, trailer: jumbf, dataSize: 0xFFFFFFFF, riffChunkTrailer: false }))), 'a bare JUMBF box appended with no chunk header is dropped too')
ok(readWav(wav({ samples: speech })).rate === 24000, 'sample rate comes from the header')
ok(readWav(wav({ samples: speech, rate: 22050 })).rate === 22050, '… whatever it is')
const stereo = speech.flatMap(v => [v, v - 200])
ok(same(readWav(wav({ samples: stereo, channels: 2, trailer: jumbf })), speech.map(v => v - 100)), 'stereo is mixed down to mono')
ok(readWav(wav({ samples: speech, bits: 24 }))?.unsupported === true, 'a WAV that is not 16-bit is handed to the browser decoder instead')
{
  // the loudness of the last 150 ms, before and after: what the phone played vs what it plays now
  const raw = wav({ samples: speech.concat(new Array(2400).fill(0)), trailer: jumbf })
  const rms = a => Math.sqrt(a.reduce((t, v) => t + v * v, 0) / a.length)
  const asBefore = pcmToChannel(raw)
  const now = pcmToChannel(readWav(raw).pcm)
  ok(rms(asBefore.slice(-3600)) > 0.5 && rms(now.slice(-2400)) === 0, `tail RMS ${rms(asBefore.slice(-3600)).toFixed(2)} (whole file played as samples) → 0 (samples only)`)
}

/* slow speech: longer, same pitch */
ok(tempoFor(0.9) === 1 && tempoFor(1.2) === 1 && tempoFor(0.85) === 1, 'the default rate is not slowed')
ok(tempoFor(0.7) < 0.8 && tempoFor(0.7) > 0.7 && tempoFor(0.3) === 0.6, 'a slow rate maps to a tempo, floored at 0.6')
{
  const sr = 24000
  const f = 220
  const tone = Float32Array.from({ length: sr * 2 }, (_, i) => 0.5 * Math.sin(2 * Math.PI * f * i / sr))
  ok(stretch(tone, sr, 1) === tone, 'tempo 1 is a no-op')
  const slow = stretch(tone, sr, 0.75)
  ok(Math.abs(slow.length / tone.length - 1 / 0.75) < 0.03, `0.75 tempo → ${(slow.length / tone.length).toFixed(3)}× as long`)
  const mid = slow.slice(sr * 0.5, sr * 1.5)
  let zc = 0
  for (let i = 1; i < mid.length; i++) if ((mid[i - 1] < 0) !== (mid[i] < 0)) zc++
  ok(Math.abs(zc / 2 - f) <= 3, `pitch is kept: ${zc / 2} Hz for a ${f} Hz tone (playing slower would give ${f * 0.75})`)
  const rms = Math.sqrt(mid.reduce((t, v) => t + v * v, 0) / mid.length)
  ok(Math.abs(rms - 0.5 / Math.SQRT2) < 0.03, `level is kept: RMS ${rms.toFixed(3)}`)
  let step = 0
  for (let i = 1; i < mid.length; i++) step = Math.max(step, Math.abs(mid[i] - mid[i - 1]))
  const natural = 0.5 * 2 * Math.PI * f / sr
  ok(step < natural * 1.6, `no clicks at the joins: largest step ${step.toFixed(4)} vs ${natural.toFixed(4)} in the tone itself`)
  ok(slow.every(Number.isFinite) && slow.reduce((m, v) => Math.max(m, Math.abs(v)), 0) < 0.6, 'no overshoot')
  const quiet = stretch(new Float32Array(sr), sr, 0.7)
  ok(quiet.every(v => v === 0), 'silence stays silence')
  ok(stretch(new Float32Array(100), sr, 0.7).length === 100, 'a clip too short to stretch is left alone')
}

console.log(`audio-tts: ${n} checks passed`)
