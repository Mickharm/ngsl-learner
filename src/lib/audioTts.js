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
 *  - Headwords (all 2801): pre-recorded files — public/audio/words/<w>.m4a from
 *    the Mac's `say` until v7.2.0, public/audio/w2/ since (see "Recorded
 *    sentences" below). Instant, offline once cached.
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
 *
 * ── Waiting (v6.2.5) ───────────────────────────────────────────────────────
 * A sentence's first play waited for Gemini to make it — a second or more of
 * silence after every tap, and in the listening period that is every item.
 * Clips are now fetched before they are asked for (`prefetchAudio`): a whole
 * listening round from its intro screen, anything else once its play button
 * is on screen. The learner's key has quota to spare, so a clip that is never
 * played is an accepted cost. A tap and a prefetch of the same clip share one
 * request; a tap never queues behind prefetching.
 *
 * ── Recorded sentences (v7.2.0) ────────────────────────────────────────────
 * Every text the app itself holds — the dictionary's sentences and phrases,
 * the grammar points, the stories, the listening items, the talk scripts,
 * and the 2801 headwords again — is now recorded ahead on the Mac with an
 * open model (Kokoro-82M, voice "Heart"; the second speaker is "Michael") and
 * served as a static file: tools/voice/ makes them, src/data/recorded.js
 * lists them. A text with a recording never reaches Gemini: no key, no
 * quota, no wait, the same voice on every device. Gemini is left with what
 * is written on the spot (the talk partner's replies, an article, a custom
 * scene). Why: three learners on one key made each sentence three times, the
 * month's spending cap was reached on 2026-12-11 and every sentence fell
 * back to the phone's own voice, which the learners find poor.
 *
 * v7.4: four voices — the series (data/series.js) has four people. A caller
 * names the voice (`voice`: normal | second | third | fourth); the clip's name
 * has the voice in it, so recorded.js lists the ids of all four alike.
 */
import { sha1 } from './sha1.js'

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
/** v2: v1 entries have the spoken instruction and the static baked in. */
const CACHE = 'ngsl-tts-v2'
const MODEL_KEY = 'ngsl.ttsModel'          // v6: the one model picked (removed on sight)
const MODELS_KEY = 'ngsl.ttsModels'        // v7.0.1: the key's TTS models, so the list is asked for once

/* ---------- the key's speech allowance (v7.0.1) ----------
 * Gemini TTS on the learner's key: 10 requests a minute and 100 a day, PER
 * MODEL (Tier 1, AI Studio, 2026-12-04). A weekday of v7 on iOS 27 asked for
 * 98 — every speaker button on screen was prefetched. So:
 *   · requests are counted per quota day (Google's day: Pacific midnight,
 *     16:00 in Taiwan);
 *   · prefetching stops at a budget — buttons merely on screen (`lazy`) at
 *     30 a day, the sentence a task is about to play at 70; a tap always asks;
 *   · prefetching keeps under 8 a minute;
 *   · a model that answers "no more today" is set aside until the day turns
 *     and the next of the key's TTS models is used (the cache is shared, a
 *     clip made by one is played whatever model is current).
 */
export const quotaDay = (now = new Date()) => now.toLocaleDateString('sv', { timeZone: 'America/Los_Angeles' })
const COUNT_KEY = 'ngsl.ttsCount'          // { day, n }
const SPENT_KEY = 'ngsl.ttsSpent'          // { day, models }
const mem = {}                             // when localStorage is not there (Node) or refuses
function load (k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null } catch { return mem[k] ?? null } }
function save (k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* mem has it */ } }
function todays (k, empty) { const v = load(k); return v && v.day === quotaDay() ? v : { day: quotaDay(), ...empty } }
/** Gemini speech requests made from this device in the current quota day. */
export function requestsToday () { return todays(COUNT_KEY, { n: 0 }).n }
const recent = []                          // when each request went out (pacing)
function countRequest () {
  const c = todays(COUNT_KEY, { n: 0 }); c.n++; save(COUNT_KEY, c)
  recent.push(Date.now()); if (recent.length > 64) recent.splice(0, recent.length - 64)
}
function spentToday () { return todays(SPENT_KEY, { models: [] }).models }
function markSpent (model) { const s = todays(SPENT_KEY, { models: [] }); if (!s.models.includes(model)) s.models.push(model); save(SPENT_KEY, s) }
/**
 * v7.1: the project's monthly spending cap answers every model and every
 * request alike, until the learner raises it or the month turns. After one
 * such answer nothing is asked for a while — v7.0.5 went on sending the whole
 * day plan into it, one refused request per sentence.
 */
