<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { gradeOf, GRADE_SEAL_TONE, keptLine, comparison } from '@/lib/exam'
import { composePaper, newRun, withAnswer, missedOf, PAPER, SECTION_TITLE } from '@/lib/paper'
import { papersOf } from '@/lib/round'
import { wordItems, followFor as followWord } from '@/lib/paperWords'
import { lessonItems, followFor as followLesson } from '@/lib/paperLessons'
import { listenItems, listenSounds, followFor as followListen } from '@/lib/paperListen'
import { PAPER_MINUTES } from '@/lib/minutes'
import { inlineMd } from '@/lib/format'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { sfx } from '@/lib/sfx'
import { prefetch } from '@/lib/tts'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import PaperWord from '@/components/paper/PaperWord.vue'
import PaperLesson from '@/components/paper/PaperLesson.vue'
import PaperListen from '@/components/paper/PaperListen.vue'
import FollowUp from '@/components/ui/FollowUp.vue'
import PenMark from '@/components/ui/PenMark.vue'
import Bowl from '@/components/ui/Bowl.vue'
import Seal from '@/components/ui/Seal.vue'

/**
 * 考卷 — the paper at the end of a round (v9). When it opens is in lib/round.js, what it asks in lib/paper.js; the
 * items are shown and recorded by the components in components/paper. This screen runs it:
 *
 *   closed   the round is not full yet: how far it is, and the last paper
 *   intro    its cover: what is in it, how long it takes, that it can be left
 *   run      one item after another, nothing marked. Each answer is recorded as it is given and the paper kept under
 *            its round, so leaving half-way loses nothing: it goes on at the next item, tomorrow too
 *   result   the same sheet, marked: what stayed, and the seal; the round is closed and stored by then
 *   fix      訂正, part of the paper: what was missed, eight at most, one at a time. Left in the middle, it waits too
 *   end      … and the next round has begun
 *
 * The sheet is one design in four states: words on the left; on the right the ink seal, the red one, or the ball of
 * the round, where the home page has it too. Nothing has to be looked for again.
 */
const session = useSession()
const settings = useSettings()
const router = useRouter()

const PARTS = {
  word: { is: PaperWord, follow: followWord },
  lesson: { is: PaperLesson, follow: followLesson },
  listen: { is: PaperListen, follow: followListen }
}

const stage = ref('')
const run = ref(null)          // lib/paper.js newRun(): the items, the answers so far
const result = ref(null)       // session.finishPaper()
const missed = ref([])
const fixAt = ref(0)
const covered = ref(false)     // 訂正: the right word is being built from memory, so it must not stand above
let shownAt = 0

const at = computed(() => run.value?.answers.length || 0)
const item = computed(() => run.value?.items[at.value] || null)
const parts = computed(() => Object.keys(PAPER)
  .map(key => ({ key, title: SECTION_TITLE[key], n: (run.value?.items || []).filter(it => it.section === key).length })).filter(s => s.n))
const papers = computed(() => papersOf(settings.state.rounds))
const last = computed(() => papers.value.at(-1) || null)
const beside = computed(() => comparison(result.value.pct, papers.value.filter(r => r.n < result.value.row.n).at(-1)?.pct))
const dateOf = day => `${Number(day.slice(5, 7))} 月 ${Number(day.slice(8, 10))} 日`
const fix = computed(() => {
  const m = missed.value[fixAt.value]
  return m ? { ...m, follow: PARTS[m.item.type].follow(m.item, m.answer) } : null
})
/** The question as it was asked, its gap drawn as a line. */
const asked = computed(() => String(fix.value?.answer.ask || '').split(/([_＿]{2,})/).filter(Boolean).map(t => ({ t, gap: /^[_＿]/.test(t) })))
/** Its reason, a clause a piece: a line breaks after a stop and not inside a clause (as in AnswerSheet). */
const why = computed(() => {
  const r = fix.value?.follow.reason || ''
  return r.includes('**') ? inlineMd(r) : r.replace(/[，；：。？！]+[」』）]*/g, '$&\n').split('\n').filter(Boolean).map(c => `<span class="cl">${inlineMd(c)}</span>`).join('')
})
const title = computed(() => (stage.value === 'run' && item.value ? SECTION_TITLE[item.value.section] : stage.value === 'fix' ? '訂正' : '考卷'))

/** The page under the finger has changed: a second tap must not answer, or leave, what has come up in its place. */
function show (next) {
  holdTaps()
  stage.value = next
  scrollTo(0, 0)
}

function write () {
  session.savePaper(run.value)
  shownAt = Date.now()
  show('run')
}

function onAnswer (a) {
  const now = Date.now()
  run.value = withAnswer(run.value, a, now - shownAt)
  session.savePaper(run.value)
  shownAt = now
  if (!item.value) finish()
}

