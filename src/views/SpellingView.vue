<script setup>
import { useRoute } from 'vue-router'
import { useSpelling } from '@/stores/spelling'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useSettings } from '@/stores/settings'
import { spellingSource } from '@/lib/spellingGames'
import { loadSpell } from '@/lib/spell'
import { speak } from '@/lib/tts'
import LessonScreen from '@/components/lesson/LessonScreen.vue'
import TeachSpelling from '@/components/lesson/TeachSpelling.vue'
import SpellingGame from '@/components/lesson/SpellingGame.vue'
import UiIcon from '@/components/ui/UiIcon.vue'

/** 拼字規律 (components/lesson/LessonScreen.vue). ?phase=1: today's lesson · ?unit=sp04: that unit, as practice. */
const route = useRoute()
const spelling = useSpelling()
const words = useWords()
const progress = useProgress()
const settings = useSettings()

/** Words the learner has met come first. (`lookup` knows the forms of a word, too.) */
const source = spellingSource({ met: w => progress.cards.has(words.lookup(w)), zhOf: words.zhOf })
const say = w => speak(w, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
// the sound chunks: a word built wrong is built again from them
loadSpell().catch(() => {})
</script>

<template>
  <LessonScreen :key="route.fullPath" type="spelling" :store="spelling" :source="source" :game="SpellingGame">
    <template #words="{ card }">
      <div class="sv">
        <button v-for="x in card.words" :key="x.w" class="sv__row" :aria-label="`聽 ${x.w}`" @click="say(x.w)">
          <span class="sv__w"><template v-for="(p, i) in x.parts" :key="i"><span v-if="i" class="sv__on">{{ x.pat[1] === '_' ? x.pat[(i - 1) * 2] : x.pat }}</span>{{ p }}</template></span>
          <span class="sv__zh zh">{{ x.zh }}</span>
          <UiIcon name="speakerWaves" tight class="sv__ear" />
        </button>
      </div>
    </template>
    <template #more="{ unit }"><TeachSpelling :unit="unit" /></template>
  </LessonScreen>
</template>

<style scoped>
.sv { display: flex; flex-direction: column; margin-top: 10px; padding: 4px 12px; border-radius: var(--r-inset); background: var(--surface-2); }
.sv__row { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--sp-3); min-height: 48px; text-align: left; }
.sv__row + .sv__row { border-top: 1px solid var(--rule); }
.sv__w { font-family: var(--font-word); font-size: var(--step-1); font-weight: 700; }
.sv__on { color: var(--pen); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
.sv__zh { font-size: var(--step--1); color: var(--ink-2); }
.sv__ear { color: var(--ink-2); }
</style>
