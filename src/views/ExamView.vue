<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useGrammar } from '@/stores/grammar'
import { useSettings } from '@/stores/settings'
import { useSession } from '@/stores/session'
import { useAuth } from '@/stores/auth'
import { scoped } from '@/lib/userScope'
import { composeExam, scoreExam, addExam, examState, gradeOf, gradeLine, weekKey, GRADE_SEAL_TONE } from '@/lib/exam'
import { taskFor } from '@/lib/tasks'
import { feedbackFor, CAUSES } from '@/lib/explain'
import { gradeFromAnswer, LADDER } from '@/lib/wordsrs'
import { GRAMMAR_BY_ID } from '@/data/grammar'
import { sfx } from '@/lib/sfx'
import { prefetch } from '@/lib/tts'
import { examSentences } from '@/lib/dayAudio'
import SessionHeader from '@/components/SessionHeader.vue'
import WordGame from '@/components/games/WordGame.vue'
import GrammarGame from '@/components/grammar/GrammarGame.vue'
import WordWhy from '@/components/WordWhy.vue'
import AudioButton from '@/components/AudioButton.vue'
import Seal from '@/components/ui/Seal.vue'

/**
 * 週考 (v7; Friday to Sunday from v7.1) — the week's one paper. What it is made of and why is in
 * lib/exam.js; this screen runs it:
 *
 *   intro    what is in the paper, and the rules: no feedback until the end
 *   run      one item at a time, section by section; each answer is graded
 *            for the scheduler as it is given, so leaving half-way loses
 *            nothing, and coming back resumes at the next item
 *   result   the seal, the score by section, last week beside it, and then
 *            every miss with its cause and explanation — the part of a test
 *            that teaches
 *
 * Opened on a class day (Monday to Thursday) it shows the last result instead of a paper.
 */
const words = useWords()
const progress = useProgress()
const grammar = useGrammar()
const settings = useSettings()
const session = useSession()
const auth = useAuth()
const router = useRouter()

const stage = ref('intro')         // intro | section | run | result | closed
const paper = ref(null)
const answers = ref([])            // { section, index, correct, cause, given, other, picked, unknown }
const sIdx = ref(0)
const iIdx = ref(0)
const startedAt = ref(0)
const result = ref(null)

const exams = computed(() => settings.state.exams || [])
const st = computed(() => examState({ now: progress.now, exams: exams.value, enabled: settings.state.weekendExam !== false }))
const last = computed(() => exams.value[exams.value.length - 1] || null)
/** The last paper, said in words for the closed page: 12/4 的週考 55 分 (its week's Monday for an old row) */
const lastLine = computed(() => {
  const e = last.value
  if (!e) return ''
  const [, m, d] = String(e.day || e.week).split('-').map(Number)
  return `上一次是 ${m}/${d} 的${e.monthly ? '月考' : '週考'}：${e.pct} 分，蓋了「${gradeOf(e.pct).seal}」。`
})
const previous = computed(() => {
  const list = exams.value.filter(e => e.week !== (result.value?.week || st.value.week))
  return list[list.length - 1] || null
})

const KEY = () => scoped('ngsl.exam', auth.userId)
function saveRun () {
  // the paper itself is kept: answering changes the cards it was drawn from,
  // and a paper composed again half-way would not be the same paper
  try { localStorage.setItem(KEY(), JSON.stringify({ week: paper.value.week, paper: paper.value, answers: answers.value, startedAt: startedAt.value })) } catch { /* ignore */ }
}
function readRun () {
  try { const r = JSON.parse(localStorage.getItem(KEY()) || 'null'); return r?.week === weekKey(progress.now) ? r : null } catch { return null }
}

const pool = computed(() => {
  const ids = [...progress.cards.keys()].slice(-600)
  return words.getMany(ids).filter(w => w.meanings?.length)
})

function compose () {
  paper.value = composeExam({
    now: progress.now, cards: progress.cards.values(), reviews: progress.reviews,
    wordOf: id => words.get(id), forms: words.forms,
    grammar: grammar.learned, weakness: grammar.weakness, monthly: st.value.monthly
  })
}

