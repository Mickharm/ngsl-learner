<script setup>
import { computed } from 'vue'
import { stemPieces, fillGap } from '@/lib/stem'

/**
 * A sentence with a gap. The gap is as wide as the widest of `options` from the start, so that nothing moves when the
 * word goes in (as in components/ui/FollowUp.vue); on a paper none goes in, and it is a short one.
 */
const props = defineProps({
  stem: { type: String, required: true },
  options: { type: Array, default: () => [] },
  /** what stands in the gap; null: still open */
  text: { type: String, default: null }
})
const NONE = '—'   // "no word here": then the sentence closes over the gap

const pieces = computed(() => stemPieces(props.stem))
const wides = computed(() => props.options.filter(o => o !== NONE))
const put = (t, i) => fillGap(pieces.value, t, i)
/** What touches the gap (a comma, a quote) stays on its line. */
const shown = computed(() => {
  const out = pieces.value.map(p => ({ lead: '', tail: '', ...p }))
  out.forEach((p, i) => {
    if (p.t != null) return
    const a = out[i - 1]; const b = out[i + 1]
    if (a?.t) a.t = a.t.replace(/[^\s\u2E80-\uFFEF]+$/, m => { p.lead = m; return '' })
    if (b?.t) b.t = b.t.replace(/^[^\s\u2E80-\uFFEF]+/, m => { p.tail = m; return '' })
  })
  return out
})
const closed = computed(() => {
  if (props.text !== NONE) return ''
  const s = props.stem.replace(/\s*_{2,}\s*/, m => (/^\s.*\s$/s.test(m) ? ' ' : '')).trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
})
</script>

<template>
  <p v-if="closed" class="qc__en gs gs--closed">{{ closed }}</p>
  <p v-else class="qc__en gs">
    <template v-for="(p, i) in shown" :key="i">
      <template v-if="p.t != null">{{ p.t }}</template>
      <span v-else class="gs__keep">{{ p.lead }}<span class="gs__gap" :class="{ 'gs__gap--on': text != null }">
        <span class="gs__in"><span v-if="text == null" class="gs__sr">空格</span>{{ text == null ? '\u200B' : put(text, p.gap) }}</span>
        <span v-for="o in wides" :key="o" class="gs__w" aria-hidden="true">{{ put(o, p.gap) }}</span>
      </span>{{ p.tail }}</span>
    </template>
  </p>
</template>

<style scoped>
.gs__keep { white-space: nowrap; }
/* a rule under each of its lines: two of the options need two */
.gs__gap {
  --ink-gap: var(--pen);
  display: inline-grid; justify-items: center; white-space: normal; max-width: 100%; min-width: 2.6em; margin: 0 3px; padding: 0 4px 2.5px; line-height: 1.25;
  background: repeating-linear-gradient(to top, var(--ink-gap) 0 2.5px, transparent 2.5px 1.25em) bottom / 100% calc(100% - 4px) no-repeat;
}
.gs__in, .gs__w { grid-area: 1 / 1; }
.gs__w { visibility: hidden; font-weight: 700; }
.gs__gap--on { --ink-gap: var(--jade); color: var(--jade); font-weight: 700; }
.gs__gap--on .gs__in { animation: gs-land 0.24s ease-out; }
.gs--closed { color: var(--jade); }
.gs__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@keyframes gs-land { from { transform: translateY(12px); opacity: 0; } }
</style>
