<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { speak, stopSpeaking, ttsSupported, prefetch, activeEngine } from '@/lib/tts'
import { whenVisible } from '@/lib/whenVisible'
import { useSettings } from '@/stores/settings'
import UiIcon from '@/components/ui/UiIcon.vue'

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
    <UiIcon name="speakerWaves" :tight="size === 'sm'" :class="{ wave: playing }" /><i class="audio__air" />
  </button>
</template>

<style scoped>
/* v8: a small round of clear glass (the painting's multiply and screen layers)
   over a warm-white fill; the glyph in ink, in 藍 while it plays. Nothing
   isolates the button, so the glass blends with the paper under it */
.audio {
  position: relative;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--ink);
  background: rgba(255, 252, 246, 0.7);
  border: 0;
  flex-shrink: 0;
  box-shadow: 0 4px 10px -6px rgba(58, 46, 38, 0.35);
  transition: color 0.15s, background 0.15s;
}
.audio::before, .audio::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background-size: 100% 100%; pointer-events: none; }
.audio::before { background-image: url('@/assets/art/objects/glass-round-multiply.webp'); mix-blend-mode: multiply; }
.audio::after { background-image: url('@/assets/art/objects/glass-round-screen.webp'); mix-blend-mode: screen; }
.audio .uii { position: relative; z-index: 1; }
.audio:active:not(:disabled) { background: rgba(236, 226, 206, 0.85); }
.audio:disabled { opacity: 0.35; }
.audio--on { color: var(--pen); background: rgba(235, 240, 247, 0.85); }

.audio--sm { --air: 7px; width: 30px; height: 30px; }
.audio--md { --air: 1px; width: 42px; height: 42px; }
.audio--lg { width: 54px; height: 54px; }
/* v9: 44 pt for the finger, whatever its size to the eye */
.audio__air { position: absolute; inset: calc(-1 * var(--air, 0px)); }

.wave { animation: pulse 0.9s ease-in-out infinite; }
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
</style>
