<script setup>
import { speak } from '@/lib/tts'
import { glossOf } from '@/lib/game'
import { useSettings } from '@/stores/settings'

/**
 * What a set of words came to (v9): one card, read at a glance — what it was, the points, the words spelled right,
 * the words missed (a tap says one). The caller's buttons are the slot.
 */
defineProps({
  title: { type: String, required: true },
  points: { type: Number, default: 0 },
  /** words, and what to say about them: 新會拼 */
  good: { type: Array, default: () => [] },
  goodIs: { type: String, default: '' },
  missed: { type: Array, default: () => [] },
  /** how many were passed over, because their sound did not come */
  silent: { type: Number, default: 0 }
})
const settings = useSettings()
/** Two rows or three; more is a list. */
const MOST = 8
const say = w => speak(w.headword, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
</script>

<template>
  <section class="card sp">
    <div class="sp__top">
      <h1 class="sp__t zh">{{ title }}</h1>
      <p v-if="points" class="sp__plus fig" :aria-label="`${points} 分`">+{{ points }}</p>
    </div>
    <p v-if="good.length" class="sp__good"><span class="zh">{{ goodIs }}</span><b v-for="w in good.slice(0, MOST)" :key="w.id">{{ w.headword }}</b></p>
    <div v-if="missed.length" class="sp__part">
      <h2 class="sp__k zh">再看一眼</h2>
      <ul class="sp__words">
        <li v-for="w in missed.slice(0, MOST)" :key="w.id">
          <button class="sp__w" @click="say(w)"><b>{{ w.headword }}</b><span class="zh">{{ glossOf(w) }}</span></button>
        </li>
      </ul>
      <p v-if="missed.length > MOST" class="sp__k zh">另外 {{ missed.length - MOST }} 個字，過幾天會再問。</p>
    </div>
    <p v-if="silent" class="sp__k zh">有 {{ silent }} 個字的聲音沒播出來，沒有計分，改天再問。</p>
    <div class="sp__go"><slot /></div>
  </section>
</template>

<style scoped>
.sp { display: flex; flex-direction: column; gap: var(--sp-4); margin-top: 8vh; padding: var(--sp-5) var(--sp-4) var(--sp-4); }
.sp__top { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-3); padding-right: var(--sp-3); }
.sp__t { font-size: var(--step-3); font-weight: 800; line-height: 1.2; }
.sp__plus { font-size: var(--step-3); line-height: 1.2; color: var(--jade); }
.sp__k { font-size: var(--step--1); font-weight: 600; line-height: 1.5; color: var(--ink-2); }
.sp__good { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.sp__good b { font-family: var(--font-word); font-size: var(--step-1); color: var(--jade); }
.sp__part { display: flex; flex-direction: column; gap: var(--sp-2); }
.sp__words { list-style: none; display: flex; flex-wrap: wrap; gap: var(--sp-2); }
.sp__w { display: inline-flex; align-items: baseline; gap: 8px; padding: 0 14px; border-radius: 999px; line-height: 44px; background: var(--surface-2); touch-action: manipulation; }
.sp__w:active { opacity: 0.6; }
.sp__w b { font-family: var(--font-word); font-size: var(--step-0); }
.sp__w span { font-size: var(--step--1); color: var(--ink-2); }
.sp__go { display: flex; flex-direction: column; gap: var(--sp-3); }
</style>
