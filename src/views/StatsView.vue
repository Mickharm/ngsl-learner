<script setup>
import { ref, computed, onMounted } from 'vue'
import { useProgress, todayKey } from '@/stores/progress'
import { useSettings } from '@/stores/settings'
import { useGrammar } from '@/stores/grammar'
import { useWords } from '@/stores/words'
import { TOTAL_WORDS, BANDS } from '@/config'
import { STATE } from '@/lib/srs'
import { isMasteredV2 as isMastered, ladderOf, PRODUCE_FROM } from '@/lib/wordsrs'
import { gradeOf } from '@/lib/exam'
import Seal from '@/components/ui/Seal.vue'

/**
 * Charts follow three rules that matter more than looks:
 *  - one y-axis per chart (volume and accuracy are separate charts, never a
 *    dual-axis overlay);
 *  - the card composition uses a single-hue sequential ramp, because
 *    learning → review → mastered is ordinal, not categorical;
 *  - the pale ramp steps always ship with a labelled legend, since they sit
 *    below 3:1 against the card surface on their own.
 */

const progress = useProgress()
const settings = useSettings()
const grammar = useGrammar()
const words = useWords()

const WEEKS = 8

/**
 * Measured retention (lib/pacing.js): of the reviews that came back after a
 * gap, the share still remembered — per task, because recognising a word and
 * spelling it are different memories and the weak one is where time belongs.
 */
const TASKS = [
  ['meaning', '看句選義'], ['listen', '聽音選義'], ['recall', '句中選字'], ['spell', '拼出來'], ['cloze', '打出來']
]
const ret = computed(() => progress.retention30)

/**
 * v7 — growth, measured the only honest way: the weekly papers. Each is a
 * cumulative, recall-heavy test taken cold, so the line they draw is what is
 * actually being kept — not how many buttons were pressed.
 */
const exams = computed(() => (settings.state.exams || []).slice(-12))
const examAvg = computed(() => (exams.value.length ? Math.round(exams.value.reduce((a, e) => a + e.pct, 0) / exams.value.length) : null))
const examTrend = computed(() => {
  const e = exams.value
  if (e.length < 2) return null
  return e[e.length - 1].pct - e[e.length - 2].pct
})
const weekLabel = w => { const [, m, d] = w.split('-'); return `${Number(m)}/${Number(d)}` }
/** Words by what the learner can DO with them: recognise, or produce. */
const canDo = computed(() => {
  let know = 0; let make = 0
  for (const c of progress.cards.values()) {
    if (c.state === STATE.NEW) continue
    if (ladderOf(c) >= PRODUCE_FROM) make++; else know++
  }
  return { know, make }
})
const retTasks = computed(() => TASKS
  .map(([key, label]) => ({ key, label, ...(ret.value.byMode[key] || { n: 0, right: 0, retention: null }) }))
  .filter(t => t.n > 0))
const weakestTask = computed(() => {
  const rated = retTasks.value.filter(t => t.retention !== null)
  if (rated.length < 2) return null
  return rated.reduce((a, b) => (b.retention < a.retention ? b : a))
})
const tip = ref(null)

// the store keeps 120 days (the streak is counted from them): only ask for more (v7.0.5)
onMounted(() => { if (WEEKS * 7 + 7 > 120) progress.loadHistory(WEEKS * 7 + 7) })

/* ---------------- daily series ---------------- */
const days = computed(() => {
  const map = new Map(progress.history.map(h => [h.day, h]))
  if (progress.today.total_count) map.set(progress.today.day, progress.today)

  const out = []
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  for (let i = WEEKS * 7 - 1; i >= 0; i--) {
    const d = new Date(start.getTime() - i * 86400000)
    const key = todayKey(d)
    const row = map.get(key)
    out.push({
      key,
      date: d,
      total: row?.total_count || 0,
      correct: row?.correct_count || 0,
      minutes: Math.round((row?.seconds || 0) / 60),
      accuracy: row?.total_count ? row.correct_count / row.total_count : null
    })
  }
  return out
})

const maxVolume = computed(() => Math.max(10, ...days.value.map(d => d.total)))
const activeDays = computed(() => days.value.filter(d => d.total > 0).length)

const overallAccuracy = computed(() => {
  const t = days.value.reduce((a, d) => a + d.total, 0)
  const c = days.value.reduce((a, d) => a + d.correct, 0)
  return t ? c / t : null
})

