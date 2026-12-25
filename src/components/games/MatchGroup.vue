<script setup>
import { ref, computed, watch } from 'vue'
import MissSheet from '@/components/games/MissSheet.vue'
import PenMark from '@/components/ui/PenMark.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import { useWordFollow } from '@/composables/useWordFollow'
import { useWordGroup } from '@/composables/useWordGroup'
import { usePromptSound } from '@/composables/usePromptSound'
import { taskFor } from '@/lib/tasks'
import { causeOf } from '@/lib/followup'
import { chipOf, chipParts } from '@/lib/stockScreen'
import { takeChip } from '@/lib/reviewSet'
import { prefetch } from '@/lib/tts'
import { tapsHeld } from '@/lib/tapGuard'
import { useToast } from '@/stores/toast'
import { useWords } from '@/stores/words'

/**
 * Match (v9): up to five words and seven meanings on one screen, two or three of which belong to none of them — the
 * shape 大掃除 has had since v7.4.1 (views/StockView.vue). The word in the ring is asked now: a tap on a meaning
 * answers it, judged at once; every word has its own 不認得; any other word may be tapped to come first.
 *
 * A word asked by ear shows a speaker instead of its letters. It plays when its turn comes, and is written out once it
 * has been answered. One whose sound never came is not marked (composables/usePromptSound.js).
 *
 * A right answer takes its meaning up into the word's row. What belongs to a missed word is not shown before the last
 * one is answered: it would give the others away.
 *
 * `practice` (new words, the rescue at the end of a set): nothing is graded, a wrong choice may be put right, and a
 * word that has been found is said.
 */
const props = defineProps({
  /** lib/reviewSet.js: { items: [{ id, word, turn }], words: [{ id, headword, ear, ok? }], chips: [{ id, zh }] } */
  screen: { type: Object, required: true },
  title: { type: String, required: true },
  practice: { type: Boolean, default: false },
  /** example questions that may still be asked */
  follows: { type: Number, default: 0 },
  src: { type: String, default: 'review' }
})
/** answer: as WordGame's, with the word's `id` · done: the ids of the missed words that had an example question */
const emit = defineEmits(['answer', 'done'])
const words = useWords()
const toast = useToast()
const { followOf } = useWordFollow(props.src)
const { unheard, trouble, reset: newPrompt, ask: play, say } = usePromptSound()

const rows = props.screen.words
const itemOf = id => props.screen.items.find(it => it.id === id)
const rowOf = id => rows.find(w => w.id === id)
const secret = ref(false)      // a word is being built from memory on a sheet: not to be seen here

/** A miss: what the sheet says and asks, and what the full explanation needs. */
function missOf ({ id, unknown, given, other }) {
  const { word, turn = 0 } = itemOf(id)
  const { ear } = rowOf(id)
  const o = other ? words.get(other) : null
  const task = taskFor({ word, mode: ear ? 'listen' : 'meaning', forms: words.forms, turn })
  return {
    follow: followOf({ word, kind: 'match', ear, unknown, given, other: o }),
    about: { word, task, verdict: { correct: false, unknown, given }, other: o }
  }
}

const { got, current, ended, slips, flash, sheet, told, choose, takes, settle, nextSheet, leave } = useWordGroup(rows.map(w => w.id), {
  practice: props.practice, follows: props.follows, missOf,
  onAnswer: ({ other, ...a }) => {
    const { ear } = rowOf(a.id)
    const cause = a.correct || a.void ? '' : causeOf({ word: itemOf(a.id).word, other: other && words.get(other), unknown: a.unknown, ear })
    emit('answer', { ...a, mode: ear ? 'listen' : 'meaning', kind: 'match', cause, confusedWith: other })
  },
  onDone: asked => emit('done', asked)
})
prefetch(rows.map(w => w.headword))

/** The word whose turn it is, when it is asked by ear, is played. */
watch(current, id => {
  newPrompt()
  if (rowOf(id)?.ear) play(rowOf(id).headword)
}, { immediate: true })

/** Which meaning is whose. (Of two new words that mean the same, either may take the other's.) */
const own = ref(Object.fromEntries(rows.map(w => [w.id, w.id])))
/** Taken: it stands beside its word now. */
const taken = c => rows.some(w => got.value[w.id] === 'right' && own.value[w.id] === c.id)
/** Practice: twice wrong, or 不認得 — the right one shows itself. */
const shown = computed(() => (props.practice && slips.value[current.value] >= 2 ? own.value[current.value] : null))

function pick (c) {
  if (taken(c) || !takes(c.id)) return
  const w = rowOf(current.value)
  if (w.ear && unheard.value) return passOver(w.id, true)
  const after = takeChip(own.value, rows, w.id, c.id)
  if (after) own.value = after
  if (after && props.practice) say(w.headword)
  settle(w.id, { correct: !!after, given: c.zh, other: after ? null : c.id, key: c.id })
}
function dontKnow (id) {
  if (tapsHeld() || got.value[id]) return
  if (props.practice) choose(id)
  settle(id, { correct: false, unknown: true })
}
/** Its sound never came: written out, not marked, asked another day. */
function passOver (id, said = false) {
  if (tapsHeld()) return
  if (said) toast.info('這個字的聲音還沒播出來，沒有計分')
  settle(id, { void: true })
}
/** A tap on a word: its turn, and by ear its sound again. An answered one is said. */
function tapWord (w) {
  if (tapsHeld()) return
  if (got.value[w.id]) return say(w.headword)
  if (current.value === w.id) { if (w.ear) play(w.headword) } else choose(w.id)
}

