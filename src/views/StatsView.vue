<script setup>
import { ref, computed } from 'vue'
import { useProgress } from '@/stores/progress'
import { useSettings } from '@/stores/settings'
import { BANDS, TOTAL_WORDS } from '@/config'
import { gradeOf, GRADE_SEAL_TONE } from '@/lib/exam'
import { daysWith, ROUND_GOAL } from '@/lib/round'
import { daySeries, totals, changeAt, accuracyLine, paperList, kindOf, WORD_KINDS } from '@/lib/statsView'
import Seal from '@/components/ui/Seal.vue'

/**
 * 學習數據 — four questions, one card each: what stayed (the papers), what was done (the days), how well things are
 * remembered, and how far the words go.
 *
 * v9: every paper there has ever been is on one chart, by date: the weekly ones of v7 and v8 in the grey of what is
 * over, the rounds in matcha. The days show points, the number the learner knows from the end of each day. What was
 * a wall of nine charts lost the ones nobody could do anything with; above all the reviews of the coming two weeks:
 * a day is as long as any other now, however much is waiting, and the chart only showed the pile.
 *
 * One y-axis per chart: points and accuracy stand under each other, on the same days, never on two scales in one.
 */
const progress = useProgress()
const settings = useSettings()

/* ---------------- the papers ---------------- */
const papers = computed(() => paperList(settings.state.exams, settings.state.rounds))
const drawn = computed(() => papers.value.slice(-8))
const bothKinds = computed(() => drawn.value.some(p => p.old) && drawn.value.some(p => !p.old))
const LISTED = 4
const allPapers = ref(false)
const listed = computed(() => [...papers.value].reverse().slice(0, allPapers.value ? papers.value.length : LISTED))

/* ---------------- the days ---------------- */
const series = computed(() => daySeries(daysWith(progress.history, progress.today), progress.dayKey))
const sum = computed(() => totals(series.value))
/** (a scale of its own for a week of tens would make them look like hundreds) */
const top = computed(() => Math.max(40, ...series.value.map(d => d.points)))
const line = computed(() => accuracyLine(series.value))
const change = computed(() => changeAt(series.value, settings.state.rounds))
const ticks = computed(() => series.value.map((d, i) => ({ i, date: d.date })).filter(t => t.i % 7 === 0))
const practisedDays = computed(() => [...series.value].reverse().filter(d => d.practised))
const pct = share => (share === null ? '—' : `${Math.round(share * 100)}%`)

/** The day under the finger; -1: the figures are those of all five weeks. The hit is the nearest day, never a bar. */
const pick = ref(-1)
const plot = ref(null)
function scrub (e) {
  const r = plot.value.getBoundingClientRect(); const n = series.value.length
  pick.value = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)))
}
/** (a finger's moves come only while it is down, and the day it chose stays; a mouse shows the day it is over) */
const leave = e => { if (e.pointerType === 'mouse') pick.value = -1 }
function step (by) { const n = series.value.length; pick.value = pick.value < 0 ? n - 1 : Math.max(0, Math.min(n - 1, pick.value + by)) }
const shown = computed(() => {
  const d = series.value[pick.value]
  if (!d) return { when: `最近五週，練了 ${sum.value.days} 天`, points: sum.value.points, share: pct(sum.value.share), ...length(sum.value.minutes) }
  return { when: `${d.date} 星期${d.weekday}${d.practised ? '' : '，休息'}`, points: d.practised ? d.points : null, share: pct(d.share), ...(d.practised ? length(d.minutes) : { long: '—', unit: '' }) }
})
function length (minutes) { return minutes < 120 ? { long: minutes, unit: '分鐘' } : { long: (minutes / 60).toFixed(1), unit: '小時' } }

