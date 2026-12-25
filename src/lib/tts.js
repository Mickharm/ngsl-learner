/**
 * Web Speech synthesis wrapper.
 *
 * ── Why the start of a phrase keeps getting cut off ────────────────────────
 *
 * Four separate causes. Fixing a subset of them still sounds broken, which is
 * why this file has been rewritten several times.
 *
 *  1. `cancel()` is asynchronous in Chromium. Speaking on the next line hands
 *     the engine an utterance while it is still tearing the old one down and
 *     the opening syllable is swallowed. → cancel only when something real is
 *     queued, then wait for the engine to say it is idle.
 *
 *  2. The OS audio stream is opened when speech begins and the first
 *     100-300 ms are lost while it ramps up. This happens on a completely
 *     idle engine, which is why "just don't cancel" did not fix it either.
 *     → give the engine silence to spend the ramp on, queued in the same tick
 *     so the stream never gets a gap to close in.
 *
 *  3. WebKit only reliably starts speech from inside the user gesture that
 *     asked for it. Every `await` before `synth.speak()` leaves that gesture.
 *     → the common case (a tap on a quiet page) calls through synchronously
 *     and awaits nothing.
 *
 *  4. The WebKit unlock utterance collides with the very first tap. This is
 *     the cause behind "only the first play is clipped, after that it is
 *     fine". `primeAudio()` fires on `pointerdown`; the click handler that
 *     calls `speak()` runs a few milliseconds later, while that unlock
 *     utterance is still in flight. The engine therefore does *not* look
 *     idle, `speak()` drops onto the serialised path, and that path
 *     `cancel()`s the engine (cause 1), sleeps, and — being `async` — speaks
 *     from outside the gesture (cause 3). Every later tap finds an idle
 *     engine, takes the fast path and sounds fine: exactly the reported
 *     symptom, and exactly the entry the smoke test used to throw away.
 *     → the unlock is tracked, counted as "free" rather than as busy work,
 *     and never cancelled. The phrase is queued behind it instead.
 *
 * ── On the lead-in silence ────────────────────────────────────────────────
 *
 * It has to be silence the engine cannot voice, and it must not be spliced
 * into the phrase's own text. Both earlier attempts did splice it in and both
 * were audible on-device: leading commas produced a short spurious onset
 * sound (a neural voice handed a pause with zero lexical context in front of
 * it does not necessarily stay silent), and echoing the phrase's own first
 * word made that word audibly double.
 *
 * So the silence is a *separate* utterance at `volume = 0`, on the same voice
 * and queued in the same tick as the phrase. That still answers cause 2 — a
 * queued utterance keeps the stream open, the engine never returns to idle
 * between the two — while being inaudible by construction instead of by
 * assuming some punctuation is silent.
 *
 * It is queued only when the stream is actually cold. Taps within a few
 * seconds of the last one are already warm, which is why rapid taps always
 * sounded fine, and paying the lead-in on those would only add latency.
 *
 * Chromium also halts synthesis at ~15 s unless resume() is pumped, which
 * matters for the "read the whole article" button.
 */

import { claimPlaybackSession } from './audioSession.js'
import { speakAudio, speakAudioPart, headwordOf, stopAudio, unlockAudio, prefetchAudio, cancelPrefetch as cancelAudioPrefetch, hasRecorded } from './audioTts.js'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null

let voices = []
let primed = false
let voicesReady = null
/** Serialises overlapping taps so they cannot cancel each other mid-start. */
let chain = Promise.resolve()
let queued = 0
/** True while the one-time WebKit unlock utterance is still in flight. */
let unlocking = false
/** Last moment the engine was handed audio; the stream stays open a while. */
let lastAudioAt = 0

/** Engine settle margin after a cancel, in ms. Below ~60 ms Chromium still clips. */
const SETTLE_MS = 150

/** How long the audio stream stays warm after speech, in ms. */
const COLD_MS = 4000

/** Give up waiting on the unlock utterance's end event after this, in ms. */
const UNLOCK_MS = 2000

/**
 * One unit of lead-in, spoken at volume 0 ahead of the phrase.
 *
 * A real word rather than punctuation: a pause with no lexical context in
 * front of it is what some voices turn into an audible blip. At volume 0 it
 * cannot be heard either way, but the engine is never asked to do the thing
 * that misbehaves.
 */
const WARM_UNIT = 'a '

