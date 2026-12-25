<script setup>
import { ref, computed, onMounted } from 'vue'
import { sfx } from '@/lib/sfx'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'

/**
 * Put a sentence in order: a tile goes to the end of the line, or into the next place of the pattern (`roles`); a
 * tap on a placed one takes it back. A tile leaves its own gap in the bank, so nothing moves under the finger.
 *
 * It is checked when 檢查 is tapped, not with the last tile: the whole sentence is there to be read only then, and
 * what is noticed in reading it should not already have been judged. The button comes where the last tile was: that
 * is where the thumb is, and a row of its own below would be off a small screen with a long sentence.
 */
const props = defineProps({
  /** the pieces, mixed */
  tiles: { type: Array, required: true },
  hint: { type: String, default: '照順序點下面的字' },
  /** the tile that lies in its place from the start; -1: none */
  first: { type: Number, default: -1 },
  /** [[role, label], …]: the places of a sentence pattern */
  roles: { type: Array, default: null },
  /** what became of it, said by the parent: '' | 'right' | 'wrong' */
  verdict: { type: String, default: '' },
  /** places that are wrong */
  wrongAt: { type: Array, default: () => [] }
})
/** the pieces' places in `tiles`, in the order they were put */
const emit = defineEmits(['check'])

const line = ref(props.first >= 0 ? [props.first] : [])
const full = computed(() => line.value.length === props.tiles.length)
const closed = computed(() => !!props.verdict)

function put (k) {
  if (closed.value || tapsHeld() || line.value.includes(k)) return
  // (taken back from the middle: its place is the first one open)
  const hole = line.value.indexOf(-1)
  line.value = hole >= 0 ? line.value.map((x, i) => (i === hole ? k : x)) : [...line.value, k]
  sfx('tap')
  if (ready.value) holdTaps()     // 檢查 comes under the finger
}
const given = i => i === 0 && props.first >= 0
function take (i) {
  if (closed.value || tapsHeld() || given(i) || !(line.value[i] >= 0)) return
  // a pattern keeps its other places as they are; a sentence closes up
  line.value = props.roles ? trim(line.value.map((x, j) => (j === i ? -1 : x))) : line.value.filter((_, j) => j !== i)
  sfx('tap')
}
const trim = list => { const out = [...list]; while (out.length && out.at(-1) < 0) out.pop(); return out }
const ready = computed(() => full.value && !line.value.includes(-1))
function check () { if (ready.value && !closed.value && !tapsHeld()) emit('check', [...line.value]) }

/** The line is as high from the start as the tiles will make it: growing, it would push the others away under the finger. */
const bank = ref(null)
const room = ref(0)
onMounted(() => { if (!props.roles && bank.value) room.value = bank.value.offsetHeight + 22 })
</script>

<template>
  <div class="sb" :class="verdict && `sb--${verdict}`">
    <div v-if="roles" class="sb__slots" :style="{ '--cols': roles.length === 4 ? 2 : roles.length }">
      <button
        v-for="([role, label], i) in roles" :key="i"
        class="sb__slot" :class="[`role--${role}`, { 'sb__slot--on': line[i] >= 0, 'sb__slot--no': wrongAt.includes(i) }]"
        :disabled="closed" @click="take(i)"
      >
        <span class="sb__role zh">{{ label }}</span>
        <span class="sb__body">{{ line[i] >= 0 ? tiles[line[i]] : '\u200B' }}</span>
      </button>
    </div>
    <div v-else class="built sb__line" :class="{ 'sb__line--empty': !line.length }" :style="room ? { minHeight: `${room}px` } : null">
      <span v-if="!line.length" class="sb__ph zh">{{ hint }}</span>
      <button v-for="(k, i) in line" :key="k" class="wtile sb__tile" :class="{ 'sb__tile--given': given(i) }" :disabled="closed" @click="take(i)">{{ tiles[k] }}</button>
      <span v-if="first >= 0 && line.length === 1" class="sb__ph zh">{{ hint }}</span>
    </div>

    <div ref="bank" class="sb__bank" :class="{ 'sb__bank--out': ready }">
      <button
        v-for="(t, k) in tiles" :key="k"
        class="wtile sb__tile" data-opt :class="{ 'sb__tile--used': line.includes(k) }"
        :disabled="line.includes(k) || closed" @click="put(k)"
      >{{ t }}</button>
      <button v-if="ready && !closed" class="btn btn--primary btn--block zh sb__go" data-act="check" @click="check">檢查</button>
    </div>
  </div>
</template>

<style scoped>
.sb { display: flex; flex-direction: column; gap: var(--sp-4); width: 100%; }
.sb__line { display: flex; flex-wrap: wrap; align-content: flex-start; align-items: center; justify-content: center; gap: 6px; min-height: 114px; padding: 10px 8px; background: var(--surface-solid); }
.sb__line--empty { align-content: center; }
.sb__ph { font-size: var(--step--1); color: var(--ink-2); }
.sb__tile { min-height: 44px; padding: 6px 13px; font-family: var(--font-word); font-size: var(--step-1); font-weight: 600; line-height: 1.2; touch-action: manipulation; }
/* (narrower than in the bank: the line has a margin, and as many of them must fit into a row) */
.sb__line .sb__tile { padding: 6px 11px; animation: sb-land 0.16s ease-out; }
/* (in its place from the start: it does not look like one to take back) */
.sb__line .sb__tile--given { padding: 6px 4px; background: none; border-color: transparent; box-shadow: none; animation: none; }
.sb__tile--given + .sb__ph { flex: 1 0 100%; }
@keyframes sb-land { from { transform: translateY(8px); opacity: 0.3; } }
.sb__bank { position: relative; display: flex; flex-wrap: wrap; align-content: flex-start; justify-content: center; gap: 8px; min-height: 58px; }
.sb__bank--out .sb__tile { visibility: hidden; }
.sb__go { position: absolute; inset: 0 0 auto; animation: sb-go 0.2s ease-out; }
@keyframes sb-go { from { opacity: 0; } }
.sb__tile--used { opacity: 0.22; box-shadow: none; }
.sb--right .sb__line, .sb--wrong .sb__line { border-style: solid; }
.sb--right .sb__line { background: linear-gradient(var(--jade-wash), var(--jade-wash)), var(--surface-solid); border-color: var(--jade-edge); }
.sb--wrong .sb__line { background: linear-gradient(var(--redpen-wash), var(--redpen-wash)), var(--surface-solid); border-color: var(--rose-edge); }

.sb__slots { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 8px; }
.sb__slot { display: flex; flex-direction: column; align-items: center; gap: 2px; min-height: 80px; padding: 7px 6px 8px; border-radius: 12px; border: 1.5px dashed var(--rc); background: linear-gradient(var(--rw), var(--rw)), var(--surface-solid); touch-action: manipulation; }
.sb__role { font-size: var(--step--2); font-weight: 700; color: var(--rc); }
.sb__body { margin: auto; font-family: var(--font-word); font-size: var(--step-0); font-weight: 600; line-height: 1.25; color: var(--ink); text-wrap: balance; }
.sb__slot--on { border-style: solid; }
.sb__slot--no { border-color: var(--redpen); background: linear-gradient(var(--redpen-wash), var(--redpen-wash)), var(--surface-solid); }
.sb__slot--no .sb__body { color: var(--redpen); text-decoration: line-through; text-decoration-thickness: 1.5px; }
</style>
