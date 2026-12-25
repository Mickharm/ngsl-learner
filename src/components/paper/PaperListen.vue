<script>
/** Clips that have sounded since the app was opened: the second question about one takes an answer at once. */
const heard = new Set()
</script>

<script setup>
import { computed, watch, onMounted, onUnmounted } from 'vue'
import { useSettings } from '@/stores/settings'
import { useSession } from '@/stores/session'
import { todayKey } from '@/stores/progress'
import { useClipPlayer } from '@/lib/clipPlayer'
import { dayNo, withHeard } from '@/lib/listenLadder'
import { tapsHeld, HOLD_MS } from '@/lib/tapGuard'
import ClipStage from '@/components/listen/ClipStage.vue'

/**
 * One listening question of the paper (lib/paperListen.js), on the stage of the listening station: a short
 * conversation, heard as often as wanted, and three answers. What is said is not shown before 訂正.
 *
 * v7.3, as everywhere: what nobody heard is not a question. Until something has sounded no answer is taken; when it
 * does not come, the item can be left out — `void`, on neither side of the fraction.
 */
const props = defineProps({ item: { type: Object, required: true } })
const emit = defineEmits(['answer'])
const settings = useSettings()
const session = useSession()

const clip = computed(() => props.item.clip)
const player = useClipPlayer(clip, () => ({ rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn }))
const { sounded, silent } = player
const before = heard.has(props.item.id)
const open = computed(() => before || sounded.value)
watch(sounded, on => { if (on) heard.add(props.item.id) })

const shownAt = Date.now()
let timer = null
let done = false

function answer (i) {
  // the paper moves on in the same tap: the second tap of a double tap would answer the next item (v7.0.5)
  if (done || tapsHeld() || Date.now() - shownAt < HOLD_MS) return
  done = true
  clearTimeout(timer)
  player.stop()
  if (!open.value) return emit('answer', { correct: false, given: '', cause: '', void: true })
  const { id, ask, options, answer: right } = props.item
  // not new to the station any more; about the level a paper says nothing
  settings.set({ listen: withHeard(settings.state.listen, id, dayNo(todayKey())) })
  const correct = i === right
  session.addRight(correct ? 1 : 0, 1)
  emit('answer', { correct, given: i == null ? '' : options[i], cause: correct ? '' : 'listening', ask: `${clip.value.place}：${ask}`, right: options[right], void: false })
}

// by itself only the first time, so that the second question can be read first; and not when the page
// was opened here: a phone plays nothing before it has been touched
onMounted(() => { if (!before && settings.state.autoPlayAudio && navigator.userActivation?.hasBeenActive !== false) timer = setTimeout(player.again, 600) })
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <section class="plis" data-q="listen" :data-ref="item.id" :data-part="item.part" data-state="ask">
    <div class="card plis__stage">
      <p class="plis__place zh">{{ clip.place }}</p>
      <h1 class="plis__ask zh">{{ item.ask }}</h1>
      <ClipStage :clip="clip" :player="player" :cue="before ? '想再聽，按一下' : '按一下，開始聽'" :pass="false" />
    </div>
    <div class="plis__opts">
      <button v-for="(o, i) in item.options" :key="i" class="opt plis__opt zh" data-opt :disabled="!open" @click="answer(i)">{{ o }}</button>
    </div>
    <button v-if="open || silent" class="btn btn--ghost btn--sm zh plis__skip" data-act="skip" @click="answer(null)">{{ open ? '跳過' : '聽不到？這一題先不算' }}</button>
  </section>
</template>

<style scoped>
.plis { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); }
.plis__stage { width: 100%; padding: var(--sp-4) 10px 4px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.plis__place { font-size: var(--step--1); color: var(--ink-2); }
.plis__ask { margin-bottom: 10px; font-size: var(--step-1); font-weight: 700; line-height: 1.4; text-wrap: balance; }
.plis__opts { width: 100%; display: flex; flex-direction: column; gap: var(--sp-2); }
.plis__opt { min-height: 54px; padding: 8px var(--sp-4); font-size: var(--step-0); font-weight: 600; text-align: center; transition: opacity 0.3s; }
.plis__opt:disabled { opacity: 0.45; }
/* as 跳過 looks under the words of the same paper (WordGame.vue) */
.plis__skip { --h: 44px; min-height: 44px; min-width: 104px; color: var(--ink-2); }
</style>
