<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useAuth } from '@/stores/auth'
import { scoped } from '@/lib/userScope'
import { useSettings } from '@/stores/settings'
import { useToast } from '@/stores/toast'
import { WORDS_PER_PHASE, TOTAL_WORDS } from '@/config'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import AudioButton from '@/components/AudioButton.vue'
import DataGate from '@/components/DataGate.vue'
import SessionHeader from '@/components/SessionHeader.vue'
import Phrases from '@/components/ui/Phrases.vue'

/**
 * Placement test.
 *
 * NGSL rank 1-100 is `be, and, of, to, a, in…`. Starting a learner who already
 * knows ~450 words at rank 1 wastes weeks. This binary-searches the frequency
 * list for the point where recognition falls off, in six rounds of eight words.
 *
 * The probe is a real question, not a self-assessment. The first version asked
 * 「你認識這個字嗎」 and trusted the answer; the database showed what that is
 * worth. One learner marked hear / system / every / question / always as
 * unknown during the test and then rated every one of them 「簡單」 minutes
 * later — the placement had stopped 200 words short of where he actually was.
 * The other learner's estimate came out 4.5× higher for a comparable level.
 *
 * So now the learner picks the meaning out of four, with an explicit 不知道 so
 * nobody is forced to guess, and the round score is corrected for the guessing
 * that happens anyway. Everything after the answer — the meaning, the example,
 * the audio — stays: the test is also the first thing they learn from.
 *
 * v9: it asked for a Gemini key first, "to be able to show the Chinese"; every word has had its Chinese in the app
 * since v7. Opened from 設定 it can be left again, before the first word and in the middle: nothing is written until
 * one of the choices at the end is tapped.
 */

const ROUNDS = 6
const PER_ROUND = 8
const KNOWN_THRESHOLD = 0.7

const words = useWords()
const progress = useProgress()
const auth = useAuth()
const settings = useSettings()
const router = useRouter()
const toast = useToast()

const stage = ref('intro')       // intro | testing | result
const round = ref(0)
const lo = ref(1)
const hi = ref(2801)
const queue = ref([])
const index = ref(0)
const answers = ref([])          // { id, known, attempted }
const applying = ref(false)
const revealed = ref(false)
const picked = ref(null)         // index into choices, or -1 for 不知道

const probe = computed(() => Math.round((lo.value + hi.value) / 2))
const current = computed(() => queue.value[index.value] || null)
const totalAsked = computed(() => round.value * PER_ROUND + index.value)
const totalPlanned = ROUNDS * PER_ROUND

const meaning = computed(() => current.value?.meanings?.[0]?.zh || '')
const example = computed(() => current.value?.examples?.[0] || null)

/**
 * Four meanings, one of them right. Distractors come from words at nearby
 * ranks, so they are the same kind of word rather than obviously absurd —
 * a distractor nobody would pick tests nothing.
 */
const choices = ref([])
const answerIndex = ref(0)

function buildChoices (w) {
  const right = w?.meanings?.[0]?.zh?.trim()
  if (!right) { choices.value = []; answerIndex.value = 0; return }

  const taken = new Set([right])
  const pool = []
  let guard = 0
  while (pool.length < 3 && guard++ < 300) {
    const id = 1 + Math.floor(Math.random() * 2801)
    if (id === w.id) continue
    const zh = words.get(id)?.meanings?.[0]?.zh?.trim()
    if (!zh || taken.has(zh)) continue
    // Near-duplicate glosses make the question unanswerable rather than hard.
    if ([...taken].some(t => t.includes(zh) || zh.includes(t))) continue
    taken.add(zh)
    pool.push(zh)
  }
  const all = [right, ...pool]
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  choices.value = all
  answerIndex.value = all.indexOf(right)
}

const wasRight = computed(() => picked.value === answerIndex.value)

function sampleAround (center, n) {
  const span = 140
  const from = Math.max(1, center - span)
  const to = Math.min(2801, center + span)
  const seen = new Set()
  const out = []
  let guard = 0
  while (out.length < n && guard++ < 400) {
    const id = from + Math.floor(Math.random() * (to - from + 1))
    if (seen.has(id)) continue
    const w = words.get(id)
    // Function words are recognised by everyone and tell us nothing.
    if (!w || w.headword.length < 3) continue
    seen.add(id)
    out.push(w)
  }
  return out
}

