<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { todayKey } from '@/stores/progress'
import { modeFor, ladderOf, gradeFromAnswer, LADDER, PRODUCE_FROM } from '@/lib/wordsrs'
import { CAUSES } from '@/lib/explain'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import WordGame from '@/components/games/WordGame.vue'
import { tapsHeld } from '@/lib/tapGuard'

/**
 * Review as games. Each due word gets ONE task, chosen by its ladder rung —
 * a word recognised last time is recalled this time, a word recalled is
 * spelled, a word spelled is used in a sentence. The answer is graded
 * objectively and becomes the word's single review for the day.
 *
 * A missed word is re-taught on the spot (the sheet says why — lib/explain.js)
 * and comes back once at the end of the session, ungraded. v7: it comes back
 * as a SPELLING, not as the easiest choice — after a miss on a multiple
 * choice, the wrong option is what tends to be remembered unless the right
 * one is produced (Roediger & Marsh 2005; Butler & Roediger 2008). The
 * scheduler still records the miss.
 *
 * The summary names the causes of the day's misses, so the last thing read is
 * "two were parts of speech", not a percentage.
 */

const words = useWords()
const progress = useProgress()
const session = useSession()
const router = useRouter()

// the day this review belongs to: finished after midnight, it is not the new day's
const openedOn = todayKey()
const queue = ref([])            // { id, mode, graded, from }
const step = ref(0)
const stats = ref({ right: 0, wrong: 0, up: 0, down: 0, guessed: 0, unknown: 0 })
const misses = ref([])           // { id, cause }
const combo = ref(0)
const bestCombo = ref(0)
const finished = ref(false)

const ids = computed(() => [...new Set(queue.value.map(q => q.id))])
const item = computed(() => queue.value[step.value] || null)
const current = computed(() => item.value ? words.get(item.value.id) : null)
const gradedTotal = computed(() => queue.value.filter(q => q.graded).length)

const pool = computed(() => {
  const seen = [...progress.cards.keys()].slice(-500)
  return words.getMany(seen).filter(w => w.enriched && w.meanings?.length)
})

function build () {
  queue.value = session.reviewCards.map(c => ({ id: c.wordId, mode: null, seed: 0, turn: 0, graded: true, from: ladderOf(c) }))
}

/**
 * Fix the task and its seed the first time an item is shown with its data.
 *
 * Both used to be computed live from the card, and grading the answer changes
 * the card (new rung, one more rep) — so the moment the learner answered, the
 * task and seed changed under them, the game reset, the reveal vanished and the
 * same word could be answered again and again. Resolved once, lazily, because
 * the word may only just have been enriched by DataGate.
 */
watch([item, () => current.value?.meanings?.length], () => {
  const it = item.value
  if (!it || it.mode || !current.value?.meanings?.length) return
  const card = progress.cardOf(it.id)
  it.mode = modeFor(card, current.value) || 'meaning'
  it.seed = it.id * 31 + (card?.reps || 0)
  // the word's next sentence, not the one it was shown last time
  it.turn = card?.reps || 0
}, { immediate: true })
const mode = computed(() => item.value?.mode || null)

function onAnswer (a) {
  const it = item.value
  if (!it || !it.graded) return
  // v7.3: a listening task whose sound never played — nothing to grade; the word stays due
  if (a.void) { it.graded = false; return }
  const before = ladderOf(progress.cardOf(it.id))
  const updated = progress.gradeCard(it.id, gradeFromAnswer(a), {
    mode: a.mode, elapsedMs: a.elapsedMs, level: before,
    keepRung: a.keepRung, hold: a.hold, cause: a.cause, given: a.given, confusedWith: a.confusedWith, task: a.kind, sent: a.sent, hinted: a.hinted, guessed: a.guessed, unknown: a.unknown
  })
  const after = ladderOf(updated)
  if (after > before) stats.value.up++
  if (after < before) stats.value.down++
  if (a.guessed) stats.value.guessed++
  if (a.unknown) stats.value.unknown++
  if (a.correct) {
    stats.value.right++
    // a guess that landed is not a streak
    if (a.guessed) combo.value = 0
    else { combo.value++; bestCombo.value = Math.max(bestCombo.value, combo.value) }
    if (!a.guessed) progress.clearWordErrors(it.id)
  } else {
    stats.value.wrong++
    combo.value = 0
    misses.value = [...misses.value, { id: it.id, cause: a.cause || 'meaning' }]
    const w = words.get(it.id)
    const spellable = /^[a-z]+$/i.test(w?.headword || '')
    queue.value = [...queue.value, { id: it.id, mode: spellable ? 'spell' : 'meaning', seed: it.id * 7 + 1, turn: it.turn, graded: false, from: after }]
  }
}

