/**
 * Speech as audio files, played through Web Audio (v6.2.0).
 *
 * ── Why ────────────────────────────────────────────────────────────────────
 * On iOS 27 Safari, Web Speech synthesis is silent: `speak()` fires start and
 * end on time and nothing comes out of the speaker. Reproduced on a bare page
 * that loaded none of this app, with the system's own Spoken Content working
 * and a Web Audio beep audible on the same phone. So on those devices nothing
 * the app does to the utterance can help; the audio has to be produced
 * elsewhere and played through Web Audio, which works.
 *
 *  - Headwords (all 2801): pre-recorded files, public/audio/words/<w>.m4a,
 *    built with scripts/build-word-audio.mjs. Instant, offline once cached.
 *  - Anything else (examples, stories, articles, dialogues): Gemini TTS with
 *    the learner's own key, cached per device in Cache Storage so a sentence
 *    costs one request ever. Without a key, or out of quota, the caller falls
 *    back to system speech.
 *
 * ── Two things Gemini 3.8 TTS does that v6.2.0–6.2.3 got wrong ─────────────
 *
 *  1. It speaks the request text verbatim. The request used to open with
 *     "Read the following English aloud …", and that line was read out before
 *     every sentence. The request is now the sentence and nothing else.
 *
 *  2. It answers with a WAV *file*, not bare samples (3.1 and earlier sent
 *     headerless PCM): a RIFF header, the samples, then a few KB of C2PA
 *     content credentials. Played as samples, that trailer is a loud burst of
 *     static at the end of every sentence — the "pop", then "hiss", reported
 *     three times. `readWav()` takes the samples and only the samples.
 *
 * Since no instruction can be sent, a slow rate is no longer asked of the
 * model: `stretch()` slows the audio here without lowering its pitch. A
 * raised pitch — Part 2's "second speaker" — still picks a different voice.
 */
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
/** v2: v1 entries have the spoken instruction and the static baked in. */
const CACHE = 'ngsl-tts-v2'
const MODEL_KEY = 'ngsl.ttsModel'
const VOICES = { normal: 'Kore', second: 'Puck' }

if (typeof caches !== 'undefined') caches.delete('ngsl-tts-v1').catch(() => {})

let headwords = new Set()
/** Called once from main.js; kept out of imports so Node tests can load this file. */
export function setHeadwords (list) { headwords = new Set(list) }

let ctx = null
let current = null      // { src, done }
let keyProvider = () => ''

export function setKeyProvider (fn) { keyProvider = fn }

export class AudioTtsError extends Error {
  constructor (code, message) { super(message || code); this.code = code }
}

