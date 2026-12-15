<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { speak, stopSpeaking, ttsSupported, prefetch, activeEngine } from '@/lib/tts'
import { whenVisible } from '@/lib/whenVisible'
import { useSettings } from '@/stores/settings'

const props = defineProps({
  text: { type: String, required: true },
  size: { type: String, default: 'md' },   // sm | md | lg
  rate: { type: Number, default: null },
  label: { type: String, default: '' },
  /** v7.4: which recorded voice says it (normal | second | third | fourth): a line of the series is its speaker's */
  voice: { type: String, default: '' }
})

const settings = useSettings()
const playing = ref(false)

async function play () {
  if (!ttsSupported) return
  // a second tap stops it (朗讀全文 runs for minutes and used to ignore taps)
  if (playing.value) { stopSpeaking(); playing.value = false; return }
  playing.value = true
  await speak(props.text, {
    rate: props.rate ?? settings.state.ttsRate,
    voice: props.voice || undefined,
    voiceURI: settings.state.ttsVoiceURI,
    leadIn: settings.state.ttsLeadIn
  })
  playing.value = false
}

/**
 * v6.2.5, audio engine only: have the clip ready before the tap. A sentence's
 * first play used to wait for Gemini to make it; it is asked for as soon as
 * this button is on screen instead.
 */
const el = ref(null)
let off = null
function arm () {
  off?.()
  off = null
  if (!el.value || !props.text || activeEngine() !== 'audio') return
  const item = props.voice ? { text: props.text, voice: props.voice } : props.text
  // only on screen, not yet asked for: within the day's smaller budget (lib/audioTts.js)
  off = whenVisible(el.value, () => prefetch(item, { lazy: true }))
}
onMounted(arm)
watch(() => [props.text, props.voice], arm)
onBeforeUnmount(() => off?.())

defineExpose({ play })
</script>

<template>
  <button
    ref="el"
    class="audio"
    :class="[`audio--${size}`, { 'audio--on': playing }]"
    :disabled="!ttsSupported"
    :aria-label="label || `播放 ${text}`"
    :title="ttsSupported ? '播放發音' : '此瀏覽器不支援語音'"
    @click.stop="play"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 5 6.5 9H3v6h3.5L11 19z" />
      <path v-if="!playing" d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path v-else d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" class="wave" />
    </svg>
  </button>
</template>

<style scoped>
.audio {
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--pen);
  background: var(--pen-wash);
  border: 0;
  flex-shrink: 0;
  transition: color 0.15s, background 0.15s, transform 0.12s;
}
.audio:active:not(:disabled) { transform: scale(0.92); }
.audio:disabled { opacity: 0.35; }
.audio--on { color: var(--pen-ink); background: var(--pen); }

.audio--sm { width: 30px; height: 30px; }
.audio--sm svg { width: 15px; height: 15px; }
.audio--md { width: 42px; height: 42px; }
.audio--md svg { width: 21px; height: 21px; }
.audio--lg { width: 54px; height: 54px; }
.audio--lg svg { width: 26px; height: 26px; }

.wave { animation: pulse 0.9s ease-in-out infinite; }
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
</style>
