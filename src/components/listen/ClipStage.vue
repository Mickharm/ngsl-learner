<script setup>
import { computed } from 'vue'
import { peopleOf, VOICE } from '@/lib/listenLadder'
import { faceOf } from '@/lib/covers'
import PlayGlyph from './PlayGlyph.vue'

/**
 * v9 — where a clip is played: the people left and right, and between them one big button. Its gold ring fills as
 * the clip goes by, a piece for every line; whoever is speaking is lit, the other one steps back. Nothing of what is
 * said is written anywhere on it.
 *
 * Under the button there is room for one line, always: what to do (once it has been heard: slowly, too), from the
 * start again after a pause, and 「聽不到？」 with the way past the clip (lib/clipPlayer.js `silent`).
 */
const props = defineProps({
  clip: { type: Object, required: true },
  /** lib/clipPlayer.js useClipPlayer, for the same clip */
  player: { type: Object, required: true },
  /** what to do, as long as it has not been played here */
  cue: { type: String, default: '按一下，開始聽' },
  /** it can be passed over */
  pass: { type: Boolean, default: true },
  /** the first time through, the people are all there is to look at */
  big: { type: Boolean, default: false },
  /** it has been heard at its own speed: once more, slowly, may be asked for */
  slower: { type: Boolean, default: false }
})
defineEmits(['pass', 'slow'])

const { state, at, only, ms, turn, whole, silent, speaking, toggle, again } = props.player
const people = computed(() => peopleOf(props.clip))
/** The one who begins on the left, everybody else on the right: the same places as in the text (ClipText.vue). */
const sides = computed(() => [people.value.slice(0, 1), people.value.slice(1)])

/* ---------- the ring ---------- */

const R = 54
const GAP = 13                  // degrees between two lines, round ends and all
const point = deg => { const a = (deg - 90) * Math.PI / 180; return `${(60 + R * Math.cos(a)).toFixed(2)} ${(60 + R * Math.sin(a)).toFixed(2)}` }
const arcs = computed(() => {
  const size = props.clip.lines.map(l => l.en.length + 6)
  const all = size.reduce((a, b) => a + b, 0)
  let from = GAP / 2
  return size.map(n => {
    const deg = (360 - GAP * size.length) * n / all
    const arc = { d: `M${point(from)}A${R} ${R} 0 ${deg > 180 ? 1 : 0} 1 ${point(from + deg)}`, len: +(deg * Math.PI / 180 * R).toFixed(2) }
    from += deg + GAP
    return arc
  })
})
const full = i => whole.value || (!only.value && state.value !== 'idle' && i < at.value)
const filling = i => state.value === 'play' && i === at.value

const busy = computed(() => state.value === 'play' || state.value === 'load')
</script>

<template>
  <section class="cs" :class="[`cs--${state}`, { 'cs--three': people.length > 2, 'cs--big': big && people.length < 3 }]" :data-sound="state">
    <div class="cs__row">
      <ul v-for="(side, s) in sides" :key="s" class="cs__side" :class="`cs__side--${s}`">
        <li v-for="who in side" :key="who" class="cs__p" :class="{ 'cs__p--on': speaking === who }">
          <img v-if="faceOf(who)" class="cs__face" :src="faceOf(who)" alt="" aria-hidden="true">
          <span class="cs__who" :class="`cs__who--${VOICE[who]}`">{{ who }}</span>
        </li>
      </ul>
      <div class="cs__dial">
        <svg class="cs__ring" viewBox="0 0 120 120" aria-hidden="true">
          <template v-for="(a, i) in arcs" :key="i">
            <path class="cs__arc" :d="a.d" />
            <path v-if="full(i)" class="cs__arc cs__arc--on" :d="a.d" />
            <path v-else-if="filling(i)" :key="turn" class="cs__arc cs__arc--on cs__arc--go" :d="a.d" :style="{ '--len': a.len, animationDuration: `${ms}ms` }" />
          </template>
        </svg>
        <button class="cs__big" data-act="play" :aria-label="busy ? '暫停' : '播放'" @click="toggle">
          <PlayGlyph :busy="busy" />
        </button>
      </div>
    </div>
    <p class="cs__foot zh" role="status">
      <template v-if="silent">聽不到？再按一次<template v-if="pass">，或<button class="cs__link zh" data-act="skip" @click="$emit('pass')">跳過這一段</button></template></template>
      <button v-else-if="state === 'pause'" class="cs__link zh" data-act="again" @click="again">從頭聽</button>
      <template v-else-if="state === 'idle'">{{ whole ? '再聽一次' : cue }}<button v-if="slower" class="cs__link cs__link--slow zh" data-act="slower" @click="$emit('slow')">慢一點</button></template>
    </p>
  </section>
