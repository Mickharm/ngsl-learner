<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import QuestionCard from '@/components/lesson/QuestionCard.vue'
import OptionList from '@/components/lesson/OptionList.vue'
import WordParts from '@/components/lesson/WordParts.vue'
import { cutsMatch } from '@/lib/partsGames'
import { sfx } from '@/lib/sfx'
import { speak } from '@/lib/tts'
import { tapsHeld } from '@/lib/tapGuard'
import { useSettings } from '@/stores/settings'

/**
 * One question of a word-parts unit (lib/partsGames.js lists the types). It takes the answer and marks itself; the
 * sheet and the rest are the lesson's (components/lesson/LessonScreen.vue).
 */
const props = defineProps({
  q: { type: Object, required: true },
  /** a paper: one tap, nothing is marked */
  exam: { type: Boolean, default: false }
})
const emit = defineEmits(['answer'])
const settings = useSettings()

const it = computed(() => props.q.item)
const done = ref(false)
const ok = ref(false)
const picked = ref(-1)
const marked = computed(() => done.value && !props.exam)

let timer = null
onBeforeUnmount(() => clearTimeout(timer))
function settle (right, a) {
  if (done.value) return
  done.value = true
  ok.value = right
  if (props.exam) sfx('tap')
  // the word itself, after a right answer; after a wrong one the sheet has something to say
  else if (right) timer = setTimeout(() => speak(it.value.word, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn }), 300)
  emit('answer', { ok: right, chose: '', ...a })
}

function pick (i) {
  if (done.value || tapsHeld()) return
  picked.value = i
  const o = it.value.options
  settle(i === it.value.answer, { mine: o[i], right: o[it.value.answer], chose: o[i] })
}

/* ---------- from its parts ---------- */

const slots = ref((it.value.answer?.map && it.value.type === 'build') ? it.value.answer.map(() => -1) : [])
const kindOf = text => it.value.kinds[text] || 'base'
function place (k) {
  const at = slots.value.indexOf(-1)
  if (done.value || tapsHeld() || at < 0 || slots.value.includes(k)) return
  slots.value = slots.value.map((x, i) => (i === at ? k : x))
  if (slots.value.includes(-1)) return sfx('tap')
  const got = slots.value.map(k => it.value.bank[k])
  settle(got.join('') === it.value.word, { mine: got.join(''), right: it.value.word, chose: got.join('+') })
}
function take (at) {
  if (done.value || tapsHeld() || slots.value[at] < 0) return
  slots.value = slots.value.map((x, i) => (i === at ? -1 : x))
  sfx('tap')
}
const badAt = i => marked.value && !ok.value && it.value.bank[slots.value[i]] !== it.value.answer[i]

const KIND_ZH = { prefix: '字首', root: '字根', base: '原本的字', suffix: '字尾' }
const legend = computed(() => { const have = new Set(Object.values(it.value.kinds || {})); return Object.keys(KIND_ZH).filter(k => have.has(k)) })

/* ---------- where it comes apart ---------- */

const letters = computed(() => it.value.word.split(''))
const cuts = ref([])
function toggle (i) {
  if (done.value || tapsHeld()) return
  sfx('tap')
  cuts.value = cuts.value.includes(i) ? cuts.value.filter(c => c !== i) : [...cuts.value, i].sort((a, b) => a - b)
}
/** The cuts that are shown as right: the learner's own when they are (care·ful·ly), else the unit's. */
const good = computed(() => (ok.value ? cuts.value : it.value.cuts))
const pieces = at => [0, ...at].map((from, i) => it.value.word.slice(from, at[i] ?? it.value.word.length)).join('・')
function split () {
  if (done.value || tapsHeld() || !cuts.value.length) return
  settle(cutsMatch(it.value, cuts.value), { mine: pieces(cuts.value), right: pieces(it.value.cuts), chose: pieces(cuts.value) })
}
</script>