const reads = w => !w.ear || !!got.value[w.id]
/** The meanings beside the word: of a right one at once, of the others when all are answered. */
const beside = w => (got.value[w.id] === 'right' || (ended.value && got.value[w.id]) ? chipParts(chipOf(itemOf(w.id).word)) : null)
</script>

<template>
  <section class="mg" data-q="match" :data-ref="current ? `word:${current}` : null" :data-state="ended ? 'done' : 'ask'">
    <p class="mg__ask zh">{{ title }}</p>
    <ol class="mg__words card" :class="{ 'mg--veil': secret }">
      <li
        v-for="w in rows" :key="w.id" class="mg__row" :data-row="w.id"
        :class="[got[w.id] && `mg__row--${got[w.id]}`, { 'mg__row--now': current === w.id }]" :aria-current="current === w.id || null"
      >
        <button class="mg__word" :aria-label="reads(w) ? null : '聽這個字'" @click="tapWord(w)">
          <span class="mg__mark"><PenMark v-if="got[w.id] === 'right' || got[w.id] === 'wrong'" :kind="got[w.id]" :size="26" /></span>
          <span v-if="reads(w)" class="mg__text" :class="{ 'mg__text--long': w.headword.length > 11 }">{{ w.headword }}</span>
          <span v-else class="mg__ear"><UiIcon name="speakerWaves" tight /></span>
          <span v-if="w.ear && current === w.id && trouble" class="mg__late zh">{{ trouble === 'mute' ? '沒有聲音，再按一次' : '聲音還在路上' }}</span>
        </button>
        <span v-if="beside(w)" class="mg__zh zh"><span v-for="p in beside(w)" :key="p" class="mg__sense">{{ p }}</span></span>
        <button v-else-if="w.ear && current === w.id && trouble" class="btn btn--ghost btn--sm zh mg__idk" data-act="skip" @click="passOver(w.id)">先跳過</button>
        <button v-else-if="!got[w.id]" class="btn btn--ghost btn--sm zh mg__idk" data-act="unknown" @click="dontKnow(w.id)">不認得</button>
      </li>
    </ol>

    <div class="mg__low">
      <div class="mg__chips" :class="{ 'mg--veil': told }">
        <button
          v-for="c in screen.chips" :key="c.id" class="opt zh" data-opt
          :class="{ 'opt--mute': taken(c) || ended, 'opt--wrong': flash === c.id, 'opt--right': shown === c.id }"
          :disabled="ended || taken(c)" @click="pick(c)"
        ><span v-for="p in chipParts(c.zh)" :key="p" class="mg__sense">{{ p }}</span></button>
      </div>
      <button v-if="told" class="btn btn--primary btn--block zh mg__next" data-next @click="tapsHeld() || leave()">繼續</button>
    </div>

    <MissSheet v-if="sheet" :key="sheet.follow.ref" :follow="sheet.follow" :about="sheet.about" @secret="secret = $event" @next="nextSheet" />
  </section>
</template>

<style scoped>
.mg { display: flex; flex-direction: column; gap: var(--sp-3); }
.mg--veil { visibility: hidden; }
.mg__ask { font-size: 0.9375rem; font-weight: 700; line-height: 1.5; color: var(--ink); }

/* the words one under another; the one asked now lies on a wash of gold leaf, ringed in gold */
.mg__words { list-style: none; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
/* no corner leaf: it would lie on the first 不認得 */
.mg__words.card::after { content: none; }
.mg__row { display: flex; align-items: center; gap: var(--sp-2); min-height: 48px; padding-right: 4px; border-radius: var(--r-inset); transition: background 0.2s, box-shadow 0.2s; }
.mg__row--now { background: rgba(192, 150, 63, 0.12); box-shadow: inset 0 0 0 1px rgba(192, 150, 63, 0.8); }
/* (as wide as its word; the meaning has the rest, on two lines if need be) */
.mg__word { flex: 1 0 auto; display: flex; align-items: center; gap: var(--sp-2); min-height: 48px; padding-left: 8px; text-align: left; touch-action: manipulation; }
.mg__mark { flex: none; display: grid; place-items: center; width: 26px; height: 26px; }
.mg__text { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; line-height: 1.1; white-space: nowrap; color: var(--ink); }
.mg__text--long { font-size: var(--step-1); }
.mg__row--right .mg__text { color: var(--ink-2); }
.mg__row--wrong .mg__text { color: var(--redpen); }
.mg__ear { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; color: var(--pen); background: var(--pen-wash); }
.mg__row--now .mg__ear { color: var(--gold-ink); background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; box-shadow: inset 0 0 0 1px #C0963F; }
.mg__late { font-size: var(--step--1); color: var(--ink-2); }
.mg__zh { flex: 0 1 auto; min-width: 0; padding-right: 8px; font-size: var(--step--1); line-height: 1.3; text-align: right; color: var(--ink-2); animation: mg-up 0.25s ease-out; }
.mg__row--wrong .mg__zh { font-weight: 600; color: var(--jade-ink); }
@keyframes mg-up { from { transform: translateY(8px); opacity: 0; } }
/* a clear-glass pill as tall as the tap it takes */
.mg__idk { --h: 44px; flex: none; min-height: 44px; padding: 0 var(--sp-3); color: var(--ink-2); }

.mg__low { position: relative; }
.mg__chips { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.opt { min-height: 48px; padding: 6px var(--sp-2); font-size: var(--step-0); font-weight: 600; line-height: 1.3; text-align: center; touch-action: manipulation; }
.mg__sense { display: inline-block; text-decoration: inherit; }
.opt--wrong { animation: shake 0.3s; }
/* 繼續 comes where the meanings were: nothing moves */
.mg__next { position: absolute; left: 0; right: 0; top: 0; }
</style>
