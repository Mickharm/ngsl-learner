<script setup>
import { ref, computed, watch } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import PenMark from '@/components/ui/PenMark.vue'
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * One question about a text, in the dock under it (v9, spec section 6): lib/reading.js makes it, the page marks the
 * sentence that proves it. Three kinds:
 *
 *   quiz    a question and three answers
 *   reply   a line is heard, not read: which of three answers it
 *   find    a statement in Chinese: the page's sentences are the answers, `chosen` the one tapped
 *
 * Answered, only the one picked and the right one are left, so that the dock is not in the way of the text.
 */
const props = defineProps({
  q: { type: Object, required: true },
  pick: { type: [Number, String], default: undefined },
  right: { type: Boolean, default: false },
  last: { type: Boolean, default: false },
  /** find: the place of the sentence that is selected */
  chosen: { type: String, default: '' },
  /** the Chinese of the sentence that proves it */
  proof: { type: String, default: '' },
  /** reply: its line is sounding · it could not be played: then it is read */
  sounding: { type: Boolean, default: false },
  mute: { type: Boolean, default: false }
})
defineEmits(['pick', 'next', 'say'])

const done = computed(() => props.pick !== undefined)
/** Answered: the one picked, then the right one. */
const rows = computed(() => {
  const all = (props.q.options || []).map((o, i) => ({ ...o, i }))
  return done.value ? all.filter(o => o.right || o.i === props.pick).sort((a, b) => a.right - b.right) : all
})
const zhOn = ref(false)
watch(() => props.q, () => { zhOn.value = false })
</script>

<template>
  <div class="aq" :class="{ 'aq--done': done }" :data-q="q.kind" :data-ref="q.ref" :data-state="done ? 'done' : 'ask'">
    <!-- a sentence to find -->
    <template v-if="q.kind === 'find'">
      <p class="aq__cue zh">{{ done ? (right ? '就是這一句' : '黃色標出來的才是這一句') : '點出故事裡說明這件事的那一句' }}<PenMark v-if="done" :kind="right ? 'right' : 'wrong'" :size="22" /></p>
      <p class="aq__find zh">{{ q.zh }}</p>
    </template>

    <template v-else>
      <!-- a line to hear -->
      <div v-if="q.kind === 'reply' && !done" class="aq__hear">
        <button class="aq__say" :class="{ 'aq__say--on': sounding }" type="button" data-act="hear" aria-label="播放這一句" @click="$emit('say')"><UiIcon name="speakerWaves" tight /></button>
        <p v-if="mute" class="aq__q">{{ q.q }}</p>
        <p v-else class="aq__cue zh">聽到這句，你會怎麼回？</p>
      </div>
      <!-- a question to read -->
      <div v-else class="aq__head">
        <p class="aq__q">{{ q.q }}</p>
        <button v-if="q.kind === 'quiz'" class="aq__zhb zh" :class="{ 'aq__zhb--on': zhOn }" type="button" data-act="zh" :aria-pressed="zhOn" aria-label="題目的中文" @click="zhOn = !zhOn">中</button>
        <AudioButton v-else :text="q.say" voice="normal" size="sm" />
      </div>
      <p v-if="q.kind === 'reply' ? done : zhOn" class="aq__zh zh">{{ q.zh }}</p>

      <div class="aq__opts">
        <template v-for="o in rows" :key="o.i">
          <button
            class="qopt aq__o" :class="{ 'qopt--right': done && o.right, 'qopt--wrong': done && !o.right }"
            type="button" :data-opt="o.i" :disabled="done" @click="$emit('pick', o.i)"
          ><span class="aq__t">{{ o.text }}</span><PenMark v-if="done" :kind="o.right ? 'right' : 'wrong'" :size="22" /></button>
          <div v-if="done && q.kind === 'reply'" class="aq__sub zh">
            <p>{{ o.zh }}</p>
            <p v-if="o.why" class="aq__why" data-reason>{{ o.why }}</p>
          </div>
        </template>
      </div>
      <!-- the marked sentence, in Chinese -->
      <p v-if="done && !right && proof" class="aq__proof zh">{{ proof }}</p>
    </template>

    <div v-if="done || q.kind === 'find'" class="aq__go">
      <button v-if="done" class="btn btn--primary btn--block zh" type="button" data-next @click="$emit('next')">{{ last ? '看結果' : '下一題' }}</button>
      <button v-else class="btn btn--primary btn--block zh" type="button" data-act="check" :disabled="!chosen" @click="$emit('pick', chosen)">{{ chosen ? '就是這一句' : '在上面點一句' }}</button>
    </div>
  </div>
