/**
 * v6.2.0 audio-file speech: the parts that decide *whether* and *what* to play.
 * Audibility itself can only be checked on the phone.
 */
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { speechIsSilent } from '../src/lib/tts.js'
import {
  setHeadwords, headwordOf, wordUrl, pickTtsModel, pcmToChannel, ttsRequest, fadeEdges, readWav, stretch, tempoFor,
  setKeyProvider, speakAudio, prefetchAudio, cancelPrefetch, prefetchConfig,
  quotaDay, requestsToday, resetAllowance, retryAfterMs, unlockAudio, prefetchQueue,
  setRecorded, expectRecorded, hasRecorded, clipId, recordedUrl, pruneMadeClips, clearSpeechFiles, recVoice, VOICE_KEYS, loadRecorded
} from '../src/lib/audioTts.js'
import { sha1 } from '../src/lib/sha1.js'
import { createHash } from 'node:crypto'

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
ok(wordUrl('be').endsWith('audio/w2/be.m4a'), 'file path (v7.2: w2 — the words recorded again in the sentences\' voice)')

/* every headword has its file */
const dir = join(root, 'public/audio/w2')
ok(existsSync(dir), 'public/audio/w2 exists (tools/voice/README.md)')
ok(!existsSync(join(root, 'public/audio/words')), 'the old word files (the Mac\'s own voice) are gone')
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

