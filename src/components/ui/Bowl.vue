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
 * All CSS. The water's surface is an ellipse as wide as the ball's chord at
 * that height; the water is paler at the top and deeper at the bottom; a
 * highlight top-left, a pool of light at the base, a coloured shadow on the
 * table.
 */
const props = defineProps({
  level: { type: Number, default: 0 },     // 0..1
  size: { type: Number, default: 96 },
  tone: { type: String, default: 'matcha' } // matcha | gold
})
const lv = computed(() => Math.max(0, Math.min(1, props.level)))
// shown level: a nearly empty ball still shows a little water
const shown = computed(() => (lv.value <= 0 ? 0 : 0.14 + lv.value * 0.76))
const chord = computed(() => {
  const y = 1 - shown.value * 2            // -1 (top) … 1 (bottom) → distance from centre
  return Math.sqrt(Math.max(0, 1 - y * y))
})
</script>

<template>
  <span class="bowl" :class="`bowl--${tone}`" :style="{ '--sz': size + 'px', '--lv': shown, '--chord': chord }" role="img" :aria-label="`完成 ${Math.round(lv * 100)}%`">
    <span class="bowl__shadow" />
    <span class="bowl__glass">
      <span v-if="lv > 0" class="bowl__water"><i class="bowl__surface" /></span>
      <i class="bowl__shine" /><i class="bowl__base" />
    </span>
    <span class="bowl__label"><slot /></span>
  </span>
</template>

<style scoped>
.bowl { --w1: #cfe0a3; --w2: #86a552; --w3: #5f7d3a; --sh: rgba(134, 165, 82, 0.5); position: relative; display: inline-grid; place-items: center; width: var(--sz); height: var(--sz); flex-shrink: 0; }
.bowl--gold { --w1: #f0dca6; --w2: #d2a03f; --w3: #a47a2c; --sh: rgba(210, 160, 63, 0.5); }
.bowl__shadow { position: absolute; left: 14%; right: 14%; bottom: -5%; height: 13%; border-radius: 50%; background: radial-gradient(closest-side, var(--sh), transparent); filter: blur(2px); opacity: 0.7; }
.bowl__glass {
  position: absolute; inset: 0; border-radius: 50%; overflow: hidden;
  background: radial-gradient(circle at 34% 26%, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.35) 22%, rgba(255, 253, 248, 0.18) 55%, rgba(120, 100, 80, 0.12) 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.9), inset 0 -6px 14px -4px rgba(58, 46, 38, 0.22), inset 0 4px 10px rgba(255, 255, 255, 0.8), 0 0 0 0.5px rgba(58, 46, 38, 0.24), 0 10px 18px -12px rgba(58, 46, 38, 0.5);
}
.bowl__water {
  position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--lv) * 100%);
  background: linear-gradient(180deg, color-mix(in srgb, var(--w1) 82%, transparent) 0%, color-mix(in srgb, var(--w2) 86%, transparent) 55%, color-mix(in srgb, var(--w3) 92%, transparent) 100%);
  transition: height 0.9s cubic-bezier(0.3, 1.2, 0.4, 1);
}
.bowl__surface {
  position: absolute; left: 50%; top: 0; width: calc(var(--chord) * 100%); height: 16%; min-height: 6px;
  transform: translate(-50%, -50%); border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--w1) 70%, #fff), var(--w1));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
  animation: sway 5s ease-in-out infinite;
}
.bowl__shine { position: absolute; left: 17%; top: 11%; width: 30%; height: 20%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0)); transform: rotate(-28deg); }
.bowl__base { position: absolute; left: 30%; right: 30%; bottom: 5%; height: 11%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0)); }
.bowl__label { position: relative; z-index: 1; display: grid; place-items: center; text-align: center; line-height: 1.05; color: var(--ink); text-shadow: 0 0 6px rgba(255, 255, 255, 0.95), 0 0 2px rgba(255, 255, 255, 0.9); }
@keyframes sway { 0%, 100% { transform: translate(-50%, -50%) rotate(-1.4deg); } 50% { transform: translate(-50%, -50%) rotate(1.4deg); } }
@media (prefers-reduced-motion: reduce) { .bowl__surface { animation: none; } .bowl__water { transition: none; } }
</style>
