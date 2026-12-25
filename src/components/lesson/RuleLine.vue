<script setup>
import { computed } from 'vue'

/**
 * One line of a rule, `English` in backticks. It breaks between clauses, a long clause at its arrow or bracket, a long
 * piece of that at its 、; the one word a rule ends with (`：name`) stays with what it shows. English is not broken at
 * its hyphens (as in RuleCard.vue).
 */
const props = defineProps({ text: { type: String, default: '' } })
const cut = (t, at) => t.replace(at, '$&\n').split('\n').filter(Boolean)
const runs = t => t.split(/`([^`]+)`/).map((t, i) => ({ t, en: i % 2 === 1 })).filter(r => r.t)
const clauses = computed(() => cut(String(props.text).replace(/ (?=[→（/])/g, '\u00A0'), /(?:[，；。？！]|：(?!`[^`\s]+`$))+[」』）]*/g)
  .map(c => cut(c, /(?=[→（])/g).map(part => cut(part, /、/g).map(runs))))
</script>

<template>
  <span v-for="(c, i) in clauses" :key="i" class="rl"><span v-for="(part, j) in c" :key="j" class="rl"><span v-for="(p, m) in part" :key="m" class="rl"><template v-for="(r, k) in p" :key="k"><b v-if="r.en" class="rl__en"><template v-for="(w, n) in r.t.split(/(\s+)/)" :key="n"><span v-if="w.trim()" class="rl__w">{{ w }}</span><template v-else>{{ w }}</template></template></b><template v-else>{{ r.t }}</template></template></span></span></span>
</template>

<style scoped>
.rl { display: inline-block; max-width: 100%; }
.rl__en { font-family: var(--font-word); font-weight: 700; color: var(--pen); }
.rl__w { white-space: nowrap; }
</style>