/** Create or resume the context. Must be called inside the tap. */
export function unlockAudio () {
  if (!ctx) {
    const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!C) return null
    try { ctx = new C() } catch { return null }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

/** The headword a text is, if it is exactly one (case and end punctuation aside). */
export function headwordOf (text) {
  const w = String(text || '').trim().toLowerCase().replace(/[.!?,;:]+$/, '')
  return headwords.has(w) ? w : null
}

export function wordUrl (w) { return `${BASE}audio/words/${w}.m4a` }

const decoded = new Map()   // url/key → AudioBuffer, small LRU
function remember (k, buf) {
  decoded.set(k, buf)
  if (decoded.size > 60) decoded.delete(decoded.keys().next().value)
  return buf
}

async function decode (bytes) {
  const c = unlockAudio()
  if (!c) throw new AudioTtsError('noaudio')
  return await new Promise((resolve, reject) => {
    // callback form: older WebKit has no promise-returning decodeAudioData
    const p = c.decodeAudioData(bytes, resolve, reject)
    if (p && p.then) p.then(resolve, reject)
  })
}

async function wordBuffer (w) {
  const url = wordUrl(w)
  if (decoded.has(url)) return decoded.get(url)
  const res = await fetch(url)
  if (!res.ok) throw new AudioTtsError('nofile', `${res.status}`)
  return remember(url, await decode(await res.arrayBuffer()))
}

/* ---------- what Gemini sends back ---------- */

/** 16-bit little-endian mono PCM → samples. Exported for tests (pure). */
export function pcmToChannel (bytes) {
  const n = Math.floor(bytes.byteLength / 2)
  const view = new DataView(bytes)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = view.getInt16(i * 2, true) / 32768
  return out
}

/**
 * Where trailing non-audio starts inside [from, end of file), or -1.
 *
 * A RIFF chunk (or a short run of them) whose sizes land exactly on the end
 * of the file is a trailer, wherever the `data` size field claims the audio
 * ends. Failing that, a bare JUMBF box — the container C2PA uses — is
 * recognised by its `jumb` type, four bytes into the box.
 */
function findTrailer (u8, dv, from, align) {
  const n = u8.length
  const idOk = o => {
    for (let i = 0; i < 4; i++) {
      const c = u8[o + i]
      if (!(c === 32 || (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122))) return false
    }
    return true
  }
  const reachesEnd = o => {
    for (let hops = 0; hops < 8 && o + 8 <= n; hops++) {
      if (!idOk(o)) return false
      const size = dv.getUint32(o + 4, true)
      const next = o + 8 + size
      if (next === n || next + (size & 1) === n) return true
      o = next + (size & 1)
    }
    return false
  }
  for (let o = from; o + 8 <= n; o += align) if (reachesEnd(o)) return o
  for (let o = from + 4; o + 4 <= n; o++) {
    if (u8[o] === 0x6a && u8[o + 1] === 0x75 && u8[o + 2] === 0x6d && u8[o + 3] === 0x62) return o - 4
  }
  return -1
}

/**
 * The samples of a WAV file as mono 16-bit PCM, and nothing else.
 *
 * Returns null when the bytes are not a RIFF/WAVE file (older models send
 * bare PCM) and `{ unsupported: true }` for a WAV that is not 16-bit PCM.
 * The `data` size is not trusted on its own: writers that stream leave a
 * placeholder there (0 or 0xFFFFFFFF), and one that counted the trailer in
 * would put the static straight back. Exported for tests (pure).
 */
export function readWav (buf) {
  const u8 = new Uint8Array(buf)
  const dv = new DataView(buf)
  const tag = o => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3])
  if (u8.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null

  let fmt = null
  let dataAt = -1
  let dataLen = 0
  for (let o = 12; o + 8 <= u8.length;) {
    const id = tag(o)
    const size = dv.getUint32(o + 4, true)
    if (id === 'fmt ' && o + 24 <= u8.length) {
      fmt = {
        format: dv.getUint16(o + 8, true),
        channels: dv.getUint16(o + 10, true),
        rate: dv.getUint32(o + 12, true),
        bits: dv.getUint16(o + 22, true)
      }
    }
    if (id === 'data') { dataAt = o + 8; dataLen = size; break }
    o += 8 + size + (size & 1)
  }
  if (!fmt || dataAt < 0) return null
  const pcm16 = (fmt.format === 1 || fmt.format === 0xFFFE) && fmt.bits === 16 && fmt.channels >= 1 && fmt.rate > 0
  if (!pcm16) return { unsupported: true }

  const align = fmt.channels * 2
  let end = u8.length
  if (dataLen > 0 && dataAt + dataLen <= u8.length) end = dataAt + dataLen
  const trailer = findTrailer(u8, dv, dataAt, align)
  if (trailer >= 0 && trailer < end) end = trailer
  const frames = Math.max(0, Math.floor((end - dataAt) / align))

  const out = new ArrayBuffer(frames * 2)
  const ov = new DataView(out)
  for (let i = 0; i < frames; i++) {
    let sum = 0
    for (let c = 0; c < fmt.channels; c++) sum += dv.getInt16(dataAt + i * align + c * 2, true)
    ov.setInt16(i * 2, Math.round(sum / fmt.channels), true)
  }
  return { rate: fmt.rate, pcm: out }
}

/**
 * Ramp the first 10 ms in and the last 30 ms out, in place. Cheap insurance
 * against a step at either edge (a trailer cut a few bytes late, speech that
 * stops mid-waveform). Exported for tests (pure).
 */
