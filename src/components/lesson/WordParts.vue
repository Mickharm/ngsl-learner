<script setup>
/** A word in its parts. Two plain words side by side would read as two words: a small ＋ joins them. */
defineProps({
  tiles: { type: Array, required: true },
  /** the part that is asked about */
  focus: { type: String, default: '' }
})
const joint = (a, b) => a?.kind === 'base' && b.kind === 'base'
</script>

<template>
  <span class="wp">
    <template v-for="(t, i) in tiles" :key="i">
      <span v-if="joint(tiles[i - 1], t)" class="wp__plus" aria-hidden="true">＋</span>
      <span class="lt" :class="[`lt--${t.kind}`, { 'wp--focus': focus && t.ref === focus }]">{{ t.text }}</span>
    </template>
  </span>
</template>

<style scoped>
.wp { display: inline-flex; flex-wrap: wrap; align-items: center; }
.wp__plus { margin: 0 -0.1em; font-size: 0.6em; color: var(--ink-3); }
.wp--focus { outline: 2.5px solid var(--focus); outline-offset: 3px; }
</style>