/* ---------------- what is remembered ---------------- */
/** Of the reviews that came back after a gap, how many were still known — per task: recognising a word and spelling it are different memories. */
const TASKS = [['meaning', '認意思'], ['listen', '聽聲音'], ['recall', '放進句子'], ['chunk', '用音段拼'], ['spell', '拼整個字'], ['cloze', '用出來']]
const ret = computed(() => progress.retention30)
const retTasks = computed(() => TASKS.map(([key, label]) => ({ key, label, ...(ret.value.byMode[key] || { n: 0, retention: null }) })).filter(t => t.n > 0))
const weakest = computed(() => {
  const rated = retTasks.value.filter(t => t.retention !== null)
  return rated.length < 2 ? null : rated.reduce((a, b) => (b.retention < a.retention ? b : a))
})

/* ---------------- the words ---------------- */
/**
 * Counted over the whole list, as the three rows under it are — not up to the learner's own target, which nothing on
 * the screen says.
 */
const words = computed(() => {
  const n = { can: 0, know: 0, left: 0 }
  for (const c of progress.cards.values()) n[kindOf(c)]++
  const seen = n.can + n.know
  return { seen, parts: WORD_KINDS.map(k => ({ ...k, n: k.key === 'left' ? Math.max(0, TOTAL_WORDS - seen) : n[k.key] })) }
})
const BAND_LABEL = { B1: '最常用的 1000 字', B2: '次常用的 1000 字', B3: '其他 801 字' }
const bands = computed(() => Object.values(BANDS).map(b => {
  let n = 0
  for (let id = b.range[0]; id <= b.range[1]; id++) if (progress.cards.has(id)) n++
  const total = b.range[1] - b.range[0] + 1
  return { key: b.key, label: BAND_LABEL[b.key], n, total, pct: n / total * 100 }
}))
</script>

