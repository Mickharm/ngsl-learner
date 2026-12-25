<script setup>
import { ref, shallowRef, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useWordFollow } from '@/composables/useWordFollow'
import { worthOf } from '@/lib/wordsrs'
import { groupVerdict } from '@/lib/inventory'
import { setsOf, firstSpelled, WARM_WORDS } from '@/lib/day'
import { itemOf, dealSets, buildSet, rescueSet, setsIn, FOLLOWS, WARM_FOLLOWS } from '@/lib/reviewSet'
import { prefetch } from '@/lib/tts'
import { sfx } from '@/lib/sfx'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import MatchGroup from '@/components/games/MatchGroup.vue'
import GapGroup from '@/components/games/GapGroup.vue'
import WordGame from '@/components/games/WordGame.vue'
import SetPage from '@/components/games/SetPage.vue'

/**
 * 複習 (v9) — the day's words in sets of about twelve, three or four minutes each.
 *
 *   warm-up   two screens of five words of the old pile (progress.stockAnswer: no review, only a new date; a point a
 *             screen)
 *   run       the set's own words, several on a screen while they are only to be recognised, alone when they are
 *             spelled or used (lib/reviewSet.js). Each answer is the word's one review of the day
 *   rescue    with two misses or more, those words once more, not graded: a set ends on words that were put right
 *   page      what the set came to, and one tap: another set, or on
 *
 * A miss is answered with one line and one example question, four times a set at most. After that it is only told,
 * and waits for the rescue.
 *
 * What is asked today is fixed (session.reviewDay). A set is dealt from what is left of it when the set begins, with
 * a seed from the clock, and kept with the day until it is over (session.keep): left half-way, it goes on with its
 * words that have no answer yet.
 */
const words = useWords()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const router = useRouter()
const { pool } = useWordFollow('review')

const stage = ref('wait')        // wait | run | rescue | page
const screens = shallowRef([])
const at = ref(0)
const allow = ref(0)             // example questions the screen that is up may ask
const head = ref({ at: 0, of: 0 })   // how far: the screens of the set; the rescue counts its own; the page leaves it as it stands
const page = shallowRef(null)
// the day the set belongs to: one finished after midnight is not the new day's
let openedOn = todayKey()
/** The set, as it is kept: { no, total, seed, ids, warm, done: screens behind, missed: [{ id, kind, asked }], follows, warmFollows, points } */
const set = ref(null)
/** Words whose sound did not come: not graded, still due, and not asked again in this sitting. */
const silent = new Set()

const screen = computed(() => screens.value[at.value] || null)
const item = computed(() => screen.value?.items[0] || null)
const title = computed(() => (set.value?.total > 1 ? `複習　第 ${set.value.no} 組` : '複習'))

const keep = () => session.keep('review', set.value, openedOn)

/* ---------------- a set ---------------- */

const mix = () => ({ pool: pool.value, seed: set.value.seed, related: words.forms.related })
/** The day's words that have no answer yet, each with what it is asked. */
const left = () => session.reviewTodo.due.filter(id => !silent.has(id))
  .map(id => itemOf(progress.cardOf(id), words.get(id), { reviews: progress.reviews, placed: progress.placedAt })).filter(Boolean)

/** Another set, from what is left of the day's words; none left: the station is done. */
function openSet () {
  openedOn = todayKey()
  session.fixDay({ force: true })
  const items = left()
  const warm = session.reviewTodo.warm.slice(0, WARM_WORDS)
  const more = setsIn(items.length)
  // (the pile alone is only asked on a day without anything due)
  if (!more && (session.reviewDay.due.length || !warm.length)) return leaveDone()
  const total = Math.max(1, more, setsOf(session.reviewDay))
  const seed = Date.now() % 1e9
  set.value = {
    no: total - Math.max(1, more) + 1, total, seed, ids: dealSets(items, more, seed)[0].map(it => it.id), warm,
    done: 0, missed: [], follows: 0, warmFollows: 0, points: 0
  }
  showSet()
}

/** The screens of the set, of its words that have no answer yet. */
function showSet () {
  const s = set.value
  const warm = new Set(session.reviewTodo.warm)
  screens.value = buildSet({ ...mix(), items: left().filter(it => s.ids.includes(it.id)), warm: words.getMany(s.warm.filter(id => warm.has(id))) })
  at.value = 0
  keep()
  if (!screens.value.length) return endRun()
  stage.value = 'run'
  shown()
}

