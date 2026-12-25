import { ref, onMounted, onUnmounted } from 'vue'

/**
 * A screen that is not a lesson route but runs a drill inside itself (錯題本's drills) asks for the lesson's
 * full height: while this is true the tab bar is hidden, as it is on every lesson (App.vue). The screen sets
 * it back when the drill ends and when it is left (v8.0 QA: at 375×667 the drill's 不知道 sat under the bar).
 */
export const drillFocus = ref(false)

/**
 * v9 — where a home screen's first card begins, in pt from the top of the page; 0: the scene stands where v8 had it
 * (PixelScene sceneTop).
 *
 * Five stations have to fit under the round's card, so there is less room above it than the picture was made for.
 * The picture moves up with the card then, instead of being covered by it: the deer keep standing on its edge, and
 * when the day is done and the card moves down again, the whole of it is there.
 */
export const sceneGround = ref(0)

/** @param {import('vue').Ref<HTMLElement|null>} sky  the free room above; the element after it is the first card */
export function useSceneGround (sky) {
  // offsets, not rectangles: the page is still sliding in when it is mounted — and from the page's own top, because
  // the page before it still stands above it then
  const topOf = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y }
  const measure = () => {
    const card = sky.value?.nextElementSibling
    if (card) sceneGround.value = topOf(card) - topOf(card.closest('main'))
  }
  let ro = null
  onMounted(() => { measure(); if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(measure); ro.observe(sky.value) } })
  onUnmounted(() => ro?.disconnect())
}