/* v6.2.5 — clips are fetched before they are asked for */
{
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  // a stand-in for Gemini and the word files: what was asked, in what order, how many at once
  const asked = []
  const wordHits = []
  const fail429 = new Map()   // text → how many more times to refuse
  let live = 0
  let peak = 0
  const answer = Buffer.from(wav({ samples: speech, trailer: jumbf })).toString('base64')
  globalThis.fetch = async (url, init) => {
    url = String(url)
    if (url.includes('/audio/w2/')) { wordHits.push(url.split('/').pop()); return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(64) } }
    if (url.includes('?pageSize')) return { ok: true, status: 200, json: async () => ({ models: [{ name: 'models/gemini-3.8-flash-tts' }] }) }
    const body = JSON.parse(init.body)
    const text = body.contents[0].parts[0].text
    asked.push({ text, voice: body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName })
    live++; peak = Math.max(peak, live)
    await sleep(15)
    live--
    if (fail429.get(text) > 0) { fail429.set(text, fail429.get(text) - 1); return { ok: false, status: 429 } }
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: answer } }] } }] }) }
  }
  // just enough of an AudioContext for a clip to "play" for 5 ms
  class Ctx {
    state = 'running'; destination = {}; sampleRate = 48000
    resume () { return Promise.resolve() }
    createBuffer (ch, len, rate) { const d = new Float32Array(len); return { length: len, sampleRate: rate, duration: len / rate, getChannelData: () => d } }
    decodeAudioData (bytes, done) { done(this.createBuffer(1, 480, 48000)) }
    createBufferSource () { return { connect () {}, stop () {}, start () { setTimeout(() => this.onended?.(), 5) } } }
  }
  globalThis.window = { AudioContext: Ctx }
  setKeyProvider(() => 'test-key')
  // these checks are about order and sharing, not the day's allowance (tested below)
  Object.assign(prefetchConfig, { budget: 1e6, lazyBudget: 1e6, perMinute: 1e6 })
  resetAllowance()
  const count = t => asked.filter(a => a.text === t).length
  const settle = async (ms = 400) => { const end = Date.now() + ms; let n = -1; while (Date.now() < end) { await sleep(40); if (live === 0 && n === asked.length) return; n = asked.length } }

  // a known round, in order, never more than two at once
  const round = ['S one.', 'S two.', 'S three.', 'S four.', 'S five.']
  prefetchAudio(round, { urgent: true })
  await settle()
  ok(round.every(t => count(t) === 1), 'every line of a round is made once, ahead of time')
  ok(asked.map(a => a.text).join() === round.join(), `… in the order it will be played (${asked.map(a => a.text[2]).join('')})`)
  ok(peak === 2, `… two at a time, not all at once (peak ${peak})`)

  // the point: the tap has nothing left to wait for
  let before = asked.length
  ok(await speakAudio('S three.') === true && asked.length === before, 'playing a prefetched line asks Gemini for nothing')
  prefetchAudio(round, { urgent: true })
  await settle(120)
  ok(asked.length === before, 'asking again for what is already there costs nothing')

  // a tap while its clip is still being made waits for that one request
  prefetchAudio(['T while in flight.'], { urgent: true })
  ok(await speakAudio('T while in flight.') === true && count('T while in flight.') === 1, 'a tap during a prefetch shares its request')

  // a tap for something else never queues behind the prefetching
  before = asked.length
  prefetchAudio(['Q1.', 'Q2.', 'Q3.', 'Q4.', 'Q5.', 'Q6.'], { urgent: true })
  const tap = speakAudio('Tapped now.')
  await sleep(5)
  const at = asked.findIndex(a => a.text === 'Tapped now.') - before
  ok(at >= 0 && at <= 2, `a tapped line is asked for at once, not after the queue (position ${at} of 7)`)
  ok(await tap === true, '… and plays')
  await settle()

  // the voice is part of what is prefetched (Part 2's responses use the second voice)
  prefetchAudio([{ text: 'R response.', pitch: 1.12 }], { urgent: true })
  await settle(200)
  ok(asked.at(-1).text === 'R response.' && asked.at(-1).voice === 'Puck', 'a response line is prefetched in the response voice')
  before = asked.length
  await speakAudio('R response.', { pitch: 1.12 })
  ok(asked.length === before, '… so playing it needs no request')
  await speakAudio('R response.', { pitch: 1 })
  ok(asked.length === before + 1 && asked.at(-1).voice === 'Kore', 'the same words in the other voice are a different clip')

  // headwords are files, not Gemini
  before = asked.length
  prefetchAudio(['be', 'Have.'])
  await settle(120)
  ok(wordHits.join() === 'be.m4a,have.m4a' && asked.length === before, 'a headword is prefetched as its file, with no Gemini request')
  await speakAudio('be')
  ok(wordHits.filter(w => w === 'be.m4a').length === 1, '… and playing it does not fetch the file again')

  // on-screen buttons: newest screenful first, in order within it
  prefetchConfig.parallel = 1
  prefetchAudio(['N holds the runner.'], { urgent: true })
  prefetchAudio(['A1.', 'A2.'])
  await Promise.resolve()
  prefetchAudio(['B1.', 'B2.'])
  before = asked.length
  await settle()
  ok(asked.slice(before).map(a => a.text).join(' ') === 'B1. B2. A1. A2.', `what is on screen now goes before what scrolled past (${asked.slice(before).map(a => a.text).join(' ')})`)

  // leaving the screen forgets what has not been started
  prefetchAudio(['C1.', 'C2.', 'C3.'], { urgent: true })
  cancelPrefetch()
  await settle(200)
  ok(count('C1.') === 1 && count('C2.') === 0 && count('C3.') === 0, 'cancelling drops what has not started, and only that')
  prefetchConfig.parallel = 2

  // over the per-minute limit: back off, then finish the job — never a storm of retries
  prefetchConfig.backoffMs = 80
  fail429.set('F1.', 1)
  prefetchAudio(['F1.', 'F2.', 'F3.'], { urgent: true })
  await sleep(50)
  ok(count('F1.') === 1 && count('F3.') === 0, 'a 429 stops the prefetching instead of pushing on')
  await settle(600)
  ok(count('F1.') === 2 && count('F2.') === 1 && count('F3.') === 1, 'after the pause the refused line is asked for again and the rest follow')

  // … and a tap that hits the limit is retried rather than given up on
  prefetchConfig.retryMs = 20
  fail429.set('G tapped.', 1)
  ok(await speakAudio('G tapped.') === true && count('G tapped.') === 2, 'a tapped line refused once is asked for again and plays')
  fail429.set('H tapped.', 9)
  const gaveUp = await speakAudio('H tapped.').then(() => null, e => e.code)
  ok(gaveUp === 'quota' && count('H tapped.') === 3, 'three refusals and the caller is told (falls back to system speech)')

  // no key: nothing to prefetch with, and a tap says why
  await sleep(120)
  setKeyProvider(() => '')
  before = asked.length
  prefetchAudio(['K no key.'], { urgent: true })
  await settle(120)
  ok(asked.length === before, 'without a key nothing is requested')
  ok(await speakAudio('K no key.').then(() => null, e => e.code) === 'nokey', '… and a tap reports the missing key')
}

