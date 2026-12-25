<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import { speak } from '@/lib/tts'
import { sfx } from '@/lib/sfx'
import { tapsHeld } from '@/lib/tapGuard'
import { useSettings } from '@/stores/settings'

/**
 * Words into two or three piles: tap a word, tap its pile. The next word is taken up by itself, so that each costs
 * one tap; any other can be tapped instead, and when all are put away one is taken back by tapping it. Checked with
 * 檢查.
 *
 * With a sound (`say`: the spelling lessons) a word is heard as it is taken up: what is sorted is the sound.
 */
const props = defineProps({
  /** [{ text, whole?, say?, zh? }] — `whole`: how it reads once it is judged */
  cards: { type: Array, required: true },
  piles: { type: Array, required: true },       // the names
  /** the pile each belongs to; given once it is judged */
  right: { type: Array, default: null }
})
/** the pile of each card */
const emit = defineEmits(['check'])
const settings = useSettings()

const at = ref(props.cards.map(() => -1))
const up = ref(0)                                // the word taken up; -1: none left
const ready = computed(() => !at.value.includes(-1))
const closed = computed(() => !!props.right)
const inPile = p => props.cards.map((c, i) => i).filter(i => at.value[i] === p)
const spoken = computed(() => props.cards.some(c => c.say))
const zh = computed(() => props.cards[up.value]?.zh || '')

let timer = null
function say (i, wait = 0) {
  clearTimeout(timer)
  const text = props.cards[i]?.say
  if (text) timer = setTimeout(() => speak(text, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn }), wait)
}
onMounted(() => say(0, 500))
onBeforeUnmount(() => clearTimeout(timer))

function take (i) {
  if (tapsHeld()) return
  if (!closed.value) {
    if (at.value[i] >= 0) sfx('tap')
    at.value = at.value.map((p, j) => (j === i ? -1 : p))
    up.value = i
  }
  say(i)
}
function drop (p) {
  if (closed.value || tapsHeld() || up.value < 0) return
  at.value = at.value.map((x, j) => (j === up.value ? p : x))
  sfx('tap')
  up.value = at.value.indexOf(-1)
  if (up.value >= 0) say(up.value, 260)
}
function check () { if (ready.value && !closed.value && !tapsHeld()) { clearTimeout(timer); emit('check', [...at.value]) } }
const okAt = i => props.right?.[i] === at.value[i]
</script>

<template>
  <div class="sp">
    <div class="sp__bank" :class="{ 'sp__bank--done': closed }">
      <button
        v-for="(c, i) in cards" :key="i"
        class="wtile sp__word" data-opt :class="{ 'wtile--on': i === up && !closed, 'sp__word--used': at[i] >= 0 }"
        :disabled="at[i] >= 0" @click="take(i)"
      >{{ c.text }}</button>
    </div>
    <p v-if="spoken" class="sp__zh zh">
      <span>{{ zh || '\u200B' }}</span>
      <span v-if="up >= 0 && !closed" class="sp__say" @click="$refs.ear?.play()"><AudioButton ref="ear" :text="cards[up].say" size="sm" label="再聽一次" /></span>
    </p>

    <div class="sp__piles" :style="{ '--n': piles.length }">
      <!-- the pile is one large target. The words in it lie on top of it, but while another is to be put away a tap on them means the pile -->
      <div v-for="(p, k) in piles" :key="k" class="sp__pile">
        <button class="sp__drop" :data-pile="k" :disabled="closed || up < 0" :aria-label="`放到 ${p}`" @click="drop(k)" />
        <span class="sp__name" :class="{ zh: !/^[a-z＿_]+$/i.test(p) }">{{ p }}</span>
        <button
          v-for="i in inPile(k)" :key="i"
          class="wtile sp__in" :class="{ 'sp__in--through': up >= 0 && !closed, 'sp__in--ok': closed && okAt(i), 'sp__in--no': closed && !okAt(i) }"
          @click="take(i)"
        >{{ closed ? cards[i].whole || cards[i].text : cards[i].text }}</button>
      </div>
    </div>

    <button v-if="!closed" class="btn btn--primary btn--block zh" data-act="check" :disabled="!ready" @click="check">檢查</button>
  </div>
</template>

<style scoped>
.sp { display: flex; flex-direction: column; gap: var(--sp-3); width: 100%; }
.sp__bank { display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 8px; min-height: 96px; }
.sp__word { min-height: 44px; padding: 6px 14px; font-family: var(--font-word); font-size: var(--step-1); font-weight: 600; line-height: 1.2; touch-action: manipulation; }
.sp__word--used { opacity: 0.18; box-shadow: none; }
.sp__bank--done { display: none; }
.sp__zh { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; font-size: var(--step-0); color: var(--ink-2); }
/* a small speaker with a 44 pt target */
.sp__say { display: grid; place-items: center; width: 44px; height: 44px; margin: -7px 0; cursor: pointer; }

.sp__piles { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 8px; }
.sp__pile { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; min-height: 196px; padding: 10px 4px; border-radius: var(--r-control); background: var(--surface-solid); border: 1.5px dashed var(--rule-strong); }
.sp__drop { position: absolute; inset: 0; border-radius: inherit; touch-action: manipulation; }
.sp__drop:active:not(:disabled) { background: var(--pen-wash); }
.sp__name { position: relative; pointer-events: none; font-family: var(--font-word); font-size: var(--step-1); font-weight: 700; line-height: 1.3; text-align: center; }
.sp__name.zh { font-family: var(--font-zh); font-size: var(--step-0); }
.sp__in { position: relative; max-width: 100%; min-height: 38px; padding: 5px 7px; font-family: var(--font-word); font-size: var(--step-0); font-weight: 600; line-height: 1.2; animation: sp-land 0.18s ease-out; touch-action: manipulation; }
@keyframes sp-land { from { transform: translateY(-12px); opacity: 0.3; } }
.sp__in--through { pointer-events: none; }
.sp__in--ok { background: linear-gradient(var(--jade-wash), var(--jade-wash)), #FCF5E7; box-shadow: inset 0 0 0 1.5px var(--jade-edge); color: var(--jade-ink); }
.sp__in--no { background: linear-gradient(var(--redpen-wash), var(--redpen-wash)), #FCF5E7; box-shadow: inset 0 0 0 1.5px var(--rose-edge); color: var(--redpen); }
</style>