export function fadeEdges (data, rate, inMs = 10, outMs = 30) {
  const fi = Math.min(data.length, Math.round(rate * inMs / 1000))
  const fo = Math.min(data.length, Math.round(rate * outMs / 1000))
  for (let i = 0; i < fi; i++) data[i] *= i / fi
  for (let i = 0; i < fo; i++) data[data.length - 1 - i] *= i / fo
  return data
}

function pcmBuffer (bytes, rate) {
  const c = unlockAudio()
  const data = fadeEdges(pcmToChannel(bytes), rate)
  const buf = c.createBuffer(1, data.length || 1, rate)
  buf.getChannelData(0).set(data)
  return buf
}

/* ---------- slow speech ---------- */

/** Playback tempo for a requested rate: only a clearly slow rate is slowed. */
export function tempoFor (rate = 1) {
  return rate < 0.85 ? Math.max(0.6, rate / 0.9) : 1
}

/**
 * Slow speech down without lowering its pitch (WSOLA). tempo < 1 → longer.
 *
 * Playing a buffer slower drops the voice by the same ratio; this instead
 * re-lays 30 ms frames at a wider spacing, each taken from where it lines up
 * best with the one before it (searched ±10 ms), so periods are repeated
 * rather than stretched. Exported for tests (pure).
 */
export function stretch (input, rate, tempo) {
  if (!(tempo > 0) || Math.abs(tempo - 1) < 0.01 || input.length < rate * 0.1) return input
  const N = Math.round(rate * 0.030) & ~1     // frame
  const Hs = N >> 1                           // spacing in the output
  const Ha = Hs * tempo                       // spacing in the input
  const D = Math.round(rate * 0.010) & ~1     // search range
  const win = new Float32Array(N)             // periodic Hann: halves sum to 1
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)

  const frames = Math.max(1, Math.ceil((input.length - N) / Ha) + 1)
  const out = new Float32Array((frames - 1) * Hs + N)
  const x = new Float32Array(input.length + N + D + Hs)   // zero-padded
  x.set(input)

  for (let i = 0; i < N; i++) out[i] = x[i] * win[i]
  let prev = 0
  for (let k = 1; k < frames; k++) {
    const target = Math.round(k * Ha)
    const nat = prev + Hs   // where the previous frame carries on by itself
    let best = 0
    let bestScore = -Infinity
    for (let d = Math.max(-D, -target); d <= D; d += 2) {
      const s = target + d
      let dot = 0
      let en = 1e-9
      for (let i = 0; i < Hs; i += 2) { const a = x[s + i]; dot += a * x[nat + i]; en += a * a }
      // ties (silence) go to the nominal position
      const score = dot / Math.sqrt(en) - 1e-6 * Math.abs(d)
      if (score > bestScore) { bestScore = score; best = d }
    }
    const s = target + best
    const at = k * Hs
    for (let i = 0; i < N; i++) out[at + i] += x[s + i] * win[i]
    prev = s
  }
  return out
}

const slowCache = new WeakMap()   // AudioBuffer → Map(tempo → AudioBuffer)
function slowed (buf, tempo) {
  const key = tempo.toFixed(2)
  let m = slowCache.get(buf)
  if (!m) slowCache.set(buf, m = new Map())
  if (m.has(key)) return m.get(key)
  const c = unlockAudio()
  const data = stretch(buf.getChannelData(0), buf.sampleRate, tempo)
  const out = c.createBuffer(1, data.length || 1, buf.sampleRate)
  out.getChannelData(0).set(data)
  m.set(key, out)
  return out
}

/* ---------- Gemini TTS ---------- */