/**
 * v7.4 — the four voices' pitches on a device that speaks with its own voice (no recording of the line, or
 * the recording failed): one voice at four pitches, so that the speakers of the series can still be told
 * apart. Asked for by name (`voice`); a caller that gives a pitch of its own keeps it (Part 2's 1.12).
 */
export const VOICE_PITCH = Object.freeze({ normal: 1, second: 0.9, third: 0.8, fourth: 1.12 })
/** The pitch the device's own voice uses for these options. Pure; exported for scripts/test-tts.mjs. */
export function systemPitch (opts = {}) {
  return opts.pitch ?? VOICE_PITCH[opts.voice] ?? 1
}

export const ttsSupported = !!synth ||
  (typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext))

/* ---------- engine: system speech or audio files (v6.2.0) ---------- */

const ENGINE_KEY = 'ngsl.ttsEngine'

/**
 * iOS 27 WebKit: Web Speech fires start/end with no sound (see audioTts.js).
 * The silence cannot be detected from script, so it is keyed on the version
 * Safari reports. Every browser on iOS is WebKit; Chrome/Firefox on iOS do
 * not report `Version/`, so they keep system speech unless set by hand.
 * Exported for scripts/test-audio-tts.mjs.
 */
export function speechIsSilent (ua = '', touchPoints = 0) {
  const v = Number((ua.match(/Version\/(\d+)/) || [])[1] || 0)
  return isIOS(ua, touchPoints) && v >= 27
}
/** An iPhone or iPad, whatever the browser (an iPad reports itself as a Mac with a touch screen). */
export function isIOS (ua = '', touchPoints = 0) {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
}

/** 'auto' | 'system' | 'audio' — per device, not synced. */
export function ttsEngineSetting () {
  try { return localStorage.getItem(ENGINE_KEY) || 'auto' } catch { return 'auto' }
}
export function setTtsEngine (v) {
  try { v === 'auto' ? localStorage.removeItem(ENGINE_KEY) : localStorage.setItem(ENGINE_KEY, v) } catch { /* ignore */ }
}
/**
 * v7.3: can this device's own voice be trusted to make a sound when a file fails? Not on iOS: 27 is silent,
 * and whether this is 27 cannot always be read (another browser, the home-screen app). Asked only where
 * files are the engine in use — there, on iOS, a clip that failed is reported as not played.
 */
function ownVoiceUnsure () {
  return typeof navigator !== 'undefined' && isIOS(navigator.userAgent, navigator.maxTouchPoints || 0)
}
export function activeEngine () {
  const set = ttsEngineSetting()
  if (set === 'audio' || set === 'system') return set
  if (typeof navigator === 'undefined') return 'system'
  return speechIsSilent(navigator.userAgent, navigator.maxTouchPoints || 0) ? 'audio' : 'system'
}

/**
 * v7.2: may a recording be played on this device although its own voice
 * works? Yes, unless system speech was chosen by hand in the settings.
 */
const recordedFirst = () => ttsEngineSetting() === 'auto'
/** Is there anything for this device to fetch ahead (the audio engine: everything; otherwise the recordings)? */
export const prefetchesSpeech = () => activeEngine() === 'audio' || recordedFirst()

/**
 * Get speech ready before it is asked for (v6.2.5). With the audio engine,
 * everything; with system speech, only what is recorded (v7.2) — the rest is
 * spoken by the device and has nothing to fetch.
 * `items`: a text, `{ text, pitch, voice }`, or a list of either.
 */
export function prefetch (items, opts) {
  const list = Array.isArray(items) ? items : [items]
  if (activeEngine() === 'audio') prefetchAudio(list, opts)
  else if (recordedFirst()) prefetchAudio(list, { ...opts, recordedOnly: true })
}
export function cancelPrefetch () { cancelAudioPrefetch() }

let onFallback = () => {}
/** main.js hands in a toast; called once per reason per page life. */
export function setFallbackNotifier (fn) { onFallback = fn }
const told = new Set()

const sleep = ms => new Promise(r => setTimeout(r, ms))

const isSafari = typeof navigator !== 'undefined' &&
  /^((?!chrome|android).)*safari/i.test(navigator.userAgent)

function loadVoices () {
  if (!synth) return []
  voices = synth.getVoices() || []
  return voices
}

