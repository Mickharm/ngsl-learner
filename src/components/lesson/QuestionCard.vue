<script setup>
/** The paper a lesson question stands on: what is asked in small type, what it is about in large type. */
defineProps({ ask: { type: String, default: '' } })
</script>

<template>
  <div class="card qc">
    <slot />
    <p v-if="ask" class="qc__ask zh">{{ ask }}</p>
  </div>
</template>

<style scoped>
.qc { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); min-height: 148px; padding: var(--sp-5) var(--sp-4) var(--sp-4); text-align: center; }
.qc__ask { font-size: var(--step--1); font-weight: 600; color: var(--pen); line-height: 1.5; text-wrap: balance; }
/* for what the games put here */
.qc :deep(.qc__en) { font-family: var(--font-word); font-size: var(--step-2); line-height: 1.45; text-wrap: pretty; }
.qc :deep(.qc__big) { font-family: var(--font-zh); font-size: var(--step-2); font-weight: 700; line-height: 1.4; text-wrap: balance; }
.qc :deep(.qc__zh) { font-family: var(--font-zh); font-size: var(--step-0); line-height: 1.5; color: var(--ink-2); text-wrap: balance; }
.qc :deep(.qc__veil) { visibility: hidden; }
</style>