function next () {
  if (step.value + 1 < queue.value.length) step.value++
  else finish()
}

const accuracy = computed(() => {
  const t = stats.value.right + stats.value.wrong
  return t ? Math.round((stats.value.right / t) * 100) : 100
})

/** The day's misses by cause, most frequent first: [{ key, label, tip, words }] */
const missCauses = computed(() => {
  const by = new Map()
  for (const m of misses.value) {
    if (!CAUSES[m.cause]) continue
    const b = by.get(m.cause) || { key: m.cause, label: CAUSES[m.cause].label, tip: CAUSES[m.cause].tip, ids: [] }
    if (!b.ids.includes(m.id)) b.ids.push(m.id)
    by.set(m.cause, b)
  }
  return [...by.values()].map(b => ({ ...b, words: words.getMany(b.ids) })).sort((a, b) => b.words.length - a.words.length)
})

function finish () {
  finished.value = true
  session.markDone('review', openedOn)
}

// (tapsHeld: the last task was passed over for want of sound, and the second tap of a double tap lands here)
function goNext () { if (tapsHeld()) return; router.push(session.nextRoute('review')) }
function skipPhase () {
  session.markDone('review', openedOn)
  router.push(session.nextRoute('review'))
}

/**
 * The queue is the due list as it stands when the screen opens. Reopened
 * after a reload, that is simply the words not yet answered today — the ones
 * already graded are no longer due — so the review picks up where it was.
 *
 * An empty queue ends the period, but only when it comes from loaded cards.
 * Built from the empty store of a page that had just reloaded (until 7.0.5),
 * it marked the review done after one answered word. App.vue now holds
 * lessons until the data is in; this is the second lock on the same door.
 */
let waitLoaded = null
function begin () {
  build()
  if (queue.value.length) return
  if (!progress.loaded) {
    waitLoaded = watch(() => progress.loaded, v => {
      if (!v) return
      waitLoaded?.(); waitLoaded = null
      begin()
    })
    return
  }
  session.markDone('review', openedOn)
  router.replace(session.nextRoute('review'))
}

onMounted(() => {
  session.startClock()
  begin()
})
onUnmounted(() => { session.stopClock(); waitLoaded?.() })
</script>

