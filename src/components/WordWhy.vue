<script setup>
import { ref, computed, onMounted } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import SoundChunks from '@/components/SoundChunks.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import { feedbackFor } from '@/lib/explain'
import { teacherNote, missHistory, AGAIN_AT } from '@/lib/tutor'
import { clipId } from '@/lib/audioTts'
import { keepAffix } from '@/lib/format'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useSettings } from '@/stores/settings'

/**
 * The full explanation of a miss, behind 看完整說明 (v9). Until v8 it was the whole answer to a mistake; nobody read
 * it to the end. Nothing of it was dropped:
 *
 *   what went wrong      a tag and a sentence, then the evidence: the word in the sentence that decides it and the
 *                        four-line rule · the two words side by side · the letters missed
 *   the word             its chunks, every meaning, the sentence it was asked in
 *   what to hang it on   usage, the old memory line, a phrase
 *   問老師                three lines from the tutor (lib/tutor.js) — when they are asked for, never by themselves
 */
const props = defineProps({
  word: { type: Object, required: true },
  /** lib/tasks.js: what was asked */
  task: { type: Object, required: true },
  /** lib/tasks.js judge(): what was answered */
  verdict: { type: Object, required: true },
  /** the word that was picked or typed instead, when the dictionary has it */
  other: { type: Object, default: null }
})
const words = useWords()
const progress = useProgress()
const settings = useSettings()

const card = computed(() => progress.cardOf(props.word.id))
const fb = computed(() => feedbackFor({
  task: props.task, verdict: props.verdict, word: props.word, other: props.other,
  forms: words.forms, card: card.value, zhOf: words.zhOf
}))
const colloc = computed(() => fb.value.colloc[0] || null)

