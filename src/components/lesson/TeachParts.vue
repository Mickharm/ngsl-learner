<script setup>
import { computed } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import RuleLine from './RuleLine.vue'
import WordParts from './WordParts.vue'
import { UNIT_BY_ID, PARTS, EXAMPLES } from '@/data/morphology'
import { POS_ZH } from '@/lib/partsGames'
import { hasRecorded } from '@/lib/audioTts'
import './teach.css'

/** The parts of a unit one by one, each with its words, then the notes on spelling and the words that only look like it. */
const props = defineProps({ unit: { type: String, required: true } })
const u = computed(() => UNIT_BY_ID[props.unit])
const tilesOf = new Map(EXAMPLES.map(e => [e.w, e.tiles]))

const uses = (spec, id) => spec.split('+').some(t => t === id || t.endsWith('=' + id))
const parts = computed(() => {
  const { parts, ex } = u.value
  if (!parts.length) return [{ id: '', zh: '各自的意思加起來', label: '兩個字', examples: ex.slice(0, 6) }]
  // the ways a part is also written (im- il- ir- of in-) stand on its card, not as four parts that all mean 不
  return parts.filter(id => !parts.includes(PARTS[id].of)).map(id => {
    const variants = parts.filter(v => PARTS[v].of === id)
    const own = ex.filter(([, spec]) => uses(spec, id)).slice(0, 3)
    const more = variants.map(v => ex.find(([, spec]) => uses(spec, v))).filter(Boolean)
    return { id, ...PARTS[id], variants: variants.map(v => PARTS[v].label), examples: [...own, ...more] }
  }).filter(p => p.examples.length)
})
</script>

<template>
  <article class="tch">
    <section class="card tch__card">
      <h1 class="tch__title zh"><RuleLine :text="u.title" /></h1>
      <p class="tch__p zh">{{ u.hook }}</p>
    </section>

    <section v-for="p in parts" :key="p.id" class="card tch__card">
      <div class="tp__head">
        <span v-if="p.id" class="lt tp__lt" :class="`lt--${p.kind}`">{{ p.label }}</span>
        <span class="tp__zh zh">{{ p.zh }}</span>
        <span v-if="p.pos" class="chip chip--plain zh">變{{ POS_ZH[p.pos] }}</span>
      </div>
      <p v-if="p.variants?.length" class="tch__zh zh">也寫成 {{ p.variants.join('、') }}</p>
      <p v-if="p.more" class="tch__zh zh">{{ p.more }}</p>
      <div v-for="[w, , zh] in p.examples" :key="w" class="tp__ex">
        <WordParts class="tp__tiles" :tiles="tilesOf.get(w)" />
        <span class="tp__w">{{ w }}</span>
        <span class="tp__wzh zh">{{ zh }}</span>
        <AudioButton v-if="hasRecorded(w)" :text="w" size="sm" />
      </div>
    </section>

    <section v-if="u.rules?.length" class="card tch__card">
      <p class="eyebrow">拼字</p>
      <p v-for="r in u.rules" :key="r" class="tch__p zh">{{ r }}</p>
    </section>
    <section v-if="u.traps?.length" class="tch__pit">
      <p class="tch__pithead zh">看起來像，其實不是</p>
      <p v-for="t in u.traps" :key="t[0]" class="tch__p zh">{{ t[1] }}</p>
    </section>
  </article>
</template>

<style scoped>
.tp__head { display: flex; align-items: center; flex-wrap: wrap; gap: var(--sp-3); }
.tp__lt { font-size: var(--step-2); }
.tp__zh { font-size: var(--step-1); font-weight: 700; }
.tp__ex { display: grid; grid-template-columns: auto auto 1fr auto; align-items: center; gap: 2px 10px; min-height: 40px; }
.tp__tiles { grid-column: 1 / -1; font-size: var(--step-0); }
.tp__tiles :deep(.lt) { padding: 0.1em 0.12em; }
.tp__w { grid-column: 1; font-family: var(--font-word); font-weight: 700; }
.tp__wzh { grid-column: 2 / 4; font-size: var(--step--1); color: var(--ink-2); }
</style>
