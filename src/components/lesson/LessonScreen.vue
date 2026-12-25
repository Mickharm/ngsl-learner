<script setup>
import { ref, shallowRef, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useSession } from '@/stores/session'
import { useProgress, todayKey } from '@/stores/progress'
import { useLessons } from '@/stores/lessons'
import SessionHeader from '@/components/SessionHeader.vue'
import SoundChunks from '@/components/SoundChunks.vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import FollowUp from '@/components/ui/FollowUp.vue'
import RuleCard from '@/components/ui/RuleCard.vue'
import ResultCard from './ResultCard.vue'
import RuleLine from './RuleLine.vue'
import { composeLesson, followFor, keyOf, FOLLOWS } from '@/lib/lesson'
import { refOf } from '@/lib/subs'
import { TYPES } from '@/lib/day'
import { hasRecorded } from '@/lib/audioTts'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { sfx } from '@/lib/sfx'

/**
 * v9 — 今日一課, the one screen of its four kinds:
 *
 *   rule     the rule in three lines (components/ui/RuleCard.vue)
 *   more     the old teaching page of the unit, for who asks for it (slot `more`)
 *   ask      five questions on it, then up to four on sub-rules missed before (lib/lesson.js); a mistake gets its
 *            reason and one example question, at most three of those in a lesson
 *   result   one line, and the rule to go home with
 *
 * What makes a kind comes from its view: the units and their schedule (`store`), the questions (`source`), how one
 * is drawn (`game`) and the teaching page.
 *
 * ?phase=1 is today's lesson: it counts for the day, and is kept as it goes, so that it can be left and taken up
 * again. The unit, and whether it counts, are fixed when the screen opens (v7.0.5): finishing a unit moves
 * `todayUnit` on, and a unit can come due on the minute clock in the middle of a lesson. Anything else — from
 * 課本目錄, from 錯題本, or the day's row once it is done — is practice: it is graded, it ticks nothing.
 */
const props = defineProps({
  type: { type: String, required: true },       // lib/day.js TYPES
  store: { type: Object, required: true },
  source: { type: Object, required: true },
  game: { type: Object, required: true },
  /** the query that names a unit */
  param: { type: String, default: 'unit' }
})

const router = useRouter()
const route = useRoute()
const session = useSession()
const progress = useProgress()
const lessons = useLessons()

const label = TYPES[props.type].label
const inDay = route.query.phase === '1'
const step = ref('rule')            // rule | more | ask | result
const unitId = ref('')
const counts = ref(false)
let on = ''                         // the day it was opened on

/**
 * { type, unit, seed, qs, got, shown, follows, keep }
 * got: right or wrong, question by question · shown: the examples there were · keep: what the first mistake was about
 */
const run = shallowRef(null)
const at = ref(0)                   // the question on the screen
const answer = shallowRef(null)     // it has been answered: what the sheet says

const card = computed(() => (unitId.value ? props.source.card(unitId.value) : null))
const total = computed(() => run.value?.qs.length || 0)
const q = computed(() => run.value?.qs[at.value] || null)
const right = computed(() => run.value?.got.filter(Boolean).length || 0)
/** A question on an earlier unit says which: that is half of what it asks. */
const from = computed(() => (q.value && q.value.unit !== unitId.value ? props.store.all.find(u => u.id === q.value.unit)?.title.split(/[：（]/)[0] || '' : ''))

function open () {
  const done = session.isDone('lesson')
  const today = session.fixLesson(props.type)
  on = session.phase.day
  if (inDay) {
    // (null: a link of another day, whose lesson was of this type)
    if (!today) return router.replace('/')
    unitId.value = today
    counts.value = !done
    const kept = counts.value && session.kept('lesson')
    if (kept?.type === props.type && kept.unit === today && kept.qs?.length) {
      run.value = kept
      if (kept.got.length >= kept.qs.length) { finish(); step.value = 'result' }
    }
    return
  }
  const asked = props.store.all.find(u => u.id === route.query[props.param])?.id
  const may = asked && (asked === today || props.store.mayOpen?.(asked) !== false)
  unitId.value = may ? asked : (!done && today) || props.store.todayUnit?.id || ''
  if (!unitId.value) router.replace('/courses')
}

