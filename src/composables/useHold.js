import { onBeforeUnmount } from 'vue'
import { unlockAudio } from '@/lib/audioTts'

const HOLD_MS = 450
const SLIP = 10        // px a resting finger may move

/**
 * A finger held on a sentence plays it (v9). Returns the listeners for the text: <article v-bind="hold">.
 *
 * The tap that ends a hold is not one: the word under the finger does not open its card. The sound is asked for while
 * the finger is still down, which does not count as a tap for a sleeping audio context; lifting the finger does.
 *
 * @param {(target: Element) => any} pick  what was touched, or null
 * @param {(what: any) => void} onHold
 */
export function useHold (pick, onHold) {
  let timer = null
  let at = null
  let held = false
  const drop = () => { clearTimeout(timer); timer = null }
  onBeforeUnmount(drop)
  return {
    onPointerdown (e) {
      held = false
      drop()
      const what = e.isPrimary !== false && !e.button ? pick(e.target) : null
      if (!what) return
      at = [e.clientX, e.clientY]
      timer = setTimeout(() => { timer = null; held = true; onHold(what) }, HOLD_MS)
    },
    onPointermove (e) { if (timer && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > SLIP) drop() },
    onPointerup () { drop(); if (held) unlockAudio() },
    onPointercancel: drop,     // the page is being scrolled
    onContextmenu (e) { if (timer || held) e.preventDefault() },
    onClickCapture (e) { if (held) { held = false; e.preventDefault(); e.stopPropagation() } }
  }
}
