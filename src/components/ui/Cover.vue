<script setup>
import { computed } from 'vue'
import { coverOf } from '@/lib/covers'

/** A story's or an episode's cover (v8), `size` pt square; the old emoji where there is no picture yet. */
const props = defineProps({
  id: { type: String, required: true },
  emoji: { type: String, default: '' },
  size: { type: Number, default: 64 }
})
const src = computed(() => coverOf(props.id))
</script>

<template>
  <img v-if="src" class="cover" :src="src" alt="" aria-hidden="true" draggable="false" loading="lazy" :style="{ width: size + 'px', height: size + 'px' }">
  <span v-else class="cover cover--emoji" aria-hidden="true" :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.6 + 'px' }">{{ emoji }}</span>
</template>

<style scoped>
/* a print on the paper: square, a hairline of gold, a small tea shadow */
.cover { display: block; flex-shrink: 0; border-radius: 6px; object-fit: cover; box-shadow: 0 0 0 0.75px rgba(192, 150, 63, 0.8), 0 6px 14px -8px rgba(58, 46, 38, 0.5); }
.cover--emoji { display: grid; place-items: center; line-height: 1; box-shadow: none; }
</style>
