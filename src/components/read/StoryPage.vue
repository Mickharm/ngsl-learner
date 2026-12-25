<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '@/stores/session'
import { useWords } from '@/stores/words'
import EVIDENCE from '@/data/evidence'
import { coverOf } from '@/lib/covers'
import { starsFor } from '@/lib/series'
import { prefetch, cancelPrefetch } from '@/lib/tts'
import { curly, paragraphsOf, playlist, plainOf, storyQuestions } from '@/lib/reading'
import { useReadingPage } from '@/composables/useReadingPage'
import SessionHeader from '@/components/SessionHeader.vue'
import TappableText from '@/components/TappableText.vue'
import WordPopover from '@/components/WordPopover.vue'
import Cover from '@/components/ui/Cover.vue'
import QuestionDock from '@/components/ui/QuestionDock.vue'
import AskPanel from './AskPanel.vue'
import PlayButton from './PlayButton.vue'
import ReadEnd from './ReadEnd.vue'
import ReadTools from './ReadTools.vue'

/**
 * A story on one page (v9): the whole text, and under it a dock with three questions and a sentence to find, so that
 * nothing has to be remembered from a page that is gone. A word opens its card, a sentence held is read aloud; each
 * block has its speaker and its Chinese, ▶ in the dock reads the whole story. Where the reader was and what was
 * answered is kept for the day.
 */
const props = defineProps({
  story: { type: Object, required: true },
  /** today's 讀, not a visit to the shelf */
  phase: { type: Boolean, default: false },
  /** the day the screen was opened on */
  day: { type: String, required: true },
  /** how often it was finished before */
  turn: { type: Number, default: 0 }
})
const emit = defineEmits(['finish'])
const router = useRouter()
const session = useSession()
const words = useWords()

const { story, phase, day } = props
const key = `story:${story.id}`
const was = session.kept(key) || {}
const blocks = story.pages.map((p, k) => paragraphsOf(p.lines, k))
const lines = playlist(story)
const questions = storyQuestions(story, EVIDENCE.stories[story.id], props.turn)

const page = useReadingPage({
  src: 'story', lines, questions, picks: was.picks, at: was.at, gloss: story.gloss, plain: w => plainOf(w, story.names),
  onChange: save, onAnswer: count, onNext: q => { if (q.kind === 'find') foldZh() }, onEnd: finish
})
const { text, dock, open, over, away, back, touch, marks, finding, proof, chosen, pick, next, onWord, once, play, halt, where, toPlace, free, boxOf } = page
const { q, k, right, last, answered, score, picks, pick: picked } = page.ask
const { going, mute } = page.aloud
const { word, rect, loading, error, close } = page.card

const zhOn = ref(new Set())
function toggleZh (b) { const s = new Set(zhOn.value); s.has(b) ? s.delete(b) : s.add(b); zhOn.value = s }
/** The sentence to find is told in Chinese: the text's own Chinese would give it away. The line at the top of the screen stays there. */
function foldZh () {
  if (!zhOn.value.size) return
  const l = lines.find(l => boxOf([l.at])?.top >= free().from - 8)
  const y = l && boxOf([l.at]).top
  zhOn.value = new Set()
  if (l) nextTick(() => window.scrollBy(0, boxOf([l.at]).top - y))
}
const playAll = once(() => (going.value === 'all' ? halt() : play(lines, { from: page.startAt() })))
const playBlock = once(b => (going.value === `block ${b}` ? halt() : play(lines.filter(l => l.at.startsWith(`${b}:`)), { as: `block ${b}` })))

const zhAt = at => { const [p, i] = at.split(':'); return story.pages[p].lines[i].zh }
/** The marked sentence in Chinese. (Not for `find`: the question is that already.) */
const proofZh = computed(() => (q.value.kind === 'find' ? '' : proof.value.map(zhAt).join('　')))
const label = computed(() => (picks.value.length ? `第 ${k.value + 1} 題／${questions.length}` : `讀完了？回答 ${questions.length} 題`))

function save () {
  session.keep(key, { picks: picks.value, at: where() }, day)
  if (phase) session.setPart('story', { done: picks.value.length, total: questions.length }, day)
}
/** A right answer is a point when it is given, once: the day's story read again, or one from the shelf, is practice. */
function count (right) {
  if (phase && !session.isDone('read')) session.addRight(right ? 1 : 0, 1)
}
onMounted(() => {
  prefetch(lines.map(l => l.en), { urgent: true })
  // two frames: the router has put the new page at its top by then
  requestAnimationFrame(() => requestAnimationFrame(toPlace))
})
onBeforeUnmount(cancelPrefetch)