export function whenVoicesReady () {
  if (!synth) return Promise.resolve([])
  if (voicesReady) return voicesReady

  voicesReady = new Promise(resolve => {
    const existing = loadVoices()
    if (existing.length) return resolve(existing)

    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      resolve(loadVoices())
    }
    synth.addEventListener('voiceschanged', done, { once: true })
    // Safari sometimes never fires the event; poll as a backstop.
    const poll = setInterval(() => {
      if (loadVoices().length) { clearInterval(poll); done() }
    }, 250)
    setTimeout(() => { clearInterval(poll); done() }, 3000)
  })
  return voicesReady
}

/** English voices, preferring en-US then en-GB, natural voices first. */
export function englishVoices () { return rankVoices(voices) }

/** Pure ranking, exported for scripts/test-tts.mjs. */
export function rankVoices (list) {
  const en = list.filter(v => /^en([-_]|$)/i.test(v.lang))
  const score = v => {
    let s = 0
    if (/en[-_]US/i.test(v.lang)) s += 4
    if (/en[-_]GB/i.test(v.lang)) s += 3
    // local voices outrank network ones: a network voice that times out is
    // silently replaced by a local one at a different loudness
    if (v.localService) s += 6
    if (/samantha|ava|alex|siri|natural|enhanced|premium/i.test(v.name)) s += 3
    if (/google/i.test(v.name)) s += 1
    if (/compact|eloquence/i.test(v.name)) s -= 2
    return s
  }
  return en.sort((a, b) => score(b) - score(a))
}

/**
 * The voice in use, held for the whole session.
 *
 * v5.2.1: loudness jumping between phrases. Two things changed the voice
 * under the learner without any setting changing:
 *  - the list is re-read as it fills in (`voiceschanged` fires more than
 *    once on Chromium/Android), and a different voice could top the ranking
 *    halfway through a session;
 *  - the default ranking preferred network voices ("Google US English",
 *    "… Online (Natural)"). When a request to the voice server is slow or
 *    fails, the browser quietly falls back to a local voice, and the two are
 *    mastered at very different levels.
 * So the default voice is local-first and, once chosen, kept until the
 * learner picks another one in Settings or it disappears from the list.
 */
let pinned = null
function pickVoice (voiceURI) {
  if (!voices.length) loadVoices()
  if (pinned && pinned.want === voiceURI && voices.includes(pinned.voice)) return pinned.voice
  let v = null
  if (voiceURI) v = voices.find(x => x.voiceURI === voiceURI) || null
  if (!v) v = englishVoices()[0] || null
  // only pin once the list is real; an empty list means "not loaded yet"
  if (v) pinned = { want: voiceURI, voice: v }
  return v
}

/**
 * Unlock the engine on the first user gesture.
 *
 * WebKit will not speak at all until one utterance has been issued from a
 * real gesture, and `ListenView` auto-plays the first item without one, so
 * this cannot be dropped. Chromium needs no such unlock and stutters if one
 * is queued and then cancelled, so it is skipped there.
 *
 * `unlocking` is what keeps this from breaking the very next tap: see cause 4
 * at the top of the file.
 */
export function primeAudio () {
  if (primed) return
  if (activeEngine() === 'audio' || recordedFirst()) unlockAudio()
  if (!synth) return
  primed = true
  claimPlaybackSession()
  if (!isSafari) return
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    const done = () => { unlocking = false }
    u.onend = done
    u.onerror = done
    unlocking = true
    setTimeout(done, UNLOCK_MS)
    synth.speak(u)
  } catch {
    unlocking = false
  }
}

if (typeof window !== 'undefined') {
  const onFirstTouch = () => primeAudio()
  window.addEventListener('touchstart', onFirstTouch, { once: true, passive: true })
  window.addEventListener('pointerdown', onFirstTouch, { once: true })
  whenVoicesReady()
}

/** True when the engine has nothing queued or in flight. */
function engineIdle () {
  return !synth.speaking && !synth.pending
}

/**
 * True when nothing worth waiting for is in flight.
 *
 * The silent unlock utterance counts as free: it is a few milliseconds long,
 * it is inaudible, and a phrase queued behind it plays straight after it on
 * the same audio stream. Cancelling it instead is what clipped the first tap.
 */
function engineFree () {
  return engineIdle() || unlocking
}

/**
 * Bring the engine to a known-idle state before handing it a new utterance.
 * Returns only once the engine says it is idle, or after `maxWait`.
 */
