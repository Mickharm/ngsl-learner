<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import { scoped } from '@/lib/userScope'
import { useProgress } from '@/stores/progress'
import { useWords } from '@/stores/words'
import { useSession } from '@/stores/session'
import { useToast } from '@/stores/toast'
import { useGrammar } from '@/stores/grammar'
import { useEssentials } from '@/stores/essentials'
import { useParts } from '@/stores/parts'
import { testConnection, listModels, resolveModel, aiPerf } from '@/lib/gemini'
import { whenVoicesReady, englishVoices, speak, ttsSupported, ttsEngineSetting, setTtsEngine, activeEngine } from '@/lib/tts'
import { requestsToday, deviceStorage, clearSpeechFiles } from '@/lib/audioTts'
import { TOTAL_WORDS, STAGE_SIZE } from '@/config'
import { nextClassDayWord } from '@/lib/exam'
import { soundEnabled, setSoundEnabled, sfx } from '@/lib/sfx'

const settings = useSettings()
const auth = useAuth()
const progress = useProgress()
const words = useWords()
const session = useSession()
const toast = useToast()
const router = useRouter()
const sound = ref(soundEnabled())

const s = computed(() => settings.state)

/** 明天, or 下星期一 on a Thursday (the next day is the paper) — lib/exam.js nextClassDayWord */
const nextDay = computed(() => nextClassDayWord(progress.now, { enabled: session.exam.enabled }))
/** The range new words are drawn from (progress.newCandidates): two stages past the last one met. */
const newRangeTo = computed(() => Math.min(TOTAL_WORDS, (progress.unlockedStage + 2) * STAGE_SIZE))

/* ---- Gemini ---- */
const keyInput = ref('')
const keyVisible = ref(false)
const testing = ref(false)
const testResult = ref(null)
const models = ref([])

async function saveKey () {
  settings.set({ geminiKey: keyInput.value.trim() })
  testResult.value = null
  toast.info('API Key 已儲存')
}

async function runTest () {
  testing.value = true
  testResult.value = null
  try {
    const r = await testConnection({ key: keyInput.value.trim() || s.value.geminiKey, model: s.value.geminiModel })
    if (r.switched) settings.set({ geminiModel: r.model })
    testResult.value = {
      ok: true,
      text: `連線成功。即時呼叫用 ${r.fast}（這次 ${r.fastMs} ms）；批改用 ${r.model}${r.switched ? '（原本設定的模型不存在，已自動改用）' : ''}。`
    }
    perf.value = aiPerf()
  } catch (e) {
    testResult.value = { ok: false, text: e.message }
  } finally {
    testing.value = false
  }
}

async function loadModels () {
  try {
    models.value = await listModels(keyInput.value.trim() || s.value.geminiKey)
    toast.info(`找到 ${models.value.length} 個可用模型`)
  } catch (e) {
    toast.error(e.message)
  }
}

/** Ask the API what it has and take the best fit, so nobody has to guess. */
async function autoPickModel () {
  try {
    const picked = await resolveModel(keyInput.value.trim() || s.value.geminiKey, null)
    settings.set({ geminiModel: picked })
    toast.info(`已選用 ${picked}`)
  } catch (e) {
    toast.error(e.message)
  }
}

