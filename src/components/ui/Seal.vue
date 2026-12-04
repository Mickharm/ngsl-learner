<script setup>
/**
 * A seal (朱印): the mark a finished paper gets, and what the weekend's
 * results are collected as. One character in a square cut, pressed slightly
 * off-true, the ink a little uneven — drawn, not an image, so it is sharp at
 * any size and costs nothing to ship.
 */
defineProps({
  text: { type: String, required: true },      // one character
  tone: { type: String, default: 'red' },      // red | ink | gold
  size: { type: Number, default: 72 },
  stamp: { type: Boolean, default: false }     // play the press once
})
</script>

<template>
  <span class="seal" :class="[`seal--${tone}`, { 'seal--stamp': stamp }]" :style="{ '--sz': size + 'px' }" role="img" :aria-label="text">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <filter id="seal-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.28" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter="url(#seal-rough)">
        <rect x="7" y="7" width="86" height="86" rx="13" fill="none" stroke="currentColor" stroke-width="6.5" />
        <rect x="16.5" y="16.5" width="67" height="67" rx="6" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.75" />
        <text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-size="50" font-weight="700" fill="currentColor">{{ text }}</text>
      </g>
    </svg>
  </span>
</template>

<style scoped>
.seal { display: inline-grid; place-items: center; width: var(--sz); height: var(--sz); transform: rotate(-6deg); flex-shrink: 0; }
.seal svg { width: 100%; height: 100%; overflow: visible; }
.seal text { font-family: 'Songti TC', 'Noto Serif TC', 'PMingLiU', serif; }
.seal--red { color: var(--seal, #c4543d); }
.seal--ink { color: var(--ink-2); }
.seal--gold { color: var(--gold); }
.seal--stamp { animation: stamp 0.5s cubic-bezier(0.2, 1.4, 0.4, 1) both; }
@media (prefers-reduced-motion: reduce) { .seal--stamp { animation: none; } }
</style>