/* v7.0.1 — the key's allowance: 10 a minute and 100 a day per TTS model */
{
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  // Google's day turns at Pacific midnight: 16:00 in Taiwan
  ok(quotaDay(new Date('2026-12-04T07:59:00Z')) === '2026-12-03' && quotaDay(new Date('2026-12-04T08:00:00Z')) === '2026-12-04', 'the quota day turns at 16:00 Taiwan time (Pacific midnight)')

  // the key's five TTS models, best first
  const five = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts', 'gemini-3.1-flash-tts-preview', 'gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
  const order = []; let left = [...five]
  while (left.length) { const p = pickTtsModel(left); order.push(p); left = left.filter(x => x !== p) }
  ok(order.join() === 'gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts,gemini-2.5-pro-preview-tts', `models are tried newest first, lite after full, pro last (${order.join(' > ')})`)

  const asked = []            // { model, text }
  const refuse = new Map()    // model → body of its 429
  let models = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
  let lists = 0
  const answer = Buffer.from(wav({ samples: speech })).toString('base64')
  globalThis.fetch = async (url, init) => {
    url = String(url)
    if (url.includes('?pageSize')) { lists++; return { ok: true, status: 200, json: async () => ({ models: models.map(m => ({ name: `models/${m}` })) }) } }
    const model = decodeURIComponent(url.split('/models/')[1].split(':')[0])
    const text = JSON.parse(init.body).contents[0].parts[0].text
    asked.push({ model, text })
    await sleep(5)
    if (refuse.has(model)) { const body = refuse.get(model); return { ok: false, status: 429, text: async () => body } }
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: answer } }] } }] }) }
  }
  Object.assign(prefetchConfig, { budget: 70, lazyBudget: 30, perMinute: 1e6, windowMs: 60000, backoffMs: 80, retryMs: 20 })
  resetAllowance()
  setKeyProvider(() => 'test-key')   // the block above ends without one
  const PER_DAY = '{"error":{"code":429,"message":"Quota exceeded for metric: generativelanguage.googleapis.com/generate_requests_per_model_per_day, limit: 100","status":"RESOURCE_EXHAUSTED","details":[{"violations":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel"}]}]}}'
  const CAP = '{"error":{"code":429,"message":"Your project is temporarily rate-limited to prevent exceeding its monthly spending cap."}}'

  ok(await speakAudio('V one.') === true && asked.at(-1).model === 'gemini-3.8-flash-tts' && requestsToday() === 1, 'a sentence is made by the best model, and counted')
  // the best model has had its 100 today: the next one carries on, in the same tap
  refuse.set('gemini-3.8-flash-tts', PER_DAY)
  ok(await speakAudio('V two.') === true && asked.slice(-2).map(a => a.model).join() === 'gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts', 'a model out for the day hands over to the next, and the tap still plays')
  let before = asked.length
  await speakAudio('V three.')
  ok(asked.length === before + 1 && asked.at(-1).model === 'gemini-3.8-flash-lite-tts', '… and is not asked again today')
  ok(lists === 1, `the model list is asked for once (${lists})`)
  // every model out: the tap is told why, without a request
  refuse.set('gemini-3.8-flash-lite-tts', PER_DAY)
  ok(await speakAudio('V four.').then(() => null, e => e.code) === 'daily', 'with every model out for the day, a tap reports "daily"')
  before = asked.length
  ok(await speakAudio('V five.').then(() => null, e => e.code) === 'daily' && asked.length === before, '… and the next tap asks nothing at all')
  ok(await speakAudio('V one.') === true, 'what was made earlier still plays')

  // the monthly spending cap: no model helps, nothing is retried
  resetAllowance(); refuse.clear(); refuse.set('gemini-3.8-flash-tts', CAP)
  before = asked.length
  ok(await speakAudio('W cap.').then(() => null, e => e.code) === 'cap' && asked.length === before + 1, 'the spending cap is reported as such, after one request')
  ok(await speakAudio('W cap two.').then(() => null, e => e.code) === 'cap' && asked.length === before + 1, '… and for a while nothing more is asked (v7.1)')

  // the budget: buttons merely on screen stop first, the task's sentences later, a tap never
  resetAllowance(); refuse.clear()
  Object.assign(prefetchConfig, { budget: 3, lazyBudget: 1 })
  const count = t => asked.filter(a => a.text === t).length
  const settle = async () => { for (let k = 0; k < 20; k++) await sleep(15) }
  prefetchAudio(['L1.', 'L2.'], { lazy: true }); await settle()
  ok(count('L1.') === 1 && count('L2.') === 0, 'on-screen buttons are prefetched only within their smaller budget')
  prefetchAudio(['E1.', 'E2.', 'E3.'], { urgent: true }); await settle()
  ok(count('E1.') === 1 && count('E2.') === 1 && count('E3.') === 0 && requestsToday() === 3, "a task's sentences are prefetched within the day's budget")
  ok(await speakAudio('E3.') === true && count('E3.') === 1, '… and past it, a tap still asks')

  // pacing: no more than `perMinute` in any window
  resetAllowance()
  Object.assign(prefetchConfig, { budget: 1e6, lazyBudget: 1e6, perMinute: 2, windowMs: 160 })
  prefetchAudio(['P1.', 'P2.', 'P3.', 'P4.'], { urgent: true })
  await sleep(60)
  ok(['P1.', 'P2.', 'P3.', 'P4.'].map(count).join('') === '1100', `prefetching keeps under the per-minute limit (${['P1.', 'P2.', 'P3.', 'P4.'].map(count).join('')})`)
  await sleep(500)
  ok(['P1.', 'P2.', 'P3.', 'P4.'].map(count).join('') === '1111', '… and the rest follow when the window has passed')
}