<template>
  <main class="shell stats" @click="pick = -1">
    <h1 class="page-title zh">學習數據</h1>

    <!-- ============ the papers ============ -->
    <section class="card part">
      <h2 class="sec">考卷</h2>
      <template v-if="papers.length">
        <template v-if="drawn.length > 1">
          <div class="pap" role="img" :aria-label="`最近 ${drawn.length} 張考卷：${drawn.map(p => `${p.date} ${p.pct} 分`).join('，')}`">
            <div v-for="p in drawn" :key="p.key" class="pap__c">
              <span class="pap__col"><span class="pap__n fig">{{ p.pct }}</span><i :class="{ 'is-old': p.old }" :style="{ height: Math.max(3, p.pct) + 'px' }" /></span>
              <span class="pap__d num">{{ p.date }}</span>
            </div>
          </div>
          <p v-if="bothKinds" class="keys zh"><span class="keys__i"><i class="sw" />一輪一張</span><span class="keys__i"><i class="sw sw--old" />以前的週考</span></p>
        </template>
        <ul class="plist">
          <li v-for="p in listed" :key="p.key" class="plist__r">
            <span class="plist__d num">{{ p.date }}</span>
            <span class="plist__t zh">{{ p.name }}<small v-if="p.kept">{{ p.kept }}</small></span>
            <span class="plist__p"><b class="num">{{ p.pct }}</b> <small class="zh">分</small></span>
            <Seal :text="gradeOf(p.pct).seal" :tone="GRADE_SEAL_TONE" :size="30" />
          </li>
        </ul>
        <button v-if="papers.length > LISTED && !allPapers" class="quiet zh" @click="allPapers = true">看全部 {{ papers.length }} 張</button>
      </template>
      <p v-else class="say zh">滿 {{ ROUND_GOAL }} 分就有一張考卷，成績會留在這裡。</p>
    </section>

    <!-- ============ the days ============ -->
    <section class="card part">
      <div class="head"><h2 class="sec">每天</h2><span v-if="sum.days" class="head__r zh" aria-live="polite">{{ shown.when }}</span></div>
      <template v-if="sum.days">
        <dl class="three zh">
          <div class="three__c"><dt>分數</dt><dd><b class="num">{{ shown.points === null ? '—' : shown.points.toLocaleString('en') }}</b><small v-if="shown.points !== null">分</small></dd></div>
          <div class="three__c"><dt>答對</dt><dd><b class="num">{{ shown.share }}</b></dd></div>
          <div class="three__c"><dt>時間</dt><dd><b class="num">{{ shown.long }}</b><small>{{ shown.unit }}</small></dd></div>
        </dl>

        <!-- the two charts share their days: one touch reads both -->
        <div
          ref="plot" class="plot" tabindex="0" role="group" aria-label="最近五週每天的分數和答對的比例，用左右鍵一天一天看"
          @click.stop @pointerdown="scrub" @pointermove="scrub" @pointerleave="leave" @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)" @keydown.esc="pick = -1"
        >
          <span class="plot__k zh">分數</span>
          <div class="cols" aria-hidden="true">
            <span v-for="(d, i) in series" :key="d.day" class="cols__c" :class="{ 'is-on': i === pick }"><i :style="{ height: d.points ? Math.max(3, d.points / top * 100) + '%' : 0 }" /></span>
          </div>
          <template v-if="line">
            <span class="plot__k zh">答對的比例</span>
            <div class="acc" aria-hidden="true">
              <span class="acc__y num" style="top: 0">100%</span><span class="acc__y num" style="top: 50%">50%</span>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <path class="acc__area" :d="line.area" /><path class="acc__line" :d="line.line" />
              </svg>
              <i v-if="change >= 0" class="acc__change" :style="{ left: change / series.length * 100 + '%' }" />
              <i class="acc__dot" :style="{ left: line.last.x + '%', top: line.last.y + '%' }" />
              <i v-if="series[pick] && series[pick].share !== null" class="acc__dot" :style="{ left: (pick + 0.5) / series.length * 100 + '%', top: (1 - series[pick].share) * 100 + '%' }" />
            </div>
          </template>
          <div class="axis" aria-hidden="true"><span v-for="t in ticks" :key="t.i" class="num" :style="{ left: (t.i + 0.5) / series.length * 100 + '%' }">{{ t.date }}</span></div>
          <i v-if="pick >= 0" class="plot__hair" :style="{ left: (pick + 0.5) / series.length * 100 + '%' }" />
        </div>
        <p v-if="line && change >= 0" class="say say--note zh">{{ series[change].date }} 起，想了比較久才答對的也算答對。</p>

        <details class="more">
          <summary class="quiet zh">一天一天看</summary>
          <table class="tbl zh">
            <thead><tr><th>日期</th><th>分數</th><th>答對</th><th>時間</th></tr></thead>
            <tbody><tr v-for="d in practisedDays" :key="d.day"><td class="num">{{ d.date }}</td><td class="num">{{ d.points }}</td><td class="num">{{ pct(d.share) }}</td><td><span class="num">{{ d.minutes }}</span> 分鐘</td></tr></tbody>
          </table>
        </details>
      </template>
      <p v-else class="say zh">練過的日子會記在這裡。</p>
    </section>

    <!-- ============ what is remembered ============ -->
    <section class="card part">
      <div class="head"><h2 class="sec">隔幾天還記得</h2><span v-if="ret.retention !== null" class="head__r zh">最近 30 天</span></div>
      <p v-if="ret.retention === null" class="say zh">複習滿 20 次就算得出來，現在 {{ ret.n }} 次。</p>
      <template v-else>
        <p class="ret__top"><b class="fig">{{ Math.round(ret.retention * 100) }}<small>%</small></b><span class="say zh">複習的時候還記得的比例。<br>答對一次，就換難一點的考法。</span></p>
        <ul class="ret">
          <li v-for="t in retTasks" :key="t.key" class="ret__r">
            <span class="zh">{{ t.label }}</span>
            <span class="bar"><span class="bar__fill" :style="{ width: (t.retention || 0) * 100 + '%' }" /></span>
            <span class="ret__v num">{{ pct(t.retention) }}</span>
            <span class="ret__n zh"><span class="num">{{ t.n }}</span> 次</span>
          </li>
        </ul>
        <p v-if="weakest" class="say zh">「{{ weakest.label }}」最常忘，忘了的會早點再問。</p>
      </template>
    </section>

    <!-- ============ the words ============ -->
    <section class="card part">
      <div class="head"><h2 class="sec">你的字</h2><span class="head__r zh">學了 <span class="num">{{ words.seen }}</span> 個</span></div>
      <div class="split" aria-hidden="true"><i v-for="p in words.parts.filter(p => p.n)" :key="p.key" :class="`is-${p.key}`" :style="{ flexGrow: p.n }" /></div>
      <ul class="split__l">
        <li v-for="p in words.parts" :key="p.key" class="zh"><i class="sw" :class="`is-${p.key}`" /><span>{{ p.label }}</span><b class="num">{{ p.n }}</b></li>
      </ul>
      <ul class="bands">
        <li v-for="b in bands" :key="b.key" class="bands__r">
          <span class="zh">{{ b.label }}</span>
          <span class="bar"><span class="bar__fill" :style="{ width: b.pct + '%' }" /></span>
          <span class="bands__n num">{{ b.n }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.stats { display: flex; flex-direction: column; gap: var(--sp-4); }
.part { display: flex; flex-direction: column; gap: 12px; padding: 16px 18px; }
.head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-3); }
.head__r { font-size: 0.8125rem; color: var(--ink-2); padding-right: 14px; }
.say { font-size: 0.9375rem; line-height: 1.6; color: var(--ink-2); }
.say--note { font-size: 0.8125rem; }
.quiet { display: flex; align-items: center; justify-content: center; min-height: 44px; margin: -6px 0 -8px; font-size: 0.9375rem; font-weight: 600; color: var(--pen); cursor: pointer; }
.sw { display: block; width: 10px; height: 10px; border-radius: 3px; background: var(--jade); flex-shrink: 0; }

