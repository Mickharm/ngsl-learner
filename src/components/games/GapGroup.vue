<script setup>
import { ref } from 'vue'
import MissSheet from '@/components/games/MissSheet.vue'
import PenMark from '@/components/ui/PenMark.vue'
import { useWordFollow } from '@/composables/useWordFollow'
import { useWordGroup } from '@/composables/useWordGroup'
import { usePromptSound } from '@/composables/usePromptSound'
import { taskFor } from '@/lib/tasks'
import { causeOf } from '@/lib/followup'
import { prefetch } from '@/lib/tts'
import { clipId } from '@/lib/audioTts'
import { tapsHeld } from '@/lib/tapGuard'
import { useWords } from '@/stores/words'

/**
 * Gap (v9): three or four sentences with a word missing, their Chinese under them, and one bank for all — the missing
 * words and two more. Which word goes where is a question of meaning: nothing in the bank is a relative of a missing
 * word, or would fit another sentence of the screen (lib/reviewSet.js, lib/alike.js).
 *
 * The sentence in the ring is asked now; a tap on a word puts it in and judges it at once, and a sentence that is whole
 * is read aloud. What belongs into a missed gap is not shown before the last one is answered.
 */
const props = defineProps({
  /** lib/reviewSet.js: { items: [{ id, word, turn, s }], rows: [{ id, s }], bank: [{ id, text }] } */
  screen: { type: Object, required: true },
  title: { type: String, required: true },
  /** example questions that may still be asked */
  follows: { type: Number, default: 0 },
  src: { type: String, default: 'review' }
})
/** as MatchGroup's */
const emit = defineEmits(['answer', 'done'])
const words = useWords()
const { followOf } = useWordFollow(props.src)
const { say } = usePromptSound()

/** A sentence is read to its end, but nobody waits longer than this for the next screen. */
const READ_MS = 4000

const rows = props.screen.rows
const itemOf = id => props.screen.items.find(it => it.id === id)
const secret = ref(false)

function missOf ({ id, unknown, given, other }) {
  const { word, turn = 0, s } = itemOf(id)
  const o = other ? words.get(other) : null
  const task = taskFor({ word, mode: 'recall', forms: words.forms, turn })
  return {
    follow: followOf({ word, kind: 'gap', unknown, given, other: o, s, seen: rows.map(r => r.s.en) }),
    about: { word, task, verdict: { correct: false, unknown, given }, other: o }
  }
}

const { got, current, ended, flash, sheet, told, choose, takes, settle, nextSheet, leave } = useWordGroup(rows.map(r => r.id), {
  follows: props.follows, missOf,
  onAnswer: ({ other, ...a }) => {
    const { word, s } = itemOf(a.id)
    const cause = a.correct ? '' : causeOf({ word, other: other && words.get(other), unknown: a.unknown })
    emit('answer', { ...a, mode: 'recall', kind: 'gap', cause, confusedWith: other, sent: clipId('normal', s.en) })
  },
  onDone: asked => emit('done', asked)
})
prefetch(rows.map(r => r.s.en))

const put = ref({})            // id of a sentence → the word tapped for it
const used = id => got.value[id] === 'right'

function pick (b) {
  if (used(b.id) || !takes(b.id)) return
  const id = current.value
  const ok = b.id === id
  put.value = { ...put.value, [id]: b.text }
  const read = ok && Promise.race([say(rows.find(r => r.id === id).s.en), new Promise(resolve => setTimeout(resolve, READ_MS))])
  settle(id, { correct: ok, given: b.text, other: ok ? null : b.id, key: b.id }, read)
}
function dontKnow () {
  if (tapsHeld() || !current.value) return
  settle(current.value, { correct: false, unknown: true })
}
function tapRow (r) {
  if (tapsHeld()) return
  // whole: read once more
  if (got.value[r.id] === 'right' || (ended.value && got.value[r.id])) say(r.s.en)
  else choose(r.id)
}

