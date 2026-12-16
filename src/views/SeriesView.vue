<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { learnerMessage } from '@/lib/gemini'
import { useRouter, useRoute } from 'vue-router'
import { useWords } from '@/stores/words'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { todayKey } from '@/stores/progress'
import SERIES, { CAST } from '@/data/series'
import SERIES_INDEX from '@/data/series-index'
import { KIND_LABEL } from '@/data/part2'
import { shuffle } from '@/lib/game'
import { layoutPart2 } from '@/lib/part2'
import { speak, stopSpeaking, prefetch, cancelPrefetch } from '@/lib/tts'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { linesOf, speakersOf, voiceOf, sourceLine, replyItem, episodeAudio, episodeAfter, starsFor, answerSlot, withAnswerAt } from '@/lib/series'
import SessionHeader from '@/components/SessionHeader.vue'
import AudioButton from '@/components/AudioButton.vue'
import TappableText from '@/components/TappableText.vue'
import WordPopover from '@/components/WordPopover.vue'
import PhraseCard from '@/components/PhraseCard.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import Cover from '@/components/ui/Cover.vue'
import StarMarks from '@/components/ui/StarMarks.vue'
import { faceOf } from '@/lib/covers'

/**
 * v7.4 — 影集: one episode of a graded series, a class day's period (?phase=1) or a replay (?ep=d03, from
 * 課本目錄: no period ticked, nothing handed on).
 *
 *   COVER     who is in it and where we are; 先聽一遍 or straight to the script
 *   LISTEN    every line in its speaker's voice, nothing to read — who speaks, and how far along
 *   READ      the script by page: tap a word for its meaning, each line's own speaker button, its
 *             Chinese behind 中文 (read first, check second), 全部播放 from the top
 *   PHRASES   the episode's everyday sayings, each with the line it was heard in
 *   QUESTIONS three about the story, then two "what do you say back" items in Part 2's shape
 *   DONE      stars as the stories give them, and the next episode's title
 *
 * Audio never holds the screen: a line that cannot be played is passed after a moment, with a word on
 * the screen. Progress (stars, when, how often opened) is kept on this device, per learner.
 */

const words = useWords()
const session = useSession()
const settings = useSettings()
const router = useRouter()
const route = useRoute()

const inPhase = computed(() => route.query.phase === '1')
/** the day the screen was opened on: a period begun before midnight is not the next day's (session.markDone) */
const day = todayKey()

const ep = ref(null)
const stage = ref('cover')     // cover | listen | read | phrases | quiz | done | none
const lines = computed(() => linesOf(ep.value))
const speakers = computed(() => speakersOf(ep.value))
const voice = who => voiceOf(CAST, who)
/**
 * The header counts the four stages, the questions the fourth (v8.0 QA: it used to stand at a full 3/3 while
 * five questions remained); the questions count themselves (1/5 … 5/5) beside them.
 */
const STAGE_N = { listen: 1, read: 2, phrases: 3, quiz: 4 }
/** a short screen (375×667): a smaller cover and the cast in one row, so the buttons are in view (v8.0 QA) */
const shortScreen = typeof window !== 'undefined' && window.matchMedia?.('(max-height: 700px)').matches
/** After an answer, its explanation and 繼續 are brought into view if they are below the fold (v8.0 QA). */
function showFeedback () {
  nextTick(() => {
    const el = document.querySelector('.qfb')
    if (el && el.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({ block: 'end', behavior: 'smooth' })
  })
}

const tts = extra => ({ rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn, ...extra })
const sleep = ms => new Promise(r => setTimeout(r, ms))

/* ---------------- one run of speech at a time ----------------
 * Listening, 全部播放 and a reply's question are runs of speech; each has a number, and every stage
 * change, pause or new run takes a new one, so a loop that is still awaiting a line stops there instead
 * of playing on over the next screen (StoryView's lesson, v7.0.5). */
let run = 0
const silentNote = ref(false)
let noteTimer = null
function stopAll () {
  run++
  stopSpeaking()
  listening.value = false
  reading.value = -1
  replyPlaying.value = false
}
function noteSilent () {
  silentNote.value = true
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => { silentNote.value = false }, 1600)
}
/** Speak one line; resolves { silent } once it has ended, failed or been stopped. */
async function sayLine (text, v) {
  let silent = false
  await speak(text, tts({ voice: v, onSilent: () => { silent = true } }))
  return { silent }
}

function go (next) {
  stopAll()
  stage.value = next
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}

