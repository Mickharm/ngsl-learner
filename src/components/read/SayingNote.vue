<script setup>
import { curly } from '@/lib/reading'
import AudioButton from '@/components/AudioButton.vue'
import PopFrame from '@/components/ui/PopFrame.vue'

/** An everyday saying of an episode: what it means and when it is said, beside the place where it was tapped. */
defineProps({
  saying: { type: Object, default: null },
  rect: { type: Object, default: null }
})
defineEmits(['close'])
</script>

<template>
  <PopFrame :open="!!saying" :rect="rect" :head="saying?.en" voice="normal" @close="$emit('close')">
    <p class="sy__zh zh">{{ saying.zh }}</p>
    <p class="sy__use zh">{{ saying.use_zh }}</p>
    <div class="sy__ex">
      <p class="sy__en">{{ curly(saying.ex) }}</p>
      <AudioButton :text="saying.ex" voice="normal" size="sm" />
      <p class="sy__exzh zh">{{ saying.ex_zh }}</p>
    </div>
  </PopFrame>
</template>

<style scoped>
.sy__zh { font-size: var(--step-0); font-weight: 600; line-height: 1.5; }
.sy__use { font-size: var(--step--1); color: var(--ink-2); line-height: 1.65; }
.sy__ex { display: grid; grid-template-columns: 1fr auto; gap: 2px var(--sp-2); padding: var(--sp-2) var(--sp-3); border-radius: var(--radius-sm); background: var(--surface-2); }
.sy__en { min-width: 0; font-family: var(--font-word); font-size: 0.9375rem; line-height: 1.5; }
.sy__exzh { grid-column: 1 / -1; font-size: 0.8125rem; color: var(--ink-2); line-height: 1.5; }
</style>