/* v7.0.5 — the day plan; sooner lanes first; a model resting for the minute is passed over; iOS's interrupted audio */
{
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  // a Cache Storage that keeps what is put in it (the plan's clips live there, not in memory)
  const store = new Map()
  globalThis.caches = {
    open: async () => ({
      match: async k => (store.has(k) ? { arrayBuffer: async () => store.get(k).buf.slice(0), headers: { get: h => (h === 'x-rate' ? store.get(k).rate : null) } } : undefined),
      put: async (k, r) => { store.set(k, { buf: await r.arrayBuffer(), rate: r.headers.get('x-rate') }) }
    }),
    delete: async () => true
  }
  const asked = []
  const refuse = new Map()
  const models = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-2.5-pro-preview-tts']
  const answer = Buffer.from(wav({ samples: speech })).toString('base64')
  globalThis.fetch = async (url, init) => {
    url = String(url)
    if (url.includes('?pageSize')) return { ok: true, status: 200, json: async () => ({ models: models.map(m => ({ name: `models/${m}` })) }) }
    const model = decodeURIComponent(url.split('/models/')[1].split(':')[0])
    const text = JSON.parse(init.body).contents[0].parts[0].text
    asked.push({ model, text })
    await sleep(10)
    if (refuse.has(model)) { const body = refuse.get(model); return { ok: false, status: 429, text: async () => body } }
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: answer } }] } }] }) }
  }
  setKeyProvider(() => 'test-key')
  resetAllowance()
  Object.assign(prefetchConfig, { budget: 1e6, lazyBudget: 1e6, planBudget: 1e6, perMinute: 1e6, parallel: 1, backoffMs: 80, retryMs: 20 })
  const count = t => asked.filter(a => a.text === t).length
  const order = list => list.map(t => asked.findIndex(a => a.text === t))
  const idle = async () => { for (let k = 0; k < 200; k++) { await sleep(10); const q = prefetchQueue(); if (!q.urgent && !q.normal && !q.plan && !q.running) return } }

  // the plan waits behind what a screen asks for
  prefetchAudio(["Day Q1.", "Day Q2.", "Day Q3.", "Day Q4."], { plan: true })
  prefetchAudio(['Day U1.'], { urgent: true })
  await idle()
  const [q1, q2, , , u1] = order(['Day Q1.', 'Day Q2.', 'Day Q3.', 'Day Q4.', 'Day U1.'])
  ok(u1 < q2 && q1 < q2, `the day plan goes behind a screen's urgent clips (Q1 ${q1}, U1 ${u1}, Q2 ${q2})`)

  // a planned clip needed sooner moves up
  prefetchAudio(['Day R1.', 'Day R2.', 'Day R3.', 'Day R4.', 'Day R5.', 'Day R6.'], { plan: true })
  prefetchAudio(['Day R5.'])
  await idle()
  const [r2, r5] = order(['Day R2.', 'Day R5.'])
  ok(r5 < r2, `a planned clip the screen now shows is made next (R5 ${r5} before R2 ${r2})`)
  ok(['Day R1.', 'Day R2.', 'Day R3.', 'Day R4.', 'Day R5.', 'Day R6.'].every(t => count(t) === 1), '… and every clip is made once')

  // made by the plan: kept on the device, played from there, never asked again
  prefetchAudio(['Day M1.'], { plan: true }); await idle()
  let before = asked.length
  ok(await speakAudio('Day M1.') === true && asked.length === before, 'a sentence the plan made plays from the device, without a request')
  prefetchAudio(['Day M1.', 'Day Q1.'], { plan: true }); await idle()
  ok(asked.length === before, 'planning it again asks for nothing')

  // the plan's own budget
  resetAllowance()
  Object.assign(prefetchConfig, { planBudget: 2 })
  prefetchAudio(['Day B1.', 'Day B2.', 'Day B3.'], { plan: true }); await idle()
  ok(count('Day B1.') === 1 && count('Day B2.') === 1 && count('Day B3.') === 0, 'the day plan stops at its daily budget')
  ok(await speakAudio('Day B3.') === true && count('Day B3.') === 1, '… and a tap still asks')
  Object.assign(prefetchConfig, { planBudget: 1e6 })

  // a model at its per-minute limit: the next model answers, in the same tap
  resetAllowance()
  const MINUTE = '{"error":{"code":429,"message":"Quota exceeded for metric: generativelanguage.googleapis.com/generate_requests_per_model, limit: 10 (GenerateRequestsPerMinutePerProjectPerModel)","status":"RESOURCE_EXHAUSTED","details":[{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay":"20s"}]}}'
  refuse.set('gemini-3.8-flash-tts', MINUTE)
  before = asked.length
  const t0 = Date.now()
  ok(await speakAudio('Day Z1.') === true && asked.slice(before).map(a => a.model).join() === 'gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts', 'over one model\'s minute, the next model makes it in the same tap')
  ok(Date.now() - t0 < 500, `… without waiting the minute out (${Date.now() - t0} ms)`)
  refuse.clear()
  before = asked.length
  await speakAudio('Day Z2.')
  ok(asked.slice(before).map(a => a.model).join() === 'gemini-3.8-flash-lite-tts', 'the resting model is passed over until its minute is up')
  // every non-spent model resting: one request, then the caller's own pause (no storm)
  resetAllowance()
  const SOON = MINUTE.replace('"20s"', '"5s"')
  refuse.set('gemini-3.8-flash-tts', SOON); refuse.set('gemini-3.8-flash-lite-tts', SOON); refuse.set('gemini-2.5-pro-preview-tts', SOON)
  before = asked.length
  const w0 = Date.now()
  const code = await speakAudio('Day Z3.').then(() => null, e => e.code)
  ok(code === 'quota' && asked.length - before <= 6, `every model at its minute: the tap waits once for the first free one, then is told (${asked.length - before} requests)`)
  ok(Date.now() - w0 >= 4900 && Date.now() - w0 < 9000, `… having waited for the time Google gave (${Date.now() - w0} ms)`)
  // and when that time comes, the sentence is made
  resetAllowance()
  refuse.set('gemini-3.8-flash-tts', SOON); refuse.set('gemini-3.8-flash-lite-tts', SOON); refuse.set('gemini-2.5-pro-preview-tts', SOON)
  setTimeout(() => refuse.clear(), 3000)
  ok(await speakAudio('Day Z4.') === true, 'a tap over every model\'s minute plays once a model is free again (not the silent system voice)')
  refuse.clear()

  // the plan keeps under its own pace; what a screen asks for may use the rest of the minute
  resetAllowance(); refuse.clear()
  Object.assign(prefetchConfig, { perMinute: 4, planPerMinute: 2, windowMs: 300, parallel: 2 })
  prefetchAudio(['Day P1.', 'Day P2.', 'Day P3.', 'Day P4.'], { plan: true })
  await sleep(120)
  ok(['Day P1.', 'Day P2.', 'Day P3.', 'Day P4.'].map(count).join('') === '1100', `the day plan starts no more than its own per-minute share (${['Day P1.', 'Day P2.', 'Day P3.', 'Day P4.'].map(count).join('')})`)
  prefetchAudio(['Day S1.', 'Day S2.'])
  await sleep(120)
  ok(count('Day S1.') === 1 && count('Day S2.') === 1, '… while the screen\'s own clips still go out within the full minute')
  await sleep(700)
  ok(['Day P3.', 'Day P4.'].every(t => count(t) === 1), '… and the plan carries on when the window has passed')
  Object.assign(prefetchConfig, { perMinute: 1e6, planPerMinute: 1e6, windowMs: 60000, parallel: 1 })

  ok(retryAfterMs('"retryDelay": "31s"') === 31000 && retryAfterMs('{"retryDelay":"7.5s"}') === 7500, "Google's retry delay is read")
  ok(retryAfterMs('') === null && retryAfterMs('"retryDelay":"0.2s"') === 5000 && retryAfterMs('"retryDelay":"600s"') === 60000, '… within sensible bounds, and nothing when it is not said')

  // iOS: a context left 'interrupted' (a call, Siri) is resumed by the next tap
  const c = unlockAudio()
  let resumed = 0
  c.state = 'interrupted'
  c.resume = () => { resumed++; c.state = 'running'; return Promise.resolve() }
  unlockAudio()
  ok(resumed === 1 && c.state === 'running', 'an interrupted audio context is resumed, not only a suspended one')
  // a clip whose end never comes (interrupted mid-play) does not hold the button forever
  const realSource = c.createBufferSource
  c.createBufferSource = () => ({ connect () {}, stop () {}, start () { /* never ends */ } })
  const s0 = Date.now()
  ok(await speakAudio('Day M1.') === true && Date.now() - s0 < 4000, `a clip that never reports its end is over after its length and a margin (${Date.now() - s0} ms)`)
  c.createBufferSource = realSource
}

