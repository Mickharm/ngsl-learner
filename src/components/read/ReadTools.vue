<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'

/** What stands at the end of a paragraph or a bubble (v9): hear it, see its Chinese. Quiet, and always in the same place. */
defineProps({
  on: { type: Boolean, default: false },    // it is being read aloud
  zh: { type: Boolean, default: false },    // its Chinese is on show
  /** false: no Chinese now (the sentence to find is told in Chinese); its place stays, so that no line moves */
  hasZh: { type: Boolean, default: true },
  what: { type: String, default: '這一段' }
})
defineEmits(['say', 'zh'])
</script>

<template>
  <span class="rt">
    <button class="rt__b" :class="{ 'rt__b--on': on }" type="button" data-act="say" :aria-label="on ? '停止' : `播放${what}`" @click.stop="$emit('say')">
      <UiIcon :name="on ? 'pause' : 'speakerWaves'" tight />
    </button>
    <button class="rt__b rt__zh zh" :class="{ 'rt__b--on': zh }" type="button" data-act="zh" :style="{ visibility: hasZh ? null : 'hidden' }" :aria-pressed="zh" :aria-label="`${what}的中文`" @click.stop="$emit('zh')">中</button>
  </span>
</template>

<style scoped>
.rt { display: inline-flex; gap: 4px; }
.rt__b { position: relative; width: 36px; height: 30px; display: grid; place-items: center; border-radius: 9px; color: var(--ink-2); transition: background 0.15s, color 0.15s; }
/* a finger's width around the small glyph */
.rt__b::after { content: ''; position: absolute; inset: -7px -2px; }
.rt__b:first-child::after { left: -8px; }
.rt__b:last-child::after { right: -8px; }
.rt__b:active { background: var(--surface-2); }
.rt__b--on { background: var(--pen-wash); color: var(--pen); }
.rt__zh { font-size: 1rem; font-weight: 600; line-height: 1; }
</style>