function begin () {
  if (!run.value) {
    const seed = Date.now() % 1e9
    const units = props.store.learned.map(u => u.id)
    run.value = { type: props.type, unit: unitId.value, seed, qs: composeLesson(props.source, { unit: unitId.value, units, subs: lessons.subs, seed }), got: [], shown: [], follows: 0, keep: null }
    save()
  }
  at.value = run.value.got.length
  step.value = 'ask'
  holdTaps()
}
function save () {
  if (!counts.value) return
  session.keep('lesson', run.value, on)
  if (run.value.got.length) session.setPart('lesson', { done: run.value.got.length, total: total.value }, on)
}

/** Written down with the answer, not with 繼續: a page that ends in between asks nothing twice and loses nothing. */
function answered (a) {
  if (answer.value) return
  const asked = q.value
  const day = todayKey()
  sfx(a.ok ? 'good' : 'bad')
  // words sorted into piles are of several sub-rules, each with its own tally
  for (const c of a.cards || [{ sub: asked.sub, key: asked.key, ok: a.ok }]) lessons.noteSub({ ref: refOf(asked.unit, c.sub), key: c.key, right: c.ok, day })
  if (asked.unit !== unitId.value) lessons.observe(asked.unit, a.ok)
  if (counts.value) progress.bumpDay({ grammar_correct: a.ok ? 1 : 0, grammar_total: 1 })

  const r = { ...run.value, got: [...run.value.got, a.ok] }
  const about = { ...asked, ...(a.sub ? { sub: a.sub, about: a.about } : {}) }
  let follow = null
  if (!a.ok) {
    progress.logDetail('item', asked.unit, { src: props.type === 'essentials' ? 'essential' : props.type, type: asked.type, key: asked.key, chose: String(a.chose || '').slice(0, 120) })
    follow = followFor(about, a, { source: props.source, subs: lessons.subs, used: [...r.qs.map(keyOf), ...r.shown], seed: r.seed + r.got.length, ask: r.follows < FOLLOWS })
    if (follow.evidence && !hasRecorded(follow.evidence.en)) follow.evidence = null
    if (follow.q) { r.follows++; r.shown = [...r.shown, follow.q.ref] }
    if (!r.keep && asked.unit === unitId.value) r.keep = { line: follow.reason, eg: props.source.proof(about) }
  }
  run.value = r
  answer.value = { ok: a.ok, follow, note: a.ok ? null : props.source.note(about, a.chose) }
  save()
  if (r.got.length >= r.qs.length) finish()
}

/** The example after a mistake was answered. Asked today, but no proof of anything: it stood under its reason. */
function exampled ({ ok, void: silent }) {
  const f = answer.value?.follow
  if (!f?.q || ok == null || silent) return
  lessons.noteExample({ ref: f.ref, key: f.q.ref.slice(f.q.ref.indexOf(':') + 1), day: todayKey() })
  progress.logDetail('follow', f.ref, { k: f.cause, ok, src: f.src })
}

function next () {
  holdTaps()        // the next question comes up under the finger
  answer.value = null
  if (run.value.got.length >= total.value) { step.value = 'result'; return }
  at.value = run.value.got.length
}

/** With the last answer. The unit's own questions say when it comes back; the earlier ones have been counted one by one. */
let finished = false
function finish () {
  if (finished) return
  finished = true
  const own = run.value.qs.filter(x => x.unit === unitId.value).length
  props.store.submit(unitId.value, { correct: run.value.got.slice(0, own).filter(Boolean).length, total: own, slot: counts.value })
  if (!counts.value) return
  session.markDone('lesson', on)
  session.keep('lesson', null, on)
}

/** What to go home with: the rule of the first mistake, or the first line of the card; and a sentence it is seen in. */
const keep = computed(() => {
  if (run.value?.keep) return run.value.keep
  const [en, zh] = card.value.eg[0] || [card.value.words[0].w, card.value.words[0].zh]
  return { line: card.value.rule[0], eg: { en, zh } }
})

/* ---------- the ways out ---------- */

const goBack = () => (window.history.state?.back ? router.back() : router.push('/courses'))
const quit = () => (inDay ? router.push('/') : goBack())
/** ‹: out of the teaching page to the rule, out of a lesson to where it was opened. */
function back () {
  if (step.value !== 'more') return quit()
  step.value = 'rule'
}
const onward = () => { if (!tapsHeld()) router.push(session.nextRoute('lesson')) }

open()
onMounted(() => session.startClock())
onUnmounted(() => session.stopClock())
</script>

