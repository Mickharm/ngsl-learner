<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import UiIcon from './UiIcon.vue'

/**
 * Questions at the bottom of a page that scrolls (v9, spec section 6).
 *
 * The text and its questions used to be on different pages, so by the third
 * question the text was forgotten. Here the text stays: closed, the dock is
 * one line; open, it takes at most 45% of the height and scrolls by itself,
 * and the page goes on scrolling above it. A spacer as high as what is showing
 * stands where the component is written (put it at the end of the page), so the
 * last line of the text can always be brought above the dock.
 *
 *   <QuestionDock ref="dock" v-model:open="open" label="讀完了？回答 3 題" title="第 1 題／3">…</QuestionDock>
 *   dock.value.reveal(sentenceEl)      // scroll the page until it is in the free part
 *
 * On its closed line there is room for a control at each end (slots `lead` and `trail`: play, show all). While there
 * is nothing to open yet (`idle`) the line only says what its label says.
 */
const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({
  /** its one line while it is closed */
  label: { type: String, required: true },
  /** and while it is open, if that is another one: 第 1 題／3. When it changes the next question is here: taps wait, and it is read from its top */
  title: { type: String, default: '' },
  /** nothing to answer yet: a line that says where we are, not a handle */
  idle: { type: Boolean, default: false },
  /** px at the top of the screen that are covered; left out, the lesson's own header is measured */
  top: { type: Number, default: -1 }
})
const emit = defineEmits(['height'])

const GAP = 14                // between what is revealed and the edges of the free part
const HEM = 2                 // px below the screen: the paper's edge line is not to be seen there
const panel = ref(null)
const grip = ref(null)
const inside = ref(null)
const height = ref(0)         // px of it on the screen, the safe area included
let full = 0                  // its height when it is open
let ro = null

