<script setup>
import { computed } from 'vue'

/**
 * A title that breaks after its colon when it takes two lines, and not in the middle of 主詞: each part stays in one
 * piece as long as it fits, and no line begins with a slash. (`word-break: keep-all` breaks in other places in every
 * browser, `text-wrap: balance` anywhere.) `clauses`: a sentence, broken after its commas and full stops.
 */
const props = defineProps({ text: { type: String, default: '' }, clauses: { type: Boolean, default: false } })
const parts = computed(() => props.text.replace(/ \//g, '\u00a0/').match(props.clauses ? /[^：，。？]*[：，。？]|[^：，。？]+$/g : /[^：]*：|[^：]+$/g) || [])
</script>

<template><span v-for="(t, i) in parts" :key="i" class="ph">{{ t }}</span></template>

<style scoped>
.ph { display: inline-block; }
</style>
