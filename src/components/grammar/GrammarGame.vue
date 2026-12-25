<script setup>
import { ref, computed } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import QuestionCard from '@/components/lesson/QuestionCard.vue'
import OptionList from '@/components/lesson/OptionList.vue'
import GapSentence from '@/components/lesson/GapSentence.vue'
import SentenceBuild from '@/components/lesson/SentenceBuild.vue'
import SortPiles from '@/components/lesson/SortPiles.vue'
import TenseTimeline from './TenseTimeline.vue'
import { TENSES, ROLES } from '@/data/grammar-studio'
import { optionText, orderRight, blocksRight } from '@/lib/grammarGames'
import { hasRecorded } from '@/lib/audioTts'
import { sfx } from '@/lib/sfx'
import { tapsHeld } from '@/lib/tapGuard'

/**
 * One question of a grammar point or of the basics (lib/grammarGames.js lists the types). It takes the answer and
 * marks itself; the sheet, the tallies and the next question are the lesson's (components/lesson/LessonScreen.vue).
 */
const props = defineProps({
  q: { type: Object, required: true },
  /** a paper: one tap, nothing is marked */
  exam: { type: Boolean, default: false }
})
/**
 * { ok, mine, right, chose }: `mine` and `right` as the sheet shows them, `chose` the option as the data has it.
 * Piles, whose words may be of several sub-rules: `cards`, how each of these went, and `sub`, the one missed
 */
const emit = defineEmits(['answer'])

const it = computed(() => props.q.item)
const done = ref(false)
const picked = ref(-1)
const ok = ref(false)
const marked = computed(() => done.value && !props.exam)

function settle (right, a) {
  if (done.value) return
  done.value = true
  ok.value = right
  if (props.exam) sfx('tap')
  emit('answer', { ok: right, chose: '', ...a })
}

/* ---------- one of several ---------- */

const texts = computed(() => (it.value.options || []).map(o => (it.value.type === 'timeline' ? TENSES[o].label : optionText(o))))
function pick (i) {
  if (done.value || tapsHeld()) return
  picked.value = i
  settle(i === it.value.answer, { mine: texts.value[i], right: texts.value[it.value.answer], chose: String(it.value.options[i]) })
}

/* ---------- the wrong word ---------- */

function tap (i) {
  if (done.value || tapsHeld()) return
  picked.value = i
  const { tokens, wrongIndex, fix } = it.value
  const was = tokens[wrongIndex].replace(/[.,!?]$/, '')
  settle(i === wrongIndex, { mine: '', right: fix ? `${was} → ${fix}` : `不要 ${was}`, chose: tokens[i] })
}

/* ---------- in order ---------- */

const roles = computed(() => (it.value.type === 'blocks' ? it.value.blocks.map(b => [b[1], ROLES[b[1]].label]) : null))
const wrongAt = ref([])
function build (order) {
  const t = it.value
  const got = order.map(k => t.tiles[k])
  if (t.type === 'order') return settle(orderRight(t, got), { mine: got.join(' '), right: t.answer, chose: got.join(' ') })
  wrongAt.value = got.map((b, i) => (b[1] === t.blocks[i][1] ? -1 : i)).filter(i => i >= 0)
  const mine = got.map(b => b[0]).join(' ')
  settle(blocksRight(t, got), { mine, right: t.blocks.map(b => b[0]).join(' '), chose: mine })
}

/* ---------- into piles ---------- */

const pileOf = computed(() => (it.value.type === 'sort' ? it.value.items.map(x => it.value.buckets.indexOf(x.b)) : null))
function sorted (at) {
  const { items, buckets } = it.value
  const miss = at.findIndex((p, i) => p !== pileOf.value[i])
  const line = (i, p) => `${items[i].t}：${buckets[p]}`
  const cards = [...new Set(items.map(x => x.sub))].map(sub => ({ sub, key: props.q.key, ok: items.every((x, i) => x.sub !== sub || at[i] === pileOf.value[i]) }))
  settle(miss < 0, miss < 0 ? { cards } : { cards, sub: items[miss].sub, about: items[miss].t, mine: line(miss, at[miss]), right: line(miss, pileOf.value[miss]), chose: `${items[miss].t}|${buckets[at[miss]]}` })
}
</script>

