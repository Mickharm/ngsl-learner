<script setup>
import { ref, shallowRef, computed, provide, useSlots, onMounted, onUnmounted, nextTick } from 'vue'
import { useSettings } from '@/stores/settings'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import PenMark from './PenMark.vue'
import UiIcon from './UiIcon.vue'

/**
 * The one feedback sheet every question uses.
 *
 * v3 auto-advanced 1.3 s after a right answer — too short to read the
 * explanation — and some modes also moved on after a wrong one, so the
 * learner never saw why. The rules now:
 *
 *   wrong   never moves on by itself. The sheet stays until 繼續.
 *   right   if 自動前進 is on, a countdown runs inside the 繼續 button, sized
 *           to how much there is to read (1.8–5 s). Touching or scrolling the
 *           sheet stops it — "I'm still reading" needs no button.
 *
 * Fixed to the bottom, where the thumb already is; a spacer of the same
 * height keeps the question above it scrollable. Enter / Space continue.
 * A long explanation scrolls inside the sheet's body: the verdict and 繼續
 * stay in view at any screen height (v8.0 QA — 繼續 used to sit below the
 * sheet's fold at 375×667).
 *
 * v9 — a mistake is answered with a second chance, because nobody reads an
 * explanation: ✗ yours, ✓ the right one, one line of reason, and in the
 * `follow` slot one example question (FollowUp.vue). While that is open there
 * is no 繼續 and no key goes on; won, the sheet goes on by itself. The full
 * explanation is behind 看完整說明 (`more` slot) and takes the question's
 * place while it is read. The bottom row is as high without 繼續 as with it,
 * so nothing moves when it comes. A screen that uses none of this gets the
 * sheet as it was.
 */
const props = defineProps({
  right: { type: Boolean, required: true },
  hinted: { type: Boolean, default: false },
  title: { type: String, default: '' },
  /** characters of explanation, to size the countdown */
  chars: { type: Number, default: 0 },
  nextLabel: { type: String, default: '繼續' },
  /** force-disable the countdown for this sheet */
  noAuto: { type: Boolean, default: false },
  /** v9: what was answered and what is right, each a short line (either may be left out) */
  mine: { type: String, default: '' },
  answer: { type: String, default: '' },
  /** v9: why, in one line; `English` may be in backticks */
  reason: { type: String, default: '' },
  /** v9: something to remember it by, a second and quieter line */
  hook: { type: String, default: '' },
  /** v9: what is in the `follow` slot is not finished yet. FollowUp says so itself; this is for anything else put there */
  open: { type: Boolean, default: false }
})
const emit = defineEmits(['next', 'more'])
const settings = useSettings()
const slots = useSlots()

const sheet = ref(null)
const body = ref(null)
const height = ref(0)
const left = ref(1)
const paused = ref(false)
let raf = 0, t0 = 0, ro = null, done = false, gone = false

const duration = computed(() => Math.min(5000, Math.max(1800, 1800 + props.chars * 45)))
const counting = computed(() => props.right && !props.noAuto && settings.state.autoAdvance !== false && !paused.value)
const verdict = computed(() => props.title || (props.right ? (props.hinted ? '對了，有用到提示' : '答對了') : '再看一次'))

/* ---------- v9: the second chance ---------- */

const lines = computed(() => !!(props.mine || props.answer))
/** Is this sheet one of the new kind? (a function: slots are not reactive) */
const second = () => lines.value || !!props.reason || !!slots.follow
const follow = shallowRef(null)      // the FollowUp in the slot: { open: Ref<boolean>, secret: Ref<boolean>, close () }
const won = ref(false)
const moreOpen = ref(false)
const moreSeen = ref(false)          // rendered from the first opening on, so an explanation nobody asks for costs nothing
const held = computed(() => (follow.value ? follow.value.open.value : props.open))
/** The right word is being spelled from memory: it is covered up here. */
const covered = computed(() => !!follow.value?.secret.value)

/**
 * The example must be in view whole, whatever a long one brings along. What
 * does not fit is saved in this order: 1 the hook, 2 the second line of what
 * was answered, and some air. All of it before the first paint.
 */
const tight = ref(0)
let fitting = false
async function fit () {
  if (fitting) return
  fitting = true
  await nextTick()
  while (tight.value < 2 && !gone && !moreOpen.value && body.value && body.value.scrollHeight > body.value.clientHeight + 1) { tight.value++; await nextTick() }
  fitting = false
}