// v7.0.5: the dictation sentences are made, in the paper's order, while the
// cover is read — each one used to be asked for as its item appeared, and
// the item played it at once: a wait of several seconds on every dictation
watch(paper, p => {
  if (p) prefetch(examSentences({ paper: p, wordOf: id => words.get(id), forms: words.forms, frames: words.frames }), { urgent: true })
})

const section = computed(() => paper.value?.sections[sIdx.value] || null)
const item = computed(() => section.value?.items[iIdx.value] || null)
const itemWord = computed(() => (item.value?.type === 'word' ? words.get(item.value.wordId) : null))
const doneCount = computed(() => answers.value.length)
const minutes = computed(() => Math.max(10, Math.round((paper.value?.total || 0) * 0.55)))

function begin () {
  const run = readRun()
  if (run?.paper?.sections?.length) paper.value = run.paper
  if (!paper.value) compose()
  if (run?.answers?.length) {
    answers.value = run.answers
    startedAt.value = run.startedAt || Date.now()
    // resume at the first unanswered item
    let n = run.answers.length
    for (let s = 0; s < paper.value.sections.length; s++) {
      const len = paper.value.sections[s].items.length
      if (n < len) { sIdx.value = s; iIdx.value = n; stage.value = n === 0 ? 'section' : 'run'; return }
      n -= len
    }
    return finish()
  }
  answers.value = []
  startedAt.value = Date.now()
  sIdx.value = 0; iIdx.value = 0
  stage.value = 'section'
  saveRun()
}

function record (a) {
  answers.value = [...answers.value, { section: section.value.key, index: iIdx.value, ...a }]
  saveRun()
}

function onWord (a) {
  const it = item.value
  // v7.3: a listening item whose sound never played is left out of the paper: no review, no mark
  if (a.void) return record({ correct: false, void: true, kind: a.kind })
  // every answer in the paper is the word's review for the day. It was asked
  // above its rung, so a miss does not cost the rung it had; a hit earns the
  // rung it was asked at.
  const rung = LADDER.find(l => l.key === (it.mode === 'dictation' ? 'listen' : it.mode))
  progress.gradeCard(it.wordId, gradeFromAnswer(a), {
    mode: rung.key, elapsedMs: a.elapsedMs,
    level: a.correct ? Math.max(it.level, rung.level) : it.level,
    // asked BELOW its rung (a listening item for a word that is already
    // spelled): a hit is a review, not a promotion
    hold: a.correct && rung.level < it.level,
    keepRung: !a.correct, cause: a.cause, given: a.given, confusedWith: a.confusedWith, task: a.kind, sent: a.sent, hinted: a.hinted, guessed: a.guessed, unknown: a.unknown
  })
  if (a.correct) progress.clearWordErrors(it.wordId)
  record({ correct: a.correct, unknown: a.unknown, cause: a.cause || '', given: a.given || '', other: a.confusedWith || null, kind: a.kind })
}
function onGrammar (a) {
  grammar.observe(a.pointId, a.correct)
  record({ correct: a.correct, picked: a.picked, cause: '' })
}

function next () {
  if (iIdx.value + 1 < section.value.items.length) { iIdx.value++; return }
  if (sIdx.value + 1 < paper.value.sections.length) { sIdx.value++; iIdx.value = 0; stage.value = 'section'; return }
  finish()
}

function finish () {
  result.value = scoreExam(paper.value, answers.value)
  settings.set({ exams: addExam(exams.value, result.value, { at: Date.now(), ms: Date.now() - (startedAt.value || Date.now()) }) })
  session.markDone('exam')
  try { localStorage.removeItem(KEY()) } catch { /* ignore */ }
  sfx('win')
  stage.value = 'result'
}

