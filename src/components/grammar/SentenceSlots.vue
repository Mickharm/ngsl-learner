<script setup>
import { ROLES } from '@/data/grammar-studio'

/** A sentence pattern as coloured slots: [主詞][動詞][受詞]. */
defineProps({
  slots: { type: Array, required: true }        // [[role, label]]
})
</script>

<template>
  <div class="slots">
    <div
      v-for="([role, label], i) in slots" :key="i"
      class="slot" :class="`role--${role}`"
    >
      <span class="slot__role zh">{{ ROLES[role]?.label || role }}</span>
      <span class="slot__body">{{ label }}</span>
    </div>
  </div>
</template>

<style scoped>
.slots { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.slot {
  display: flex; flex-direction: column; align-items: center;
  min-width: 70px; padding: 6px 10px 8px;
  border-radius: 10px;
  border: 2px solid var(--rc);
  background: var(--rw);
}
.slot__role { font-size: var(--step--2); color: var(--rc); font-weight: 700; letter-spacing: 0.04em; }
.slot__body { font-size: var(--step--1); color: var(--ink-2); margin-top: 2px; white-space: nowrap; }
</style>
