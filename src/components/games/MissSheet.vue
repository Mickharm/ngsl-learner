<script setup>
import { onMounted } from 'vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import FollowUp from '@/components/ui/FollowUp.vue'
import WordWhy from '@/components/WordWhy.vue'
import { useProgress } from '@/stores/progress'
import { useSettings } from '@/stores/settings'
import { speak } from '@/lib/tts'

/**
 * After a mistake with a word (v9): yours, the right one, one line that says why, and one example question that is
 * answered from it (lib/followup.js wrote both). The old explanation is behind 看完整說明.
 */
const props = defineProps({
  /** lib/followup.js followFor() */
  follow: { type: Object, required: true },
  /** what the full explanation needs: { word, task, verdict, other } */
  about: { type: Object, required: true },
  /** false: only told. A set has only so many example questions (lib/reviewSet.js FOLLOWS) */
  ask: { type: Boolean, default: true }
})
const emit = defineEmits(['next', 'secret', 'example'])
const progress = useProgress()
const settings = useSettings()

/** The example is no answer that counts, only one to learn from: how often one line is enough. */
function done ({ ok, void: unheard }) {
  if (ok === null || unheard) return
  emit('example', ok)
  progress.logDetail('follow', props.follow.ref, { k: props.follow.cause, ok, src: props.follow.src })
}

// the word is said as its line is read — unless the example is asked by ear, or says the word itself
onMounted(() => {
  if (props.ask && props.follow.q.kind !== 'pick') return
  speak(props.about.word.headword, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
})
</script>

<template>
  <AnswerSheet
    :right="false" :mine="follow.mine" :answer="follow.right" :reason="follow.reason" :hook="follow.hook || ''"
    @next="emit('next')"
  >
    <template v-if="ask" #follow><FollowUp :follow="follow" @done="done" @secret="emit('secret', $event)" /></template>
    <template #more><WordWhy v-bind="about" /></template>
  </AnswerSheet>
</template>
