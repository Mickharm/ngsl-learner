<script setup>
import { ref, onMounted, watch } from 'vue'
import { iconCanvas } from '@/lib/pixelWorld'

/** A pixel icon from the scene's own set (tools/pixel/chars.js › ICONS), drawn `scale`× unsmoothed. */
const props = defineProps({
  name: { type: String, required: true },
  scale: { type: Number, default: 2 }
})
const host = ref(null)
function draw () {
  if (!host.value) return
  const img = iconCanvas(props.name)
  img.style.width = `${img.width * props.scale}px`
  img.style.height = `${img.height * props.scale}px`
  img.style.imageRendering = 'pixelated'
  img.style.display = 'block'
  host.value.replaceChildren(img)
}
onMounted(draw)
watch(() => [props.name, props.scale], draw)
</script>

<template><i ref="host" class="pxi" aria-hidden="true" /></template>

<style scoped>
.pxi { display: inline-grid; place-items: center; flex-shrink: 0; }
</style>
