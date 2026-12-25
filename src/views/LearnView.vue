<script setup>
import { ref, shallowRef, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import { useWordFollow } from '@/composables/useWordFollow'
import { worthOf, reviewedToday } from '@/lib/wordsrs'
import { learnGroups, learnMatch, shuffleNot } from '@/lib/reviewSet'
import { chipParts } from '@/lib/stockScreen'
import { taskFor } from '@/lib/tasks'
import { localDay } from '@/lib/day'
import { scoped } from '@/lib/userScope'
import { prefetch } from '@/lib/tts'
import { sfx } from '@/lib/sfx'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import AudioButton from '@/components/AudioButton.vue'
import WordAnatomy from '@/components/WordAnatomy.vue'
import WordCard from '@/components/WordCard.vue'
import MatchGroup from '@/components/games/MatchGroup.vue'
import WordGame from '@/components/games/WordGame.vue'
import SetPage from '@/components/games/SetPage.vue'

/**
 * 新單字 (v9) — the day's new words in groups of three to five, each group from the first look to the first spelling:
 *
 *   guess   before anything is explained the meaning is guessed, from the word's parts or from its sentence. Not
 *           graded. Guessing first, even wrongly, makes the answer that follows stick better than reading it cold
 *           (the pretesting effect: Richland, Kornell & Kao 2009; Potts & Shanks 2014)
 *   meet    its card: sound, chunks, meaning, two sentences; the rest behind 更多 (components/WordCard.vue)
 *   match   the words just met and their meanings. Play, not measurement
 *   build   each word once, by ear, from its sound chunks. THIS is its first review: until v8 a word was spelled
 *           letter by letter a few minutes after it was met, and two times in three it went wrong
 *
 * The words come back in another order in each of these, and in no order they had the last time: learners remembered
 * where a word stood instead of the word.
 */
const words = useWords()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const auth = useAuth()
const router = useRouter()
const { pool } = useWordFollow('learn')

/** A guess is marked this long, then the card comes. */
const GUESS_MS = 1100
// the day this sitting belongs to: finished after midnight, it is not the new day's
const openedOn = todayKey()
const seed = Date.now() % 1e5    // how the tiles of a word lie

const step = ref('wait')         // wait | guess | meet | match | build | done
const ids = ref([])
const g = ref(0)                 // the group
const k = ref(0)                 // the word: of the group, or of the builds
const guess = shallowRef(null)   // { parts, s, options }
const picked = ref(-1)
const board = shallowRef(null)   // the match
const builds = shallowRef([])
let timer = null

const groups = computed(() => { let from = 0; return learnGroups(ids.value.length).map(n => ids.value.slice(from, from += n)) })
const group = computed(() => words.getMany(groups.value[g.value] || []))
const word = computed(() => (step.value === 'build' ? builds.value : group.value)[k.value] || null)
const byHand = computed(() => settings.state.autoAdvance === false)

/** Its first look, its place in the match, its build: a group in steps, as a set of the review is in screens. */
const steps = computed(() => {
  const n = group.value.length
  const total = n < 2 ? 2 : n * 2 + 1
  return { total, at: { guess: k.value + 1, meet: k.value + 1, match: n + 1, build: (n < 2 ? 1 : n + 1) + n - builds.value.length + k.value + 1, done: total }[step.value] || 0 }
})

/* ---- where the learner got to, so that leaving is not starting over ----
 *
 * Kept per learner for the day, in the form it has had since v7: { day, ids, met: how many were met, graded: ids }.
 */
const labKey = () => scoped('ngsl.lab', auth.userId)
const lab = ref({ day: '', ids: '', met: 0, graded: [] })
function readLab () {
  const mine = { day: openedOn, ids: ids.value.join(',') }
  let raw = null
  try { raw = JSON.parse(localStorage.getItem(labKey()) || 'null') } catch { /* ignore */ }
  return raw?.day === mine.day && raw.ids === mine.ids ? raw : { ...mine, met: 0, graded: [] }
}
function saveLab (patch) {
  lab.value = { ...lab.value, ...patch }
  try { localStorage.setItem(labKey(), JSON.stringify(lab.value)) } catch { /* ignore */ }
}
/** A word that has had its graded build is not asked again today. */
const built = id => lab.value.graded.includes(id) || reviewedToday(progress.cardOf(id))

/* ---------------- a group ---------------- */

function up (s) {
  step.value = s
  holdTaps()
  nextTick(() => window.scrollTo(0, 0))
}

/** The next group that is not finished, at the step it was left at. */
function openGroup (i) {
  if (i >= groups.value.length) return finish()
  g.value = i
  const from = groups.value.slice(0, i).flat().length
  const list = groups.value[i]
  if (list.every(built)) return openGroup(i + 1)
  k.value = Math.max(0, lab.value.met - from)
  if (k.value < list.length) return showWord()
  if (list.some(built)) return startBuilds()
  startMatch()
}

function showWord () {
  const w = group.value[k.value]
  picked.value = -1
  guess.value = guessOf(w)
  const after = group.value[k.value + 1]
  prefetch([w, after].filter(Boolean).flatMap(x => [x.headword, x.examples?.[0]?.en]).filter(Boolean))
  up(guess.value ? 'guess' : 'meet')
}
/** What it is guessed from: its parts, if they mean something, or the sentence it stands in. */
function guessOf (w) {
  const parts = !!words.anatomy(w.headword)
  const t = taskFor({ word: w, mode: parts ? 'listen' : 'meaning', pool: pool.value, forms: words.forms, seed: Date.now() % 1e9 })
  return t.options.length < 3 || (!parts && !t.sentence) ? null : { parts, s: t.sentence, options: t.options }
}
function pickGuess (i) {
  if (picked.value >= 0 || tapsHeld()) return
  picked.value = i
  sfx(guess.value.options[i].correct ? 'good' : 'soft')
  if (!byHand.value) timer = setTimeout(meet, GUESS_MS)
}
function meet () {
  clearTimeout(timer)
  if (step.value === 'guess') up('meet')
}
function nextWord () {
  if (tapsHeld()) return
  saveLab({ met: Math.max(lab.value.met, groups.value.slice(0, g.value).flat().length + k.value + 1) })
  if (++k.value < group.value.length) showWord(); else startMatch()
}

const LAST_BOARD = 'ngsl.match'
function startMatch () {
  if (group.value.length < 2) return startBuilds()
  let last = ''
  try { last = localStorage.getItem(LAST_BOARD) || '' } catch { /* private mode */ }
  board.value = {
    ...learnMatch(group.value, { pool: pool.value, seed: Date.now() % 1e9, last, related: words.forms.related }),
    items: group.value.map(w => ({ id: w.id, word: w }))
  }
  try { localStorage.setItem(LAST_BOARD, board.value.pattern) } catch { /* private mode */ }
  up('match')
}

function startBuilds () {
  const left = group.value.filter(w => !built(w.id))
  builds.value = shuffleNot(left, Date.now() % 1e9, [left.map(w => w.id)], w => w.id)
  k.value = 0
  if (!left.length) return openGroup(g.value + 1)
  up('build')
}
/** The word's first review. (Its sound never played: nothing to grade, and it is new again tomorrow.) */
function onAnswer (a) {
  if (a.void) return
  const { id } = word.value
  const w = worthOf('learn', progress.cardOf(id), a)
  progress.gradeCard(id, w.grade, w.opts)
  saveLab({ graded: [...new Set([...lab.value.graded, id])] })
}
function nextBuild () {
  if (k.value + 1 < builds.value.length) k.value++
  else openGroup(g.value + 1)
}

/* ---------------- the end ---------------- */

/** How the first spelling went, by the log: it holds the words of a sitting that was left as well. */
const result = computed(() => {
  const rows = progress.reviews.filter(r => r.mode === 'learn' && ids.value.includes(r.word_id) && localDay(Date.parse(r.reviewed_at)) === openedOn)
  const of = right => words.getMany(ids.value.filter(id => rows.some(r => r.word_id === id && Number(r.grade) > 0 === right)))
  return { good: of(true), missed: of(false) }
})
function finish () {
  session.markDone('learn', openedOn)
  try { localStorage.removeItem(labKey()) } catch { /* ignore */ }
  sfx('win')
  up('done')
}
const goNext = () => { if (!tapsHeld()) router.push(session.nextRoute('learn')) }

/**
 * Today's words are picked (and fixed) from the cards and today's log, so not before they are loaded: picked from an
 * empty store they are words 1–8, which the learner has long had. App.vue holds lessons until the data is in; this
 * waits as well, and for the dictionary.
 */
const need = computed(() => session.newIds)
const ready = computed(() => progress.loaded && !words.missing(need.value).length)
let stopWaiting = null
function begin () {
  ids.value = session.lockNewIds()
  if (!ids.value.length) {
    session.markDone('learn', openedOn)
    router.replace(session.nextRoute('learn'))
    return
  }
  lab.value = readLab()
  openGroup(0)
}
onMounted(() => {
  session.startClock()
  if (ready.value) begin()
  else stopWaiting = watch(ready, v => { if (v) { stopWaiting?.(); stopWaiting = null; begin() } })
})
onUnmounted(() => { session.stopClock(); stopWaiting?.(); clearTimeout(timer) })
</script>

<template>
  <div class="view" data-screen="learn" :data-step="step">
    <SessionHeader
      :title="groups.length > 1 && step !== 'done' ? `新單字　第 ${g + 1} 組` : '新單字'" exit-to="/" exit-label="離開（回來會接著學）"
      :current="steps.at" :total="steps.at ? steps.total : 0"
    />

    <DataGate v-if="step === 'wait'" :ids="need" />

    <main v-else class="shell lab">
      <!-- ================= guess ================= -->
      <section v-if="step === 'guess'" :key="`g${word.id}`" class="guess" data-q="guess" :data-ref="`word:${word.id}`" :data-state="picked < 0 ? 'ask' : 'done'">
        <p class="guess__ask zh">{{ guess.parts ? '從零件猜猜看，它是什麼意思？' : '先猜猜看，標起來的字是什麼意思？' }}</p>
        <div class="guess__card card">
          <WordAnatomy v-if="guess.parts" :word="word.headword" size="lg" :explore="false" :sum="picked < 0 ? '？' : guess.options.find(o => o.correct).zh" />
          <template v-else>
            <p class="guess__s">{{ guess.s.before }}<mark>{{ guess.s.answer }}</mark>{{ guess.s.after }}</p>
            <AudioButton :text="guess.s.en" size="md" />
          </template>
        </div>
        <div class="guess__opts">
          <button
            v-for="(o, i) in guess.options" :key="o.id" class="opt zh" data-opt
            :class="picked >= 0 && { 'opt--right': o.correct, 'opt--mute': !o.correct && picked !== i, 'guess__mine': !o.correct && picked === i }"
            :disabled="picked >= 0" @click="pickGuess(i)"
          ><span v-for="p in chipParts(o.zh)" :key="p" class="guess__sense">{{ p }}</span></button>
        </div>
        <button v-if="picked < 0" class="btn btn--ghost btn--sm zh lab__go" data-act="skip" @click="tapsHeld() || meet()">不猜，直接看</button>
        <button v-else class="btn zh lab__go" :class="byHand ? 'btn--primary btn--block' : 'btn--ghost btn--sm'" data-next @click="tapsHeld() || meet()">看字卡</button>
      </section>

      <!-- ================= meet ================= -->
      <template v-else-if="step === 'meet'">
        <WordCard :key="word.id" :word="word" />
        <div class="floor lab__next"><button class="btn btn--primary btn--block zh" data-next @click="nextWord">{{ k + 1 < group.length ? '下一個字' : '練習看看' }}</button></div>
      </template>

      <MatchGroup v-else-if="step === 'match'" :key="board.pattern" :screen="board" title="剛剛的字，各是什麼意思？" practice src="learn" @done="startBuilds" />

      <WordGame
        v-else-if="step === 'build'" :key="`b${word.id}`" :word="word" how="chunk" src="learn" :seed="seed + word.id"
        :mode="/^[a-z]+$/i.test(word.headword) ? 'spell' : 'recall'" @answer="onAnswer" @next="nextBuild"
      />

      <SetPage v-else-if="step === 'done'" title="今天的新字學完了" :points="result.good.length" :good="result.good" good-is="一次就拼對" :missed="result.missed" :silent="ids.length - result.good.length - result.missed.length">
        <button class="btn btn--primary btn--block zh" data-next data-act="next-station" @click="goNext">{{ session.nextName }}</button>
      </SetPage>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.lab { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-5)); }

