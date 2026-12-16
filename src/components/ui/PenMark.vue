<script setup>
import circle from '@/assets/art/objects/mark-circle.webp'
import cross from '@/assets/art/objects/mark-cross.webp'

/**
 * The verdict mark (v8): a teacher's red brush circle for right, a red brush
 * cross for wrong, laid on like ink (multiply). Shape carries the meaning, so
 * it reads without relying on colour.
 */
defineProps({
  kind: { type: String, default: 'right' },   // right | wrong
  size: { type: Number, default: 40 }
})
</script>

<template>
  <img class="pm" :class="`pm--${kind}`" :src="kind === 'right' ? circle : cross" :style="{ width: size + 'px', height: size + 'px' }" alt="" aria-hidden="true" draggable="false">
</template>

<style scoped>
.pm { flex-shrink: 0; object-fit: contain; mix-blend-mode: multiply; animation: pm-in 0.38s cubic-bezier(0.3, 1.4, 0.5, 1) both; }
@keyframes pm-in { 0% { transform: scale(1.4) rotate(-8deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .pm { animation: none; } }
</style>