/**
 * The next eight words. The first eight once their Chinese is there (DataGate): on a first start it may still be on
 * its way. Without it a word had nothing to choose from but 不知道, and that, answered to the end, put everybody at
 * the first word.
 */
function beginRound () {
  holdTaps(HOLD)
  queue.value = sampleAround(probe.value, PER_ROUND)
  index.value = 0
  revealed.value = false
  picked.value = null
  buildChoices(queue.value[0])
}

function start () {
  round.value = 0
  lo.value = 1
  hi.value = 2801
  answers.value = []
  queue.value = []
  stage.value = 'testing'
}

/**
 * Every tap here changes what is under the finger: the second of a double tap would answer a word nobody has read, or
 * pick where to begin. Shorter than elsewhere (lib/tapGuard.js): 48 words go by quickly.
 */
const HOLD = 300

/** Answer the probe. -1 means 不知道, which is not scored as a guess. */
function answer (i) {
  if (revealed.value || tapsHeld()) return
  picked.value = i
  revealed.value = true
  holdTaps(HOLD)
}

/**
 * Score the round and move the binary search.
 *
 * Four choices means a pure guess lands 1 in 4, which would drag the frontier
 * upward over 48 probes. The classic formula-scoring correction takes it back
 * out: each wrong answer implies about a third of a lucky one alongside it.
 * 不知道 is excluded from the correction — declining to guess is information,
 * not a wrong guess.
 */
function next () {
  const w = current.value
  if (!w || tapsHeld()) return
  holdTaps(HOLD)
  answers.value.push({ id: w.id, known: wasRight.value, attempted: picked.value >= 0 })

  if (index.value + 1 < queue.value.length) {
    index.value++
    revealed.value = false
    picked.value = null
    buildChoices(current.value)
    return
  }

  const roundAnswers = answers.value.slice(-PER_ROUND)
  const right = roundAnswers.filter(a => a.known).length
  const wrong = roundAnswers.filter(a => a.attempted && !a.known).length
  const ratio = Math.max(0, right - wrong / 3) / roundAnswers.length

  if (ratio >= KNOWN_THRESHOLD) lo.value = probe.value
  else hi.value = probe.value

  round.value++
  if (round.value >= ROUNDS || hi.value - lo.value < 60) stage.value = 'result'
  else beginRound()
}

const frontier = computed(() => Math.max(50, Math.min(2600, lo.value)))
const knownCount = computed(() => answers.value.filter(a => a.known).length)

const best = computed(() => ({ prefill: frontier.value, label: `從第 ${frontier.value + 1} 個字開始` }))
const others = computed(() => [
  { key: 'safe', prefill: 0, title: '從第 1 個字開始', desc: '一個都不跳過，前兩週會遇到很多早就會的字。' },
  { key: 'fast', prefill: frontier.value, interval: 30, title: `前 ${frontier.value} 個字先不問`, desc: '一個月後才問，忘記的字也晚一點才知道。' }
])

/**
 * What this phase covers: the frontier plus a fixed budget of new words.
 *
 * Not the whole 2801. Simulating the scheduler shows the review queue only
 * converges up to roughly 1,500 words in active rotation; past that the
 * backlog grows for ever. Words below the frontier are nearly free, so the
 * budget is spent on what comes after it, and the rest of the list waits for
 * the next phase.
 */
const target = computed(() => Math.min(TOTAL_WORDS, frontier.value + WORDS_PER_PHASE))
/**
 * Words per day, derived rather than asked for: enough to finish the phase in
 * about six months, inside the range the review queue can absorb. Both
 * learners had this at 20, which introduces words four times faster than they
 * can be consolidated.
 */
const pace = computed(() =>
  Math.max(5, Math.min(12, Math.round((target.value - frontier.value) / 180)))
)