/* ---------------- the review: every miss, explained ---------------- */
const SECTION_TITLE = { listen: '聽力', vocab: '字彙', grammar: '文法' }
const review = computed(() => {
  if (!paper.value) return []
  const out = []
  for (const a of answers.value) {
    if (a.correct || a.void) continue
    const sec = paper.value.sections.find(s => s.key === a.section)
    const it = sec?.items[a.index]
    if (!it) continue
    if (it.type === 'word') {
      const w = words.get(it.wordId)
      if (!w) continue
      const task = taskFor({ word: w, mode: it.mode, pool: pool.value, forms: words.forms, frames: words.frames, seed: it.seed, turn: it.turn })
      const other = a.other ? words.get(a.other) : null
      const verdict = { correct: false, unknown: !!a.unknown, given: a.given || '', givenId: a.other || null, rel: a.cause === 'family' ? 'family' : '', formSlip: false, hinted: false }
      out.push({ key: `${a.section}${a.index}`, sec: a.section, kind: 'word', word: w, task, given: a.given, unknown: a.unknown, fb: feedbackFor({ task, verdict, word: w, other, forms: words.forms, card: progress.cardOf(w.id), chunksOf: words.chunksOf, zhOf: words.zhOf, exam: true }) })
    } else {
      const point = GRAMMAR_BY_ID[it.pointId]
      out.push({ key: `${a.section}${a.index}`, sec: a.section, kind: 'grammar', item: it, picked: a.picked, point })
    }
  }
  return out
})
const causeList = computed(() => Object.entries(result.value?.causes || {})
  // 聽力 is also a section of the paper: the cause is called by what happened (v8.0 QA)
  .filter(([k]) => CAUSES[k]).map(([k, n]) => ({ key: k, n, label: k === 'listening' ? '聽不出來' : CAUSES[k].label, tip: CAUSES[k].tip })).sort((a, b) => b.n - a.n))
const grade = computed(() => gradeOf(result.value?.pct ?? last.value?.pct ?? 0))
const delta = computed(() => (result.value && previous.value ? result.value.pct - previous.value.pct : null))
const pctOf = pair => (pair?.[1] ? Math.round((pair[0] / pair[1]) * 100) : 0)

onMounted(() => {
  session.startClock()
  if (st.value.done) { stage.value = 'closed'; return }
  if (!st.value.examDay || !st.value.enabled) { stage.value = 'closed'; return }
  const run = readRun()
  if (run?.paper?.sections?.length) paper.value = run.paper
  else compose()
  if (!paper.value.total) { stage.value = 'closed'; return }
  if (run?.answers?.length) begin()
})
onUnmounted(() => session.stopClock())
</script>

