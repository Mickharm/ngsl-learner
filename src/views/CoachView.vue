<script setup>
import { ref, computed, onMounted } from 'vue'
import { useSession } from '@/stores/session'
import { paragraphs, periodLabel } from '@/lib/coachNote'
import SessionHeader from '@/components/SessionHeader.vue'

/**
 * v7.5 — 本期觀察, all of it: the note the coach wrote this learner for the
 * period (lib/coachNote.js), opened from the home screen's card. Opened by a
 * reload on a day not read yet (after midnight), it reads once; with no note
 * to show (none, offline) it says so quietly — never an error.
 */
const session = useSession()
const note = computed(() => session.coachNote)
const paras = computed(() => paragraphs(note.value?.body))
const looked = ref(false)
onMounted(async () => { await session.loadCoachNote(); looked.value = true })
</script>

<template>
  <div class="view">
    <SessionHeader title="本期觀察" exit-to="/" />

    <main class="shell coach">
      <article v-if="note" class="cn card">
        <p class="cn__k zh">{{ periodLabel(note.period) }}</p>
        <h1 class="cn__title section-title zh">{{ note.title }}</h1>
        <p v-for="(p, k) in paras" :key="k" class="cn__p zh">{{ p }}</p>
      </article>
      <p v-else-if="looked" class="cn__none zh">現在沒有可以看的觀察。</p>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.coach { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.cn { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-5) var(--sp-5) var(--sp-6); }
.cn__k { font-size: var(--step--1); font-weight: 600; color: var(--ink-3); }
.cn__title { line-height: 1.4; margin-top: -4px; text-wrap: balance; }
.cn__p { font-size: var(--step--1); color: var(--ink-2); line-height: 1.85; white-space: pre-line; }
.cn__none { font-size: var(--step--1); color: var(--ink-3); text-align: center; padding: var(--sp-6) 0; }
</style>