<template>
  <div class="ls" :data-screen="type" :data-step="step">
    <SessionHeader :title="label" :current="step === 'ask' ? at + 1 : 0" :total="step === 'ask' ? total : 0" :exit-label="step === 'more' ? '回到規則' : '離開'" :exit-action="back" />

    <main v-if="unitId" class="shell ls__main">
      <template v-if="step === 'rule'">
        <RuleCard :title="card.title.split('（')[0]" :tag="label" :rule="card.rule" :eg="card.eg" :button="run ? '接著練習' : '開始練習'" :more="false" @start="begin">
          <slot name="words" :card="card" />
        </RuleCard>
        <div class="ls__quiet">
          <button class="btn btn--quiet btn--sm zh" data-act="more" @click="tapsHeld() || (step = 'more')">更多說明</button>
          <button v-if="counts" class="btn btn--quiet btn--sm zh" data-act="next-station" @click="onward">先去下一站</button>
        </div>
      </template>

      <template v-else-if="step === 'more'">
        <slot name="more" :unit="unitId" />
        <button class="btn btn--primary btn--block zh ls__go" data-next @click="begin">{{ run ? '接著練習' : '開始練習' }}</button>
      </template>

      <template v-else-if="step === 'ask' && q">
        <p v-if="from" class="ls__from zh">之前學過的：{{ from }}</p>
        <section class="ls__q" :data-q="q.type" :data-ref="keyOf(q)" :data-state="answer ? 'done' : 'ask'">
          <component :is="game" :key="at" :q="q" @answer="answered" />
        </section>

        <AnswerSheet
          v-if="answer" :key="`s${at}`"
          :right="answer.ok" :mine="answer.follow?.mine" :answer="answer.follow?.right" :reason="answer.follow?.reason"
          @next="next"
        >
          <template v-if="answer.follow?.q || answer.follow?.evidence" #follow><FollowUp :follow="answer.follow" @done="exampled" /></template>
          <template v-if="answer.note" #more>
            <div v-if="answer.note.word" class="ls__word"><SoundChunks :word="answer.note.word" why /></div>
            <p v-if="answer.note.en" class="ls__en">{{ answer.note.en }}<span v-if="answer.note.zh" class="ls__zh zh">{{ answer.note.zh }}</span></p>
            <p v-if="answer.note.why" class="ls__note zh"><b class="ls__pick">{{ answer.note.why.option }}</b> 為什麼不行：{{ answer.note.why.text }}</p>
            <!-- a rule has its `English` in backticks and breaks between clauses; the rest is prose -->
            <p v-for="(l, i) in answer.note.lines" :key="i" class="ls__note zh"><RuleLine v-if="l.includes('`')" :text="l" /><template v-else>{{ l }}</template></p>
          </template>
        </AnswerSheet>
      </template>

      <template v-else-if="step === 'result'">
        <ResultCard :tag="label" :title="right === total ? `${total} 題全對` : `${total} 題答對 ${right} 題`" :line="keep.line" :eg="keep.eg" />
        <button v-if="counts" class="btn btn--primary btn--block zh" data-act="next-station" @click="onward">{{ session.nextName }}</button>
        <button v-else class="btn btn--primary btn--block zh" data-act="leave" @click="tapsHeld() || quit()">返回</button>
      </template>
    </main>
  </div>
</template>

<style scoped>
.ls { min-height: 100dvh; }
.ls__main { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-5)); }
.ls__quiet { display: flex; justify-content: center; gap: var(--sp-3); margin-top: -8px; }
.ls__quiet .btn { --h: 44px; min-height: 44px; }
.ls__go { position: sticky; bottom: calc(env(safe-area-inset-bottom) + 12px); z-index: 1; }

.ls__from { align-self: center; margin-bottom: -6px; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }

/* the whole explanation, in the sheet */
.ls__word { width: 100%; padding: var(--sp-2) 0; }
.ls__en { font-family: var(--font-word); font-size: var(--step-1); line-height: 1.45; color: var(--jade-ink); }
.ls__zh { display: block; font-family: var(--font-zh); font-size: var(--step--1); color: var(--ink-2); }
.ls__note { font-size: var(--step-0); line-height: 1.65; text-wrap: pretty; }
.ls__note :deep(.rl__en) { color: inherit; }
.ls__pick { font-family: var(--font-word); color: var(--redpen); }
</style>
