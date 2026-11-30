<script setup>
/**
 * Speech diagnostics (v6.1.2).
 *
 * Whether speech is *audible* is the one thing no test here can check, so
 * this panel takes the playback path apart into variants the learner can tap
 * on the actual phone and report back: which ones make a sound, plus the
 * engine's own start/end/error events and timings for each.
 */
import { ref, computed, onMounted } from 'vue'
import { whenVoicesReady, englishVoices, chosenVoice, plainMode, setPlainMode, ttsSupported, activeEngine } from '@/lib/tts'
import { speakAudio, unlockAudio } from '@/lib/audioTts'
import { useSettings } from '@/stores/settings'
import { diagFlag, setDiagFlag } from '@/lib/audioSession'

const settings = useSettings()
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
const WORD = 'apple. Ted took the train.'

const open = ref(false)
const voices = ref([])
const allCount = ref(0)
const pick = ref('')
const log = ref([])
const plain = ref(plainMode())
const session = ref(sessionType())
const noSession = ref(diagFlag('noSession'))
const noUnlock = ref(diagFlag('noUnlock'))
// Called from the template with a name, never the ref: the template unwraps
// refs, and v6.1.3 passed the unwrapped boolean here — the switches threw.
const noKeepAlive = ref(diagFlag('noKeepAlive'))
const FLAGS = { noSession, noUnlock, noKeepAlive }
const FLAG_NAMES = { noSession: '不設定音訊模式', noUnlock: '不送靜音解鎖', noKeepAlive: '播完不保持音訊開啟' }
function toggle (name) {
  const r = FLAGS[name]
  r.value = !r.value
  setDiagFlag(name, r.value)
  add(`${FLAG_NAMES[name]}：${r.value ? '開' : '關'}（完全關掉 App 再打開才生效）`)
}
let n = 0
const version = __APP_VERSION__
const engineNow = activeEngine() === 'audio' ? '音檔' : '系統語音'

function sessionType () {
  try { return navigator.audioSession ? navigator.audioSession.type : '（不支援）' } catch { return '（讀取失敗）' }
}

onMounted(async () => {
  if (!synth) return
  await whenVoicesReady()
  allCount.value = (synth.getVoices() || []).length
  voices.value = englishVoices()
  pick.value = voices.value[0]?.voiceURI || ''
})

const auto = computed(() => {
  voices.value // re-evaluate once the list is in
  const v = synth ? chosenVoice(settings.state.ttsVoiceURI) : null
  return v ? `${v.name} (${v.lang}${v.localService ? '' : '・網路'})` : '（無）'
})

function add (line) { log.value = [...log.value, line].slice(-40) }

/** One test utterance, spoken inside the tap; logs its events. */
function run (label, { voice = null, lang = '', warm = false } = {}) {
  if (!synth) return
  const t0 = performance.now()
  const ms = () => Math.round(performance.now() - t0)
  const tag = `${++n}. ${label}`
  let started = false
  try {
    if (synth.speaking || synth.pending) synth.cancel()
    if (warm) {
      const w = new SpeechSynthesisUtterance('a a')
      if (voice) { w.voice = voice; w.lang = voice.lang }
      w.volume = 0
      synth.speak(w)
    }
    const u = new SpeechSynthesisUtterance(WORD)
    if (voice) { u.voice = voice; u.lang = voice.lang }
    else if (lang) u.lang = lang
    u.onstart = () => { started = true; add(`${tag}：開始 ${ms()}ms`) }
    u.onend = () => add(`${tag}：結束 ${ms()}ms${started ? '' : '（沒有開始就結束）'}`)
    u.onerror = e => add(`${tag}：錯誤 ${e?.error || '?'} ${ms()}ms`)
    synth.speak(u)
    add(`${tag}：已送出`)
    setTimeout(() => { if (!started) add(`${tag}：3 秒內沒有開始`) }, 3000)
  } catch (e) {
    add(`${tag}：例外 ${e?.message || e}`)
  }
}

/** v6.2.1: the audio-file path itself — what iOS 27 actually uses now. */
async function runAudio (label, text) {
  const tag = `${++n}. ${label}`
  const t0 = performance.now()
  const c = unlockAudio()
  add(`${tag}：已送出（AudioContext ${c ? c.state : '無'}）`)
  try {
    const ok = await speakAudio(text, { rate: 0.9 })
    add(`${tag}：${ok ? '播完' : '被中斷'} ${Math.round(performance.now() - t0)}ms（AudioContext ${c?.state}）`)
  } catch (e) {
    add(`${tag}：失敗 ${e?.code || ''} ${e?.message || e}`)
  }
}

const picked = () => voices.value.find(v => v.voiceURI === pick.value) || null
const autoVoice = () => chosenVoice(settings.state.ttsVoiceURI)

function setSession (type) {
  try { navigator.audioSession.type = type } catch (e) { add(`audioSession 設定失敗：${e?.message || e}`) }
  session.value = sessionType()
  add(`audioSession → ${session.value}`)
}

function resetPlain () {
  setPlainMode(false)
  plain.value = false
  add('已恢復「自動選擇語音」模式')
}

const report = computed(() => [
  `版本: ${__APP_VERSION__}　發音來源: ${activeEngine() === 'audio' ? '音檔' : '系統語音'}`,
  `UA: ${navigator.userAgent}`,
  `voices: ${allCount.value} 個（英文 ${voices.value.length}）`,
  `自動選擇: ${auto.value}`,
  `audioSession: ${session.value}`,
  `預設語音模式: ${plain.value ? '是' : '否'}`,
  `開關: 不設定音訊模式=${noSession.value ? '開' : '關'} 不送靜音解鎖=${noUnlock.value ? '開' : '關'} 不保持開啟=${noKeepAlive.value ? '開' : '關'}`,
  `英文語音: ${voices.value.slice(0, 12).map(v => `${v.name}/${v.lang}${v.localService ? '' : '/net'}${v.default ? '/default' : ''}`).join(', ')}`,
  '--',
  ...log.value
].join('\n'))