<template>
  <div class="view">
    <SessionHeader
      :title="st.monthly ? '月考' : '週考'"
      :current="stage === 'run' || stage === 'section' ? doneCount + (stage === 'run' ? 1 : 0) : 0"
      :total="stage === 'run' || stage === 'section' ? paper.total : 0"
      exit-to="/" exit-label="離開（作答會保留）"
    />

    <main class="shell exam">
      <!-- ============ intro ============ -->
      <template v-if="stage === 'intro' && paper">
        <section class="ex__intro">
          <Seal :text="st.monthly ? '月' : '試'" tone="ink" :size="84" />
          <h1 class="ex__title zh">{{ st.monthly ? '這個月的月考' : '這一週的週考' }}</h1>
          <p class="ex__lead zh">{{ '星期五到日沒有課表，也不用複習——只有這一份考卷，五、六、日哪一天寫都可以。' + (st.monthly ? '每個月第一次的考卷比較長，也會多考一些以前學的。' : '') }}</p>
        </section>

        <ol class="ex__plan card">
          <li v-for="(s, i) in paper.sections" :key="s.key">
            <b class="fig">{{ i + 1 }}</b>
            <span class="zh"><strong>{{ s.title }}</strong><small>{{ s.note }}</small></span>
            <em class="num">{{ s.items.length }} 題</em>
          </li>
        </ol>

        <ul class="ex__rules zh">
          <li>共 {{ paper.total }} 題，大約 {{ minutes }} 分鐘，不計時。</li>
          <li><strong>寫完才看得到對錯與詳解</strong>——考試的時候專心回想，不要靠提示。</li>
          <li>題目比平常高一階：平常用選的字，這裡要拼；平常用拼的，這裡要打。</li>
          <li>不會的可以「跳過」（算錯）。每一題都算一次複習，錯的星期一會先回來。</li>
          <li>中途離開沒關係，回來會接著寫。</li>
        </ul>

        <button class="btn btn--primary btn--block zh" @click="begin">開始作答</button>
      </template>

      <!-- ============ section opener ============ -->
      <template v-else-if="stage === 'section' && section">
        <section class="ex__sec">
          <p class="ex__part zh">第 {{ sIdx + 1 }} 部分　共 {{ paper.sections.length }} 部分</p>
          <h2 class="ex__sectitle zh">{{ section.title }}</h2>
          <p class="ex__lead zh">{{ section.note }}</p>
          <p class="ex__count num">{{ section.items.length }} 題</p>
        </section>
        <button class="btn btn--primary btn--block zh" @click="stage = 'run'">{{ sIdx === 0 ? '開始' : '繼續' }}</button>
      </template>

      <!-- ============ run ============ -->
      <template v-else-if="stage === 'run' && item">
        <div class="ex__hud zh">
          <span class="chip chip--plain">{{ section.title }} {{ iIdx + 1 }}/{{ section.items.length }}</span>
          <span class="dim">考完才對答案</span>
        </div>
        <WordGame
          v-if="item.type === 'word' && itemWord"
          :key="`${sIdx}:${iIdx}`"
          :word="itemWord" :mode="item.mode" :pool="pool" :seed="item.seed" :turn="item.turn"
          exam
          @answer="onWord" @next="next"
        />
        <GrammarGame
          v-else-if="item.type !== 'word'"
          :key="`g${sIdx}:${iIdx}`"
          :item="item" :seed="paper.seed + iIdx" :show-point="false"
          exam
          @answer="onGrammar" @next="next"
        />
      </template>

      <!-- ============ result ============ -->
      <template v-else-if="stage === 'result' && result">
        <section class="ex__result">
          <Seal :text="grade.seal" :tone="GRADE_SEAL_TONE" :size="112" stamp />
          <p class="ex__score"><b class="fig">{{ result.pct }}</b><span class="zh">分</span></p>
          <p class="ex__line zh">{{ result.right }} / {{ result.total }} 題。{{ gradeLine(result.pct, result.monthly) }}</p>
          <p v-if="delta !== null" class="ex__delta zh" :class="delta >= 0 ? 'up' : 'down'">
            比上一次{{ delta >= 0 ? '高' : '低' }} <b class="num">{{ Math.abs(delta) }}</b> 分
          </p>
        </section>

        <div class="ex__bars card">
          <div v-for="(pair, key) in result.sections" :key="key" class="exbar">
            <span class="zh">{{ SECTION_TITLE[key] }}</span>
            <span class="bar"><span class="bar__fill" :style="{ width: pctOf(pair) + '%' }" /></span>
            <span class="num">{{ pair[0] }}/{{ pair[1] }}</span>
          </div>
        </div>

        <section v-if="causeList.length" class="ex__causes card">
          <h3 class="zh">單字題錯在哪一類<span class="dim">（聽力＋字彙）</span></h3>
          <div v-for="c in causeList" :key="c.key" class="excause">
            <p class="zh"><span class="chip chip--amber">{{ c.label }}</span><b class="num">{{ c.n }}</b> 題</p>
            <p class="zh dim">{{ c.tip }}</p>
          </div>
        </section>

        <section v-if="review.length" class="ex__review">
          <h3 class="zh">逐題檢討<span class="dim">　只列錯的 {{ review.length }} 題</span></h3>
          <article v-for="r in review" :key="r.key" class="rv card">
            <p class="rv__sec zh">{{ SECTION_TITLE[r.sec] }}<span v-if="r.kind === 'word'">・{{ r.task.label }}</span></p>
            <template v-if="r.kind === 'word'">
              <p v-if="r.task.sentence" class="rv__s">
                {{ r.task.sentence.before }}<mark>{{ r.task.sentence.answer }}</mark>{{ r.task.sentence.after }}
                <AudioButton :text="r.task.sentence.en" size="sm" />
              </p>
              <p v-else-if="r.task.colloc" class="rv__s">{{ r.task.colloc.before }}<mark>{{ r.task.colloc.answer }}</mark>{{ r.task.colloc.after }}</p>
              <p class="rv__w"><b class="en">{{ r.word.headword }}</b><span class="rv__pos">{{ r.task.pos }}</span><span class="zh">{{ r.task.fullGloss }}</span></p>
              <p v-if="r.task.sentence?.zh" class="zh dim rv__zh">{{ r.task.sentence.zh }}</p>
              <p class="rv__mine zh">你的答案：<s v-if="r.given" class="en">{{ r.given }}</s><span v-else>{{ r.unknown ? '跳過' : '（沒有作答）' }}</span></p>
              <WordWhy :fb="r.fb" :usage="r.task.sentence?.m ? '' : r.word.usage" compact />
            </template>
            <template v-else>
              <p class="rv__s">{{ r.item.q.replace('_____', '＿＿＿') }}</p>
              <p class="rv__w"><b class="en">{{ r.item.options[r.item.answer] }}</b><span v-if="r.item.zh" class="zh dim">{{ r.item.zh }}</span></p>
              <p class="rv__mine zh">你的答案：<s v-if="r.picked != null" class="en">{{ r.item.options[r.picked] }}</s><span v-else>跳過</span></p>
              <p v-if="r.picked != null && r.item.why?.[r.picked]" class="rv__why zh">{{ r.item.why[r.picked] }}</p>
              <p class="zh rv__ex">{{ r.item.explain }}</p>
              <p v-if="r.point" class="rv__pt zh">這題考：{{ r.point.title.split('：')[0] }}</p>
            </template>
          </article>
        </section>
        <p v-else class="ex__perfect zh">全對。{{ result.monthly ? '這個月' : '這一週' }}學的都在。</p>

        <button class="btn btn--primary btn--block zh" @click="router.push('/')">回首頁</button>
        <p class="ex__after zh">這一週到這裡就結束了。想多練，課程和遊戲都開著；星期一照常上課。</p>
      </template>

      <!-- ============ closed: a class day, or already taken ============ -->
      <template v-else>
        <section class="ex__intro">
          <!-- v8.0 QA: this week's seal once it is earned; until then 試 — last week's grade is said in words below -->
          <Seal v-if="st.done" :text="gradeOf(st.done.pct).seal" :tone="GRADE_SEAL_TONE" :size="84" />
          <Seal v-else :text="st.monthly ? '月' : '試'" tone="ink" :size="84" />
          <h1 class="ex__title zh">{{ st.done ? `這一週的${st.monthly ? '月考' : '週考'}寫完了` : (st.monthly ? '月考' : '週考') }}</h1>
          <p v-if="st.done" class="ex__lead zh">成績 <b class="fig">{{ st.done.pct }}</b> 分。星期五到日不用複習，星期一見。</p>
          <p v-else-if="!st.enabled" class="ex__lead zh">週考目前是關閉的，可以到「設定」打開。</p>
          <p v-else-if="!st.examDay" class="ex__lead zh">考卷在星期五、六、日開放：這一週學過的字與文法，加上以前的，一次考完。</p>
          <p v-else class="ex__lead zh">還沒有學過的字可以考。先上幾天課，下個星期五再來。</p>
          <p v-if="!st.done && last" class="ex__lead zh">{{ lastLine }}</p>
        </section>
        <RouterLink to="/stats" class="btn btn--ghost btn--block zh">看歷次成績</RouterLink>
        <RouterLink to="/" class="btn btn--quiet btn--block zh">回首頁</RouterLink>
      </template>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.exam { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.en { font-family: var(--font-word); }

.ex__intro, .ex__sec, .ex__result { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--sp-3); padding-top: var(--sp-5); }
.ex__title, .ex__sectitle { font-size: var(--step-3); font-weight: 800; letter-spacing: 0.01em; }
.ex__lead { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; max-width: 34ch; }
.ex__part { font-size: var(--step--1); font-weight: 600; color: var(--pen); letter-spacing: 0.06em; }
.ex__count { font-size: var(--step-1); color: var(--ink-2); }