/* ---- v7: how long the AI actually takes, by kind of call ---- */
const perf = ref(aiPerf())
const secs = ms => (ms == null ? '—' : ms < 950 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} 秒`)

/* ---- engine (v6.2.0; lost in the v7 rewrite, restored in v7.0.1) ---- */
const engine = ref(ttsEngineSetting())
const engineNow = ref(activeEngine())
function setEngine (v) {
  setTtsEngine(v)
  engine.value = v
  engineNow.value = activeEngine()
}
/** Gemini speech requests from this device today (v7.0.1; the day turns at 16:00 in Taiwan). */
const ttsToday = ref(requestsToday())

/* ---- v7.2: the speech files kept on this device ---- */
const deviceUse = ref('—')
const clearing = ref(false)
async function readDeviceUse () {
  const bytes = await deviceStorage()
  deviceUse.value = bytes == null ? '—' : `${(bytes / 1048576).toFixed(1)} MB`
}
async function clearSpeech () {
  clearing.value = true
  const ok = await clearSpeechFiles()
  await readDeviceUse()
  clearing.value = false
  if (ok) toast.info('語音檔清掉了，之後要聽的時候會再下載')
  else toast.error('清不掉（瀏覽器不允許），可以到系統設定清除網站資料')
}
onMounted(readDeviceUse)

/* ---- voices ---- */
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

/* ---- data ---- */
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
  if (!confirm('這會刪除你所有的學習進度、複習排程與錯題記錄，且無法復原。確定嗎？')) return
  if (!confirm('再確認一次：真的要清空全部進度？')) return
  await progress.resetAll()
  // the grammar / essentials / parts rows went with it on the server; the copies
  // in memory used to stay on screen and be uploaded again with the next answer
  // (v7.0.5). And what was built from the old cards: a paper in progress, the
  // new-word sitting, the weekly results.
  await Promise.allSettled([useGrammar().load(), useEssentials().load(), useParts().load()])
  for (const k of ['ngsl.exam', 'ngsl.lab']) { try { localStorage.removeItem(scoped(k, auth.userId)) } catch { /* ignore */ } }
  settings.set({ exams: [] })
  session.resetToday()
  await auth.wipeDevice()
  localStorage.removeItem(scoped('ngsl.placed', auth.userId))
  toast.info('進度已清空')
  router.push('/setup')
}

async function forget () {
  await auth.forgetDevice()
  toast.info('已忘記這台裝置，下次需要重新輸入密碼')
}

const rememberOpen = ref(false)
const rememberPw = ref('')

async function rememberHere () {
  if (!rememberOpen.value) { rememberOpen.value = true; return }
  if (rememberPw.value.length < 6) return
  try {
    await auth.signIn(auth.user.email, rememberPw.value, { remember: true })
    toast.info(auth.remembered ? '已記住這台裝置' : '無法保存，請確認不是無痕模式')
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

const TOPICS = [
  { key: 'daily', label: '日常' }, { key: 'travel', label: '旅遊' },
  { key: 'work', label: '職場' }, { key: 'tech', label: '科技' }, { key: 'news', label: '新聞' }
]

function toggleTopic (k) {
  const cur = new Set(s.value.articleTopics)
  if (cur.has(k)) { if (cur.size > 1) cur.delete(k) } else cur.add(k)
  settings.set({ articleTopics: [...cur] })
}


/**
 * Baked in at build time (vite.config.js `define`). Shown so it's possible
 * to tell, just by looking at the page, whether an already-open tab is
 * really running the latest deploy or a stale cached build.
 */
const appVersion = __APP_VERSION__
const buildSha = __BUILD_SHA__

const upd = ref({ state: 'idle' })
const UPD_TEXT = {
  idle: '', checking: '檢查中…', offline: '連不到伺服器，稍後再試',
  current: '已是最新版', updating: '下載新版中…', reset: '清除舊版快取，重新載入…',
  stuck: '新版沒有接手，請完全關閉 App 再開'
}
async function checkUpdate () {
  const { ensureLatest } = await import('@/lib/updater')
  await ensureLatest({ force: true, onStatus: s => { upd.value = s } })
}
</script>

<template>
  <main class="shell set">
    <header class="set__head">
      <h1 class="page-title zh">設定</h1>
    </header>

    <!-- ---------- daily load ---------- -->
    <section class="card card--pad grp">
      <h2 class="grp__title zh">每日份量</h2>

      <div class="field">
        <div class="row between">
          <label class="label" for="mins">每日目標分鐘</label>
          <span class="num val">{{ s.dailyMinutes }}</span>
        </div>
        <input
          id="mins" class="slider" type="range" min="20" max="120" step="5"
          :value="s.dailyMinutes" @input="settings.set({ dailyMinutes: +$event.target.value })"
        >
        <p class="note zh">
          這個數字決定聽力題的題數：其他幾節排完，剩下的時間給聽力（最少 6 分鐘、最多 20 分鐘）。<!--
          -->它不是每天一定要練滿的時間——實際大約多久，看下面那一行（照你答題的速度算的）。
        </p>
        <!-- v7.3.1: the same number as the home screen (session.plan.shownMinutes, counted from what was
             measured). The plan's own minutes — fixed periods plus listening, 82 on a day the home screen
             calls 28 — stood here; they size the listening period and are not how long the day takes. -->
        <p v-if="session.examDay" class="effect effect--budget effect--later zh">
          今天是考試日，沒有課表。這個設定從星期一的課開始算。
        </p>
        <p v-else class="effect effect--budget effect--now zh">
          今日課表約 <strong class="num">{{ session.plan.shownMinutes }}</strong> 分鐘，其中聽力
          <strong class="num">{{ session.listenCount }}</strong> 題。
        </p>
      </div>

      <div class="field">
        <div class="row between">
          <label class="label" for="new">每日新單字</label>
          <span class="num val">{{ s.newPerDay }}</span>
        </div>
        <input
          id="new" class="slider" type="range" min="5" max="30" step="1"
          :value="s.newPerDay" @input="settings.set({ newPerDay: +$event.target.value })"
        >
        <!-- v8.0: no forecast of how many months the target takes — whether and when a learner gets there is theirs -->
        <p class="note zh">
          每個上課日 {{ s.newPerDay }} 個新字<template v-if="session.exam.enabled">，一週四天約 <strong class="num">{{ s.newPerDay * 4 }}</strong> 個</template>。新字越多，之後每天的複習量也越大。
        </p>

        <!-- say plainly whether this takes effect today, and what today will be -->
        <p class="effect effect--newcount zh" :class="session.newCountLocked ? 'effect--later' : 'effect--now'">
          <template v-if="session.examDay">
            今天是考試日，沒有新字——這個設定<strong>星期一生效</strong>。
          </template>
          <template v-else-if="session.newCountLocked">
            今天的新字已經開始了，清單不會中途變動——這個設定<strong>{{ nextDay }}生效</strong>。
          </template>
          <template v-else-if="session.pace.count < s.newPerDay">
            今天自動放慢為 <strong class="num">{{ session.plan.newCount }}</strong> 個新字。{{ session.pace.note }}
          </template>
          <template v-else-if="session.plan.newCount < s.newPerDay">
            今天只排得出 <strong class="num">{{ session.plan.newCount }}</strong> 個新字：<!--
            -->新字範圍（目前到第 {{ newRangeTo }} 名）裡沒有更多沒學過的字了。新字每 {{ STAGE_SIZE }} 名一段，前面那一段有八成的字複習過一次，範圍就再往後開 {{ STAGE_SIZE }} 名。
          </template>
          <template v-else>
            今天就會套用：<strong class="num">{{ session.plan.newCount }}</strong> 個新字。
          </template>
        </p>
      </div>

      <div class="field">
        <div class="row between">
          <label class="label" for="cap">每日複習上限</label>
          <span class="num val">{{ s.reviewCap }}</span>
        </div>
        <input
          id="cap" class="slider" type="range" min="20" max="150" step="5"
          :value="s.reviewCap" @input="settings.set({ reviewCap: +$event.target.value })"
        >
        <p class="note zh">超過上限的到期卡片會順延到隔天。正在學的字（答錯還沒補回來的、這兩個月在課上學的）先排，另外留五分之一給其他到期的字。</p>
      </div>

      <div class="field">
        <div class="row between">
          <label class="label zh" for="pace">自動調節新字量</label>
          <button
            id="pace" class="toggle" :data-on="String(s.autoPace !== false)" :aria-pressed="s.autoPace !== false"
            @click="settings.set({ autoPace: s.autoPace === false })"
          />
        </div>
        <p class="note zh">
          「正在學的字」（這兩個月在課上學的、答錯還沒補回來的）等著複習的數量超過一天的上限時新字減半，超過一倍半時只給四分之一；最近七天複習答對率低於 65% 也會減半，低於 50% 而且欠的超過一倍半時當天不加新字。很久以前學的字欠著，不會擋新字。
          只會往下調，回到正常後自動恢復，首頁會寫出當天的原因。想完全照上面的數字走就關掉。
        </p>
      </div>

      <!-- v2: the review task is chosen by each word's ladder rung, so the old
           "cloze share" slider no longer controls anything and was removed
           rather than left as a decoration. -->
      <p class="note zh">複習題型由每個字的程度決定：認得 → 聽得懂 → 選得出 → 拼得出 → 用得出。有把握答對升一階、有把握卻答錯退一階；按「不知道」或標成「用猜的」不退階。</p>

      <div class="field">
        <div class="row between">
          <label class="label zh" for="wk">星期五到日改成一張考卷</label>
          <button
            id="wk" class="toggle" :data-on="String(s.weekendExam !== false)" :aria-pressed="s.weekendExam !== false"
            @click="settings.set({ weekendExam: s.weekendExam === false })"
          />
        </div>
        <p class="note zh">
          打開時，星期一到四上課；星期五、六、日沒有課表也不用複習，只有一份週考（三天擇一天寫，每月第一次是月考）。
          星期四會把五到日到期、還沒記牢的字先拉進來複習；五到日沒上課不會中斷連續天數。關掉就是七天都照常上課。
        </p>
      </div>
    </section>

    <!-- ---------- gemini ---------- -->
    <section class="card card--pad grp">
      <h2 class="grp__title zh">Gemini API</h2>
      <p class="note zh">
        單字的翻譯、音標、例句與每日文章都由 Gemini 產生。Key 只存在你的帳號設定裡，
        直接從你的瀏覽器送到 Google，不經過任何中間伺服器。
      </p>

      <div class="field">
        <label class="label" for="key">API Key</label>
        <div class="row row-2">
          <input
            id="key" v-model="keyInput" class="input input--mono grow"
            :type="keyVisible ? 'text' : 'password'"
            autocomplete="off" autocapitalize="none" spellcheck="false"
            placeholder="貼上你的 Gemini API Key"
          >
          <button class="btn btn--ghost btn--sm zh" @click="keyVisible = !keyVisible">
            {{ keyVisible ? '隱藏' : '顯示' }}
          </button>
        </div>
        <div class="row row-2 wrap">
          <button class="btn btn--primary btn--sm zh" :disabled="!keyInput.trim()" @click="saveKey">儲存</button>
          <button class="btn btn--ghost btn--sm zh" :disabled="testing || !(keyInput.trim() || s.geminiKey)" @click="runTest">
            {{ testing ? '測試中…' : '測試連線' }}
          </button>
          <button class="btn btn--quiet btn--sm zh" :disabled="!(keyInput.trim() || s.geminiKey)" @click="loadModels">列出可用模型</button>
        </div>
        <p v-if="testResult" class="result zh" :class="testResult.ok ? 'result--ok' : 'result--no'">
          {{ testResult.text }}
        </p>
      </div>

      <div class="field">
        <label class="label" for="model">模型</label>
        <input
          v-if="!models.length" id="model" class="input input--mono"
          :value="s.geminiModel" @change="settings.set({ geminiModel: $event.target.value.trim() })"
        >
        <select v-else id="model" class="input input--mono" :value="s.geminiModel" @change="settings.set({ geminiModel: $event.target.value })">
          <option v-for="m in models" :key="m" :value="m">{{ m }}</option>
        </select>
        <div class="row row-2 wrap">
          <button class="btn btn--ghost btn--sm zh" :disabled="!(keyInput.trim() || s.geminiKey)" @click="autoPickModel">
            自動偵測可用模型
          </button>
        </div>
        <p class="note zh">
          不用自己記模型名稱。Google 會改名或下架模型，遇到 404 時 App 會自己去問
          有哪些能用並換過去，這裡只是讓你看得到目前用的是哪一個。
        </p>
      </div>

      <div class="hr" />

      <div class="field">
        <span class="label zh">AI 實際回應時間</span>
        <p class="note zh">
          單字的意思、例句、搭配詞已經全部內建，不需要等 AI。會用到 AI 的是：答錯時的老師講解、句子發音（iOS 27）、對話、短文、額外出題與造句批改。
          下面是這台裝置最近每一種呼叫實際花的時間（中位數／最慢）。
        </p>
        <table v-if="perf.length" class="perf">
          <tr v-for="r in perf" :key="r.kind">
            <td class="zh">{{ r.kind }}</td>
            <td class="num">{{ secs(r.median) }}</td>
            <td class="num dim">{{ secs(r.worst) }}</td>
            <td class="zh dim">{{ r.n }} 次<span v-if="r.failed">・失敗 {{ r.failed }}</span></td>
          </tr>
        </table>
        <p v-else class="note zh dim">還沒有紀錄。按上面的「測試連線」，或用過一次之後這裡就會有數字。</p>
      </div>
    </section>

    <!-- ---------- audio ---------- -->
    <section class="card card--pad grp">
      <h2 class="grp__title zh">發音</h2>

      <div v-if="!ttsSupported" class="note zh">這個瀏覽器不支援語音合成。</div>

      <template v-else>
        <div class="field">
          <label class="label zh" for="engine">發音來源</label>
          <select id="engine" class="input" :value="engine" @change="setEngine($event.target.value)">
            <option value="auto">自動（預錄音檔優先）</option>
            <option value="system">只用系統語音</option>
            <option value="audio">音檔（沒預錄的句子用 Gemini）</option>
          </select>
          <p class="note zh">
            目前使用：<strong>{{ engineNow === 'audio' ? '預錄音檔，沒預錄的句子用 Gemini' : engine === 'system' ? '系統語音' : '預錄音檔，沒預錄的句子用系統語音' }}</strong>。
            App 裡固定的內容——單字、例句、搭配詞、文法、故事、聽力，約兩萬段——都是預錄的，不需要 API Key，也不用等。
            只有 AI 臨時寫的句子（對話的回覆、短文、自訂情境）沒有預錄：iOS 27 的 Safari 網頁語音「有在唸但沒有聲音」，
            所以在 iOS 27 這些句子用 Gemini 產生（需要 API Key，每句只產生一次、存在這台裝置），其他裝置用系統語音。
            音檔的語速只分「一般／慢」（語速調到 0.85 以下才會放慢）；下面的語音選單與前置留白只影響系統語音。
          </p>
          <div class="kv">
            <span class="label zh">這台裝置上存的資料</span>
            <span class="kv__v num">{{ deviceUse }}</span>
          </div>
          <p class="note zh">
            聽過的語音會留在這台裝置上（重新整理、關掉再開都還在，沒有網路也能播），不會一次全部下載，一段平均 8 KB。
            清除不影響學習紀錄，下次要聽的時候會再下載。
          </p>
          <button class="btn btn--ghost btn--sm zh" :disabled="clearing" @click="clearSpeech">清除這台裝置上的語音檔</button>
          <p v-if="engineNow === 'audio'" class="note zh">
            今天這台裝置向 Gemini 要了 <strong class="num">{{ ttsToday }}</strong> 句語音（台灣時間 16:00 重新計算；預錄的不算）。
            Gemini 語音每個模型一天 100 句、每分鐘 10 句；預先準備最多用到 70 句，其餘留給你按的時候，
            一個模型用完會自動換下一個。
          </p>
        </div>

        <div class="field">
          <div class="row between">
            <label class="label" for="rate">語速</label>
            <span class="num val">{{ s.ttsRate.toFixed(2) }}×</span>
          </div>
          <input
            id="rate" class="slider" type="range" min="0.5" max="1.3" step="0.05"
            :value="s.ttsRate" @input="settings.set({ ttsRate: +$event.target.value })"
          >
        </div>

        <div class="field">
          <label class="label" for="voice">語音</label>
          <select id="voice" class="input" :value="s.ttsVoiceURI" @change="settings.set({ ttsVoiceURI: $event.target.value })">
            <option value="">自動選擇最佳</option>
            <option v-for="v in voices" :key="v.voiceURI" :value="v.voiceURI">{{ v.name }} ({{ v.lang }})</option>
          </select>
        </div>

        <div class="field">
          <div class="row between">
            <label class="label zh" for="lead">發音前置留白</label>
            <span class="num val">{{ s.ttsLeadIn }}</span>
          </div>
          <input
            id="lead" class="slider" type="range" min="0" max="4" step="1"
            :value="s.ttsLeadIn" @input="settings.set({ ttsLeadIn: +$event.target.value })"
          >
          <p class="note zh">
            手機開啟音訊輸出的那 0.1–0.3 秒會吃掉句子的開頭，所以隔一陣子的第一次播放
            會先送一段聽不到的靜音去墊掉這段時間。連續播放時音訊串流還開著，不會再墊——
            這也是為什麼只有第一次聽起來被切。數字越大留白越長。
            <strong>用下面的試聽調</strong>：要<strong>間隔 5 秒以上</strong>再按才測得到，
            聽得到 “Ted” 的 T 就夠了，還是被吃掉就加一格。
          </p>
        </div>

        <div class="row between">
          <label class="label zh" for="auto">字卡自動發音</label>
          <button
            id="auto" class="toggle" :data-on="String(s.autoPlayAudio)"
            :aria-pressed="s.autoPlayAudio"
            @click="settings.set({ autoPlayAudio: !s.autoPlayAudio })"
          />
        </div>

        <button class="btn btn--ghost btn--sm zh" @click="previewVoice">試聽（Ted took the ten o'clock train…）</button>
      </template>

      <div class="row between">
        <label class="label zh" for="adv">答對後自動下一題</label>
        <button
          id="adv" class="toggle" :data-on="String(s.autoAdvance !== false)" :aria-pressed="s.autoAdvance !== false"
          @click="settings.set({ autoAdvance: s.autoAdvance === false })"
        />
      </div>
      <p class="note zh">開著時，「繼續」按鈕上會有倒數條；手指碰一下說明就會停住。答錯一定會停下來等你。</p>

      <div class="row between">
        <label class="label zh" for="sfx">遊戲與答題音效</label>
        <button
          id="sfx" class="toggle" :data-on="String(sound)" :aria-pressed="sound"
          @click="sound = !sound; setSoundEnabled(sound); sfx('good')"
        />
      </div>
    </section>

    <!-- ---------- article topics ---------- -->
    <section class="card card--pad grp">
      <h2 class="grp__title zh">文章主題</h2>
      <div class="chips">
        <button
          v-for="t in TOPICS" :key="t.key"
          class="pick zh" :class="{ 'pick--on': s.articleTopics.includes(t.key) }"
          @click="toggleTopic(t.key)"
        >{{ t.label }}</button>
      </div>
      <p class="note zh">第一個選中的主題會是每天的預設，其他可以在閱讀頁面隨時切換。</p>
    </section>

    <!-- ---------- appearance ---------- -->
    <section class="card card--pad grp">
      <h2 class="grp__title zh">外觀</h2>
      <p class="note zh">v7 只有淺色：紙的底色配很淡的像素京都。背後的風景會自己跟著時間變成黃昏與夜晚。</p>

      <h3 class="grp__sub zh">玻璃效果</h3>
      <div class="seg">
        <button
          v-for="opt in [{ k: 'auto', l: '自動' }, { k: 'full', l: '完整' }, { k: 'lite', l: '簡化' }]"
          :key="opt.k" class="seg__btn zh" :class="{ 'seg__btn--on': settings.glass === opt.k }"
          @click="settings.setGlass(opt.k)"
        >{{ opt.l }}</button>
      </div>
      <p class="note zh">簡化會關掉即時模糊、改成實色卡片：捲動卡頓或比較耗電的手機可以選它。只影響這台裝置。</p>
    </section>

    <!-- ---------- account & data ---------- -->
    <section class="card card--pad grp">
      <h2 class="grp__title zh">帳號與資料</h2>

      <div class="kv">
        <span class="label">帳號</span>
        <span class="kv__v">{{ auth.user?.email }}</span>
      </div>
      <div class="kv">
        <span class="label zh">學過的字</span>
        <span class="kv__v num">{{ progress.stats.seen }}</span>
      </div>
      <div class="kv">
        <span class="label zh">待同步</span>
        <span class="kv__v num">{{ progress.syncing ? '同步中…' : '已同步' }}</span>
      </div>
      <div class="kv">
        <span class="label zh">這台裝置</span>
        <span class="kv__v zh">{{ auth.remembered ? '已記住登入' : '每次需輸入密碼' }}</span>
      </div>
      <p v-if="auth.remembered" class="note zh">
        密碼已加密存在這台裝置，打開就直接進入。共用或借出這支手機前請先「忘記這台裝置」。
      </p>
      <button v-if="auth.remembered" class="btn btn--ghost btn--sm zh" @click="forget">
        忘記這台裝置（保持登入）
      </button>
      <template v-else-if="auth.canRemember">
        <input
          v-if="rememberOpen" v-model="rememberPw" class="input" type="password"
          autocomplete="current-password" placeholder="再輸入一次密碼" minlength="6"
          @keyup.enter="rememberHere"
        >
        <button class="btn btn--ghost btn--sm zh" @click="rememberHere">
          {{ rememberOpen ? '確認並記住' : '記住這台裝置' }}
        </button>
      </template>

      <div class="row row-2 wrap">
        <button class="btn btn--ghost btn--sm zh" @click="exportJson">匯出備份 JSON</button>
        <button class="btn btn--ghost btn--sm zh" @click="progress.flush()">立即同步</button>
        <RouterLink to="/setup" class="btn btn--ghost btn--sm zh">重做分級測驗</RouterLink>
      </div>

      <div class="hr" />

      <button class="btn btn--ghost btn--block zh" @click="signOut">登出</button>
      <button class="btn btn--danger btn--block zh" @click="hardReset">清空所有進度</button>
    </section>

    <p class="foot zh">NGSL Learner · 2801 words · 30 grammar points</p>
    <p class="foot foot--version">v{{ appVersion }} · {{ buildSha }}</p>
    <button class="btn btn--ghost btn--block zh upd" :disabled="['checking','updating','reset'].includes(upd.state)" @click="checkUpdate">檢查更新</button>
    <p v-if="upd.state !== 'idle'" class="foot foot--version upd__msg zh" :data-upd="upd.state">
      {{ UPD_TEXT[upd.state] }}<template v-if="upd.server && upd.state !== 'current'"> · 伺服器 v{{ upd.server.version }} · {{ upd.server.sha }}</template>
    </p>
  </main>
</template>

<style scoped>
.set { display: flex; flex-direction: column; gap: var(--sp-4); }
.set__head { display: flex; flex-direction: column; gap: 3px; margin-bottom: var(--sp-1); }

.grp { display: flex; flex-direction: column; gap: var(--sp-4); }

.val { font-size: var(--step-0); color: var(--jade); }

.effect {
  font-size: var(--step--2);
  line-height: 1.7;
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--radius);
}
.effect strong { font-weight: 700; }
.effect--now { color: var(--jade); background: var(--jade-wash); border-color: var(--jade); }
.effect--later { color: var(--amber); background: var(--amber-wash); border-color: var(--amber); }

.note { font-size: var(--step--2); color: var(--ink-3); line-height: 1.7; }
.note strong { color: var(--jade); }
.note code {
  font-family: var(--font-mono);
  background: var(--surface-2);
  padding: 1px 5px; border-radius: 4px; color: var(--ink-2);
}

.result {
  font-size: var(--step--2);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--radius-sm);
  line-height: 1.6;
}
.result--ok { color: var(--jade); background: var(--jade-wash); }
.result--no { color: var(--rose); background: var(--rose-wash); }

.chips { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
.pick {
  padding: 7px 15px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--rule-strong);
  background: var(--surface);
  font-size: var(--step--1);
  color: var(--ink-2);
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.pick--on { background: var(--jade); border-color: var(--jade); color: var(--surface); font-weight: 600; }

.seg {
  display: grid; grid-template-columns: repeat(3, 1fr);
  gap: 3px; padding: 3px;
  background: var(--surface-2); border-radius: var(--radius);
}
.seg__btn {
  padding: 9px 4px; border-radius: 9px;
  font-size: var(--step--1); font-weight: 600; color: var(--ink-3);
  transition: background 0.15s, color 0.15s;
}
.seg__btn--on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-1); }

.kv { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-3); }
.kv__v { font-size: var(--step--1); color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; }

.foot {
  text-align: center;
  font-size: var(--step--2);
  color: var(--ink-3);
  padding: var(--sp-4) 0 var(--sp-6);
}
.upd { margin-top: calc(-1 * var(--sp-4)); }
.upd__msg { opacity: 0.85; }
.foot--version {
  padding-top: 0;
  font-family: var(--font-mono);
  color: var(--ink-4, var(--ink-3));
  opacity: 0.6;
}
.grp__sub { font-size: var(--step--1); font-weight: 600; color: var(--ink-2); margin-top: var(--sp-4); margin-bottom: var(--sp-2); }
.perf { width: 100%; border-collapse: collapse; font-size: var(--step--1); }
.perf td { padding: 6px 0; box-shadow: inset 0 -0.5px 0 var(--rule); }
.perf td:nth-child(2), .perf td:nth-child(3) { text-align: right; padding-right: 12px; white-space: nowrap; }
.perf td:last-child { text-align: right; font-size: var(--step--2); }
</style>
