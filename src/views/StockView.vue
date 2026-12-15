<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import AudioButton from '@/components/AudioButton.vue'
import { taskFor, judge } from '@/lib/tasks'
import { inPile, stockVerdict } from '@/lib/inventory'
import { STOCK_MINUTES } from '@/lib/minutes'
import { speak, stopSpeaking, prefetch } from '@/lib/tts'
import { sfx, buzz } from '@/lib/sfx'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'

/**
 * 盤點 (v7.3.1) — taking stock of the words that have waited more than a
 * fortnight for a review: the first period of a class day whose plan has one
 * (session.fixStock). What the pile is, and why it is asked this way and not
 * reviewed, is at the head of lib/inventory.js; this is the screen.
 *
 * One word at a time: the word, four meanings, 不認得. It is meant to take
 * three to four seconds a word, so nothing else is on the screen and a right
 * answer moves on by itself. A wrong one (or 不認得) is taught on the spot and
 * goes back to the review, which asks it within days.
 *
 * Nothing here goes through progress.gradeCard — see progress.stockAnswer.
 */

const words = useWords()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const router = useRouter()

// the day this sitting belongs to: finished after midnight, it is not the new day's
const openedOn = todayKey()
/** How long the chosen meaning stays green before the next word. */
const RIGHT_MS = 250
/** Waiting for the learner's cards this long, the screen offers a way on (see `begin`). */
const WAIT_HINT_MS = 12000

const stage = ref('wait')         // wait | intro | run | result
const batch = ref([])             // word ids, fixed when the screen opens (and again by 再盤一批)
const index = ref(0)
const item = ref(null)            // the word on screen: { id, word, task }
const picked = ref(null)
const verdict = ref(null)         // null until answered, then pass | slow | miss
const tally = ref({ pass: 0, slow: 0, miss: 0 })
const again = ref(false)          // the day's count was done before this batch: it is one more
const left0 = ref(0)              // the pile when the batch was fixed
const waitedLong = ref(false)     // the cards have been on their way for WAIT_HINT_MS
const nextBtn = ref(null)
let pool = []                     // words the wrong meanings are drawn from, as they were when the batch was fixed
let shownAt = 0
let timer = null
let hintTimer = null

const answered = computed(() => tally.value.pass + tally.value.slow + tally.value.miss)
const minutes = computed(() => Math.max(1, Math.round(batch.value.length * STOCK_MINUTES)))
const left = computed(() => session.stockPile.length)
/** One sentence for the word that was missed: its first. */
const example = computed(() => item.value?.word.examples?.find(e => e?.en) || null)

/** Fix a batch: the first `n` of the pile (weakest memory first — what is gone is found early). */
function take (n) {
  const pile = session.stockPile
  left0.value = pile.length
  batch.value = pile.slice(0, n).map(c => c.wordId)
  index.value = 0
  item.value = null
}

/**
 * Put the next word of the batch on the screen, from position `from`. A word
 * without data is passed over silently, and so is a card that has left the
 * pile since the batch was fixed (answered on another device meanwhile).
 */
function show (from) {
  for (let i = from; i < batch.value.length; i++) {
    const id = batch.value[i]
    const word = words.get(id)
    if (!word?.meanings?.length || !inPile(progress.cardOf(id), progress.now, progress.placedAt)) continue
    // no sentence: the bare word and four meanings — the quickest thing that tells "still there" from "gone"
    const task = taskFor({ word: { ...word, examples: [] }, mode: 'meaning', pool, forms: words.forms, frames: words.frames, seed: id })
    if (!task.options || task.options.length < 2) continue
    index.value = i
    picked.value = null
    verdict.value = null
    item.value = { id, word, task }
    shownAt = Date.now()
    // its sound, for the speaker and for the reveal after a miss; the next ones too, so none of them waits
    prefetch([word.headword, ...batch.value.slice(i + 1, i + 4).map(x => words.get(x)?.headword).filter(Boolean)])
    if (window.scrollY > 0) window.scrollTo(0, 0)
    return
  }
  finish()
}

/**
 * Bring up the word at position `i` (or the next one that can be asked). What
 * was under the finger is something else now — 開始 or 下一個 gives way to four
 * meanings and 不認得 (開始 sits right over the lower two) — so taps are not
 * taken for a moment, the same moment as everywhere in the app: the second
 * tap of a double tap, however slow, must not answer a word nobody has read.
 */
function go (i) {
  clearTimeout(timer)
  stopSpeaking()
  holdTaps()
  show(i)
}

function start () {
  if (tapsHeld()) return
  pool = words.getMany([...progress.cards.keys()]).filter(w => w.enriched && w.meanings.length)
  stage.value = 'run'
  go(0)
}