provide('answerSheet', {
  /** A FollowUp comes into the slot (or its question changes): the sheet waits for it. Returns how it leaves. */
  join (f) {
    follow.value = f
    done = false
    won.value = moreOpen.value = moreSeen.value = false
    tight.value = 0
    fit()
    // taken away while the sheet stays: 繼續 must work
    return () => { if (follow.value === f) { follow.value = null; done = false } }
  },
  won () { won.value = true },
  next () { go(true) },
  /** true while the explanation covers the question */
  away: moreOpen
})

/** `auto` is true for the countdown and for a won example: they are no taps, and the full explanation stops them. */
async function go (auto) {
  if (done) return
  if (second()) {
    const f = follow.value
    if (auto === true ? moreOpen.value : (held.value || tapsHeld())) return
    done = true
    holdTaps()       // the next question comes up under the finger
    f?.close()       // its `done` first …
    await nextTick()
    // … and if the parent has moved on in that, there is nothing left to say
    if (gone || follow.value !== f) return
  }
  done = true
  cancelAnimationFrame(raf)
  emit('next')
}

function toggleMore () {
  if (second() && tapsHeld()) return
  moreOpen.value = !moreOpen.value
  if (moreOpen.value && !moreSeen.value) { moreSeen.value = true; emit('more') }
  nextTick(() => { if (body.value) body.value.scrollTop = 0 })
}

/**
 * A Chinese line may break between any two characters, which reads badly:
 * 從過／去, be／動詞. So it is cut into clauses (after ，；：。), and those into
 * what stands between smaller stops (、 and before → and （). Each piece stays
 * whole while there is room for it. English inside is set in the word font
 * and not broken at its own hyphens and slashes (i-g-h, a_e, -tion, /aɪ/).
 */