function finish () {
  missed.value = missedOf(run.value)
  result.value = session.finishPaper(run.value)
  if (result.value) sfx('win')
  show(result.value ? 'result' : 'closed')
}

function nextFix () {
  covered.value = false
  fixAt.value++
  const left = fixAt.value < missed.value.length
  session.savePaper(left ? { ...run.value, done: result.value, fixed: fixAt.value } : null)
  show(left ? 'fix' : 'end')
}

const begin = () => { if (!tapsHeld()) write() }
const correct = () => { if (!tapsHeld()) show(missed.value.length ? 'fix' : 'end') }
const goHome = () => { if (!tapsHeld()) router.push('/') }

/** Where it stands. Not before the words are there (DataGate): put together without them it would ask none. */
function open () {
  holdTaps()
  // finished, and not all of it gone through: where it was left (a new paper that is ready goes before it)
  const done = session.paperDone
  if (done && !session.round.ready) {
    run.value = done
    result.value = done.done
    missed.value = missedOf(done)
    fixAt.value = done.fixed
    stage.value = done.fixed ? 'fix' : 'result'
    return
  }
  run.value = session.openPaper()
  // every answer is in, but the page ended before the paper was closed
  if (run.value && !item.value) return finish()
  if (run.value) return write()
  if (session.round.ready) {
    const paper = composePaper(session.paperContext(), { words: wordItems, lessons: lessonItems, listen: listenItems })
    if (paper.items.length) run.value = newRun(paper)
  }
  stage.value = run.value ? 'intro' : 'closed'
  // its sentences are fetched while the first page is read (v7.0.5)
  if (run.value) prefetch(listenSounds(run.value.items), { urgent: true })
}
onMounted(() => session.startClock())
onUnmounted(() => session.stopClock())
</script>