/** @param {object} v  judge()'s verdict on the answer */
function settle (v) {
  const it = item.value
  const ms = Date.now() - shownAt
  const how = stockVerdict({ correct: v.correct, unknown: v.unknown, ms })
  const card = progress.stockAnswer(it.id, how, {
    pileSize: left0.value, reviewCap: settings.state.reviewCap,
    unknown: v.unknown, given: v.given, other: v.givenId, ms
  })
  // nothing was written (the card left the pile while the word was on the screen): nothing to count or to teach
  if (!card) return go(index.value + 1)
  verdict.value = how
  tally.value = { ...tally.value, [how]: tally.value[how] + 1 }
  session.addStock(1, openedOn)

  if (how !== 'miss') {
    sfx('good')
    timer = setTimeout(() => go(index.value + 1), RIGHT_MS)
    return
  }
  // 下一個 comes up where 不認得 was: the second tap of a double tap must not press it
  holdTaps()
  sfx(v.unknown ? 'soft' : 'bad')
  if (!v.unknown) buzz(40)
  // always, whatever 自動播放 says: this is the moment the word is taught
  speak(it.word.headword, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
  // on a short screen the button may be under the fold
  nextTick(() => nextBtn.value?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }))
}

function pick (i) {
  if (stage.value !== 'run' || !item.value || verdict.value || tapsHeld()) return
  picked.value = i
  settle(judge(item.value.task, { optionIndex: i }))
}
function dontKnow () {
  if (stage.value !== 'run' || !item.value || verdict.value || tapsHeld()) return
  settle(judge(item.value.task, { unknown: true }))
}

function next () {
  if (verdict.value !== 'miss' || tapsHeld()) return
  go(index.value + 1)
}

function finish () {
  item.value = null
  // every word of the batch was passed over (no data, or all of them answered elsewhere): no result to show
  if (!answered.value) return leave()
  stage.value = 'result'
  session.markDone('stock', openedOn)
}

/** Nothing (more) to do here: tick the period if it is on today's timetable, and go on. */
function leave () {
  if (!session.runsToday('stock')) return router.replace('/')
  session.markDone('stock', openedOn)
  router.replace(session.nextRoute('stock'))
}

function goNext () {
  if (tapsHeld()) return
  router.push(session.nextRoute('stock'))
}
/** 今天先跳過: the period is done for today; the pile waits. Reopened after the day's count, there is nothing to put off. */
function skipToday () {
  if (tapsHeld()) return
  if (again.value) return router.push('/')
  session.markDone('stock', openedOn)
  router.push(session.nextRoute('stock'))
}
/** 再盤一批: the day's count once more, off the pile as it is now. */
function oneMore () {
  if (tapsHeld() || !session.stockMore) return
  again.value = true
  tally.value = { pass: 0, slow: 0, miss: 0 }   // the result is this batch's, as the header's count is
  take(session.stockMore)
  start()
}

/**
 * 今天先跳過盤點, offered while the cards are still on their way: the period is
 * done for today and the day goes on (the review runs from the copy of the
 * cards on the device). Where to: the next period — or, with the day's plan
 * not fixed yet and this period not on the list, the first one not done.
 */
function skipWaiting () {
  if (tapsHeld()) return
  session.markDone('stock', openedOn)
  if (session.runsToday('stock')) return router.push(session.nextRoute('stock'))
  const first = session.examDay ? null : session.todayPhases.find(p => !session.isDone(p.key))
  router.push(first ? first.route : '/')
}

/**
 * The batch is the pile as it stands when the screen opens, less what was
 * answered today: reopened half-way, it goes on with the rest.
 *
 * "No pile" ends the period — but only when it is read from loaded cards.
 * App.vue holds every lesson until the learner's data is in; this is the
 * second lock on the same door (v7.0.5: a period that found nothing to do in a
 * store not yet loaded ticked itself off). The dictionary is waited for by
 * DataGate, so a word "without data" is one the dictionary really lacks.
 *
 * It never runs on a deck that is not loaded — but a network that neither
 * answers nor fails must not hold the day behind this period either: after
 * WAIT_HINT_MS of waiting here (App.vue has waited as long already) the screen
 * says so and offers 今天先跳過盤點.
 */
