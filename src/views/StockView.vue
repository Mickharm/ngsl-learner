<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import AudioButton from '@/components/AudioButton.vue'
import PenMark from '@/components/ui/PenMark.vue'
import PixelIcon from '@/components/ui/PixelIcon.vue'
import { inPile, groupVerdict } from '@/lib/inventory'
import { stockScreens } from '@/lib/stockScreen'
import { STOCK_MINUTES } from '@/lib/minutes'
import { speak, stopSpeaking, prefetch } from '@/lib/tts'
import { sfx, buzz } from '@/lib/sfx'
import { holdTaps, tapsHeld, HOLD_MS } from '@/lib/tapGuard'

/**
 * 盤點 (v7.3.1) — taking stock of the words that have waited more than a
 * fortnight for a review: the first period of a class day whose plan has one
 * (session.fixStock). What the pile is, and why it is asked this way and not
 * reviewed, is at the head of lib/inventory.js; this is the screen.
 *
 * v7.4.1 — five words a screen (lib/stockScreen.js builds them). The five are
 * listed one under another, the first one not yet answered is the current
 * one, and seven meanings are below them, two of which belong to none. A tap
 * on a meaning answers the current word, judged at once: right, a quiet tick
 * and the meaning is dimmed (it stays, and can still be tapped — for another
 * word that is wrong); wrong, a red mark. Every word has its own 不認得. When
 * all five are answered the missed ones are taught (their meanings, a
 * sentence, each said once) and one tap goes on; with none missed the next
 * screen comes by itself. No "slow" (inventory.js groupVerdict).
 *
 * v8 — the look of the rest of v8, nothing else: the period's lesson icon (the
 * drawer of index cards) on a washi disc, the words on a washi card, the marks
 * the red brush circle and cross, 不認得 and 再盤一批 clear-glass pills, 下一組
 * lacquer.
 *
 * The batch and its answers are kept with the day (session.stockBatch), so a
 * reload, or leaving and coming back, goes on with the same screen.
 *
 * Nothing here goes through progress.gradeCard — see progress.stockAnswer.
 */

const words = useWords()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const auth = useAuth()
const router = useRouter()

// the day this sitting belongs to: finished after midnight, it is not the new day's
const openedOn = todayKey()
/**
 * How long a finished screen stays, before the next (or the list of what was missed): long enough for its
 * last mark to be drawn (PenMark: the tick takes 0.46 s, the cross 0.60 s).
 */
const END_MS = 800
/**
 * Within a screen the meanings stay where they are, so a quick run of taps is a learner answering one word
 * after another: each is taken. Only the same meaning tapped again this soon is the second tap of a double
 * tap (lib/tapGuard.js HOLD_MS).
 */
const SAME_CHIP_MS = 450
/** After the current word changes, its 不認得 (which moved under the finger) waits this long — the spec's 250 ms. */
const NEXT_WORD_MS = 250
/** Waiting for the learner's cards this long, the screen offers a way on (see `begin`). */
const WAIT_HINT_MS = 12000

const stage = ref('wait')         // wait | intro | run | teach | result
const batch = ref([])             // word ids of the batch, kept with the day (session.stockBatch)
const onScreen = ref([])          // of those, the ones the screens are made of: answered today, or still in the pile
const deck = ref([])              // the learner's cards when the batch was opened: where the spare meanings come from
const got = ref({})               // id → 'pass' | 'miss': this batch's answers (kept with the day)
const gone = ref(new Set())       // words that left the pile while on the screen (answered on another device): passed over
const g = ref(0)                  // the screen on show
const tally = ref({ pass: 0, miss: 0 })
const again = ref(false)          // the day's count was done before this batch: it is one more
const left0 = ref(0)              // the pile when the batch was taken
const waitedLong = ref(false)
let shownAt = 0
let lastChip = { i: -1, at: 0 }   // the meaning tapped last on this screen, and when
let chipsFrom = 0                 // the screen's meanings take taps from this moment (a new screen: tapGuard's hold)
let timer = null
let hintTimer = null
let saying = 0                    // the list's words are said one after another; a newer list stops an older one