const EN = /(\/[^/\s]{1,24}\/|[-'’]?[A-Za-z\u00C0-\u03FF]+(?:[-'’·_][A-Za-z\u00C0-\u03FF]+)*[-'’]?)/
const cut = (t, at) => t.replace(at, '$&\n').split('\n').filter(Boolean)
// (a last word after ： stays with what it belongs to: 「順序是 I Go Home：night」)
const clauses = text => cut(String(text || '').replace(/`/g, '').replace(/ (?=[→（/])/g, '\u00A0'), /(?:[，；。？！]|：(?![A-Za-z'’-]+$))+[」』）]*/g)
  .map(c => cut(c, /、|(?=[→（])/g).map(p => p.split(EN).map((t, i) => ({ t, en: i % 2 === 1 })).filter(r => r.t)))

function tick (t) {
  if (!counting.value) return
  left.value = Math.max(0, 1 - (t - t0) / duration.value)
  if (left.value <= 0) return go(true)
  raf = requestAnimationFrame(tick)
}

function hold (e) {
  if (e?.target?.closest?.('.as__next')) return
  if (!counting.value) return
  paused.value = true
  cancelAnimationFrame(raf)
}

function onKey (e) {
  if (e.key === 'Enter' || e.key === ' ') {
    const at = document.activeElement
    if (/input|textarea/i.test(at?.tagName || '')) return
    // v9: an unanswered example keeps its keys, and so does a button of the new parts
    if (held.value || at?.closest?.('.as__toggle, .as__follow, .as__more')) return
    if (e.repeat && second()) return
    e.preventDefault()
    go()
  }
}

onMounted(async () => {
  // what is under the finger now was not there when the finger came down
  if (second()) { holdTaps(); fit() }
  await nextTick()
  if (gone) return
  if (sheet.value && 'ResizeObserver' in window) {
    ro = new ResizeObserver(() => { height.value = sheet.value?.offsetHeight || 0; if (second()) fit() })
    ro.observe(sheet.value)
  } else height.value = sheet.value?.offsetHeight || 0
  window.addEventListener('keydown', onKey)
  if (counting.value) { t0 = performance.now(); raf = requestAnimationFrame(tick) }
})
onUnmounted(() => {
  gone = true
  cancelAnimationFrame(raf)
  ro?.disconnect()
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="as__spacer" :style="{ height: height + 'px' }" aria-hidden="true" />
  <Teleport to="body">
    <section
      ref="sheet"
      class="as"
      :class="[right ? 'as--right' : 'as--wrong', { 'as--second': lines || reason || $slots.follow, 'as--reading': moreOpen, 'as--tight': tight > 1 }]"
      :role="$slots.follow ? 'group' : 'status'" :aria-label="$slots.follow ? verdict : null"
      @pointerdown="hold"
      @wheel.passive="hold"
      @touchmove.passive="hold"
    >
      <i v-if="won" class="as__won" aria-hidden="true" />
      <div class="as__in">
        <!-- with ✗ / ✓ below it the verdict needs no mark of its own, and no words unless the caller has some -->
        <header v-if="right || title || !lines" class="as__head">
          <PenMark v-if="right || !lines" :kind="right ? 'right' : 'wrong'" :size="34" />
          <span class="as__verdict">{{ verdict }}</span>
          <span v-if="right && paused" class="as__paused zh">已停住，看完再按繼續</span>
        </header>

        <!-- the live part when there is a question below: only this is read out when the sheet comes up -->
        <div v-if="lines" class="as__lines" :role="$slots.follow ? 'status' : null">
          <span v-if="!right && !title" class="as__verdict as__sr">{{ verdict }}</span>
          <p v-if="mine" class="as__line as__line--mine"><PenMark kind="wrong" :size="22" /><span class="as__sr">你的答案：</span><span class="as__t">{{ mine }}</span></p>
          <p v-if="answer" class="as__line as__line--answer"><PenMark kind="right" :size="22" /><span class="as__sr">正確答案：</span><span class="as__t" :class="{ as__cover: covered }" :aria-hidden="covered || null">{{ answer }}</span></p>
        </div>

        <div ref="body" class="as__body">
          <p v-if="reason" class="as__reason zh" data-reason><span v-for="(c, i) in clauses(reason)" :key="i" class="as__p"><span v-for="(p, j) in c" :key="j" class="as__p"><span v-for="(r, k) in p" :key="k" :class="{ en: r.en }">{{ r.t }}</span></span></span></p>
          <p v-if="hook && !tight" class="as__hook zh"><span v-for="(c, i) in clauses(hook)" :key="i" class="as__p"><span v-for="(p, j) in c" :key="j" class="as__p"><span v-for="(r, k) in p" :key="k" :class="{ en: r.en }">{{ r.t }}</span></span></span></p>
          <slot />
          <div v-if="$slots.follow" v-show="!moreOpen" class="as__follow"><slot name="follow" /></div>
          <div v-if="moreSeen" v-show="moreOpen" id="as-more" class="as__more"><slot name="more" /></div>
        </div>

        <div class="as__foot">
          <button v-if="$slots.more" class="as__toggle zh" data-act="more" :aria-expanded="moreOpen" aria-controls="as-more" @click="toggleMore">
            {{ moreOpen ? (held ? '回到題目' : '收起說明') : '看完整說明' }}<UiIcon name="chevD" tight class="as__chev" />
          </button>
          <button v-if="!held" class="as__next zh" data-next :class="{ 'as__next--wrong': !right }" @click="go">
            <span v-if="counting" class="as__bar" :style="{ transform: `scaleX(${left})` }" />
            <span class="as__label">{{ nextLabel }}</span>
          </button>
        </div>
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.as__spacer { flex-shrink: 0; }
/* a glass sheet inset from the screen edges, as iOS 26 partial sheets are;
   thick variant, because it carries text (HIG: regular glass for text) */
.as {
  position: fixed; z-index: 260;
  left: 8px; right: 8px; bottom: calc(env(safe-area-inset-bottom) + 8px);
  max-width: 600px; margin: 0 auto;
  border-radius: 32px;
  padding: var(--sp-4) var(--sp-4) var(--sp-4);
  max-height: 72dvh; overflow: hidden;
  display: flex; flex-direction: column;
  background: var(--glass-solid);
  box-shadow: var(--glass-rim), var(--shadow-3);
  animation: sheet-up 0.42s cubic-bezier(0.2, 1.05, 0.3, 1);
}
@supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
  .as { background: var(--glass-thick); -webkit-backdrop-filter: blur(30px) saturate(110%); backdrop-filter: blur(30px) saturate(110%); }
}
@media (prefers-reduced-transparency: reduce) { .as { background: var(--glass-solid); -webkit-backdrop-filter: none; backdrop-filter: none; } }
/* lite glass: the sheet is opaque paper — the question must not show faintly through it */
:root[data-glass="lite"] .as { background: var(--glass-solid); -webkit-backdrop-filter: none; backdrop-filter: none; }
/* a tint along the top edge says right / wrong before any word is read */
.as::before, .as__won { content: ''; position: absolute; inset: 0 0 auto; height: 72px; border-radius: 32px 32px 0 0; pointer-events: none; opacity: 0.9; }
.as--right::before { background: linear-gradient(var(--jade-wash), transparent); }
.as--wrong::before { background: linear-gradient(var(--redpen-wash), transparent); }
/* v9: a second chance won turns the edge green (laid over the red one, opaque enough to hide it; under the content, which must not be isolated or its glass and ink lose the paper) */
.as__won { background: linear-gradient(var(--jade-wash), transparent), linear-gradient(var(--glass-solid), rgba(251, 245, 232, 0)); opacity: 1; animation: as-come 0.35s ease-out; }
.as__in { position: relative; display: flex; flex-direction: column; gap: var(--sp-3); padding: 0 4px; flex: 1 1 auto; min-height: 0; }
.as__head { display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; }
.as__verdict { font-size: var(--step-1); font-weight: 700; letter-spacing: -0.01em; color: var(--redpen); }
.as--right .as__verdict { color: var(--jade); }
.as__paused { font-size: var(--step--2); color: var(--ink-3); margin-left: auto; }
.as__body {
  display: flex; flex-direction: column; gap: var(--sp-2); font-size: var(--step-0); line-height: 1.6;
  flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
}
.as__head, .as__lines, .as__foot { flex-shrink: 0; }
.as__body:empty { display: none; }
.as__foot { display: flex; align-items: center; gap: var(--sp-3); }
.as__next {
  position: relative; overflow: hidden; flex: 1;
  min-height: 54px; border-radius: 999px;
  background: var(--lacquer); color: var(--gold-ink); font-weight: 700; font-size: var(--step-0);
  box-shadow: var(--lacquer-rim);
  transition: transform 0.45s var(--spring);
}
.as__next:active { transform: scale(0.97); }
.as__bar { position: absolute; inset: 0; background: rgba(246, 227, 176, 0.2); transform-origin: left; }
.as__label { position: relative; }

/* ---------- v9: the second chance ----------
   as low as it can be: everything a miss shows, with an example of three options, fits a 667 pt screen unscrolled */
/* opaque: there is a question to read here, and the one behind must not show through it, least of all the word that is covered */
.as--second { padding: 14px var(--sp-4) 10px; max-height: 86dvh; background: var(--glass-solid); -webkit-backdrop-filter: none; backdrop-filter: none; }
.as--second .as__in { gap: var(--sp-2); }
.as--second .as__verdict { font-size: var(--step-0); }
.as__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.as__lines { display: flex; flex-direction: column; gap: 2px; }
.as__line { display: flex; align-items: center; gap: 10px; min-height: 26px; font-family: var(--font-word); line-height: 1.3; }
.as__t { min-width: 0; overflow-wrap: anywhere; }
.as__line--mine { color: var(--redpen); }
.as__line--mine .as__t { text-decoration: line-through; text-decoration-thickness: 1px; }
.as__line--answer { color: var(--jade-ink); font-size: var(--step-1); font-weight: 700; }
/* always as wide, whatever is under it */
.as__cover { width: 6.5em; height: 1.15em; border-radius: 6px; background: var(--surface-3); color: transparent; overflow: hidden; -webkit-user-select: none; user-select: none; }
/* room for the shadows and the brush mark of what is inside, which a scroller would cut */
.as--second .as__body { gap: 0; margin: 0 -12px -12px; padding: 0 12px 18px; }
.as--reading .as__body { margin-bottom: 0; padding-bottom: 6px; }
.as__reason { font-weight: 600; line-height: 1.5; text-wrap: pretty; }
.as__hook { font-size: var(--step--1); line-height: 1.5; color: var(--ink-2); margin-top: 2px; text-wrap: pretty; }
.as__p { display: inline-block; max-width: 100%; }
.en { font-family: var(--font-word); white-space: nowrap; }
.as__follow { margin-top: var(--sp-3); }
.as__follow:empty { display: none; }
.as__more { display: flex; flex-direction: column; gap: var(--sp-2); margin-top: var(--sp-2); }
/* long ones closer together: FollowUp takes the three sizes from here */
.as--tight { --fu-stem: 1.0625rem; --fu-opt: 44px; --fu-air: 6px; }
.as--tight .as__line--answer { font-size: var(--step-0); }
.as--tight .as__line--mine .as__t { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.as--tight .as__follow { margin-top: var(--sp-2); }
/* the row of 繼續 keeps its height while there is none */
.as--second .as__foot { min-height: 54px; }
.as--second .as__next { animation: as-come 0.2s ease-out; }
@keyframes as-come { from { opacity: 0; } }
.as__toggle { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 6px 0 0; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); white-space: nowrap; }
.as__toggle:active { color: var(--ink); }
.as__chev { transform: rotate(180deg); opacity: 0.7; }
.as--reading .as__chev { transform: none; }
@media (prefers-reduced-motion: reduce) { .as { animation: none; } }
</style>