async function copy () {
  try { await navigator.clipboard.writeText(report.value); add('已複製診斷結果') } catch { add('無法複製，請截圖') }
}
</script>

<template>
  <div v-if="ttsSupported" class="diag">
    <button class="btn btn--quiet btn--sm zh" :aria-expanded="open" @click="open = !open">
      {{ open ? '收起語音診斷' : '沒有聲音？語音診斷' }}
    </button>

    <div v-if="open" class="diag__body">
      <p class="note zh">
        逐一按下面的按鈕，記下<strong>哪幾個有聲音</strong>，再按「複製診斷結果」貼給開發者。
        每個按鈕都會唸 “apple. Ted took the train.”。
      </p>

      <dl class="diag__info zh">
        <dt>自動選擇的語音</dt><dd>{{ auto }}</dd>
        <dt>語音數量</dt><dd>{{ allCount }}（英文 {{ voices.length }}）</dd>
        <dt>音訊模式</dt><dd>{{ session }}</dd>
        <dt>已改用系統預設語音</dt>
        <dd>
          {{ plain ? '是（之前偵測到語音沒有開始）' : '否' }}
          <button v-if="plain" class="btn btn--quiet btn--sm zh" @click="resetPlain">恢復自動選擇</button>
        </dd>
      </dl>

      <div class="diag__grid">
        <button class="btn btn--ghost btn--sm zh" @click="run('A 系統預設')">A 系統預設語音</button>
        <button class="btn btn--ghost btn--sm zh" @click="run('B 只設 en-US', { lang: 'en-US' })">B 只指定英文</button>
        <button class="btn btn--ghost btn--sm zh" @click="run('C 自動選擇的語音', { voice: autoVoice() })">C 自動選擇的語音</button>
        <button class="btn btn--ghost btn--sm zh" @click="run('D C＋靜音前導', { voice: autoVoice(), warm: true })">D C＋靜音前導</button>
      </div>

      <p class="note zh">
        A～E 測的是系統語音（iOS 27 上本來就沒聲音）；<strong>F、G 測的是新的音檔播放</strong>。
        版本 {{ version }}，目前發音來源：<strong>{{ engineNow }}</strong>。
      </p>
      <div class="diag__grid">
        <button class="btn btn--ghost btn--sm zh" @click="runAudio('F 單字音檔', 'people')">F 單字音檔</button>
        <button class="btn btn--ghost btn--sm zh" @click="runAudio('G Gemini 句子', 'Ted took the train to the airport.')">G Gemini 句子</button>
      </div>

      <div class="field">
        <label class="label zh" for="diag-voice">E 指定任一語音</label>
        <div class="row row-2">
          <select id="diag-voice" v-model="pick" class="input">
            <option v-for="v in voices" :key="v.voiceURI" :value="v.voiceURI">{{ v.name }} ({{ v.lang }})</option>
          </select>
          <button class="btn btn--ghost btn--sm zh" @click="run(`E ${picked()?.name || ''}`, { voice: picked() })">播放</button>
        </div>
      </div>

      <div v-if="session !== '（不支援）'" class="row row-2 diag__wrap">
        <button class="btn btn--quiet btn--sm" @click="setSession('auto')">audioSession → auto</button>
        <button class="btn btn--quiet btn--sm" @click="setSession('playback')">audioSession → playback</button>
      </div>

      <div class="diag__flags">
        <p class="note zh">
          乾淨啟動測試：兩個都打開 → <strong>從多工畫面把 App 完全關掉再打開</strong> →
          直接進設定按 A。測完記得關回來。
        </p>
        <div class="row between">
          <span class="label zh">不設定音訊模式（audioSession）</span>
          <button class="toggle" :data-on="String(noSession)" :aria-pressed="noSession" @click="toggle('noSession')" />
        </div>
        <div class="row between">
          <span class="label zh">不送靜音解鎖語音</span>
          <button class="toggle" :data-on="String(noUnlock)" :aria-pressed="noUnlock" @click="toggle('noUnlock')" />
        </div>
        <div class="row between">
          <span class="label zh">播完不保持音訊開啟（比較「嘶」聲用）</span>
          <button class="toggle" :data-on="String(noKeepAlive)" :aria-pressed="noKeepAlive" @click="toggle('noKeepAlive')" />
        </div>
      </div>

      <a class="btn btn--ghost btn--sm btn--block zh" href="./tts-test.html" target="_blank" rel="noopener">開啟最乾淨的語音測試頁</a>

      <pre class="diag__log">{{ log.join('\n') || '（尚無紀錄）' }}</pre>
      <button class="btn btn--ghost btn--sm btn--block zh" @click="copy">複製診斷結果</button>
    </div>
  </div>
</template>

<style scoped>
.diag__body { display: grid; gap: var(--sp-3); margin-top: var(--sp-2); }
.diag__info { display: grid; grid-template-columns: auto 1fr; gap: 4px var(--sp-3); margin: 0; font-size: var(--step--1); }
.diag__info dt { color: var(--ink-2, inherit); opacity: 0.75; }
.diag__info dd { margin: 0; overflow-wrap: anywhere; }
.diag__grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.diag__wrap { flex-wrap: wrap; }
.diag__flags { display: grid; gap: var(--sp-2); }
.diag .row .input { flex: 1; min-width: 0; }
.diag__log {
  margin: 0; padding: var(--sp-3); max-height: 220px; overflow: auto;
  font-size: 12px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere;
  background: var(--surface-2); border-radius: 10px;
}
</style>