<template>
  <div class="gg">
    <template v-if="it.type === 'choice'">
      <QuestionCard>
        <GapSentence :stem="it.q" :options="exam ? [] : it.options" :text="marked ? it.options[it.answer] : null" />
        <p v-if="it.zh" class="qc__zh" :class="{ qc__veil: !marked }" :aria-hidden="!marked">{{ it.zh }}</p>
      </QuestionCard>
      <OptionList :options="texts" :answer="it.answer" :picked="picked" :done="marked" @pick="pick" />
    </template>

    <template v-else-if="it.type === 'judge'">
      <QuestionCard class="gg__short"><p class="qc__big">哪一句是對的？</p></QuestionCard>
      <OptionList :options="texts" :answer="it.answer" :picked="picked" :done="marked" @pick="pick" />
    </template>

    <template v-else-if="it.type === 'picture'">
      <QuestionCard ask="英文怎麼說？"><p class="qc__big">{{ it.q }}</p></QuestionCard>
      <OptionList :options="texts" :answer="it.answer" :picked="picked" :done="marked" @pick="pick" />
    </template>

    <template v-else-if="it.type === 'meaning'">
      <QuestionCard>
        <p class="qc__en">{{ it.s }}<span v-if="hasRecorded(it.s)" class="gg__say" @click="$refs.ear?.play()"><AudioButton ref="ear" :text="it.s" size="sm" /></span></p>
        <p class="qc__zh gg__q">{{ it.q }}</p>
      </QuestionCard>
      <OptionList :options="texts" :answer="it.answer" :picked="picked" :done="marked" @pick="pick" />
    </template>

    <template v-else-if="it.type === 'timeline'">
      <QuestionCard ask="這件事在時間線上的哪裡？">
        <p class="qc__en">{{ it.s }}<span v-if="hasRecorded(it.s)" class="gg__say" @click="$refs.ear?.play()"><AudioButton ref="ear" :text="it.s" size="sm" /></span></p>
        <p class="qc__zh">{{ it.zh }}</p>
      </QuestionCard>
      <div class="gg__zones" role="group">
        <button
          v-for="(z, i) in it.options" :key="z"
          class="zone" data-opt
          :class="{ 'zone--sel': exam && picked === i, 'zone--right': marked && i === it.answer, 'zone--wrong': marked && picked === i && i !== it.answer, 'zone--mute': marked && picked !== i && i !== it.answer }"
          :disabled="done" @click="pick(i)"
        >
          <TenseTimeline :tense="z" small />
          <span class="gg__zone zh">{{ TENSES[z].label }}</span>
        </button>
      </div>
    </template>

    <QuestionCard v-else-if="it.type === 'tap'" :ask="marked ? '' : '有一個字錯了，點它'">
      <p class="gg__taps">
        <button
          v-for="(t, i) in it.tokens" :key="i"
          class="tapw" data-opt
          :class="{ 'tapw--hit': marked && i === it.wrongIndex, 'tapw--miss': marked && picked === i && i !== it.wrongIndex, 'gg__tapsel': exam && picked === i }"
          :disabled="done" @click="tap(i)"
        >{{ t }}</button>
      </p>
      <p v-if="marked" class="qc__en gg__fixed">{{ it.answer }}</p>
    </QuestionCard>

    <template v-else-if="it.type === 'order' || it.type === 'blocks'">
      <p class="gg__zhline zh">{{ it.zh }}</p>
      <SentenceBuild :tiles="roles ? it.tiles.map(b => b[0]) : it.tiles" :roles="roles" :verdict="done ? (ok ? 'right' : 'wrong') : ''" :wrong-at="wrongAt" @check="build" />
    </template>

    <template v-else-if="it.type === 'sort'">
      <p class="gg__zhline zh">{{ it.prompt }}</p>
      <SortPiles :cards="it.items.map(x => ({ text: x.t }))" :piles="it.buckets" :right="done ? pileOf : null" @check="sorted" />
    </template>
  </div>
</template>

<style scoped>
.gg { display: flex; flex-direction: column; gap: var(--sp-4); }
.gg__short { min-height: 96px; }
.gg__q { font-weight: 700; color: var(--ink); }
/* a small speaker with a 44 pt target, at the end of the sentence */
.gg__say { display: inline-grid; place-items: center; vertical-align: middle; width: 44px; height: 44px; margin: -10px -8px -10px 0; cursor: pointer; }

.gg__zones { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.gg__zones .zone { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 8px 12px; touch-action: manipulation; }
.gg__zone { font-size: var(--step--1); font-weight: 700; }
.zone--right { animation: pop-in 0.25s; }
.zone--wrong { animation: shake 0.3s; }

.gg__taps { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 6px; }
.gg__taps .tapw { min-height: 46px; padding: 6px 11px; font-family: var(--font-word); font-size: var(--step-1); font-weight: 500; line-height: 1.2; touch-action: manipulation; }
.gg__tapsel { background: var(--pen-wash); box-shadow: inset 0 0 0 1.5px var(--pen); color: var(--pen); }
.gg__fixed { font-size: var(--step-0); color: var(--jade); }
.gg__zhline { font-size: var(--step-1); font-weight: 700; line-height: 1.4; text-align: center; text-wrap: balance; padding: 0 var(--sp-2); }
</style>