const s = computed(() => props.task.sentence)
const shown = computed(() => {
  if (!s.value) return ''
  const starts = !s.value.before || /(^|[.!?]["”’)]?\s+)["“‘(]*$/.test(s.value.before)
  return starts ? s.value.answer.charAt(0).toUpperCase() + s.value.answer.slice(1) : s.value.answer
})
/** The usage note is about the word's first meaning: not beside a sentence that uses another. */
const usage = computed(() => (s.value?.m ? '' : props.word.usage))

/* ---------------- 問老師 ---------------- */

const note = ref(null)
const waiting = ref(false)
const canAsk = ref(false)

/** What the tutor is asked about: this word, missed this way, in this sentence. */
const question = (() => {
  const { task, verdict, word, other } = props
  const past = progress.recentMisses(word.id)      // earlier days only: today's is the one on the screen
  const recent = past.n + 1
  // a phrase has no sentence: with its gap it stands for one
  const col = task.kind === 'colloc' ? `${task.colloc.before}_____${task.colloc.after}` : ''
  const given = verdict.given || ''
  return {
    wordId: word.id, kind: task.kind, headword: task.headword, pos: task.pos, zh: task.fullGloss,
    sentence: col || (task.sentence ? `${task.sentence.before}_____${task.sentence.after}` : ''),
    sentenceZh: col ? task.colloc.zh || '' : task.sentence?.zh || '',
    given, givenZh: other ? words.zhOf(other.headword) : '', task: task.label, cause: fb.value.label,
    sent: col ? `c:${col}` : task.sentence?.en ? clipId('normal', task.sentence.en) : '',
    again: recent >= AGAIN_AT, history: missHistory({ recent, before: past.given, given })
  }
})()
// a note already written for this very miss costs nothing to show
onMounted(async () => {
  note.value = await teacherNote(question, { savedOnly: true })
  canAsk.value = !note.value && settings.hasGeminiKey
})
async function ask () {
  if (waiting.value) return
  canAsk.value = false
  waiting.value = true
  note.value = await teacherNote(question)
  waiting.value = false
  canAsk.value = !note.value       // no answer (offline, a slow or refused request): it can be asked again
}
</script>

<template>
  <div class="why">
    <p v-if="fb.headline" class="why__head">
      <span class="why__tag" :class="`why__tag--${fb.tone}`">{{ fb.label }}</span>
      <span class="zh">{{ fb.headline }}</span>
    </p>

    <!-- spelling: the right word with the missed letters marked -->
    <p v-if="fb.spell" class="why__spell" aria-label="正確拼法">
      <span v-for="(c, i) in fb.spell" :key="i" :class="c.ok ? 'sp sp--ok' : 'sp sp--bad'">{{ c.ch }}</span>
    </p>

    <!-- the cue in the sentence -->
    <p v-if="fb.why" class="why__cue zh" :class="{ 'why__cue--soft': !fb.cueFound }">{{ fb.why }}</p>

    <!-- the two words side by side -->
    <div v-if="fb.contrast" class="vs">
      <div class="vs__row vs__row--mine">
        <span class="vs__mark" aria-hidden="true">✕</span>
        <div class="vs__body">
          <p class="vs__w">
            <b v-if="fb.contrast.letters" class="en"><span v-for="(c, i) in fb.contrast.letters[0]" :key="i" :class="{ dif: c.diff }">{{ c.ch }}</span></b>
            <b v-else class="en">{{ fb.contrast.mine.headword }}</b>
            <span class="vs__pos">{{ fb.contrast.mine.pos }}</span><span class="zh">{{ fb.contrast.mine.zh }}</span>
          </p>
          <p v-if="fb.contrast.mine.ex" class="vs__ex">{{ fb.contrast.mine.ex.en }}</p>
        </div>
      </div>
      <div class="vs__row vs__row--right">
        <span class="vs__mark" aria-hidden="true">○</span>
        <div class="vs__body">
          <p class="vs__w">
            <b v-if="fb.contrast.letters" class="en"><span v-for="(c, i) in fb.contrast.letters[1]" :key="i" :class="{ dif: c.diff }">{{ c.ch }}</span></b>
            <b v-else class="en">{{ fb.contrast.right.headword }}</b>
            <span class="vs__pos">{{ fb.contrast.right.pos }}</span><span class="zh">{{ fb.contrast.right.zh }}</span>
          </p>
          <p v-if="fb.contrast.right.ex" class="vs__ex">{{ fb.contrast.right.ex.en }}</p>
        </div>
      </div>
    </div>

    <!-- the four-line rule, for a part-of-speech miss -->
    <table v-if="fb.formTable" class="rule">
      <caption class="zh">看空格前後一個字</caption>
      <tbody><tr v-for="r in fb.formTable" :key="r[1]"><td class="en">{{ r[0] }}</td><td class="zh">→ {{ r[1] }}</td></tr></tbody>
    </table>

    <!-- the word -->
    <div class="why__word">
      <SoundChunks :word="word.headword" size="sm" />
      <p class="why__means"><span v-for="(m, i) in word.meanings" :key="i"><i class="why__pos">{{ m.pos }}</i><span class="zh">{{ m.zh }}</span></span></p>
    </div>
    <div v-if="s" class="why__ex">
      <p class="why__en">{{ s.before }}<mark>{{ shown }}</mark>{{ s.after }}</p>
      <AudioButton :text="s.en" size="sm" />
      <p class="why__zh zh">{{ s.zh }}</p>
    </div>

    <p v-if="usage" class="why__line zh"><span class="why__k">用法</span><span>{{ keepAffix(usage) }}</span></p>
    <p v-if="fb.hook" class="why__line zh"><span class="why__k">記法</span><span>{{ fb.hook }}</span></p>
    <p v-if="colloc" class="why__line">
      <span class="why__k zh">搭配</span><b class="en">{{ colloc.en }}</b><span class="zh dim">{{ colloc.zh }}</span>
      <AudioButton :text="colloc.en" size="sm" />
    </p>
    <p v-if="fb.tip" class="why__line zh"><span class="why__k">訣竅</span><span>{{ fb.tip }}</span></p>

    <!-- the tutor -->
    <div v-if="note || waiting" class="tutor" :class="{ 'tutor--wait': !note }" aria-live="polite">
      <span class="tutor__k zh">老師補充</span>
      <template v-if="note"><p v-for="(l, i) in note" :key="i" class="zh">{{ l }}</p></template>
      <template v-else><i /><i /><i /></template>
    </div>
    <button v-else-if="canAsk" class="tutor-ask zh" data-act="ask-teacher" @click="ask"><UiIcon name="ask" tight />還是不懂？問老師</button>

    <p v-if="fb.misses >= 2" class="why__n zh" :class="{ 'why__n--leech': fb.leech }">
      {{ fb.leech ? `這個字忘過 ${fb.misses} 次了，錯題本裡可以專門練它。` : `這個字忘過 ${fb.misses} 次了。` }}
    </p>
  </div>
</template>

<style scoped>
.why { display: flex; flex-direction: column; gap: 10px; font-size: var(--step--1); line-height: 1.6; }
.why__head { display: flex; align-items: baseline; gap: 8px; font-weight: 600; }
.why__tag { flex-shrink: 0; font-size: var(--step--2); font-weight: 700; padding: 1px 9px; border-radius: 999px; background: var(--surface-3); color: var(--ink-2); }
.why__tag--amber { background: var(--amber-wash); color: var(--amber); }
.why__tag--rose { background: var(--rose-wash); color: var(--rose); }
.why__tag--blue { background: var(--pen-wash); color: var(--pen); }
.en { font-family: var(--font-word); }

.why__spell { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; letter-spacing: 0.04em; line-height: 1.3; }
.sp--ok { color: var(--ink); }
.sp--bad { color: var(--redpen); box-shadow: inset 0 -3px 0 var(--rose-edge); }

.why__cue { padding: 9px 12px; border-radius: var(--r-inset); background: var(--amber-wash); color: var(--ink); font-weight: 600; }
.why__cue--soft { background: var(--surface-2); font-weight: 400; }

.vs { display: flex; flex-direction: column; border-radius: var(--r-inset); overflow: hidden; box-shadow: inset 0 0 0 1px var(--rule); }
.vs__row { display: grid; grid-template-columns: 22px 1fr; gap: 6px; padding: 8px 12px; align-items: start; }
.vs__row + .vs__row { box-shadow: inset 0 1px 0 var(--rule); }
.vs__row--right { background: var(--jade-wash); }
.vs__mark { font-weight: 700; line-height: 1.7; }
.vs__row--mine .vs__mark { color: var(--redpen); }
.vs__row--right .vs__mark { color: var(--jade); }
.vs__w { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.vs__w b { font-size: var(--step-0); }
.vs__row--mine .vs__w b { text-decoration: line-through; text-decoration-color: var(--rose-edge); }
.vs__pos { font-family: var(--font-word); font-size: var(--step--2); color: var(--ink-3); }
.vs__ex { font-family: var(--font-word); font-size: var(--step--1); color: var(--ink-2); line-height: 1.45; }
.dif { color: var(--redpen); box-shadow: inset 0 -2px 0 var(--rose-edge); }
.vs__row--right .dif { color: var(--jade); box-shadow: inset 0 -2px 0 var(--jade-edge); }

.rule { border-radius: var(--r-inset); background: var(--surface-2); padding: 8px 12px; border-collapse: separate; border-spacing: 0; width: 100%; }
.rule caption { padding: 0 0 4px; text-align: left; font-weight: 600; }
.rule td { padding: 3px 0; vertical-align: top; }
.rule td:first-child { padding-right: 10px; }
.rule td:last-child { white-space: nowrap; font-weight: 600; color: var(--amber); }

.why__word { display: flex; flex-direction: column; gap: 6px; padding-top: 4px; }
.why__means { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 14px; font-size: var(--step-0); font-weight: 600; }
.why__pos { font-family: var(--font-word); font-style: normal; font-weight: 400; font-size: 0.75em; color: var(--ink-3); margin-right: 5px; }
.why__ex { display: grid; grid-template-columns: 1fr auto; align-items: start; gap: 2px 8px; padding: 10px 12px; border-radius: var(--r-inset); background: var(--surface-2); }
.why__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; }
.why__en mark { background: var(--sun-wash); color: inherit; padding: 0 4px; border-radius: 5px; font-weight: 700; }
.why__zh { grid-column: 1 / -1; color: var(--ink-2); }

.why__line { display: flex; align-items: baseline; gap: 8px; }
.why__line .audio { align-self: center; margin-left: auto; }
.why__k { flex-shrink: 0; font-size: var(--step--2); font-weight: 700; color: var(--ink-3); }

.tutor { display: flex; flex-direction: column; gap: 2px; padding: 9px 12px; border-radius: var(--r-inset); background: var(--pen-wash); }
.tutor__k { font-size: var(--step--2); font-weight: 700; color: var(--pen); }
.tutor--wait i { display: block; height: 10px; margin: 5px 0; border-radius: 5px; background: linear-gradient(90deg, var(--surface-3), var(--surface-2), var(--surface-3)); background-size: 200% 100%; animation: shimmer 1.1s linear infinite; }
.tutor--wait i:nth-child(3) { width: 82%; } .tutor--wait i:nth-child(4) { width: 64%; }
@keyframes shimmer { to { background-position: -200% 0; } }
.tutor-ask { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 16px; border-radius: 999px; background: var(--pen-wash); color: var(--pen); font-weight: 600; }

.why__n { font-size: var(--step--2); color: var(--ink-3); }
.why__n--leech { color: var(--redpen); font-weight: 600; }
</style>
