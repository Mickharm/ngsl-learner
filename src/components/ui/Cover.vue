<script setup>
import { computed } from 'vue'
import { coverOf } from '@/lib/covers'
import PixelIcon from './PixelIcon.vue'

/** A story's or an episode's cover (v8), `size` pt square. Where there is no picture yet: a tile of paper with the small icon. */
const props = defineProps({
  id: { type: String, required: true },
  size: { type: Number, default: 64 }
})
const src = computed(() => coverOf(props.id))
</script>

<template>
  <img v-if="src" class="cover" :src="src" alt="" aria-hidden="true" draggable="false" loading="lazy" :style="{ width: size + 'px', height: size + 'px' }">
  <span v-else class="cover cover--none" aria-hidden="true" :style="{ width: size + 'px', height: size + 'px' }">
    <PixelIcon :name="id.startsWith('d') ? 'tv' : 'picturebook'" :px="size < 56 ? 1 : 1.5" />
  </span>
</template>

<style scoped>
/* a print on the paper: square, a hairline of gold, a small tea shadow */
.cover { display: block; flex-shrink: 0; border-radius: 6px; object-fit: cover; box-shadow: 0 0 0 0.75px rgba(192, 150, 63, 0.8), 0 6px 14px -8px rgba(58, 46, 38, 0.5); }
.cover--none { display: grid; place-items: center; background: url('@/assets/art/objects/washi-center.webp') 0 0 / 96px 96px, #F4E9D3; }
</style>
