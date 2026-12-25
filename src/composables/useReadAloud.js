import { ref, onBeforeUnmount } from 'vue'
import { useSettings } from '@/stores/settings'
import { speak, stopSpeaking } from '@/lib/tts'
import { readingMs } from '@/lib/reading'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Reading aloud (v9): lines one after another, one run at a time.
 *
 * Every start, stop and way off the page takes a new number, so a run that is still waiting for its line ends there
 * instead of going on over the next screen (v7.0.5). A line that makes no sound is passed after the time it takes to
 * read it, and `mute` says so.
 */
export function useReadAloud () {
  const settings = useSettings()
  const now = ref('')      // the place of the line that sounds
  const going = ref('')    // the name of the run that is on, '' when none is
  const mute = ref(false)  // the line at `now` could not be played
  let run = 0

  const over = () => { now.value = ''; going.value = ''; mute.value = false }
  function stop () { run++; stopSpeaking(); over() }

  /**
   * @param {{at:string, en:string, voice?:string, after?:number}[]} lines
   * @param {{ from?: number, as?: string, onLine?: (line, index:number) => void }} o
   * @returns {Promise<boolean>} true: read to the end; false: stopped, or something else on the page took the sound
   */
  async function read (lines, { from = 0, as = 'lines', onLine } = {}) {
    stop()
    const mine = run
    going.value = as
    for (let i = from; i < lines.length; i++) {
      const l = lines[i]
      now.value = l.at
      mute.value = false
      onLine?.(l, i)
      let silent = false
      // nothing is awaited before the first line: WebKit starts speech only from inside a tap
      const played = await speak(l.en, {
        rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn, voice: l.voice,
        onSilent: () => { silent = true; if (mine === run) mute.value = true }
      })
      if (mine !== run) return false
      if (!played && !silent) { run++; over(); return false }
      await sleep(silent ? readingMs(l.en) : l.after || 0)
      if (mine !== run) return false
    }
    over()
    return true
  }

  onBeforeUnmount(stop)
  return { now, going, mute, read, stop }
}