const CAP_PAUSE_MS = 10 * 60000
let cappedUntil = 0
/** Tests: start a day afresh, on a key whose models are not known yet. */
export function resetAllowance () { save(COUNT_KEY, null); save(SPENT_KEY, null); save(MODELS_KEY, null); recent.length = 0; namesMemo = null; resting.clear(); cappedUntil = 0 }
/**
 * Who speaks: four recorded voices since v7.4 (the series has four people — data/series.js CAST). Without
 * a `voice` a caller still picks the second one by raising the pitch (Part 2's responses, since v6.1).
 * Gemini's own voice for each, for a text that has no recording (a clip missing until it is recorded).
 */
export const VOICE_KEYS = Object.freeze(['normal', 'second', 'third', 'fourth'])
const VOICES = { normal: 'Kore', second: 'Puck', third: 'Charon', fourth: 'Aoede' }

if (typeof caches !== 'undefined') {
  caches.delete('ngsl-tts-v1').catch(() => {})
  caches.delete('word-audio').catch(() => {})   // v7.2: the worker's cache of the old word files
}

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
  // 'suspended', or WebKit's 'interrupted' after a call, Siri or another app's
  // audio: either way nothing plays until it is resumed (v7.0.5)
  if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {})
  return ctx
}

/** The headword a text is, if it is exactly one (case and end punctuation aside). */
export function headwordOf (text) {
  const w = String(text || '').trim().toLowerCase().replace(/[.!?,;:]+$/, '')
  return headwords.has(w) ? w : null
}

/** v7.2: `w2` — recorded again in the sentences' voice; `words/` held the Mac's Samantha. */
export function wordUrl (w) { return `${BASE}audio/w2/${w}.m4a` }

/* ---------- recorded sentences (v7.2.0) ---------- */

let recorded = null       // Set of clip ids, or null: no index (tests, or it failed to load)
let recSettled = true     // false between expectRecorded() and setRecorded()
const recWaiters = []
const recIdMemo = new Map()
/** main.js: the index is on its way (its own chunk); what to fetch is decided once it is here. */
export function expectRecorded () { recSettled = false }
/** The index: base64 of the clip ids, 6 bytes each (src/data/recorded.js). '' or null: none. */
export function setRecorded (b64) {
  recorded = null
  recIdMemo.clear()
  if (b64) {
    try {
      const bin = atob(b64)
      const set = new Set()
      for (let i = 0; i + 6 <= bin.length; i += 6) {
        let h = ''
        for (let j = 0; j < 6; j++) h += bin.charCodeAt(i + j).toString(16).padStart(2, '0')
        set.add(h)
      }
      recorded = set
    } catch { recorded = null }
  }
  recSettled = true
  for (const f of recWaiters.splice(0)) f()
  // once the first screen has what it needs: drop what this device no longer has a use for
  if (recorded && typeof window !== 'undefined') setTimeout(() => { pruneMadeClips() }, 8000)
}

/**
 * v7.2: the clips Gemini made on this device for sentences that are recorded
 * now. Nothing asks for them again, and they are raw samples — about 48 KB a
 * second, six times a recording. Clips of texts that are not recorded (a talk
 * reply, an article) stay: making them again would cost a request.
 * Returns how many were removed. Exported for tests.
 */
export async function pruneMadeClips () {
  if (!recorded || typeof caches === 'undefined') return 0
  let n = 0
  try {
    const cache = await caches.open(CACHE)
    for (const req of await cache.keys()) {
      const m = String(req?.url || req).match(/^https:\/\/tts\.invalid\/([^/]+)\/(.*)$/)
      if (!m) continue
      let text = ''
      try { text = decodeURIComponent(m[2]) } catch { continue }
      const voice = VOICE_KEYS.find(v => VOICES[v] === m[1]) || 'normal'
      if (recordedIdOf(text, 1, voice) && await cache.delete(req)) n++
    }
  } catch { /* private mode: nothing was kept */ }
  return n
}

/** What this site keeps on this device, in bytes — speech files are most of it. null: the browser will not say. */
export async function deviceStorage () {
  try { return (await navigator.storage.estimate()).usage ?? null } catch { return null }
}

/**
 * Remove every speech file kept on this device: the recordings fetched so far
 * (the service worker's `speech-audio`) and the clips Gemini made. Nothing is
 * lost — a clip is fetched, or made, again the next time it is needed.
 */
export async function clearSpeechFiles () {
  decoded.clear()
  ready.clear()
  readyBytes = 0
  onDevice.clear()
  warmed.clear()
  let ok = true
  for (const name of ['speech-audio', CACHE]) {
    try { await caches.delete(name) } catch { ok = false }
  }
  return ok
}
const recordedReady = () => (recSettled ? Promise.resolve() : new Promise(resolve => recWaiters.push(resolve)))
/** The name of a clip: what it says and in which voice ('normal' | 'second' | 'third' | 'fourth'). tools/voice/ uses the same rule. */
export function clipId (voice, text) { return sha1(`${voice}\n${text}`).slice(0, 12) }
/** The voice asked for: `voice` when it is one of the four, else as through v7.3 — a raised pitch is the second. */
export const recVoice = (pitch = 1, voice) => (VOICE_KEYS.includes(voice) ? voice : pitch > 1.05 ? 'second' : 'normal')
/**
 * A headword's file is in the first voice: it stands in for the word only there. Another voice has a
 * recording of its own (scripts/speech-texts.mjs marks a text a `word` only in the first voice, too).
 */
