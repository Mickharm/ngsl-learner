<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import { letterTiles } from '@/lib/game'
import { loadSpell, spellOf, chunkTiles, checkChunks } from '@/lib/spell'
import { speak, speakPart } from '@/lib/tts'
import { sfx } from '@/lib/sfx'
import { tapsHeld } from '@/lib/tapGuard'
import { useSettings } from '@/stores/settings'

/**
 * Build a word from its sound chunks (v9): to · night, n · igh · t.
 *
 * The learners can say the words they cannot spell. What they miss is which
 * letters a sound is written with, so the pieces are sounds and not letters: a
 * tile goes into the first free place and is heard as it lands, a tap on a
 * placed one takes it back.
 *
 * With `look` the right spelling stands in the places first, the chunk that
 * was wrong marked, what was written there under it; then it goes and is built
 * from memory in the same places. The first tile tapped ends the look: nobody
 * has to wait for it.
 *
 * Nothing moves while a word is built: a tile leaves its own gap in the bank,
 * the places are all as wide as the widest tile needs (their width must not
 * give a length away), and the line under them that shows what was right is
 * there from the start.
 *
 * It judges and marks; it does not grade, praise or go on — that is the
 * caller's, after `done`. Without chunk data the pieces are letters.
 */
const props = defineProps({
  word: { type: String, required: true },
  /** the bank, [{ text, key }]; made here when it is left out or cannot build the word */
  tiles: { type: Array, default: null },
  seed: { type: Number, default: 1 },
  /** judge as soon as the last place is filled; false: 檢查 is tapped first */
  checkNow: { type: Boolean, default: true },
  /** show the right spelling first, this many ms (0: do not) */
  look: { type: Number, default: 0 },
  /** how it was spelled before — the letters, or the pieces as they lay — to mark in the look (without it, the tricky chunk is marked) */
  was: { type: [String, Array], default: '' },
  /** false: the places are not marked when it is finished (a paper) */
  mark: { type: Boolean, default: true },
  /** true: the look waits (something else covers it) */
  away: { type: Boolean, default: false },
  /** true: the word did not play, so its pieces, from the same recording, are not tried */
  quiet: { type: Boolean, default: false }
})
const emit = defineEmits(['start', 'done'])
const settings = useSettings()

const LOAD_MS = 2500       // no spelling data by then (no network): letters
const MARK_MS = [110, 40]   // from one place's mark to the next: a miss is read, a hit only seen

const phase = ref('wait')  // wait | look | build | done
const chunks = ref(null)   // lib/spell.js chunks, or null: the pieces are letters
const parts = ref([])      // the right pieces, in order
const bank = ref([])       // every tile; it keeps its place whether it is used or not
const slots = ref([])      // what stands in each place: an index of the bank, or -1
const hint = ref([])       // look: { ok, typed } per place
const each = ref([])       // done: right or wrong, per place
const marked = ref(0)      // done: how many places have their mark
let run = 0; let timer = null; let marker = null
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const head = computed(() => props.word.toLowerCase())
const full = computed(() => slots.value.length > 0 && !slots.value.includes(-1))
/** How wide the widest tile is, in its own font size: the letters of the places are as large as that lets them be. */
const em = t => [...t].reduce((n, c) => n + (c === 'm' ? 0.86 : c === 'w' ? 0.78 : /[fijlt]/.test(c) ? 0.4 : 0.6), 0)
const widest = computed(() => Math.max(0.6, ...bank.value.map(t => em(t.text))))
/** Places in a row: chunks all in one, more than eight letters in two. */
const perRow = computed(() => (chunks.value || parts.value.length <= 8 ? parts.value.length : Math.ceil(parts.value.length / 2)))

const canBuild = (list, pieces) => {
  const have = (list || []).map(t => t.text)
  return pieces.every(p => { const i = have.indexOf(p); if (i < 0) return false; have.splice(i, 1); return true })
}