</template>

<style scoped>
.aq { display: flex; flex-direction: column; gap: 10px; }
.aq__cue { display: flex; align-items: center; gap: 6px; font-size: var(--step--1); color: var(--ink-2); line-height: 1.5; }
.aq__head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--sp-2); }
.aq__q { flex: 1; min-width: 0; font-family: var(--font-word); font-size: 1.125rem; font-weight: 700; line-height: 1.4; text-wrap: balance; }
.aq--done .aq__q { font-size: 1rem; }
.aq__zhb { position: relative; flex-shrink: 0; width: 36px; height: 28px; display: grid; place-items: center; border-radius: 9px; font-size: 0.9375rem; font-weight: 600; line-height: 1; color: var(--ink-3); }
.aq__zhb::after { content: ''; position: absolute; inset: -8px -4px; }
.aq__zhb--on { background: var(--pen-wash); color: var(--pen); }
/* (the speaker is taller than the line it stands beside) */
.aq__head .audio { margin-bottom: -10px; }
.aq__zh { margin-top: -4px; font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }

.aq__hear { display: flex; align-items: center; gap: var(--sp-3); min-height: 44px; }
.aq__say { flex-shrink: 0; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: var(--pen-wash); color: var(--pen); transition: box-shadow 0.2s; }
.aq__say--on { box-shadow: 0 0 0 4px var(--pen-wash); }

.aq__opts { display: flex; flex-direction: column; gap: var(--sp-2); }
.aq__o { display: flex; align-items: center; gap: var(--sp-2); min-height: 46px; padding: 8px 14px; text-align: left; font-family: var(--font-word); font-size: var(--step-0); line-height: 1.35; }
.aq__t { flex: 1; min-width: 0; }
/* answered: two lines to look at, no longer buttons */
.aq--done .aq__opts { gap: 6px; }
.aq--done .aq__o { min-height: 38px; padding: 6px 12px; }
.aq__o.qopt--wrong { text-decoration: none; }
.aq__o.qopt--wrong .aq__t { text-decoration: line-through; text-decoration-thickness: 1px; }
.aq__sub { padding: 0 12px 4px; font-size: var(--step--1); color: var(--ink-2); line-height: 1.5; }
.aq__why { color: var(--redpen); }

.aq__find { font-size: 1.125rem; font-weight: 700; line-height: 1.45; }
.aq__proof { padding: 6px 12px; border-left: 3px solid var(--gold-fill); background: var(--gold-wash); border-radius: 0 10px 10px 0; font-size: var(--step--1); line-height: 1.6; color: var(--ink); }

/* the one button: always in reach, what is longer than the dock goes by under it */
.aq__go { position: sticky; bottom: calc(-1 * var(--sp-4)); margin: 0 -20px calc(-1 * var(--sp-4)); padding: 4px 20px var(--sp-4); background: linear-gradient(transparent, var(--glass-solid) 10px); }

/* a short screen (375×667): the question with its three answers; after a mistake the two answers, the line and the button */
@media (max-height: 700px) {
  .aq { gap: 8px; }
  .aq__q { font-size: 1.0625rem; line-height: 1.35; }
  .aq__opts { gap: 6px; }
  .aq__o { min-height: 44px; padding: 5px 14px; }
  .aq--done { gap: 6px; }
  .aq--done .aq__q { font-size: 0.9375rem; }
  .aq--done .aq__opts { gap: 4px; }
  .aq--done .aq__o { min-height: 32px; padding: 4px 12px; font-size: 0.9375rem; }
  .aq--done .aq__zh, .aq__sub { font-size: 0.8125rem; line-height: 1.4; }
  .aq__sub { padding-bottom: 0; }
  .aq__proof { padding: 4px 10px; line-height: 1.5; }
  .aq__go { padding-bottom: 10px; }
  .aq__go .btn { --h: 46px; }
}
</style>