const wordFileOf = (text, pitch, voice) => (recVoice(pitch, voice) === 'normal' ? headwordOf(text) : null)
/** The recording of `text` (trimmed) in this voice, or null. */
function recordedIdOf (text, pitch, voice) {
  if (!recorded) return null
  voice = recVoice(pitch, voice)
  const k = `${voice}\n${text}`
  let id = recIdMemo.get(k)
  if (id === undefined) {
    id = clipId(voice, text)
    if (!recorded.has(id)) id = null
    recIdMemo.set(k, id)
    if (recIdMemo.size > 4000) recIdMemo.delete(recIdMemo.keys().next().value)
  }
  return id
}
export function recordedUrl (id) { return `${BASE}audio/s/${id.slice(0, 2)}/${id}.m4a` }
/**
 * Is there a file for this text — a headword's, or a recorded sentence's — in this voice?
 * Synchronous (lib/tts.js asks inside the tap); false until the index is in.
 */
export function hasRecorded (text, pitch = 1, voice) {
  const t = String(text || '').trim()
  return !!t && (!!wordFileOf(t, pitch, voice) || !!recordedIdOf(t, pitch, voice))
}

const decoded = new Map()   // url/key → AudioBuffer, small LRU
function remember (k, buf) {
  decoded.set(k, buf)
  if (decoded.size > 60) decoded.delete(decoded.keys().next().value)
  return buf
}

/** One request per clip, however many callers ask while it is in flight. */
const pending = new Map()
function once (key, fn) {
  if (pending.has(key)) return pending.get(key)
  const p = fn().finally(() => pending.delete(key))
  pending.set(key, p)
  return p
}

/** Fetched but not yet played: bytes waiting to become an AudioBuffer. */
const READY_MAX = 12 * 1024 * 1024
const ready = new Map()
let readyBytes = 0
const sizeOf = v => (v.bytes || v.pcm || v.wav).byteLength
function drop (k) {
  const v = ready.get(k)
  if (!v) return
  readyBytes -= sizeOf(v)
  ready.delete(k)
}
function keep (k, v) {
  drop(k)
  ready.set(k, v)
  readyBytes += sizeOf(v)
  while (readyBytes > READY_MAX && ready.size > 1) drop(ready.keys().next().value)
  return v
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

/**
 * v7.3: a tap does not wait longer than this for its recording (a train, a lift): it is told the clip did
 * not load. The download itself is left to finish — given up only after FILE_ABORT_MS — so that a slow
 * connection ends with the clip on the device for the next tap, not with the same wait again.
 */
export const FILE_TIMEOUT_MS = 4000
export const FILE_ABORT_MS = 20000
/** `p`, or a `nofile` error once `ms` have passed; `p` itself goes on. */
function within (p, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new AudioTtsError('nofile', 'slow')), ms)
    p.then(v => { clearTimeout(t); resolve(v) }, e => { clearTimeout(t); reject(e) })
  })
}

/** A static audio file (a headword, a recorded sentence): its bytes, fetched once. */
function fileData (url) {
  if (ready.has(url)) return Promise.resolve(ready.get(url))
  return once(url, async () => {
    // A request that never answers is given up in the end (headers and body), so it cannot hold its place
    // for good; the tap that asked for it stopped waiting long before (speakAudio, `within`).
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = ctl ? setTimeout(() => ctl.abort(), FILE_ABORT_MS) : null
    timer?.unref?.()   // (Node, in the tests: a request that never answers must not keep the process waiting)
    try {
      const res = await fetch(url, ctl ? { signal: ctl.signal } : undefined).catch(() => { throw new AudioTtsError('nofile', 'network') })
      if (!res.ok) throw new AudioTtsError('nofile', `${res.status}`)
      const bytes = await res.arrayBuffer().catch(() => { throw new AudioTtsError('nofile', 'network') })
      return keep(url, { bytes })
    } finally { if (timer) clearTimeout(timer) }
  })
}

async function fileBuffer (url) {
  if (decoded.has(url)) return decoded.get(url)
  const d = await fileData(url)
  let buf
  try {
    buf = await decode(d.bytes.slice(0))   // decoding detaches what it is given
  } catch {
    // bytes that will not decode (a cut-off download) must not be kept: the next tap fetches the file again
    drop(url)
    throw new AudioTtsError('nofile', 'decode')
  }
  drop(url)
  return remember(url, buf)
}
const wordData = w => fileData(wordUrl(w))
const wordBuffer = w => fileBuffer(wordUrl(w))

