<script setup>
import { computed } from 'vue'
import orbMultiply from '@/assets/art/objects/orb-multiply.webp'
import orbScreen from '@/assets/art/objects/orb-screen.webp'

/**
 * A glass ball of matcha (v7; v8: real glass): how much of the day is done.
 * It fills instead of draining — one period, one measure — and is full when
 * the day's lessons are.
 *
 * The glass is a painting, cut into two layers (final/objects): everything
 * darker than the paper (the rim, the thick glass, its own soft shadow) laid
 * over with multiply, everything lighter (the window reflection, rim light,
 * the caustic under it) with screen — so it takes the colour of whatever
 * paper it sits on. The tea is drawn here, between the paper and the glass,
 * in the colours measured from the painted water: darker under the surface,
 * lightening downward to a glow low in the middle, olive toward the glass;
 * the surface a thin far line, a beige band, a double bright near line.
 * No shadow is drawn in code: the glass has its own.
 */
const props = defineProps({
  level: { type: Number, default: 0 },     // 0..1
  size: { type: Number, default: 96 }      // the ball's diameter (pt)
})
const lv = computed(() => Math.max(0, Math.min(1, props.level)))
// shown level: a nearly empty ball still shows a little; a full one is full to the top
const shown = computed(() => (lv.value <= 0 ? 0 : lv.value >= 1 ? 1 : 0.12 + lv.value * 0.74))
// the painted orb (objects.json, master 1007×1031): its outer circle, and the glass's inside
const M = { w: 1007, h: 1031, cx: 471.6, cy: 475.6, r: 462.8, ri: 439.2 }
const geo = computed(() => {
  const k = props.size / (2 * M.r)
  const ri = M.ri * k
  const y = 1 - shown.value * 2                       // the water line, -1 (top) … 1 (bottom) of the inner circle
  return {
    img: { width: `${M.w * k}px`, height: `${M.h * k}px`, left: `${props.size / 2 - M.cx * k}px`, top: `${props.size / 2 - M.cy * k}px` },
    inner: { width: `${ri * 2}px`, height: `${ri * 2}px`, left: `${props.size / 2 - ri}px`, top: `${props.size / 2 - ri}px` },
    chord: Math.sqrt(Math.max(0, 1 - y * y)),         // the surface's width, as a share of the inner diameter
    band: 0.037 * M.r / M.ri                           // the surface ellipse's half-height, as a share of the inner radius
  }
})
</script>

<template>
  <span
    class="bowl" :class="{ 'bowl--full': lv >= 1 }"
    :style="{ '--sz': size + 'px', '--lv': shown, '--chord': geo.chord, '--band': geo.band }" role="img" :aria-label="`完成 ${Math.round(lv * 100)}%`"
  >
    <span class="bowl__in" :style="geo.inner">
      <span v-if="lv > 0" class="bowl__water" />
      <i v-if="lv > 0 && shown < 1" class="bowl__surface" />
    </span>
    <img class="bowl__glass bowl__glass--m" :src="orbMultiply" :style="geo.img" alt="" draggable="false">
    <img class="bowl__glass bowl__glass--s" :src="orbScreen" :style="geo.img" alt="" draggable="false">
    <span class="bowl__label"><slot /></span>
  </span>
</template>

<style scoped>
/* no isolation, no transform on .bowl: the glass layers blend with the paper behind it */
.bowl { position: relative; display: inline-grid; place-items: center; width: var(--sz); height: var(--sz); flex-shrink: 0; }
.bowl__glass { position: absolute; max-width: none; pointer-events: none; user-select: none; -webkit-user-select: none; }
.bowl__glass--m { mix-blend-mode: multiply; }
.bowl__glass--s { mix-blend-mode: screen; }
.bowl__in { position: absolute; border-radius: 50%; overflow: hidden; }
/* the tea: a whole ball of it, cut at the water line */
.bowl__water { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--lv) * 100%); overflow: hidden; transition: height 0.9s cubic-bezier(0.3, 1.2, 0.4, 1); }
.bowl__water::before {
  content: ''; position: absolute; left: 0; right: 0; bottom: 0; aspect-ratio: 1; border-radius: 50%;
  background:
    radial-gradient(closest-side, transparent 62%, rgba(134, 137, 76, 0.55) 92%, #86894C 100%),
    radial-gradient(46% 30% at 50% 74%, #F5F1C6, rgba(245, 241, 198, 0) 100%),
    linear-gradient(to bottom, #C4C490 0%, #D6D4A5 45%, #E6E2B6 100%);
  background-size: 100% 100%, 100% 100%, 100% calc(var(--lv) * 100%);
  background-position: 0 0, 0 0, 0 100%; background-repeat: no-repeat; background-color: #C4C490;
}
/* the surface, seen from a little above: a thin far line, a beige band, a double bright near line */
.bowl__surface {
  position: absolute; left: 50%; top: calc((1 - var(--lv)) * 100%); width: calc(var(--chord) * 100% - 1px); height: calc(var(--band) * 100%); min-height: 3px;
  transform: translate(-50%, -50%); border-radius: 50%;
  background: linear-gradient(to bottom, #FEFBF2 0, #FEFBF2 10%, #D0C4A2 22%, #D0C4A2 62%, #FDFCED 74%, #D6D4A5 84%, #FDFCED 92%, #FDFCED 100%);
  /* (it rises with the water under it) */
  transition: top 0.9s cubic-bezier(0.3, 1.2, 0.4, 1), width 0.9s cubic-bezier(0.3, 1.2, 0.4, 1);
  animation: sway 5s ease-in-out infinite;
}
.bowl__label { position: relative; z-index: 1; display: grid; place-items: center; text-align: center; line-height: 1.05; color: var(--ink); text-shadow: 0 0 4px rgba(255, 253, 245, 0.95), 0 0 1px rgba(255, 253, 245, 0.9); }
@keyframes sway { 0%, 100% { transform: translate(-50%, -50%) rotate(-1.2deg); } 50% { transform: translate(-50%, -50%) rotate(1.2deg); } }
@media (prefers-reduced-motion: reduce) { .bowl__surface { animation: none; transition: none; } .bowl__water { transition: none; } }
</style>
