<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { generateArticle, learnerMessage } from '@/lib/gemini'
import { idbGet, idbPut, STORE } from '@/lib/idb'
import { useWords } from '@/stores/words'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import SessionHeader from '@/components/SessionHeader.vue'
import AudioButton from '@/components/AudioButton.vue'
import TappableText from '@/components/TappableText.vue'
import WordPopover from '@/components/WordPopover.vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import { normalizeOptionRefs } from '@/lib/format'
import { stopSpeaking } from '@/lib/tts'
import { tapsHeld } from '@/lib/tapGuard'

/**
 * 今日閱讀: a short text written for this learner around the words the day
 * touched, so that they are met in context on the day they were drilled, and
 * six questions on it. Opened on purpose, from 課本目錄 or the story shelf; it
 * is no station of the day and ticks nothing (v9).
 *
 * A text costs a call to the AI. So none is written before a topic has been
 * chosen (v9: opening the page used to be enough), there is one a topic a day,
 * and what was written is kept, in the account and on this device, here with
 * the answers given so far. Left while it is being written, it is waited for
 * again, not asked for twice.
 */

const words = useWords()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const auth = useAuth()
const router = useRouter()
const goBack = () => (window.history.state?.back ? router.back() : router.push('/courses'))

const TOPICS = [
  { key: 'daily', label: '日常生活' },
  { key: 'travel', label: '旅遊' },
  { key: 'work', label: '職場' },
  { key: 'tech', label: '科技' },
  { key: 'news', label: '新聞' }
]

// the day the page was opened on: finished after midnight, the text and its answers are still that day's
const day = todayKey()
const keyOf = t => `${auth.userId || 'anon'}:${day}:${t}`

const state = ref('choose')    // choose | loading | error | reading | quiz | result
const kept = ref({})           // topic → { article, picks }: the texts written today
const topic = ref('')
const article = ref(null)
const picks = ref([])
const errMsg = ref('')
const zhOpen = ref(false)
const qIndex = ref(0)
const settled = ref(false)
/** Keep the text on screen while answering. Collapsible, not a separate page. */
const textOpen = ref(true)

/**
 * Beginners need the options in Chinese too.
 *
 * Keeping the options English-only is right for TOEIC and wrong for right now:
 * with a 400-500 word base, an unreadable option turns a comprehension
 * question into a coin flip and teaches nothing. English stays primary, the
 * Chinese sits under it, and the toggle is remembered so the crutch can be
 * dropped when it is no longer needed.
 */
const OPT_ZH_KEY = 'ngsl.optionZh'
const showOptionZh = ref(localStorage.getItem(OPT_ZH_KEY) !== '0')
watch(showOptionZh, v => {
  try { localStorage.setItem(OPT_ZH_KEY, v ? '1' : '0') } catch { /* ignore */ }
})

/** Ids of the words today touched — marked in the text, so the learner can see which ones it was built around. */
const dayWordIds = computed(() => session.dayWordIds)
const dayWords = computed(() => words.getMany(dayWordIds.value).filter(w => w.enriched))
/** The words the text is asked to use: the day's, or before anything was done today the first ones ever learned. */
const source = computed(() => (dayWords.value.length ? dayWords.value : words.getMany([...progress.cards.keys()].slice(0, 15))).slice(0, 24))
const questions = computed(() => article.value?.questions || [])
const question = computed(() => questions.value[qIndex.value] || null)
const isRight = i => picks.value[i] === questions.value[i]?.answer
const correctCount = computed(() => questions.value.filter((_, i) => isRight(i)).length)
const answeredCount = computed(() => questions.value.filter((_, i) => picks.value[i] != null).length)
const missed = computed(() => questions.value.map((q, i) => ({ q, i })).filter(x => !isRight(x.i)))
const paragraphs = computed(() => (article.value?.body || '').split(/\n{2,}/).filter(Boolean))
const paragraphsZh = computed(() => (article.value?.body_zh || '').split(/\n{2,}/).filter(Boolean))
/** The Chinese for one option, when the model supplied it. */
const optionZh = (q, i) => q?.options_zh?.[i] || ''
const hasOptionZh = computed(() => questions.value.some(q => q?.options_zh?.some(Boolean)))

