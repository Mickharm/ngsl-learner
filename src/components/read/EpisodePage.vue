<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { CAST } from '@/data/series'
import SERIES_INDEX from '@/data/series-index'
import EVIDENCE from '@/data/evidence'
import { faceOf } from '@/lib/covers'
import { linesOf, speakersOf, voiceOf, episodeAudio, episodeAfter, starsFor } from '@/lib/series'
import { prefetch, cancelPrefetch } from '@/lib/tts'
import { tapsHeld } from '@/lib/tapGuard'
import { curly, playlist, plainOf, sayingsAt, piecesOf, episodeQuestions } from '@/lib/reading'
import { useReadingPage } from '@/composables/useReadingPage'
import SessionHeader from '@/components/SessionHeader.vue'
import TappableText from '@/components/TappableText.vue'
import WordPopover from '@/components/WordPopover.vue'
import Cover from '@/components/ui/Cover.vue'
import QuestionDock from '@/components/ui/QuestionDock.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import AskPanel from './AskPanel.vue'
import PlayButton from './PlayButton.vue'
import ReadEnd from './ReadEnd.vue'
import ReadTools from './ReadTools.vue'
import SayingNote from './SayingNote.vue'

/**
 * An episode on one page (v9): a conversation. ▶ plays it through, each bubble appears with its English as it is
 * spoken and stays; its Chinese is behind 中, a tap on it says it again, an everyday saying is underlined where it is
 * said and has its note. After the last line the dock asks three questions about it and two replies.
 *
 * How far it has got is kept for the day: a reload goes on from the last bubble. Audio never holds the screen: a line
 * that cannot be played stands as long as it takes to read.
 */
const props = defineProps({
  ep: { type: Object, required: true },
  /** today's 讀, not one watched again from 課程 */
  phase: { type: Boolean, default: false },
  /** the day the screen was opened on */
  day: { type: String, required: true }
})
const router = useRouter()
const session = useSession()
const settings = useSettings()

const { ep, phase, day } = props
const key = `ep:${ep.id}`
const was = session.kept(key) || {}
const speakers = speakersOf(ep)
const voice = who => voiceOf(CAST, who)
const says = sayingsAt(ep)
const bubbles = linesOf(ep).map(l => {
  const at = `${l.page}:${l.i}`
  return { at, who: l.who, voice: voice(l.who), zh: l.zh, scene: l.page > 0 && l.i === 0, pieces: piecesOf(curly(l.en), says[at]) }
})
const lines = playlist(ep, { gap: 280, pageGap: 700, voice })
const questions = episodeQuestions(ep, EVIDENCE.series[ep.id])

/** bubbles on the page · the last one has been said, or everything was asked for at once */
const shown = ref(Math.min(was.n || 0, bubbles.length))
const all = ref(!!was.all || !!was.picks?.length)
if (all.value) shown.value = bubbles.length

const page = useReadingPage({
  src: 'series', lines, questions, picks: was.picks, at: was.at, whole: '.b', gloss: ep.gloss, plain: w => plainOf(w, ep.names, p => CAST[p].zh),
  onChange: save, onAnswer: count, onNext: q => { if (q.kind === 'reply' && settings.state.autoPlayAudio) hear() }, onEnd: finish
})
const { text, dock, open, over, away, back, touch, marks, proof, pick, next, onWord, once, play, say, halt, show, where, toPlace } = page
const { q, k, right, last, answered, score, picks, pick: picked } = page.ask
const { now, going, mute } = page.aloud
const { word, rect, loading, error, close } = page.card

function save () {
  if (!shown.value) return
  session.keep(key, { n: shown.value, all: all.value, picks: picks.value, at: where() }, day)
  if (phase) session.setPart('series', { done: shown.value + picks.value.length, total: bubbles.length + questions.length }, day)
}

/** Today's: from the day, or from 課程 while the day's is still to be watched. */
const isToday = () => !session.isDone('read') && (phase || (session.types.read?.type === 'series' && session.seriesToday?.id === ep.id))
/** A right answer is a point when it is given, once: watched again it is practice. */
function count (right) {
  if (isToday()) session.addRight(right ? 1 : 0, 1)
}

/* ---- playing it through ---- */
/** From the bubble it had got to; the page keeps the newest one near its lower edge, as a chat does. */
async function run (from) {
  const end = await play(lines, {
    from, place: all.value ? 0.25 : 0.86,
    onLine (l, i) { if (i >= shown.value) { shown.value = i + 1; save() } }
  })
  if (end && !all.value) { all.value = true; save() }
}
const toggle = once(() => (going.value === 'all' ? halt() : run(all.value ? page.startAt() : Math.max(0, shown.value - 1))))
/** The whole conversation at once: to read it instead. */
const showAll = once(() => {
  const first = !shown.value
  halt()
  shown.value = bubbles.length; all.value = true
  save()
  if (first) nextTick(() => text.value.scrollIntoView({ block: 'start', behavior: 'smooth' }))
})
/** the bubble that has just come: it rises into its place */
const fresh = i => going.value === 'all' && !all.value && i === shown.value - 1