<template>
  <div class="view">
    <SessionHeader title="複習挑戰" :current="Math.min(step + 1, queue.length)" :total="queue.length" exit-to="/" />

    <DataGate :ids="ids">
      <main class="shell review">
        <template v-if="!finished && current">
          <div class="hud">
            <span class="hud__rung zh">
              <i v-for="l in LADDER" :key="l.level" class="rung" :class="{ 'rung--on': l.level <= item.from, 'rung--make': l.level >= PRODUCE_FROM }" />
              {{ item.graded ? LADDER[item.from].short : '錯過的字再拼一次（不計分）' }}
            </span>
            <span class="hud__combo" :class="{ 'hud__combo--hot': combo >= 3 }">
              <span v-if="combo >= 2"><span class="num">{{ combo }}</span> 連對</span>
            </span>
            <span class="tally">
              <span class="tally__r num">{{ stats.right }}</span><span class="tally__sep">·</span><span class="tally__w num">{{ stats.wrong }}</span>
            </span>
          </div>

          <WordGame
            v-if="mode"
            :key="step + ':' + item.id"
            :word="current"
            :mode="mode"
            :pool="pool"
            :seed="item.seed"
            :turn="item.turn"
            :graded="item.graded"
            @answer="onAnswer"
            @next="next"
          />

          <button class="btn btn--quiet btn--sm review__skip zh" @click="skipPhase">跳過這個階段</button>
        </template>

        <section v-else-if="finished" class="sum">
          <template v-if="gradedTotal">
            <div class="sum__big num">{{ accuracy }}%</div>
            <p class="sum__label zh">答對率 · {{ stats.right }}/{{ gradedTotal }}</p>
          </template>
          <p v-else class="sum__label zh">這一輪的題目聲音都沒有播出來，沒有計分。這些字會留到下次。</p>
          <div class="sum__grid">
            <div class="sum__cell"><b class="num up">↑ {{ stats.up }}</b><span class="zh">升一階</span></div>
            <div class="sum__cell"><b class="num down">↓ {{ stats.down }}</b><span class="zh">退一階</span></div>
            <div class="sum__cell"><b class="num">{{ bestCombo }}</b><span class="zh">最長連對</span></div>
          </div>
          <p class="sum__note zh">
            升階的字下次會用更難的方式考你；有把握卻答錯的字退一階，兩天內回來。
            <template v-if="stats.unknown || stats.guessed">按「不知道」{{ stats.unknown }} 次、標成用猜的 {{ stats.guessed }} 次——這些都不退階。</template>
          </p>
          <!-- what went wrong, by cause: the recap the day ends on -->
          <div v-if="missCauses.length" class="recap">
            <h3 class="recap__t zh">今天錯在哪裡</h3>
            <div v-for="c in missCauses" :key="c.key" class="recap__row">
              <p class="recap__head zh"><span class="chip chip--amber">{{ c.label }}</span><b class="num">{{ c.words.length }}</b> 個字</p>
              <p class="recap__words"><span v-for="w in c.words" :key="w.id" class="miss">{{ w.headword }}</span></p>
              <p class="recap__tip zh">{{ c.tip }}</p>
            </div>
            <RouterLink to="/errors" class="recap__more zh">到錯題本看診斷與針對練習</RouterLink>
          </div>
          <button class="btn btn--primary btn--block zh" @click="goNext">下一節</button>
        </section>
      </main>
    </DataGate>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.review { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.review__skip { align-self: center; }

.hud { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); min-height: 26px; }
.hud__rung { display: flex; align-items: center; gap: 3px; font-size: var(--step--2); color: var(--ink-2); }
.rung { width: 8px; height: 14px; border-radius: 2px; background: var(--surface-3); display: inline-block; }
.rung--on { background: var(--pen); }
.rung--make { height: 18px; }
.hud__combo { font-size: var(--step--1); color: var(--amber); font-weight: 700; transition: transform 0.2s; }
.hud__combo--hot { transform: scale(1.12); }
.tally { display: flex; align-items: center; gap: 6px; font-size: var(--step--1); }
.tally__r { color: var(--jade); }
.tally__w { color: var(--rose); }
.tally__sep { color: var(--ink-3); }

.sum { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); text-align: center; padding-top: var(--sp-6); }
.sum__big { font-size: 4rem; color: var(--jade); line-height: 1; font-family: var(--font-fig); font-variant-numeric: lining-nums; font-weight: 500; }
.sum__label { color: var(--ink-2); font-size: var(--step--1); }
.sum__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-2); width: 100%; margin-top: var(--sp-2); }
.sum__cell { padding: var(--sp-3) var(--sp-2); display: flex; flex-direction: column; gap: 2px; font-size: var(--step--2); color: var(--ink-3); }
.sum__cell b { font-size: var(--step-2); color: var(--ink); }
.sum__cell .up { color: var(--jade); }
.sum__cell .down { color: var(--rose); }
.sum__note { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; max-width: 34ch; }
.recap { width: 100%; text-align: left; display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-4); border-radius: var(--r-panel); background: var(--surface); box-shadow: var(--rim), var(--shadow-1); }
.recap__t { font-size: var(--step-0); font-weight: 700; }
.recap__row { display: flex; flex-direction: column; gap: 4px; }
.recap__head { display: flex; align-items: baseline; gap: 8px; font-size: var(--step--1); color: var(--ink-2); }
.recap__head b { color: var(--ink); }
.recap__words { display: flex; flex-wrap: wrap; gap: 6px; }
.recap__tip { font-size: var(--step--1); color: var(--ink-2); line-height: 1.55; }
.recap__more { align-self: flex-start; font-size: var(--step--1); font-weight: 600; color: var(--pen); }
.miss { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 999px; background: var(--rose-wash); color: var(--rose); font-family: var(--font-word); font-size: var(--step--1); }
</style>