/* ---------------- what was written today ---------------- */

/** @returns resolved when both this device and the account have been asked (offline: this device only) */
async function find () {
  const out = {}
  for (const t of TOPICS) {
    const r = await idbGet(STORE.ARTICLES, keyOf(t.key)).catch(() => null)
    if (r?.payload?.body) out[t.key] = { article: r.payload, picks: r.picks || [] }
  }
  kept.value = out
  if (!auth.userId) return
  try {
    const { data } = await supabase.from('articles').select('*').eq('user_id', auth.userId).eq('day', day)
    for (const r of data || []) {
      if (kept.value[r.topic] || !r.body) continue
      const text = { title: r.title, title_zh: r.title_zh, body: r.body, body_zh: r.body_zh, questions: r.questions || [] }
      kept.value = { ...kept.value, [r.topic]: { article: text, picks: Array.isArray(r.answers) ? r.answers : [] } }
    }
  } catch { /* no network: what is on this device is what there is */ }
}
let found = null

/** Its state on the list of topics. */
function saysOf (key) {
  const k = kept.value[key]
  if (!k) return ''
  const n = k.article.questions.length
  const done = k.picks.filter(p => p != null).length
  return !done ? '寫好了' : done < n ? `答到第 ${done} 題` : `答對 ${k.article.questions.filter((q, i) => q.answer === k.picks[i]).length}/${n}`
}
const canWrite = computed(() => settings.hasGeminiKey && source.value.length > 0)
const list = computed(() => TOPICS.filter(t => canWrite.value || kept.value[t.key]))

function keep () {
  const it = { article: article.value, picks: picks.value }
  kept.value = { ...kept.value, [topic.value]: it }
  // (a plain copy: the browser's database does not take Vue's reactive objects)
  const copy = JSON.parse(JSON.stringify(it))
  idbPut(STORE.ARTICLES, { key: keyOf(topic.value), payload: copy.article, picks: copy.picks }).catch(() => {})
}

/* ---------------- a topic ---------------- */

function show (key) {
  topic.value = key
  article.value = kept.value[key].article
  picks.value = [...kept.value[key].picks]
  zhOpen.value = false
  state.value = 'reading'
  window.scrollTo(0, 0)
}

async function read (key) {
  if (state.value === 'loading' || tapsHeld()) return
  topic.value = key
  if (kept.value[key]) return show(key)
  state.value = 'loading'
  errMsg.value = ''
  try {
    await found              // (another device may have it already)
    if (!kept.value[key]) {
      const k = keyOf(key)
      if (!running.has(k)) running.set(k, write(key).finally(() => running.delete(k)))
      const text = await running.get(k)
      kept.value = { ...kept.value, [key]: { article: text, picks: [] } }
    }
    show(key)
  } catch (e) {
    state.value = 'error'
    errMsg.value = learnerMessage(e, '短文沒寫成，等一下再試。')
  }
}

/** Ask for a text and keep it, also when the page has been left meanwhile. */
async function write (key) {
  const from = source.value
  const text = await generateArticle({
    words: from,
    topic: key,
    grammarPoint: session.grammarPoint,
    key: settings.state.geminiKey,
    model: settings.state.geminiModel
  })
  await idbPut(STORE.ARTICLES, { key: keyOf(key), payload: text, picks: [] }).catch(() => {})
  if (auth.userId) {
    supabase.from('articles').upsert({
      user_id: auth.userId,
      day,
      topic: key,
      title: text.title,
      title_zh: text.title_zh,
      body: text.body,
      body_zh: text.body_zh,
      word_ids: from.map(w => w.id),
      questions: text.questions
    }, { onConflict: 'user_id,day,topic' }).then(() => {}, () => {})
  }
  return text
}

function choose () {
  stopSpeaking()
  state.value = 'choose'
  window.scrollTo(0, 0)
}

/* ---------------- a word of the text ---------------- */