/* ---------------- choosing the episode ---------------- */
function pickEpisode () {
  if (inPhase.value) {
    const today = session.fixSeries(day)
    return today ? SERIES.find(e => e.id === today.id) || null : null
  }
  const id = String(route.query.ep || '')
  const e = SERIES.find(x => x.id === id)
  // a replay: one already watched, or the next one; an episode further on waits its turn.
  // v8.0: the next one only while a new one may be begun today (or it is today's, fixed by the period)
  const nextOk = session.seriesEpisode?.id === e?.id && (session.seriesNewOpen || session.seriesToday?.id === e?.id)
  if (e && (session.seriesLog[e.id]?.stars >= 1 || nextOk)) return e
  return null
}

/* ---------------- LISTEN ---------------- */
const listening = ref(false)
const at = ref(0)               // the line being (or next to be) played
const speaking = ref('')
const listened = ref(false)     // played to the end once
const GAP_MS = 280              // a breath between two people
const SILENT_MS = 900           // a line that made no sound: a moment, then on

async function playFrom (start) {
  stopAll()
  const mine = run
  listening.value = true
  listened.value = false
  for (let i = start; i < lines.value.length; i++) {
    if (mine !== run) return
    at.value = i
    const l = lines.value[i]
    speaking.value = l.who
    const { silent } = await sayLine(l.en, voice(l.who))
    if (mine !== run) return
    if (silent) { noteSilent(); await sleep(SILENT_MS) } else await sleep(GAP_MS)
  }
  if (mine !== run) return
  speaking.value = ''
  listening.value = false
  listened.value = true
  at.value = lines.value.length
}
function startListening () { go('listen'); playFrom(0) }
function pauseListening () { stopAll(); speaking.value = '' }
function resumeListening () { playFrom(Math.min(at.value, lines.value.length - 1)) }
const listenPct = computed(() => (lines.value.length ? Math.round((Math.min(at.value + (listening.value ? 1 : 0), lines.value.length) / lines.value.length) * 100) : 0))