<template>
  <div class="pg">
    <template v-if="it.type === 'build'">
      <QuestionCard :ask="it.prompt.replace(/「.*」/, '這個字')">
        <p class="qc__big">{{ it.zh }}</p>
        <div class="pg__slots">
          <button
            v-for="(k, i) in slots" :key="i"
            class="pg__slot" :class="k >= 0 ? ['lt', `lt--${kindOf(it.bank[k])}`, { 'pg__slot--no': badAt(i) }] : 'pg__slot--open'"
            :aria-label="k >= 0 ? it.bank[k] : '空的'" @click="take(i)"
          >{{ k >= 0 ? it.bank[k] : '' }}</button>
        </div>
      </QuestionCard>
      <div class="pg__bank">
        <button
          v-for="(t, k) in it.bank" :key="t"
          class="lt pg__tile" data-opt :class="[`lt--${kindOf(t)}`, { 'pg__tile--used': slots.includes(k) }]"
          :disabled="slots.includes(k) || done" @click="place(k)"
        >{{ t }}</button>
      </div>
      <div v-if="legend.length > 1" class="legend pg__legend">
        <span v-for="k in legend" :key="k" class="legend__k"><span class="legend__sw" :class="`lt--${k}`" />{{ KIND_ZH[k] }}</span>
      </div>
    </template>

    <template v-else-if="it.type === 'split'">
      <QuestionCard ask="點字母中間，把它切成零件">
        <p class="qc__zh">{{ it.zh }}</p>
        <div class="pg__word" :style="{ '--n': letters.length }">
          <template v-for="(ch, i) in letters" :key="i">
            <span class="pg__ch">{{ ch }}</span>
            <button
              v-if="i < letters.length - 1" :data-cut="i + 1"
              class="pg__gap" :class="{ 'pg__gap--on': cuts.includes(i + 1), 'pg__gap--ok': marked && good.includes(i + 1), 'pg__gap--no': marked && cuts.includes(i + 1) && !good.includes(i + 1) }"
              :aria-label="`在 ${ch} 後面切`" :disabled="done" @click="toggle(i + 1)"
            ><span /></button>
          </template>
        </div>
      </QuestionCard>
      <button v-if="!done" class="btn btn--primary btn--block zh" data-act="check" :disabled="!cuts.length" @click="split">檢查</button>
    </template>

    <template v-else>
      <QuestionCard :ask="it.prompt">
        <!-- whether it comes apart is the question of a trap: whole until it is answered -->
        <WordParts v-if="it.tiles && (it.type !== 'trap' || marked)" class="pg__tiles" :tiles="it.tiles" :focus="it.focus" />
        <p v-else class="pg__tiles pg__whole">{{ it.word }}</p>
      </QuestionCard>
      <OptionList :options="it.options" :answer="it.answer" :picked="picked" :done="marked" @pick="pick" />
    </template>
  </div>
</template>

<style scoped>
.pg { display: flex; flex-direction: column; gap: var(--sp-4); }
.pg__tiles { justify-content: center; gap: 6px; min-height: 1.9em; font-size: var(--step-3); }
.pg__whole { display: flex; align-items: center; font-family: var(--font-word); font-weight: 700; line-height: 1; }

.pg__slots { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.pg__slot { min-width: 76px; min-height: 52px; font-size: var(--step-2); }
.pg__slot--open { border: 2px dashed var(--rule-strong); border-radius: 12px; }
.pg__slot--no { color: var(--redpen); text-decoration: line-through; text-decoration-thickness: 1.5px; }
.pg__bank { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.pg__tile { min-height: 50px; padding: 0 14px; font-size: var(--step-2); touch-action: manipulation; }
.pg__tile--used { opacity: 0.22; }
.pg__legend { justify-content: center; }

/* one line whatever the word's length: the size follows the letter count (a letter and a gap ≈ 1.05em) */
.pg__word {
  display: flex; align-items: stretch; justify-content: center;
  font-family: var(--font-word); font-weight: 600;
  font-size: min(2.2rem, calc((min(100vw, 600px) - 96px) / (var(--n) * 1.05)));
}
.pg__ch { padding: 8px 1px; line-height: 1.3; }
.pg__gap { position: relative; width: 0.45em; min-height: 52px; display: grid; place-items: center; border-radius: 6px; touch-action: manipulation; }
.pg__gap::after { content: ''; position: absolute; inset: -8px -0.25em; }     /* half of each letter beside it belongs to the gap */
.pg__gap span { width: 2px; height: 60%; border-radius: 2px; background: var(--rule-strong); transition: height 0.12s, background 0.12s; }
.pg__gap--on span { width: 4px; height: 100%; background: var(--pen); }
.pg__gap--ok span { width: 4px; height: 100%; background: var(--jade); }
.pg__gap--no span { width: 4px; height: 100%; background: var(--redpen); }
</style>
