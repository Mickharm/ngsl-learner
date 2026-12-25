<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useWords } from '@/stores/words'

/**
 * In the place of a page that is about words, until the words are there. Their Chinese and examples come with the app
 * in one file (data/words.seed.json, 2 MB) and stay on the device; a first start may get to a page before them, or
 * without a connection. No page may go on without them: a question would have no answers to choose from.
 */
const props = defineProps({
  /** The words the page needs; empty: it does not know them yet. Left out: the page only needs the dictionary. */
  ids: { type: Array, default: null }
})
const emit = defineEmits(['ready'])

const words = useWords()
const ready = computed(() => (props.ids ? props.ids.length > 0 && !words.missing(props.ids).length : words.enriched.size > 0))
const failed = ref(false)

async function load () {
  failed.value = false
  await words.ensureEnriched()
  failed.value = !words.enriched.size
}
/** Some browsers remember that a file could not be had and do not ask for it again; a new page does. */
async function again () {
  await load()
  if (failed.value && navigator.onLine) location.reload()
}
onMounted(() => {
  load()
  watch(ready, v => { if (v) emit('ready') }, { immediate: true })
})
</script>

<template>
  <slot v-if="ready" />

  <main v-else-if="failed" class="shell gate">
    <h2 class="gate__title zh">連不上網路</h2>
    <p class="gate__desc zh">單字的中文還沒下載下來。</p>
    <button class="btn btn--primary btn--block zh" @click="again">再試一次</button>
  </main>

  <main v-else class="shell gate gate--wait">
    <div class="gate__spinner" aria-hidden="true"><span /><span /><span /></div>
    <h2 class="gate__title zh">準備中</h2>
    <p class="gate__desc zh">正在載入單字，一下子就好。</p>
  </main>
</template>

<style scoped>
.gate { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); text-align: center; min-height: 60dvh; }
.gate__title { font-size: var(--step-1); font-weight: 700; }
.gate__desc { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.7; margin-bottom: var(--sp-2); }
/* most of the time it is over before it is seen: nothing for the first third of a second */
.gate--wait { animation: gate-in 0.2s 0.35s both; }
@keyframes gate-in { from { opacity: 0; } }

.gate__spinner { display: flex; gap: 6px; }
.gate__spinner span { width: 8px; height: 8px; border-radius: 50%; background: var(--jade); animation: bounce 1.1s ease-in-out infinite; }
.gate__spinner span:nth-child(2) { animation-delay: 0.14s; }
.gate__spinner span:nth-child(3) { animation-delay: 0.28s; }
@keyframes bounce {
  0%, 70%, 100% { transform: translateY(0); opacity: 0.4; }
  35% { transform: translateY(-7px); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) { .gate__spinner span { animation: none; opacity: 0.7; } }
</style>
