<script setup>
import { computed } from 'vue'
import him from '@/assets/art/avatars/him.png'
import her from '@/assets/art/avatars/her.png'
import cat from '@/assets/art/avatars/cat.png'

/**
 * A learner's portrait (頭像, v8): head and shoulders, 29×37 art pixels at
 * 1.5 pt each, standing on the bottom of a paper disc that is drawn in CSS.
 */
const props = defineProps({
  who: { type: String, default: 'him' },   // him | her | cat
  size: { type: Number, default: 64 }
})
const src = computed(() => ({ him, her, cat })[props.who] || him)
</script>

<template>
  <span class="face" :style="{ '--sz': size + 'px' }"><img :src="src" alt="" aria-hidden="true" draggable="false"></span>
</template>

<style scoped>
.face {
  position: relative; width: var(--sz); height: var(--sz); border-radius: 50%; overflow: hidden; flex-shrink: 0;
  background: radial-gradient(circle at 34% 28%, #FFFDF8, #EFE4CF 78%);
  box-shadow: inset 0 1.5px 0 0 #fff, inset 0 0 0 1px rgba(192, 150, 63, 0.55), 0 6px 12px -8px rgba(58, 46, 38, 0.5);
}
/* 1 art px = 1.5 pt: 43.5 × 55.5 pt, shoulders on the bottom of the disc */
.face img { position: absolute; left: 50%; bottom: 0; width: 43.5px; height: 55.5px; transform: translateX(-50%); image-rendering: crisp-edges; image-rendering: pixelated; }
</style>