async function setup () {
  const mine = ++run
  clearTimeout(timer); clearInterval(marker)
  phase.value = 'wait'
  try { await Promise.race([loadSpell(), new Promise((resolve, reject) => setTimeout(reject, LOAD_MS))]) } catch { /* letters */ }
  if (mine !== run) return
  const s = spellOf(head.value)
  chunks.value = s?.chunks?.length ? s.chunks : null
  if (chunks.value) {
    parts.value = chunks.value.map(c => c.text)
    bank.value = canBuild(props.tiles, parts.value) ? [...props.tiles] : (chunkTiles(head.value, { seed: props.seed, decoys: 2 }) || [])
  }
  if (!chunks.value || !canBuild(bank.value, parts.value)) {
    chunks.value = null
    parts.value = head.value.split('')
    bank.value = letterTiles(head.value, props.seed).map(t => ({ text: t.ch, key: t.key }))
  }
  slots.value = parts.value.map(() => -1)
  each.value = []; marked.value = 0
  if (props.look > 0) startLook(s)
  else begin()
}

/* ---------- the look ---------- */

/** Was this an attempt at the word (at least half of its letters, in order), and not 不知道 or another word? */
function attempt (letters) {
  const was = [].concat(letters).join('')
  let row = Array(was.length + 1).fill(0)       // the longest row of letters both have, in the usual table
  for (const c of head.value) {
    const next = [0]
    for (let j = 0; j < was.length; j++) next.push(c === was[j] ? row[j] + 1 : Math.max(row[j + 1], next[j]))
    row = next
  }
  return /^[a-z]+$/.test(was) && was !== head.value && row[was.length] * 2 >= Math.max(was.length, head.value.length)
}
function startLook (s) {
  const was = Array.isArray(props.was) ? props.was : props.was.trim().toLowerCase()
  let h = []
  if (attempt(was)) h = chunks.value ? checkChunks(head.value, was) : parts.value.map((p, i) => ({ ok: was[i] === p, typed: was[i] || '' }))
  hint.value = h.some(x => !x.ok) ? h : parts.value.map((p, i) => ({ ok: !chunks.value || i !== s.tricky, typed: '' }))
  phase.value = 'look'
  say()
  if (!props.away) timer = setTimeout(begin, props.look)
}
function begin () {
  clearTimeout(timer)
  phase.value = 'build'
  emit('start')
}
// the full explanation was opened over the look: it starts again when that is closed
watch(() => props.away, away => {
  if (phase.value !== 'look') return
  clearTimeout(timer)
  if (!away) timer = setTimeout(begin, props.look)
})

/* ---------- building ---------- */