async function apply (opt) {
  if (tapsHeld()) return
  applying.value = true
  try {
    // Re-taking the test must be able to move the frontier DOWN as well as up.
    // markKnown skips ids it already has, so without clearing the untouched
    // prefill first, a second placement could only ever add words.
    progress.clearUntouchedPrefill()

    // Words the test proved unknown must never be marked known, so they are
    // excluded BEFORE markKnown runs. Removing them afterwards only cleaned the
    // in-memory Map: markKnown had already queued them to the outbox and
    // written them to IndexedDB, so the next launch resurrected the very words
    // the learner had just told us he does not know — as "review in 3-9 days".
    const missed = new Set(answers.value.filter(a => !a.known).map(a => a.id))

    if (opt.prefill > 0) {
      const ids = []
      for (let id = 1; id <= opt.prefill; id++) if (!missed.has(id)) ids.push(id)
      // Stagger the verification dates so they do not all land on one day.
      const base = opt.interval ?? 3
      const spread = opt.interval ? 14 : 7
      const chunk = Math.ceil(ids.length / spread)
      for (let d = 0; d < spread; d++) {
        const slice = ids.slice(d * chunk, (d + 1) * chunk)
        if (slice.length) progress.markKnown(slice, { intervalDays: base + d })
      }
    }
    settings.set({
      targetWords: opt.prefill > 0 ? target.value : TOTAL_WORDS,
      newPerDay: pace.value
    })
    localStorage.setItem(scoped('ngsl.placed', auth.userId), '1')
    await progress.flush()
    toast.info(`好了，新單字從第 ${opt.prefill + 1} 個字開始`)
    router.push('/')
  } finally {
    applying.value = false
  }
}

/** Opened from 設定 by somebody who is learning already. */
const again = computed(() => progress.stats.seen > 0)
function skip () {
  if (again.value) return void router.push('/settings')
  localStorage.setItem(scoped('ngsl.placed', auth.userId), '1')
  router.push('/')
}

watch(() => current.value?.id, () => { revealed.value = false; picked.value = null })
</script>

<template>
  <div class="view" data-screen="setup" :data-step="stage">
    <SessionHeader v-if="stage === 'testing'" title="分級測驗" :current="totalAsked + 1" :total="totalPlanned" :exit-action="() => { stage = 'intro' }" />

    <!-- ---------------- intro ---------------- -->
    <main v-if="stage === 'intro'" class="shell place">
      <h1 class="page-title zh">先測一下你的起點</h1>
      <p class="lead zh"><Phrases clauses text="一共 48 個字，選出中文意思，大約 5 分鐘。會的字，之後就不用從頭學。" /></p>
      <p class="lead zh"><Phrases clauses text="不會就按「不知道」，不要用猜的。猜對了，反而會跳過你需要學的字。" /></p>
      <div class="place__do">
        <button class="btn btn--primary btn--block zh" @click="start">開始測驗</button>
        <button class="btn btn--quiet btn--block zh" @click="skip">{{ again ? '先不測，回設定' : '先不測，從第 1 個字開始' }}</button>
      </div>
    </main>

    <!-- ---------------- testing ---------------- -->
    <DataGate v-else-if="stage === 'testing' && !current" @ready="beginRound" />
    <main v-else-if="stage === 'testing'" class="shell place">
      <div class="probe__card">
        <h2 class="probe__word">{{ current.headword }}</h2>
        <AudioButton :text="current.headword" size="md" />

        <Transition name="slide-up">
          <div v-if="revealed" class="answer">
            <div class="hr" />
            <p class="answer__zh zh">{{ meaning }}</p>
            <p v-if="current.ipa" class="answer__ipa num">{{ current.ipa }}</p>
            <div v-if="example" class="answer__ex">
              <p class="answer__en">{{ example.en }}</p>
              <p class="answer__exzh zh">{{ example.zh }}</p>
            </div>
          </div>
        </Transition>
      </div>

      <!-- the question -->
      <div v-if="!revealed" class="quiz">
        <p class="quiz__q zh">這個字是什麼意思？</p>
        <button
          v-for="(c, i) in choices" :key="i"
          class="quiz__opt zh" @click="answer(i)"
        >
          <span class="quiz__k num">{{ 'ABCD'[i] }}</span>
          <span class="quiz__t">{{ c }}</span>
        </button>
        <button class="btn btn--quiet btn--block zh" @click="answer(-1)">不知道</button>
      </div>

      <!-- the verdict -->
      <div v-else class="probe__confirm">
        <p class="probe__verdict zh" :class="{ 'probe__verdict--yes': wasRight }">{{ wasRight ? '答對了' : picked === -1 ? '沒關係，之後會學到' : '選錯了，之後會學到' }}</p>
        <button class="btn btn--primary btn--block zh" @click="next()">下一個</button>
      </div>
    </main>

    <!-- ---------------- result ---------------- -->
    <main v-else class="shell place">
      <h1 class="page-title zh">{{ frontier > 50 ? `前 ${frontier} 個字，你大概都會了` : '從最常用的字開始' }}</h1>
      <p class="lead zh"><Phrases clauses :text="`${answers.length} 題答對 ${knownCount} 題。單字照常用的程度排，越後面越少見。`" /></p>
      <p class="lead zh"><Phrases clauses :text="`建議從第 ${frontier + 1} 個字學起，每天 ${pace} 個。前面的字之後會各問一次，忘了的再排進來學。`" /></p>

      <button class="btn btn--primary btn--block zh" :disabled="applying" @click="apply(best)">{{ best.label }}</button>

      <p class="other zh">也可以</p>
      <button v-for="o in others" :key="o.key" class="opt-card" :disabled="applying" @click="apply(o)">
        <span class="opt-card__title zh">{{ o.title }}</span>
        <span class="opt-card__desc zh">{{ o.desc }}</span>
      </button>
      <button class="btn btn--quiet btn--block zh" :disabled="applying" @click="start">重測一次</button>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.place { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.view:not([data-step="testing"]) .place { padding-top: calc(env(safe-area-inset-top) + 48px); }
.lead { font-size: var(--step-0); color: var(--ink-2); line-height: 1.7; }
.place__do { display: flex; flex-direction: column; gap: var(--sp-2); margin-top: var(--sp-2); }

/* --- testing --- */
.probe__card { padding: var(--sp-6) var(--sp-4) var(--sp-5); display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); min-height: 200px; justify-content: center; }

