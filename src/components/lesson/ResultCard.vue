<script setup>
import AudioButton from '@/components/AudioButton.vue'
import RuleLine from './RuleLine.vue'
import { hasRecorded } from '@/lib/audioTts'

/** How a lesson (or 主題對話) ends: one line on how it went, one thing to go home with and where it is seen. */
defineProps({
  tag: { type: String, required: true },
  title: { type: String, required: true },
  cue: { type: String, default: '記住這一條' },
  line: { type: String, default: '' },
  /** { en, zh } */
  eg: { type: Object, default: null }
})
const isWord = en => !/\s/.test(en)
</script>

<template>
  <article class="card rc">
    <span class="chip chip--violet zh rc__tag">{{ tag }}</span>
    <h1 class="rc__title zh">{{ title }}</h1>
    <slot />
    <p v-if="cue" class="rc__cue zh">{{ cue }}</p>
    <p v-if="line" class="rc__line zh"><RuleLine :text="line" /></p>
    <div v-if="eg" class="rc__eg">
      <p class="rc__en" :class="{ 'rc__en--word': isWord(eg.en) }">{{ eg.en }}</p>
      <span v-if="hasRecorded(eg.en)" class="rc__say" :class="{ 'rc__say--one': !eg.zh }" @click="$refs.ear?.play()"><AudioButton ref="ear" :text="eg.en" size="sm" /></span>
      <p v-if="eg.zh" class="rc__zh zh">{{ eg.zh }}</p>
    </div>
  </article>
</template>

<style scoped>
.rc { display: flex; flex-direction: column; padding: var(--sp-4) var(--sp-4) var(--sp-4); }
.rc__tag { align-self: flex-start; margin-bottom: 8px; }
.rc__title { font-size: var(--step-2); font-weight: 800; line-height: 1.3; }
.rc__cue { margin-top: var(--sp-4); padding-top: var(--sp-4); border-top: 1px solid var(--rule); font-size: var(--step--1); font-weight: 600; color: var(--pen); }
.rc__line { margin-top: 4px; font-size: var(--step-1); font-weight: 700; line-height: 1.55; text-wrap: pretty; }
.rc__eg { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0 var(--sp-2); margin-top: var(--sp-3); padding: 10px 12px; border-radius: var(--r-inset); background: var(--surface-2); }
.rc__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.45; }
.rc__en--word { font-size: var(--step-1); font-weight: 700; }
.rc__zh { grid-column: 1; font-size: var(--step--1); line-height: 1.5; color: var(--ink-2); }
.rc__say { grid-row: 1 / span 2; grid-column: 2; display: grid; place-items: center; width: 44px; height: 44px; margin-right: -7px; cursor: pointer; }
.rc__say--one { grid-row: 1; margin-top: -6px; margin-bottom: -6px; }
</style>