<template>
  <div class="view" data-screen="exam" :data-step="stage">
    <SessionHeader
      :title="title"
      :current="stage === 'run' ? at + 1 : stage === 'fix' ? fixAt + 1 : 0"
      :total="stage === 'run' ? run.items.length : stage === 'fix' ? missed.length : 0"
      exit-to="/" :exit-label="stage === 'run' ? '離開（作答會保留）' : '離開'"
    />

    <DataGate v-if="!stage" @ready="open" />
    <main v-else class="shell exam" :class="{ 'exam--sheet': stage !== 'run' && stage !== 'fix' }">
      <!-- ============ the cover ============ -->
      <template v-if="stage === 'intro'">
        <section class="sheet card">
          <div class="sheet__top">
            <div>
              <h1 class="sheet__t zh">第 {{ run.n }} 輪考卷</h1>
              <p class="sheet__m zh"><span>都是練過的，</span><span>看看留住多少。</span></p>
            </div>
            <Seal text="試" tone="ink" :size="84" />
          </div>
          <ul class="parts">
            <li v-for="s in parts" :key="s.key" class="zh">{{ s.title }}<b><span class="fig">{{ s.n }}</span> 題</b></li>
          </ul>
          <ul class="notes zh">
            <li>共 {{ run.items.length }} 題，不計時，不會的可以跳過。</li>
            <li>寫完才看得到對錯。</li>
            <li>隨時可以離開，會留著。</li>
          </ul>
        </section>
        <button class="btn btn--primary btn--block go zh" data-next @click="begin">
          <span>開始作答</span><span class="go__min">約 {{ PAPER_MINUTES }} 分鐘</span>
        </button>
      </template>

      <!-- ============ writing it ============ -->
      <component :is="PARTS[item.type].is" v-else-if="stage === 'run' && item" :key="at" :item="item" @answer="onAnswer" />

      <!-- ============ the same sheet, marked ============ -->
      <template v-else-if="stage === 'result'">
        <section class="sheet card">
          <p class="sheet__k zh">第 {{ result.row.n }} 輪考卷<span>{{ dateOf(result.row.day) }}</span></p>
          <div class="sheet__top">
            <p class="score"><b class="fig">{{ result.pct }}</b><span class="zh">分</span></p>
            <Seal class="stamped" :text="gradeOf(result.pct).seal" :tone="GRADE_SEAL_TONE" :size="100" stamp />
          </div>
          <h1 class="sheet__kept zh">{{ keptLine(result.sections) }}</h1>
          <p v-if="beside" class="sheet__m zh">{{ beside }}</p>
          <ul class="parts">
            <li v-for="(pair, key) in result.sections" :key="key" class="zh">{{ SECTION_TITLE[key] }}<b class="fig">{{ pair[0] }}<small>/{{ pair[1] }}</small></b></li>
          </ul>
        </section>
        <button class="btn btn--primary btn--block zh" data-next @click="correct">{{ missed.length ? `訂正 ${missed.length} 題` : '繼續' }}</button>
        <button v-if="missed.length" class="btn btn--quiet btn--block zh" data-act="home" @click="goHome">先回首頁</button>
      </template>

      <!-- ============ 訂正: one at a time, as an answer sheet shows a miss ============ -->
      <section v-else-if="stage === 'fix' && fix" :key="fixAt" class="fix card">
        <p v-if="asked.length" class="fix__ask"><template v-for="(p, i) in asked" :key="i"><i v-if="p.gap" class="fix__gap" /><template v-else>{{ p.t }}</template></template></p>
        <p v-if="fix.follow.mine" class="fix__line fix__line--mine"><PenMark kind="wrong" :size="22" /><span class="sr">你的答案：</span><s>{{ fix.follow.mine }}</s></p>
        <p v-else class="fix__skip zh">這一題跳過了</p>
        <p class="fix__line fix__line--right"><PenMark kind="right" :size="22" /><span class="sr">正確答案：</span><span class="fix__t" :class="{ 'fix__t--off': covered }">{{ fix.follow.right }}</span></p>
        <p v-if="why" class="fix__why zh" data-reason v-html="why" />
        <p v-if="fix.follow.hook" class="fix__hook zh">{{ fix.follow.hook }}</p>
        <FollowUp v-if="fix.follow.q || fix.follow.evidence" class="fix__next" :follow="fix.follow" @done="nextFix" @secret="covered = $event" />
        <button v-else class="btn btn--primary btn--block zh fix__next" data-next @click="tapsHeld() || nextFix()">繼續</button>
      </section>

      <!-- ============ the next round has begun ============ -->
      <template v-else-if="stage === 'end'">
        <section class="sheet card">
          <div class="sheet__top">
            <div>
              <p v-if="missed.length" class="sheet__k zh">訂正完了</p>
              <h1 class="sheet__t zh">第 {{ session.round.n }} 輪開始</h1>
              <p v-if="session.round.points" class="sheet__m zh"><span>多練的 {{ session.round.points }} 分，</span><span>帶過來了。</span></p>
            </div>
            <Bowl :level="session.round.points / session.round.goal" :size="92">
              <b class="fig ball__n">{{ session.round.points }}</b><small class="ball__s">/ {{ session.round.goal }}</small>
            </Bowl>
          </div>
          <p class="sheet__last zh"><span v-if="missed.length">錯的會先回來複習。</span><span>今天這樣就夠了，想練再練。</span></p>
        </section>
        <button class="btn btn--primary btn--block zh" data-next @click="goHome">回首頁</button>
      </template>

      <!-- ============ the round is not full ============ -->
      <template v-else-if="stage === 'closed'">
        <section class="sheet card">
          <div class="sheet__top">
            <div>
              <p class="sheet__k zh">第 {{ session.round.n }} 輪</p>
              <h1 class="sheet__t zh">{{ session.round.ready ? '還沒有考卷' : `再 ${session.round.left} 分` }}</h1>
              <p class="sheet__m zh"><template v-if="session.round.ready">先學幾個字，才有東西考。</template><template v-else><span>滿了就有考卷，</span><span>什麼時候寫都可以。</span></template></p>
            </div>
            <Bowl :level="Math.min(1, session.round.points / session.round.goal)" :size="92">
              <b class="fig ball__n">{{ session.round.points }}</b><small class="ball__s">/ {{ session.round.goal }}</small>
            </Bowl>
          </div>
          <p v-if="last" class="sheet__last zh"><span>上一張是第 {{ last.n }} 輪，<b>{{ last.pct }} 分</b></span><Seal :text="gradeOf(last.pct).seal" :size="28" /></p>
        </section>
        <RouterLink to="/" class="btn btn--primary btn--block zh">回首頁</RouterLink>
        <RouterLink v-if="last" to="/stats" class="btn btn--quiet btn--block zh">看歷次成績</RouterLink>
      </template>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.exam { display: flex; flex-direction: column; gap: var(--sp-4); padding-top: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-5)); }
/* one sheet on the screen, a little above its middle (464: the header, the tallest sheet and its button) */
.exam--sheet { padding-top: clamp(var(--sp-3), calc((100dvh - env(safe-area-inset-top) - 464px) * 0.4), 160px); }