const totalMinutes = computed(() => days.value.reduce((a, d) => a + d.minutes, 0))

/* accuracy polyline over the days that have data */
const accuracyPath = computed(() => {
  const pts = days.value
    .map((d, i) => ({ i, a: d.accuracy }))
    .filter(p => p.a !== null)
  if (pts.length < 2) return null
  const n = days.value.length - 1
  const coords = pts.map(p => [(p.i / n) * 100, 100 - p.a * 100])
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const area = `${line} L${coords.at(-1)[0].toFixed(2)},100 L${coords[0][0].toFixed(2)},100 Z`
  return { line, area, last: coords.at(-1), points: coords }
})

/* ---------------- card composition ---------------- */
const composition = computed(() => {
  let learning = 0, review = 0, mastered = 0
  for (const c of progress.cards.values()) {
    if (isMastered(c)) mastered++
    else if (c.state === STATE.REVIEW) review++
    else learning++
  }
  const unseen = Math.max(0, settings.target - (learning + review + mastered))
  return [
    { key: 'mastered', label: '熟練', n: mastered, tone: 'c3' },
    { key: 'review', label: '複習中', n: review, tone: 'c2' },
    { key: 'learning', label: '學習中', n: learning, tone: 'c1' },
    { key: 'unseen', label: '未接觸', n: unseen, tone: 'c0' }
  ]
})

/* ---------------- forecast ---------------- */
const forecast = computed(() => {
  const buckets = Array.from({ length: 14 }, (_, i) => ({ i, n: 0 }))
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const t0 = start.getTime()
  for (const c of progress.cards.values()) {
    const day = Math.floor((c.dueAt - t0) / 86400000)
    if (day < 0) buckets[0].n++
    else if (day < 14) buckets[day].n++
  }
  return buckets
})
const maxForecast = computed(() => Math.max(5, ...forecast.value.map(b => b.n)))

/* ---------------- bands ---------------- */
const bands = computed(() => Object.values(BANDS).map(b => {
  let seen = 0
  for (let id = b.range[0]; id <= b.range[1]; id++) if (progress.cards.has(id)) seen++
  const total = b.range[1] - b.range[0] + 1
  return { ...b, seen, total, pct: (seen / total) * 100 }
}))

/* ---------------- pace ---------------- */
const pace = computed(() => {
  const recent = days.value.slice(-28).filter(d => d.total > 0)
  if (recent.length < 3) return null
  const newPerActiveDay = progress.stats.seen / Math.max(1, activeDays.value)
  const remaining = Math.max(0, settings.target - progress.stats.seen)
  const daysLeft = Math.ceil(remaining / Math.max(1, newPerActiveDay))
  return { newPerActiveDay, daysLeft, months: (daysLeft / 30).toFixed(1) }
})

const weekLabels = computed(() =>
  days.value.filter((_, i) => i % 7 === 0).map(d => `${d.date.getMonth() + 1}/${d.date.getDate()}`)
)

function showTip (payload, evt) {
  tip.value = payload
  evt?.stopPropagation?.()
}
</script>

