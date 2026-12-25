<script setup>
import { ref, shallowRef, computed, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { generateDialogue, learnerMessage } from '@/lib/gemini'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import SessionHeader from '@/components/SessionHeader.vue'
import AudioButton from '@/components/AudioButton.vue'
import { speak, stopSpeaking } from '@/lib/tts'

/**
 * 旅遊會話: what is said at twenty places on a trip, to be read and heard; it asks nothing. A dialogue is written by
 * the AI the first time its place is opened, with words the learner is learning, and kept in the account.
 */

/** Two to a row, in the order of a trip. `prompt`: what the AI is told. */
const PLACES = [
  { key: 'checkin', label: '機場報到', prompt: '在機場櫃檯辦理登機報到、託運行李' },
  { key: 'security', label: '出入境查驗', prompt: '通過海關與入境審查，回答旅行目的' },
  { key: 'atm', label: '換匯', prompt: '在銀行或匯兌處換錢、詢問手續費' },
  { key: 'sim', label: '辦網路卡', prompt: '在電信櫃檯辦 SIM 卡或 eSIM、詢問流量' },
  { key: 'train', label: '搭車買票', prompt: '在車站買票、確認月台與班次' },
  { key: 'taxi', label: '搭計程車', prompt: '叫車、說明目的地、詢問車資' },
  { key: 'hotel-checkin', label: '飯店入住', prompt: '到飯店櫃檯 check in、詢問設施' },
  { key: 'hotel-issue', label: '房間有問題', prompt: '房間冷氣壞了 / 沒有熱水，向櫃檯反映' },
  { key: 'restaurant', label: '餐廳點餐', prompt: '在餐廳訂位、點餐、詢問餐點內容' },
  { key: 'allergy', label: '飲食限制', prompt: '告知服務生自己不吃某些食材，詢問替代餐點' },
  { key: 'cafe', label: '咖啡廳', prompt: '在咖啡廳點飲料、詢問 Wi-Fi 密碼' },
  { key: 'directions', label: '問路', prompt: '在街上向路人問路、確認方向與距離' },
  { key: 'tickets', label: '買門票', prompt: '在景點售票口買票、詢問開放時間' },
  { key: 'smalltalk', label: '閒聊', prompt: '和旅途中認識的人閒聊，介紹自己來自台灣' },
  { key: 'shopping', label: '購物', prompt: '在店裡問尺寸顏色、試穿、結帳' },
  { key: 'bargain', label: '退換貨', prompt: '拿發票回店裡退貨或換貨' },
  { key: 'pharmacy', label: '藥局', prompt: '在藥局描述不舒服的症狀、買成藥' },
  { key: 'lost', label: '東西掉了', prompt: '行李或錢包遺失，到服務台求助報案' },
  { key: 'emergency', label: '緊急狀況', prompt: '請人幫忙叫救護車或報警，說明狀況' },
  { key: 'business', label: '出差會面', prompt: '出差時與海外同事初次見面、簡短自我介紹' }
]

const settings = useSettings()
const auth = useAuth()
const words = useWords()
const progress = useProgress()
const router = useRouter()

const state = ref('choose')      // choose | loading | error | reading
const place = shallowRef(null)
const dialogue = shallowRef(null)
const errMsg = ref('')
const showZh = ref(true)
const at = ref(-1)               // the line being read out, -1: none

const recentWords = computed(() =>
  words.getMany([...progress.cards.keys()].slice(-20)).filter(w => w.enriched).slice(0, 10)
)

/* ---------------- a dialogue ---------------- */

/** The one written before, or else a new one. (An account that cannot be asked is an error, not "there is none".) */
async function find (p) {
  if (auth.userId) {
    const { data, error } = await supabase.from('dialogues')
      .select('payload').eq('user_id', auth.userId).eq('scene_key', p.key).maybeSingle()
    if (error) throw new TypeError(error.message)
    if (data?.payload?.lines?.length) return data.payload
  }
  return write(p)
}

/** Kept also when the page has been left meanwhile; until then the one before stays. */
async function write (p) {
  if (!settings.hasGeminiKey) throw new Error('對話是 AI 現寫的，要先在設定裡填你自己的 Gemini 金鑰。')
  const text = await generateDialogue({
    sceneKey: p.key,
    sceneLabel: p.prompt,
    words: recentWords.value,
    key: settings.state.geminiKey,
    model: settings.state.geminiModel
  })
  if (auth.userId) {
    supabase.from('dialogues').upsert({ user_id: auth.userId, scene_key: p.key, payload: text }, { onConflict: 'user_id,scene_key' }).then(() => {}, () => {})
  }
  return text
}

async function open (p, anew = false) {
  stop()
  place.value = p
  dialogue.value = null
  state.value = 'loading'
  window.scrollTo(0, 0)
  const here = () => place.value === p && state.value === 'loading'
  try {
    // left while it is being written and opened again: the same one is waited for, not a second one asked for
    const k = `${auth.userId}:${p.key}`
    if (!running.has(k)) running.set(k, (anew ? write(p) : find(p)).finally(() => running.delete(k)))
    const text = await running.get(k)
    if (here()) { dialogue.value = text; state.value = 'reading' }
  } catch (e) {
    if (here()) { errMsg.value = learnerMessage(e, '對話沒寫成，等一下再試。'); state.value = 'error' }
  }
}

function back () {
  stop()
  if (state.value === 'choose') return void (window.history.state?.back ? router.back() : router.push('/courses'))
  state.value = 'choose'
  window.scrollTo(0, 0)
}

/* ---------------- read out ---------------- */

let turn = 0
const lines = ref([])
async function readAll () {
  if (at.value >= 0) return stop()
  const mine = ++turn
  for (const [i, line] of dialogue.value.lines.entries()) {
    at.value = i
    lines.value[i]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const heard = await speak(line.en, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
    if (mine !== turn) return
    if (!heard) break             // another line was tapped, or there is no sound
    await new Promise(resolve => setTimeout(resolve, 260))
    if (mine !== turn) return
  }
  at.value = -1
}
function stop () {
  turn++
  at.value = -1
  stopSpeaking()
}
// v7.0.5: 播放全部 used to play the whole dialogue on over whatever came next
onUnmounted(stop)
</script>

<script>
/** Dialogues being written now. */
const running = new Map()
</script>

<template>
  <div class="view" data-screen="travel" :data-step="state">
    <SessionHeader :title="state === 'choose' ? '旅遊會話' : place.label" :exit-label="state === 'choose' ? '離開' : '所有情境'" :exit-action="back" />

    <!-- which place -->
    <main v-if="state === 'choose'" class="shell trv">
      <header>
        <h1 class="page-title zh">想練哪個情境？</h1>
        <p class="lead zh">用你正在學的字，現寫一段出國會說的對話。<br>寫好會存起來，下次打開就有。</p>
      </header>
      <ul class="card places">
        <li v-for="p in PLACES" :key="p.key"><button class="spot zh" @click="open(p)">{{ p.label }}</button></li>
      </ul>
    </main>

    <!-- being written -->
    <main v-else-if="state === 'loading'" class="shell gate" role="status">
      <div class="gate__spinner"><span /><span /><span /></div>
      <h2 class="gate__title zh">正在準備對話</h2>
      <p class="gate__desc zh">十幾句，會用上你學過的字。</p>
    </main>

    <main v-else-if="state === 'error'" class="shell gate">
      <h2 class="gate__title zh">還沒有這段對話</h2>
      <p class="gate__desc zh">{{ errMsg }}</p>
      <RouterLink v-if="/設定/.test(errMsg)" to="/settings" class="btn btn--primary btn--block zh">去設定</RouterLink>
      <button v-else class="btn btn--primary btn--block zh" @click="open(place)">再試一次</button>
    </main>

    <!-- the dialogue -->
    <main v-else-if="dialogue" class="shell trv">
      <header>
        <h1 class="trv__t zh">{{ dialogue.scene_zh }}</h1>
        <p class="trv__en">{{ dialogue.scene }}</p>
      </header>
      <div class="trv__do">
        <button class="btn btn--ghost btn--sm zh" :aria-pressed="at >= 0" @click="readAll">{{ at >= 0 ? '停止朗讀' : '朗讀整段' }}</button>
        <button class="btn btn--quiet btn--sm zh" @click="showZh = !showZh">{{ showZh ? '收起中文' : '看中文' }}</button>
      </div>

      <div class="lines">
        <div
          v-for="(l, i) in dialogue.lines" :key="i" ref="lines"
          class="line" :class="[l.speaker === 'you' ? 'line--you' : 'line--other', { 'line--now': at === i }]"
        >
          <div class="line__b">
            <p class="line__en">{{ l.en }}</p>
            <p v-if="showZh" class="line__zh zh">{{ l.zh }}</p>
          </div>
          <AudioButton :text="l.en" size="sm" />
        </div>
      </div>

      <section v-if="dialogue.key_phrases?.length" class="card keyp">
        <h2 class="keyp__h zh">先記這幾句</h2>
        <div v-for="(p, i) in dialogue.key_phrases" :key="i" class="kp">
          <div class="kp__b"><p class="kp__en">{{ p.en }}</p><p class="kp__zh zh">{{ p.zh }}</p></div>
          <AudioButton :text="p.en" size="sm" />
        </div>
      </section>

      <button class="btn btn--quiet btn--sm trv__new zh" @click="open(place, true)">換一段新的</button>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.trv { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.lead { font-size: 0.9375rem; line-height: 1.65; color: var(--ink-2); margin-top: 4px; }

.places { display: grid; grid-template-columns: 1fr 1fr; column-gap: 20px; padding: 2px 18px; }
.places::after, .keyp::after { content: none; }
.places li:nth-child(n + 3) { box-shadow: inset 0 0.5px 0 var(--rule); }
.spot { width: 100%; min-height: 54px; font-size: 1.0625rem; font-weight: 700; text-align: left; }
.spot:active { color: var(--pen); }

.gate { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); text-align: center; min-height: 60dvh; }
.gate__title { font-size: var(--step-1); font-weight: 700; }
.gate__desc { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.7; max-width: 24em; margin-bottom: var(--sp-2); text-wrap: balance; }
.gate__spinner { display: flex; gap: 6px; }
.gate__spinner span { width: 8px; height: 8px; border-radius: 50%; background: var(--jade); animation: bounce 1.1s ease-in-out infinite; }
.gate__spinner span:nth-child(2) { animation-delay: 0.14s; }
.gate__spinner span:nth-child(3) { animation-delay: 0.28s; }
@keyframes bounce { 0%,70%,100% { transform: translateY(0); opacity: 0.4; } 35% { transform: translateY(-7px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .gate__spinner span { animation: none; opacity: 0.7; } }

.trv__t { font-size: var(--step-1); font-weight: 700; line-height: 1.4; text-wrap: balance; }
.trv__en { font-family: var(--font-word); font-size: 0.9375rem; line-height: 1.6; color: var(--ink-2); }
.trv__do { display: flex; align-items: center; gap: var(--sp-2); }
.trv__new { align-self: center; }

.lines { display: flex; flex-direction: column; gap: var(--sp-3); }
.line { display: flex; align-items: flex-end; gap: var(--sp-2); scroll-margin: 90px 0 60px; }
.line--you { flex-direction: row-reverse; }
.line__b { max-width: 82%; padding: 10px 14px; border-radius: var(--radius-lg); transition: box-shadow 0.2s; }
.line--other .line__b { background: var(--surface); box-shadow: var(--rim); border-bottom-left-radius: 5px; }
.line--you .line__b { background: var(--jade-wash); box-shadow: inset 0 0 0 1px var(--jade-edge); border-bottom-right-radius: 5px; }
.line--now .line__b { box-shadow: inset 0 0 0 1.5px var(--jade); }
.line__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; text-wrap: pretty; }
.line__zh { margin-top: 2px; font-size: 0.8125rem; line-height: 1.55; color: var(--ink-2); }

.keyp { padding: 14px 18px 6px; }
.keyp__h { font-size: 1.0625rem; font-weight: 700; }
.kp { display: flex; align-items: center; gap: var(--sp-3); padding: 10px 0; }
.kp + .kp { box-shadow: inset 0 0.5px 0 var(--rule); }
.kp__b { flex: 1; min-width: 0; }
.kp__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; }
.kp__zh { font-size: 0.8125rem; line-height: 1.55; color: var(--ink-2); }
</style>
