<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import { curly } from '@/lib/reading'
import AudioButton from '@/components/AudioButton.vue'
import UiIcon from './UiIcon.vue'

/**
 * The card that belongs to something in the text (v9): a word, a saying of the episode. Its head is the English, to
 * hear and to close; what it means goes in the slot.
 *
 * It stands under the line it belongs to, or over it when it does not fit there, never on it, and between the lesson's
 * header and what lies at the bottom (QuestionDock) if one of the two sides has the room. It is a look at something,
 * not a place to be: a tap anywhere else closes it, scrolling closes it, and a tap on the next word shows that one at
 * once.
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  /** the box of what was tapped, on the screen: { top, bottom, left, right } */
  rect: { type: Object, default: null },
  head: { type: String, default: '' },
  voice: { type: String, default: '' }
})
const emit = defineEmits(['close'])

const WIDTH = 300
const EDGE = 12        // from the sides of the screen
const GAP = 8          // from the line
const MOVED = 6        // px of scrolling that are a scroll

const inner = ref(null)
const style = ref({})
/** Placed by its own height; again when that changes (a word that is looked up gets its meaning later). */
function place () {
  const r = props.rect
  if (!inner.value || !r) return
  const vw = window.innerWidth; const vh = window.innerHeight
  const w = Math.min(WIDTH, vw - 2 * EDGE)
  const need = inner.value.offsetHeight
  const header = document.querySelector('.shead')?.getBoundingClientRect().bottom || 0
  const dock = document.querySelector('.qd')?.getBoundingClientRect().top ?? vh
  const above = r.top - GAP - header - 4
  const under = Math.min(dock - 6, vh - EDGE) - r.bottom - GAP
  // over an open dock before it is cut short: the question waits meanwhile
  const deep = vh - EDGE - r.bottom - GAP
  const [side, room] = [['under', under], ['above', above], ['under', deep]].find(([, x]) => x >= need) || (above > deep ? ['above', above] : ['under', deep])
  style.value = {
    width: `${w}px`, left: `${Math.max(EDGE, Math.min((r.left + r.right - w) / 2, vw - w - EDGE))}px`, maxHeight: `${room}px`,
    ...(side === 'under' ? { top: `${r.bottom + GAP}px` } : { bottom: `${vh - r.top + GAP}px` })
  }
}
let sized = null
watch(() => [props.open, props.rect], async () => {
  sized?.disconnect()
  if (!props.open) return
  await nextTick()
  if (!inner.value) return
  place()
  if ('ResizeObserver' in window) { sized = new ResizeObserver(place); sized.observe(inner.value) }
}, { immediate: true })

function away (e) {
  emit('close')
  document.elementsFromPoint(e.clientX, e.clientY).find(x => x.matches('.tt__w, [data-saying]'))?.click()
}

let from = 0
const onScroll = () => { if (Math.abs(window.scrollY - from) > MOVED) emit('close') }
const onKey = e => { if (e.key === 'Escape') emit('close') }
function listen (on) {
  const f = on ? 'addEventListener' : 'removeEventListener'
  from = window.scrollY
  window[f]('scroll', onScroll, { passive: true }); window[f]('keydown', onKey)
}
watch(() => props.open, listen)
onBeforeUnmount(() => { sized?.disconnect(); listen(false) })
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="pop-scrim" @click="away">
        <div class="pop" :style="style" role="dialog" :aria-label="head" @click.stop>
          <div ref="inner" class="pop__in">
            <header class="pop__top">
              <span class="pop__word">{{ curly(head) }}</span>
              <AudioButton :text="head" :voice="voice" size="sm" />
              <button class="pop__x" type="button" aria-label="關閉" @click="$emit('close')"><UiIcon name="close" /></button>
            </header>
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.pop-scrim { position: fixed; inset: 0; z-index: 400; background: transparent; }
.pop {
  position: fixed; width: min(300px, calc(100vw - 24px));
  /* over running text: solid, or the lines behind it shimmer through the ones to read */
  background: var(--glass-solid);
  border-radius: var(--radius-lg);
  box-shadow: var(--glass-rim), var(--shadow-3);
  overflow-y: auto; overscroll-behavior: contain;
}
.pop__in { display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-3) var(--sp-3) var(--sp-4) var(--sp-4); }
.pop__top { display: flex; align-items: center; gap: var(--sp-2); }
.pop__word { flex: 1; min-width: 0; font-family: var(--font-word); font-size: var(--step-1); font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.pop__x { position: relative; width: 26px; height: 26px; display: grid; place-items: center; color: var(--ink-3); border-radius: 50%; }
.pop__x::after { content: ''; position: absolute; inset: -9px; }
</style>