/* ---- the papers: what they brought, by date ---- */
.pap { display: flex; }
.pap__c { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
/* a hundred points high, one point a point, and the number that stands on it */
.pap__col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 100%; height: 120px; box-shadow: inset 0 -1px 0 var(--rule-strong); }
.pap__col i { display: block; width: 24px; border-radius: 4px 4px 0 0; background: var(--jade); }
.pap__n { font-size: 0.875rem; line-height: 1; padding-bottom: 5px; }
.pap__col i.is-old, .sw--old { background: rgba(58, 46, 38, 0.26); }
.pap__d { font-size: 0.6875rem; line-height: 1.2; color: var(--ink-2); font-weight: 500; }
.keys { display: flex; justify-content: center; gap: 18px; font-size: 0.8125rem; color: var(--ink-2); }
.keys__i { display: inline-flex; align-items: center; gap: 6px; }
.plist__r { display: grid; grid-template-columns: 3.1em 1fr auto 30px; align-items: center; gap: 10px; min-height: 46px; padding: 4px 0; }
.plist__r + .plist__r { box-shadow: inset 0 0.5px 0 var(--rule); }
.plist__d { font-size: 0.875rem; color: var(--ink-2); font-weight: 500; }
.plist__t { display: flex; flex-direction: column; font-size: 1rem; font-weight: 600; line-height: 1.35; }
.plist__t small { font-size: 0.8125rem; font-weight: 400; color: var(--ink-2); }
.plist__p b { font-size: 1.125rem; font-weight: 700; }
.plist__p small { font-size: 0.8125rem; color: var(--ink-2); }

/* ---- the days ---- */
.three { display: grid; grid-template-columns: repeat(3, 1fr); }
.three__c { display: flex; flex-direction: column; align-items: center; gap: 1px; min-width: 0; }
.three__c + .three__c { box-shadow: inset 0.5px 0 0 var(--rule-strong); }
.three dt { font-size: 0.8125rem; line-height: 1.4; color: var(--ink-2); }
.three dd { display: flex; align-items: baseline; gap: 3px; }
.three b { font-size: 1.375rem; line-height: 1.25; font-weight: 700; }
.three small { font-size: 0.8125rem; color: var(--ink-2); }