<template>
  <main class="shell stats" @click="tip = null">
    <header class="stats__head">
      <h1 class="page-title zh">學習數據</h1>
    </header>

    <!-- headline numbers -->
    <section class="tiles">
      <div class="tile">
        <div class="tile__v num">{{ progress.stats.seen }}</div>
        <div class="tile__l zh">已學單字</div>
      </div>
      <div class="tile">
        <div class="tile__v num">{{ overallAccuracy === null ? '—' : Math.round(overallAccuracy * 100) + '%' }}</div>
        <div class="tile__l zh">{{ WEEKS }} 週正確率</div>
      </div>
      <div class="tile">
        <div class="tile__v num">{{ activeDays }}</div>
        <div class="tile__l zh">學習天數</div>
      </div>
      <div class="tile">
        <div class="tile__v num">{{ Math.round(totalMinutes / 60) }}<small>h</small></div>
        <div class="tile__l zh">累計時數</div>
      </div>
    </section>

    <!-- measured retention -->
    <!-- v7: the weekly papers (Friday to Sunday from v7.1) -->
    <section class="card card--pad chart exam">
      <div class="chart__head">
        <h2 class="chart__title zh">週考</h2>
        <span v-if="examAvg !== null" class="zh dim">平均 <b class="num">{{ examAvg }}</b> 分<template v-if="examTrend !== null">・最近一次{{ examTrend >= 0 ? '進步' : '退步' }} <b class="num">{{ Math.abs(examTrend) }}</b></template></span>
      </div>
      <template v-if="exams.length">
        <div class="exbars" role="img" :aria-label="`最近 ${exams.length} 次週考的成績`">
          <div v-for="e in exams" :key="e.week" class="exb">
            <span class="exb__n num">{{ e.pct }}</span>
            <span class="exb__col"><i :style="{ height: Math.max(4, e.pct) + '%' }" :class="{ 'exb--month': e.monthly }" /></span>
            <span class="exb__w num">{{ weekLabel(e.week) }}</span>
          </div>
        </div>
        <div class="seals" aria-label="御朱印帳">
          <span v-for="e in exams" :key="e.week" class="seals__i" :title="`${weekLabel(e.week)} 那一週：${e.pct} 分`">
            <Seal :text="gradeOf(e.pct).seal" :tone="e.pct >= 60 ? 'red' : 'ink'" :size="40" />
          </span>
        </div>
        <p class="note zh">每週一張考卷，蓋一個印：優（90 以上）、良、可、再。金色邊的長條是月考。這條線才是「真的記住多少」。</p>
      </template>
      <p v-else class="note zh">還沒有考過。星期五、六、日首頁會出現這一週的考卷，寫完這裡就會開始畫線、蓋印。</p>
      <div class="cando">
        <div><b class="fig">{{ canDo.make }}</b><span class="zh">拼得出、用得出</span></div>
        <div><b class="fig">{{ canDo.know }}</b><span class="zh">只認得</span></div>
      </div>
    </section>

    <section class="card card--pad ret">
      <div class="chart__head">
        <h2 class="chart__title zh">實測保留率</h2>
        <span class="chart__sub num">最近 30 天 · {{ ret.n }} 次複習</span>
      </div>
      <p v-if="ret.retention === null" class="ret__none zh">
        複習滿 20 次才算得出來（現在 {{ ret.n }} 次）。新單字當下的回想不算——那是練習，不是記憶。
      </p>
      <template v-else>
        <div class="ret__top">
          <b class="ret__big fig">{{ Math.round(ret.retention * 100) }}<small>%</small></b>
          <p class="ret__say zh">隔一段時間回來還記得的比例。排程瞄準 90%；每答對一次就換更難的考法，所以實測會低一些。</p>
        </div>
        <div class="ret__rows">
          <div v-for="t in retTasks" :key="t.key" class="ret__row">
            <span class="ret__l zh">{{ t.label }}</span>
            <span class="bar"><span class="bar__fill" :style="{ width: (t.retention === null ? 0 : t.retention * 100) + '%' }" /></span>
            <span class="ret__v num">{{ t.retention === null ? '—' : Math.round(t.retention * 100) + '%' }}</span>
            <span class="ret__n num">{{ t.n }} 次</span>
          </div>
        </div>
        <p v-if="weakestTask" class="ret__weak zh">最弱的是「{{ weakestTask.label }}」。這一級的字會自動多出現幾次，不用另外做什麼。</p>
      </template>
    </section>

    <!-- volume -->
    <section class="card card--pad chart">
      <div class="chart__head">
        <h2 class="chart__title zh">每日作答量</h2>
        <span class="chart__sub num">最近 {{ WEEKS }} 週</span>
      </div>

      <div class="cols" role="img" aria-label="每日作答量長條圖">
        <button
          v-for="d in days" :key="d.key"
          class="col"
          :class="{ 'col--zero': !d.total }"
          @click.stop="showTip({ title: d.key, lines: [`作答 ${d.total} 題`, d.accuracy === null ? '—' : `正確率 ${Math.round(d.accuracy * 100)}%`, `${d.minutes} 分鐘`] }, $event)"
        >
          <span class="col__bar" :style="{ height: Math.max(d.total ? 3 : 1, (d.total / maxVolume) * 100) + '%' }" />
        </button>
      </div>
      <div class="axis">
        <span v-for="(l, i) in weekLabels" :key="i" class="axis__t num">{{ l }}</span>
      </div>
    </section>

    <!-- accuracy (separate chart: never a second y-axis on the one above) -->
    <section class="card card--pad chart">
      <div class="chart__head">
        <h2 class="chart__title zh">正確率趨勢</h2>
        <span v-if="overallAccuracy !== null" class="chart__sub num">
          平均 {{ Math.round(overallAccuracy * 100) }}%
        </span>
      </div>

      <div v-if="accuracyPath" class="line-wrap">
        <svg class="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line v-for="y in [20, 40, 60, 80]" :key="y" class="grid" x1="0" :y1="y" x2="100" :y2="y" />
          <line class="grid grid--target" x1="0" y1="20" x2="100" y2="20" />
          <path class="area" :d="accuracyPath.area" />
          <path class="stroke" :d="accuracyPath.line" />
        </svg>
        <svg class="dots" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <circle class="tip-dot" :cx="accuracyPath.last[0]" :cy="accuracyPath.last[1]" r="1.6" />
        </svg>
        <span class="line__mark line__mark--hi zh">80% 目標</span>
      </div>
      <p v-else class="chart__empty zh">再累積幾天資料就會出現趨勢線</p>
    </section>

    <!-- composition -->
    <section class="card card--pad chart">
      <div class="chart__head">
        <h2 class="chart__title zh">2801 字掌握狀態</h2>
        <span class="chart__sub num">{{ ((progress.stats.seen / settings.target) * 100).toFixed(1) }}%</span>
      </div>

      <div class="stack-bar">
        <span
          v-for="seg in composition" :key="seg.key"
          class="seg" :class="`seg--${seg.tone}`"
          :style="{ flexGrow: Math.max(seg.n, 0) }"
          :title="`${seg.label} ${seg.n}`"
        />
      </div>

      <ul class="legend">
        <li v-for="seg in composition" :key="seg.key" class="legend__i">
          <i class="legend__sw" :class="`seg--${seg.tone}`" />
          <span class="legend__l zh">{{ seg.label }}</span>
          <span class="legend__n num">{{ seg.n }}</span>
        </li>
      </ul>

      <div class="hr" />

      <div class="bands">
        <div v-for="b in bands" :key="b.key" class="bandrow">
          <span class="chip" :class="b.key === 'B1' ? 'chip--jade' : b.key === 'B2' ? 'chip--violet' : 'chip--amber'">{{ b.label }}</span>
          <div class="bar grow"><div class="bar__fill" :style="{ width: b.pct + '%' }" /></div>
          <span class="bandrow__n num">{{ b.seen }}/{{ b.total }}</span>
        </div>
      </div>
    </section>

    <!-- forecast -->
    <section class="card card--pad chart">
      <div class="chart__head">
        <h2 class="chart__title zh">未來兩週複習量</h2>
        <span class="chart__sub num">{{ forecast.reduce((a, b) => a + b.n, 0) }} 張</span>
      </div>

      <div class="cols cols--wide">
        <button
          v-for="b in forecast" :key="b.i"
          class="col"
          @click.stop="showTip({ title: b.i === 0 ? '今天' : `${b.i} 天後`, lines: [`${b.n} 張卡片到期`] }, $event)"
        >
          <span class="col__bar col__bar--amber" :style="{ height: Math.max(b.n ? 3 : 1, (b.n / maxForecast) * 100) + '%' }" />
          <span v-if="b.i % 3 === 0" class="col__lbl num">{{ b.i === 0 ? '今' : b.i }}</span>
        </button>
      </div>
      <p class="chart__note zh">
        每天的量取決於你之前的評分。如果某天特別高，可以在設定調低「每日複習上限」，多的會自動順延。
      </p>
    </section>

    <!-- grammar + pace -->
    <section class="card card--pad chart">
      <h2 class="chart__title zh">文法與節奏</h2>
      <div class="kvs">
        <div class="kv"><span class="kv__k zh">文法點進度</span><span class="kv__v num">{{ grammar.stats.started }} / {{ grammar.stats.total }}</span></div>
        <div class="kv"><span class="kv__k zh">文法正確率</span><span class="kv__v num">{{ grammar.stats.accuracy === null ? '—' : Math.round(grammar.stats.accuracy * 100) + '%' }}</span></div>
        <div class="kv"><span class="kv__k zh">單字資料完成度</span><span class="kv__v num">{{ words.enrichedCount }} / {{ TOTAL_WORDS }}</span></div>
        <div class="kv"><span class="kv__k zh">連續學習</span><span class="kv__v num">{{ progress.streak }} 天</span></div>
      </div>

      <div v-if="pace" class="pace">
        <p class="pace__line zh">
          以目前的節奏，剩下的 <strong class="num">{{ Math.max(0, settings.target - progress.stats.seen) }}</strong> 個字
          大約還需要 <strong class="num">{{ pace.months }}</strong> 個月。
        </p>
        <p class="pace__sub zh">
          這是用「已學單字 ÷ 實際學習天數」推估的，跳過的日子不會算進去。
        </p>
      </div>
    </section>

    <!-- tooltip -->
    <Transition name="fade">
      <div v-if="tip" class="tip" @click.stop>
        <div class="tip__t num">{{ tip.title }}</div>
        <div v-for="(l, i) in tip.lines" :key="i" class="tip__l zh">{{ l }}</div>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.ret__none { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }
