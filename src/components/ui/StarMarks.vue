<script setup>
import star from '@/assets/art/objects/mark-star.webp'

/**
 * Stars earned (v8.0): the painting's vermilion star stamp, laid on like ink
 * (multiply), one per star; the ones not yet earned are the same stamp, faint
 * and grey. The text (★ and ☆) is there for a screen reader and for the robot,
 * not for the eye.
 */
const props = defineProps({
  n: { type: Number, default: 0 },
  of: { type: Number, default: 3 },
  size: { type: Number, default: 14 }      // pt, the stamp's width
})
</script>

<template>
  <span class="stars" :style="{ '--s': size + 'px' }">
    <img v-for="i in props.of" :key="i" class="stars__s" :class="{ 'stars__s--off': i > props.n }" :src="star" alt="" aria-hidden="true" draggable="false">
    <span class="stars__t">{{ '★'.repeat(props.n) + '☆'.repeat(Math.max(0, props.of - props.n)) }}</span>
  </span>
</template>

<style scoped>
.stars { position: relative; display: inline-flex; align-items: center; gap: calc(var(--s) * 0.18); line-height: 1; }
.stars__s { width: var(--s); height: auto; aspect-ratio: 96 / 90; mix-blend-mode: multiply; }
.stars__s--off { filter: grayscale(1); opacity: 0.22; }
.stars__t { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