/** The batch's screens, seeded by the learner and the day: built again after a reload, they are the same. */
const screens = computed(() => {
  const ws = words.getMany(onScreen.value).filter(w => w.meanings?.length)
  if (!ws.length) return []
  const pool = words.getMany(deck.value).filter(w => w.enriched && w.meanings.length)
  return stockScreens(ws, { pool, seed: `${auth.userId || ''}|${openedOn}`, related: words.forms.related })
})
const screen = computed(() => screens.value[g.value] || null)
const markOf = id => got.value[id] || (gone.value.has(id) ? 'gone' : '')
const current = computed(() => screen.value?.words.find(w => !markOf(w.id)) || null)
/** The meanings already matched (a right answer): dimmed. */
const used = computed(() => new Set((screen.value?.words || []).filter(w => got.value[w.id] === 'pass').map(w => w.chip)))
/** The screen's missed words, for the list after it. */
const missed = computed(() => (screen.value?.words || []).filter(w => got.value[w.id] === 'miss').map(w => words.get(w.id)).filter(Boolean))
const firstOpen = (from = 0) => {
  for (let k = from; k < screens.value.length; k++) if (screens.value[k].words.some(w => !markOf(w.id))) return k
  return -1
}
const lastScreen = computed(() => firstOpen(g.value + 1) < 0)
/** Words still to answer in this batch. */
const toDo = computed(() => screens.value.reduce((a, sc) => a + sc.words.filter(w => !markOf(w.id)).length, 0))
const answered = computed(() => tally.value.pass + tally.value.miss)
const minutes = computed(() => Math.max(1, Math.round(toDo.value * STOCK_MINUTES)))
const left = computed(() => session.stockPile.length)
const headerAt = computed(() => {
  if (stage.value === 'run' || stage.value === 'teach') return g.value + 1
  if (stage.value === 'result') return screens.value.length
  const k = firstOpen()
  return k < 0 ? 0 : k
})
const exampleOf = w => w?.examples?.find(e => e?.en) || null

/** Fix a batch: the first `n` of the pile (weakest memory first — what is gone is found early), kept with the day. */
function take (n) {
  const pile = session.stockPile
  left0.value = pile.length
  batch.value = pile.slice(0, n).map(c => c.wordId)
  got.value = {}
  gone.value = new Set()
  session.keepStockBatch(batch.value, left0.value, openedOn)
  frame()
}

/**
 * What the screens are made of, read once when the batch is opened: the
 * batch's words answered here today (shown as answered) or still in the pile,
 * and the deck the spare meanings are drawn from. Read once, so that an answer
 * (which takes its word out of the pile) moves nothing on the screen.
 */
function frame () {
  onScreen.value = batch.value.filter(id => got.value[id] || inPile(progress.cardOf(id), progress.now, progress.placedAt))
  deck.value = [...progress.cards.keys()]
}

/**
 * Put screen `k` up (or, with none left, the result). What was under the
 * finger is something else now — 開始, 下一組, the last screen's meanings —
 * so taps are not taken for a moment, the same moment as everywhere in the
 * app (lib/tapGuard.js).
 */
function open (k) {
  clearTimeout(timer)
  saying++
  stopSpeaking()
  if (k < 0 || !screens.value[k]) return finish()
  g.value = k
  stage.value = 'run'
  shownAt = Date.now()
  holdTaps()
  chipsFrom = shownAt + HOLD_MS
  lastChip = { i: -1, at: 0 }
  // the words' sounds, for the list after the screen: this one's and the next one's
  prefetch([...screens.value[k].words, ...(screens.value[k + 1]?.words || [])].map(w => w.headword))
  if (window.scrollY > 0) window.scrollTo(0, 0)
}

function start () {
  if (tapsHeld() || !screens.value.length) return
  open(firstOpen())
}

/**
 * A meaning, for the current word. Not taken in the first moment of a screen (it replaced what was under the
 * finger), nor as the same meaning tapped again at once (a double tap); any other tap is an answer, however
 * quick — a learner who has read all five answers them in a run.
 */
