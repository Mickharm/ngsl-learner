<script setup>
import { computed } from 'vue'
import { chipsOf, markWords } from '@/lib/listenLadder'

/**
 * v9 — which of these words were said? Tapped are the ones heard; once checked, every word says what it was: heard,
 * said but missed, or not said at all. Then a tap plays it.
 */
const props = defineProps({
  clip: { type: Object, required: true },
  day: { type: Number, required: true },
  picked: { type: Array, required: true },
  checked: { type: Boolean, default: false }
})
defineEmits(['word'])

const words = computed(() => chipsOf(props.clip, props.day))
const marks = computed(() => markWords(props.clip, props.picked))
const NOTE = { found: '聽到了', missed: '有說', wrong: '沒說' }
/** found | missed | wrong | '' (not said, and not taken for said) */
const markOf = w => (!props.checked ? '' : ['found', 'missed', 'wrong'].find(k => marks.value[k].includes(w)) || '')
</script>

<template>
  <div class="cw" role="group" aria-label="聽到哪些字">
    <button
      v-for="w in words" :key="w" class="wtile cw__w" data-opt :data-word="w"
      :class="[checked ? `cw__w--${markOf(w) || 'rest'}` : { 'wtile--on': picked.includes(w) }]"
      :aria-pressed="picked.includes(w)" @click="$emit('word', w)"
    >
      <span class="cw__t">{{ w }}</span>
      <span v-if="markOf(w)" class="cw__note zh">{{ NOTE[markOf(w)] }}</span>
    </button>
  </div>
</template>

<style scoped>
.cw { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px 10px; }
.cw__w { position: relative; min-height: 48px; padding: 0 16px; font-family: var(--font-word); font-size: var(--step-1); }
/* the note sits on the edge: no word moves when it comes */
.cw__note { position: absolute; left: 50%; bottom: -9px; transform: translateX(-50%); padding: 0 7px; border-radius: 999px; font-size: var(--step--2); font-weight: 700; line-height: 18px; white-space: nowrap; background: var(--c); color: #fff; }
.cw__w--found, .cw__w--missed, .cw__w--wrong { box-shadow: inset 0 0 0 1.5px var(--e); }
.cw__w--found { --c: var(--jade); --e: var(--jade-edge); background: linear-gradient(var(--jade-wash), var(--jade-wash)), #FCF5E7; color: var(--jade-ink); }
.cw__w--missed { --c: #8A6420; --e: var(--sun-edge); background: linear-gradient(var(--sun-wash), var(--sun-wash)), #FCF5E7; }
.cw__w--wrong { --c: var(--redpen); --e: var(--rose-edge); color: var(--redpen); }
.cw__w--wrong .cw__t { text-decoration: line-through; text-decoration-thickness: 1px; }
.cw__w--rest { opacity: 0.45; }
</style>
