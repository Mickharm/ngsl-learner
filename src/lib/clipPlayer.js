/**
 * v9 — a clip: lines in different voices, one after another, as one thing with a play button (views/ListenView.vue,
 * components/paper/PaperListen.vue; the button itself is components/listen/ClipStage.vue).
 *
 * `speak` (lib/tts.js) plays one line. What a clip needs on top of that:
 *
 *   all of it first       every line is here and decoded before the first begins: no gap in the middle on a train.
 *                         What has not begun after three seconds, or fails, is `silent`, and can be passed over
 *   the real end          `ends` counts the times it was really played to its end, and opens the next step. Going to
 *                         another app, a call or Siri stop the sound without a word, and `speak` then says "over" by
 *                         its own clock: such a line is not over, it is played again
 *   no other voice        a line that has a recording is never said by the device's own voice; and one that has none
 *                         is not asked of Gemini, which would cost the learner's quota
 *   one thing at a time   every run has a number (as in SeriesView): a loop still waiting for a line stops there
 */
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { speak, stopSpeaking, activeEngine } from './tts.js'
import { loadRecorded, unlockAudio, tempoFor } from './audioTts.js'
import { soundsOf } from './listenLadder.js'

export const GAP_MS = 350       // a breath between two people
export const WAIT_MS = 3000     // then 「聽不到？」
export const SLOW = 0.7
const LATE_MS = 2000            // over this much later than the recording is long: it was not playing all the time
const TWICE_MS = 500            // the second tap of a double tap on ▶ is not a pause

const REAL = { speak, stopSpeaking, loadRecorded, unlockAudio, engine: activeEngine, sleep: ms => new Promise(resolve => setTimeout(resolve, ms)) }

/**
 * @param {() => Array<{ text:string, voice:string }>} lines
 * @param {() => object} how   the learner's settings for speak(): { rate, voiceURI, leadIn }
 * @param {object} [io]        the sound itself; made up in scripts/test-clip-player.mjs
 */
export function clipPlayer (lines, how, io = REAL) {
  const state = ref('idle')     // idle | load | play | pause
  const at = ref(0)             // the line being played, or the one to go on with
  const only = ref(false)       // this line was asked for by itself
  const ms = ref(0)             // how long the line takes …
  const turn = ref(0)           // … and which play of it this is: the ring starts anew
  const whole = ref(false)      // the last thing played was all of it, to the end
  const ends = ref(0)
  const silent = ref(false)
  const sounded = ref(false)    // something of it was heard
  let run = 0
  let timer = null
  let tapped = 0

  /** Stopped in the middle: a clip goes on with that line, a line asked for by itself is over. */
  function rest () {
    clearTimeout(timer)
    state.value = only.value || !sounded.value ? 'idle' : 'pause'
  }

  async function start (from = 0, { one = false, slow = false } = {}) {
    const list = lines()
    if (!list[from]) return
    io.unlockAudio()            // in the tap itself, before anything is waited for
    io.stopSpeaking()
    const me = ++run
    at.value = from
    only.value = one
    state.value = 'load'
    whole.value = silent.value = false
    clearTimeout(timer)
    timer = setTimeout(() => { if (me === run && state.value === 'load') silent.value = true }, WAIT_MS)
    const fail = () => { rest(); silent.value = true }
    const secs = await io.loadRecorded(list).catch(() => null)
    if (me !== run) return
    if (!secs || (io.engine() === 'audio' && secs.includes(null))) return fail()

    const said = { ...how(), ...(slow ? { rate: SLOW } : {}) }
    for (let i = from; i < list.length; i++) {
      at.value = i
      const length = secs[i] ? secs[i] / tempoFor(said.rate) * 1000 : list[i].text.length * 75 / (said.rate || 1)
      let began = 0
      let mute = false
      const over = await io.speak(list[i].text, {
        ...said, voice: list[i].voice,
        onStart: () => {
          if (me !== run) return
          clearTimeout(timer)
          began = Date.now()
          ms.value = length
          turn.value++
          silent.value = false
          sounded.value = true
          state.value = 'play'
        },
        onSilent: () => { mute = true }
      })
      if (me !== run) return
      if (mute) return fail()
      // another sound of the page took its place, or the phone did (see above)
      if (!over || (secs[i] && Date.now() - began > length + LATE_MS)) return rest()
      if (one) { state.value = 'idle'; return }
      if (i + 1 < list.length) await io.sleep(GAP_MS)
      if (me !== run) return
    }
    state.value = 'idle'
    at.value = 0
    whole.value = true
    ends.value++
  }

  function pause () {
    if (state.value !== 'play' && state.value !== 'load') return
    run++
    io.stopSpeaking()
    rest()
  }
  /** The big button. */
  function toggle () {
    if (state.value === 'play' || state.value === 'load') { if (Date.now() - tapped > TWICE_MS) pause(); return }
    tapped = Date.now()
    start(state.value === 'pause' ? at.value : 0)
  }
  function again () { tapped = Date.now(); start(0) }
  const line = (i, { slow = false } = {}) => start(i, { one: true, slow })
  const slowly = () => start(0, { slow: true })
  /** Another step, another page: nothing goes on playing. */
  function stop () {
    pause()
    state.value = 'idle'
    at.value = 0
    silent.value = false
  }
  /** Another clip — or this one, to be heard as if for the first time. */
  function reset () {
    stop()
    whole.value = sounded.value = false
    ends.value = 0
  }

  return { state, at, only, ms, turn, whole, ends, silent, sounded, pause, toggle, again, line, slowly, stop, reset }
}

/** The same in a component: for the clip in `clip`, stopped when it changes, when the app is left and when the page is. */
export function useClipPlayer (clip, how) {
  const player = clipPlayer(() => soundsOf(clip.value), how)
  /** Who is speaking now: their portrait lights up. */
  const speaking = computed(() => (player.state.value === 'play' ? clip.value?.lines[player.at.value]?.who || '' : ''))
  const hidden = () => { if (document.hidden) player.pause() }
  watch(() => clip.value?.id, player.reset, { flush: 'sync' })
  onMounted(() => document.addEventListener('visibilitychange', hidden))
  onBeforeUnmount(() => { document.removeEventListener('visibilitychange', hidden); player.stop() })
  return { ...player, speaking }
}
