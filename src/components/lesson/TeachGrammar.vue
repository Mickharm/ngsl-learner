<script setup>
import { computed } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import TenseTimeline from '@/components/grammar/TenseTimeline.vue'
import SentenceSlots from '@/components/grammar/SentenceSlots.vue'
import RuleLine from './RuleLine.vue'
import STUDIO, { TENSES } from '@/data/grammar-studio'
import { GRAMMAR_BY_ID } from '@/data/grammar'
import { inlineMd } from '@/lib/format'
import { hasRecorded } from '@/lib/audioTts'
import './teach.css'

/** The whole explanation of a grammar point: what lessons opened with until v8. */
const props = defineProps({ unit: { type: String, required: true } })
const point = computed(() => GRAMMAR_BY_ID[props.unit])
const studio = computed(() => STUDIO[props.unit] || {})
const spoken = s => s.replace(/^✗\s*/, '').replace(/\(.*?\)/g, '').trim()
</script>

<template>
  <article class="tch">
    <section class="card tch__card">
      <h1 class="tch__title zh"><RuleLine :text="point.title" /></h1>
      <p class="tg__pattern">{{ point.pattern }}</p>
      <div v-if="studio.model" class="tg__model">
        <template v-if="studio.model.kind === 'timeline'">
          <TenseTimeline :tense="studio.model.tense" />
          <p class="tch__zh zh"><b>{{ TENSES[studio.model.tense].label }}</b>：{{ TENSES[studio.model.tense].hint }}</p>
        </template>
        <SentenceSlots v-else :slots="studio.model.slots" />
      </div>
      <p class="tch__p zh">{{ point.summary }}</p>
    </section>

    <section v-if="studio.discover" class="card tch__card">
      <div v-for="s in studio.discover.shown" :key="s" class="tch__row">
        <p class="tch__en">{{ s }}</p>
        <AudioButton v-if="hasRecorded(spoken(s))" :text="spoken(s)" size="sm" />
      </div>
      <p class="tch__q zh">{{ studio.discover.q }}</p>
      <p class="tch__p zh">{{ studio.discover.why }}</p>
    </section>

    <section class="card tch__card">
      <p v-for="(p, i) in point.explain" :key="i" class="tch__p zh" v-html="inlineMd(p)" />
    </section>

    <section class="card tch__card">
      <p class="eyebrow">例句</p>
      <div v-for="ex in point.examples" :key="ex.en" class="tch__item">
        <div class="tch__row"><p class="tch__en">{{ ex.en }}</p><AudioButton v-if="hasRecorded(ex.en)" :text="ex.en" size="sm" /></div>
        <p class="tch__zh zh">{{ ex.zh }}</p>
        <p v-if="ex.note" class="tch__zh zh">{{ ex.note }}</p>
      </div>
    </section>

    <section class="tch__pit">
      <p class="tch__pithead zh">最常錯的地方</p>
      <p v-for="(p, i) in point.pitfalls" :key="i" class="tch__p zh" v-html="inlineMd(p)" />
    </section>
  </article>
</template>

<style scoped>
.tg__pattern { align-self: flex-start; padding: var(--sp-2) var(--sp-3); border-radius: var(--radius); background: var(--jade-wash); font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; color: var(--jade-ink); }
.tg__model { display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); padding: var(--sp-2) 0; }
</style>
