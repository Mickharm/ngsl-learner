<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import { scoped } from '@/lib/userScope'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useToast } from '@/stores/toast'
import { useLessons } from '@/stores/lessons'
import { ladderOf } from '@/lib/wordsrs'
import { learnMinutes, reviewMinutes } from '@/lib/minutes'
import { testConnection } from '@/lib/gemini'
import { whenVoicesReady, englishVoices, speak, ttsSupported, ttsEngineSetting, setTtsEngine, activeEngine } from '@/lib/tts'
import { requestsToday, deviceStorage, clearSpeechFiles } from '@/lib/audioTts'
import { soundEnabled, setSoundEnabled, sfx } from '@/lib/sfx'

/**
 * 設定 (v9): what a learner may want to change, one line under each that says what it does. What is needed once in a
 * year stands behind two rows at the end of their groups: 聲音不正常的時候, and 備份、重新開始.
 */
const settings = useSettings()
const auth = useAuth()
const progress = useProgress()
const session = useSession()
const toast = useToast()
const router = useRouter()

const s = computed(() => settings.state)

/* ---- the day ---- */

const newMoved = ref(false)
/** What today's number of new words is when it is not the one set here. */
const newNote = computed(() => {
  if (session.newCountLocked) return newMoved.value ? '今天的新字已經排好了，改了明天生效。' : ''
  const n = session.newIds.length
  if (session.pace.count < s.value.newPerDay) return `複習比較多，今天先放慢到 ${n} 個。`
  if (n < s.value.newPerDay) return `現在的範圍只剩 ${n} 個沒學過的字，多複習幾天就會再往後開。`
  return ''
})
function setNew (n) { newMoved.value = true; settings.set({ newPerDay: n }) }

const newMinutes = computed(() => Math.max(1, Math.round(learnMinutes(s.value.newPerDay))))
/** A full day of reviews, from the rungs the words due next are on. (The home page has today's own minutes.) */
const soon = computed(() => [...progress.cards.values()].filter(c => c.state !== 'new').sort((a, b) => a.dueAt - b.dueAt).slice(0, 150))
const capMinutes = computed(() => {
  const due = Array.from({ length: s.value.reviewCap }, (_, i) => i)
  return Math.max(1, Math.round(reviewMinutes({ warm: [], due }, i => (soon.value.length ? ladderOf(soon.value[i % soon.value.length]) : 0))))
})

/* ---- the sound ---- */

/**
 * Three speeds instead of a slider from 0.5 to 1.3: a recording is slowed below 0.85 and otherwise played as it was
 * spoken (lib/audioTts.js), so most of that slider changed nothing. A speed set by hand before stays as it is.
 */
const RATES = [{ rate: 0.9, l: '一般', from: 0.85 }, { rate: 0.75, l: '慢一點', from: 0.7 }, { rate: 0.6, l: '很慢', from: 0 }]
const rateNow = computed(() => RATES.find(r => s.value.ttsRate >= r.from))

const sound = ref(soundEnabled())
function toggleSound () { sound.value = !sound.value; setSoundEnabled(sound.value); sfx('good') }

// (v6.2.0: which engine speaks)
const engine = ref(ttsEngineSetting())
const engineNow = ref(activeEngine())
function setEngine (v) {
  setTtsEngine(v)
  engine.value = v
  engineNow.value = activeEngine()
}
const engineNote = computed(() => (
  engineNow.value === 'audio' ? '現在：錄好的聲音，沒錄的句子請 Gemini 唸。'
    : engine.value === 'system' ? '現在：都用手機內建的聲音。' : '現在：錄好的聲音，沒錄的句子用手機內建的聲音。'
))
/** Gemini speech requests from this device today (v7.0.1; the day turns at 16:00 in Taiwan). */
const ttsToday = ref(requestsToday())

const voices = ref([])
onMounted(async () => {
  keyInput.value = s.value.geminiKey || ''
  await whenVoicesReady()
  voices.value = englishVoices()
})

