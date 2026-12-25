<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import { letterTiles } from '@/lib/game'
import { loadSpell, spellOf, checkChunks } from '@/lib/spell'
import { speakPart } from '@/lib/tts'
import { sfx } from '@/lib/sfx'
import { tapsHeld } from '@/lib/tapGuard'
import { useSettings } from '@/stores/settings'

/**
 * Spell a word from its letters (v9, level B: it has been built from its chunks before). The places stand in groups,
 * one for each sound chunk, and a tap on an empty place or on the bar under its group plays that chunk: which sound
 * is to be written here is given, how it is written is not.
 *
 * The sister of ChunkBuild.vue, and the same in everything else: a letter goes into the first free place and leaves
 * its own gap in the bank, a tap on a placed one takes it back, nothing moves meanwhile, it is judged when the last
 * place is filled and marked group by group, the right piece under a wrong one. It does not grade, praise or go on.
 */
const props = defineProps({
  word: { type: String, required: true },
  /** the bank, [{ ch, key }] (lib/game.js letterTiles); made here when it is left out */
  tiles: { type: Array, default: null },
  seed: { type: Number, default: 1 },
  /** false: the places are not marked when it is finished (a paper) */
  mark: { type: Boolean, default: true },
  /** true: the word did not play, so its pieces, from the same recording, are not tried */
  quiet: { type: Boolean, default: false }
})
const emit = defineEmits(['done'])
const settings = useSettings()

const LOAD_MS = 2500        // no spelling data by then (no network): the places are not grouped
const MARK_MS = [110, 40]   // from one group's mark to the next: a miss is read, a hit only seen
const ONE_ROW = 8           // more letters than this stand in two rows, broken between two chunks

const phase = ref('wait')   // wait | build | done
const chunks = ref(null)    // lib/spell.js chunks, or null
const bank = ref([])        // every tile; it keeps its place whether it is used or not
const slots = ref([])       // what stands in each place: an index of the bank, or -1
const each = ref([])        // done: right or wrong, per group
const marked = ref(0)       // done: how many groups have their mark
let run = 0; let marker = null
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const head = computed(() => props.word.toLowerCase())
/** The groups: a chunk each — or a letter each, where the chunks are not known. */
const groups = computed(() => {
  let at = 0
  return (chunks.value?.map(c => c.text) || head.value.split('')).map((text, k) => {
    const g = { k, text, places: [...text].map((_, i) => at + i) }
    at += text.length
    return g
  })
})
/** One row, or two that are as equal as a break between two groups allows. */
const rows = computed(() => {
  const all = groups.value; const n = head.value.length
  if (n <= ONE_ROW || all.length < 2) return [all]
  let cut = 1; let least = Infinity; let left = 0
  all.slice(0, -1).forEach((g, k) => { left += g.text.length; const most = Math.max(left, n - left); if (most < least) { least = most; cut = k + 1 } })
  return [all.slice(0, cut), all.slice(cut)]
})
const lettersOf = row => row.reduce((n, g) => n + g.text.length, 0)
const widest = computed(() => [...rows.value].sort((a, b) => lettersOf(b) - lettersOf(a))[0])
/** Tiles in a row of the bank: two rows at most, whatever the word. */
const cols = computed(() => (bank.value.length <= 7 ? bank.value.length : Math.ceil(bank.value.length / 2)))
const full = computed(() => slots.value.length > 0 && !slots.value.includes(-1))

async function setup () {
  const mine = ++run
  clearInterval(marker)
  phase.value = 'wait'
  try { await Promise.race([loadSpell(), new Promise((resolve, reject) => setTimeout(reject, LOAD_MS))]) } catch { /* not grouped */ }
  if (mine !== run) return
  chunks.value = spellOf(head.value)?.chunks || null
  bank.value = (props.tiles?.length ? props.tiles : letterTiles(head.value, props.seed)).map(t => ({ ...t }))
  slots.value = [...head.value].map(() => -1)
  each.value = []; marked.value = 0
  phase.value = 'build'
}