.ex__plan { display: flex; flex-direction: column; padding: 6px var(--sp-4); }
.ex__plan li { display: grid; grid-template-columns: 30px 1fr auto; align-items: center; gap: 12px; padding: 12px 0; }
.ex__plan li + li { box-shadow: inset 0 1px 0 var(--rule); }
.ex__plan b { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1px var(--rule-strong); font-size: var(--step-0); }
.ex__plan strong { display: block; font-size: var(--step-0); }
.ex__plan small { display: block; font-size: var(--step--2); color: var(--ink-2); line-height: 1.5; }
.ex__plan em { font-style: normal; color: var(--ink-2); font-size: var(--step--1); }

.ex__rules { display: flex; flex-direction: column; gap: 8px; padding: 0 6px; font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }
.ex__rules li { padding-left: 16px; position: relative; }
.ex__rules li::before { content: ''; position: absolute; left: 2px; top: 0.72em; width: 5px; height: 5px; border-radius: 50%; background: var(--gold); }
.ex__rules strong { color: var(--ink); }

.ex__hud { display: flex; align-items: center; justify-content: space-between; font-size: var(--step--2); min-height: 26px; }

.ex__score { display: flex; align-items: baseline; gap: 4px; line-height: 1; margin-top: 4px; }
.ex__score b { font-size: 4.2rem; font-weight: 600; }
.ex__score span { font-size: var(--step-1); color: var(--ink-2); }
.ex__line { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; max-width: 32ch; }
.ex__delta { font-size: var(--step--1); font-weight: 600; padding: 3px 14px; border-radius: 999px; }
.ex__delta.up { background: var(--jade-wash); color: var(--jade); }
.ex__delta.down { background: var(--amber-wash); color: var(--amber); }

