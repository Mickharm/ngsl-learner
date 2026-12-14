<script setup>
import { computed } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import { CAUSES, LEECH_AT } from '@/lib/explain'

/**
 * Why an answer was wrong, laid out (v7). The sheet after a miss, the exam's
 * review and the notebook all show the same block, so a cause always looks
 * the same: a tag, one sentence, then the evidence for it.
 *
 *   cause tag + headline      what went wrong, in one line
 *   the cue                   for a part-of-speech miss: the word in the
 *                             sentence that decides it, and the four-line rule
 *   the two words side by side   each with its own sentence
 *   the spelling              the right word, the missed letters marked
 *   用法 / 記法 / 搭配          what to hang the word on
 *   老師補充                   three lines from the tutor, when they arrive
 */
const props = defineProps({
  fb: { type: Object, required: true },           // lib/explain.js feedbackFor()
  note: { type: Array, default: null },           // the tutor's lines, or null
  noteLoading: { type: Boolean, default: false },
  canAsk: { type: Boolean, default: false },      // v7.3: the tutor was not asked for this miss; a tap asks
  usage: { type: String, default: '' },
  compact: { type: Boolean, default: false }
})

defineEmits(['ask'])

const tone = computed(() => props.fb.tone || 'plain')
const tip = computed(() => (props.fb.cause ? CAUSES[props.fb.cause]?.tip : ''))
const colloc = computed(() => props.fb.colloc?.[0] || null)
</script>

<template>
  <div class="why" :class="{ 'why--compact': compact }">
    <p v-if="fb.cause" class="why__head">
      <span class="why__tag" :class="`why__tag--${tone}`">{{ fb.label }}</span>
      <span class="zh">{{ fb.headline }}</span>
    </p>

    <!-- spelling: the right word with the missed letters marked -->
    <p v-if="fb.spell" class="why__spell" aria-label="正確拼法">
      <span v-for="(c, i) in fb.spell" :key="i" :class="c.ok ? 'sp sp--ok' : 'sp sp--bad'">{{ c.ch }}</span>
      <span v-if="fb.chunks" class="why__chunks">{{ fb.chunks.join(' · ') }}</span>
    </p>
    <p v-else-if="fb.chunks && (fb.cause === 'recall' || fb.cause === 'listening')" class="why__line zh">
      照音節記：<b class="en">{{ fb.chunks.join(' · ') }}</b>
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
          <p v-if="fb.contrast.mine.ex && !compact" class="vs__ex">{{ fb.contrast.mine.ex.en }}</p>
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
          <p v-if="fb.contrast.right.ex && !compact" class="vs__ex">{{ fb.contrast.right.ex.en }}</p>
        </div>
      </div>
    </div>

    <!-- the four-line rule, for a part-of-speech miss -->
    <details v-if="fb.formTable && !compact" class="rule">
      <summary class="zh">訣竅：看空格前後一個字</summary>
      <table>
        <tr v-for="r in fb.formTable" :key="r[1]"><td class="en">{{ r[0] }}</td><td class="zh">→ {{ r[1] }}</td></tr>
      </table>
    </details>

    <p v-if="usage" class="why__line zh"><span class="why__k">用法</span>{{ usage }}</p>
    <p v-if="fb.hook && fb.cause" class="why__line zh"><span class="why__k">記法</span>{{ fb.hook }}</p>
    <p v-if="colloc && fb.cause && !compact" class="why__line">
      <span class="why__k zh">搭配</span><b class="en">{{ colloc.en }}</b><span class="zh dim">　{{ colloc.zh }}</span>
      <AudioButton :text="colloc.en" size="sm" />
    </p>

    <!-- the tutor -->
    <div v-if="note || noteLoading" class="tutor" :class="{ 'tutor--wait': !note }" aria-live="polite">
      <span class="tutor__k zh">老師補充</span>
      <template v-if="note"><p v-for="(l, i) in note" :key="i" class="zh">{{ l }}</p></template>
      <template v-else><i /><i /><i /></template>
    </div>
    <button v-else-if="canAsk" class="tutor-ask zh" @click="$emit('ask')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.8c0 1.6-2.4 2-2.4 3.4M12 16.6v.1" /></svg>
      還是不懂？問老師
    </button>

    <p v-if="fb.cause && fb.misses >= 2" class="why__n zh" :class="{ 'why__n--leech': fb.leech }">
      {{ fb.leech ? `這個字已經錯 ${fb.misses} 次，列入「頑固字」——錯題本有它的特訓。` : `這個字錯第 ${fb.misses} 次了（${LEECH_AT} 次會列入頑固字）。` }}
    </p>
    <p v-else-if="tip && !fb.contrast && !fb.spell && !fb.why && !note && !noteLoading" class="why__line zh dim">{{ tip }}</p>
  </div>
</template>

<style scoped>
.why { display: flex; flex-direction: column; gap: 10px; font-size: var(--step--1); line-height: 1.6; }
.why__head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: var(--step-0); font-weight: 600; }
.why__tag { flex-shrink: 0; font-size: var(--step--2); font-weight: 700; padding: 1px 9px; border-radius: 999px; background: var(--surface-3); color: var(--ink-2); }
.why__tag--amber { background: var(--amber-wash); color: var(--amber); }
.why__tag--rose { background: var(--rose-wash); color: var(--rose); }
.why__tag--blue { background: var(--pen-wash); color: var(--pen); }
.en { font-family: var(--font-word); }

.why__spell { display: flex; align-items: baseline; flex-wrap: wrap; gap: 1px; font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; letter-spacing: 0.04em; }
.sp--ok { color: var(--ink); }
.sp--bad { color: var(--redpen); box-shadow: inset 0 -3px 0 var(--rose-edge); }
.why__chunks { margin-left: 14px; font-size: var(--step-0); font-weight: 400; color: var(--ink-2); letter-spacing: 0; }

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

.rule { border-radius: var(--r-inset); background: var(--surface-2); padding: 8px 12px; }
.rule summary { font-weight: 600; cursor: pointer; }
.rule table { margin-top: 6px; border-collapse: collapse; width: 100%; }
.rule td { padding: 3px 0; vertical-align: top; }
.rule td:first-child { color: var(--ink); font-size: var(--step--1); padding-right: 10px; }
.rule td:last-child { white-space: nowrap; font-weight: 600; color: var(--amber); }

.why__line { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.why__k { flex-shrink: 0; font-size: var(--step--2); font-weight: 700; color: var(--ink-3); }

.tutor { display: flex; flex-direction: column; gap: 2px; padding: 9px 12px; border-radius: var(--r-inset); background: var(--pen-wash); }
.tutor__k { font-size: var(--step--2); font-weight: 700; color: var(--pen); }
.tutor--wait i { display: block; height: 10px; margin: 5px 0; border-radius: 5px; background: linear-gradient(90deg, var(--surface-3), var(--surface-2), var(--surface-3)); background-size: 200% 100%; animation: shimmer 1.1s linear infinite; }
.tutor--wait i:nth-child(3) { width: 82%; } .tutor--wait i:nth-child(4) { width: 64%; }
@keyframes shimmer { to { background-position: -200% 0; } }

.tutor-ask { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 14px; border-radius: 999px; background: var(--pen-wash); color: var(--pen); font-size: var(--step--1); font-weight: 600; }
.tutor-ask svg { width: 16px; height: 16px; }

.why__n { font-size: var(--step--2); color: var(--ink-3); }
.why__n--leech { color: var(--redpen); font-weight: 600; }
.why--compact { gap: 6px; }
</style>