let waitLoaded = null
function begin () {
  if (!progress.loaded) {
    if (!waitLoaded) {
      hintTimer = setTimeout(() => { waitedLong.value = true }, WAIT_HINT_MS)
      waitLoaded = watch(() => progress.loaded, v => {
        if (!v) return
        waitLoaded?.(); waitLoaded = null
        begin()
      })
    }
    return
  }
  clearTimeout(hintTimer)
  // the day's plan is fixed on the first look at the loaded pile; that may be this one
  session.fixStock()
  // not a period today (an exam day, no pile this morning): this screen was reached by an old link
  if (!session.runsToday('stock')) return leave()
  // the day's count; once that is done, the screen opened again is one more batch
  again.value = session.stockToday === 0
  // The day's count is answered but the period was left before its result (on the last word's reveal, or in
  // the quarter second a right answer stays green): it is done. Otherwise it stays 現在 on the home screen,
  // 回首頁 below leaves it so, and only a whole extra batch could tick it.
  if (again.value) session.markDone('stock', openedOn)
  const n = session.stockToday || session.stockMore
  if (!n) return leave()
  take(n)
  stage.value = 'intro'
}

onMounted(() => {
  session.startClock()
  begin()
})
onUnmounted(() => {
  clearTimeout(timer)
  clearTimeout(hintTimer)
  waitLoaded?.()
  session.stopClock()
  stopSpeaking()
})
</script>

<template>
  <div class="view">
    <SessionHeader
      title="盤點"
      :current="stage === 'run' ? index + 1 : stage === 'result' ? batch.length : 0"
      :total="batch.length"
      exit-to="/"
    />

    <!-- still loading: an empty store is not an empty pile. After a while, a way on (see begin) -->
    <main v-if="stage === 'wait'" class="shell stk">
      <div class="stk__intro" aria-busy="true">
        <div class="stk__dots" aria-hidden="true"><span /><span /><span /></div>
        <p class="stk__desc zh" role="status">{{ waitedLong ? '資料還在載入。' : '正在載入你的進度' }}</p>
      </div>
      <button v-if="waitedLong" class="btn btn--ghost btn--block zh stk__wait" @click="skipWaiting">今天先跳過盤點</button>
    </main>

    <DataGate v-else :ids="batch">
      <main class="shell stk">
        <!-- intro -->
        <template v-if="stage === 'intro'">
          <div class="stk__intro">
            <div class="stk__mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3.5 7.5h17v4h-17z" /><path d="M5 11.5V19h14v-7.5" /><path d="M10 15h4" />
              </svg>
            </div>
            <h1 class="stk__title zh">盤點</h1>
            <p class="stk__desc zh">
              這些是超過兩星期沒輪到複習的字（現在有 <span class="stk__nb"><b class="num">{{ left0 }}</b> 個</span>）。看到字，選出意思就好——認得的往後排一個月左右或更久，不認得的排回複習。
              <strong>{{ again ? '再盤' : '今天' }} <span class="num">{{ batch.length }}</span> 個，大約 <span class="num">{{ minutes }}</span> 分鐘。</strong>
            </p>
          </div>
          <button class="btn btn--primary btn--block zh" @click="start">開始</button>
          <button class="btn btn--quiet btn--sm zh stk__skip" @click="skipToday">{{ again ? '回首頁' : '今天先跳過' }}</button>
        </template>

        <!-- one word -->
        <template v-else-if="stage === 'run' && item">
          <div class="stk__prompt card">
            <p class="stk__word" :class="{ 'stk__word--long': item.word.headword.length > 11 }">{{ item.word.headword }}</p>
            <AudioButton :key="item.id" :text="item.word.headword" size="md" />
          </div>

          <div class="stk__grid">
            <button
              v-for="(o, i) in item.task.options" :key="o.id"
              class="opt"
              :class="{
                'opt--right': verdict && o.correct,
                'opt--wrong': verdict && picked === i && !o.correct,
                'opt--mute': verdict && picked !== i && !o.correct
              }"
              :disabled="!!verdict"
              @click="pick(i)"
            >
              <span class="opt__zh zh">{{ o.zh }}</span>
            </button>
          </div>

          <!-- a miss is taught where it happened: the word above, what it means, one sentence -->
          <template v-if="verdict === 'miss'">
            <div class="stk__reveal card" role="status">
              <p class="stk__means">
                <span v-for="(m, i) in item.word.meanings" :key="i" class="stk__m"><span class="stk__pos">{{ m.pos }}</span><span class="zh">{{ m.zh }}</span></span>
              </p>
              <p v-if="example" class="stk__ex">
                <span>{{ example.en }}</span>
                <AudioButton :text="example.en" size="sm" />
                <span v-if="example.zh" class="stk__exzh zh">{{ example.zh }}</span>
              </p>
            </div>
            <button ref="nextBtn" class="btn btn--primary btn--block zh stk__next" @click="next">下一個</button>
          </template>
          <!-- stays as it is while a right answer shows green: nothing moves under the finger -->
          <button v-else class="btn btn--ghost btn--block zh stk__idk" @click="dontKnow">不認得</button>
        </template>

        <!-- result -->
        <template v-else-if="stage === 'result'">
          <div class="stk__res">
            <h2 class="stk__title kai">盤點了 <span class="num">{{ answered }}</span> 個</h2>
            <div class="stk__cells">
              <div class="sum__cell"><b class="num stk__n--pass">{{ tally.pass }}</b><span class="zh">認得</span></div>
              <div class="sum__cell"><b class="num">{{ tally.slow }}</b><span class="zh">有點慢</span></div>
              <div class="sum__cell"><b class="num stk__n--miss">{{ tally.miss }}</b><span class="zh">不認得</span></div>
            </div>
            <!-- two things, a line each: where the missed words went, and what still waits -->
            <p class="stk__note zh">
              <span v-if="tally.miss" class="stk__line">不認得的已經排回複習，通常幾天內會問到。</span>
              <span v-if="left" class="stk__line">還有 <b class="num">{{ left }}</b> 個等著盤點。</span>
              <span v-else class="stk__line">今天沒有要盤點的字了。</span>
            </p>
          </div>
          <button class="btn btn--primary btn--block zh" @click="goNext">下一關</button>
          <button v-if="session.stockMore" class="btn btn--quiet btn--block zh" @click="oneMore">再盤一批</button>
        </template>
      </main>
    </DataGate>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.stk {
  display: flex; flex-direction: column; gap: var(--sp-4);
  padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6));
}

