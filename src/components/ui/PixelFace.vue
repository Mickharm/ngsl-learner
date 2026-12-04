<script setup>
import { ref, onMounted, watch } from 'vue'
import { portrait } from '@/lib/pixelWorld'

/** A learner's pixel portrait: the head of their character, cut from its standing sprite. */
const props = defineProps({
  who: { type: String, default: 'him' },   // him | her | cat
  size: { type: Number, default: 44 }
})
const c = ref(null)
function draw () {
  const el = c.value
  if (!el) return
  const x = el.getContext('2d')
  x.imageSmoothingEnabled = false
  x.clearRect(0, 0, el.width, el.height)
  x.drawImage(portrait(['her', 'cat'].includes(props.who) ? props.who : 'him', 22), 0, 0)
}
onMounted(draw)
watch(() => props.who, draw)
</script>

<template>
  <span class="face" :style="{ '--sz': size + 'px' }"><canvas ref="c" width="22" height="22" aria-hidden="true" /></span>
</template>

<style scoped>
.face {
  width: var(--sz); height: var(--sz); border-radius: 50%; display: grid; place-items: center; overflow: hidden; flex-shrink: 0;
  background: radial-gradient(circle at 30% 25%, #fff, #f1e7d6);
  box-shadow: inset 0 1.5px 0 0 #fff, inset -1px -1px 0 0 rgba(192, 150, 63, 0.5), 0 0 0 0.5px var(--edge), 0 6px 12px -8px rgba(58, 46, 38, 0.5);
}
.face canvas { width: 100%; height: 100%; image-rendering: crisp-edges; image-rendering: pixelated; }
</style>