.probe__word {
  font-family: var(--font-word);
  font-size: clamp(2rem, 10vw, 2.8rem);
  font-weight: 500;
  line-height: 1.1;
  text-align: center;
  word-break: break-word;
}

/* revealed answer */
.answer { width: 100%; display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); }
.answer .hr { width: 100%; margin-bottom: var(--sp-1); }
.answer__zh { font-size: var(--step-2); font-weight: 600; text-align: center; line-height: 1.45; }
.answer__ipa { font-size: var(--step--1); color: var(--ink-2); }
.answer__ex {
  width: 100%;
  background: var(--surface-2);
  border-radius: var(--radius);
  padding: var(--sp-3);
  display: flex; flex-direction: column; gap: 3px;
  margin-top: var(--sp-1);
}
.answer__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; }
.answer__exzh { font-size: var(--step--2); color: var(--ink-2); }

.quiz { display: flex; flex-direction: column; gap: var(--sp-2); }
.quiz__q { font-size: var(--step--1); color: var(--ink-2); font-weight: 600; margin-bottom: 2px; }
.quiz__opt { display: flex; align-items: center; gap: var(--sp-3); min-height: 54px; padding: var(--sp-3); text-align: left; }
.quiz__k {
  flex-shrink: 0; width: 26px; height: 26px; border-radius: 50%;
  display: grid; place-items: center;
  background: var(--surface-3); color: var(--ink-2);
  font-size: var(--step--2); font-weight: 600;
}
.quiz__t { font-size: var(--step-0); line-height: 1.5; }

.probe__confirm { display: flex; flex-direction: column; gap: var(--sp-2); }
.probe__verdict { font-size: var(--step-0); text-align: center; line-height: 1.6; color: var(--ink-2); }
.probe__verdict--yes { color: var(--jade); font-weight: 700; }

/* --- result --- */
.other { font-size: 0.9375rem; color: var(--ink-2); margin-top: var(--sp-2); }
.opt-card { text-align: left; padding: 14px 18px; display: flex; flex-direction: column; gap: 2px; }
.opt-card__title { font-size: var(--step-0); font-weight: 700; line-height: 1.4; }
.opt-card__desc { font-size: 0.875rem; color: var(--ink-2); line-height: 1.6; }
</style>