.guess { display: flex; flex-direction: column; gap: var(--sp-3); animation: rise 0.2s ease-out; }
.guess__ask { font-size: var(--step--1); font-weight: 600; line-height: 1.5; color: var(--ink-2); }
.guess__card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); min-height: 148px; padding: var(--sp-4); }
.guess__s { font-family: var(--font-word); font-size: 1.375rem; line-height: 1.5; text-align: center; text-wrap: balance; }
.guess__s mark { background: var(--sun-wash); color: inherit; padding: 0 5px; border-radius: 6px; font-weight: 700; box-shadow: inset 0 -2px 0 var(--sun); }
.guess__opts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.guess__opts .opt { min-height: 60px; padding: 8px; font-size: var(--step-0); font-weight: 600; line-height: 1.3; text-align: center; }
.guess__sense { display: inline-block; }
/* a guess is no mistake: the one tapped stays as it was, the right one lights up */
.guess__mine { opacity: 0.75; }
.lab__go { align-self: center; }
.lab__go.btn--sm { --h: 44px; min-height: 44px; min-width: 104px; color: var(--ink-2); }
/* in reach when the card is opened further than the screen */
.lab__next { margin-bottom: calc(-1 * (env(safe-area-inset-bottom) + var(--sp-5))); }
</style>