/** What stands in the gap: the right word when it was found, or when all are answered; until then what was tapped. */
const inGap = r => (got.value[r.id] === 'right' || (ended.value && got.value[r.id]) ? r.s.answer : put.value[r.id] || '')
const cap = (r, t) => (!r.s.before || /(^|[.!?]["”’)]?\s+)["“‘(]*$/.test(r.s.before) ? t.charAt(0).toUpperCase() + t.slice(1) : t)
/** What touches the gap (a quote, a comma) stays on its line. */
const lead = r => r.s.before.match(/\S+$/)?.[0] || ''
const tail = r => r.s.after.match(/^\S+/)?.[0] || ''
</script>

<template>
  <section class="gp" data-q="gap" :data-ref="current ? `word:${current}` : null" :data-state="ended ? 'done' : 'ask'">
    <p class="gp__ask zh">{{ title }}</p>
    <ol class="gp__rows card" :class="{ 'gp--veil': secret }">
      <li v-for="r in rows" :key="r.id" class="gp__row" :data-row="r.id" :class="[got[r.id] && `gp__row--${got[r.id]}`, { 'gp__row--now': current === r.id }]" :aria-current="current === r.id || null">
        <button class="gp__tap" @click="tapRow(r)">
          <span class="gp__en">{{ r.s.before.slice(0, r.s.before.length - lead(r).length) }}<span class="gp__keep">{{ lead(r) }}<span class="gp__gap"><span class="gp__sr">空格</span><span :key="inGap(r)" class="gp__in">{{ cap(r, inGap(r)) || '\u200B' }}</span></span>{{ tail(r) }}</span>{{ r.s.after.slice(tail(r).length) }}</span>
          <span class="gp__zh zh">{{ r.s.zh }}</span>
          <PenMark v-if="got[r.id]" class="gp__mark" :kind="got[r.id]" :size="26" />
        </button>
      </li>
    </ol>

    <div class="gp__low">
      <div class="gp__bank" :class="{ 'gp--veil': told }">
        <button
          v-for="b in screen.bank" :key="b.id" class="wtile gp__word" data-opt
          :class="{ 'gp__word--used': used(b.id) || ended, 'gp__word--wrong': flash === b.id }" :disabled="used(b.id) || ended" @click="pick(b)"
        >{{ b.text }}</button>
      </div>
      <button v-if="told" class="btn btn--primary btn--block zh gp__next" data-next @click="tapsHeld() || leave()">繼續</button>
    </div>
    <div class="gp__foot"><button v-if="!ended" class="btn btn--ghost btn--sm zh gp__idk" data-act="unknown" @click="dontKnow">不知道</button></div>

    <MissSheet v-if="sheet" :key="sheet.follow.ref" :follow="sheet.follow" :about="sheet.about" @secret="secret = $event" @next="nextSheet" />
  </section>
</template>

<style scoped>
.gp { display: flex; flex-direction: column; gap: var(--sp-3); }
.gp--veil { visibility: hidden; }
.gp__ask { font-size: 0.9375rem; font-weight: 700; line-height: 1.5; color: var(--ink); }

.gp__rows { list-style: none; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
.gp__rows.card::after { content: none; }
.gp__row { border-radius: var(--r-inset); transition: background 0.2s, box-shadow 0.2s; }
/* the one asked now, as in MatchGroup */
.gp__row--now { background: rgba(192, 150, 63, 0.12); box-shadow: inset 0 0 0 1px rgba(192, 150, 63, 0.8); }
.gp__tap { position: relative; display: block; width: 100%; padding: 8px 34px 8px 10px; text-align: left; touch-action: manipulation; }
.gp__en { display: block; font-family: var(--font-word); font-size: 1.0625rem; line-height: 1.45; color: var(--ink); text-wrap: pretty; }
.gp__keep { white-space: nowrap; }
.gp__gap { display: inline-block; min-width: 4.2em; margin: 0 2px; padding: 0 4px; border-bottom: 2px solid var(--rule-strong); line-height: 1.25; text-align: center; font-weight: 700; }
.gp__row--now .gp__gap { border-color: var(--pen); }
.gp__in { display: inline-block; animation: gp-land 0.22s ease-out; }
@keyframes gp-land { from { transform: translateY(10px); opacity: 0; } }
.gp__row--right .gp__gap { border-color: var(--jade); color: var(--jade); }
.gp__row--wrong .gp__gap { border-color: var(--redpen); color: var(--redpen); text-decoration: line-through; text-decoration-thickness: 1px; }
.gp[data-state="done"] .gp__row--wrong .gp__gap { border-color: var(--jade); color: var(--jade); text-decoration: none; }
.gp__zh { display: block; margin-top: 1px; font-size: 0.8125rem; line-height: 1.45; color: var(--ink-2); }
.gp__mark { position: absolute; right: 6px; top: 8px; }
.gp__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.gp__low { position: relative; }
/* a line of text made of tiles: only text can be balanced */
.gp__bank { text-align: center; text-wrap: balance; line-height: 0; margin: 0 -4px; }
.gp__word { display: inline-flex; align-items: center; justify-content: center; vertical-align: top; margin: 4px; height: 46px; padding: 0 14px; font-family: var(--font-word); font-size: 1.125rem; font-weight: 600; line-height: 1; touch-action: manipulation; }
.gp__word--used { opacity: 0.25; box-shadow: none; }
.gp__word--wrong { background: linear-gradient(var(--redpen-wash), var(--redpen-wash)), #FCF5E7; box-shadow: inset 0 0 0 1.5px var(--rose-edge); color: var(--redpen); animation: shake 0.3s; }
.gp__next { position: absolute; left: 0; right: 0; top: 0; }
.gp__foot { display: flex; justify-content: center; min-height: 44px; }
.gp__idk { --h: 44px; min-height: 44px; min-width: 104px; color: var(--ink-2); }
/* a small phone: four sentences, a bank of three rows (one set in ten has words that long) and 不知道 fit under one another */
@media (max-height: 700px) {
  .gp { gap: var(--sp-2); }
  .gp__rows { gap: 0; }
  .gp__tap { padding-top: 4px; padding-bottom: 4px; }
  .gp__word { height: 44px; margin: 3px; }
}
</style>
