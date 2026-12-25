<script setup>
import { computed } from 'vue'
import { peopleOf, cutLine } from '@/lib/listenLadder'
import { faceOf } from '@/lib/covers'

/**
 * v9 — what was said, at last: every line with the face it came from, on the side that person has on the stage
 * (ClipStage.vue). A line is played by tapping it. Words are marked in it: the ones the ear caught, the ones it
 * missed; and a word still to be filled in leaves a gap.
 */
const props = defineProps({
  clip: { type: Object, required: true },
  /** the line being played, or -1 */
  on: { type: Number, default: -1 },
  zh: { type: Boolean, default: false },
  /** words the learner heard, and words they missed */
  found: { type: Array, default: () => [] },
  missed: { type: Array, default: () => [] },
  /** [{ line, word, wide: the longest word that could go in, state: 'todo' | 'now' | 'done' }] */
  gaps: { type: Array, default: () => [] }
})
defineEmits(['line'])

const first = computed(() => peopleOf(props.clip)[0])
/** A line in pieces: { t, mark: '' | 'found' | 'missed' | 'gap', gap } */
const pieces = i => {
  const gap = props.gaps.find(g => g.line === i && g.state !== 'done')
  return cutLine(props.clip.lines[i].en, [...(gap ? [gap.word] : []), ...props.missed, ...props.found])
    .map(p => ({ t: p.t, mark: !p.w ? '' : p.w === gap?.word ? 'gap' : props.missed.includes(p.w) ? 'missed' : 'found', gap }))
}
</script>

<template>
  <ol class="ct">
    <li v-for="(l, i) in clip.lines" :key="i" class="ct__row" :class="{ 'ct__row--b': l.who !== first, 'ct__row--on': on === i }">
      <img v-if="faceOf(l.who)" class="ct__face" :src="faceOf(l.who)" :alt="l.who">
      <span v-else class="ct__name">{{ l.who }}</span>
      <button class="ct__say" data-act="line" :data-line="i" @click="$emit('line', i)">
        <span class="ct__en"><template v-for="(p, k) in pieces(i)" :key="k"><span v-if="p.mark === 'gap'" class="ct__gap" :class="`ct__gap--${p.gap.state}`"><span class="ct__sr">空格</span><span class="ct__wide" aria-hidden="true">{{ p.gap.wide }}</span></span><mark v-else-if="p.mark" :class="`ct__${p.mark}`">{{ p.t }}</mark><template v-else>{{ p.t }}</template></template></span>
        <span v-if="zh" class="ct__zh zh">{{ l.zh }}</span>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.ct { display: flex; flex-direction: column; gap: var(--sp-3); }
@media (max-height: 700px) { .ct { gap: 7px; } }
.ct__row { display: flex; align-items: flex-end; gap: 6px; padding-right: 24px; }
.ct__row--b { flex-direction: row-reverse; padding: 0 0 0 24px; }
/* 31×35 art px at 1.5 pt */
.ct__face { flex-shrink: 0; width: 46.5px; height: 52.5px; image-rendering: crisp-edges; image-rendering: pixelated; transition: transform 0.2s; }
.ct__row--on .ct__face { transform: translateY(-3px); }
.ct__name { flex-shrink: 0; width: 46.5px; font-size: var(--step--1); font-weight: 700; text-align: center; }
.ct__say {
  min-height: 48px; min-width: 0; padding: 9px 14px; text-align: left; border-radius: 16px 16px 16px 4px;
  display: flex; flex-direction: column; gap: 2px;
  background: var(--surface-solid); box-shadow: var(--rim), 0 6px 12px -9px rgba(58, 46, 38, 0.4);
  transition: transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1), background 0.2s, box-shadow 0.2s;
}
.ct__row--b .ct__say { border-radius: 16px 16px 4px 16px; }
.ct__say:active { transform: scale(0.98); }
/* being said: the gold of the ring on the stage. (Green and red are taken: right and wrong.) */
.ct__row--on .ct__say { box-shadow: inset 0 0 0 2px var(--gold-fill), 0 6px 12px -9px rgba(58, 46, 38, 0.4); }
.ct__en { font-family: var(--font-word); font-size: var(--step-1); line-height: 1.45; }
.ct__zh { font-size: var(--step--1); line-height: 1.55; color: var(--ink-2); }

.ct__found, .ct__missed { color: inherit; background: none; }
.ct__found { box-shadow: inset 0 -2px 0 var(--green); }
.ct__missed { padding: 1px 3px; margin: 0 -1px; border-radius: 5px; background: var(--sun-wash); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
/* as wide as the longest word that could go in: the line does not break anew when one does */
.ct__gap { display: inline-block; vertical-align: bottom; height: 1.45em; border-bottom: 2px dashed var(--rule-strong); }
.ct__gap--now { border-bottom: 2px solid var(--gold); background: linear-gradient(transparent 12%, var(--gold-wash) 12%); }
.ct__wide { visibility: hidden; }
.ct__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
