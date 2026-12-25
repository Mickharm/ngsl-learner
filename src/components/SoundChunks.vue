<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import { loadSpell, spellOf, chunkStarts } from '@/lib/spell'
import { speak, speakPart } from '@/lib/tts'
import { tempoFor } from '@/lib/audioTts'
import { useSettings } from '@/stores/settings'

/**
 * A word as its sound chunks (v9): to · night, n · igh · t. A tap on a chunk
 * plays that stretch of the word's recording; the speaker plays the whole word
 * and each chunk lights up as it sounds, so that the eye sees which letters
 * are being said.
 *
 * The chunks look like the tiles the word is built from later (ChunkBuild).
 * The hard one lies on the highlighter; `why` prints its one line under it.
 * Until the data is here, and for a word that has none, the word is one tile.
 *
 * It takes the width it is given and makes the letters fit in one row.
 */
const props = defineProps({
  word: { type: String, required: true },
  size: { type: String, default: 'md' },          // sm | md | lg
  /** a chunk to light up from outside; -1: none */
  active: { type: Number, default: -1 },
  /** mark the hard chunk */
  tricky: { type: Boolean, default: true },
  /** print the line that says why it is hard */
  why: { type: Boolean, default: false }
})
const settings = useSettings()

const spell = ref(null)
const lit = ref(-1)          // the chunk that is sounding
const saying = ref(false)    // the whole word is
const tiles = computed(() => spell.value?.chunks || [{ text: props.word, ipa: '' }])
const loading = ref(false)
let run = 0; let timers = []

async function find () {
  dark()
  spell.value = spellOf(props.word)
  if (spell.value) return
  const word = props.word
  loading.value = true
  await loadSpell().catch(() => {})     // no network and not on the device yet: the word stays whole
  if (word === props.word) { spell.value = spellOf(word); loading.value = false }
}
watch(() => props.word, find, { immediate: true })

/** Nothing sounds any more, or something else is about to. */
function dark () {
  run++
  timers.forEach(clearTimeout); timers = []
  lit.value = -1; saying.value = false
}
const how = () => ({ rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })

async function playChunk (i) {
  const c = spell.value?.chunks[i]
  if (!c) return playWord()
  dark()
  const mine = run
  lit.value = i
  await speakPart(props.word, c.from, c.to, how())
  if (mine === run) dark()
}

async function playWord () {
  dark()
  const mine = run
  saying.value = true
  const slow = tempoFor(settings.state.ttsRate)      // a slowed recording reaches its chunks later
  await speak(props.word, {
    ...how(),
    onStart: () => {
      if (mine !== run) return
      chunkStarts(props.word).forEach((at, i) => timers.push(setTimeout(() => { lit.value = i }, at * 1000 / slow)))
    }
  })
  if (mine === run) dark()
}
onBeforeUnmount(dark)

const label = (c, i) => `${c.text}${c.ipa ? `，念 /${c.ipa}/` : ''}${props.tricky && i === spell.value?.tricky ? '，這一段要記住' : ''}`
defineExpose({ playWord, playChunk })
</script>

<template>
  <div class="sc" :class="`sc--${size}`" :style="{ '--n': tiles.length, '--len': word.length }">
    <div class="sc__row">
      <!-- a small speaker with a 44 pt target; the tap is taken here, because the chunks light up with the sound -->
      <span class="sc__say" :class="{ 'sc__say--on': saying }" @click.capture.stop="playWord"><AudioButton :text="word" size="sm" /></span>
      <button
        v-for="(c, i) in tiles" :key="i" type="button"
        class="wtile sc__chunk"
        :class="{ 'sc__chunk--tricky': tricky && i === spell?.tricky, 'wtile--on': i === lit || i === active }"
        :aria-label="label(c, i)"
        @click.stop="playChunk(i)"
      >{{ c.text }}</button>
    </div>
    <p v-if="why && (loading || spell?.why)" class="sc__why zh">{{ spell?.why }}</p>
  </div>
</template>

<style scoped>
.sc { container-type: inline-size; width: 100%; --most: 24px; --pad: 11px; --h: 46px; }
.sc--sm { --most: 20px; --pad: 9px; --h: 40px; }
.sc--lg { --most: 34px; --pad: 13px; --h: 56px; }

.sc__row { display: flex; align-items: center; justify-content: center; gap: 4px; --room: calc(100cqi - 44px - var(--n) * 4px); }
.sc__say { display: grid; place-items: center; flex: none; width: 44px; height: 44px; margin-left: -7px; cursor: pointer; }
.sc__say--on :deep(.audio) { color: var(--pen); background: rgba(235, 240, 247, 0.85); }

/* one row, whatever the word: the letters as large as the room allows, a lone letter still wide enough for a finger */
.sc__chunk {
  position: relative; flex: none; display: grid; place-items: center;
  height: var(--h); min-width: min(42px, calc(var(--room) / var(--n) * 0.88)); padding: 0 min(var(--pad), calc(var(--room) / var(--n) / 7));
  font-family: var(--font-word); font-weight: 700; line-height: 1;
  font-size: clamp(14px, calc((var(--room) - var(--n) * 2 * min(var(--pad), calc(var(--room) / var(--n) / 7))) / (var(--len) * 0.6)), var(--most));
  touch-action: manipulation;
}
.sc__chunk::after { content: ''; position: absolute; inset: -4px -2px; }     /* the gaps belong to the tiles beside them */
.sc__chunk--tricky { background: linear-gradient(var(--sun-wash), var(--sun-wash)), #FCF5E7; box-shadow: inset 0 0 0 1.5px var(--sun); }
.sc__chunk.wtile--on { background: linear-gradient(var(--pen-wash), var(--pen-wash)), #FCF5E7; box-shadow: inset 0 0 0 1.5px var(--pen); color: var(--pen); }

.sc__why { margin-top: var(--sp-2); min-height: 1.5em; text-align: center; font-size: var(--step--1); line-height: 1.5; color: var(--ink-2); text-wrap: balance; }
</style>
