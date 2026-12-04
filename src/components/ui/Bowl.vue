<script setup>
import { computed } from 'vue'

/**
 * A glass ball of matcha (v7): how much of the day is done.
 *
 * The household's finance app shows what is left of a budget as water in a
 * glass ball; here the same object fills instead of draining — one period,
 * one measure — and is full when the day's lessons are done. Real glass on
 * purpose: the scenery is pixels, the things that are the learner's own are
 * not.
 *
 * All CSS, drawn as glass is lit (v7.0.1 — v7.0's white blobs read as fake):
 * the light comes THROUGH the matcha and gathers low in the middle, the
 * liquid darkens toward the rim where the glass is seen edge-on, there is
 * one small window reflection top-left and a hairline of rim light low
 * right. The surface is a lighter ellipse as wide as the ball's chord at the
 * water line; a full ball has no surface.
 */
const props = defineProps({
  level: { type: Number, default: 0 },     // 0..1
  size: { type: Number, default: 96 },
  tone: { type: String, default: 'matcha' } // matcha | gold
})
const lv = computed(() => Math.max(0, Math.min(1, props.level)))
// shown level: a nearly empty ball still shows a little; a full one is full to the top
const shown = computed(() => (lv.value <= 0 ? 0 : lv.value >= 1 ? 1 : 0.14 + lv.value * 0.72))
const chord = computed(() => {
  const y = 1 - shown.value * 2            // -1 (top) … 1 (bottom) → distance from centre
  return Math.sqrt(Math.max(0, 1 - y * y))
})
</script>

<template>
  <span
    class="bowl" :class="[`bowl--${tone}`, { 'bowl--full': lv >= 1 }]"
    :style="{ '--sz': size + 'px', '--lv': shown, '--chord': chord }" role="img" :aria-label="`完成 ${Math.round(lv * 100)}%`"
  >
    <span class="bowl__shadow" />
    <span class="bowl__glass">
      <span v-if="lv > 0" class="bowl__water" />
      <i v-if="lv > 0 && shown < 1" class="bowl__surface" />
      <i class="bowl__rim" /><i class="bowl__shine" /><i class="bowl__rimlight" />
    </span>
    <span class="bowl__label"><slot /></span>
  </span>
</template>

<style scoped>
.bowl { --w1: #d7e6ad; --w2: #8fae5a; --w3: #5a7836; --w4: #3f5a26; --sh: rgba(110, 140, 66, 0.42); position: relative; display: inline-grid; place-items: center; width: var(--sz); height: var(--sz); flex-shrink: 0; }
.bowl--gold { --w1: #f3e2b0; --w2: #d2a03f; --w3: #a47a2c; --w4: #7a5a1f; --sh: rgba(180, 135, 50, 0.42); }
.bowl__shadow { position: absolute; left: 16%; right: 16%; bottom: -6%; height: 12%; border-radius: 50%; background: radial-gradient(closest-side, var(--sh), transparent); filter: blur(2.5px); }
.bowl__glass {
  position: absolute; inset: 0; border-radius: 50%; overflow: hidden;
  background: radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.5), rgba(255, 253, 248, 0.22) 62%, rgba(150, 130, 105, 0.18) 100%);
  box-shadow: 0 0 0 0.5px rgba(58, 46, 38, 0.28), 0 8px 14px -10px rgba(58, 46, 38, 0.45);
}
/* the liquid: a whole ball of it, cut at the water line */
.bowl__water { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--lv) * 100%); overflow: hidden; transition: height 0.9s cubic-bezier(0.3, 1.2, 0.4, 1); }
.bowl__water::before {
  content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: var(--sz); border-radius: 50%;
  background: radial-gradient(circle at 52% 66%, var(--w1) 0%, var(--w2) 38%, var(--w3) 72%, var(--w4) 100%);
}
.bowl__surface {
  position: absolute; left: 50%; top: calc((1 - var(--lv)) * 100%); width: calc(var(--chord) * 100% - 3px); height: 11%; min-height: 5px;
  transform: translate(-50%, -50%); border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--w1) 75%, #fff), var(--w1) 70%, color-mix(in srgb, var(--w2) 80%, var(--w1)));
  box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.55);
  animation: sway 5s ease-in-out infinite;
}
/* the glass itself: darker where it turns away, a little light where it faces the window */
.bowl__rim { position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.35), inset -4px -6px 10px -4px rgba(30, 24, 18, 0.28), inset 3px 4px 8px -4px rgba(255, 255, 255, 0.4); }
.bowl__shine { position: absolute; left: 21%; top: 14%; width: 19%; height: 10%; border-radius: 50%; transform: rotate(-40deg); background: radial-gradient(closest-side, rgba(255, 255, 255, 0.95) 35%, rgba(255, 255, 255, 0.4) 70%, rgba(255, 255, 255, 0)); }
.bowl__rimlight { position: absolute; inset: 2.5px; border-radius: 50%; border: 1.2px solid transparent; border-bottom-color: rgba(255, 255, 255, 0.3); border-right-color: rgba(255, 255, 255, 0.12); transform: rotate(18deg); }
.bowl__label { position: relative; z-index: 1; display: grid; place-items: center; text-align: center; line-height: 1.05; color: var(--ink); text-shadow: 0 0 5px rgba(255, 255, 255, 0.9); }
/* on a full ball the figures sit on the matcha: light, with a soft shadow */
.bowl--full .bowl__label { color: #fff; text-shadow: 0 1px 2px rgba(40, 52, 22, 0.55); }
.bowl--full.bowl--gold .bowl__label { text-shadow: 0 1px 2px rgba(80, 56, 16, 0.55); }
@keyframes sway { 0%, 100% { transform: translate(-50%, -50%) rotate(-1.4deg); } 50% { transform: translate(-50%, -50%) rotate(1.4deg); } }
@media (prefers-reduced-motion: reduce) { .bowl__surface { animation: none; } .bowl__water { transition: none; } }
</style>