/* ---- the result ---- */
const stars = ref(0)
const end = ref(null)
const fiveWords = computed(() => story.words.map(w => ({ w, id: words.lookup(w) })))
function finish () {
  stars.value = starsFor(score.value, questions.length)
  emit('finish', stars.value)
  session.keep(key, null, day)
  if (phase) session.markDone('story', day)
  nextTick(() => end.value?.$el.scrollIntoView({ block: 'center', behavior: 'smooth' }))
}
const goOn = once(() => router.push(phase ? session.nextRoute('story') : '/story'))
const exit = () => router.push(phase ? '/' : '/story')
</script>

<template>
  <div class="view" data-screen="story" :data-step="over ? 'result' : open ? 'ask' : 'read'" :data-story="story.id">
    <SessionHeader :title="story.title_zh" :exit-action="exit" />

    <main class="sheet">
      <header class="head">
        <Cover v-if="coverOf(story.id)" :id="story.id" :size="124" />
        <h1 class="head__t">{{ curly(story.title) }}</h1>
        <p class="head__h zh">點一個字看意思，長按一句聽這句</p>
      </header>

      <article ref="text" class="text" v-bind="touch">
        <section v-for="(paras, b) in blocks" :key="b" class="blk">
          <p v-for="(para, i) in paras" :key="i" class="para">
            <template v-for="(s, n) in para" :key="n">{{ n ? ' ' : '' }}<span class="s" :class="marks(s.at)" :data-at="s.at" :data-evidence="proof.includes(s.at) ? '' : null"><TappableText inline :text="s.en" @word="onWord" /></span></template>
            <ReadTools v-if="i === paras.length - 1" class="blk__tools" :on="going === `block ${b}`" :zh="zhOn.has(b)" :has-zh="!finding" @say="playBlock(b)" @zh="toggleZh(b)" />
          </p>
          <div v-if="zhOn.has(b)" class="blk__zh zh"><p v-for="(para, i) in paras" :key="i">{{ para.map(s => s.zh).join('') }}</p></div>
        </section>
      </article>

      <ReadEnd v-if="over" ref="end" :stars="stars" :right="score" :total="questions.length" :station="phase" :go="phase ? session.nextName : '回故事屋'" @go="goOn">
        <p class="five zh">這篇的五個字</p>
        <p class="five__w"><button v-for="x in fiveWords" :key="x.w" class="five__b" type="button" @click="onWord({ id: x.id, surface: x.w, rect: $event.currentTarget.getBoundingClientRect() })">{{ x.w }}</button></p>
      </ReadEnd>
      <button v-else-if="phase" class="btn btn--quiet btn--sm skip zh" type="button" data-act="next-station" @click="goOn">先去下一站</button>

      <QuestionDock v-if="!over" ref="dock" v-model:open="open" :label="label" :title="`第 ${k + 1} 題／${questions.length}`">
        <template #lead><PlayButton :on="going === 'all'" @click="playAll" /></template>
        <AskPanel :q="q" :pick="picked" :right="right" :last="last" :chosen="chosen" :proof="answered ? proofZh : ''" @pick="pick" @next="next" />
      </QuestionDock>
      <div v-else class="hem" />
    </main>

    <p v-if="mute" class="btn btn--sm away zh" role="status" :style="{ bottom: `${(dock?.height || 0) + 12}px` }">這一句沒有播出來</p>
    <button v-else-if="away && !over" class="btn btn--sm away zh" type="button" data-act="back-to-line" :style="{ bottom: `${(dock?.height || 0) + 12}px` }" @click="back()">回到正在讀的地方</button>
    <WordPopover :word="word" :rect="rect" :loading="loading" :error="error" @close="close" />
  </div>
</template>

<style scoped src="./reading.css"></style>
<style scoped>
.head { display: flex; flex-direction: column; align-items: center; gap: 6px; padding-top: var(--sp-2); text-align: center; }
.head .cover { margin-bottom: var(--sp-3); }
.head__t { font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; line-height: 1.2; text-wrap: balance; }
.head__h { font-size: 0.8125rem; color: var(--ink-3); }

.text { display: flex; flex-direction: column; gap: 22px; font-family: var(--font-word); font-size: 1.125rem; line-height: 1.7; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.blk { display: flex; flex-direction: column; gap: 10px; }
.para { text-wrap: pretty; }
/* at the end of the block's last line, or on a line of its own when that is full */
.blk__tools { float: right; margin: 1px -6px -12px 10px; }
.para::after { content: ''; display: block; clear: both; }
.blk__zh { display: flex; flex-direction: column; gap: 6px; padding: 2px 0 4px 12px; border-left: 2px solid var(--rule); font-size: 0.9375rem; line-height: 1.75; color: var(--ink-2); }

.five { margin-top: var(--sp-2); font-size: var(--step--1); color: var(--ink-2); }
.five__w { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 18px; }
.five__b { min-height: 40px; font-family: var(--font-word); font-size: 1.125rem; font-weight: 700; text-decoration: underline 1px var(--gold); text-underline-offset: 5px; }
.hem { height: calc(env(safe-area-inset-bottom) + var(--sp-5)); }
</style>