function place (k) {
  if (tapsHeld()) return
  if (phase.value === 'look') begin()
  const i = slots.value.indexOf(-1)
  if (phase.value !== 'build' || i < 0 || slots.value.includes(k)) return
  slots.value = slots.value.map((x, j) => (j === i ? k : x))
  sfx('tap')
  if (full.value && props.checkNow) return check()
  sound(bank.value[k].text, i)
}
function tapSlot (i) {
  if (tapsHeld()) return
  if (phase.value === 'look') return begin()
  if (phase.value === 'done') return sound(parts.value[i], i)
  if (phase.value !== 'build' || slots.value[i] < 0) return
  slots.value = slots.value.map((x, j) => (j === i ? -1 : x))
  sfx('tap')
}
/** A piece's sound: its own chunk's, or that of the chunk a wrong spelling stands in for. */
function sound (text, i) {
  if (!chunks.value || props.quiet) return
  const near = [chunks.value[i], ...chunks.value]     // the same piece may stand twice in a word: the place's own first
  const c = near.find(x => x?.text === text) || near.find(x => x?.wrong?.includes(text))
  if (c) speakPart(head.value, c.from, c.to, voice())
}
const voice = () => ({ rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
function say () { return speak(head.value, voice()) }

/* ---------- the end ---------- */

function check () {
  if (phase.value !== 'build' || !full.value) return
  const got = slots.value.map(k => bank.value[k].text)
  const typed = got.join('')
  // right are the word, however its tiles are cut, and another accepted spelling of it (lib/spell.js knows those)
  const judged = chunks.value ? checkChunks(head.value, got).map(c => c.ok) : got.map((t, i) => t === parts.value[i])
  const ok = typed === head.value || !judged.includes(false)
  each.value = judged.map(x => ok || x)
  phase.value = 'done'
  if (props.mark) {
    if (calm()) marked.value = got.length
    else marker = setInterval(() => { if (++marked.value >= got.length) clearInterval(marker) }, MARK_MS[ok ? 1 : 0])
  }
  emit('done', { ok, typed, pieces: chunks.value ? got : null, wrongIndex: each.value.indexOf(false) })
}

/* ---------- what stands in a place ---------- */

const textAt = i => (phase.value === 'look' ? parts.value[i] : bank.value[slots.value[i]]?.text || '')
const okAt = i => phase.value === 'done' && marked.value > i && each.value[i] === true
const badAt = i => phase.value === 'done' && marked.value > i && each.value[i] === false
const eyeAt = i => phase.value === 'look' && hint.value[i]?.ok === false
/** Under a place: in the look what was written there, at the end what belongs there. */
const underAt = i => (eyeAt(i) ? hint.value[i].typed : badAt(i) ? parts.value[i] : '')
const labelAt = i => {
  const n = `第 ${i + 1} 格：`
  if (phase.value === 'done') return `${n}${textAt(i)}${badAt(i) ? `，應該是 ${parts.value[i]}` : ''}，點一下聽聲音`
  if (phase.value === 'look') return `${n}${parts.value[i]}`
  return textAt(i) ? `${n}${textAt(i)}，點一下拿回來` : `${n}空的`
}

watch(() => [props.word, props.seed, props.look], setup, { immediate: true })
onBeforeUnmount(() => { run++; clearTimeout(timer); clearInterval(marker) })

defineExpose({ say, check })
</script>

<template>
  <div class="cb" :class="`cb--${phase}`" :style="{ '--n': perRow || 1, '--m': widest }">
    <div class="cb__top">
      <slot name="cue" />
      <span class="cb__say" @click="$refs.ear?.play()"><AudioButton ref="ear" :text="head" size="sm" label="聽這個字" /></span>
    </div>

    <div class="cb__places" :class="{ 'cb__places--letters': !chunks }">
      <div v-for="(p, i) in parts" :key="i" class="cb__col">
        <button
          class="cb__place"
          :class="{ 'cb__place--on': textAt(i), 'cb__place--eye': eyeAt(i), 'cb__place--ok': okAt(i), 'cb__place--no': badAt(i) }"
          :aria-label="labelAt(i)"
          @click="tapSlot(i)"
        ><span class="cb__t">{{ textAt(i) }}</span></button>
        <span class="cb__under" :class="{ 'cb__under--was': phase === 'look' }" aria-hidden="true">{{ underAt(i) }}</span>
      </div>
    </div>

    <div class="cb__bank" :class="{ 'cb__bank--letters': !chunks }">
      <button
        v-for="(t, k) in bank" :key="t.key"
        class="wtile cb__tile" data-opt :class="{ 'cb__tile--used': slots.includes(k) }"
        :disabled="slots.includes(k) || phase === 'done'"
        @click="place(k)"
      >{{ t.text }}</button>
    </div>

    <button v-if="!checkNow" class="btn btn--primary btn--block zh" data-act="check" :disabled="!full || phase !== 'build'" @click="tapsHeld() || check()">檢查</button>
  </div>
</template>

<style scoped>
.cb { display: flex; flex-direction: column; min-height: 178px; }
.cb__top { display: flex; align-items: center; gap: var(--sp-2); min-height: 30px; }
/* a small speaker with a 44 pt target */
.cb__say { display: grid; place-items: center; width: 44px; height: 44px; margin: -7px -7px -7px auto; cursor: pointer; }

/* the places: equal shares of the row, but no wider than the widest tile of the bank needs; the letters as large as that lets them be */
.cb__places { container-type: inline-size; --w: clamp(84px, calc(var(--m) * 23px + 20px), 132px); display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 5px; margin-top: 6px; }
.cb__col { width: calc((100% - (var(--n) - 1) * 5px) / var(--n)); max-width: var(--w); display: flex; flex-direction: column; align-items: center; }
.cb__places--letters { --w: 44px; }
.cb__place {
  width: 100%; height: 50px; border-radius: 10px; display: grid; place-items: center;
  font-family: var(--font-word); font-weight: 700; line-height: 1; color: var(--ink);
  font-size: clamp(15px, calc((min(100cqi / var(--n), var(--w)) - 13px) / var(--m)), 24px);
  /* (paper of its own: the scenery is not to be seen through an empty place) */
  background: linear-gradient(var(--surface-2), var(--surface-2)), rgba(253, 248, 238, 0.86); border: 1.5px dashed var(--rule-strong);
  transition: background 0.2s, box-shadow 0.2s, color 0.2s;
}
/* filled: a tile lying in the well */
.cb__place--on {
  border-color: transparent; background: url('@/assets/art/objects/washi-center.webp') -1px -1px / 96px 96px, #FCF5E7;
  box-shadow: inset 0 0 0 0.75px rgba(192, 150, 63, 0.7), inset 0 1.5px 0 0 rgba(255, 255, 255, 0.7), 0 5px 12px -8px rgba(58, 46, 38, 0.4);
}
.cb--build .cb__place--on .cb__t { animation: cb-land 0.18s ease-out; }
@keyframes cb-land { from { transform: translateY(8px); opacity: 0.3; } }
/* the look: the chunk to look at, on the highlighter */
.cb__place--eye { background: linear-gradient(var(--sun-wash), var(--sun-wash)), #FCF5E7; border: 1.5px solid var(--sun); box-shadow: none; }
.cb__place--ok { background: linear-gradient(var(--jade-wash), var(--jade-wash)), #FCF5E7; border: 1.5px solid var(--jade-edge); box-shadow: none; color: var(--jade-ink); }
.cb__place--no { background: linear-gradient(var(--redpen-wash), var(--redpen-wash)), #FCF5E7; border: 1.5px solid var(--rose-edge); box-shadow: none; color: var(--redpen); }
.cb__place--no .cb__t { text-decoration: line-through; text-decoration-thickness: 1.5px; }
.cb__under { height: 24px; font-family: var(--font-word); font-size: var(--step-0); font-weight: 700; line-height: 24px; color: var(--jade-ink); white-space: nowrap; }
.cb__under--was { font-size: var(--step--1); font-weight: 400; color: var(--redpen); text-decoration: line-through; }

/* a line of text made of tiles, because only text can be balanced: three and two, not four and one */
.cb__bank { text-align: center; text-wrap: balance; line-height: 0; margin: -2px -4px -4px; transition: opacity 0.2s; }
.cb__tile, .cb__place { touch-action: manipulation; }   /* quick taps are taps, not a zoom */
.cb__tile { display: inline-flex; align-items: center; justify-content: center; vertical-align: top; margin: 4px; min-width: 48px; height: 46px; padding: 0 12px; font-family: var(--font-word); font-size: var(--step-1); font-weight: 600; line-height: 1; }
/* letters: seven in a row, 44 pt from one to the next, so that the longest word fits the sheet */
.cb__bank--letters .cb__tile { min-width: 40px; margin: 2px; padding: 0; }
.cb__tile--used { opacity: 0.22; box-shadow: none; }
.cb--look .cb__bank, .cb--done .cb__bank { opacity: 0.4; }
.cb .btn { margin-top: var(--sp-3); }
</style>
