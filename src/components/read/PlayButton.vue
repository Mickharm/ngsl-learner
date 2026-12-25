<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'

/** Reads the text aloud, and pauses: at the left end of the dock's line while the dock is closed. */
defineProps({ on: { type: Boolean, default: false } })
</script>

<template>
  <button class="pb" :class="{ 'pb--on': on }" type="button" data-act="play" :aria-label="on ? '暫停' : '播放'"><UiIcon :name="on ? 'pause' : 'go'" /></button>
</template>

<style scoped>
.pb { position: relative; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: var(--surface-2); color: var(--ink); transition: transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1), background 0.15s, color 0.15s; }
.pb::after { content: ''; position: absolute; inset: -2px; }
.pb:active { transform: scale(0.9); }
.pb--on { background: var(--pen-wash); color: var(--pen); }
</style>