/**
 * The lead-in has to be tuned by ear on the actual device — how much of the
 * opening the audio stream eats is a property of the phone, not the code.
 * The test phrase starts on a hard consonant on purpose: "Ted" losing its T
 * is obvious, where a word starting on a vowel just sounds slightly short.
 */
const TEST_PHRASE = 'Ted took the ten o\'clock train to the airport.'
function previewVoice () {
  speak(TEST_PHRASE, {
    rate: s.value.ttsRate,
    voiceURI: s.value.ttsVoiceURI,
    leadIn: s.value.ttsLeadIn,
    // the voice menu and the lead-in are about the device's own voice: where that voice is in use, test it
    // (v7.2 — the phrase has a recording too, which is what an audio-engine device plays)
    own: engineNow.value !== 'audio'
  })
}

// v7.2: the speech files kept on this device
const deviceUse = ref('')
const clearing = ref(false)
async function readDeviceUse () {
  const bytes = await deviceStorage()
  deviceUse.value = bytes == null ? '' : `${(bytes / 1048576).toFixed(1)} MB`
}
async function clearSpeech () {
  clearing.value = true
  const ok = await clearSpeechFiles()
  await readDeviceUse()
  clearing.value = false
  if (ok) toast.info('清掉了，要聽的時候會再下載')
  else toast.error('清不掉，可以到手機的設定裡清除網站資料')
}
onMounted(readDeviceUse)

/* ---- the Gemini key ---- */

const keyInput = ref('')
const keyVisible = ref(false)
const keyChanged = computed(() => keyInput.value.trim() !== (s.value.geminiKey || ''))
const testing = ref(false)
const testResult = ref(null)

function saveKey () {
  const geminiKey = keyInput.value.trim()
  settings.set({ geminiKey })
  testResult.value = null
  toast.info(geminiKey ? '金鑰存好了' : '金鑰移除了')
}
async function runTest () {
  testing.value = true
  testResult.value = null
  try {
    const r = await testConnection({ key: keyInput.value.trim() || s.value.geminiKey, model: s.value.geminiModel })
    if (r.switched) settings.set({ geminiModel: r.model })
    testResult.value = { ok: true, text: `連得上，回應花了 ${(r.fastMs / 1000).toFixed(1)} 秒。` }
  } catch (e) {
    testResult.value = { ok: false, text: e.message }
  } finally {
    testing.value = false
  }
}

/* ---- the account ---- */

