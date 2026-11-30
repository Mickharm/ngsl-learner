/**
 * Speech as audio files, played through Web Audio (v6.2.0).
 *
 * ── Why ────────────────────────────────────────────────────────────────────
 * On iOS 27 Safari, Web Speech synthesis is silent: `speak()` fires start and
 * end on time and nothing comes out of the speaker. Reproduced on a bare page
 * that loads none of this app (public/tts-test.html), with the system's own
 * Spoken Content working and a Web Audio beep audible on the same phone. So
 * on those devices nothing the app does to the utterance can help; the audio
 * has to be produced elsewhere and played through Web Audio, which works.
 *
 *  - Headwords (all 2801): pre-recorded files, public/audio/words/<w>.m4a,
 *    built with scripts/build-word-audio.mjs. Instant, offline once cached.
 *  - Anything else (examples, stories, articles, dialogues): Gemini TTS with
 *    the learner's own key, cached per device in Cache Storage so a sentence
 *    costs one request ever. Without a key, or out of quota, the caller falls
 *    back to system speech.
 *
 * Rate and pitch are not applied by stretching the buffer (that would shift
 * the pitch / chipmunk the voice). A slow rate asks Gemini to speak slowly;
 * a raised pitch — Part 2's "second speaker" — picks a different voice.
 */
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
const CACHE = 'ngsl-tts-v1'
const MODEL_KEY = 'ngsl.ttsModel'
const VOICES = { normal: 'Kore', second: 'Puck' }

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

/* ---------- keeping the output open (v6.2.3) ---------- */

/**
 * Reported on iOS 27: a short hiss ("嘶") right after a Gemini sentence ends,
 * and the same in games after the answer chimes. Both are the output being
 * shut down: the game sounds suspended their context 1.2 s after the last
 * chime (v5.2.1, for Web Speech's sake), and WebKit stops a context that has
 * gone silent. Each shutdown is an audible step on this phone.
 *
 * So in audio mode one context serves speech and game sounds, nobody
 * suspends it, and after each sound a loop of noise at about -90 dBFS — far
 * below hearing, above exact zero so it does not count as silence — keeps the
 * output open for KEEP_MS. The stream closes for real only after a minute of
 * quiet or when the app goes to the background: once, not after every word.
 * Diagnostics can turn it off (ngsl.diag.noKeepAlive) for an A/B listen.
 */
const KEEP_MS = 60_000
const KEEP_LEVEL = 3e-5
let keepSrc = null
let keepTimer = null
const noKeepAlive = (() => { try { return localStorage.getItem('ngsl.diag.noKeepAlive') === '1' } catch { return false } })()

/** Pure, exported for tests: one second of very quiet noise. */
export function keepAliveSamples (n, level = KEEP_LEVEL, rand = Math.random) {
  const d = new Float32Array(n)
  for (let i = 0; i < n; i++) d[i] = (rand() * 2 - 1) * level
  return d
}

export function keepAlive () {
  if (noKeepAlive || !ctx) return
  clearTimeout(keepTimer)
  keepTimer = setTimeout(stopKeepAlive, KEEP_MS)
  if (keepSrc) return
  try {
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    buf.getChannelData(0).set(keepAliveSamples(ctx.sampleRate))
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    src.connect(ctx.destination)
    src.start()
    keepSrc = src
  } catch { keepSrc = null }
}

function stopKeepAlive () {
  clearTimeout(keepTimer)
  if (!keepSrc) return
  try { keepSrc.stop() } catch { /* ignore */ }
  keepSrc = null
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return
    stopKeepAlive()
    try { if (ctx && ctx.state === 'running') ctx.suspend() } catch { /* ignore */ }
  })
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

/** The prompt handed to the model. Exported for tests. */
export function ttsPrompt (text, rate = 1) {
  const how = rate < 0.85 ? 'slowly and clearly' : 'clearly, at a natural pace'
  return `Read the following English aloud ${how}, exactly as written:\n${text}`
}

function cacheKey (voice, rate, text) {
  return `https://tts.invalid/${voice}/${rate < 0.85 ? 'slow' : 'normal'}/${encodeURIComponent(text)}`
}

/** 16-bit little-endian PCM → AudioBuffer. Exported for tests (pure). */
export function pcmToChannel (bytes) {
  const n = Math.floor(bytes.byteLength / 2)
  const view = new DataView(bytes)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = view.getInt16(i * 2, true) / 32768
  return out
}

/**
 * Ramp the first 10 ms in and the last 30 ms out, in place.
 *
 * v6.2.2: Gemini's PCM can stop mid-waveform; the jump from a non-zero last
 * sample to silence is an audible pop at the end of every sentence (heard on
 * the iPhone). A short linear ramp removes the step and is inaudible itself.
 * Exported for tests (pure).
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

async function geminiBuffer (text, { rate = 1, pitch = 1 } = {}) {
  const key = (keyProvider() || '').trim()
  if (!key) throw new AudioTtsError('nokey')
  const voice = pitch > 1.05 ? VOICES.second : VOICES.normal
  const k = cacheKey(voice, rate, text)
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
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: ttsPrompt(text, rate) }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }
      }
    })
  }).catch(() => { throw new AudioTtsError('network') })

  if (!res.ok) {
    if (res.status === 404) { try { localStorage.removeItem(MODEL_KEY) } catch { /* ignore */ } }
    throw new AudioTtsError(res.status === 429 ? 'quota' : 'api', `${res.status}`)
  }
  const json = await res.json()
  const part = json?.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data)
  if (!part) throw new AudioTtsError('empty')
  const mime = part.inlineData.mimeType || ''
  const sr = Number((mime.match(/rate=(\d+)/) || [])[1]) || 24000
  const bin = atob(part.inlineData.data)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)

  if (cache) {
    cache.put(k, new Response(bytes.buffer.slice(0), { headers: { 'content-type': 'audio/L16', 'x-rate': String(sr) } })).catch(() => {})
  }
  return remember(k, pcmBuffer(bytes.buffer, sr))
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
    keepAlive()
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
  const buf = w ? await wordBuffer(w) : await geminiBuffer(String(text).trim(), opts)
  // a newer tap (or a stop) arrived while this one was fetching
  if (mine !== gen) return false
  return play(buf)
}
