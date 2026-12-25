<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import ChunkBuild from '@/components/games/ChunkBuild.vue'
import QuestionCard from './QuestionCard.vue'
import OptionList from './OptionList.vue'
import SortPiles from './SortPiles.vue'
import { patText } from '@/lib/spellingGames'
import { hasRecorded } from '@/lib/audioTts'
import { speak, activeEngine } from '@/lib/tts'
import { sfx } from '@/lib/sfx'
import { tapsHeld } from '@/lib/tapGuard'
import { useSettings } from '@/stores/settings'

/**
 * One question of a spelling pattern (lib/spellingGames.js lists the types). The word is heard in every one of them;
 * where its sound does not come, it is shown around its gap, so that nobody is stuck. The sheet and the rest are the
 * lesson's (LessonScreen.vue).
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
const picked = ref(-1)
const marked = computed(() => done.value && !props.exam)

/* ---------- the word, heard ---------- */

const mute = ref(false)
const builder = ref(null)
let timer = null
function say () {
  const { word } = it.value
  if (activeEngine() === 'audio' && !hasRecorded(word)) { mute.value = true; return }
  speak(word, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn, onSilent: () => { mute.value = true } })
}
// the last answer's sound is over by then
onMounted(() => { if (it.value.word) timer = setTimeout(() => (it.value.type === 'build' ? builder.value?.say() : say()), 420) })
onBeforeUnmount(() => clearTimeout(timer))

/** /ʃən/ 或 /ʒən/: which of the two it is would give the answer away. */
const sound = computed(() => it.value.sounds?.map(s => `/${s.replace(/\//g, '')}/`).join(' 或 '))
/** The word in pieces, its spelling of the sound marked: [{ t, on }] */
const spelled = computed(() => {
  const { word, pat } = it.value
  if (pat[1] !== '_') { const i = word.indexOf(pat); return [{ t: word.slice(0, i) }, { t: pat, on: true }, { t: word.slice(i + pat.length) }] }
  const i = word.search(new RegExp(`${pat[0]}[^aeiou]+e`)); const e = word.indexOf('e', i + 1)
  return [{ t: word.slice(0, i) }, { t: pat[0], on: true }, { t: word.slice(i + 1, e) }, { t: 'e', on: true }, { t: word.slice(e + 1) }]
})

function settle (ok, a) {
  if (done.value) return
  done.value = true
  clearTimeout(timer)
  if (props.exam) sfx('tap')
  else if (ok && it.value.word) timer = setTimeout(say, 300)
  emit('answer', { ok, ...a })
}
function pick (i) {
  if (done.value || tapsHeld()) return
  picked.value = i
  const { words, pats, answer } = it.value
  settle(i === answer, { mine: words[i], right: words[answer], chose: pats[i] })
}
const built = ({ ok, typed }) => settle(ok, { mine: typed, right: it.value.word, chose: typed })

/* ---------- into piles ---------- */

const pileOf = computed(() => (it.value.type === 'sort' ? it.value.cards.map(c => it.value.piles.findIndex(p => p.id === c.pile)) : null))
function sorted (at) {
  const { cards, piles } = it.value
  const miss = at.findIndex((p, i) => p !== pileOf.value[i])
  const card = cards[miss]
  const tally = cards.map((c, i) => ({ sub: c.sub, key: c.key, ok: at[i] === pileOf.value[i] }))
  settle(miss < 0, miss < 0 ? { cards: tally } : { cards: tally, sub: card.sub, about: card.say, mine: `${card.text}：${piles[at[miss]].label}`, right: card.whole, chose: piles[at[miss]].id })
}
</script>