const zhOn = ref(new Set())
function toggleZh (at) { const s = new Set(zhOn.value); s.has(at) ? s.delete(at) : s.add(at); zhOn.value = s }
/** Its speaker, or anywhere on the bubble that is not a word: once more. */
const sayAgain = once(at => (now.value === at && going.value !== 'all' ? halt() : say(at)))
const onBubble = (b, e) => { if (!e.target.closest('button, [data-saying]')) sayAgain(b.at) }

/* ---- the everyday sayings ---- */
const saying = ref(null)
const sayingRect = ref(null)
function openSaying (i, e) {
  if (tapsHeld()) return
  halt(); close()
  sayingRect.value = e.currentTarget.getBoundingClientRect()
  saying.value = ep.phrases[i]
}

/* ---- the questions ---- */
/** A reply's question: heard first, in writing when it cannot be played. */
const unheard = ref('')
function hear () { page.aloud.read([{ at: 'reply', en: q.value.say, voice: 'normal' }], { as: 'reply' }) }
watch(mute, m => { if (m && going.value === 'reply') unheard.value = q.value.ref })
const proofZh = computed(() => proof.value.map(at => bubbles.find(b => b.at === at).zh).join('　'))
const label = computed(() => (!all.value ? `${shown.value}／${bubbles.length}` : picks.value.length ? `第 ${k.value + 1} 題／${questions.length}` : `看完了？回答 ${questions.length} 題`))

/* ---- the result ---- */
const stars = ref(0)
const end = ref(null)
const after = computed(() => episodeAfter(SERIES_INDEX, ep.id))
const afterOpen = computed(() => session.seriesNewOpen || session.seriesLog[after.value?.id]?.stars >= 1)
function finish () {
  stars.value = starsFor(score.value, questions.length)
  session.noteSeriesFinish(ep.id, stars.value)
  session.keep(key, null, day)
  if (phase) session.markDone('series', day)
  nextTick(() => end.value?.$el.scrollIntoView({ block: 'center', behavior: 'smooth' }))
}
const goOn = once(() => router.push(phase ? session.nextRoute('series') : '/courses'))
const exit = () => router.push(phase ? '/' : '/courses')

const short = window.matchMedia?.('(max-height: 700px)').matches
onMounted(() => {
  const { lines: heard, rest } = episodeAudio(ep, CAST)
  prefetch([...heard, ...rest], { urgent: true })
  // two frames: the router has put the new page at its top by then
  if (shown.value) requestAnimationFrame(() => requestAnimationFrame(() => (all.value ? toPlace() : show([bubbles[shown.value - 1].at], { smooth: false }))))
})
onBeforeUnmount(cancelPrefetch)
</script>