/** The set that was left half-way today. False: there is none. */
function resume () {
  const was = session.kept('review')
  if (!was?.ids) return false
  // (another seed: the words that are left are dealt to new screens)
  set.value = { ...was, seed: Date.now() % 1e9 }
  showSet()
  return true
}

/**
 * Another screen is up: from its top, and the sounds of the one after it are fetched. The set has so many example
 * questions, of which the warm-up may take only a part.
 */
function shown () {
  const s = set.value
  allow.value = stage.value !== 'run' ? 0 : Math.max(0, Math.min(FOLLOWS - s.follows, screen.value.kind === 'warm' ? WARM_FOLLOWS - s.warmFollows : FOLLOWS))
  if (screen.value) { const behind = stage.value === 'run' ? s.done - at.value : 0; head.value = { at: behind + at.value + 1, of: behind + screens.value.length } }
  holdTaps()
  nextTick(() => window.scrollTo(0, 0))
  const next = screens.value[at.value + 1]
  if (next) prefetch(next.items.map(it => (next.kind === 'gap' ? it.s.en : it.word.headword)))
}

function next () {
  set.value.done++
  at.value++
  if (stage.value === 'run') keep()
  if (screen.value) return shown()
  if (stage.value === 'run') endRun(); else endSet()
}

/** The set's words are answered: what was missed is put right first. */
function endRun () {
  const missed = set.value.missed.map(m => ({ item: { ...m, word: words.get(m.id) }, asked: m.asked, right: m.right })).filter(m => m.item.word)
  screens.value = rescueSet(missed, mix())
  at.value = 0
  if (!screens.value.length) return endSet()
  stage.value = 'rescue'
  shown()
}

function endSet () {
  const s = set.value
  const more = setsIn(left().length)
  const mine = new Set(s.ids)
  page.value = {
    ...s, more: more > 0, warmOnly: !s.ids.length,
    missed: words.getMany([...new Set(s.missed.map(m => m.id))]), silent: s.ids.filter(id => silent.has(id)).length,
    spelled: words.getMany(firstSpelled(progress.reviews, progress.cardOf).filter(id => mine.has(id)))
  }
  session.setPart('review', { done: s.no, total: Math.max(s.total, s.no + more) }, openedOn)
  if (!more) session.markDone('review', openedOn)
  session.keep('review', null, openedOn)
  stage.value = 'page'
  sfx('win')
  shown()
}

/* ---------------- answers ---------------- */

/** A word's one review of the day. */
function grade (it, how, a) {
  if (a.void) return silent.add(it.id)
  const w = worthOf(how, progress.cardOf(it.id), a)
  progress.gradeCard(it.id, w.grade, w.opts)
  if (a.correct) { set.value.points++; progress.clearWordErrors(it.id) }
  else set.value.missed.push({ id: it.id, kind: it.kind, asked: false })
  keep()
}
/** A word of the old pile. */
function takeStock (a) {
  progress.stockAnswer(a.id, groupVerdict(a), {
    pileSize: session.stockPile.length, reviewCap: settings.state.reviewCap,
    unknown: a.unknown, given: a.given, other: a.confusedWith, ms: a.elapsedMs
  })
  if (!a.correct) set.value.missed.push({ id: a.id, kind: 'match', asked: false })
  keep()
}
function onGroup (a) {
  if (stage.value === 'rescue') return
  if (screen.value.kind === 'warm') return takeStock(a)
  if (a.confusedWith) progress.noteConfusion(a.id, a.confusedWith)
  grade(screen.value.items.find(it => it.id === a.id), 'group', a)
}
function onWord (a) {
  if (stage.value === 'rescue') return
  const it = item.value
  grade(it, it.kind === 'spell' ? (it.how === 'chunk' ? a.how : 'spell') : 'one', a)
  if (!a.correct && !a.void && allow.value) asked([it.id])
}
/** The example of the word just missed was answered: whoever got it right need not build the word again (rescueSet). */
function onExample (ok) {
  if (stage.value !== 'run') return
  const m = set.value.missed.findLast(m => m.id === item.value.id)
  if (m) { m.right = ok; keep() }
}
/** These words had an example question. */
function asked (ids) {
  const s = set.value
  s.follows += ids.length
  if (screen.value.kind === 'warm') s.warmFollows += ids.length
  for (const m of s.missed) if (ids.includes(m.id)) m.asked = true
}
function onGroupDone (ids) {
  if (stage.value === 'run') {
    asked(ids)
    if (screen.value.kind === 'warm') { set.value.points++; session.addRight(1, 1) }
  }
  next()
}