.plot { position: relative; display: flex; flex-direction: column; touch-action: pan-y; user-select: none; -webkit-user-select: none; cursor: default; }
.plot:focus:not(:focus-visible) { outline: none; }
.plot__k { font-size: 0.75rem; line-height: 1.4; color: var(--ink-2); }
.plot__hair { position: absolute; top: 18px; bottom: 18px; width: 1px; margin-left: -0.5px; background: var(--ink-3); pointer-events: none; }
.cols { display: flex; align-items: flex-end; height: 74px; margin: 2px 0 12px; box-shadow: inset 0 -1px 0 var(--rule-strong); }
.cols__c { flex: 1; min-width: 0; height: 100%; display: flex; align-items: flex-end; padding: 0 1px; }
.cols__c i { display: block; width: 100%; border-radius: 3px 3px 0 0; background: var(--green); }
.cols__c.is-on i { background: var(--jade); }
.acc { position: relative; height: 74px; margin: 6px 0 0; box-shadow: inset 0 1px 0 var(--rule), inset 0 -1px 0 var(--rule-strong); background: linear-gradient(var(--rule), var(--rule)) 0 50% / 100% 1px no-repeat; }
.acc svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.acc__area { fill: var(--jade-wash); opacity: 0.6; }
.acc__line { fill: none; stroke: var(--jade); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.acc__y { position: absolute; left: 0; font-size: 0.6875rem; line-height: 1.3; color: var(--ink-3); font-weight: 500; }
.acc__dot { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: var(--jade); box-shadow: 0 0 0 2px #FCF5E7; }
/* where the counting changed; the line under the chart says how */
.acc__change { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1.5px dashed var(--ink-3); }
.axis { position: relative; height: 16px; margin-top: 4px; }
.axis span { position: absolute; transform: translateX(-50%); font-size: 0.6875rem; line-height: 1.3; color: var(--ink-2); font-weight: 500; }
.axis span:first-child { transform: none; margin-left: -4px; }

.more summary { list-style: none; }
.more summary::-webkit-details-marker { display: none; }
.tbl { width: 100%; margin-top: 8px; border-collapse: collapse; font-size: 0.875rem; }
.tbl th { font-size: 0.8125rem; font-weight: 600; color: var(--ink-2); padding: 6px 0; text-align: right; }
.tbl td { padding: 7px 0; text-align: right; box-shadow: inset 0 0.5px 0 var(--rule); }
.tbl th:first-child, .tbl td:first-child { text-align: left; }

/* ---- what is remembered ---- */
.ret__top { display: flex; align-items: center; gap: var(--sp-4); }
.ret__top b { font-size: 2.5rem; line-height: 1; }
.ret__top b small { font-size: 0.5em; color: var(--ink-2); margin-left: 2px; }
.ret, .bands { display: flex; flex-direction: column; gap: 9px; }
.ret__r { display: grid; grid-template-columns: 5em 1fr 2.8em 3.6em; align-items: center; gap: 8px; font-size: 0.875rem; }
.ret__v { text-align: right; }
.ret__n { text-align: right; font-size: 0.8125rem; color: var(--ink-2); }

/* ---- the words: one hue, darker the more a word can do ---- */
.split { display: flex; gap: 2px; height: 10px; border-radius: 5px; overflow: hidden; }
.split i { min-width: 3px; }
.is-can { background: var(--jade); }
.is-know { background: var(--green); }
.is-left { background: var(--surface-3); }
/* (three labels with four figures each are just as wide as the card at 375) */
.split__l { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 12px; font-size: 0.875rem; }
.split__l li { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.split__l b { font-size: 0.9375rem; }
.bands { padding-top: 12px; box-shadow: inset 0 0.5px 0 var(--rule); }
.bands__r { display: grid; grid-template-columns: 8.4em 1fr 2.4em; align-items: center; gap: 8px; font-size: 0.875rem; }
.bands__n { text-align: right; }
</style>