/* ---- the sheet ---- */
.sheet { display: flex; flex-direction: column; gap: 10px; padding: 20px 20px 18px 22px; }
/* (the seal and the ball are its picture; the leaf in the corner would touch them) */
.sheet.card::after { content: none; }
.sheet__top { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); }
.sheet__k { display: flex; justify-content: space-between; gap: var(--sp-3); font-size: var(--step--1); font-weight: 600; line-height: 1.5; color: var(--ink-2); }
.sheet__t { font-size: 1.75rem; font-weight: 800; letter-spacing: -0.015em; line-height: 1.25; }
.sheet__m { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.5; margin-top: 2px; }
/* a line breaks between its clauses, not inside one */
.sheet__m span { display: inline-block; }
.sheet__kept { font-size: 1.375rem; font-weight: 800; letter-spacing: -0.01em; line-height: 1.35; }
.sheet__kept + .sheet__m { margin-top: -6px; }
.sheet__last { display: flex; align-items: center; flex-wrap: wrap; gap: 0 6px; padding-top: 12px; border-top: 1px solid var(--rule); font-size: 0.9375rem; line-height: 1.6; color: var(--ink-2); }
.sheet__last b { color: var(--ink); }

/* its three parts: how many questions there are — and then how many were right */
.parts { display: flex; margin-top: 4px; padding: 14px 0 12px; border: solid var(--rule); border-width: 1px 0; }
.parts:last-child { border-bottom: 0; padding-bottom: 0; }
.parts li { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 1px; font-size: var(--step--1); color: var(--ink-2); line-height: 1.5; }
.parts li + li { box-shadow: inset 1px 0 0 var(--rule); }
.parts b { font-size: 0.9375rem; font-weight: 600; line-height: 1.3; }
.parts .fig { font-size: 1.5rem; font-weight: 700; color: var(--ink); }
.parts small { font-size: 1rem; font-weight: 600; color: var(--ink-2); margin-left: 1px; }

.notes { display: flex; flex-direction: column; gap: 4px; font-size: 0.9375rem; line-height: 1.55; }
.notes li { position: relative; padding-left: 15px; }
.notes li::before { content: ''; position: absolute; left: 1px; top: 0.62em; width: 5px; height: 5px; border-radius: 50%; background: var(--gold); }

.go { justify-content: space-between; padding: 0 22px 0 26px; font-size: 1.1875rem; }
.go__min { font-size: var(--step--1); font-weight: 500; opacity: 0.8; }

.score { display: flex; align-items: baseline; gap: 6px; line-height: 1; }
.score b { font-size: 4.75rem; font-weight: 700; letter-spacing: -0.03em; }
.score span { font-size: var(--step-1); font-weight: 600; color: var(--ink-2); }
/* the mark is read first, then the seal comes down */
.stamped :deep(img), .stamped :deep(.seal__t) { animation-delay: 0.45s; }

.ball__n { display: block; font-size: 1.5rem; line-height: 1; }
.ball__s { display: block; margin-top: 4px; font-family: var(--font-fig); font-size: 0.75rem; line-height: 1; font-weight: 600; color: var(--ink-2); }

/* ---- 訂正 ---- */
.fix { display: flex; flex-direction: column; gap: 6px; padding: 16px 20px 20px; }
.fix__ask { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; text-wrap: pretty; margin-bottom: 4px; padding-right: 8px; }
.fix__gap { display: inline-block; width: 3.4em; height: 1.1em; margin: 0 3px; border-bottom: 2px solid var(--pen); vertical-align: -0.15em; }
.fix__line { display: flex; align-items: flex-start; gap: 10px; min-height: 26px; font-family: var(--font-word); line-height: 1.35; }
.fix__line > :last-child { min-width: 0; overflow-wrap: anywhere; }
.fix__line--mine { color: var(--redpen); }
.fix__line--mine s { text-decoration-thickness: 1px; }
.fix__line--right { color: var(--jade-ink); font-size: var(--step-1); font-weight: 700; }
.fix__line--right .pm { margin-top: 2px; }
/* covered while it is built from memory: the line keeps its height, so the tiles stay where they are; the bar is as wide whatever is under it */
.fix__t { position: relative; }
.fix__t--off { visibility: hidden; }
.fix__t--off::after { content: ''; visibility: visible; position: absolute; left: 0; top: 0.1em; width: 6.5em; height: 1.15em; border-radius: 6px; background: var(--surface-3); }
.fix__skip { font-size: var(--step--1); line-height: 1.6; color: var(--ink-3); }
.fix__why { font-weight: 600; line-height: 1.5; margin-top: 2px; }
.fix__why :deep(.cl) { display: inline-block; max-width: 100%; }
.fix__why :deep(code) { font-family: var(--font-word); }
.fix__hook { font-size: var(--step--1); line-height: 1.5; color: var(--ink-2); text-wrap: pretty; }
.fix__next { margin-top: 10px; }
@media (max-height: 700px) {
  .fix { --fu-stem: 1.0625rem; --fu-opt: 44px; --fu-air: 6px; margin-top: -4px; padding: 12px 18px 14px; }
  .fix__ask { font-size: 1rem; line-height: 1.45; }
}
</style>