.stk__intro { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); text-align: center; padding: var(--sp-6) 0 var(--sp-2); }
.stk__mark { width: 64px; height: 64px; display: grid; place-items: center; border-radius: 50%; background: var(--pen-wash); color: var(--pen); }
.stk__mark svg { width: 32px; height: 32px; }
.stk__title { font-size: var(--step-2); font-weight: 800; }
.stk__desc { font-size: var(--step--1); color: var(--ink-2); line-height: 1.8; max-width: 34ch; }
.stk__desc strong { display: block; margin-top: var(--sp-2); color: var(--ink); }
.stk__desc b { color: var(--ink); }
.stk__skip { align-self: center; }
.stk__dots { display: flex; gap: 6px; }
.stk__dots span { width: 8px; height: 8px; border-radius: 50%; background: var(--jade); animation: stk-bounce 1.1s ease-in-out infinite; }
.stk__dots span:nth-child(2) { animation-delay: 0.14s; }
.stk__dots span:nth-child(3) { animation-delay: 0.28s; }
@keyframes stk-bounce { 0%, 70%, 100% { transform: translateY(0); opacity: 0.4; } 35% { transform: translateY(-7px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .stk__dots span { animation: none; opacity: 0.7; } }

/* the word: one line at a fixed height, so the four meanings are in the same place for every word */
.stk__prompt {
  height: 148px; padding: var(--sp-4);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3);
  text-align: center;
}
.stk__word { font-family: var(--font-word); font-size: var(--step-5); font-weight: 700; line-height: 1.1; white-space: nowrap; max-width: 100%; }
.stk__word--long { font-size: var(--step-4); }

.stk__grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.opt { min-height: 92px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: var(--sp-2) var(--sp-3); }
.opt__zh { font-size: var(--step-0); font-weight: 600; text-align: center; line-height: 1.35; }
.stk__idk { min-height: 56px; color: var(--ink-2); }

.stk__reveal { padding: var(--sp-4); display: flex; flex-direction: column; gap: var(--sp-3); }
.stk__means { display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: var(--step-1); line-height: 1.45; }
.stk__m { display: inline-flex; align-items: baseline; }
.stk__pos { font-family: var(--font-word); font-size: 0.72em; color: var(--ink-3); margin-right: 6px; }
.stk__ex { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.55; background: var(--surface-2); border-radius: var(--r-inset); padding: 10px 12px; }
.stk__ex .audio { display: inline-grid; vertical-align: middle; margin-left: 6px; }
.stk__exzh { display: block; font-size: var(--step--1); color: var(--ink-3); }
.stk__next { min-height: 56px; }

.stk__res { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); padding: var(--sp-6) 0 var(--sp-4); text-align: center; }
.stk__cells { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-2); width: 100%; margin-top: var(--sp-2); }
.sum__cell { padding: var(--sp-3) var(--sp-2); display: flex; flex-direction: column; gap: 2px; font-size: var(--step--2); color: var(--ink-3); }
.sum__cell b { font-size: var(--step-2); color: var(--ink); }
.sum__cell .stk__n--pass { color: var(--jade); }
.sum__cell .stk__n--miss { color: var(--rose); }
.stk__note { font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; max-width: 34ch; }
.stk__note b { color: var(--ink); }
.stk__line { display: block; }
/* a number and its measure word stay on one line */
.stk__nb { white-space: nowrap; }
</style>
