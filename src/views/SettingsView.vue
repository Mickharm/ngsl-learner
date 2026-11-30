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
import { testConnection, listModels, resolveModel } from '@/lib/gemini'
import { whenVoicesReady, englishVoices, speak, ttsSupported, ttsEngineSetting, setTtsEngine, activeEngine } from '@/lib/tts'
import { TOTAL_WORDS } from '@/config'
import { soundEnabled, setSoundEnabled, sfx } from '@/lib/sfx'
import SpeechDiagnostics from '@/components/SpeechDiagnostics.vue'

const settings = useSettings()
const auth = useAuth()
const progress = useProgress()
const words = useWords()
const session = useSession()
const toast = useToast()
const router = useRouter()
const sound = ref(soundEnabled())

const s = computed(() => settings.state)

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
      text: r.switched
        ? `連線成功 · ${r.ms} ms — 原本設定的模型不存在，已自動改用 ${r.model}`
        : `連線成功 · ${r.ms} ms · 模型 ${r.model}`
    }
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

/* ---- pre-generate all words ---- */
const bulk = ref({ running: false, done: 0, total: 0 })
let bulkAbort = null

async function pregenerate () {
  const ids = words.allBase.map(w => w.id)
  const missing = words.missing(ids)
  if (!missing.length) { toast.info('所有單字資料都已備妥'); return }
  if (!confirm(`還有 ${missing.length} 個單字沒有資料。\n預估需要 ${Math.ceil(missing.length / 20)} 次 API 呼叫、約 ${Math.ceil(missing.length / 20 * 4 / 60)} 分鐘。\n過程中請保持這個頁面開著。要繼續嗎？`)) return

  bulkAbort = new AbortController()
  bulk.value = { running: true, done: 0, total: missing.length }
  try {
    await words.ensureEnriched(missing, {
      signal: bulkAbort.signal,
      onProgress: p => { bulk.value = { running: true, done: p.done, total: p.total } }
    })
    toast.info('單字資料產生完成')
  } catch (e) {
    toast.error(e.message)
  } finally {
    bulk.value = { ...bulk.value, running: false }
    bulkAbort = null
  }
}

function stopBulk () {
  bulkAbort?.abort()
  bulk.value = { ...bulk.value, running: false }
}

/* ---- engine (v6.2.0) ---- */
const engine = ref(ttsEngineSetting())
const engineNow = ref(activeEngine())
function setEngine (v) {
  setTtsEngine(v)
  engine.value = v
  engineNow.value = activeEngine()
}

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
    leadIn: s.value.ttsLeadIn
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

const enrichedPct = computed(() => (words.enrichedCount / TOTAL_WORDS) * 100)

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
          其他關卡的長度由單字量決定，聽力關卡則補滿剩下的時間——所以剛開始複習量少的時候會多練聽力，
          幾個月後複習量長上來，聽力就自動縮短。這樣每天的總長度才會穩定。
        </p>
        <p class="effect effect--budget effect--now zh">
          今天：固定關卡約 <strong class="num">{{ Math.round(session.fixedMinutes) }}</strong> 分鐘，
          聽力補 <strong class="num">{{ session.listenMinutes }}</strong> 分鐘（{{ session.listenCount }} 題），
          合計約 <strong class="num">{{ session.plan.estimatedMinutes }}</strong> 分鐘。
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
        <p class="note zh">
          以你的目標推算：每天 {{ s.newPerDay }} 個字，走完 2801 字需要
          <strong class="num">{{ Math.ceil(Math.max(0, settings.target - progress.stats.seen) / s.newPerDay / 30) }}</strong> 個月。
          新字越多，之後每天的複習量也越大。
        </p>

        <!-- say plainly whether this takes effect today, and what today will be -->
        <p class="effect effect--newcount zh" :class="session.newCountLocked ? 'effect--later' : 'effect--now'">
          <template v-if="session.newCountLocked">
            今天的新字已經開始了，清單不會中途變動——這個設定<strong>明天生效</strong>。
          </template>
          <template v-else-if="session.pace.count < s.newPerDay">
            今天自動放慢為 <strong class="num">{{ session.plan.newCount }}</strong> 個新字。{{ session.pace.note }}
          </template>
          <template v-else-if="session.plan.newCount < s.newPerDay">
            今天只排得出 <strong class="num">{{ session.plan.newCount }}</strong> 個新字：
            目前解鎖的關卡裡沒有更多沒學過的字了。把已解鎖範圍的字複習到 80% 就會開下一關。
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
        <p class="note zh">超過上限的到期卡片會順延到隔天，優先保留最快忘記的那些。</p>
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
          待複習超過一天的上限時新字減半，超過一倍半時當天不加新字；最近七天複習答對率低於 65% 也會減半。
          只會往下調，回到正常後自動恢復，首頁會寫出當天的原因。想完全照上面的數字走就關掉。
        </p>
      </div>

      <!-- v2: the review task is chosen by each word's ladder rung, so the old
           "cloze share" slider no longer controls anything and was removed
           rather than left as a decoration. -->
      <p class="note zh">複習題型由每個字的程度決定：認得 → 聽得懂 → 想得起 → 拼得出 → 用得出，答對升一階、答錯退一階。</p>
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
        <div class="row between">
          <span class="label">單字資料完成度</span>
          <span class="num val">{{ words.enrichedCount }} / {{ TOTAL_WORDS }}</span>
        </div>
        <div class="bar"><div class="bar__fill" :style="{ width: enrichedPct + '%' }" /></div>
        <p class="note zh">
          平常會在需要時自動產生。也可以一次把 2801 個字全部備妥，之後就完全離線可用。
        </p>
        <div v-if="bulk.running" class="stack stack-2">
          <div class="bar"><div class="bar__fill bar__fill--amber" :style="{ width: (bulk.done / bulk.total * 100) + '%' }" /></div>
          <div class="row between">
            <span class="num note">{{ bulk.done }} / {{ bulk.total }}</span>
            <button class="btn btn--danger btn--sm zh" @click="stopBulk">停止</button>
          </div>
        </div>
        <button v-else class="btn btn--ghost btn--sm zh" :disabled="!settings.hasGeminiKey" @click="pregenerate">
          一次產生全部單字資料
        </button>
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
            <option value="auto">自動（iOS 27 改用音檔）</option>
            <option value="system">系統語音</option>
            <option value="audio">音檔</option>
          </select>
          <p class="note zh">
            目前使用：<strong>{{ engineNow === 'audio' ? '音檔' : '系統語音' }}</strong>。
            iOS 27 的 Safari 網頁語音會「有在唸但沒有聲音」，所以改播音檔：單字是預錄的，
            句子用 Gemini 產生（需要 API Key，每句只產生一次、存在這台裝置）。
            音檔模式下語速只分「一般／慢」，下面的語音選單不適用。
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
        <SpeechDiagnostics />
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
      <div class="seg">
        <button
          v-for="opt in [{ k: 'system', l: '跟隨系統' }, { k: 'light', l: '淺色' }, { k: 'dark', l: '深色' }]"
          :key="opt.k" class="seg__btn zh" :class="{ 'seg__btn--on': s.theme === opt.k }"
          @click="settings.set({ theme: opt.k })"
        >{{ opt.l }}</button>
      </div>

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
        <span class="label zh">已學單字</span>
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
</style>
