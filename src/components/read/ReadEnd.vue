<script setup>
import StarMarks from '@/components/ui/StarMarks.vue'

/** How it went, at the end of the page that was read; the way on. What else belongs there goes in the slot. */
defineProps({
  stars: { type: Number, required: true },
  right: { type: Number, required: true },
  total: { type: Number, required: true },
  /** in the day: the way on is the next station */
  station: { type: Boolean, default: false },
  /** what the button says */
  go: { type: String, required: true }
})
defineEmits(['go'])
</script>

<template>
  <section class="re">
    <StarMarks :n="stars" :size="34" :aria-label="`${stars} 顆星`" />
    <p class="re__n zh">答對 <span class="num">{{ right }}</span>／<span class="num">{{ total }}</span></p>
    <slot />
    <button class="btn btn--primary btn--block zh" type="button" :data-act="station ? 'next-station' : 'leave'" @click="$emit('go')">{{ go }}</button>
  </section>
</template>

<style scoped>
.re { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); padding-top: var(--sp-5); border-top: 0.5px solid var(--rule-strong); text-align: center; }
.re__n { font-size: var(--step-0); color: var(--ink-2); }
.re .btn { margin-top: var(--sp-2); }
</style>