function exportJson () {
  const payload = {
    exportedAt: new Date().toISOString(),
    settings: s.value,
    cards: [...progress.cards.values()],
    today: progress.today
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ngsl-backup-${progress.today.day}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function hardReset () {
  if (!confirm('這會刪除你所有的學習進度、複習排程與錯題記錄，而且無法復原。確定嗎？')) return
  if (!confirm('再確認一次：真的要清空全部進度？')) return
  await progress.resetAll()
  // the lesson rows went with it on the server; the copies in memory used to
  // stay on screen and be uploaded again with the next answer
  // (v7.0.5). And what was built from the old cards: the new-word sitting, the
  // rounds and their papers, the turns, the listening level, today and a paper in
  // progress (ngsl.exam: one begun under v8).
  await useLessons().forgetAll()
  for (const k of ['ngsl.exam', 'ngsl.lab']) { try { localStorage.removeItem(scoped(k, auth.userId)) } catch { /* ignore */ } }
  settings.wipeProgress()
  session.resetToday()
  await auth.wipeDevice()
  localStorage.removeItem(scoped('ngsl.placed', auth.userId))
  toast.info('進度已清空')
  router.push('/setup')
}

async function forget () {
  await auth.forgetDevice()
  toast.info('忘記了，下次打開要輸入密碼')
}
const rememberOpen = ref(false)
const rememberPw = ref('')
async function rememberHere () {
  if (!rememberOpen.value) { rememberOpen.value = true; return }
  if (rememberPw.value.length < 6) return
  try {
    await auth.signIn(auth.user.email, rememberPw.value, { remember: true })
    toast.info(auth.remembered ? '記住這台裝置了' : '沒辦法保存，請確認不是無痕模式')
    rememberOpen.value = false
  } catch (e) {
    toast.info(e.message)
  } finally { rememberPw.value = '' }
}
async function signOut () {
  await progress.flush()
  await auth.signOut()
  router.push('/login')
}

/* ---- the version ---- */

/**
 * Baked in at build time (vite.config.js `define`). Shown so it's possible
 * to tell, just by looking at the page, whether an already-open tab is
 * really running the latest deploy or a stale cached build.
 */
const appVersion = __APP_VERSION__
const buildSha = __BUILD_SHA__
const upd = ref({ state: 'idle' })
const UPD_TEXT = {
  checking: '檢查中…', offline: '連不上網路，等一下再試',
  current: '已經是最新版', updating: '下載新版中…', reset: '清除舊的檔案，重新載入…',
  stuck: '新版還沒換上，請完全關閉 App 再開'
}
async function checkUpdate () {
  const { ensureLatest } = await import('@/lib/updater')
  await ensureLatest({ force: true, onStatus: st => { upd.value = st } })
}
</script>

<template>
  <main class="shell set">
    <h1 class="page-title zh">設定</h1>

    <!-- ---------- the day ---------- -->
    <section class="card grp" aria-labelledby="set-day">
      <h2 id="set-day" class="grp__title zh">每天</h2>

      <div class="item">
        <p class="item__top"><label class="item__t zh" for="new">每日新單字</label><span class="item__v zh"><b class="num">{{ s.newPerDay }}</b> 個，約 <span class="num">{{ newMinutes }}</span> 分鐘</span></p>
        <input id="new" class="slider" type="range" min="5" max="30" step="1" :value="s.newPerDay" @input="setNew(+$event.target.value)">
        <p class="item__s zh">新字越多，之後每天要複習的也越多。</p>
        <p v-if="newNote" class="item__s item__s--now zh" aria-live="polite">{{ newNote }}</p>
      </div>

      <div class="item">
        <p class="item__top"><label class="item__t zh" for="cap">每日複習上限</label><span class="item__v zh"><b class="num">{{ s.reviewCap }}</b> 個，約 <span class="num">{{ capMinutes }}</span> 分鐘</span></p>
        <input id="cap" class="slider" type="range" min="20" max="150" step="5" :value="s.reviewCap" @input="settings.set({ reviewCap: +$event.target.value })">
        <p class="item__s zh">該複習的字超過這個數，就排到後面幾天。</p>
      </div>

      <button id="pace" class="item item--sw" role="switch" :aria-checked="s.autoPace !== false" @click="settings.set({ autoPace: s.autoPace === false })">
        <span class="item__body"><span class="item__t zh">自動調節新字量</span><span class="item__s zh">複習太多或最近常忘，新字先少一點。</span></span>
        <span class="toggle" :data-on="String(s.autoPace !== false)" />
      </button>
      <button id="adv" class="item item--sw" role="switch" :aria-checked="s.autoAdvance !== false" @click="settings.set({ autoAdvance: s.autoAdvance === false })">
        <span class="item__body"><span class="item__t zh">答對後自動下一題</span><span class="item__s zh">答錯一定會停下來，等你看完。</span></span>
        <span class="toggle" :data-on="String(s.autoAdvance !== false)" />
      </button>
    </section>

    <!-- ---------- the sound ---------- -->
    <section class="card grp" aria-labelledby="set-sound">
      <h2 id="set-sound" class="grp__title zh">發音</h2>
      <p v-if="!ttsSupported" class="item item__s zh">這個瀏覽器沒辦法播放語音。</p>

      <template v-else>
        <div class="item">
          <p id="set-rate" class="item__t zh">語速</p>
          <div class="seg" role="group" aria-labelledby="set-rate">
            <button
              v-for="r in RATES" :key="r.rate" class="seg__btn zh" :class="{ 'seg__btn--on': r === rateNow }" :aria-pressed="r === rateNow"
              @click="settings.set({ ttsRate: r.rate })"
            >{{ r.l }}</button>
          </div>
          <p class="item__s zh">聽不清楚的時候，可以先放慢。</p>
        </div>
        <button id="auto" class="item item--sw" role="switch" :aria-checked="s.autoPlayAudio" @click="settings.set({ autoPlayAudio: !s.autoPlayAudio })">
          <span class="item__body"><span class="item__t zh">字卡自動發音</span><span class="item__s zh">字卡一出現就先唸一次。</span></span>
          <span class="toggle" :data-on="String(s.autoPlayAudio)" />
        </button>
      </template>
      <button id="sfx" class="item item--sw" role="switch" :aria-checked="sound" @click="toggleSound">
        <span class="item__body"><span class="item__t zh">音效</span><span class="item__s zh">答對、答錯和遊戲裡的聲音。</span></span>
        <span class="toggle" :data-on="String(sound)" />
      </button>

      <details v-if="ttsSupported" class="fold">
        <summary class="item fold__t zh">聲音不正常的時候</summary>
        <div class="item">
          <label class="item__t zh" for="engine">用哪一種聲音</label>
          <select id="engine" class="input" :value="engine" @change="setEngine($event.target.value)">
            <option value="auto">自動</option>
            <option value="system">都用手機內建的</option>
            <option value="audio">錄好的，沒錄的請 Gemini 唸</option>
          </select>
          <p class="item__s zh">{{ engineNote }}<template v-if="engineNow === 'audio'">今天請它唸了 <span class="num">{{ ttsToday }}</span> 句。</template></p>
        </div>
        <div class="item">
          <label class="item__t zh" for="voice">手機內建的聲音</label>
          <select id="voice" class="input" :value="s.ttsVoiceURI" @change="settings.set({ ttsVoiceURI: $event.target.value })">
            <option value="">自動選擇</option>
            <option v-for="v in voices" :key="v.voiceURI" :value="v.voiceURI">{{ v.name }} ({{ v.lang }})</option>
          </select>
        </div>
        <div class="item">
          <p class="item__top"><label class="item__t zh" for="lead">開頭多留一點空白</label><span class="item__v"><b class="num">{{ s.ttsLeadIn }}</b></span></p>
          <input id="lead" class="slider" type="range" min="0" max="4" step="1" :value="s.ttsLeadIn" @input="settings.set({ ttsLeadIn: +$event.target.value })">
          <p class="item__s zh">聽不到 Ted 的 T 就加一格，隔 5 秒再試。</p>
          <button class="btn btn--ghost btn--sm item__b zh" @click="previewVoice">試聽</button>
        </div>
        <div class="item item--sw">
          <span class="item__body"><span class="item__t zh">存在這台裝置的聲音<template v-if="deviceUse">，<span class="num">{{ deviceUse }}</span></template></span><span class="item__s zh">清掉不影響進度，要聽會再下載。</span></span>
          <button class="btn btn--ghost btn--sm zh" :disabled="clearing" @click="clearSpeech">清除</button>
        </div>
      </details>
    </section>

    <!-- ---------- the look ---------- -->
    <section class="card grp" aria-labelledby="set-look">
      <h2 id="set-look" class="grp__title zh">玻璃效果</h2>
      <div class="item">
        <div class="seg" role="group" aria-labelledby="set-look">
          <button
            v-for="opt in [{ k: 'auto', l: '自動' }, { k: 'full', l: '完整' }, { k: 'lite', l: '簡化' }]"
            :key="opt.k" class="seg__btn zh" :class="{ 'seg__btn--on': settings.glass === opt.k }" :aria-pressed="settings.glass === opt.k"
            @click="settings.setGlass(opt.k)"
          >{{ opt.l }}</button>
        </div>
        <p class="item__s zh">捲動不順或很耗電就選「簡化」，只影響這台裝置。</p>
      </div>
    </section>

    <!-- ---------- gemini ---------- -->
    <section class="card grp" aria-labelledby="set-key">
      <h2 id="set-key" class="grp__title zh">Gemini 金鑰</h2>
      <div class="item">
        <p class="item__s zh">問老師、主題對話、今日閱讀這些才用得到。</p>
        <div class="keyrow">
          <input
            v-model="keyInput" class="input input--mono" :type="keyVisible ? 'text' : 'password'" aria-labelledby="set-key"
            autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="貼上你的金鑰"
          >
          <button class="btn btn--ghost btn--sm zh" @click="keyVisible = !keyVisible">{{ keyVisible ? '隱藏' : '顯示' }}</button>
        </div>
        <div class="pair">
          <button class="btn btn--ghost zh" :disabled="testing || !(keyInput.trim() || s.geminiKey)" @click="runTest">{{ testing ? '測試中…' : '測試連線' }}</button>
          <button v-if="keyChanged" class="btn btn--primary zh" @click="saveKey">儲存</button>
        </div>
        <p v-if="testResult" class="result zh" :class="testResult.ok ? 'result--ok' : 'result--no'" aria-live="polite">{{ testResult.text }}</p>
      </div>
    </section>

    <!-- ---------- account ---------- -->
    <section class="card grp" aria-labelledby="set-acc">
      <h2 id="set-acc" class="grp__title zh">帳號</h2>
      <div class="item item--sw">
        <span class="item__body"><span class="item__t item__t--mail">{{ auth.user?.email }}</span><span class="item__s zh">{{ progress.syncing ? '同步中…' : '進度已同步' }}</span></span>
        <button class="btn btn--ghost btn--sm zh" :disabled="progress.syncing" @click="progress.flush()">同步</button>
      </div>
      <div v-if="auth.remembered || auth.canRemember" class="item">
        <div class="item__line">
          <span class="item__body">
            <span class="item__t zh">記住這台裝置</span>
            <span class="item__s zh">{{ auth.remembered ? '打開就能用。借人前先按「忘記」。' : '現在每次打開都要輸入密碼。' }}</span>
          </span>
          <button v-if="auth.remembered" class="btn btn--ghost btn--sm zh" @click="forget">忘記</button>
          <button v-else-if="!rememberOpen" class="btn btn--ghost btn--sm zh" @click="rememberHere">記住</button>
        </div>
        <div v-if="!auth.remembered && rememberOpen" class="keyrow">
          <input v-model="rememberPw" class="input" type="password" autocomplete="current-password" placeholder="再輸入一次密碼" minlength="6" @keyup.enter="rememberHere">
          <button class="btn btn--ghost btn--sm zh" :disabled="rememberPw.length < 6" @click="rememberHere">確認</button>
        </div>
      </div>
      <button class="item item--act zh" @click="signOut">登出</button>
      <details class="fold">
        <summary class="item fold__t zh">備份、重新開始</summary>
        <button class="item item--act zh" @click="exportJson">匯出備份檔</button>
        <RouterLink to="/setup" class="item item--act zh">重做分級測驗</RouterLink>
        <button class="item item--act item--danger zh" @click="hardReset">清空所有進度</button>
      </details>
    </section>

    <section class="ver zh">
      <p class="ver__n"><span class="num">v{{ appVersion }}</span> <span class="ver__sha">{{ buildSha }}</span></p>
      <button class="ver__b" :disabled="['checking', 'updating', 'reset'].includes(upd.state)" @click="checkUpdate">檢查更新</button>
      <p v-if="upd.state !== 'idle'" class="ver__m" :data-upd="upd.state" aria-live="polite">{{ UPD_TEXT[upd.state] }}<template v-if="upd.server && upd.state !== 'current'">（v{{ upd.server.version }}）</template></p>
    </section>
  </main>
</template>

<style scoped>
.set { display: flex; flex-direction: column; gap: var(--sp-4); }
.grp { display: flex; flex-direction: column; padding: 14px 18px 6px; }
.grp__title { margin-bottom: 2px; }

/* one setting: its name and value, the control, one line that says what it does */
.item { width: 100%; padding: 12px 0; text-align: left; }
.item + .item, .fold { box-shadow: inset 0 0.5px 0 var(--rule); }
.item__top { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-3); }
.item__t { font-size: 1rem; font-weight: 600; line-height: 1.4; }
.item__t--mail { overflow: hidden; text-overflow: ellipsis; }
.item__v { font-size: 0.875rem; color: var(--ink-2); }
.item__v b { font-size: 1.125rem; font-weight: 700; color: var(--jade); }
.item__s { font-size: 0.8125rem; line-height: 1.55; color: var(--ink-2); }
.item__s--now { margin-top: 2px; color: var(--jade-ink); font-weight: 600; }
.item__b { align-self: flex-start; margin-top: 8px; }
.item .input { margin: 6px 0; }
/* the whole row is the switch */
.item--sw, .item__line { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-4); }
.item__body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.item--act { display: block; min-height: 48px; padding: 11px 0; font-size: 1rem; font-weight: 600; color: var(--pen); }
.item--danger { color: var(--rose); }

