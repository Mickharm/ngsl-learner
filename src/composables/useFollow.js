import { ref, onMounted, onBeforeUnmount } from 'vue'

/**
 * Keeps what is being read aloud on the screen, and leaves the reader alone (v9).
 *
 * The page follows until the reader scrolls: then their hand has it. When it comes to rest and what is being read is
 * on the screen, the page follows on; when it is not, `away` is true, nothing scrolls any more, and the page can offer
 * a way back (`back`).
 *
 * @param {() => { from:number, to:number }} free  the part of the screen that nothing covers
 */
export function useFollow (free) {
  const away = ref(false)
  let target = null
  let hand = false       // the reader is scrolling
  let ours = false       // the page is, by itself …
  let goal = 0           // … to here
  let since = 0
  let down = false       // a finger is on the screen
  let rest = null

  const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const box = () => target?.getBoundingClientRect?.()
  function seen () {
    const r = box()
    if (!r) return true
    const { from, to } = free()
    return r.top >= from - 24 && Math.min(r.bottom, r.top + 90) <= to + 24
  }

  /** What is in view stays where it is; anything else is brought to `place` of the free part (0 its top, 1 its end). */
  function bring (place) {
    const r = box()
    if (!r) return
    const { from, to } = free()
    if (r.top >= from && r.bottom <= to) return
    const room = Math.max(0, to - from - r.height)
    const end = document.documentElement.scrollHeight - window.innerHeight
    goal = Math.max(0, Math.min(end, window.scrollY + r.top - from - room * place))
    ours = true; since = performance.now(); settle()
    window.scrollTo({ top: goal, behavior: calm() ? 'auto' : 'smooth' })
  }

  /** `el` is what is being read now. */
  function follow (el, place = 0.25) {
    target = el
    if (!away.value && !hand) bring(place)
  }
  function back (place = 0.25) { away.value = false; hand = false; bring(place) }
  /** Nothing is being read any more. */
  function leave () { target = null; away.value = false }

  function settle () {
    clearTimeout(rest)
    rest = setTimeout(() => {
      if (down) return settle()
      // a phone that is busy moves the page later than it was told to: that is still the page and not the reader
      if (ours && Math.abs(window.scrollY - goal) > 2 && performance.now() - since < 1500) return settle()
      ours = false
      if (!hand) return
      hand = false
      away.value = !seen()
    }, 180)
  }
  const byHand = () => { ours = false; hand = true; settle() }
  const on = {
    scroll () { if (!ours) hand = true; settle() },
    wheel: byHand,
    touchmove: byHand,
    touchstart () { down = true },
    touchend () { down = false },
    touchcancel () { down = false }
  }
  onMounted(() => { for (const k in on) window.addEventListener(k, on[k], { passive: true }) })
  onBeforeUnmount(() => { clearTimeout(rest); for (const k in on) window.removeEventListener(k, on[k]) })
  return { away, follow, back, leave }
}
