<script setup>
import { computed, onMounted } from 'vue'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { worthOf, reviewedToday } from '@/lib/wordsrs'
import { fullGloss } from '@/lib/tasks'
import WordGame from '@/components/games/WordGame.vue'

/**
 * One word of the paper (lib/paperWords.js): asked at the rung it last passed, no feedback, and graded at once —
 * the answer is the word's review of the day. Right, it keeps its rung and its interval grows (`hold`: it was asked
 * below where it stands, so it does not climb); wrong, it goes down one rung, never two; skipped, it keeps it, as
 * 不知道 does in a review.
 */
const props = defineProps({ item: { type: Object, required: true } })
const emit = defineEmits(['answer'])
const words = useWords()
const progress = useProgress()
const session = useSession()

const word = computed(() => words.get(props.item.id))
const leaveOut = () => emit('answer', { correct: false, given: '', cause: '', void: true })
// its data is not on this device (a paper begun with a connection, continued without): left out, not wrong
onMounted(() => { if (!word.value?.meanings?.length) leaveOut() })

function onAnswer (a) {
  // v7.3: a listening item whose sound never played: no review, no mark
  if (a.void) return leaveOut()
  const { id } = props.item
  const card = progress.cardOf(id)
  // the paper was left half-way and the word has had its review of the day since: an answer like any other, no second review
  if (reviewedToday(card)) session.addRight(a.correct ? 1 : 0, 1)
  else {
    const w = worthOf('paper', card, a)
    progress.gradeCard(id, w.grade, w.opts)
  }
  if (a.correct) progress.clearWordErrors(id)
  emit('answer', { correct: a.correct, given: a.given || '', cause: a.cause || '', ask: a.ask || '', right: `${word.value.headword}　${fullGloss(word.value)}`, follow: a.follow, void: false })
}
</script>

<template>
  <div data-q="word" :data-ref="`word:${item.id}`" data-state="ask">
    <WordGame v-if="word?.meanings?.length" :word="word" :mode="item.mode" :seed="item.seed" :turn="item.turn" exam src="paper" @answer="onAnswer" />
  </div>
</template>
