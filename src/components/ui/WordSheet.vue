<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import WordCard from '@/components/WordCard.vue'
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * A word's whole card over the page (v9): a list says the word and its meaning, a tap on it opens this, and closing
 * it leaves the list where it was. Closed by ✕, by a tap beside the card, or Esc.
 */
defineProps({ word: { type: Object, required: true } })
const emit = defineEmits(['close'])
const closeBtn = ref(null)
const onKey = e => { if (e.key === 'Escape') emit('close') }
// (the page stays where it is: the list's row takes the focus back)
const from = typeof document === 'undefined' ? null : document.activeElement
onMounted(() => { window.addEventListener('keydown', onKey); closeBtn.value?.focus({ preventScroll: true }) })
onUnmounted(() => { window.removeEventListener('keydown', onKey); from?.focus?.({ preventScroll: true }) })
</script>

<template>
  <div class="wsheet" role="dialog" aria-modal="true" :aria-label="word.headword" @click.self="emit('close')">
    <div class="wsheet__in">
      <button ref="closeBtn" class="wsheet__x" aria-label="關閉" @click="emit('close')"><UiIcon name="close" /></button>
      <WordCard :word="word" revealed />
    </div>
  </div>
</template>

<style scoped>
/* over everything, the characters' strip and the tab bar too; a card taller than the screen scrolls in here */
.wsheet {
  position: fixed; inset: 0; z-index: 300; display: flex; align-items: flex-end; justify-content: center;
  padding: calc(env(safe-area-inset-top) + 60px) var(--sp-4) calc(env(safe-area-inset-bottom) + 28px);
  background: rgba(32, 24, 18, 0.5); overflow-y: auto; overscroll-behavior: contain;
}
.wsheet__in { position: relative; width: 100%; max-width: 520px; margin: auto 0; }
/* 34 to the eye, 48 to the finger */
.wsheet__x { position: absolute; top: -49px; right: -7px; z-index: 1; width: 48px; height: 48px; display: grid; place-items: center; color: var(--ink-2); isolation: isolate; }
.wsheet__x::before { content: ''; position: absolute; z-index: -1; inset: 7px; border-radius: 50%; background: var(--surface-solid); box-shadow: var(--shadow-2); }
</style>