function pick (i) {
  if (stage.value !== 'run') return
  const now = Date.now()
  if (now < chipsFrom || (i === lastChip.i && now - lastChip.at < SAME_CHIP_MS)) return
  const w = current.value
  const c = screen.value?.chips[i]
  if (!w || !c) return
  lastChip = { i, at: now }
  settle(w, { correct: c.id === w.id, unknown: false, given: c.zh, other: c.id })
}
/** A word's own 不認得 — the current word's, or any other still unanswered on the screen. */
function dontKnow (id) {
  if (stage.value !== 'run' || tapsHeld()) return
  const w = screen.value?.words.find(x => x.id === id)
  if (!w || markOf(w.id)) return
  settle(w, { correct: false, unknown: true, given: '', other: null })
}

function settle (w, v) {
  const wasCurrent = current.value?.id === w.id
  const ms = Date.now() - shownAt
  const how = groupVerdict(v)
  const card = progress.stockAnswer(w.id, how, {
    pileSize: left0.value, reviewCap: settings.state.reviewCap,
    unknown: v.unknown, given: v.given, other: v.other, ms
  })
  if (!card) {
    // nothing was written (the card left the pile while it was on the screen): nothing to count or to teach
    gone.value = new Set([...gone.value, w.id])
  } else {
    got.value = { ...got.value, [w.id]: how }
    tally.value = { ...tally.value, [how]: tally.value[how] + 1 }
    session.addStock(1, openedOn, { id: w.id, v: how })
    if (how === 'pass') sfx('good')
    else { sfx(v.unknown ? 'soft' : 'bad'); if (!v.unknown) buzz(40) }
  }
  shownAt = Date.now()
  if (screen.value.words.every(x => markOf(x.id))) return endScreen()
  // the next word is the current one now: a 不認得 tapped twice must not answer it too (the meanings are
  // guarded in pick, by which one was tapped)
  if (wasCurrent) holdTaps(NEXT_WORD_MS)
}

/** Every word of the screen answered: the missed ones are taught; with none, the next screen comes by itself. */
function endScreen () {
  clearTimeout(timer)
  timer = setTimeout(() => (missed.value.length ? teach() : open(firstOpen(g.value + 1))), END_MS)
}

/** The screen's missed words: their meanings and a sentence, each word said once — as 7.3.1 taught a miss. */
function teach () {
  stage.value = 'teach'
  // 下一組 comes up where the meanings were
  holdTaps()
  if (window.scrollY > 0) window.scrollTo(0, 0)
  sayAll(missed.value.map(w => w.headword))
}
/** Always, whatever 自動播放 says: this is the moment the words are taught. */
async function sayAll (list) {
  const run = ++saying
  for (const h of list) {
    if (run !== saying || stage.value !== 'teach') return
    await speak(h, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
  }
}

function next () {
  if (stage.value !== 'teach' || tapsHeld()) return
  open(firstOpen(g.value + 1))
}

function finish () {
  clearTimeout(timer)
  // every word of the batch was passed over (no data, or all of them answered elsewhere): no result to show
  if (!answered.value) return leave()
  stage.value = 'result'
  holdTaps()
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
  tally.value = { pass: 0, miss: 0 }   // the result is this batch's, as the header's count is
  take(session.stockMore)
  open(firstOpen())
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
 * The batch kept with the day, while a word of it is still to be asked;
 * otherwise the pile as it stands now, less what was answered today: reopened
 * half-way, it goes on with the rest.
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
  // The day's count is answered but the period was left before its result (on the last screen's list, or in
  // the moment a finished screen stays): it is done. Otherwise it stays 現在 on the home screen,
  // 回首頁 below leaves it so, and only a whole extra batch could tick it.
  if (again.value) session.markDone('stock', openedOn)
  const kept = session.stockBatch
  const resume = kept?.ids?.length && kept.ids.some(id => !kept.got?.[id] && inPile(progress.cardOf(id), progress.now, progress.placedAt))
  if (resume) {
    batch.value = [...kept.ids]
    got.value = { ...(kept.got || {}) }
    // the result counts the batch, the words answered before leaving (or a reload) too
    const v = Object.values(got.value)
    tally.value = { pass: v.filter(x => x === 'pass').length, miss: v.filter(x => x === 'miss').length }
    left0.value = kept.pile || session.stockPile.length
    frame()
  } else {
    const n = session.stockToday || session.stockMore
    if (!n) return leave()
    take(n)
  }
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
  saying++
  session.stopClock()
  stopSpeaking()
})
</script>