/* ---------------- the page after it, and away ---------------- */

const tapped = go => { if (!tapsHeld()) go() }
const again = () => tapped(openSet)
const nextStation = () => tapped(() => router.push(session.nextRoute('review')))
const endDay = () => tapped(() => router.push('/done'))

/** Nothing (more) to review today. */
function leaveDone () {
  session.markDone('review', openedOn)
  router.replace(session.nextRoute('review'))
}

/**
 * The review begins when the learner's cards and the dictionary are in. An empty list ends the station, but only when
 * it comes from loaded cards: built from the empty store of a page that had just reloaded (until 7.0.5), it marked
 * the review done after one answered word. App.vue holds lessons until the data is in; this is the second lock on the
 * same door.
 */
const need = computed(() => [...session.reviewTodo.due, ...session.reviewTodo.warm])
const ready = computed(() => progress.loaded && !words.missing(need.value).length)
let stopWaiting = null
const begin = () => { if (!resume()) openSet() }

onMounted(() => {
  session.startClock()
  if (ready.value) begin()
  else stopWaiting = watch(ready, v => { if (v) { stopWaiting?.(); stopWaiting = null; begin() } })
})
onUnmounted(() => { session.stopClock(); stopWaiting?.() })
</script>

<template>
  <div class="view" data-screen="review" :data-step="stage">
    <SessionHeader
      :title="title" exit-to="/" exit-label="離開（答過的都算）"
      :current="head.at" :total="head.of"
    />

    <DataGate v-if="stage === 'wait'" :ids="need" />

    <main v-else class="shell review">
      <template v-if="stage !== 'page' && screen">
        <MatchGroup
          v-if="screen.kind === 'warm' || screen.kind === 'match'" :key="stage + screen.key" :screen="screen" :practice="stage === 'rescue'"
          :title="stage === 'rescue' ? '把剛剛錯的救回來' : screen.kind === 'warm' ? '暖身：這些字還認得嗎？' : screen.words.every(w => w.ear) ? '聽聽看，是什麼意思？' : '這些字是什麼意思？'"
          :follows="allow" @answer="onGroup" @done="onGroupDone"
        />
        <GapGroup v-else-if="screen.kind === 'gap'" :key="screen.key" :screen="screen" title="哪一個字放得進去？" :follows="allow" @answer="onGroup" @done="onGroupDone" />
        <WordGame
          v-else :key="stage + screen.key"
          :word="item.word" :mode="stage === 'rescue' ? 'spell' : item.mode" :how="stage === 'rescue' ? 'chunk' : item.how || 'spell'"
          :seed="set.seed % 100000 + item.id" :turn="item.turn || 0" :follow="allow > 0"
          :title="stage === 'rescue' ? '把剛剛錯的救回來' : ''"
          @answer="onWord" @example="onExample" @next="next"
        />
      </template>

      <!-- what the set came to: one glance, one tap -->
      <SetPage
        v-else-if="page" :points="page.points" :good="page.spelled" good-is="新會拼" :missed="page.missed" :silent="page.silent"
        :title="page.warmOnly ? '暖身完成' : page.total > 1 ? `第 ${page.no} 組完成` : '複習完成'"
      >
        <template v-if="page.more">
          <button class="btn btn--primary btn--block zh" data-next data-act="again" @click="again">再一組</button>
          <div class="review__else">
            <button class="btn btn--ghost btn--sm zh" data-act="next-station" @click="nextStation">先去下一站</button>
            <button class="btn btn--ghost btn--sm zh" data-act="finish-day" @click="endDay">今天到這裡</button>
          </div>
        </template>
        <button v-else class="btn btn--primary btn--block zh" data-next data-act="next-station" @click="nextStation">{{ session.nextName }}</button>
      </SetPage>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.review { display: flex; flex-direction: column; padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-5)); }

.review__else { display: flex; justify-content: center; gap: var(--sp-3); }
.review__else .btn { --h: 44px; min-height: 44px; color: var(--ink-2); }
</style>
