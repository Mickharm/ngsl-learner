<script setup>
import { useLessons } from '@/stores/lessons'
import { useProgress, todayKey } from '@/stores/progress'
import GrammarGame from '@/components/grammar/GrammarGame.vue'
import PartsGame from '@/components/parts/PartsGame.vue'
import SpellingGame from '@/components/lesson/SpellingGame.vue'
import { askOf, rightOf } from '@/lib/paperLessons'
import { keyOf } from '@/lib/lesson'
import { refOf } from '@/lib/subs'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'

/**
 * One lesson question of the paper (lib/paperLessons.js), no feedback. It counts for its unit and its sub-rule as an
 * earlier question in a lesson does: a miss brings the unit back tomorrow, and the sub-rule into the next lesson.
 */
const props = defineProps({ item: { type: Object, required: true } })
const emit = defineEmits(['answer'])
const lessons = useLessons()
const progress = useProgress()

const GAMES = { grammar: GrammarGame, essentials: GrammarGame, parts: PartsGame, spelling: SpellingGame }
const SKIP = { ok: false, mine: '', chose: '' }

// the paper moves on in the same tap: the second tap of a double tap would answer this one unseen (v7.0.5)
holdTaps()
let told = false
function onAnswer (a) {
  if (told) return
  told = true
  const { id, q } = props.item
  lessons.noteSub({ ref: refOf(q.unit, q.sub), key: q.key, right: a.ok, day: todayKey() })
  lessons.observe(id, a.ok)
  progress.bumpDay({ grammar_correct: a.ok ? 1 : 0, grammar_total: 1 })
  emit('answer', { correct: a.ok, given: a.mine || a.chose, chose: a.chose, cause: a.ok ? '' : 'lesson', ask: askOf(props.item), right: a.right || rightOf(props.item), void: false })
}
</script>

<template>
  <section class="ples" data-q="lesson" :data-ref="keyOf(item.q)" data-state="ask">
    <component :is="GAMES[item.kind]" :q="item.q" exam @answer="onAnswer" />
    <button class="btn btn--ghost btn--sm zh ples__skip" data-act="skip" @click="tapsHeld() || onAnswer(SKIP)">跳過</button>
  </section>
</template>

<style scoped>
.ples { display: flex; flex-direction: column; gap: var(--sp-3); }
/* as 跳過 looks under the words of the same paper (WordGame.vue) */
.ples__skip { align-self: center; --h: 44px; min-height: 44px; min-width: 104px; color: var(--ink-2); }
</style>