.ret__top { display: flex; align-items: center; gap: var(--sp-4); margin-bottom: var(--sp-3); }
.ret__big { font-size: 3.2rem; line-height: 1; font-weight: 500; }
.ret__big small { font-size: 0.45em; color: var(--ink-2); margin-left: 2px; }
.ret__say { font-size: var(--step--2); color: var(--ink-2); line-height: 1.6; }
.ret__rows { display: flex; flex-direction: column; gap: 10px; }
.ret__row { display: grid; grid-template-columns: 6.5em 1fr 3em 3.6em; gap: var(--sp-2); align-items: center; font-size: var(--step--2); }
.ret__l { color: var(--ink); font-weight: 600; }
.ret__v { text-align: right; font-size: var(--step--1); }
.ret__n { text-align: right; color: var(--ink-3); }
.ret__weak { margin-top: var(--sp-3); font-size: var(--step--2); color: var(--ink-2); line-height: 1.6; }
.stats { display: flex; flex-direction: column; gap: var(--sp-4); }
.stats__head { display: flex; flex-direction: column; gap: 3px; margin-bottom: var(--sp-1); }

/* tiles */
.tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sp-2); }
.tile { padding: var(--sp-3) var(--sp-2); text-align: center; -webkit-backdrop-filter: blur(20px) saturate(140%); backdrop-filter: blur(20px) saturate(140%); }
.tile__v { font-size: var(--step-1); line-height: 1.15; }
.tile__v small { font-size: var(--step--2); color: var(--ink-3); }
.tile__l { font-size: 10px; color: var(--ink-3); margin-top: 2px; }