/**
 * The day plan's recorded clips: fetched so that the service worker keeps
 * them on the device, a few at a time, and not held in memory.
 */
const warmed = new Set()
const warmQueue = []
let warming = 0
function warmFile (url) {
  if (warmed.has(url) || decoded.has(url) || ready.has(url)) return
  warmed.add(url)
  warmQueue.push(url)
  pumpWarm()
}
function pumpWarm () {
  while (warming < 4 && warmQueue.length) {
    const url = warmQueue.shift()
    warming++
    Promise.resolve().then(() => fetch(url)).then(r => (r && r.ok && r.arrayBuffer ? r.arrayBuffer() : null))
      .catch(() => { warmed.delete(url) })
      .finally(() => { warming--; pumpWarm() })
  }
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

/** The key's TTS models (asked for once, remembered per device); the best one not spent today. */
let namesMemo = null   // also covers a browser whose localStorage refuses writes
/**
 * v7.0.5: model → when its per-minute allowance comes back. Each model has its
 * own ten a minute; three learners on one key reach it together, and a tap
 * used to wait it out (1.5 s, then 3.75 s, then system speech — silent on iOS
 * 27). Now the next model answers instead.
 */
const resting = new Map()   // model → { until, told } (told: Google gave the time)
function rest (model, ms, told) { resting.set(model, { until: Date.now() + ms, told }) }
/** "retryDelay": "31s" in Google's 429, in ms (5–60 s); null when it does not say. */
export function retryAfterMs (body) {
  const m = String(body || '').match(/retryDelay"?\s*:\s*"?(\d+(?:\.\d+)?)s/)
  return m ? Math.min(60, Math.max(5, Number(m[1]))) * 1000 : null
}
/** When the first model with any of today left is free again (0: one is free now). */
function soonestWake () {
  const now = Date.now()
  let t = Infinity
  for (const n of namesMemo || []) {
    if (spentToday().includes(n)) continue
    const r = resting.get(n)
    // one free now, or one whose time Google did not give: the caller's own pause decides
    if (!r || r.until <= now || !r.told) return 0
    t = Math.min(t, r.until)
  }
  return t === Infinity ? 0 : t
}
const awakeOf = names => { const now = Date.now(); return names.filter(n => !spentToday().includes(n) && !(resting.get(n)?.until > now)) }
function pickFrom (names) {
  const left = names.filter(n => !spentToday().includes(n))
  if (!left.length) throw new AudioTtsError(names.length ? 'daily' : 'nomodel')
  // a model not resting for the minute; if all are, the best one — the caller
  // only asks again after its own pause (a tap: 1.5 s, prefetching: 15 s +)
  const awake = awakeOf(left)
  return pickTtsModel(awake.length ? awake : left)
}
async function ttsModel (key) {
  if (!namesMemo) {
    const kept = load(MODELS_KEY)
    if (Array.isArray(kept) && kept.length) namesMemo = kept
  }
  if (namesMemo) return pickFrom(namesMemo)
  // `once`: a burst of prefetches on a new device asks for the list one time
  const names = await once('models', async () => {
    const res = await fetch(`${ENDPOINT}?pageSize=200`, { headers: { 'x-goog-api-key': key } })
      .catch(() => { throw new AudioTtsError('network') })
    if (!res.ok) throw new AudioTtsError(res.status === 429 ? 'quota' : 'api', `${res.status}`)
    return ((await res.json()).models || []).map(m => m.name.replace(/^models\//, '')).filter(n => /tts/i.test(n))
  })
  if (!names.length) throw new AudioTtsError('nomodel')
  namesMemo = names
  save(MODELS_KEY, names)
  try { localStorage.removeItem(MODEL_KEY) } catch { /* ignore */ }
  return pickFrom(names)
}
function forgetModel () {
  namesMemo = null
  save(MODELS_KEY, null)
  try { localStorage.removeItem(MODEL_KEY) } catch { /* ignore */ }
}

/** Flash over pro (cheaper, faster), newest version first. Exported for tests. */
export function pickTtsModel (names) {
  const ver = n => parseFloat((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1])
  return [...names].sort((a, b) =>
    (/pro/i.test(a) - /pro/i.test(b)) || (ver(b) - ver(a)) || (/lite/i.test(a) - /lite/i.test(b))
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

/** Gemini's voice for what is asked (see VOICES). */
const voiceFor = (pitch = 1, voice) => VOICES[recVoice(pitch, voice)]

/** Clips known to be in this device's Cache Storage (filled as they are met). */
const onDevice = new Set()

/**
 * A sentence's samples: from this device's cache, or made by Gemini once.
 * `hold`: keep them in memory for a play that is about to happen (the day
 * plan only needs them on the device — v7.0.5).
 */
function sentenceData (text, voice, { hold = true } = {}) {
  const k = cacheKey(voice, text)
  if (ready.has(k)) return Promise.resolve(ready.get(k))
  const put = v => (hold ? keep(k, v) : v)
  return once(k, async () => {
    const key = (keyProvider() || '').trim()
    if (!key) throw new AudioTtsError('nokey')
    if (Date.now() < cappedUntil) throw new AudioTtsError('cap')

    let cache = null
    try { cache = await caches.open(CACHE) } catch { /* private mode */ }
    const hit = cache && await cache.match(k).catch(() => null)
    if (hit) { onDevice.add(k); return put({ pcm: await hit.arrayBuffer(), rate: Number(hit.headers.get('x-rate')) || 24000 }) }

    let res = null
    for (let tries = 0; ; tries++) {
      const model = await ttsModel(key)   // throws 'daily' once every model is spent
      countRequest()
      res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(ttsRequest(text, voice))
      }).catch(() => { throw new AudioTtsError('network') })
      if (res.ok) break
      if (res.status === 404) { forgetModel(); throw new AudioTtsError('api', '404') }
      if (res.status !== 429) throw new AudioTtsError('api', `${res.status}`)
      // which limit: the minute passes, the day does not — another model has its own of both
      const why = typeof res.text === 'function' ? await res.text().catch(() => '') : ''
      if (/spend/i.test(why)) { cappedUntil = Date.now() + CAP_PAUSE_MS; throw new AudioTtsError('cap', '429') }
      if (tries >= 6) throw new AudioTtsError('quota', '429')
      if (/per_?day|PerDay/i.test(why)) markSpent(model)
      else {
        const told = retryAfterMs(why)
        rest(model, told ?? 20000, told != null)
        // the next model answers now; with none awake the caller waits, as before
        if (!awakeOf(namesMemo || []).length) throw new AudioTtsError('quota', '429')
      }
    }
    const json = await res.json()
    const part = json?.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data)
    if (!part) throw new AudioTtsError('empty')
    const bin = atob(part.inlineData.data)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)

    let pcm = bytes.buffer
    let rate = Number(((part.inlineData.mimeType || '').match(/rate=(\d+)/) || [])[1]) || 24000
    const wav = readWav(bytes.buffer)
    if (wav?.unsupported) return keep(k, { wav: bytes.buffer })   // not 16-bit: the browser reads it at play time
    if (wav) { pcm = wav.pcm; rate = wav.rate }

    if (cache) {
      await cache.put(k, new Response(pcm.slice(0), { headers: { 'content-type': 'audio/L16', 'x-rate': String(rate) } }))
        .then(() => onDevice.add(k), () => {})
    }
    return put({ pcm, rate })
  })
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function geminiBuffer (text, { pitch = 1, voice: asked } = {}) {
  const voice = voiceFor(pitch, asked)
  const k = cacheKey(voice, text)
  if (decoded.has(k)) return decoded.get(k)
  let d
  let waited = false
  for (let attempt = 0; ; attempt++) {
    try { d = await sentenceData(text, voice); break } catch (err) {
      // over the per-minute limit: the tap comes first — hold the prefetching
      // back and ask again, twice, before giving up on this sentence. v7.0.5:
      // when Google said when a model is free again and that is soon, wait for
      // it, once — giving up means the system voice, which on iOS 27 is silence.
      if (err?.code !== 'quota' || attempt >= 2 || waited) throw err
      holdPrefetch()
      const wakeIn = soonestWake() - Date.now()
      if (wakeIn > 0 && wakeIn <= prefetchConfig.tapWaitMs) { waited = true; await sleep(wakeIn + 150) }
      else await sleep(attempt ? prefetchConfig.retryMs * 2.5 : prefetchConfig.retryMs)
    }
  }
  const buf = d.wav ? await decode(d.wav.slice(0)) : pcmBuffer(d.pcm, d.rate)
  drop(k)
  return remember(k, buf)
}

/* ---------- prefetching ---------- */

/** Tunable so the tests do not have to wait out real back-offs. */
export const prefetchConfig = {
  parallel: 2, backoffMs: 15000, maxBackoffMs: 120000, retryMs: 1500, maxUrgent: 80, maxNormal: 40,
  // the allowance per device and quota day (v7.0.1; raised in v7.0.5 for the
  // day plan — see the top of the file and lib/dayAudio.js). The key has five
  // speech models at 100 a day each, and three learners share it.
  // v7.0.5: 12 a minute from one device (the key's five models have ten a
  // minute each, and a model at its limit hands over to the next); the day
  // plan starts a clip only while fewer than 8 went out in the last minute —
  // the rest is left to taps and to what the screen is about to play
  budget: 150, lazyBudget: 60, planBudget: 130, perMinute: 12, windowMs: 60000,
  planPerMinute: 8,
  // a tap over every model's minute waits for the first one free, up to this long (v7.0.5)
  tapWaitMs: 20000
}
const CAP = { urgent: 'budget', normal: 'budget', lazy: 'lazyBudget', plan: 'planBudget' }
/**
 * May this prefetch still be made today? A tap does not ask. What is in
 * flight counts as made (it may not have reached the counter yet).
 */
const withinBudget = kind => requestsToday() + running < prefetchConfig[CAP[kind] || 'budget']

/**
 * Three lanes, served in this order:
 *   urgent  what is about to play, in its order (a listening round, a paper);
 *   normal  what this screen shows (a task's sentence, a button on screen);
 *   plan    the rest of the day (lib/dayAudio.js) — made at a steady pace from
 *           the first period on and kept on the device, not in memory.
 * A clip asked for again in a sooner lane moves up to it.
 */
const lanes = { urgent: [], normal: [], plan: [] }   // jobs: { key, kind, run }
const RANK = { urgent: 0, normal: 1, plan: 2 }
const queued = new Map()   // key → lane
let running = 0
let pausedUntil = 0
let backoff = 0
let wake = null
let batch = null

function holdPrefetch (ms = prefetchConfig.backoffMs) {
  pausedUntil = Math.max(pausedUntil, Date.now() + ms)
}

/** Run the queue again at `t` — or sooner, if something already asked for sooner. */
let wakeT = 0
function wakeAt (t) {
  if (wake && wakeT <= t) return
  clearTimeout(wake)
  wakeT = t
  wake = setTimeout(() => { wake = null; wakeT = 0; pump() }, Math.max(0, t - Date.now()) + 5)
}

function pump () {
  const wait = pausedUntil - Date.now()
  if (wait > 0) { wakeAt(pausedUntil); return }
  while (running < prefetchConfig.parallel) {
    // no more than `perMinute` requests in any window, taps included
    const now = Date.now()
    const inWindow = recent.filter(t => now - t < prefetchConfig.windowMs)
    if (inWindow.length >= prefetchConfig.perMinute) {
      wakeAt(inWindow[0] + prefetchConfig.windowMs)
      return
    }
    const name = lanes.urgent.length ? 'urgent' : lanes.normal.length ? 'normal' : 'plan'
    // the day plan keeps under its own, lower pace (the rest of the minute is for taps)
    if (name === 'plan' && lanes.plan.length && inWindow.length >= prefetchConfig.planPerMinute) {
      wakeAt(inWindow[inWindow.length - prefetchConfig.planPerMinute] + prefetchConfig.windowMs)
      return
    }
    const lane = lanes[name]
    const job = lane.shift()
    if (!job) return
    queued.delete(job.key)
    if (decoded.has(job.key) || ready.has(job.key) || onDevice.has(job.key)) continue
    if (!withinBudget(job.kind)) continue   // spent while it waited: a tap will ask
    running++
    job.run().then(() => { backoff = 0 }, err => {
      if (err?.code !== 'quota') return   // dropped quietly: a tap asks again and reports
      // over the limit: stop asking until a model is free again (Google says
      // when; v7.0.5) — or, when it did not say, back off — and keep the job
      const wakeIn = soonestWake() - Date.now()
      if (wakeIn > 0) holdPrefetch(Math.min(prefetchConfig.maxBackoffMs, wakeIn + 250))
      else {
        backoff = Math.min(prefetchConfig.maxBackoffMs, backoff ? backoff * 2 : prefetchConfig.backoffMs)
        holdPrefetch(backoff)
      }
      if (!queued.has(job.key)) { queued.set(job.key, name); lane.unshift(job) }
    }).finally(() => { running--; pump() })
  }
}

/** Take a queued job out of its lane (to move it to a sooner one). */
function unqueue (key) {
  const name = queued.get(key)
  if (!name) return null
  queued.delete(key)
  // a screenful asked for in this same instant is still in its batch
  for (const list of [lanes[name], name === 'normal' ? batch : null]) {
    const i = list ? list.findIndex(j => j.key === key) : -1
    if (i >= 0) return list.splice(i, 1)[0]
  }
  return null
}

/**
 * Get clips ready before they are asked for. `items` are texts or
 * `{ text, pitch, voice }` (the voice, or failing that the pitch, picks the
 * clip, as it does when playing).
 *
 *  - urgent: in the order given, ahead of everything else — a listening
 *    round, whose order of play is known.
 *  - plan: the day's sentences (session.warmDayAudio), in the order given,
 *    behind everything else, kept on the device only.
 *  - otherwise: the newest request first (what is on screen now matters more
 *    than what scrolled past), in order within one screenful. `lazy` (a
 *    button merely on screen) has the smaller daily budget.
 *
 * Headword files and recorded sentences (v7.2) are small static files and are
 * simply fetched; `recordedOnly` stops there (a device that speaks the rest
 * with its own voice). Failures are silent here; the same clip asked for by a
 * tap reports its own.
 */
export function prefetchAudio (items, { urgent = false, lazy = false, plan = false, recordedOnly = false } = {}) {
  // which texts have a recording is not known yet (the index is a chunk of its own): decide when it is
  if (!recSettled) { recordedReady().then(() => prefetchAudio(items, { urgent, lazy, plan, recordedOnly })); return }
  const name = urgent ? 'urgent' : plan ? 'plan' : 'normal'
  const kind = urgent ? 'urgent' : plan ? 'plan' : lazy ? 'lazy' : 'normal'
  for (const it of items) {
    const text = String((it && it.text) ?? it ?? '').trim()
    if (!text) continue
    const w = wordFileOf(text, it && it.pitch, it && it.voice)
    if (w) {
      // the day plan does not hold word files in memory: v7.3 fetches them so that the worker keeps them
      // (they used to be fetched only when first played — no network at that moment, no word)
      if (plan) warmFile(wordUrl(w))
      else if (!decoded.has(wordUrl(w))) wordData(w).catch(() => {})
      continue
    }
    // v7.2: a recorded sentence is a static file too — no key, no budget, no pacing
    const rec = recordedIdOf(text, it && it.pitch, it && it.voice)
    if (rec) {
      const url = recordedUrl(rec)
      if (plan) warmFile(url)
      else if (!decoded.has(url)) fileData(url).catch(() => {})
      continue
    }
    if (recordedOnly) continue   // system speech says the rest (lib/tts.js)
    const voice = voiceFor(it && it.pitch, it && it.voice)
    const key = cacheKey(voice, text)
    if (decoded.has(key) || ready.has(key) || pending.has(key) || onDevice.has(key)) continue
    const was = queued.get(key)
    if (was) {
      if (RANK[name] >= RANK[was]) continue
      // needed sooner than planned: move it up, keeping the budget it was queued under
      const job = unqueue(key)
      if (!job) continue
      job.kind = kind === 'lazy' && job.kind === 'plan' ? 'plan' : kind
      job.run = () => sentenceData(text, voice)
      queue(name, job)
      continue
    }
    if (!withinBudget(kind)) continue
    queue(name, { key, kind, run: plan ? () => sentenceData(text, voice, { hold: false }) : () => sentenceData(text, voice) })
  }
  for (const j of lanes.urgent.splice(prefetchConfig.maxUrgent)) queued.delete(j.key)
  pump()
}

function queue (name, job) {
  queued.set(job.key, name)
  if (name !== 'normal') { lanes[name].push(job); return }
  if (!batch) {
    batch = []
    Promise.resolve().then(() => {
      lanes.normal.unshift(...batch)
      batch = null
      for (const j of lanes.normal.splice(prefetchConfig.maxNormal)) queued.delete(j.key)
      pump()
    })
  }
  batch.push(job)
}

/** Forget what has not been started for the screen being left. The day plan stays. */
export function cancelPrefetch () {
  for (const j of lanes.urgent.splice(0)) queued.delete(j.key)
  for (const j of lanes.normal.splice(0)) queued.delete(j.key)
}

/** For the tests and the settings page: what is waiting, by lane. */
export function prefetchQueue () {
  return { urgent: lanes.urgent.length, normal: lanes.normal.length + (batch?.length || 0), plan: lanes.plan.length, running }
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
    // an interrupted context never ends the clip: the button would stay lit and
    // ignore taps. A clip is over by its length plus a margin, whatever happens.
    const guard = setTimeout(() => { if (current === me) current = null; resolve(true) }, (buf.duration || 0) * 1000 + 2500)
    src.onended = () => { clearTimeout(guard); if (current === me) current = null; resolve(true) }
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
  const w = wordFileOf(text, opts.pitch, opts.voice)
  const t = String(text).trim()
  const t0 = Date.now()
  if (!w) await recordedReady()
  const rec = w ? null : recordedIdOf(t, opts.pitch, opts.voice)
  let buf
  // (v7.3) a word's file gets the same second try as a sentence's
  if (w) buf = await within(wordBuffer(w), FILE_TIMEOUT_MS).catch(() => sleep(350).then(() => within(wordBuffer(w), FILE_TIMEOUT_MS)))
  else if (rec) {
    // v7.3: a recording that will not load is tried once more and then reported (`nofile`). Through 7.2 it
    // was handed to Gemini — a tap is outside every budget, so a bad afternoon on the train could have
    // meant a paid request for every sentence that has a file.
    const url = recordedUrl(rec)
    // each try waits FILE_TIMEOUT_MS at most; a download still on its way is joined by the second try, not started again
    buf = await within(fileBuffer(url), FILE_TIMEOUT_MS).catch(() => sleep(350).then(() => within(fileBuffer(url), FILE_TIMEOUT_MS)))
  } else {
    if (opts.recordedOnly) throw new AudioTtsError('nofile')
    buf = await geminiBuffer(t, opts)
  }
  // the self-play run measures how long each play waited (scripts/play.mjs, AUDIO=1)
  const line = { text: String(text).slice(0, 60), word: !!w, recorded: !!rec, voice: recVoice(opts.pitch, opts.voice), waited: Date.now() - t0, at: globalThis.location?.hash }
  if (typeof window !== 'undefined' && window.__ttsTrace) window.__ttsTrace.push(line)
  // a newer tap (or a stop) arrived while this one was fetching
  if (mine !== gen) return (line.ended = false)
  const tempo = tempoFor(opts.rate)
  if (tempo < 1) buf = slowed(buf, tempo)
  // v7.3: from here on there is sound. A caller that must know whether its clip was HEARD (a listening
  // item) cannot use the promise for that: it resolves at the end, and learners answer mid-clip.
  whenSounding(() => { if (mine === gen) opts.onStart?.() })
  return (line.ended = await play(buf))   // the robot's mark: over (true), or stopped by something newer (false)
}

/**
 * v9: a page that was loaded again in the middle of a lesson may not make a sound before the first tap. A clip
 * started until then is held by the browser and sounds with that tap — and only from then on has it been heard.
 */
function whenSounding (fn) {
  const tell = () => { try { fn() } catch { /* the caller's */ } }
  const c = unlockAudio()
  if (!c?.addEventListener || c.state === 'running') return tell()
  const on = () => { if (c.state === 'running') { c.removeEventListener('statechange', on); tell() } }
  c.addEventListener('statechange', on)
}

/**
 * v9: recordings that are played one after another (lib/clipPlayer.js): all of them here and decoded before the
 * first begins, so that nothing is waited for in the middle.
 *
 * @param {Array<{ text:string, voice?:string }>} items
 * @returns {Promise<Array<number|null>>}  how long each is, in seconds; null: there is no recording of it.
 *   Rejects (`nofile`) when one will not load.
 */
export async function loadRecorded (items) {
  unlockAudio()
  await recordedReady()
  return Promise.all(items.map(async ({ text, voice }) => {
    const t = String(text).trim()
    const w = wordFileOf(t, 1, voice)
    const rec = w ? null : recordedIdOf(t, 1, voice)
    if (!w && !rec) return null
    const url = w ? wordUrl(w) : recordedUrl(rec)
    // as in speakAudio: a second try, and a download still on its way is joined
    return (await within(fileBuffer(url), FILE_TIMEOUT_MS).catch(() => sleep(350).then(() => within(fileBuffer(url), FILE_TIMEOUT_MS)))).duration
  }))
}

/* ---------- a stretch of a word's recording (v9: its sound chunks) ---------- */

/** Short enough to keep a t, long enough that a cut inside a vowel does not click. */
const PART_FADE_MS = 8

/**
 * Play the recording of a headword from `from` to `to`, in seconds of the
 * decoded buffer (lib/spell.js has the places). Resolves as speakAudio does.
 * Rejects when it cannot: `nofile` — not a headword, or its file will not
 * load; `place` — nothing there. What to say instead is lib/tts.js speakPart's.
 */
export async function speakAudioPart (headword, from, to, opts = {}) {
  unlockAudio()
  stopAudio()
  const mine = gen
  const w = headwordOf(headword)
  if (!w) throw new AudioTtsError('nofile')
  const t0 = Date.now()
  let buf
  try { buf = await within(wordBuffer(w), FILE_TIMEOUT_MS).catch(() => sleep(350).then(() => within(wordBuffer(w), FILE_TIMEOUT_MS))) } catch (err) {
    if (mine !== gen) return false   // something newer is playing: do not speak over it
    throw err
  }
  const rate = buf.sampleRate
  let data = buf.getChannelData(0).slice(Math.max(0, Math.round(from * rate)), Math.round(to * rate))
  if (!data.length) throw new AudioTtsError('place')
  // cut first, slowed after: the edges stay where they were measured
  data = fadeEdges(stretch(data, rate, tempoFor(opts.rate)), rate, PART_FADE_MS, PART_FADE_MS)
  const line = { text: w, word: true, part: [from, to], recorded: false, voice: 'normal', waited: Date.now() - t0, at: globalThis.location?.hash }
  if (typeof window !== 'undefined' && window.__ttsTrace) window.__ttsTrace.push(line)
  if (mine !== gen) return (line.ended = false)
  const part = unlockAudio().createBuffer(1, data.length, rate)
  part.getChannelData(0).set(data)
  whenSounding(() => { if (mine === gen) opts.onStart?.() })
  return (line.ended = await play(part))
}
