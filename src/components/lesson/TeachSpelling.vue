<script setup>
import { computed } from 'vue'
import RuleLine from './RuleLine.vue'
import { spellingPage } from '@/lib/spellingGames'
import { useSettings } from '@/stores/settings'
import { speak } from '@/lib/tts'
import './teach.css'

/** All the words of a spelling pattern, by how the sound is written; a tap says the word. Then the ones that go against it. */
const props = defineProps({ unit: { type: String, required: true } })
const settings = useSettings()
const u = computed(() => spellingPage(props.unit))
const say = w => speak(w, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
</script>

<template>
  <article class="tch">
    <section class="card tch__card">
      <h1 class="tch__title zh"><RuleLine :text="u.title" /></h1>
      <p v-for="(r, i) in u.rule" :key="i" class="tch__p zh"><RuleLine :text="r" /></p>
    </section>

    <section v-for="g in u.groups" :key="g.pat" class="card tch__card">
      <p class="ts__pat">{{ g.label }}<span class="ts__snd">{{ g.sounds.map(s => `/${s}/`).join(' ') }}</span></p>
      <div class="ts__words"><button v-for="w in g.words" :key="w" class="wtile ts__w" @click="say(w)">{{ w }}</button></div>
    </section>

    <section v-if="u.odd?.length" class="tch__pit">
      <p class="tch__pithead zh">不照這條走的常用字</p>
      <p v-for="o in u.odd" :key="o.w" class="tch__p zh"><RuleLine :text="`\`${o.w}\`：${o.note}`" /></p>
    </section>
  </article>
</template>

<style scoped>
.ts__pat { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; }
.ts__snd { margin-left: 10px; font-size: var(--step-0); font-weight: 400; color: var(--ink-2); }
.ts__words { display: flex; flex-wrap: wrap; gap: 8px; }
.ts__w { min-height: 44px; padding: 6px 13px; font-family: var(--font-word); font-size: var(--step-0); font-weight: 600; }
</style>