<template>
  <div class="view" data-screen="series" :data-step="over ? 'result' : open ? 'ask' : shown ? 'play' : 'cover'" :data-episode="ep.id">
    <SessionHeader :title="`第 ${ep.ep} 集　${ep.title_zh}`" :exit-action="exit" />

    <main class="sheet">
      <header class="head">
        <Cover :id="ep.id" :size="short ? 104 : 136" />
        <h1 class="head__t">{{ curly(ep.title) }}</h1>
        <!-- it breaks between its clauses, not in the middle of a word -->
        <p class="head__s zh"><span v-for="(x, i) in ep.scene_zh.match(/[^，。；：？！]+[，。；：？！]*/g)" :key="i">{{ x }}</span></p>
        <ul v-if="!shown" class="cast" aria-label="這一集的人">
          <li v-for="who in speakers" :key="who" class="cast__p">
            <img v-if="faceOf(who)" class="face" :src="faceOf(who)" alt="" aria-hidden="true">
            <span class="who" :class="`who--${voice(who)}`">{{ who }}</span>
            <span class="cast__r zh">{{ CAST[who].zh }}</span>
          </li>
        </ul>
      </header>

      <div v-if="!shown" class="begin">
        <button class="btn btn--primary btn--block zh" type="button" data-act="start" @click="toggle">開始播放</button>
        <button class="btn btn--quiet btn--sm zh" type="button" data-act="show-all" @click="showAll">直接看對白</button>
        <button v-if="phase" class="btn btn--quiet btn--sm zh" type="button" data-act="next-station" @click="goOn">先去下一站</button>
      </div>

      <article v-else ref="text" class="talk" v-bind="touch">
        <template v-for="(b, i) in bubbles.slice(0, shown)" :key="b.at">
          <div v-if="b.scene" class="leaf" aria-hidden="true"><span /></div>
          <div class="b" :class="[`b--${b.voice}`, { 'b--me': b.who === 'Kai', 'b--on': now === b.at, 'b--new': fresh(i) }]">
            <div class="b__who">
              <img v-if="faceOf(b.who)" class="face" :src="faceOf(b.who)" alt="" aria-hidden="true">
              <span class="b__name">{{ b.who }}</span>
            </div>
            <div class="b__say" @click="onBubble(b, $event)">
              <p class="b__en">
                <span class="s" :class="marks(b.at)" :data-at="b.at" :data-evidence="proof.includes(b.at) ? '' : null"><template v-for="(x, n) in b.pieces" :key="n"><span
                  v-if="x.k >= 0" class="phrase" role="button" tabindex="0" data-saying @click="openSaying(x.k, $event)" @keydown.enter="openSaying(x.k, $event)"
                >{{ x.text }}</span><TappableText v-else inline :text="x.text" @word="onWord" /></template></span>
                <ReadTools class="b__tools" :on="now === b.at && going !== 'all'" :zh="zhOn.has(b.at)" what="這一句" @say="sayAgain(b.at)" @zh="toggleZh(b.at)" />
              </p>
              <p v-if="zhOn.has(b.at)" class="b__zh zh">{{ b.zh }}</p>
            </div>
          </div>
        </template>
      </article>

      <section v-if="all" class="says">
        <h2 class="says__h zh">這一集的說法</h2>
        <button v-for="(p, i) in ep.phrases" :key="p.en" class="says__p" type="button" data-saying @click="openSaying(i, $event)">
          <span class="says__en">{{ curly(p.en) }}</span><span class="says__zh zh">{{ p.zh }}</span><UiIcon name="chevR" tight />
        </button>
        <p v-if="ep.notes_zh" class="says__n zh">{{ ep.notes_zh }}</p>
      </section>

      <ReadEnd v-if="over" ref="end" :stars="stars" :right="score" :total="questions.length" :station="phase" :go="phase ? session.nextName : '返回'" @go="goOn">
        <!-- one new episode a calendar day (v8.0) -->
        <p v-if="after" class="after zh">{{ afterOpen ? '下一集' : '下一集明天開放' }}<b>{{ curly(after.title) }}</b>{{ after.title_zh }}</p>
        <p v-else class="after zh">這一批看完了，下一批在路上</p>
      </ReadEnd>
      <button v-else-if="phase && all" class="btn btn--quiet btn--sm skip zh" type="button" data-act="next-station" @click="goOn">先去下一站</button>

      <QuestionDock v-if="shown && !over" ref="dock" v-model:open="open" :idle="!all" :label="label" :title="`第 ${k + 1} 題／${questions.length}`">
        <template #lead><PlayButton :on="going === 'all'" @click="toggle" /></template>
        <template v-if="!all" #trail><button class="btn btn--quiet btn--sm zh" type="button" data-act="show-all" @click="showAll">全部顯示</button></template>
        <AskPanel
          :q="q" :pick="picked" :right="right" :last="last" :proof="answered ? proofZh : ''" :sounding="going === 'reply'" :mute="unheard === q.ref"
          @pick="pick" @next="next" @say="hear"
        />
      </QuestionDock>
      <div v-else class="hem" />
    </main>

    <p v-if="mute && going !== 'reply'" class="btn btn--sm away zh" role="status" :style="{ bottom: `${(dock?.height || 0) + 12}px` }">這一句沒有播出來</p>
    <button v-else-if="away && !over" class="btn btn--sm away zh" type="button" data-act="back-to-line" :style="{ bottom: `${(dock?.height || 0) + 12}px` }" @click="back(all ? 0.25 : 0.86)">{{ all ? '回到正在播的地方' : '回到最新一句' }}</button>
    <WordPopover :word="word" :rect="rect" :loading="loading" :error="error" @close="close" />
    <SayingNote :saying="saying" :rect="sayingRect" @close="saying = null" />
  </div>
</template>

