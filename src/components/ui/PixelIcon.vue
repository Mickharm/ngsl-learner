<script setup>
import { computed } from 'vue'

/**
 * A pixel icon from the lesson set (課表圖示, v8): 19×19 art pixels, each
 * shown at 1.5 pt like every other pixel in the app, unsmoothed. Named by
 * what it shows; the timetable maps its periods onto these by meaning.
 */
const FILES = import.meta.glob('@/assets/art/icons/lesson-*.png', { eager: true, import: 'default' })
const NAMES = {
  drawer: '01',      // checking old words — a wooden drawer of index cards
  cards: '02',       // review — fanned word cards with a tick
  sprout: '03',      // new words — a sprout in a pot
  puzzle: '04',      // word parts — two puzzle pieces
  brush: '05',       // grammar — a brush on an inkstone
  book: '06',        // basics — a thick book with a red ribbon
  talk: '07',        // conversation — two speech bubbles
  picturebook: '08', // story time — an open picture book
  tv: '09',          // the series — a retro TV
  kendama: '10',     // game time
  headphones: '11',  // listening
  scroll: '12',      // day summary — a scroll tied with a red cord
  seal: '13',        // weekly paper — a seal stamp on paper
  notebook: '14',    // mistake notebook — a notebook with a red pencil
  radio: '15',       // song of the week — a vintage radio
  medal: '16'        // level up — a gold medal
}
const props = defineProps({
  name: { type: String, required: true },
  px: { type: Number, default: 1.5 }        // pt per art pixel
})
const src = computed(() => {
  const n = NAMES[props.name] || NAMES.book
  return Object.entries(FILES).find(([p]) => p.endsWith(`lesson-${n}.png`))?.[1]
})
</script>

<template><img class="pxi" :src="src" alt="" aria-hidden="true" :style="{ width: 19 * px + 'px', height: 19 * px + 'px' }" draggable="false"></template>

<style scoped>
.pxi { display: block; flex-shrink: 0; image-rendering: crisp-edges; image-rendering: pixelated; }
</style>