<template>
  <div class="sg">
    <template v-if="it.type === 'hear' || it.type === 'gap'">
      <QuestionCard v-if="it.frame" :ask="`${sound} 這裡寫哪幾個字母？`">
        <p class="sg__word">
          <template v-if="marked"><span v-for="(p, i) in spelled" :key="i" :class="{ sg__on: p.on }">{{ p.t }}</span></template>
          <template v-else>{{ it.frame[0] }}<span class="sg__hole" />{{ it.frame[1] }}</template>
        </p>
        <p class="qc__zh sg__zh">{{ it.zh }}<button class="sg__small" data-act="play" aria-label="再聽一次" @click="say"><UiIcon name="speakerWaves" tight /></button></p>
      </QuestionCard>
      <!-- heard only; answered, the word comes in the place of the question -->
      <QuestionCard v-else>
        <button class="sg__play" data-act="play" aria-label="再聽一次" @click="say"><UiIcon name="speakerWaves" /></button>
        <p class="qc__zh sg__what">{{ it.zh }}</p>
        <p v-if="marked" class="sg__word sg__place"><span v-for="(p, i) in spelled" :key="i" :class="{ sg__on: p.on }">{{ p.t }}</span></p>
        <template v-else>
          <p v-if="mute && it.type === 'hear'" class="sg__word">{{ spelled.map(p => (p.on ? '＿' : p.t)).join('') }}</p>
          <p class="sg__ask sg__place zh">{{ it.type === 'hear' ? `${sound} 這個音怎麼寫？` : '哪一個寫對了？' }}</p>
        </template>
      </QuestionCard>
      <OptionList :options="it.options" :answer="it.answer" :picked="picked" :done="marked" :letters="!!it.frame || it.type === 'hear'" @pick="pick" />
    </template>

    <div v-else-if="it.type === 'build'" class="card sg__build">
      <ChunkBuild ref="builder" :word="it.word" :seed="it.seed" @done="built">
        <template #cue><p class="sg__cue zh"><b>{{ it.zh }}</b><span>聽聲音，拼出來</span></p></template>
      </ChunkBuild>
    </div>

    <template v-else-if="it.type === 'sort'">
      <p class="sg__line zh">{{ it.prompt }}</p>
      <SortPiles :cards="it.cards" :piles="it.piles.map(p => p.label)" :right="done ? pileOf : null" @check="sorted" />
    </template>
  </div>
</template>

<style scoped>
.sg { display: flex; flex-direction: column; gap: var(--sp-4); }
.sg__play {
  width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center; font-size: 1.5em; touch-action: manipulation;
  background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; color: var(--gold-ink);
  box-shadow: inset 0 0 0 1px #C0963F, 0 12px 20px -12px rgba(20, 4, 2, 0.65), 0 2px 4px -2px rgba(20, 4, 2, 0.3);
}
.sg__play:active { transform: translateY(1.5px) scale(0.97); filter: brightness(0.8); }
.sg__word { font-family: var(--font-word); font-size: 2.4rem; font-weight: 700; line-height: 1.3; letter-spacing: 0.01em; }
.sg__on { color: var(--jade); }
.sg__what { font-size: var(--step-1); }
.sg__place { min-height: 50px; display: flex; align-items: center; margin-top: -8px; }
.sg__ask { font-size: var(--step--1); font-weight: 600; color: var(--pen); }
.sg__hole { display: inline-block; width: 1.5em; height: 1em; margin: 0 4px; border-bottom: 3px solid var(--pen); vertical-align: -0.12em; }
.sg__zh { display: flex; align-items: center; justify-content: center; gap: 2px; min-height: 28px; }
.sg__small { display: grid; place-items: center; width: 44px; height: 44px; margin: -8px -10px -8px 0; color: var(--pen); }
.sg__build { padding: var(--sp-4); }
/* the pieces that were right would stand there while the word is built again from memory; the sheet shows it when it may be seen */
.sg__build :deep(.cb__under) { visibility: hidden; }
.sg__cue { display: flex; flex-direction: column; gap: 2px; font-size: var(--step--1); color: var(--ink-2); }
.sg__cue b { font-size: var(--step-1); color: var(--ink); line-height: 1.35; }
.sg__line { font-size: var(--step-1); font-weight: 700; line-height: 1.4; text-align: center; }
/* a small phone: the answers stay in sight above the sheet */
@media (max-height: 700px) {
  .sg__play { width: 66px; height: 66px; font-size: 1.3em; }
  .sg :deep(.qc) { padding-top: var(--sp-4); gap: var(--sp-2); }
}
</style>