async function quiesce (maxWait = 500) {
  if (engineIdle()) return false
  try { synth.cancel() } catch { /* ignore */ }
  unlocking = false

  const started = Date.now()
  while (!engineIdle() && Date.now() - started < maxWait) {
    await sleep(25)
  }
  await sleep(SETTLE_MS)
  return true
}

/**
 * The lead-in actually handed to the engine, as its own silent utterance.
 *
 * Exported so it can be asserted on: whether the padding is there is the part
 * of this file a headless browser cannot check by listening.
 */
export function warmUpText (leadIn = 2) {
  const n = Math.max(0, Math.min(4, Math.round(leadIn)))
  return n ? WARM_UNIT.repeat(n).trim() : ''
}

/** Queue one utterance and resolve when it finishes. Never awaits first. */
function utter (text, { rate, voiceURI, pitch, volume, leadIn, onStart }) {
  return new Promise(resolve => {
    let keepalive = null
    let settled = false
    const finish = ok => {
      if (settled) return
      settled = true
      lastAudioAt = Date.now()
      if (keepalive) clearInterval(keepalive)
      resolve(ok)
    }

    try {
      const u = new SpeechSynthesisUtterance(String(text))
      const v = pickVoice(voiceURI)
      if (v) { u.voice = v; u.lang = v.lang }
      else u.lang = 'en-US'
      u.rate = Math.min(2, Math.max(0.5, rate))
      u.pitch = pitch
      u.volume = volume

      u.onend = () => finish(true)
      u.onerror = () => finish(false)

      // Safari occasionally drops onend; bound the wait by a length estimate.
      const budget = 1600 + (String(text).length / Math.max(0.5, rate)) * 90
      setTimeout(() => finish(true), budget)

      // Chromium halts synthesis at ~15 s. Pumping pause/resume keeps a long
      // passage (the "朗讀全文" button) running to the end.
      if (String(text).length > 180) {
        keepalive = setInterval(() => {
          if (!synth.speaking) return
          try { synth.pause(); synth.resume() } catch { /* ignore */ }
        }, 10000)
      }

      // Cause 2: pay the audio-stream ramp with silence, but only when the
      // stream is actually cold. Same voice and same tick as the phrase, so
      // the engine runs straight from one into the other without going idle.
      const warm = warmUpText(leadIn)
      if (warm && Date.now() - lastAudioAt > COLD_MS) {
        const w = new SpeechSynthesisUtterance(warm)
        if (v) { w.voice = v; w.lang = v.lang }
        else w.lang = 'en-US'
        w.rate = 1
        w.pitch = 1
        w.volume = 0
        synth.speak(w)
      }

      lastAudioAt = Date.now()
      synth.speak(u)
      try { onStart?.() } catch { /* the caller's */ }
    } catch {
      finish(false)
    }
  })
}

/**
 * Speak a phrase. Resolves when speech ends (or immediately if unsupported).
 *
 * @param {string} text
 * @param {{rate?:number, voiceURI?:string, pitch?:number, voice?:string, volume?:number, leadIn?:number, own?:boolean, onStart?:Function, onSilent?:Function}} opts
 *   `voice` (v7.4): which recorded voice — normal | second | third | fourth. Without it, a pitch over 1.05
 *   picks the second, as before. The device's own voice speaks each at its own pitch (VOICE_PITCH).
 *   `own`: the device's own voice even where there is a recording (the settings page's voice test)
 *   v7.3 — for a caller that must know whether its clip was HEARD (a listening item). The promise cannot
 *   say: `false` is "stopped by a newer tap" as well as "nothing could be played", and `true` comes only
 *   at the end, when the learner may long have answered.
 *   `onStart`: sound is beginning now (a file starts playing; the device's own voice is handed the text).
 *   `onSilent`: nothing could be played at all.
 */