const popWord = ref(null)
const popRect = ref(null)
const popLoading = ref(false)
const popError = ref('')

/**
 * Tapping a word opens its card.
 *
 * Two paths, because an article is not restricted to the 2,801 headwords:
 * a word with an NGSL id shows its study card (enriched on demand); a word
 * without one — an irregular form, a proper noun, anything past the list — is
 * glossed on the spot from the sentence it appeared in. Before this the second
 * kind was not even tappable, so the words the learner could not read were the
 * ones the feature refused to explain.
 */
async function openWord ({ id, surface, context, rect }) {
  popRect.value = rect
  popError.value = ''

  if (id) {
    popWord.value = words.get(id)
    if (popWord.value?.enriched || !settings.hasGeminiKey) return
    popLoading.value = true
    try {
      await words.ensureEnriched([id])
      popWord.value = words.get(id)
    } catch { /* the card already says the data is missing */ }
    finally { popLoading.value = false }
    return
  }

  const cached = words.glossOf(surface)
  if (cached) { popWord.value = cached; return }

  popWord.value = { headword: surface, meanings: [], examples: [], adhoc: true }
  popLoading.value = true
  try {
    const entry = await words.gloss(surface, context)
    if (entry) popWord.value = entry
  } catch (e) {
    popError.value = learnerMessage(e, '查不到這個字')
  } finally {
    popLoading.value = false
  }
}
function closePop () {
  popWord.value = null
  popError.value = ''
}

/* ---------------- the questions ---------------- */

/**
 * Resume rather than restart. Going back to re-read the article used to throw
 * away every answer already given, which made checking a detail cost the whole
 * quiz — so nobody checked.
 */
function startQuiz () {
  if (tapsHeld()) return
  const open = questions.value.findIndex((_, i) => picks.value[i] == null)
  if (open < 0) { state.value = 'result'; window.scrollTo(0, 0); return }
  qIndex.value = open
  settled.value = false
  textOpen.value = true
  state.value = 'quiz'
  window.scrollTo(0, 0)
}

function pick (i) {
  if (settled.value || tapsHeld()) return
  const next = [...picks.value]; next[qIndex.value] = i
  picks.value = next
  settled.value = true
  keep()
  if (i !== question.value.answer) {
    progress.logError('article', `${day}:${topic.value}`, {
      q: question.value.q,
      picked: question.value.options[i],
      answer: question.value.options[question.value.answer],
      explain: question.value.explain_zh
    })
  }
}

function nextQuestion () {
  settled.value = false
  window.scrollTo(0, 0)
  if (qIndex.value + 1 < questions.value.length) return void qIndex.value++
  state.value = 'result'
  progress.setDay({ article_done: true })
  if (auth.userId) {
    supabase.from('articles')
      .update({ answers: picks.value, score: correctCount.value })
      .eq('user_id', auth.userId).eq('day', day).eq('topic', topic.value)
      .then(() => {}, () => {})
  }
}

onMounted(() => {
  session.startClock()
  found = find().then(() => {
    // the only text of today: straight to it, where it was left
    const have = Object.keys(kept.value)
    if (state.value === 'choose' && have.length === 1) show(have[0])
  })
  const busy = TOPICS.find(t => running.has(keyOf(t.key)))
  if (busy) read(busy.key)
})
// 朗讀全文 runs a minute or two: it stops with the screen (v7.0.5)
onUnmounted(() => { session.stopClock(); stopSpeaking() })
</script>

<script>
/** Texts being written now: the page left and opened again waits for the same one. */
const running = new Map()
</script>