/* v7.2.0 — recorded sentences: a text the app holds is a static file, and Gemini is not asked */
{
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  for (const t of ['', 'abc', 'normal\nAt ten o’clock.', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'é“quoted”一二三'.repeat(9)]) {
    ok(sha1(t) === createHash('sha1').update(t, 'utf8').digest('hex'), `sha1 agrees with node:crypto (${t.length} chars)`)
  }
  ok(clipId('normal', 'A b.') !== clipId('second', 'A b.') && /^[0-9a-f]{12}$/.test(clipId('normal', 'A b.')), 'a clip is named after its voice and its text')
  ok(/audio\/s\/[0-9a-f]{2}\/[0-9a-f]{12}\.m4a$/.test(recordedUrl(clipId('normal', 'A b.'))) && recordedUrl('abcdef012345').includes('/ab/abcdef012345'), 'and filed under its first two characters')

  const REC = 'The passport is in my black bag.'
  const REC2 = 'At ten o’clock.'           // recorded in the second voice only
  const GONE = 'This clip is listed but its file is missing.'
  const LIVE = 'Something the talk partner just said.'
  const index = list => Buffer.from(list.map(([v, t]) => clipId(v, t)).sort().join(''), 'hex').toString('base64')
  const files = []      // static files fetched
  const asked = []      // sentences Gemini was asked for
  globalThis.fetch = async (url, init) => {
    url = String(url)
    if (/\/audio\/(s|w2)\//.test(url)) {
      files.push(url)
      await sleep(5)
      if (url === recordedUrl(clipId('normal', GONE))) return { ok: false, status: 404 }
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(64) }
    }
    if (url.includes('?pageSize')) return { ok: true, status: 200, json: async () => ({ models: [{ name: 'models/gemini-3.8-flash-tts' }] }) }
    asked.push(JSON.parse(init.body).contents[0].parts[0].text)
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: Buffer.from(wav({ samples: speech })).toString('base64') } }] } }] }) }
  }
  resetAllowance()
  cancelPrefetch()
  Object.assign(prefetchConfig, { budget: 1e6, lazyBudget: 1e6, planBudget: 1e6, perMinute: 1e6, planPerMinute: 1e6, parallel: 2 })
  const fileOf = (v, t) => files.filter(u => u === recordedUrl(clipId(v, t))).length

  // without an index nothing changes (every check above ran that way)
  ok(!hasRecorded(REC) && hasRecorded('be'), 'no index: only headwords have files')
  setRecorded(index([['normal', REC], ['second', REC2], ['normal', GONE]]))
  ok(hasRecorded(REC) && hasRecorded(`  ${REC} `) && !hasRecorded(LIVE), 'with the index, a recorded sentence is known — and one that is not')
  ok(!hasRecorded(REC2) && hasRecorded(REC2, 1.12) && !hasRecorded(REC, 1.12), 'the second speaker has recordings of its own')

  // no key at all: a recorded sentence still plays, and nothing is asked of Gemini
  setKeyProvider(() => '')
  ok(await speakAudio(REC) === true && fileOf('normal', REC) === 1 && asked.length === 0 && requestsToday() === 0, 'a recorded sentence plays from its file: no key, no request, nothing counted')
  ok(await speakAudio(REC) === true && fileOf('normal', REC) === 1, '… and is fetched once')
  ok(await speakAudio(REC2, { pitch: 1.12 }) === true && fileOf('second', REC2) === 1 && asked.length === 0, 'the second voice plays its own file')
  ok(await speakAudio(LIVE).then(() => 'played', e => e.code) === 'nokey', 'what is not recorded still needs the key (and says so)')
  ok(await speakAudio(LIVE, { recordedOnly: true }).then(() => 'played', e => e.code) === 'nofile' && asked.length === 0, 'a caller that only wants recordings is told there is none, without a request')

  setKeyProvider(() => 'test-key')
  ok(await speakAudio(LIVE) === true && asked.join() === LIVE, '… and with the key Gemini makes it, as before')
  // v7.3: a listed clip whose file will not load is tried once more and then reported — Gemini is not asked
  // (through 7.2 it was: a tap is outside every budget, so a bad connection meant a paid request per sentence)
  let tries = files.length
  ok(await speakAudio(GONE, { recordedOnly: true }).then(() => 'played', e => e.code) === 'nofile' && asked.length === 1, 'a recording that will not load is reported')
  ok(files.length - tries === 2, `… after one more try (${files.length - tries} fetches)`)
  ok(await speakAudio(GONE).then(() => 'played', e => e.code) === 'nofile' && asked.length === 1, '… to every caller, with the key present too: nothing is asked of Gemini for a text that has a recording')

  // prefetching: recorded clips are fetched at once and never enter the paced lanes
  const A = 'Recorded A.'; const B = 'Recorded B.'; const C = 'Recorded C.'; const D = 'Not recorded D.'
  setRecorded(index([['normal', A], ['normal', B], ['normal', C]]))
  let before = asked.length
  Object.assign(prefetchConfig, { perMinute: 0 })   // nothing may be asked of Gemini this minute
  prefetchAudio([A, D, { text: B }], { urgent: true })
  ok(prefetchQueue().urgent === 1, 'only the sentence without a recording is queued for Gemini')
  await sleep(60)
  ok(fileOf('normal', A) === 1 && fileOf('normal', B) === 1 && asked.length === before, 'recorded clips are fetched whatever the pace allows')
  before = files.length
  ok(await speakAudio(A) === true && files.length === before, 'a prefetched recording plays without another fetch')
  cancelPrefetch()
  // the day plan: fetched onto the device (the worker keeps it), not held; a recordings-only device skips the rest
  prefetchAudio([C, D], { plan: true, recordedOnly: true })
  await sleep(60)
  ok(fileOf('normal', C) === 1 && prefetchQueue().plan === 0, 'the day plan warms recorded clips; a recordings-only device queues nothing else')
  // v7.3: the day plan fetches headword files too (they were fetched only when first played)
  const wordsBefore = files.filter(u => u.includes('/audio/w2/')).length
  prefetchAudio(base.slice(-2).map(w => w.h), { plan: true })   // two words no check above has touched
  await sleep(40)
  ok(files.filter(u => u.includes('/audio/w2/')).length === wordsBefore + 2, 'the day plan fetches the day\'s word files onto the device')
  prefetchAudio([C], { plan: true })
  await sleep(30)
  ok(fileOf('normal', C) === 1, '… once')
  Object.assign(prefetchConfig, { perMinute: 1e6 })

  // the index arrives after the first screen asked: decisions wait for it instead of going to Gemini
  const E = 'Recorded E, asked before the index came.'
  setRecorded(null)
  expectRecorded()
  before = asked.length
  prefetchAudio([E], { urgent: true })
  const playing = speakAudio(E)
  await sleep(40)
  ok(asked.length === before && prefetchQueue().urgent === 0, 'while the index is on its way nothing is asked of Gemini')
  setRecorded(index([['normal', E]]))
  ok(await playing === true && asked.length === before && fileOf('normal', E) === 1, '… and when it is in, the recording plays')

  // what Gemini made on this device before 7.2: clips of sentences that are recorded now are dropped, the rest kept
  const kept = new Map()
  const key = (voice, text) => `https://tts.invalid/${voice}/${encodeURIComponent(text)}`
  for (const k of [key('Kore', A), key('Puck', REC2), key('Kore', LIVE), key('Kore', REC2), 'https://tts.invalid/Kore/%E0%A4%A']) kept.set(k, 1)
  const deleted = []
  globalThis.caches = {
    open: async () => ({ keys: async () => [...kept.keys()].map(url => ({ url })), delete: async r => kept.delete(r.url), match: async () => undefined, put: async () => {} }),
    delete: async name => { deleted.push(name); return true }
  }
  setRecorded(index([['normal', A], ['second', REC2]]))
  ok(await pruneMadeClips() === 2 && !kept.has(key('Kore', A)) && !kept.has(key('Puck', REC2)), 'clips Gemini once made of sentences that are recorded now are removed from the device')
  ok(kept.has(key('Kore', LIVE)) && kept.has(key('Kore', REC2)) && kept.size === 3, '… a clip of a text that is not recorded (or not in that voice) stays, and a broken key is left alone')
  ok(await clearSpeechFiles() === true && deleted.join() === 'speech-audio,ngsl-tts-v2', 'the settings page can clear both kinds of speech file')

  // v7.4 — four voices: a caller names the voice; without a name the pitch decides, as before
  ok(VOICE_KEYS.join() === 'normal,second,third,fourth', 'four voices')
  ok(recVoice(1) === 'normal' && recVoice(1.12) === 'second' && recVoice(1, 'third') === 'third' && recVoice(1.12, 'fourth') === 'fourth' && recVoice(1.12, 'bogus') === 'second', 'a named voice wins over the pitch; no (or an unknown) name: the pitch rule')
  ok(new Set(VOICE_KEYS.map(v => clipId(v, 'Same words.'))).size === 4, 'the same words in four voices are four clips')
  const RAY = 'Ray says this line.'; const LIN = 'Lin says this line.'; const KAI = 'Kai says this line.'
  setRecorded(index([['third', RAY], ['fourth', LIN], ['second', KAI], ['second', 'Be.']]))
  ok(hasRecorded(RAY, 1, 'third') && !hasRecorded(RAY) && !hasRecorded(RAY, 1, 'fourth') && hasRecorded(LIN, 1, 'fourth') && hasRecorded(KAI, 1, 'second') && hasRecorded(KAI, 1.12), 'each voice has recordings of its own')
  ok(hasRecorded('be') && hasRecorded('Be.', 1, 'second') && !hasRecorded('be', 1, 'third'), 'a headword\'s file stands in only for the first voice; another voice has its own clip or none')
  let asked0 = asked.length
  ok(await speakAudio(RAY, { voice: 'third' }) === true && fileOf('third', RAY) === 1 && asked.length === asked0, 'the third voice plays its own file')
  ok(await speakAudio('Be.', { voice: 'second' }) === true && fileOf('second', 'Be.') === 1, '… and a headword said in the second voice plays that voice\'s clip, not the word file')
  prefetchAudio([{ text: LIN, voice: 'fourth' }, { text: KAI, voice: 'second' }], { urgent: true })
  await sleep(40)
  ok(fileOf('fourth', LIN) === 1 && fileOf('second', KAI) === 1 && asked.length === asked0 && prefetchQueue().urgent === 0, 'prefetch items carry their voice')
  // not recorded (yet): Gemini makes it in a voice of its own for that speaker, and only then
  const bodies = []
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => { if (init?.body) bodies.push(JSON.parse(init.body)); return realFetch(url, init) }
  ok(await speakAudio('Ray has no clip yet.', { voice: 'third' }) === true && bodies.at(-1)?.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName === 'Charon', 'a line without a recording is made in its speaker\'s Gemini voice')
  ok(await speakAudio('Lin has no clip yet.', { voice: 'fourth' }) === true && bodies.at(-1)?.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName === 'Aoede' && new Set(bodies.map(b => b.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName)).size === 2, '… each speaker in another one')
  globalThis.fetch = realFetch

  // v9 — a clip of the listening ladder: all of its lines are here and decoded before the first is played
  const R2 = 'Ray begins the clip.'; const K2 = 'Kai answers him.'
  setRecorded(index([['third', R2], ['second', K2], ['normal', GONE]]))
  asked0 = asked.length
  const secs = await loadRecorded([{ text: R2, voice: 'third' }, { text: K2, voice: 'second' }, { text: 'Not recorded at all.', voice: 'third' }, { text: 'be' }])
  ok(secs.map(x => (x === null ? '-' : x.toFixed(2))).join() === '0.01,0.01,-,0.01' && asked.length === asked0, `their lengths; a text without a recording is said to have none, and is not asked of Gemini (${secs})`)
  before = files.length
  window.__ttsTrace = []
  ok(await speakAudio(R2, { voice: 'third' }) === true && await speakAudio(K2, { voice: 'second' }) === true && files.length === before, '… and then they play without another fetch')
  ok(await loadRecorded([{ text: R2, voice: 'third' }, { text: GONE }]).then(() => 'loaded', e => e.code) === 'nofile', 'one that will not load is reported for all of them')
  // the robot reads which sounds came to their end
  const cut = speakAudio(R2, { voice: 'third' }); await sleep(0); const last = speakAudio(K2, { voice: 'second' })
  ok(await cut === false && await last === true && window.__ttsTrace.map(l => `${l.voice} ${l.ended}`).join() === 'third true,second true,third false,second true', `every sound leaves a line, with a mark when it is over (${window.__ttsTrace.map(l => l.ended)})`)
  setRecorded(null)
}

console.log(`audio-tts: ${n} checks passed`)