function measure () {
  if (!panel.value) return
  const safe = (parseFloat(getComputedStyle(panel.value).paddingBottom) || HEM) - HEM
  const was = full
  full = panel.value.offsetHeight - HEM
  const h = open.value ? full : grip.value.offsetHeight + safe
  // the next question is longer or shorter: the edge moves there instead of jumping
  if (open.value && was && was !== full && h !== height.value && height.value === was) {
    panel.value.animate?.([{ transform: `translateY(${full - was}px)` }, { transform: 'none' }], { duration: calm() ? 0 : 220, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' })
  }
  if (h === height.value) return
  height.value = h
  document.documentElement.style.setProperty('--dock', `${h}px`)     // what floats at the foot of the screen (toasts) keeps above it
  emit('height', h)
}
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function toggle () {
  if (tapsHeld()) return
  open.value = !open.value
}
// whoever opened it: an option is now where the finger was
watch(open, () => { holdTaps(); nextTick(measure) })
watch(() => props.title, () => { if (open.value) holdTaps(); if (inside.value) inside.value.scrollTop = 0 }, { flush: 'post' })
/** Nothing in the dock takes a tap that was meant for what stood there before. */
function guard (e) {
  if (tapsHeld()) { e.stopPropagation(); e.preventDefault() }
}

/** The part of the screen the header and the dock leave free, as { from, to } in px. */
function free () {
  const header = props.top >= 0 ? props.top : document.querySelector('.shead')?.getBoundingClientRect().bottom || 0
  return { from: header + GAP, to: window.innerHeight - height.value - GAP }
}

/**
 * Scroll the page so that `el` (an element, a component, or anything with a
 * getBoundingClientRect) is in the part the header and the dock leave free: in
 * its middle, or from its first line when it is longer than that. What is in
 * full view already is left alone.
 */
async function reveal (el, { smooth = true } = {}) {
  const target = el?.$el || el
  if (!target?.getBoundingClientRect) return
  await nextTick()
  measure()
  await nextTick()            // the spacer has its new height: the page can scroll that far
  const r = target.getBoundingClientRect()
  const { from, to } = free()
  if (r.top >= from && r.bottom <= to) return
  const y = window.scrollY + r.top - from - Math.max(0, (to - from - r.height) / 2)
  window.scrollTo({ top: Math.max(0, y), behavior: smooth && !calm() ? 'smooth' : 'auto' })
}

onMounted(() => {
  if (open.value) holdTaps()
  measure()
  if ('ResizeObserver' in window) { ro = new ResizeObserver(measure); ro.observe(panel.value) }
  window.addEventListener('resize', measure)
})
onUnmounted(() => { ro?.disconnect(); window.removeEventListener('resize', measure); document.documentElement.style.removeProperty('--dock') })

defineExpose({ reveal, free, height })
</script>

<template>
  <div class="qd__spacer" :style="{ height: height + 'px' }" aria-hidden="true" />
  <Teleport to="body">
    <section ref="panel" class="qd" :class="{ 'qd--open': open }" :aria-label="label">
      <div ref="grip" class="qd__head">
        <p v-if="idle" class="qd__grip qd__grip--idle zh"><span class="qd__label">{{ label }}</span></p>
        <button v-else class="qd__grip zh" data-act="dock" :aria-expanded="open" aria-controls="qd-in" @click="toggle">
          <span class="qd__bar" aria-hidden="true" />
          <span class="qd__label">{{ open && title ? title : label }}</span>
          <span class="qd__sr">{{ open ? '，收起' : '，打開' }}</span>
          <UiIcon name="chevD" tight class="qd__chev" />
        </button>
        <div v-if="$slots.lead && !open" class="qd__lead"><slot name="lead" /></div>
        <div v-if="$slots.trail && !open" class="qd__trail"><slot name="trail" /></div>
      </div>
      <div id="qd-in" ref="inside" class="qd__in" :inert="!open" @click.capture="guard"><slot /></div>
    </section>
  </Teleport>
</template>

<style scoped>
.qd__spacer { flex-shrink: 0; }
/* paper that comes up from the bottom edge: its lower end is always off the screen, so the text never shows under it */
.qd {
  --grip: 54px;
  --hem: 2px;
  position: fixed; z-index: 240; left: -1px; right: -1px; bottom: calc(-1 * var(--hem));
  max-width: 602px; margin: 0 auto; max-height: calc(45dvh + var(--hem));
  display: flex; flex-direction: column;
  padding-bottom: calc(env(safe-area-inset-bottom) + var(--hem));
  border-radius: 24px 24px 0 0;
  background: var(--glass-solid);
  box-shadow: var(--glass-rim), 0 -14px 30px -18px rgba(58, 46, 38, 0.5), 0 -2px 6px -3px rgba(58, 46, 38, 0.12);
  transform: translateY(calc(100% - var(--grip) - var(--hem) - env(safe-area-inset-bottom)));
  transition: transform 0.34s cubic-bezier(0.2, 0.95, 0.3, 1);
}
.qd--open { transform: none; }
.qd::after { content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 45dvh; background: var(--glass-solid); }

/* the whole line is the handle; a control may lie on either end of it */
.qd__head { position: relative; flex-shrink: 0; height: var(--grip); }
.qd__lead, .qd__trail { position: absolute; top: 5px; bottom: 5px; display: flex; align-items: center; }
.qd__lead { left: 10px; }
.qd__trail { right: 10px; }
.qd__grip { position: relative; display: flex; align-items: center; justify-content: center; gap: var(--sp-2); width: 100%; height: var(--grip); padding: 8px var(--sp-5) 0; font-size: var(--step-0); font-weight: 700; color: var(--ink); }
.qd__grip--idle { padding-top: 0; font-weight: 600; color: var(--ink-2); }
.qd__bar { position: absolute; top: 8px; left: 50%; width: 36px; height: 4px; margin-left: -18px; border-radius: 2px; background: var(--rule-strong); }
.qd__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qd__chev { transform: rotate(180deg); opacity: 0.7; transition: transform 0.25s; }
.qd--open .qd__chev { transform: none; }
.qd--open .qd__grip { font-size: var(--step--1); color: var(--ink-2); }
.qd__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.qd__in {
  flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
  /* it begins a little under the handle's line of text: the handle is a finger high, the text in it is not */
  margin-top: -8px; padding: 2px 20px var(--sp-4); visibility: hidden; transition: visibility 0s 0.34s;
}
.qd--open .qd__in { visibility: visible; transition-delay: 0s; }
@media (max-height: 700px) { .qd { --grip: 50px; } .qd--open { --grip: 44px; } }
</style>
