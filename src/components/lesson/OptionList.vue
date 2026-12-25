<script setup>
import { computed } from 'vue'

/**
 * Two to four answers, one tap. Short ones stand side by side, long ones one under another; the size of a thumb
 * either way. `done` marks them (a paper never does that).
 */
const props = defineProps({
  options: { type: Array, required: true },
  answer: { type: Number, required: true },
  picked: { type: Number, default: -1 },
  done: { type: Boolean, default: false },
  /** the letters of a sound: large */
  letters: { type: Boolean, default: false }
})
defineEmits(['pick'])

/** About how wide a text is, in its own font size. */
const wide = t => { let n = 0; for (const c of String(t)) n += /[\u2E80-\u9FFF\uFF00-\uFFEF]/.test(c) ? 1 : /[ .,'’ijl]/.test(c) ? 0.32 : /[mwMW]/.test(c) ? 0.86 : 0.58; return n }
const isEn = t => /[A-Za-z]/.test(t) && !/[\u4E00-\u9FFF]/.test(t)
/** On the narrowest screen a row is 343 pt: what fits in a third, in a half of it, in 20 pt type (letters: 28 pt). */
const cols = computed(() => {
  const n = props.options.length
  const w = Math.max(...props.options.map(wide)) * (props.letters ? 1.4 : 1)
  if (n < 4) return w <= (n === 3 ? 4.2 : 7) ? n : 1
  return w <= 2.4 ? 4 : w <= 6.8 ? 2 : 1
})
</script>

<template>
  <div class="ol" role="group" :style="{ '--cols': cols }">
    <button
      v-for="(o, i) in options" :key="o"
      class="opt ol__o" data-opt
      :class="{
        'ol__o--en': isEn(o), 'ol__o--letters': letters, 'ol__o--row': cols === 1,
        'opt--sel': !done && picked === i, 'opt--right': done && i === answer, 'opt--wrong': done && picked === i && i !== answer, 'opt--mute': done && picked !== i && i !== answer
      }"
      :disabled="done || picked >= 0"
      @click="$emit('pick', i)"
    >{{ o }}</button>
  </div>
</template>

<style scoped>
.ol { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 10px; }
.ol__o { min-height: 58px; padding: 8px 10px; font-family: var(--font-zh); font-size: var(--step-0); font-weight: 600; line-height: 1.35; text-align: center; text-wrap: balance; touch-action: manipulation; }
.ol__o--en { font-family: var(--font-word); font-size: var(--step-1); }
.ol__o--row { padding: 10px 18px; }
.ol__o--letters { min-height: 72px; font-size: 1.75rem; font-weight: 700; }
.opt--right { animation: pop-in 0.25s; }
.opt--wrong { animation: shake 0.3s; }
</style>