<template>
  <div class="view" data-screen="article" :data-step="state">
    <SessionHeader
      title="今日閱讀" :exit-action="goBack"
      :current="state === 'quiz' ? qIndex + 1 : 0" :total="state === 'quiz' ? questions.length : 0"
    />

    <!-- which topic -->
    <main v-if="state === 'choose'" class="shell art">
      <header class="top">
        <h1 class="page-title zh">{{ list.length ? '想讀什麼？' : settings.hasGeminiKey ? '還沒有短文' : '要先填 AI 金鑰' }}</h1>
        <p v-if="canWrite" class="lead zh">用你{{ dayWords.length ? '今天' : '學過' }}的 {{ source.length }} 個字現寫一篇短文，讀完有 6 題。</p>
        <p v-else-if="settings.hasGeminiKey" class="lead zh">短文是用你學過的字寫的，先學幾個字再來。</p>
        <p v-else class="lead zh">短文是 AI 現寫的，要用你自己的 Gemini 金鑰。</p>
      </header>
      <ul v-if="list.length" class="card topics">
        <li v-for="t in list" :key="t.key">
          <button class="tp" @click="read(t.key)">
            <span class="tp__t zh">{{ t.label }}</span>
            <span class="tp__s zh">{{ saysOf(t.key) }}</span>
            <UiIcon name="chevR" tight class="tp__a" />
          </button>
        </li>
      </ul>
      <RouterLink v-if="!settings.hasGeminiKey" to="/settings" class="btn btn--primary btn--block zh">去設定</RouterLink>
      <RouterLink v-else-if="!list.length" to="/" class="btn btn--primary btn--block zh">回今天的五站</RouterLink>
    </main>

    <!-- being written -->
    <main v-else-if="state === 'loading'" class="shell gate" role="status">
      <div class="gate__spinner"><span /><span /><span /></div>
      <h2 class="gate__title zh">正在寫今天的短文</h2>
      <p class="gate__desc zh">大約兩百字，還有 6 題。</p>
    </main>

    <main v-else-if="state === 'error'" class="shell gate">
      <h2 class="gate__title zh">短文沒寫成</h2>
      <p class="gate__desc zh">{{ errMsg }}</p>
      <button class="btn btn--primary btn--block zh" @click="read(topic)">再試一次</button>
      <RouterLink v-if="/設定/.test(errMsg)" to="/settings" class="btn btn--quiet btn--sm zh">去設定</RouterLink>
    </main>

    <!-- the text -->
    <main v-else-if="state === 'reading' && article" class="shell art">
      <header class="art__head">
        <h1 class="art__title">{{ article.title }}</h1>
        <p class="art__titlezh zh">{{ article.title_zh }}</p>
      </header>
      <div class="art__tools">
        <AudioButton :text="article.body" size="sm" label="朗讀全文" />
        <button class="btn btn--ghost btn--sm zh" @click="zhOpen = !zhOpen">{{ zhOpen ? '收起中文' : '看中文' }}</button>
      </div>
      <p class="art__tip zh">點任何一個字看意思。<template v-if="dayWords.length">畫底線的是你今天的字。</template></p>

      <article class="art__body">
        <div v-for="(p, i) in paragraphs" :key="i" class="para">
          <TappableText :text="p" :highlight-ids="dayWordIds" @word="openWord" />
          <p v-if="zhOpen && paragraphsZh[i]" class="para__zh zh">{{ paragraphsZh[i] }}</p>
        </div>
      </article>

      <button v-if="questions.length" class="btn btn--primary btn--block zh" @click="startQuiz">
        {{ !answeredCount ? `回答 ${questions.length} 題` : answeredCount < questions.length ? `接著回答（${answeredCount}/${questions.length}）` : '看結果' }}
      </button>
      <button class="btn btn--quiet btn--sm art__alt zh" @click="choose">換個主題</button>
    </main>

    <!-- the questions. The text stays on the page: answering a comprehension
         question from memory tests memory, not comprehension; and a beginner
         who has to leave the text to see the question simply guesses. -->
    <main v-else-if="state === 'quiz' && question" class="shell art art--quiz">
      <section class="reader">
        <button class="reader__bar" :aria-expanded="textOpen" @click="textOpen = !textOpen">
          <span class="reader__title">{{ article.title }}</span>
          <UiIcon name="chevD" tight class="reader__chev" :class="{ 'is-up': textOpen }" />
        </button>
        <div v-if="textOpen" class="reader__body">
          <TappableText v-for="(p, i) in paragraphs" :key="i" :text="p" :highlight-ids="dayWordIds" @word="openWord" />
        </div>
      </section>

      <div class="qq">
        <TappableText class="qq__q" :text="question.q" @word="openWord" />
        <p v-if="question.q_zh" class="qq__zh zh">{{ question.q_zh }}</p>
      </div>

      <div class="opts">
        <button
          v-for="(o, i) in question.options" :key="`${qIndex}-${i}`"
          class="opt" :data-opt="i"
          :class="{
            'opt--right': settled && i === question.answer,
            'opt--wrong': settled && picks[qIndex] === i && i !== question.answer,
            'opt--mute': settled && picks[qIndex] !== i && i !== question.answer
          }"
          :disabled="settled"
          @click="pick(i)"
        >
          <span class="opt__key num">{{ 'ABCD'[i] }}</span>
          <span class="opt__body">
            <span class="opt__text">{{ o }}</span>
            <span v-if="showOptionZh && optionZh(question, i)" class="opt__zh zh">{{ optionZh(question, i) }}</span>
          </span>
        </button>
      </div>
      <button v-if="hasOptionZh" class="btn btn--quiet btn--sm art__alt zh" @click="showOptionZh = !showOptionZh">{{ showOptionZh ? '收起選項的中文' : '看選項的中文' }}</button>

      <AnswerSheet
        v-if="settled" :key="qIndex"
        :right="isRight(qIndex)"
        :mine="isRight(qIndex) ? '' : question.options[picks[qIndex]]"
        :answer="isRight(qIndex) ? '' : question.options[question.answer]"
        :next-label="qIndex + 1 < questions.length ? '下一題' : '看結果'"
        @next="nextQuestion"
      >
        <p v-if="!isRight(qIndex)" class="why zh">{{ normalizeOptionRefs(question.explain_zh) }}</p>
        <template v-if="isRight(qIndex)" #more><p class="why zh">{{ normalizeOptionRefs(question.explain_zh) }}</p></template>
      </AnswerSheet>
    </main>

    <main v-else-if="state === 'result'" class="shell art">
      <header class="res">
        <h1 class="page-title zh">讀完了</h1>
        <p class="res__n"><b class="num">{{ correctCount }}</b><small class="num">/{{ questions.length }}</small></p>
        <p class="lead zh">{{ missed.length ? '答錯的題目在錯題本裡，想看的時候再看。' : '全部答對。' }}</p>
      </header>

      <ul v-if="missed.length" class="card wrong">
        <li v-for="x in missed" :key="x.i" class="wq">
          <p class="wq__q">{{ x.q.q }}</p>
          <p class="wq__a">{{ x.q.options[x.q.answer] }}<span v-if="optionZh(x.q, x.q.answer)" class="wq__zh zh">{{ optionZh(x.q, x.q.answer) }}</span></p>
          <p class="wq__w zh">{{ normalizeOptionRefs(x.q.explain_zh) }}</p>
        </li>
      </ul>

      <button class="btn btn--primary btn--block zh" @click="goBack">完成</button>
      <button class="btn btn--ghost btn--block zh" @click="show(topic)">再讀一次</button>
      <button class="btn btn--quiet btn--sm art__alt zh" @click="choose">換個主題</button>
    </main>

    <WordPopover :word="popWord" :rect="popRect" :loading="popLoading" :error="popError" @close="closePop" />
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.art { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.art__alt { align-self: center; }
.lead { font-size: 0.9375rem; line-height: 1.65; color: var(--ink-2); margin-top: 4px; text-wrap: pretty; }

.topics { padding: 2px 18px; }
.topics::after, .wrong::after { content: none; }
.topics li + li, .wq + .wq { box-shadow: inset 0 0.5px 0 var(--rule); }
.tp { width: 100%; min-height: 58px; display: flex; align-items: center; gap: 12px; text-align: left; }
.tp__t { flex: 1; font-size: 1.125rem; font-weight: 700; }
.tp__s { font-size: 0.8125rem; color: var(--ink-2); }
.tp__a { flex-shrink: 0; color: var(--ink-3); }

.gate { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); text-align: center; min-height: 60dvh; }
.gate__title { font-size: var(--step-1); font-weight: 700; }
.gate__desc { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.7; max-width: 24em; margin-bottom: var(--sp-2); text-wrap: balance; }
.gate__spinner { display: flex; gap: 6px; }
.gate__spinner span { width: 8px; height: 8px; border-radius: 50%; background: var(--jade); animation: bounce 1.1s ease-in-out infinite; }
.gate__spinner span:nth-child(2) { animation-delay: 0.14s; }
.gate__spinner span:nth-child(3) { animation-delay: 0.28s; }
@keyframes bounce { 0%,70%,100% { transform: translateY(0); opacity: 0.4; } 35% { transform: translateY(-7px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .gate__spinner span { animation: none; opacity: 0.7; } }

.art__title { font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; line-height: 1.25; text-wrap: balance; }
.art__titlezh { font-size: 0.9375rem; line-height: 1.6; color: var(--ink-2); }
.art__tools { display: flex; align-items: center; gap: var(--sp-2); }
.art__tip { font-size: 0.8125rem; color: var(--ink-2); line-height: 1.6; margin-top: calc(var(--sp-2) * -1); }
.art__body { display: flex; flex-direction: column; gap: var(--sp-4); }
.para { display: flex; flex-direction: column; gap: var(--sp-2); }
.para__zh { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.75; padding-left: var(--sp-3); border-left: 2px solid var(--rule-strong); text-wrap: pretty; }

/* the text, kept above the question while answering */
.reader { border-radius: var(--radius-xl); overflow: hidden; }
.reader::after { content: none; }
.reader__bar { width: 100%; min-height: 44px; display: flex; align-items: center; gap: var(--sp-2); padding: 0 var(--sp-4); text-align: left; }
.reader__title { flex: 1; font-family: var(--font-word); font-size: 0.9375rem; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reader__chev { flex-shrink: 0; color: var(--ink-3); transition: transform 0.16s; }
.reader__chev.is-up { transform: rotate(180deg); }
.reader__body { display: flex; flex-direction: column; gap: var(--sp-3); max-height: 27dvh; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 2px var(--sp-4) var(--sp-3); box-shadow: inset 0 0.5px 0 var(--rule); }
.reader__body :deep(.tt) { font-size: var(--step-0); line-height: 1.75; }
.art--quiz { gap: var(--sp-3); }

.qq { padding: 4px 4px 0; }
.qq :deep(.tt) { font-size: 1.1875rem; line-height: 1.5; font-weight: 700; }
.qq__zh { font-size: 0.875rem; color: var(--ink-2); line-height: 1.55; margin-top: 2px; }

.opts { display: flex; flex-direction: column; gap: var(--sp-2); }
.opt { display: flex; align-items: center; gap: var(--sp-3); min-height: 50px; padding: 8px var(--sp-3); text-align: left; }
.opt__key { width: 24px; height: 24px; display: grid; place-items: center; border-radius: 7px; background: var(--surface-2); color: var(--ink-2); font-size: 0.8125rem; flex-shrink: 0; }
.opt__body { display: flex; flex-direction: column; min-width: 0; }
.opt__text { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.4; }
.opt__zh { font-size: 0.8125rem; color: var(--ink-2); line-height: 1.45; }
.opt--right .opt__key { background: var(--jade); color: var(--surface-solid); }
.why { font-size: 0.9375rem; line-height: 1.7; text-wrap: pretty; }

.res { display: flex; flex-direction: column; align-items: center; text-align: center; padding: var(--sp-5) 0 var(--sp-2); }
.res__n b { font-size: var(--step-6); font-weight: 700; line-height: 1.2; }
.res__n small { font-size: var(--step-1); color: var(--ink-2); }
.wrong { padding: 4px 18px; }
.wq { display: flex; flex-direction: column; gap: 4px; padding: 14px 0; }
.wq__q { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; font-weight: 700; }
.wq__a { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; color: var(--jade-ink); }
.wq__zh { margin-left: 0.6em; font-size: 0.875rem; }
.wq__w { font-size: 0.875rem; line-height: 1.65; color: var(--ink-2); }
</style>
