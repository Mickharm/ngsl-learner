<script setup>
import { ref, shallowRef, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import ChunkBuild from '@/components/games/ChunkBuild.vue'
import LetterBuild from '@/components/games/LetterBuild.vue'
import MissSheet from '@/components/games/MissSheet.vue'
import PenMark from '@/components/ui/PenMark.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import { useWordFollow } from '@/composables/useWordFollow'
import { usePromptSound } from '@/composables/usePromptSound'
import { taskFor, judge, readOut } from '@/lib/tasks'
import { diagnose, otherWord } from '@/lib/explain'
import { formReason } from '@/lib/slot'
import { chipParts } from '@/lib/stockScreen'
import { POS_ZH } from '@/lib/forms'
import { spellOf } from '@/lib/spell'
import { prefetch } from '@/lib/tts'
import { clipId } from '@/lib/audioTts'
import { sfx, buzz } from '@/lib/sfx'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { useToast } from '@/stores/toast'
import { useSettings } from '@/stores/settings'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'

/**
 * One word on a screen of its own: spelled, used, or left over from the screens of several (v9). What is asked is
 * decided in lib/tasks.js; this draws it, takes the answer and answers back.
 *
 * Right: the gap is filled, the sentence is read, and the next question comes by itself. Wrong, or 不知道: the marks,
 * then one line that says why and one example question (MissSheet). 不知道 is on every task and costs no rung, so
 * there is never a reason to gamble; a produced answer may ask for help (the word's sound, one more letter) at the
 * price of HARD. There is one try: until v8 a wrong spelling was given a second with a hint, which was mostly spent
 * on moving the same letters about.
 *
 * It does not grade: `answer` says what happened, the caller knows what that is worth (lib/wordsrs.js worthOf).
 *
 * `exam`: the paper. No help, no marks, no sheet; the caller brings the next item at once. What the 訂正 after it
 * needs goes along with the answer (`follow`).
 */
const props = defineProps({
  word: { type: Object, required: true },
  mode: { type: String, required: true },
  /** on the spelling rung: 'chunk', from its sound chunks, or 'spell', from its letters */
  how: { type: String, default: 'spell' },
  seed: { type: Number, default: 1 },
  /** how often the word has been reviewed: rotates its sentences and the ways of the top rung */
  turn: { type: Number, default: 0 },
  variant: { type: String, default: '' },
  /** the line above it, instead of what the task says */
  title: { type: String, default: '' },
  exam: { type: Boolean, default: false },
  /** false: a miss is told, without an example question */
  follow: { type: Boolean, default: true },
  /** where it is asked, for the log: review | learn | paper | notebook */
  src: { type: String, default: 'review' }
})
const emit = defineEmits(['answer', 'next', 'example'])      // example: after a miss, whether its example question was right

const settings = useSettings()
const words = useWords()
const progress = useProgress()
const toast = useToast()
const { pool, followOf, spells } = useWordFollow(props.src)
const { unheard, trouble, reset: newPrompt, ask: play, say } = usePromptSound()

/** After a right answer: at least this long, and with a sentence to hear at most so long. */
const WORD_MS = 1200
const SENTENCE_MS = 4000
/** … and with a line to read. */
const READ_MS = 3500
/** From the marks of a miss to its sheet. */
const SEE_MS = 500
/** The paper moves on in the same tap: the second tap of a double tap would answer the next item unseen. */
const EXAM_MS = 350

const task = shallowRef(null)      // fixed when the word comes up: grading its answer changes the card and the deck
const phase = ref('ask')           // ask | done
const verdict = shallowRef(null)
const picked = ref(-1)
const typed = ref('')
const cueLen = ref(0)              // letters of the answer printed in the gap
const helped = ref(false)
const heard = ref(false)           // its sound was asked for
const nudge = ref('')              // "that is right too, but not the word this asks for"
const miss = shallowRef(null)      // { follow, about }, while its sheet is up
const secret = ref(false)          // the word is being built from memory on the sheet: not to be seen here
const input = ref(null)
let shownAt = 0
let timer = null
let round = 0                      // names the question: what is still on its way for the one before is dropped

const byHand = computed(() => settings.state.autoAdvance === false)
const settled = computed(() => phase.value === 'done')
const right = computed(() => settled.value && !!verdict.value?.correct)
const s = computed(() => task.value.sentence)
const kind = computed(() => task.value.kind)
const typedKind = computed(() => ['type', 'form', 'colloc', 'dictation'].includes(kind.value))
const byEar = computed(() => kind.value === 'listen' || kind.value === 'dictation')
const zhOptions = computed(() => ['sense', 'word', 'listen'].includes(kind.value))
/** A word that is one chunk (eye, air) is no puzzle in chunks: its letters are asked for — and then it has been spelled. */
const inChunks = computed(() => kind.value === 'chunk' && !(spells.value && spellOf(task.value.headword)?.chunks.length === 1))
const howBuilt = () => (kind.value === 'chunk' && spellOf(task.value.headword)?.chunks.length > 1 ? 'chunk' : 'spell')

const ASK = {
  sense: '標起來的字是什麼意思？', word: '這個字是什麼意思？', listen: '聽到的字是什麼意思？',
  pick: '哪一個字放得進去？', gloss: '哪一個字是這個意思？', pos: '同一家的字，哪一個放得進去？',
  chunk: '聽聲音，把它拼出來', spell: '聽聲音，把它拼出來',
  type: '空格裡是什麼字？', colloc: '這個說法少了哪個字？', dictation: '聽這一句，打出空格裡的字'
}

function build () {
  return taskFor({
    word: props.word, mode: props.mode, how: props.how, pool: pool.value, forms: words.forms, frames: words.frames,
    wordOf: words.find, seed: props.seed, turn: props.turn, variant: props.variant
  })
}

function reset () {
  const t = task.value = build()
  round++
  clearTimeout(timer)
  phase.value = 'ask'; verdict.value = null; picked.value = -1; miss.value = null; secret.value = false
  typed.value = ''; nudge.value = ''; helped.value = heard.value = false
  cueLen.value = t.cue ? 1 : 0
  shownAt = Date.now()
  newPrompt()
  // everything it can say, before it is asked for
  prefetch([...new Set([t.headword, t.kind === 'dictation' ? t.sentence.en : '', props.exam ? '' : readOut(t)])].filter(Boolean))
  if (['listen', 'chunk', 'spell'].includes(t.kind)) play(t.headword)
  else if (t.kind === 'dictation') play(t.sentence.en)
  else if (['sense', 'word'].includes(t.kind) && settings.state.autoPlayAudio) say(t.headword)
  if (['type', 'form', 'colloc', 'dictation'].includes(t.kind)) nextTick(() => input.value?.focus())
}

/* ---------------- the answer ---------------- */

/** Its sound never came: over, and nothing is graded. `said`: an answer was given and is not taken. */
function passOver (said = false) {
  if (settled.value || tapsHeld()) return
  holdTaps()      // the next question comes up under the finger
  if (said === true) toast.info('這一題的聲音還沒播出來，沒有計分')
  phase.value = 'done'
  sfx('tap')
  emit('answer', { void: true, correct: false, mode: task.value.mode, kind: kind.value })
  if (!props.exam) emit('next')
}

function finish (v) {
  if (settled.value) return
  const t = task.value
  // what it is asked with was not heard. (A word to spell has its meaning beside it: right is right)
  if (unheard.value && (byEar.value || (!v.correct && ['chunk', 'spell'].includes(t.kind)))) return passOver(true)
  const mine = round
  const other = otherWord({ task: t, verdict: v, word: props.word, words })
  const cause = diagnose({ task: t, verdict: v, word: props.word, other, forms: words.forms })
  const wrong = !v.correct && { word: props.word, task: t, verdict: v, other }
  const follow = wrong && followOf({ word: props.word, kind: t.kind, cause, unknown: v.unknown, given: v.given, pieces: v.pieces, other, s: t.sentence, task: t })
  verdict.value = v
  phase.value = 'done'
  if (other) progress.noteConfusion(props.word.id, other.id)
  emit('answer', {
    correct: v.correct, unknown: v.unknown, hinted: v.hinted || helped.value,
    elapsedMs: Date.now() - shownAt, mode: t.mode, kind: t.kind, how: howBuilt(), cause, given: v.given || null, confusedWith: other?.id ?? null,
    // the sentence on the screen, by the name its recording has: a miss can be traced to it
    sent: t.sentence?.en ? clipId('normal', t.sentence.en) : null,
    ...(props.exam && wrong ? { follow, ask: asked() } : {})
  })
  if (props.exam) { sfx('tap'); return }

  sfx(v.correct ? 'good' : v.unknown ? 'soft' : 'bad')
  if (v.correct) return goOn(mine)
  if (!v.unknown) buzz(40)
  // a spelling is marked piece by piece first
  const marks = t.kind === 'chunk' || t.kind === 'spell' ? (v.unknown ? 0 : 110 * (spellOf(t.headword)?.chunks.length || t.target.length)) : 0
  timer = setTimeout(() => { if (mine === round) miss.value = { follow, about: wrong } }, SEE_MS + marks)
}

/** Right: read, and on. 繼續 is there for whoever does not want to wait — or has 自動下一題 switched off. */
async function goOn (mine) {
  holdTaps()
  const t = task.value
  const least = new Promise(resolve => setTimeout(resolve, note.value ? READ_MS : WORD_MS))
  const most = new Promise(resolve => setTimeout(resolve, SENTENCE_MS))
  // (the word to spell and the sentence of a dictation have just been heard)
  const read = ['chunk', 'spell', 'dictation', 'listen'].includes(t.kind) ? null : say(readOut(t))
  if (byHand.value) return
  await Promise.all([least, read && Promise.race([read, most])])
  if (mine === round) next()
}
function next () {
  round++         // once
  clearTimeout(timer)
  holdTaps()
  emit('next')
}

const tooSoon = () => tapsHeld() || (props.exam && Date.now() - shownAt < EXAM_MS)
function pick (i) {
  if (settled.value || tooSoon()) return
  picked.value = i
  finish(judge(task.value, { optionIndex: i }))
}
function dontKnow () {
  if (settled.value || tooSoon()) return
  finish(judge(task.value, { unknown: true }))
}
/** Built from its chunks or letters. (Those judge it themselves: they know its other accepted spelling, too.) */
function built ({ ok, typed: text, pieces }) {
  finish({ ...judge(task.value, { text }), correct: ok, pieces })
}
function submit () {
  const text = typed.value.trim()
  if (settled.value || !text || tooSoon()) return
  const v = judge(task.value, { text, hinted: helped.value, cue: cue.value })
  if (v.also && !nudge.value && !props.exam) return alsoRight(v.given)
  input.value?.blur()       // the keyboard goes: what was right is under it
  // on the paper nothing can be said: a word that fits its printed letter is taken
  finish(v.also && props.exam && startsWithCue(v.given) ? { ...v, correct: true, hinted: true } : v)
}
const startsWithCue = text => text.startsWith(cue.value.toLowerCase())
/**
 * "classic example" where "typical example" was wanted, a store where a shop was: said once, and asked again. It is not
 * graded, and as many letters are printed as it takes to tell the two apart.
 */
function alsoRight (given) {
  const { colloc: c, target } = task.value
  let same = 0
  while (target[same] && target[same] === given[same]) same++
  cueLen.value = Math.max(cueLen.value, Math.min(same + 1, target.length - 1))
  nudge.value = (c ? `「${c.before}${given}${c.after}」也對。` : `${given} 的意思也對。`) +
    (startsWithCue(given) ? `這裡要的字有 ${target.length} 個字母` : `這裡要的是 ${cue.value} 開頭的字`)
  typed.value = ''
  shownAt = Date.now()
  sfx('tap')
  nextTick(() => input.value?.focus())
}

/* ---------------- help with a word that is typed ---------------- */

/** The letters printed in the gap, in the case the sentence writes them. */
const cue = computed(() => {
  const t = task.value
  return String(t.kind === 'colloc' ? t.colloc.answer : s.value?.answer || t.target).slice(0, cueLen.value)
})
const moreCue = computed(() => cueLen.value < task.value.target.length - 1)
function hearWord () {
  if (settled.value || tapsHeld()) return
  helped.value = heard.value = true
  say(task.value.headword)
  nextTick(() => input.value?.focus())
}
function moreLetter () {
  if (settled.value || tapsHeld() || !moreCue.value) return
  helped.value = true
  cueLen.value++
  nextTick(() => input.value?.focus())
}

/* ---------------- what is shown ---------------- */

/** The answer as its sentence writes it: a capital where the gap opens it. (Judged is without regard to case.) */
const shownAnswer = computed(() => {
  const t = task.value
  if (t.kind === 'colloc') return t.colloc.answer
  const a = String(s.value?.answer || '')
  return !s.value?.before || /(^|[.!?]["”’)]?\s+)["“‘(]*$/.test(s.value.before) ? a.charAt(0).toUpperCase() + a.slice(1) : a
})
const before = computed(() => (kind.value === 'colloc' ? task.value.colloc.before : s.value?.before || ''))
const after = computed(() => (kind.value === 'colloc' ? task.value.colloc.after : s.value?.after || ''))
/** The question as it stood on the paper, its gap a line; nothing for what was only heard. */
const asked = () => (kind.value === 'sense' ? s.value.en : ['pick', 'pos', 'type', 'form', 'colloc'].includes(kind.value) ? `${before.value}＿＿${after.value}` : '')
/** What touches the gap (a quote, a comma) stays on its line. */
const lead = computed(() => before.value.match(/\S+$/)?.[0] || '')
const tail = computed(() => after.value.match(/^\S+/)?.[0] || '')
const filled = computed(() => settled.value && !props.exam && !secret.value)
/** Right, and one line to it: in its other spelling, in another of its forms, or another word that says it as well. */
const note = computed(() => {
  if (props.exam || !right.value) return ''
  const { given, variant, formSlip } = verdict.value; const { target, headword, posKey } = task.value
  if (variant) return `${given} 也對，是另一種拼法`
  if (formSlip) return `字對了。${formReason(before.value, after.value, target, headword, posKey)?.short || `這裡用的是 ${target}`}`
  return typedKind.value && given !== target ? `${given} 也對，這裡原本是 ${target}` : ''
})
const optClass = (o, i) => (settled.value && !props.exam ? { 'opt--right': o.correct, 'opt--wrong': picked.value === i && !o.correct, 'opt--mute': picked.value !== i && !o.correct } : null)
/** Words side by side while they are short. */
const wide = computed(() => !zhOptions.value && (task.value.options || []).some(o => o.text.length > 11))

watch(() => [props.word.id, props.mode, props.how, props.seed, props.turn, props.variant].join(':'), reset)
reset()
onMounted(() => { if (typedKind.value) input.value?.focus() })
onUnmounted(() => { round++; clearTimeout(timer) })
</script>

<template>
  <section class="wg" :class="`wg--${kind}`" :data-q="exam ? null : kind" :data-ref="exam ? null : `word:${word.id}`" :data-state="exam ? null : settled ? 'done' : 'ask'">
    <p class="wg__ask zh">
      <template v-if="title">{{ title }}</template>
      <template v-else-if="kind === 'form'">把 <b class="en">{{ task.from.w }}</b>（{{ POS_ZH[task.from.pos] }}）換成這一句要的形式</template>
      <template v-else>{{ ASK[kind] }}</template>
    </p>

    <!-- ===== what is asked ===== -->
    <div class="wg__prompt card" :class="{ 'wg__prompt--low': kind === 'chunk' || kind === 'spell' }">
      <template v-if="kind === 'chunk' || kind === 'spell'">
        <button class="wg__play" aria-label="再聽一次" @click="settled || play(task.headword)"><UiIcon name="speakerWaves" /></button>
        <p class="wg__gloss zh"><i v-if="task.glossPos" class="wg__pos">{{ task.glossPos }}</i><span v-for="p in chipParts(task.fullGloss)" :key="p" class="wg__sense">{{ p }}</span></p>
      </template>

      <template v-else-if="kind === 'listen'">
        <button class="wg__play wg__play--big" aria-label="再聽一次" @click="settled ? say(task.headword) : play(task.headword)"><UiIcon name="speakerWaves" /></button>
        <p v-if="filled" class="wg__word wg__word--sm">{{ task.headword }}</p>
        <button v-else class="wg__slow zh" @click="play(task.headword, { slow: true })">放慢再聽</button>
      </template>

      <template v-else-if="kind === 'word'">
        <p class="wg__word">{{ task.headword }}</p>
        <AudioButton :text="task.headword" size="md" />
      </template>

      <p v-else-if="kind === 'gloss'" class="wg__gloss zh"><i v-if="task.glossPos" class="wg__pos">{{ task.glossPos }}</i><span v-for="p in chipParts(task.fullGloss)" :key="p" class="wg__sense">{{ p }}</span></p>

      <template v-else-if="kind === 'sense'">
        <p class="wg__sentence">{{ s.before }}<mark class="wg__mark">{{ shownAnswer }}</mark>{{ s.after }}</p>
        <AudioButton :text="task.headword" size="md" />
      </template>

      <template v-else>
        <button v-if="kind === 'dictation'" class="wg__play" aria-label="再聽一次" @click="settled ? say(s.en) : play(s.en)"><UiIcon name="speakerWaves" /></button>
        <p class="wg__sentence">{{ before.slice(0, before.length - lead.length) }}<span class="wg__keep">{{ lead }}<span class="wg__gap" :class="{ 'wg__gap--on': filled, 'wg__gap--right': right && !exam }"><span class="wg__sr">空格</span>{{ filled ? shownAnswer : cue + '＿＿＿' }}</span>{{ tail }}</span>{{ after.slice(tail.length) }}</p>
        <p v-if="kind === 'colloc'" class="wg__zh zh">{{ task.colloc.zh }}</p>
        <p v-else-if="kind !== 'dictation'" class="wg__zh zh">{{ s.zh }}</p>
        <button v-if="kind === 'dictation' && !settled" class="wg__slow zh" @click="play(s.en, { slow: true })">放慢再聽</button>
      </template>

      <!-- the sound did not come -->
      <div v-if="trouble && !settled && (byEar || kind === 'chunk' || kind === 'spell')" class="wg__mute zh" role="status">
        <span>{{ trouble === 'mute' ? '聲音沒有播出來，可以再按一次。' : '聲音還在路上。' }}</span>
        <button class="wg__pass zh" data-act="skip" @click="passOver()">先跳過，不算錯</button>
      </div>
    </div>

    <!-- ===== the answer ===== -->
    <div class="wg__answer" :class="{ 'wg__answer--veil': secret }">
      <div v-if="task.options" class="wg__opts" :class="{ 'wg__opts--one': wide }">
        <button
          v-for="(o, i) in task.options" :key="o.id ?? o.text"
          class="opt" data-opt :class="[zhOptions ? 'zh' : 'en', optClass(o, i)]" :disabled="settled" @click="pick(i)"
        ><template v-if="zhOptions"><span v-for="p in chipParts(o.zh)" :key="p" class="wg__sense">{{ p }}</span></template><template v-else>{{ o.text }}</template><PenMark v-if="settled && !exam && o.correct" class="wg__stamp" kind="right" :size="30" /></button>
      </div>

      <template v-else-if="kind === 'chunk' || kind === 'spell'">
        <ChunkBuild v-if="inChunks" class="wg__build" :word="task.headword" :seed="seed + turn" :mark="!exam" :quiet="trouble === 'mute'" @done="built" />
        <LetterBuild v-else :word="task.headword" :tiles="task.tiles" :seed="seed + turn" :mark="!exam" :quiet="trouble === 'mute'" @done="built" />
      </template>

      <form v-else class="wg__form" @submit.prevent="submit">
        <p v-if="nudge && !settled" class="wg__note zh">{{ nudge }}</p>
        <input
          ref="input" v-model="typed" class="input wg__input" :class="{ 'wg__input--right': right && !exam, 'wg__input--wrong': settled && !right && !exam }" :disabled="settled"
          autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done"
          :aria-label="ASK[kind] || '打出空格裡的字'" :placeholder="cue ? `${cue} 開頭` : ''"
        >
        <button v-if="!settled" type="submit" class="btn btn--primary btn--block zh" data-act="check" :disabled="!typed.trim()">確定</button>
      </form>
    </div>

    <!-- ===== help, 不知道 — and 繼續 in the same place ===== -->
    <p v-if="note" class="wg__note zh">{{ note }}</p>
    <div class="wg__foot">
      <template v-if="!settled">
        <template v-if="typedKind && !exam">
          <button v-if="kind !== 'dictation'" class="wg__help zh" data-act="hear" @click="hearWord"><UiIcon name="speakerWaves" tight />{{ heard ? '再聽一次' : '聽發音' }}</button>
          <button v-if="moreCue" class="wg__help zh" data-act="letter" @click="moreLetter"><b aria-hidden="true">A</b>多給一個字母</button>
        </template>
        <button class="btn btn--ghost btn--sm zh wg__idk" data-act="unknown" @click="dontKnow">{{ exam ? '跳過' : '不知道' }}</button>
      </template>
      <button v-else-if="right && !exam" class="btn zh wg__next" :class="byHand ? 'btn--primary btn--block' : 'btn--ghost btn--sm'" data-next @click="tapsHeld() || next()">繼續</button>
    </div>

    <MissSheet v-if="miss" :follow="miss.follow" :about="miss.about" :ask="follow" @secret="secret = $event" @example="emit('example', $event)" @next="next" />
  </section>
</template>

<style scoped>
.wg { display: flex; flex-direction: column; gap: var(--sp-3); }
.en { font-family: var(--font-word); }
.wg__ask { font-size: 0.9375rem; font-weight: 700; line-height: 1.5; color: var(--ink); }
.wg__ask b { font-size: var(--step-0); color: var(--ink); }

.wg__prompt { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); min-height: 148px; padding: var(--sp-4); text-align: center; }
.wg__prompt--low { flex-direction: row; flex-wrap: wrap; justify-content: flex-start; gap: var(--sp-3) var(--sp-4); min-height: 88px; padding: var(--sp-3) var(--sp-4); text-align: left; }
.wg__word { font-family: var(--font-word); font-size: var(--step-5); font-weight: 700; line-height: 1.1; }
.wg__word--sm { font-size: var(--step-3); line-height: 44px; }
.wg__gloss { font-size: var(--step-2); font-weight: 700; line-height: 1.35; }
.wg__prompt--low .wg__gloss { flex: 1; min-width: 0; }
.wg__pos { font-family: var(--font-word); font-style: normal; font-weight: 400; font-size: 0.66em; color: var(--ink-3); margin-right: 8px; }
/* the big play is a round of black lacquer, its glyph in gold */
.wg__play {
  flex-shrink: 0; width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center;
  background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; color: var(--gold-ink);
  box-shadow: inset 0 0 0 1px #C0963F, 0 12px 22px -12px rgba(20, 4, 2, 0.65), 0 2px 4px -2px rgba(20, 4, 2, 0.3);
}
.wg__play--big { width: 84px; height: 84px; }
.wg__play:active { transform: translateY(1.5px) scale(0.97); filter: brightness(0.8); }
.wg__slow { min-height: 44px; padding: 0 16px; font-size: var(--step--1); font-weight: 600; color: var(--pen); }
.wg__mute { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); width: 100%; padding: 0 4px 0 12px; border-radius: var(--r-inset); background: var(--amber-wash); font-size: var(--step--1); line-height: 1.5; text-align: left; }
.wg__pass { min-height: 44px; padding: 0 10px; font-weight: 600; color: var(--pen); white-space: nowrap; }

.wg__sentence { font-family: var(--font-word); font-size: 1.375rem; line-height: 1.5; text-wrap: balance; }
.wg__mark { background: var(--sun-wash); color: inherit; padding: 0 5px; border-radius: 6px; font-weight: 700; box-shadow: inset 0 -2px 0 var(--sun); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.wg__keep { white-space: nowrap; }
.wg__gap { display: inline-block; min-width: 3.4em; margin: 0 2px; padding: 0 4px; border-bottom: 2px solid var(--pen); color: var(--pen); font-weight: 700; line-height: 1.25; }
.wg__gap--on { border-color: var(--jade); color: var(--jade); }
.wg__gap--right { animation: wg-land 0.24s ease-out; }
@keyframes wg-land { from { transform: translateY(10px); opacity: 0; } }
.wg__zh { font-size: var(--step--1); line-height: 1.55; color: var(--ink-2); text-wrap: balance; }
.wg__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.wg__answer--veil { visibility: hidden; }
.wg__opts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.wg__opts--one { grid-template-columns: 1fr; gap: var(--sp-2); }
.opt { position: relative; min-height: 60px; padding: 8px; font-size: var(--step-0); font-weight: 600; line-height: 1.3; text-align: center; }
.wg__sense { display: inline-block; text-decoration: inherit; }
.opt.en { font-size: 1.1875rem; }
.wg__opts--one .opt { min-height: 50px; }
.opt--wrong { animation: shake 0.3s; }
/* the teacher's circle, over the corner: it takes no room */
.wg__stamp { position: absolute; right: -6px; top: -10px; }

/* the card above has said the word and its meaning: no second speaker here */
.wg__build :deep(.cb__top) { display: none; }
.wg__build { min-height: 142px; }

.wg__form { display: flex; flex-direction: column; gap: var(--sp-2); }
.wg__input { font-family: var(--font-word); font-size: var(--step-2); text-align: center; }
.wg__input:disabled { opacity: 1; -webkit-text-fill-color: currentColor; }
.wg__input--right { color: var(--jade-ink); background: var(--jade-wash); box-shadow: inset 0 0 0 1.5px var(--jade-edge); }
.wg__input--wrong { color: var(--redpen); background: var(--redpen-wash); box-shadow: inset 0 0 0 1.5px var(--rose-edge); text-decoration: line-through; text-decoration-thickness: 1.5px; }
.wg__note { padding: 9px 12px; border-radius: var(--r-inset); background: var(--jade-wash); font-size: var(--step--1); line-height: 1.55; }

/* one row for both, so that nothing moves when one takes the place of the other */
.wg__foot { display: flex; align-items: center; justify-content: center; gap: var(--sp-2); min-height: 52px; }
.wg__idk, .wg__next.btn--sm { --h: 44px; min-height: 44px; min-width: 104px; }
.wg__idk { color: var(--ink-2); }
.wg__help { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 13px; border-radius: 999px; font-size: var(--step--1); font-weight: 600; color: var(--pen); background: var(--pen-wash); white-space: nowrap; }
.wg__help b { font-family: var(--font-word); }
.wg__help + .wg__idk, .wg__help ~ .wg__idk { margin-left: auto; min-width: 0; }
</style>