</template>

<style scoped>
.cs { display: flex; flex-direction: column; align-items: center; width: 100%; }
.cs__row { display: grid; grid-template-columns: 1fr 120px 1fr; align-items: center; width: 100%; }
.cs__side { grid-row: 1; display: flex; justify-content: center; gap: 6px; }
.cs__side--1 { grid-column: 3; }

.cs__p { display: flex; flex-direction: column; align-items: center; gap: 6px; transition: opacity 0.2s, transform 0.2s; }
/* 31×35 art px at 1.5 pt */
.cs__face { width: 46.5px; height: 52.5px; image-rendering: crisp-edges; image-rendering: pixelated; }
.cs--big .cs__face { width: 62px; height: 70px; }
.cs__who { padding: 1px 10px; border-radius: 999px; font-size: var(--step--1); font-weight: 700; line-height: 1.6; box-shadow: 0 0 0 0 currentColor; transition: box-shadow 0.2s; }
.cs__who--second { background: var(--pen-wash); color: var(--pen); }
.cs__who--normal { background: var(--jade-wash); color: var(--jade); }
.cs__who--third { background: var(--amber-wash); color: var(--amber); }
.cs__who--fourth { background: var(--hl-pink); color: var(--ink); }
/* one speaks: the others step back */
.cs--play .cs__p { opacity: 0.42; }
.cs--play .cs__p--on { opacity: 1; transform: translateY(-4px); }
.cs__p--on .cs__who { box-shadow: 0 0 0 2px currentColor; }
.cs--three .cs__who { padding: 1px 7px; }

.cs__dial { grid-column: 2; grid-row: 1; position: relative; width: 120px; height: 120px; display: grid; place-items: center; }
.cs__ring { position: absolute; inset: 0; width: 120px; height: 120px; pointer-events: none; }
.cs__arc { fill: none; stroke: var(--surface-3); stroke-width: 5; stroke-linecap: round; }
.cs__arc--on { stroke: var(--gold-fill); }
.cs__arc--go { stroke-dasharray: var(--len) 400; animation: cs-go linear both; }
@keyframes cs-go { from { stroke-dashoffset: var(--len); } to { stroke-dashoffset: 0; } }
.cs--load .cs__arc { animation: cs-wait 1.1s ease-in-out 0.4s infinite alternate; }
@keyframes cs-wait { to { stroke: var(--gold-wash); } }
.cs__big {
  width: 96px; height: 96px; border-radius: 50%; display: grid; place-items: center; color: var(--gold-ink);
  background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover;
  box-shadow: inset 0 0 0 1px #C0963F, 0 12px 22px -12px rgba(20, 4, 2, 0.65), 0 2px 4px -2px rgba(20, 4, 2, 0.3);
  transition: transform 0.12s;
}
.cs__big:active { transform: translateY(1.5px) scale(0.97); filter: brightness(0.8); }

.cs__foot { min-height: 44px; display: flex; align-items: center; justify-content: center; font-size: var(--step--1); color: var(--ink-2); text-align: center; }
.cs__link--slow { margin-left: 10px; }
.cs__link { min-height: 44px; padding: 0 6px; font-size: inherit; font-weight: 600; color: var(--pen); text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
</style>
