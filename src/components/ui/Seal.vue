<script setup>
import { computed } from 'vue'
import round from '@/assets/art/objects/seal-round.webp'
import square from '@/assets/art/objects/seal-square.webp'
import oval from '@/assets/art/objects/seal-oval.webp'
import roundInk from '@/assets/art/objects/seal-round-ink.webp'
import smallRing from '@/assets/art/objects/seal-small-ring.webp'

/**
 * A seal (朱印, v8: a real one): the mark a finished paper or round gets.
 * An empty stamped frame from the painting, laid on with multiply like ink,
 * and the word set inside it in 明朝 in the same ink, in the frame's measured
 * text box (objects.json). One character takes the round seal, two the square
 * one, more the oval; `ink` is the black round seal; under 40 pt a small plain
 * ring, which stays a ring and not a red blob.
 */
const props = defineProps({
  text: { type: String, required: true },
  tone: { type: String, default: 'red' },      // red | ink (gold: as red)
  size: { type: Number, default: 72 },          // width (pt)
  stamp: { type: Boolean, default: false }      // play the press once
})
// file, its size, its ink, and the text box as fractions of the picture
const SEALS = {
  round: { src: round, w: 264, h: 270, ink: '#C14C2F', box: [0.2629, 0.2644, 0.4833, 0.4726] },
  square: { src: square, w: 257, h: 259, ink: '#C04629', box: [0.1728, 0.168, 0.6556, 0.6641] },
  oval: { src: oval, w: 299, h: 193, ink: '#BF4A2D', box: [0.2482, 0.2834, 0.5047, 0.4352] },
  ink: { src: roundInk, w: 271, h: 270, ink: '#3B3029', box: [0.2601, 0.2604, 0.4841, 0.4859] },
  small: { src: smallRing, w: 254, h: 261, ink: '#CC5132', box: [0.276, 0.2755, 0.4524, 0.4402] }
}
const chars = computed(() => [...props.text])
const kind = computed(() => {
  if (props.size < 40 && chars.value.length <= 1) return 'small'
  if (props.tone === 'ink' && chars.value.length <= 1) return 'ink'
  return chars.value.length <= 1 ? 'round' : chars.value.length === 2 && !/[A-Za-z0-9]/.test(props.text) ? 'square' : 'oval'
})
const s = computed(() => SEALS[kind.value])
const height = computed(() => props.size * s.value.h / s.value.w)
const box = computed(() => {
  const [x, y, w, h] = s.value.box; const W = props.size; const H = height.value
  const bw = w * W; const bh = h * H; const n = Math.max(1, chars.value.length)
  // as large as the box holds: one line of n characters (latin letters are narrower)
  const latin = /[A-Za-z0-9]/.test(props.text)
  const fs = Math.min(bh * (n === 1 ? 0.92 : 0.78), (bw / n) * (latin ? 1.55 : 0.98))
  return { left: `${x * W}px`, top: `${y * H}px`, width: `${bw}px`, height: `${bh}px`, fontSize: `${fs}px`, color: s.value.ink }
})
</script>

<template>
  <span class="seal" :class="{ 'seal--stamp': stamp }" :style="{ width: size + 'px', height: height + 'px' }" role="img" :aria-label="text">
    <img :src="s.src" alt="" draggable="false">
    <span class="seal__t" :style="box" aria-hidden="true">{{ text }}</span>
  </span>
</template>

<style scoped>
/* ink on paper: multiply, and no stacking context of its own (the rotation is on the parts) */
.seal { position: relative; display: inline-block; flex-shrink: 0; }
.seal img { position: absolute; inset: 0; width: 100%; height: 100%; mix-blend-mode: multiply; transform: rotate(-5deg); pointer-events: none; }
.seal__t {
  position: absolute; display: grid; place-items: center; white-space: nowrap; line-height: 1;
  font-family: 'Hiragino Mincho ProN', 'Songti TC', 'Noto Serif TC', 'PMingLiU', serif; font-weight: 700; letter-spacing: -0.02em;
  mix-blend-mode: multiply; opacity: 0.9; transform: rotate(-5deg);
}
.seal--stamp img, .seal--stamp .seal__t { animation: seal-press 0.5s cubic-bezier(0.2, 1.4, 0.4, 1) both; }
/* pressed down from a little above: never more than about 13 px past its own box, so a seal at a screen edge does not widen the page */
@keyframes seal-press { 0% { transform: scale(1.12) rotate(-8deg); opacity: 0; } 60% { transform: scale(0.96) rotate(-5.5deg); opacity: 1; } 100% { transform: scale(1) rotate(-5deg); opacity: 1; } }
.seal--stamp .seal__t { animation-name: seal-press-t; }
@keyframes seal-press-t { 0% { transform: scale(1.12) rotate(-8deg); opacity: 0; } 60% { transform: scale(0.96) rotate(-5.5deg); opacity: 0.9; } 100% { transform: scale(1) rotate(-5deg); opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { .seal--stamp img, .seal--stamp .seal__t { animation: none; } }
</style>