function place (k) {
  if (tapsHeld()) return
  const i = slots.value.indexOf(-1)
  if (phase.value !== 'build' || i < 0 || slots.value.includes(k)) return
  slots.value = slots.value.map((x, j) => (j === i ? k : x))
  sfx('tap')
  if (full.value) check()
}
function tapPlace (i, g) {
  if (tapsHeld()) return
  if (phase.value === 'build' && slots.value[i] >= 0) {
    slots.value = slots.value.map((x, j) => (j === i ? -1 : x))
    sfx('tap')
  } else sound(g)
}
function sound (g) {
  const c = chunks.value?.[g.k]
  if (c && !props.quiet) speakPart(head.value, c.from, c.to, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
}

function check () {
  if (phase.value !== 'build') return
  const typed = slots.value.map(k => bank.value[k].ch).join('')
  // (another accepted spelling of it is right: lib/spell.js knows those)
  const judged = chunks.value ? checkChunks(head.value, typed).map(c => c.ok) : groups.value.map(g => typed[g.places[0]] === g.text)
  const ok = typed === head.value || !judged.includes(false)
  each.value = judged.map(x => ok || x)
  phase.value = 'done'
  if (props.mark) {
    if (calm()) marked.value = groups.value.length
    else marker = setInterval(() => { if (++marked.value >= groups.value.length) clearInterval(marker) }, MARK_MS[ok ? 1 : 0])
  }
  emit('done', { ok, typed, wrongIndex: each.value.indexOf(false) })
}

const at = i => bank.value[slots.value[i]]?.ch || ''
const okAt = g => phase.value === 'done' && marked.value > g.k && each.value[g.k] === true
const badAt = g => phase.value === 'done' && marked.value > g.k && each.value[g.k] === false
const labelAt = (i, g) => (phase.value === 'build' && at(i) ? `第 ${i + 1} 格：${at(i)}，點一下拿回來` : `第 ${i + 1} 格${at(i) ? `：${at(i)}` : ''}${chunks.value ? `，點一下聽第 ${g.k + 1} 段的聲音` : ''}`)

watch(() => [props.word, props.seed], setup, { immediate: true })
onBeforeUnmount(() => { run++; clearInterval(marker) })
</script>

<template>
  <div class="lb" :class="`lb--${phase}`" :style="{ '--n': lettersOf(widest || []) || 1, '--g': widest?.length || 1, '--cols': cols || 1 }">
    <div class="lb__word" :class="{ 'lb__word--loose': !chunks }">
      <div v-for="(row, r) in rows" :key="r" class="lb__row">
        <div v-for="g in row" :key="g.k" class="lb__group">
          <div class="lb__places">
            <button
              v-for="i in g.places" :key="i"
              class="lb__place" :class="{ 'lb__place--on': at(i), 'lb__place--ok': okAt(g), 'lb__place--no': badAt(g) }"
              :aria-label="labelAt(i, g)" @click="tapPlace(i, g)"
            >{{ at(i) }}</button>
          </div>
          <!-- the group's sound; after a miss, what belongs there -->
          <span v-if="badAt(g)" class="lb__under">{{ g.text }}</span>
          <button v-else-if="chunks" class="lb__bar" :aria-label="`聽第 ${g.k + 1} 段的聲音`" @click="tapsHeld() || sound(g)"><UiIcon name="speakerWaves" tight /></button>
        </div>
      </div>
    </div>

    <div class="lb__bank">
      <button
        v-for="(t, k) in bank" :key="t.key"
        class="wtile lb__tile" data-opt :class="{ 'lb__tile--used': slots.includes(k) }"
        :disabled="slots.includes(k) || phase === 'done'"
        @click="place(k)"
      >{{ t.ch }}</button>
    </div>
  </div>
</template>

<style scoped>
.lb { container-type: inline-size; display: flex; flex-direction: column; min-height: 180px; }

.lb__word { display: flex; flex-direction: column; gap: 2px; --between: 12px; --w: min(40px, calc((100cqi - (var(--g) - 1) * var(--between) - (var(--n) - var(--g)) * 3px) / var(--n))); }
.lb__word--loose { --between: 3px; }
.lb__row { display: flex; justify-content: center; gap: var(--between); }
.lb__group { display: flex; flex-direction: column; align-items: center; }
.lb__places { display: flex; gap: 3px; }
.lb__place {
  width: var(--w); height: 46px; border-radius: 9px; display: grid; place-items: center;
  font-family: var(--font-word); font-size: clamp(17px, calc(var(--w) * 0.62), 24px); font-weight: 700; line-height: 1; color: var(--ink);
  /* (paper of its own: the scenery is not to be seen through an empty place) */
  background: linear-gradient(var(--surface-2), var(--surface-2)), rgba(253, 248, 238, 0.86); border: 1.5px dashed var(--rule-strong);
  transition: background 0.2s, box-shadow 0.2s, color 0.2s;
}
/* filled: a tile lying in the well (as in ChunkBuild) */
.lb__place--on {
  border-color: transparent; background: url('@/assets/art/objects/washi-center.webp') -1px -1px / 96px 96px, #FCF5E7;
  box-shadow: inset 0 0 0 0.75px rgba(192, 150, 63, 0.7), inset 0 1.5px 0 0 rgba(255, 255, 255, 0.7), 0 5px 12px -8px rgba(58, 46, 38, 0.4);
}
.lb__place--ok { background: linear-gradient(var(--jade-wash), var(--jade-wash)), #FCF5E7; border: 1.5px solid var(--jade-edge); box-shadow: none; color: var(--jade-ink); }
.lb__place--no { background: linear-gradient(var(--redpen-wash), var(--redpen-wash)), #FCF5E7; border: 1.5px solid var(--rose-edge); box-shadow: none; color: var(--redpen); text-decoration: line-through; text-decoration-thickness: 1.5px; }

/* which places are one sound: a bar as wide as they are, with a small speaker on it */
.lb__bar { position: relative; width: 100%; height: 28px; display: grid; place-items: center; color: var(--pen); font-size: 13px; }
.lb__bar::before { content: ''; position: absolute; left: 2px; right: 2px; top: 5px; height: 2px; border-radius: 1px; background: var(--rule-strong); }
.lb__bar .uii { box-sizing: content-box; margin-top: 9px; padding: 2px 7px; border-radius: 9px; background: rgba(253, 248, 238, 0.86); }
.lb__under { height: 28px; font-family: var(--font-word); font-size: var(--step-0); font-weight: 700; line-height: 28px; color: var(--jade-ink); white-space: nowrap; }
.lb__word--loose .lb__group { min-height: 74px; }

.lb__bank { --pitch: min(52px, calc(100cqi / var(--cols))); display: flex; flex-wrap: wrap; justify-content: center; align-self: center; width: calc(var(--pitch) * var(--cols) + 1px); margin-top: 6px; transition: opacity 0.2s; }
.lb__place, .lb__tile { touch-action: manipulation; }   /* quick taps are taps, not a zoom */
.lb__tile { width: calc(var(--pitch) - 6px); height: 46px; margin: 3px; padding: 0; display: grid; place-items: center; font-family: var(--font-word); font-size: var(--step-1); font-weight: 600; line-height: 1; }
.lb__tile--used { opacity: 0.22; box-shadow: none; }
.lb--done .lb__bank { opacity: 0.4; }
</style>