<template>
  <div class="view">
    <SessionHeader title="盤點" :current="headerAt" :total="screens.length" exit-to="/" />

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
            <div class="empty__mark stk__mark" aria-hidden="true"><PixelIcon name="drawer" /></div>
            <h1 class="stk__title zh">盤點</h1>
            <p class="stk__desc zh">
              這些是超過兩星期沒輪到複習的字（現在有 <span class="stk__nb"><b class="num">{{ left }}</b> 個</span>）。一次五個字，從上到下幫每個字點出它的意思，不認得就按那個字旁邊的「不認得」——認得的往後排一個月左右或更久，不認得的排回複習。
              <strong>{{ again ? '再盤' : '今天' }} <span class="num">{{ toDo }}</span> 個，大約 <span class="num">{{ minutes }}</span> 分鐘。</strong>
            </p>
          </div>
          <button class="btn btn--primary btn--block zh" @click="start">開始</button>
          <button class="btn btn--quiet btn--sm zh stk__skip" @click="skipToday">{{ again ? '回首頁' : '今天先跳過' }}</button>
        </template>

        <!-- five words, seven meanings -->
        <template v-else-if="stage === 'run' && screen">
          <ol class="stk__words card">
            <li
              v-for="w in screen.words" :key="w.id"
              class="stk__row"
              :class="{
                'stk__row--now': current && current.id === w.id,
                'stk__row--pass': markOf(w.id) === 'pass',
                'stk__row--miss': markOf(w.id) === 'miss',
                'stk__row--gone': markOf(w.id) === 'gone'
              }"
              :aria-current="current && current.id === w.id ? 'true' : undefined"
            >
              <span class="stk__state">
                <PenMark v-if="markOf(w.id) === 'pass'" kind="right" :size="26" />
                <PenMark v-else-if="markOf(w.id) === 'miss'" kind="wrong" :size="26" />
              </span>
              <span class="stk__word" :class="{ 'stk__word--long': w.headword.length > 11 }">{{ w.headword }}</span>
              <button v-if="!markOf(w.id)" class="btn btn--ghost btn--sm zh stk__idk" @click="dontKnow(w.id)">不認得</button>
            </li>
          </ol>

          <div class="stk__chips">
            <button
              v-for="(c, i) in screen.chips" :key="c.id"
              class="opt"
              :class="{ 'opt--mute': used.has(i) }"
              @click="pick(i)"
            >
              <span class="opt__zh zh">{{ c.zh }}</span>
            </button>
          </div>
        </template>

        <!-- the screen's missed words, taught where they were missed -->
        <template v-else-if="stage === 'teach'">
          <section class="stk__teach" role="status">
            <h2 class="stk__tt zh">這一組沒認出來的字</h2>
            <div v-for="w in missed" :key="w.id" class="stk__reveal card">
              <p class="stk__head">
                <span class="stk__hw">{{ w.headword }}</span>
                <AudioButton :text="w.headword" size="sm" />
              </p>
              <p class="stk__means">
                <span v-for="(m, i) in w.meanings" :key="i" class="stk__m"><span class="stk__pos">{{ m.pos }}</span><span class="zh">{{ m.zh }}</span></span>
              </p>
              <p v-if="exampleOf(w)" class="stk__ex">
                <span>{{ exampleOf(w).en }}</span>
                <span v-if="exampleOf(w).zh" class="stk__exzh zh">{{ exampleOf(w).zh }}</span>
              </p>
            </div>
          </section>
          <button class="btn btn--primary btn--block zh stk__next" @click="next">{{ lastScreen ? '看結果' : '下一組' }}</button>
        </template>

        <!-- result -->
        <template v-else-if="stage === 'result'">
          <div class="stk__res">
            <h2 class="stk__title kai">盤點了 <span class="num">{{ answered }}</span> 個</h2>
            <div class="stk__cells">
              <div class="sum__cell"><b class="num stk__n--pass">{{ tally.pass }}</b><span class="stk__lbl zh"><PenMark kind="right" :size="16" />認得</span></div>
              <div class="sum__cell"><b class="num stk__n--miss">{{ tally.miss }}</b><span class="stk__lbl zh"><PenMark kind="wrong" :size="16" />不認得</span></div>
            </div>
            <!-- two things, a line each: where the missed words went, and what still waits -->
            <p class="stk__note zh">
              <span v-if="tally.miss" class="stk__line">不認得的已經排回複習，通常幾天內會問到。</span>
              <span v-if="left" class="stk__line">還有 <b class="num">{{ left }}</b> 個等著盤點。</span>
              <span v-else class="stk__line">今天沒有要盤點的字了。</span>
            </p>
          </div>
          <button class="btn btn--primary btn--block zh" @click="goNext">下一節</button>
          <button v-if="session.stockMore" class="btn btn--ghost btn--block zh" @click="oneMore">再盤一批</button>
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
.stk__mark { width: 64px; height: 64px; }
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