.ex__bars { display: flex; flex-direction: column; gap: 12px; padding: var(--sp-4); }
/* no corner leaf: it sat on the first bar's score (v8.0 QA) */
.ex__bars.card::after { content: none; }
.exbar { display: grid; grid-template-columns: 3em 1fr 3.2em; align-items: center; gap: 12px; font-size: var(--step--1); }
.exbar .num { text-align: right; color: var(--ink-2); }
.exbar .bar { height: 8px; border-radius: 4px; }
/* the fill is a span: as a block it takes its width (it showed nothing before v8) */
.exbar .bar__fill { display: block; }

.ex__causes { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-4); }
.ex__causes h3, .ex__review h3 { font-size: var(--step-0); font-weight: 700; }
.excause p:first-child { display: flex; align-items: baseline; gap: 8px; font-size: var(--step--1); }
.excause p:last-child { font-size: var(--step--1); line-height: 1.55; margin-top: 2px; }

.ex__review { display: flex; flex-direction: column; gap: var(--sp-3); }
.ex__review h3 .dim { font-weight: 400; font-size: var(--step--2); }
.rv { display: flex; flex-direction: column; gap: 6px; padding: var(--sp-4); }
.rv__sec { font-size: var(--step--2); font-weight: 700; color: var(--ink-3); }
.rv__s { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; }
.rv__s mark { background: var(--jade-wash); color: var(--jade-ink); padding: 0 4px; border-radius: 5px; font-weight: 700; }
.rv__s .audio { display: inline-grid; vertical-align: middle; margin-left: 4px; }
.rv__w { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: var(--step--1); }
.rv__w b { font-size: var(--step-1); color: var(--jade-ink); }
.rv__pos { font-family: var(--font-word); font-size: var(--step--2); color: var(--ink-3); }
.rv__zh { font-size: var(--step--1); }
.rv__mine { font-size: var(--step--1); color: var(--ink-2); }
.rv__mine s { color: var(--redpen); font-size: var(--step-0); }
.rv__why { padding: 8px 12px; border-radius: var(--r-inset); background: var(--amber-wash); font-size: var(--step--1); line-height: 1.6; }
.rv__ex { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }
.rv__pt { align-self: flex-start; font-size: var(--step--2); color: var(--ink-2); background: var(--sun-wash); padding: 2px 10px; border-radius: 999px; }
.ex__perfect { text-align: center; color: var(--jade); font-weight: 600; }
.ex__after { text-align: center; font-size: var(--step--2); color: var(--ink-3); line-height: 1.6; }
</style>
