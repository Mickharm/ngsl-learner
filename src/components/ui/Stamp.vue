<script setup>
import { computed } from 'vue'
import Seal from '@/components/ui/Seal.vue'

/**
 * The end-of-round mark (v8: a seal, like the week's paper): the grade —
 * 甲上 / 甲 / 乙, or 閱 as on the paper, the marks a Taiwanese classroom gives — stamped in
 * vermilion, and the day's date under it in ink. Kept under its v4 name so
 * every result page picks it up.
 */
const props = defineProps({
  ratio: { type: Number, default: 1 },
  text: { type: String, default: '' },
  size: { type: Number, default: 116 },
  dated: { type: Boolean, default: true }     // false where the page already says the date (今日結算)
})
const grade = computed(() => props.text || (props.ratio >= 0.9 ? '甲上' : props.ratio >= 0.75 ? '甲' : props.ratio >= 0.55 ? '乙' : '閱'))
const date = computed(() => {
  const d = new Date()
  return `${d.getMonth() + 1}/${d.getDate()}`
})
</script>

<template>
  <span class="medal" role="img" :aria-label="`評等：${grade}`">
    <Seal :text="grade" :size="Math.round(size * 0.86)" stamp />
    <span v-if="dated" class="medal__d fig" aria-hidden="true">{{ date }}</span>
  </span>
</template>

<style scoped>
.medal { display: inline-flex; flex-direction: column; align-items: center; gap: 4px; }
.medal__d { font-size: 12px; font-weight: 600; color: var(--ink-3); letter-spacing: 0.04em; }
</style>