/* the five words, one under another: the current one sits on a wash of gold leaf, ringed in gold (v8.0) */
.stk__words { list-style: none; margin: 0; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
/* no corner leaf here: it sat on the first row's 不認得 pill and its gold ring */
.stk__words.card::after { content: none; }
.stk__row {
  display: grid; grid-template-columns: 26px 1fr auto; align-items: center; gap: var(--sp-2);
  min-height: 48px; padding: 0 4px 0 8px; border-radius: var(--r-inset);
  transition: background 0.2s, box-shadow 0.2s;
}
.stk__row--now { background: rgba(192, 150, 63, 0.12); box-shadow: inset 0 0 0 1px rgba(192, 150, 63, 0.8); }
.stk__state { display: grid; place-items: center; width: 26px; height: 26px; }
.stk__word { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; line-height: 1.1; white-space: nowrap; min-width: 0; }
.stk__word--long { font-size: var(--step-1); }
.stk__row--pass .stk__word, .stk__row--gone .stk__word { color: var(--ink-2); }
.stk__row--miss .stk__word { color: var(--redpen); }
/* a clear-glass pill as tall as the tap it takes */
.stk__idk { --h: 44px; min-height: 44px; padding: 0 var(--sp-3); color: var(--ink-2); }

/* seven meanings in two columns; a long one wraps to a second line, never cut */
.stk__chips { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.opt { min-height: 48px; display: flex; align-items: center; justify-content: center; padding: 6px var(--sp-2); }
.opt__zh { font-size: var(--step-0); font-weight: 600; text-align: center; line-height: 1.3; }

.stk__teach { display: flex; flex-direction: column; gap: var(--sp-3); }
.stk__tt { font-size: var(--step-0); font-weight: 700; color: var(--ink-2); }
.stk__reveal { padding: var(--sp-3) var(--sp-4); display: flex; flex-direction: column; gap: var(--sp-2); }
.stk__head { display: flex; align-items: center; gap: var(--sp-2); }
.stk__hw { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; line-height: 1.15; }
.stk__means { display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: var(--step-0); line-height: 1.45; }
.stk__m { display: inline-flex; align-items: baseline; }
.stk__pos { font-family: var(--font-word); font-size: 0.72em; color: var(--ink-3); margin-right: 6px; }
.stk__ex { font-family: var(--font-word); font-size: var(--step--1); line-height: 1.5; background: var(--surface-2); border-radius: var(--r-inset); padding: 8px 10px; }
.stk__exzh { display: block; font-size: var(--step--2); color: var(--ink-3); }
/* stays in reach when the list is longer than the screen (three misses on an iPhone SE) */
.stk__next { --h: 56px; min-height: 56px; position: sticky; bottom: calc(env(safe-area-inset-bottom) + 12px); z-index: 2; }

.stk__res { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); padding: var(--sp-6) 0 var(--sp-4); text-align: center; }
.stk__cells { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--sp-2); width: 100%; margin-top: var(--sp-2); }
.sum__cell { padding: var(--sp-3) var(--sp-2); display: flex; flex-direction: column; gap: 2px; font-size: var(--step--2); color: var(--ink-3); }
.sum__cell b { font-size: var(--step-2); color: var(--ink); }
.sum__cell .stk__n--pass { color: var(--jade); }
.sum__cell .stk__n--miss { color: var(--rose); }
.stk__lbl { display: inline-flex; align-items: center; justify-content: center; gap: 3px; }
.stk__note { font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; max-width: 34ch; }
.stk__note b { color: var(--ink); }
.stk__line { display: block; }
/* a number and its measure word stay on one line */
.stk__nb { white-space: nowrap; }
</style>