/** Pick a TTS model this key can call; remembered per device. */
async function ttsModel (key) {
  try { const m = localStorage.getItem(MODEL_KEY); if (m) return m } catch { /* ignore */ }
  const res = await fetch(`${ENDPOINT}?pageSize=200`, { headers: { 'x-goog-api-key': key } })
  if (!res.ok) throw new AudioTtsError(res.status === 429 ? 'quota' : 'api', `${res.status}`)
  const names = ((await res.json()).models || []).map(m => m.name.replace(/^models\//, ''))
  const tts = names.filter(n => /tts/i.test(n))
  const pick = pickTtsModel(tts)
  if (!pick) throw new AudioTtsError('nomodel')
  try { localStorage.setItem(MODEL_KEY, pick) } catch { /* ignore */ }
  return pick
}

/** Flash over pro (cheaper, faster), newest version first. Exported for tests. */
export function pickTtsModel (names) {
  const ver = n => parseFloat((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1])
  return [...names].sort((a, b) =>
    (/pro/i.test(a) - /pro/i.test(b)) || (ver(b) - ver(a))
  )[0] || null
}

/**
 * The request body. The text is the sentence and only the sentence: the
 * model reads every word it is given. Exported for tests.
 */
export function ttsRequest (text, voice) {
  return {
    contents: [{ role: 'user', parts: [{ text }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }
    }
  }
}

function cacheKey (voice, text) {
  return `https://tts.invalid/${voice}/${encodeURIComponent(text)}`
}

async function geminiBuffer (text, { pitch = 1 } = {}) {
  const key = (keyProvider() || '').trim()
  if (!key) throw new AudioTtsError('nokey')
  const voice = pitch > 1.05 ? VOICES.second : VOICES.normal
  const k = cacheKey(voice, text)
  if (decoded.has(k)) return decoded.get(k)

  let cache = null
  try { cache = await caches.open(CACHE) } catch { /* private mode */ }
  const hit = cache && await cache.match(k).catch(() => null)
  if (hit) {
    const sr = Number(hit.headers.get('x-rate')) || 24000
    return remember(k, pcmBuffer(await hit.arrayBuffer(), sr))
  }

  const model = await ttsModel(key)
  const res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(ttsRequest(text, voice))
  }).catch(() => { throw new AudioTtsError('network') })

  if (!res.ok) {
    if (res.status === 404) { try { localStorage.removeItem(MODEL_KEY) } catch { /* ignore */ } }
    throw new AudioTtsError(res.status === 429 ? 'quota' : 'api', `${res.status}`)
  }
  const json = await res.json()
  const part = json?.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data)
  if (!part) throw new AudioTtsError('empty')
  const bin = atob(part.inlineData.data)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)

  let pcm = bytes.buffer
  let sr = Number(((part.inlineData.mimeType || '').match(/rate=(\d+)/) || [])[1]) || 24000
  const wav = readWav(bytes.buffer)
  if (wav?.unsupported) return remember(k, await decode(bytes.buffer))   // not 16-bit: let the browser read it
  if (wav) { pcm = wav.pcm; sr = wav.rate }

  if (cache) {
    cache.put(k, new Response(pcm.slice(0), { headers: { 'content-type': 'audio/L16', 'x-rate': String(sr) } })).catch(() => {})
  }
  return remember(k, pcmBuffer(pcm, sr))
}

/* ---------- playback ---------- */

let gen = 0   // bumped by every new request and every stop

export function stopAudio () {
  gen++
  if (!current) return
  const c = current
  current = null
  try { c.src.stop() } catch { /* already stopped */ }
  c.done(false)
}

function play (buf) {
  return new Promise(resolve => {
    const c = unlockAudio()
    if (current) { try { current.src.stop() } catch { /* ignore */ } current.done(false); current = null }
    const src = c.createBufferSource()
    src.buffer = buf
    src.connect(c.destination)
    const me = { src, done: resolve }
    current = me
    src.onended = () => { if (current === me) current = null; resolve(true) }
    src.start()
  })
}

/**
 * Speak `text` from audio. Resolves true when it played to the end, false if
 * stopped. Rejects with AudioTtsError when no audio could be produced, so the
 * caller can fall back to system speech.
 */
export async function speakAudio (text, opts = {}) {
  unlockAudio()
  stopAudio()
  const mine = gen
  const w = headwordOf(text)
  let buf = w ? await wordBuffer(w) : await geminiBuffer(String(text).trim(), opts)
  // a newer tap (or a stop) arrived while this one was fetching
  if (mine !== gen) return false
  const tempo = tempoFor(opts.rate)
  if (tempo < 1) buf = slowed(buf, tempo)
  return play(buf)
}
