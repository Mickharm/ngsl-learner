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

import { claimPlaybackSession, diagFlag } from './audioSession.js'
import { speakAudio, stopAudio, unlockAudio } from './audioTts.js'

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

/**
 * Plain mode: no explicit voice, no silent lead-in — just text and en-US.
 *
 * v6.1.2: after the iOS 27 update a learner heard no speech at all (Settings'
 * preview included) while the Web Audio game sounds still played, silent
 * switch off, voice left on automatic. The ranking picks a voice by name and
 * hands it to the engine explicitly; a voice the OS lists but cannot render
 * is silence with no exception. When a phrase does not *start* within
 * START_MS, it is replayed in plain mode, and the device stays in plain mode
 * (remembered, resettable from the speech diagnostics in Settings).
 */
const PLAIN_KEY = 'ngsl.ttsPlain'
let plain = (() => { try { return localStorage.getItem(PLAIN_KEY) === '1' } catch { return false } })()
const START_MS = 2000

export function plainMode () { return plain }
export function setPlainMode (on) {
  plain = !!on
  try { on ? localStorage.setItem(PLAIN_KEY, '1') : localStorage.removeItem(PLAIN_KEY) } catch { /* ignore */ }
}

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

export const ttsSupported = !!synth ||
  (typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext))

/* ---------- engine: system speech or audio files (v6.2.0) ---------- */

const ENGINE_KEY = 'ngsl.ttsEngine'

/**
 * iOS 27 WebKit: Web Speech fires start/end with no sound (see audioTts.js).
 * The silence cannot be detected from script, so it is keyed on the version
 * Safari reports. Every browser on iOS is WebKit; Chrome/Firefox on iOS do
 * not report `Version/`, so they keep system speech unless set by hand.
 * Exported for scripts/test-tts.mjs.
 */
export function speechIsSilent (ua = '', touchPoints = 0) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
  const v = Number((ua.match(/Version\/(\d+)/) || [])[1] || 0)
  return ios && v >= 27
}

/** 'auto' | 'system' | 'audio' — per device, not synced. */
export function ttsEngineSetting () {
  try { return localStorage.getItem(ENGINE_KEY) || 'auto' } catch { return 'auto' }
}
export function setTtsEngine (v) {
  try { v === 'auto' ? localStorage.removeItem(ENGINE_KEY) : localStorage.setItem(ENGINE_KEY, v) } catch { /* ignore */ }
}
export function activeEngine () {
  const set = ttsEngineSetting()
  if (set === 'audio' || set === 'system') return set
  if (typeof navigator === 'undefined') return 'system'
  return speechIsSilent(navigator.userAgent, navigator.maxTouchPoints || 0) ? 'audio' : 'system'
}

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
  if (activeEngine() === 'audio') unlockAudio()
  if (!synth) return
  primed = true
  claimPlaybackSession()
  if (!isSafari || diagFlag('noUnlock')) return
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

/** The voice automatic selection would use, for the diagnostics panel. */
export function chosenVoice (voiceURI = '') { return pickVoice(voiceURI) }

/** Queue one utterance and resolve when it finishes. Never awaits first. */
function utter (text, opts) {
  const { rate, voiceURI, pitch, volume, leadIn } = opts
  const usePlain = plain
  return new Promise(resolve => {
    let keepalive = null
    let watchdog = null
    let settled = false
    let started = false
    const finish = ok => {
      if (settled) return
      settled = true
      lastAudioAt = Date.now()
      if (keepalive) clearInterval(keepalive)
      clearTimeout(watchdog)
      resolve(ok)
    }
    // The phrase never started (or ended/failed without starting): switch
    // this device to plain mode and replay once. Already plain → give up.
    const fallBack = () => {
      if (settled) return
      if (usePlain) return finish(false)
      settled = true
      clearTimeout(watchdog)
      if (keepalive) clearInterval(keepalive)
      setPlainMode(true)
      try { synth.cancel() } catch { /* ignore */ }
      unlocking = false
      setTimeout(() => utter(text, opts).then(resolve), SETTLE_MS)
    }

    try {
      const u = new SpeechSynthesisUtterance(String(text))
      const v = usePlain ? null : pickVoice(voiceURI)
      if (v) { u.voice = v; u.lang = v.lang }
      else u.lang = 'en-US'
      u.rate = Math.min(2, Math.max(0.5, rate))
      u.pitch = pitch
      u.volume = volume

      u.onstart = () => { started = true; clearTimeout(watchdog) }
      u.onend = () => started ? finish(true) : fallBack()
      u.onerror = e => {
        // A cancel from a newer tap is not a broken voice.
        if (started || e?.error === 'interrupted' || e?.error === 'canceled') finish(false)
        else fallBack()
      }

      // Safari occasionally drops onend; bound the wait by a length estimate.
      const budget = 1600 + (String(text).length / Math.max(0.5, rate)) * 90
      // Not started yet is the watchdog's call, not a dropped onend.
      const endGuard = () => { if (settled) return; started ? finish(true) : setTimeout(endGuard, 500) }
      setTimeout(endGuard, budget)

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
      const warm = usePlain ? '' : warmUpText(leadIn)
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
      // Measured from the queueing, so the lead-in's own length counts too.
      watchdog = setTimeout(() => { if (!started) fallBack() }, START_MS + (warm ? 1500 : 0))
    } catch {
      finish(false)
    }
  })
}

/**
 * Speak a phrase. Resolves when speech ends (or immediately if unsupported).
 *
 * @param {string} text
 * @param {{rate?:number, voiceURI?:string, pitch?:number, volume?:number, leadIn?:number}} opts
 */
export function speak (text, opts = {}) {
  if (!text) return Promise.resolve(false)
  if (activeEngine() === 'audio') {
    // inside the tap: the context has to be resumed before any await
    unlockAudio()
    return speakAudio(text, { rate: opts.rate ?? 0.9, pitch: opts.pitch ?? 1 }).catch(err => {
      const code = err?.code || 'api'
      if (!told.has(code)) { told.add(code); onFallback(code) }
      return speakSystem(text, opts)
    })
  }
  return speakSystem(text, opts)
}

function speakSystem (text, opts) {
  if (!synth) return Promise.resolve(false)

  const settings = {
    rate: opts.rate ?? 0.9,
    voiceURI: opts.voiceURI ?? '',
    pitch: opts.pitch ?? 1,
    volume: opts.volume ?? 1,
    leadIn: opts.leadIn ?? 2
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