/* ---------------- READ ---------------- */
const allZh = ref(false)
const shownZh = ref(new Set())
const reading = ref(-1)          // index in `lines` of the line being read by 全部播放
const lineKey = (page, i) => `${page}:${i}`
function toggleZh (k) {
  const s = new Set(shownZh.value)
  s.has(k) ? s.delete(k) : s.add(k)
  shownZh.value = s
}
const indexOf = (page, i) => lines.value.findIndex(l => l.page === page && l.i === i)
async function readAll () {
  if (reading.value >= 0) { stopAll(); return }
  stopAll()
  const mine = run
  for (let k = 0; k < lines.value.length && mine === run; k++) {
    reading.value = k
    const l = lines.value[k]
    // the first line is spoken inside the tap (WebKit starts speech only from one); the scroll can wait a frame
    const said = sayLine(l.en, voice(l.who))
    nextTick(() => document.getElementById(`sl-${k}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    const { silent } = await said
    if (mine !== run) return
    if (silent) { noteSilent(); await sleep(SILENT_MS) } else await sleep(GAP_MS)
  }
  if (mine === run) reading.value = -1
}
const targetIds = computed(() => (ep.value?.words || []).map(w => words.lookup(w)).filter(Boolean))
const glossWords = computed(() => Object.keys(ep.value?.gloss || {}).map(g => g.toLowerCase()))

/* word taps: StoryView's pop-up — an NGSL word opens its card, a glossed one its meaning, any other is looked up */
const popWord = ref(null)
const popRect = ref(null)
const popLoading = ref(false)
const popError = ref('')
let popReq = 0
function glossFor (surface) {
  const k = String(surface).toLowerCase()
  const g = Object.entries(ep.value?.gloss || {}).find(([w]) => k.startsWith(w))
  return g ? { headword: g[0], meanings: [{ pos: '', zh: g[1] }], examples: [], adhoc: true } : null
}
async function openWord ({ id, surface, context, rect }) {
  const req = ++popReq
  popRect.value = rect
  popError.value = ''
  popLoading.value = false
  if (id) {
    popWord.value = words.get(id)
    if (popWord.value?.enriched || !settings.hasGeminiKey) return
    popLoading.value = true
    try { await words.ensureEnriched([id]); if (req === popReq) popWord.value = words.get(id) } catch { /* the card says it is missing */ } finally { if (req === popReq) popLoading.value = false }
    return
  }
  const g = glossFor(surface)
  if (g) { popWord.value = g; return }
  // a character's name: said here, not asked of the dictionary service (names are in almost every line)
  const who = Object.keys(CAST).find(n => n.toLowerCase() === String(surface).toLowerCase().replace(/['’]s$/, ''))
  if (who) { popWord.value = { headword: who, meanings: [{ pos: '', zh: `人名：${CAST[who].zh}` }], examples: [], adhoc: true }; return }
  const cached = words.glossOf(surface)
  if (cached) { popWord.value = cached; return }
  popWord.value = { headword: surface, meanings: [], examples: [], adhoc: true }
  popLoading.value = true
  try {
    const e = await words.gloss(surface, context)
    if (req === popReq && e) popWord.value = e
  } catch (e) {
    if (req === popReq) popError.value = learnerMessage(e, '查不到這個字')
  } finally { if (req === popReq) popLoading.value = false }
}
function closePop () { popReq++; popWord.value = null; popLoading.value = false }

/* ---------------- PHRASES ---------------- */
const phraseLines = computed(() => (ep.value?.phrases || []).map(p => {
  const l = sourceLine(ep.value, p)
  return l ? { who: l.who, en: l.en, voice: voice(l.who) } : null
}))

/* ---------------- QUESTIONS: three about the story, two replies ---------------- */
const QUIZ_N = 3
const total = computed(() => (ep.value ? ep.value.quiz.length + ep.value.replies.length : 5))
const qIdx = ref(0)
const picked = ref(null)
const right = ref(0)
const order = ref([])
const isReply = computed(() => qIdx.value >= QUIZ_N)
const quizQ = computed(() => (!isReply.value ? ep.value?.quiz[qIdx.value] : null))
// the reply's right response goes to a balanced place (lib/series.js answerSlot); the wrong ones keep the layout's order
const laid = computed(() => {
  if (!isReply.value || !ep.value) return null
  const l = layoutPart2(replyItem(ep.value, qIdx.value - QUIZ_N), ep.value.ep * 31 + qIdx.value)
  // two replies an episode: numbered across the series and taken three at a time, so the places balance overall
  const n = (ep.value.ep - 1) * 2 + (qIdx.value - QUIZ_N)
  const order = withAnswerAt(l.options.map((_, i) => i), l.answer, answerSlot(1000 + Math.floor(n / 3), n % 3))
  const options = order.map((i, k) => ({ ...l.options[i], letter: 'ABC'[k] }))
  return { ...l, options, answer: options.findIndex(o => o.correct) }
})
const replyPlaying = ref(false)
const replyHeard = ref(false)      // its question began to sound at least once
const replyMute = ref(false)       // … or its latest play made none: then it is shown in writing

function buildQ () {
  picked.value = null
  replyHeard.value = false
  replyMute.value = false
  if (!isReply.value) order.value = withAnswerAt(shuffle(quizQ.value.options.map((_, i) => i), qIdx.value * 13 + ep.value.ep * 7 + ep.value.id.charCodeAt(2)), quizQ.value.answer, answerSlot(ep.value.ep, qIdx.value))
}
function startQuiz () {
  go('quiz')
  qIdx.value = 0
  right.value = 0
  buildQ()
}
function pickQuiz (k) {
  if (picked.value !== null || tapsHeld()) return
  picked.value = k
  if (order.value[k] === quizQ.value.answer) right.value++
  showFeedback()
}
/** The reply's question, in the first voice. Called inside the tap that brought it up (iOS plays only from a tap). */
async function playReplyQ () {
  if (!laid.value) return
  stopAll()
  const mine = run
  replyPlaying.value = true
  replyMute.value = false
  await speak(laid.value.q, tts({ voice: 'normal', onStart: () => { if (mine === run) replyHeard.value = true }, onSilent: () => { if (mine === run) { replyMute.value = true; noteSilent() } } }))
  if (mine === run) replyPlaying.value = false
}
function pickReply (i) {
  if (picked.value !== null || tapsHeld()) return
  stopAll()
  picked.value = i
  if (laid.value.options[i].correct) right.value++
  showFeedback()
}
function nextQ () {
  if (tapsHeld()) return
  stopAll()
  if (qIdx.value + 1 < total.value) {
    qIdx.value++
    buildQ()
    // the next item's options come up where this one's 繼續 was: a double tap must not answer them
    holdTaps()
    window.scrollTo(0, 0)
    if (isReply.value && settings.state.autoPlayAudio) playReplyQ()
  } else finish()
}

/* ---------------- DONE ---------------- */
const stars = ref(0)
const next = computed(() => (ep.value ? episodeAfter(SERIES_INDEX, ep.value.id) : null))
function finish () {
  stars.value = starsFor(right.value, total.value)
  session.noteSeriesFinish(ep.value.id, stars.value)
  go('done')
  if (inPhase.value) session.markDone('series', day)
}
function leave () {
  if (tapsHeld()) return
  stopAll()
  // opened as the day's period while its row was still locked (from the course list, before the review):
  // the periods after it are not next — home, where the day's list says what is
  const row = session.phaseStatus.find(p => p.key === 'series')
  if (inPhase.value) router.push(row?.unlocked ? session.nextRoute('series') : '/')
  else router.push('/courses')
}
function skipPhase () {
  stopAll()
  session.markDone('series', day)
  router.push(session.nextRoute('series'))
}
function exit () {
  stopAll(); closePop()
  router.push(inPhase.value ? '/' : '/courses')
}

onMounted(() => {
  session.startClock()
  ep.value = pickEpisode()
  if (!ep.value) {
    if (!inPhase.value) { router.replace('/courses'); return }
    stage.value = 'none'
    return
  }
  session.noteSeriesOpen(ep.value.id)
  // the whole episode, in the order it will be played: the lines first
  const { lines: heard, rest } = episodeAudio(ep.value, CAST)
  prefetch([...heard, ...rest], { urgent: true })
})
onUnmounted(() => { clearTimeout(noteTimer); stopAll(); cancelPrefetch(); session.stopClock() })
</script>

<template>
  <div class="view">
    <SessionHeader
      :title="ep ? `第 ${ep.ep} 集　${ep.title_zh}` : '影集'"
      :current="STAGE_N[stage] || 0"
      :total="STAGE_N[stage] ? 4 : 0"
      :exit-action="exit"
    />

    <main class="shell ser">
      <!-- ================= nothing to watch ================= -->
      <template v-if="stage === 'none'">
        <section class="res">
          <!-- v8.0: one new episode a day — the next one is there, but not before tomorrow -->
          <template v-if="session.seriesEpisode">
            <h2 class="res__title zh">今天的新一集看過了</h2>
            <p class="res__note zh">下一集明天開放。想再看一次，從課本目錄的「影集」挑一集。</p>
          </template>
          <template v-else>
            <h2 class="res__title zh">這一批看完了</h2>
            <p class="res__note zh">下一批在路上。想再看一次，從課本目錄的「影集」挑一集。</p>
          </template>
          <button class="btn btn--primary btn--block zh" @click="skipPhase">下一節</button>
        </section>
      </template>

      <!-- ================= COVER ================= -->
      <template v-else-if="stage === 'cover' && ep">
        <section class="cov card">
          <Cover :id="ep.id" :emoji="ep.cover" :size="shortScreen ? 112 : 144" class="cov__art" />
          <p class="cov__n zh">第 {{ ep.ep }} 集</p>
          <h1 class="cov__title">{{ ep.title }}</h1>
          <p class="cov__zh zh">{{ ep.title_zh }}</p>
          <p class="cov__scene zh">{{ ep.scene_zh }}</p>
          <ul class="cast" aria-label="這一集的人">
            <li v-for="who in speakers" :key="who" class="cast__p">
              <img v-if="faceOf(who)" class="cast__face" :src="faceOf(who)" alt="" aria-hidden="true">
              <span class="who" :class="`who--${voice(who)}`">{{ who }}</span>
              <span class="cast__role zh">{{ CAST[who].zh }}</span>
            </li>
          </ul>
        </section>
        <p class="hint zh">先只用聽的，聽完再看對白。看不懂的字，在對白裡點一下就能看意思。</p>
        <button class="btn btn--primary btn--block zh" @click="startListening">先聽一遍</button>
        <button class="btn btn--quiet btn--sm ser__quiet zh" @click="go('read')">直接看對白</button>
        <button v-if="inPhase" class="btn btn--quiet btn--sm ser__quiet ser__skip zh" @click="skipPhase">跳過這個階段</button>
      </template>

      <!-- ================= LISTEN ================= -->
      <template v-else-if="stage === 'listen' && ep">
        <section class="tune card" aria-live="polite">
          <Cover :id="ep.id" :emoji="ep.cover" :size="112" />
          <ul class="cast cast--live" aria-label="誰在說話">
            <li v-for="who in speakers" :key="who" class="cast__p cast__p--live" :class="{ 'cast__p--on': speaking === who }">
              <img v-if="faceOf(who)" class="cast__face" :src="faceOf(who)" alt="" aria-hidden="true">
              <span class="who" :class="[`who--${voice(who)}`, { 'who--on': speaking === who }]">{{ who }}</span>
            </li>
          </ul>
          <div class="tune__bar" aria-hidden="true"><span :style="{ width: listenPct + '%' }" /></div>
          <p class="tune__count zh">
            <template v-if="listened">聽完了，一共 <span class="num">{{ lines.length }}</span> 句</template>
            <template v-else>第 <span class="num">{{ Math.min(at + 1, lines.length) }}</span> / <span class="num">{{ lines.length }}</span> 句</template>
          </p>
          <p class="tune__note zh" :class="{ 'tune__note--on': silentNote }" role="status">{{ silentNote ? '這一句沒有播出來' : '' }}</p>
        </section>
        <template v-if="listened">
          <button class="btn btn--primary btn--block zh" @click="go('read')">看對白</button>
          <button class="btn btn--ghost btn--block zh" @click="playFrom(0)">再聽一次</button>
        </template>
        <template v-else>
          <div class="tune__ctl">
            <button class="btn btn--ghost zh" @click="listening ? pauseListening() : resumeListening()">{{ listening ? '暫停' : '繼續' }}</button>
            <button class="btn btn--ghost zh" @click="playFrom(0)">再聽一次</button>
          </div>
          <button class="btn btn--quiet btn--sm ser__quiet zh" @click="go('read')">看對白</button>
        </template>
      </template>

      <!-- ================= READ ================= -->
      <template v-else-if="stage === 'read' && ep">
        <div class="tools">
          <button class="btn btn--ghost btn--sm zh" @click="readAll">{{ reading >= 0 ? '停止播放' : '全部播放' }}</button>
          <button class="chip chip--toggle zh" :class="{ 'chip--on': allZh }" :aria-pressed="allZh" @click="allZh = !allZh">全部顯示中文</button>
        </div>
        <p v-if="silentNote" class="tune__note tune__note--on zh" role="status">這一句沒有播出來</p>
        <template v-for="(p, pi) in ep.pages" :key="pi">
          <div class="divider" aria-hidden="true"><span class="divider__leaf" /></div>
          <div
            v-for="(l, i) in p.lines" :id="`sl-${indexOf(pi, i)}`" :key="i"
            class="sl" :class="{ 'sl--on': reading === indexOf(pi, i) }"
          >
            <div class="sl__head">
              <span class="who" :class="`who--${voice(l.who)}`">{{ l.who }}</span>
              <AudioButton :text="l.en" :voice="voice(l.who)" size="sm" />
            </div>
            <TappableText :text="l.en" :highlight-ids="targetIds" :gloss-words="glossWords" @word="openWord" />
            <button class="sl__zh zh" @click="toggleZh(lineKey(pi, i))">{{ allZh || shownZh.has(lineKey(pi, i)) ? l.zh : '中文' }}</button>
          </div>
        </template>
        <p class="hint zh">點任何一個英文字可以看意思。綠色的是這一集要學的字<template v-if="glossWords.length">，下面有虛線的字附了中文</template>。</p>
        <button class="btn btn--primary btn--block zh" @click="go('phrases')">這一集的說法</button>
      </template>

      <!-- ================= PHRASES ================= -->
      <template v-else-if="stage === 'phrases' && ep">
        <p class="lead zh">這一集裡的 {{ ep.phrases.length }} 個日常說法。先聽它在對白裡怎麼說，再看一個新的例句。</p>
        <PhraseCard v-for="(p, k) in ep.phrases" :key="p.en" :phrase="p" :line="phraseLines[k]" />
        <section v-if="ep.notes_zh" class="note card">
          <span class="note__k zh">補充</span>
          <p class="zh">{{ ep.notes_zh }}</p>
        </section>
        <button class="btn btn--primary btn--block zh" @click="startQuiz">做題目</button>
      </template>

      <!-- ================= QUESTIONS ================= -->
      <template v-else-if="stage === 'quiz' && ep">
        <div class="phase">
          <span class="chip chip--violet zh">{{ isReply ? '聽到這句，你會怎麼回？' : '理解題' }}</span>
          <span class="dim num">{{ qIdx + 1 }}/{{ total }}</span>
        </div>

        <!-- three about the story -->
        <template v-if="quizQ">
          <section class="card qcard">
            <p class="qcard__q">{{ quizQ.q }}</p>
            <p class="qcard__zh zh">{{ quizQ.q_zh }}</p>
          </section>
          <div class="qopts">
            <button
              v-for="(oi, k) in order" :key="oi"
              class="qopt"
              :class="{ 'qopt--right': picked !== null && oi === quizQ.answer, 'qopt--wrong': picked === k && oi !== quizQ.answer, 'qopt--mute': picked !== null && picked !== k && oi !== quizQ.answer }"
              :disabled="picked !== null"
              @click="pickQuiz(k)"
            >{{ quizQ.options[oi] }}</button>
          </div>
          <div v-if="picked !== null" class="card qfb">
            <p class="qfb__verdict zh" :class="{ 'qfb__verdict--right': order[picked] === quizQ.answer }">{{ order[picked] === quizQ.answer ? '答對了' : '再看一次' }}</p>
            <p class="zh">{{ quizQ.explain_zh }}</p>
            <button class="btn btn--primary btn--block zh" @click="nextQ">繼續</button>
          </div>
        </template>

        <!-- two replies: the question is heard, the three responses are read (and can be heard) -->
        <template v-else-if="laid">
          <div v-if="picked === null" class="rq">
            <button class="rq__play" :class="{ 'rq__play--on': replyPlaying }" aria-label="播放這一句" @click="playReplyQ">
              <UiIcon name="speakerWaves" />
            </button>
            <p class="rq__label zh">{{ replyPlaying ? '正在播放…' : replyHeard ? '再聽一次' : '播放這一句' }}</p>
            <!-- it could not be heard: then it is read -->
            <div v-if="replyMute" class="rq__text">
              <p class="rq__note zh">這一句沒有播出來，先看文字：</p>
              <p class="rq__en">{{ laid.q }}</p>
            </div>
          </div>
          <div v-else class="tx__q">
            <p class="tx__en">{{ laid.q }} <AudioButton :text="laid.q" voice="normal" size="sm" /></p>
            <p class="tx__zh zh">{{ laid.zh }}</p>
          </div>

          <div class="ro">
            <div
              v-for="(o, i) in laid.options" :key="o.letter"
              class="ro__o"
              :class="{ 'ro__o--right': picked !== null && o.correct, 'ro__o--picked': picked === i && !o.correct, 'ro__o--mute': picked !== null && picked !== i && !o.correct }"
            >
              <!-- v8.0 QA: the button itself is marked, as every answered choice is (a wash over the whole button) -->
              <button
                class="qopt ro__btn"
                :class="{ 'qopt--right': picked !== null && o.correct, 'qopt--wrong': picked === i && !o.correct, 'qopt--mute': picked !== null && picked !== i && !o.correct }"
                :disabled="picked !== null" @click="pickReply(i)"
              >
                <span class="ro__l fig">{{ o.letter }}</span>
                <span class="ro__en">{{ o.en }}</span>
              </button>
              <AudioButton :text="o.en" voice="second" size="sm" />
              <div v-if="picked !== null" class="ro__body">
                <p class="tx__zh zh">{{ o.zh }}</p>
                <p v-if="!o.correct" class="tx__why zh">{{ o.why }}</p>
              </div>
            </div>
          </div>

          <div v-if="picked !== null" class="card qfb">
            <p class="qfb__verdict zh" :class="{ 'qfb__verdict--right': laid.options[picked].correct }">
              {{ laid.options[picked].correct ? '接得上' : `接不上，正解是 ${laid.options[laid.answer].letter}` }}
              <span class="chip zh">{{ KIND_LABEL[laid.kind] }}</span>
            </p>
            <p class="zh">{{ laid.tip }}</p>
            <button class="btn btn--primary btn--block zh" @click="nextQ">{{ qIdx + 1 < total ? '繼續' : '看結果' }}</button>
          </div>
        </template>
      </template>

      <!-- ================= DONE ================= -->
      <section v-else-if="stage === 'done' && ep" class="res">
        <Cover :id="ep.id" :emoji="ep.cover" :size="132" />
        <StarMarks class="res__stars" :n="stars" :size="34" :aria-label="`${stars} 顆星`" />
        <h2 class="res__title">{{ ep.title }}</h2>
        <p class="res__line zh">第 {{ ep.ep }} 集看完了 · 題目答對 {{ right }}/{{ total }}</p>
        <!-- v8.0: one new episode a calendar day — a next one not yet watched opens tomorrow once a new one is done today -->
        <p v-if="next && !session.seriesNewOpen && !(session.seriesLog[next.id]?.stars >= 1)" class="res__next zh">下一集明天開放：<b>{{ next.title }}</b><span class="res__zh">{{ next.title_zh }}</span></p>
        <p v-else-if="next" class="res__next zh">下一集：<b>{{ next.title }}</b><span class="res__zh">{{ next.title_zh }}</span></p>
        <p v-else class="res__next zh">這一批看完了，下一批在路上</p>
        <button class="btn btn--primary btn--block zh" @click="leave">{{ inPhase ? '下一節' : '返回' }}</button>
      </section>
    </main>

    <WordPopover :word="popWord" :rect="popRect" :loading="popLoading" :error="popError" @close="closePop" />
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.ser { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.ser__quiet { align-self: center; }
.ser__skip { margin-top: calc(var(--sp-3) * -1); }
.hint { font-size: var(--step--2); color: var(--ink-3); text-align: center; line-height: 1.6; }
.lead { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; }
.phase { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); font-size: var(--step--2); }

/* the people: one colour each, everywhere they appear (PhraseCard has the same four) */
.who { display: inline-flex; align-items: center; padding: 1px 10px; border-radius: 999px; font-size: var(--step--1); font-weight: 700; line-height: 1.6; white-space: nowrap; transition: transform 0.25s var(--spring), box-shadow 0.2s, opacity 0.2s; }
.who--second { background: var(--pen-wash); color: var(--pen); }
.who--normal { background: var(--jade-wash); color: var(--jade); }
.who--third { background: var(--amber-wash); color: var(--amber); }
.who--fourth { background: var(--hl-pink); color: var(--ink); }

/* ---- cover ---- */
.cov { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: var(--sp-6) var(--sp-5) var(--sp-5); text-align: center; }
.cov__art { margin-bottom: var(--sp-3); }
.cov__n { font-size: var(--step--1); font-weight: 600; color: var(--ink-3); }
.cov__title { font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; line-height: 1.2; }
.cov__zh { font-size: var(--step-0); font-weight: 600; color: var(--ink-2); }
.cov__scene { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; margin-top: var(--sp-2); max-width: 30ch; }
.cast { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 14px; margin-top: var(--sp-3); }
.cast__p { display: inline-flex; align-items: center; gap: 6px; }
/* the cover's cast: one person a row, the rows left-aligned in a centred block, so the faces line up (v8.0 QA) */
.cov .cast { display: grid; justify-content: center; justify-items: start; gap: 8px; }
/* a short screen: everyone in one row, the role under the name */
@media (max-height: 700px) {
  .cov { padding-top: var(--sp-4); }
  .cov .cast { display: flex; flex-wrap: nowrap; justify-content: center; align-items: flex-start; gap: 10px; }
  .cov .cast__p { flex-direction: column; gap: 2px; min-width: 0; }
  .cov .cast__face { width: 37.2px; height: 42px; }
  .cov .cast__role { text-align: center; }
}
/* the four people's pixel portraits (31×35 art px at 1.5 pt) */
.cast__face { width: 46.5px; height: 52.5px; image-rendering: crisp-edges; image-rendering: pixelated; }
.cast__p--live { flex-direction: column; gap: 4px; }
.cast__p--live .cast__face { opacity: 0.5; transition: opacity 0.2s, transform 0.2s; }
.cast__p--on .cast__face { opacity: 1; transform: translateY(-3px); }
.cast__role { font-size: var(--step--2); color: var(--ink-2); }

/* ---- listen ---- */
.tune { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); padding: var(--sp-6) var(--sp-5) var(--sp-4); }
.cast--live { margin-top: 0; gap: 10px; }
.cast--live .who { font-size: var(--step-0); padding: 4px 16px; opacity: 0.45; }
.cast--live .who--on { opacity: 1; transform: scale(1.12); box-shadow: 0 0 0 2px currentColor; }
.tune__bar { width: 100%; height: 6px; border-radius: 3px; background: var(--surface-3); overflow: hidden; margin-top: var(--sp-2); }
.tune__bar span { display: block; height: 100%; border-radius: 3px; background: linear-gradient(90deg, var(--gold-fill), var(--gold)); transition: width 0.4s ease; }
.tune__count { font-size: var(--step--1); color: var(--ink-2); }
.tune__note { min-height: 1.5em; font-size: var(--step--1); color: var(--amber); text-align: center; opacity: 0; transition: opacity 0.2s; }
.tune__note--on { opacity: 1; }
.tune__ctl { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }

/* ---- read ---- */
.tools { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); }
.chip--toggle { cursor: pointer; font-size: var(--step--1); padding: 6px 12px; }
.chip--toggle.chip--on { background: var(--pen-wash); color: var(--pen); box-shadow: inset 0 0 0 1px var(--pen); }
.divider { display: flex; align-items: center; gap: var(--sp-3); margin-top: var(--sp-2); }
.divider::before, .divider::after { content: ''; flex: 1; height: 0.5px; background: var(--rule-strong); }
.divider__leaf { width: 19.5px; height: 19.5px; background: url('@/assets/art/objects/gold-maple-13.png') center / contain no-repeat; image-rendering: crisp-edges; image-rendering: pixelated; }
.sl { display: flex; flex-direction: column; gap: 2px; padding: var(--sp-2) var(--sp-3); border-radius: var(--radius); transition: background 0.2s; scroll-margin-top: 90px; }
.sl--on { background: var(--amber-wash); }
.sl__head { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); }
.sl__zh { align-self: flex-start; font-size: var(--step--1); color: var(--ink-3); padding: 2px 0; text-align: left; line-height: 1.6; }

/* ---- phrases ---- */
.note { display: flex; flex-direction: column; gap: 4px; padding: var(--sp-4) var(--sp-5); font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; }
.note__k { font-size: var(--step--2); font-weight: 700; color: var(--amber); }

/* ---- questions ---- */
.qcard { padding: var(--sp-5) var(--sp-4); text-align: center; }
.qcard__q { font-family: var(--font-word); font-size: var(--step-1); line-height: 1.45; }
.qcard__zh { font-size: var(--step--1); color: var(--ink-3); margin-top: 4px; }
.qopts { display: flex; flex-direction: column; gap: var(--sp-2); }
.qopt { min-height: 52px; padding: var(--sp-2) var(--sp-4); text-align: left; font-family: var(--font-word); font-size: var(--step-0); line-height: 1.45; }
.qfb { padding: var(--sp-4); display: flex; flex-direction: column; gap: var(--sp-3); font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; }
.qfb__verdict { display: flex; align-items: center; gap: var(--sp-2); font-size: var(--step-1); font-weight: 700; color: var(--redpen); }
.qfb__verdict--right { color: var(--jade); }

.rq { display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); padding: var(--sp-4) var(--sp-4) var(--sp-3); }
.rq__play { width: 88px; height: 88px; border-radius: 50%; display: grid; place-items: center; background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; color: var(--gold-ink); box-shadow: inset 0 0 0 1px #C0963F, 0 12px 22px -12px rgba(20, 4, 2, 0.65), 0 2px 4px -2px rgba(20, 4, 2, 0.3); transition: transform 0.12s, box-shadow 0.2s; }
.rq__play:active { transform: translateY(1.5px) scale(0.97); filter: brightness(0.8); }
.rq__play--on { box-shadow: inset 0 0 0 1px #C0963F, 0 0 0 6px var(--gold-wash); }
.rq__label { font-size: var(--step--1); color: var(--ink-2); }
.rq__text { display: flex; flex-direction: column; gap: 2px; padding: var(--sp-2) var(--sp-4); border-radius: var(--r-inset); background: var(--amber-wash); text-align: center; }
.rq__note { font-size: var(--step--2); color: var(--amber); }
.rq__en { font-family: var(--font-word); font-size: var(--step-0); }
.tx__q { padding: var(--sp-3) var(--sp-4); border-radius: var(--r-control); background: var(--surface-2); }
.tx__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; }
.tx__zh { font-size: var(--step--1); color: var(--ink-2); line-height: 1.5; }
.tx__why { font-size: var(--step--2); color: var(--ink-2); line-height: 1.5; margin-top: 2px; }
.tx__why::before { content: '✕ '; color: var(--rose); }
.ro { display: flex; flex-direction: column; gap: var(--sp-2); }
.ro__o { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 4px var(--sp-2); }
.ro__btn { display: flex; align-items: center; gap: var(--sp-3); text-align: left; }
.ro__l { width: 26px; height: 26px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50%; font-size: var(--step--1); color: var(--ink-2); box-shadow: inset 0 0 0 1px var(--rule-strong); }
.ro__en { min-width: 0; }
.ro__o--right .ro__l { background: var(--green); color: #fff; box-shadow: none; }
/* a reply option's text is read after the answer: muted, but not as far as a plain choice */
.ro__btn.qopt--mute { opacity: 0.7; }
/* the struck-through line is the response, not its letter */
.ro__btn.qopt--wrong { text-decoration: none; }
.ro__btn.qopt--wrong .ro__en { text-decoration: line-through; text-decoration-thickness: 1px; }
.ro__body { grid-column: 1 / -1; padding: 0 var(--sp-2) var(--sp-2) calc(var(--sp-4) + 26px + var(--sp-3)); }

/* ---- done ---- */
.res { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); text-align: center; padding-top: var(--sp-6); }
.res__stars { margin: 4px 0; }
.res__title { font-family: var(--font-word); font-size: var(--step-2); }
.res__line { font-size: var(--step--1); color: var(--ink-2); }
.res__next { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; max-width: 34ch; text-wrap: balance; }
/* v8.0: the Chinese title on its own line — run on after the English, its last character was left alone on line 2 */
.res__zh { display: block; }
.res__next b { font-family: var(--font-word); color: var(--ink); }
.res__note { font-size: var(--step--1); color: var(--ink-3); line-height: 1.7; max-width: 34ch; }
</style>