export function speak (text, opts = {}) {
  if (!text) return Promise.resolve(false)
  if (activeEngine() === 'audio') {
    // inside the tap: the context has to be resumed before any await
    unlockAudio()
    return speakAudio(text, { rate: opts.rate ?? 0.9, pitch: opts.pitch ?? 1, voice: opts.voice, onStart: opts.onStart }).catch(err => {
      const code = err?.code || 'api'
      if (!told.has(code)) { told.add(code); onFallback(code) }
      // v7.3: on iOS this engine is in use because the device's own voice makes no sound (27), or because the
      // learner chose files (the documented route for other browsers on iOS, whose voice is just as silent).
      // Handing a failed clip to that voice "played" nothing and reported success — a listening item was then
      // marked wrong for a clip nobody heard. Whatever went wrong (the file would not load or decode, no
      // key, a refused request): it did not play. Say so; the caller offers to try again.
      if (ownVoiceUnsure()) {
        if (code === 'nofile') told.delete(code)   // said every time: the toast asks for another tap
        try { opts.onSilent?.() } catch { /* the caller's */ }
        return false
      }
      // anywhere else (files chosen by hand on a computer): its own voice works, as before
      return speakSystem(text, opts)
    })
  }
  // v7.2: where the device's own voice works, a recording is still the better
  // one — the same voice as on the phones. What is not recorded is spoken by
  // the device as before: nothing is asked of Gemini from here.
  if (!opts.own && recordedFirst() && hasRecorded(text, opts.pitch ?? 1, opts.voice)) {
    unlockAudio()
    try { if (synth && (synth.speaking || synth.pending)) synth.cancel() } catch { /* ignore */ }
    return speakAudio(text, { rate: opts.rate ?? 0.9, pitch: opts.pitch ?? 1, voice: opts.voice, recordedOnly: true, onStart: opts.onStart })
      .catch(() => {
        // v7.3: an iPhone on iOS 27 that the version test did not recognise lands here, and its own voice would
        // "say" the clip in silence. A caller that has to know (it passed onSilent — a listening item) is told
        // the clip did not play on ANY iOS device; on one whose voice does work, that costs a replay, not a mark.
        if (opts.onSilent && ownVoiceUnsure()) { try { opts.onSilent() } catch { /* the caller's */ } return false }
        return speakSystem(text, opts)
      })
  }
  return speakSystem(text, opts)
}

/**
 * v9: one sound chunk of a headword — the stretch from `from` to `to` (seconds, from lib/spell.js) of its
 * recording. Resolves when it is over, like speak(); a newer tap stops it.
 *
 * Only the recording can say a piece of a word, so it is played whichever voice was chosen in the settings.
 * Where there is none, the whole word is said instead.
 * @param {{rate?:number, voiceURI?:string, leadIn?:number, onStart?:Function, onSilent?:Function}} opts  as for speak()
 */
export function speakPart (headword, from, to, opts = {}) {
  if (!headword) return Promise.resolve(false)
  if (!(to > from)) return speak(headword, opts)
  unlockAudio()   // inside the tap, before any await
  try { if (synth && (synth.speaking || synth.pending)) synth.cancel() } catch { /* ignore */ }
  return speakAudioPart(headword, from, to, { rate: opts.rate ?? 0.9, onStart: opts.onStart }).catch(err => {
    if (err?.code !== 'nofile' || !headwordOf(headword)) return speak(headword, opts)
    // the file did not load, and the whole word is in the same file: no second wait for it. The device's own
    // voice says the word — or, on iOS, where that may be silent, nothing does, and the learner is told (see speak)
    if (!ownVoiceUnsure()) return speakSystem(headword, opts)
    onFallback('nofile')
    try { opts.onSilent?.() } catch { /* the caller's */ }
    return false
  })
}

function speakSystem (text, opts) {
  if (!synth) { try { opts.onSilent?.() } catch { /* the caller's */ } return Promise.resolve(false) }
  stopAudio()   // v7.2: a recording may be playing on this device too

  const settings = {
    rate: opts.rate ?? 0.9,
    voiceURI: opts.voiceURI ?? '',
    pitch: systemPitch(opts),
    volume: opts.volume ?? 1,
    leadIn: opts.leadIn ?? 2,
    onStart: opts.onStart
  }

  // Fast path — the common one, and the one the first tap has to stay on.
  // Nothing real is queued and the voice list is loaded, so speak inside the
  // gesture that asked for it. WebKit needs that; every await below would
  // leave the gesture behind. `getVoices()` is synchronous, so filling an
  // empty list here costs nothing and keeps a cold first tap on this path.
  if (!queued && (voices.length || loadVoices().length) && engineFree()) {
    return utter(text, settings)
  }

  queued++
  const run = async () => {
    await whenVoicesReady()
    await quiesce()
    return utter(text, settings)
  }
  const result = chain.then(run, run).finally(() => { queued-- })
  // Never let one failed play poison the chain.
  chain = result.then(() => {}, () => {})
  return result
}

export function stopSpeaking () {
  stopAudio()
  unlocking = false
  try { synth?.cancel() } catch { /* ignore */ }
}