<style scoped src="./reading.css"></style>
<style scoped>
.head { display: flex; flex-direction: column; align-items: center; gap: 6px; padding-top: var(--sp-2); text-align: center; }
.head .cover { margin-bottom: var(--sp-3); }
.head__t { font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; line-height: 1.2; text-wrap: balance; }
.head__s { font-size: var(--step--1); color: var(--ink-2); line-height: 1.65; max-width: 22em; }
.head__s span { display: inline-block; }
.cast { display: flex; justify-content: center; align-items: flex-start; gap: 14px; margin-top: var(--sp-4); }
.cast__p { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.cast__r { font-size: var(--step--2); color: var(--ink-2); }
/* a portrait: 31×35 art pixels at 1.5 pt */
.face { width: 46.5px; height: 52.5px; image-rendering: crisp-edges; image-rendering: pixelated; }
.begin { display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); }

/* the people: one colour each, in the name and as the edge of what they say. What they say stands on plain paper: the
   right and the wrong answer in the dock under it are green and red */
.who { padding: 1px 10px; border-radius: 999px; font-size: var(--step--1); font-weight: 700; line-height: 1.6; }
.who--second, .b--second { --who: var(--pen); --tint: var(--pen-wash); --edge: rgba(91, 123, 168, 0.42); }
.who--normal, .b--normal { --who: var(--jade); --tint: var(--jade-wash); --edge: var(--jade-edge); }
.who--third, .b--third { --who: var(--amber); --tint: var(--amber-wash); --edge: var(--amber-edge); }
.who--fourth, .b--fourth { --who: #8A4A52; --tint: rgba(213, 138, 144, 0.2); --edge: rgba(177, 105, 112, 0.42); }
.who { color: var(--who); background: var(--tint); }

.talk { display: flex; flex-direction: column; gap: 14px; scroll-margin-top: 84px; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.b { display: grid; grid-template-columns: 47px 1fr; gap: 10px; align-items: start; }
.b--new { animation: rise 0.36s cubic-bezier(0.2, 0.9, 0.3, 1) both; }
@keyframes rise { from { opacity: 0; transform: translateY(12px); } }
.b__who { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.b__name { font-size: var(--step--2); font-weight: 700; color: var(--who); }
.b__say { justify-self: start; min-width: 0; margin-top: 4px; padding: 9px 14px 8px; border-radius: 6px 18px 18px; background: #FFFDF8; box-shadow: inset 0 0 0 1px var(--edge), 0 6px 14px -12px rgba(58, 46, 38, 0.45); transition: box-shadow 0.2s; }
/* Kai speaks from the right */
.b--me { grid-template-columns: 1fr 47px; }
.b--me .b__who { grid-column: 2; grid-row: 1; }
.b--me .b__say { grid-column: 1; grid-row: 1; justify-self: end; border-radius: 18px 6px 18px 18px; }
.b--on .b__say { box-shadow: 0 0 0 1.5px var(--who); }
.b__en { font-family: var(--font-word); font-size: 1.0625rem; line-height: 1.6; text-wrap: pretty; }
.b__en::after { content: ''; display: block; clear: both; }
.b__tools { float: right; margin: -1px -8px -4px 8px; }
.b__zh { margin-top: 4px; padding-top: 6px; border-top: 0.5px solid var(--rule); font-size: 0.9375rem; line-height: 1.65; color: var(--ink-2); }
/* the ring says it is being spoken; the words stay as they are */
.b .s--now { --band: transparent; }
.b .s--now.s--proof { --band: var(--hl-yellow); }
.phrase { text-decoration: underline 1.5px var(--gold); text-underline-offset: 4px; cursor: pointer; }

.leaf { display: flex; align-items: center; gap: var(--sp-3); margin: 6px 0; }
.leaf::before, .leaf::after { content: ''; flex: 1; height: 0.5px; background: var(--rule-strong); }
.leaf span { width: 19.5px; height: 19.5px; background: url('@/assets/art/objects/gold-maple-13.png') center / contain no-repeat; image-rendering: crisp-edges; image-rendering: pixelated; }

.says { display: flex; flex-direction: column; padding-top: var(--sp-4); border-top: 0.5px solid var(--rule-strong); }
.says__h { font-size: var(--step-0); font-weight: 700; margin-bottom: 4px; }
.says__p { display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: var(--sp-3); min-height: 56px; padding: 8px 0; text-align: left; border-bottom: 0.5px solid var(--rule); }
.says__en { font-family: var(--font-word); font-size: 1.0625rem; font-weight: 700; line-height: 1.35; }
.says__zh { grid-row: 2; font-size: var(--step--1); color: var(--ink-2); line-height: 1.5; }
.says__p .uii { grid-column: 2; grid-row: 1 / 3; color: var(--ink-3); }
.says__n { margin-top: var(--sp-3); font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; }

.after { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; }
.after b { display: block; font-family: var(--font-word); font-size: var(--step-0); color: var(--ink); }
.hem { height: calc(env(safe-area-inset-bottom) + var(--sp-5)); }
</style>