/* the track keeps its 6 pt, a finger gets 44 */
.slider { display: block; height: 44px; margin: -6px 0 -9px; background: none; box-shadow: none; touch-action: pan-y; }
.slider::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: #E9DFCB; box-shadow: inset 0 1px 2px rgba(58, 46, 38, 0.18), inset 0 0 0 0.5px rgba(192, 150, 63, 0.6); }
.slider::-webkit-slider-thumb { margin-top: -11px; }
.slider::-moz-range-track { height: 6px; border-radius: 3px; background: #E9DFCB; }

/* what is needed once in a year */
.fold__t { display: flex; align-items: center; min-height: 48px; font-size: 0.9375rem; color: var(--ink-2); cursor: pointer; list-style: none; }
.fold__t::-webkit-details-marker { display: none; }
.fold__t::after { content: ''; width: 8px; height: 8px; margin: -4px 5px 0 auto; border: solid var(--ink-3); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); transition: transform 0.2s; }
.fold[open] .fold__t::after { transform: translateY(4px) rotate(225deg); }

.seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px; margin: 8px 0; background: var(--surface-2); border-radius: var(--radius); }
.seg__btn { min-height: 44px; border-radius: 9px; font-size: 0.9375rem; font-weight: 600; color: var(--ink-2); transition: background 0.15s, color 0.15s; }
.seg__btn--on { background: var(--surface-solid); color: var(--ink); box-shadow: var(--shadow-1); }

.keyrow { display: flex; align-items: center; gap: var(--sp-2); }
/* (16 px: below that, iOS zooms the page in when the field is tapped) */
.keyrow .input { flex: 1; min-width: 0; font-size: 1rem; }
.pair { display: flex; gap: var(--sp-2); margin: 4px 0; }
.pair .btn { --h: 44px; flex: 1; font-size: 1rem; }
.result { margin-top: 6px; padding: 8px 12px; border-radius: var(--radius-sm); font-size: 0.875rem; line-height: 1.55; }
.result--ok { color: var(--jade-ink); background: var(--jade-wash); }
.result--no { color: var(--rose); background: var(--rose-wash); }

.ver { display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: var(--sp-3); padding: 0 18px; font-size: 0.875rem; color: var(--ink-2); }
.ver__sha { font-family: var(--font-mono); font-size: 0.75rem; color: var(--ink-3); }
.ver__b { min-height: 44px; padding: 0 var(--sp-2); font-weight: 600; font-size: 0.9375rem; color: var(--pen); }
.ver__b:disabled { opacity: 0.5; }
.ver__m { grid-column: 1 / -1; }
</style>
