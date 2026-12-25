import { ref, computed, onUnmounted } from 'vue'
import { speak } from '@/lib/tts'
import { useSettings } from '@/stores/settings'

/** A sound that has been asked for and has not begun is mentioned after this long. */
const WAIT_MS = 1500

/**
 * The sound a question is asked with, and whether it was heard (v7.3).
 *
 * The promise `speak` returns cannot say that: false is "stopped by a newer tap" as well as "could not be played",
 * and true comes only at the end, while learners answer in the middle of a clip. So `speak` reports two moments
 * (lib/tts.js): `onStart`, sound is beginning; `onSilent`, nothing could be played. A question is UNHEARD while no
 * play of it has begun to sound and one either failed or is still on its way. What is answered then is not graded:
 * a word must not lapse for a clip that never played.
 */
export function usePromptSound () {
  const settings = useSettings()
  const mute = ref(false)        // the latest play made no sound
  const started = ref(false)     // one play has begun to sound
  const pending = ref(0)         // plays that have neither begun, failed nor been stopped
  const waiting = ref(false)     // … and one has been on its way for a while
  let turn = 0                   // names the question: a late result of the one before is ignored
  let timer = null

  const how = o => ({ rate: o.slow ? 0.7 : settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
  const unheard = computed(() => !started.value && (mute.value || pending.value > 0))
  /** Something to tell: it did not play, or is taking long. */
  const trouble = computed(() => (started.value ? '' : mute.value ? 'mute' : waiting.value ? 'waiting' : ''))

  /** Another question. */
  function reset () {
    turn++
    mute.value = started.value = waiting.value = false
    pending.value = 0
    clearTimeout(timer)
  }

  /** The question's own sound. */
  function ask (text, o = {}) {
    if (!text) return Promise.resolve(false)
    const mine = turn
    mute.value = false
    pending.value++
    let open = true
    const close = () => { if (open) { open = false; if (mine === turn) pending.value = Math.max(0, pending.value - 1) } }
    clearTimeout(timer)
    timer = setTimeout(() => { if (mine === turn && pending.value > 0 && !started.value) waiting.value = true }, WAIT_MS)
    return speak(text, {
      ...how(o),
      onStart: () => { if (mine === turn) { started.value = true; waiting.value = false } close() },
      onSilent: () => { if (mine === turn) mute.value = true; close() }
    }).then(ok => { close(); if (ok && mine === turn) started.value = true; return ok })
  }

  /** Any other sound: nothing hangs on it. */
  const say = (text, o = {}) => (text ? speak(text, { ...how(o), voice: o.voice }) : Promise.resolve(false))

  onUnmounted(() => { turn++; clearTimeout(timer) })
  return { unheard, trouble, reset, ask, say }
}