/* chart shell */
.chart { display: flex; flex-direction: column; gap: var(--sp-3); }
.chart__head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-2); }
.chart__sub { font-size: var(--step--2); color: var(--ink-3); }
.chart__empty { font-size: var(--step--1); color: var(--ink-3); text-align: center; padding: var(--sp-5) 0; }
.chart__note { font-size: var(--step--2); color: var(--ink-3); line-height: 1.7; }

/* bar columns */
.cols {
  display: flex;
  align-items: flex-end;
  gap: 2px;                 /* 2px surface gap between adjacent bars */
  height: 92px;
}
.cols--wide { gap: 4px; height: 76px; }

.col {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: stretch;
  min-width: 0;
  position: relative;
}
.col__bar {
  display: block;
  width: 100%;
  background: var(--jade);
  border-radius: 3px 3px 0 0;    /* rounded data-end, square on the baseline */
  transition: height 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
.col--zero .col__bar { background: var(--surface-3); }
.col__bar--amber { background: var(--amber); }
.col__lbl {
  position: absolute; bottom: -16px; left: 50%; transform: translateX(-50%);
  font-size: 9px; color: var(--ink-3);
}
.cols--wide { margin-bottom: 16px; }

.axis { display: flex; justify-content: space-between; }
.axis__t { font-size: 9.5px; color: var(--ink-3); }

/* line chart */
.line-wrap { position: relative; height: 108px; }
.line, .dots { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.grid { stroke: var(--rule); stroke-width: 0.4; vector-effect: non-scaling-stroke; }
.grid--target { stroke: var(--jade-edge); stroke-dasharray: 3 3; }
.area { fill: var(--jade-wash); }
.stroke {
  fill: none;
  stroke: var(--jade);
  stroke-width: 2;               /* 2px line, unscaled */
  stroke-linejoin: round;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}
.tip-dot { fill: var(--jade); stroke: var(--surface); stroke-width: 1; vector-effect: non-scaling-stroke; }
.line__mark {
  position: absolute; right: 0; top: 20%; transform: translateY(-130%);
  font-size: 9.5px; color: var(--jade); opacity: 0.85;
}

/* stacked composition */
.stack-bar {
  display: flex;
  gap: 2px;                       /* 2px surface gap between segments */
  height: 26px;
  border-radius: var(--radius-sm);
  overflow: hidden;
}
.seg { display: block; min-width: 2px; border-radius: 2px; transition: flex-grow 0.5s ease; }

/* single-hue sequential ramp: learning → review → mastered; unseen is neutral */
.seg--c0 { background: var(--surface-3); }
.seg--c1 { background: #7fd0b4; }
.seg--c2 { background: #21916f; }
.seg--c3 { background: #00674f; }

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .seg--c1 { background: #2a6b56; }
  :root:not([data-theme="light"]) .seg--c2 { background: #2eb489; }
  :root:not([data-theme="light"]) .seg--c3 { background: #7cf0bd; }
}
:root[data-theme="dark"] .seg--c1 { background: #2a6b56; }
:root[data-theme="dark"] .seg--c2 { background: #2eb489; }
:root[data-theme="dark"] .seg--c3 { background: #7cf0bd; }

.legend { display: flex; flex-wrap: wrap; gap: var(--sp-3) var(--sp-4); }
.legend__i { display: flex; align-items: center; gap: 6px; }
.legend__sw { width: 10px; height: 10px; border-radius: 2px; display: block; flex-shrink: 0; }
.legend__l { font-size: var(--step--2); color: var(--ink-2); }
.legend__n { font-size: var(--step--2); color: var(--ink); }

.bands { display: flex; flex-direction: column; gap: var(--sp-2); }
.bandrow { display: flex; align-items: center; gap: var(--sp-2); }
.bandrow__n { font-size: var(--step--2); color: var(--ink-3); min-width: 62px; text-align: right; }

/* kv */
.kvs { display: flex; flex-direction: column; gap: var(--sp-2); }
.kv { display: flex; align-items: baseline; justify-content: space-between; }
.kv__k { font-size: var(--step--1); color: var(--ink-2); }
.kv__v { font-size: var(--step--1); color: var(--ink); }

.pace {
  background: var(--surface-2);
  border-radius: var(--radius);
  padding: var(--sp-3);
  display: flex; flex-direction: column; gap: 4px;
}
.pace__line { font-size: var(--step--1); line-height: 1.7; color: var(--ink-2); }
.pace__line strong { color: var(--jade); }
.pace__sub { font-size: var(--step--2); color: var(--ink-3); line-height: 1.6; }

/* tooltip */
.tip {
  position: fixed;
  left: 50%; transform: translateX(-50%);
  bottom: calc(env(safe-area-inset-bottom) + 78px);
  z-index: 250;
  background: var(--ink); color: var(--paper);
  border-radius: var(--radius);
  padding: var(--sp-2) var(--sp-4);
  box-shadow: var(--shadow-3);
  display: flex; flex-direction: column; gap: 1px;
  min-width: 150px;
}
.tip__t { font-size: var(--step--2); opacity: 0.65; }
.tip__l { font-size: var(--step--1); font-weight: 500; }

/* v7 週考 */
.exam .chart__head span { font-size: var(--step--2); }
.exbars { display: flex; align-items: flex-end; gap: 6px; height: 132px; margin-top: var(--sp-2); }
.exb { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.exb__n { font-size: 11px; color: var(--ink-2); }
.exb__col { flex: 1; width: 100%; max-width: 30px; display: flex; align-items: flex-end; border-radius: 8px; background: var(--surface-2); overflow: hidden; }
.exb__col i { display: block; width: 100%; border-radius: 8px; background: linear-gradient(180deg, #a3ba7a, var(--green)); }
.exb__col i.exb--month { box-shadow: inset 0 0 0 1.5px var(--gold); }
.exb__w { font-size: 10px; color: var(--ink-3); }
.seals { display: flex; flex-wrap: wrap; gap: 8px; margin-top: var(--sp-3); }
.cando { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); margin-top: var(--sp-3); padding-top: var(--sp-3); box-shadow: inset 0 0.5px 0 var(--rule); }
.cando div { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.cando b { font-size: var(--step-3); line-height: 1.1; }
.cando span { font-size: var(--step--2); color: var(--ink-2); }
</style>
