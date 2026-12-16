<script setup>
import { computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useWords } from '@/stores/words'
import { useAuth } from '@/stores/auth'
import { scoped } from '@/lib/userScope'
import { BANDS } from '@/config'
import { wordPower, levelOf, titleOf } from '@/lib/xp'
import { EXAMPLES } from '@/data/morphology'
import { dayNumber, GAME_BY_ID } from '@/lib/arcade'
import WordAnatomy from '@/components/WordAnatomy.vue'
import AudioButton from '@/components/AudioButton.vue'
import PixelIcon from '@/components/ui/PixelIcon.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import Bowl from '@/components/ui/Bowl.vue'
import Seal from '@/components/ui/Seal.vue'
import { gradeOf, gradeLine, weekStart, examMinutes, nextClassDayWord, GRADE_SEAL_TONE } from '@/lib/exam'
import { songOfWeek } from '@/lib/series'
import { notePreview, periodLabel } from '@/lib/coachNote'
import { todayKey } from '@/stores/progress'
import SONGS from '@/data/songs'

/**
 * 今天 (v7) — the first screen: where you are in the day, and one button.
 *
 * Top: the date and the title over the scenery. Then the one prominent card —
 * the period that is on now, the only black button on the screen, and beside
 * it a glass ball of matcha that fills as the day's periods are done.
 *
 * Under it: the week as a strip (four class days, then the paper of
 * Friday to Sunday — v7.1), because "did I study every day" is the question this app exists to
 * answer; the timetable with a pixel icon per period; one word part; the
 * long-run numbers.
 *
 * On Friday, Saturday and Sunday the card is the week's paper, and after it
 * is handed in, the seal it earned and nothing else to do.
 */
const auth = useAuth()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const words = useWords()
const router = useRouter()

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']
// on the store's clock, so a dashboard left open overnight shows today's date
const dateLine = computed(() => {
  const d = new Date(progress.now)
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日　星期${WEEKDAY[d.getDay()]}`
})

const coverage = computed(() => {
  const s = progress.stats
  return { seen: s.seen, mastered: s.mastered, pct: (s.seen / settings.target) * 100, masteredPct: (s.mastered / settings.target) * 100 }
})
const bandProgress = computed(() =>
  Object.values(BANDS).map(b => {
    let seen = 0
    for (let id = b.range[0]; id <= b.range[1]; id++) if (progress.cards.get(id)) seen++
    const total = b.range[1] - b.range[0] + 1
    return { ...b, seen, total, pct: (seen / total) * 100 }
  })
)
const accuracy = computed(() => {
  const t = progress.today
  return t.total_count ? Math.round((t.correct_count / t.total_count) * 100) : null
})
const needsPlacement = computed(() =>
  progress.loaded && progress.stats.seen === 0 && !localStorage.getItem(scoped('ngsl.placed', auth.userId))
)
const needsKey = computed(() => progress.loaded && !settings.hasGeminiKey)
const power = computed(() => levelOf(wordPower(progress.cards.values())))

const META = {
  // v7.3.1: the pile, and how much of it is today's (lib/inventory.js). No "all done": the period goes on as
  // a daily check of whatever has waited more than a fortnight.
  stock: p => !session.plan.stockLeft ? '今天沒有要盤點的字了'
    : p.done || !session.plan.stockCount ? `還有 ${session.plan.stockLeft} 個等著盤點`
      : `很久沒複習的字 ${session.plan.stockLeft} 個，今天盤 ${session.plan.stockCount} 個`,
  exam: p => p.done ? '這一週的考卷寫完了' : p.empty ? '還沒有學過的字可以考' : '這一週學的，加上以前的，一次考完；寫完才看詳解',
  review: p => p.empty ? '目前沒有到期的字' : `${session.plan.reviewCount} 個字，每個字換一種更難的考法`,
  learn: p => p.empty ? '今天沒有新字' : `${session.plan.newCount} 個新字：先猜意思，再看零件與例句`,
  parts: p => p.empty ? '今天沒有要上的單元' : session.plan.parts?.title || '',
  grammar: () => session.grammarPoint?.title || '30 個文法點都排過一輪了',
  essentials: () => session.essentialUnit?.title || '基礎單元都排過一輪了',
  write: () => '和 AI 角色用英文聊一個情境，最多 5 回合',
  read: () => '讀一篇看得懂的圖文故事，再玩三個小遊戲',
  // v7.4: the day's episode (fixed once its period is opened — session.seriesToday)
  // v8.0: no episode today because a new one was already finished today (from 課本目錄) — not "the batch is done"
  series: p => (session.seriesToday ? `第 ${session.seriesToday.ep} 集　${session.seriesToday.title_zh}` : p.done ? '今天這一集看完了'
    : session.seriesEpisode ? '今天的新一集看過了，下一集明天開放' : '這一批看完了，下一批在路上'),
  play: p => p.empty ? '先學幾個字再來玩' : `${GAME_BY_ID[p.game]?.title || '遊戲'}：用今天的字玩一局`,
  listen: () => `${session.listenCount} 題，只聽不看`,
  summary: () => '看今天的成績'
}
/**
 * v7.3.1: the minutes shown are counted from what was measured (lib/minutes.js), every period by the same
 * rule as the day's total above the list — so the list adds up to it. They were the plan's (0.7 minutes a
 * review, 1.4 a new word), four to five times what a day really takes. Never "0 分" for something to do.
 */
const MINUTES = p => Math.max(1, Math.round(session.shownMinutesOf(p)))

/**
 * v7.0.5: the plan is only a plan once the learner's data is in. Before that
 * the review looked empty, 新單字 showed as the period on now, and a quick
 * tap on 開始 opened it — with words picked from an empty deck.
 */
const ready = computed(() => session.ready)
function go (p) { if (ready.value && p.unlocked) router.push(p.route) }

const current = computed(() => session.phaseStatus.find(p => p.current))
const currentIndex = computed(() => session.phaseStatus.findIndex(p => p.current))
const ORDINAL = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
// v8: the lesson icon set, by meaning (components/ui/PixelIcon.vue)
const ICON = { stock: 'drawer', review: 'cards', learn: 'sprout', parts: 'puzzle', grammar: 'brush', essentials: 'book', write: 'talk', read: 'picturebook', series: 'tv', play: 'kendama', listen: 'headphones', summary: 'scroll', exam: 'seal' }
const total = computed(() => session.todayPhases.length)
const doneShare = computed(() => (total.value ? session.completedCount / total.value : 0))

/** v7 — this week: which class days have work in them, and the week's paper (v7.1: Mon–Thu, then Fri–Sun). */
const week = computed(() => {
  const start = weekStart(progress.now)
  const done = new Set(progress.history.filter(h => h.total_count > 0).map(h => h.day))
  if (progress.today.total_count > 0) done.add(progress.today.day)
  const p = n => String(n).padStart(2, '0')
  const today = new Date(progress.now); today.setHours(0, 0, 0, 0)
  return ['一', '二', '三', '四'].map((label, i) => {
    const d = new Date(start + i * 86400000 + 43200000)
    const key = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
    const t0 = new Date(d); t0.setHours(0, 0, 0, 0)
    return { label, done: done.has(key), today: t0.getTime() === today.getTime(), past: t0.getTime() < today.getTime() }
  })
})
const exam = computed(() => session.exam)
/** 明天, or 下星期一 on a Thursday (the next day is the paper) — lib/exam.js nextClassDayWord */
const nextDay = computed(() => nextClassDayWord(progress.now, { enabled: exam.value.enabled }))
const examGrade = computed(() => (exam.value.done ? gradeOf(exam.value.done.pct) : null))
const greeting = computed(() => {
  const h = new Date(progress.now).getHours()
  return h < 5 ? '夜深了' : h < 11 ? '早安' : h < 14 ? '午安' : h < 18 ? '下午好' : '晚安'
})

/** v7.4: the song of the week — not a period; a quiet card under the timetable (views/SongView.vue). */
const song = computed(() => songOfWeek(SONGS, progress.dayKey || todayKey()))

/**
 * v7.5: 本期觀察 — the coach's note for the period: its title and first lines, the whole of it one tap
 * away (views/CoachView.vue). Read once a day and kept with the day (session.loadCoachNote): a look at
 * this screen asks only while today has not been read, and so does coming back online. No note, no
 * table yet, offline: no card, and never an error.
 */
const coach = computed(() => session.coachNote)
const coachPreview = computed(() => notePreview(coach.value?.body))
const lookForNote = () => { session.loadCoachNote() }
watch(() => [auth.userId, progress.dayKey], lookForNote, { immediate: true })

/** One word part a day: a course example, preferring words already met. */
const wotd = computed(() => {
  const day = dayNumber()
  const met = EXAMPLES.filter(e => {
    const id = words.lookup(e.w)
    return id && progress.cards.get(id) && e.tiles.some(t => t.kind !== 'base')
  })
  const list = met.length >= 5 ? met : EXAMPLES.filter(e => e.tiles.some(t => t.kind !== 'base'))
  return list[day % list.length]
})

onMounted(() => {
  session.rollIfNewDay()
  session.startClock()
  window.addEventListener('online', lookForNote)
})
// a learner with an empty deck and no placement yet: decided once the deck has
// loaded (on mount it usually has not, and the check never ran again)
watch(needsPlacement, v => { if (v) router.replace('/setup') }, { immediate: true })
onUnmounted(() => {
  session.stopClock()
  window.removeEventListener('online', lookForNote)
})
</script>

<template>
  <main class="shell home">
    <header class="hero">
      <div class="hero__meta">
        <div>
          <p class="hero__date zh">{{ dateLine }}</p>
          <h1 class="page-title">{{ session.examDay ? '考試日' : '今天' }}</h1>
        </div>
        <RouterLink to="/me" class="lvl glass" :aria-label="`字力等級 ${power.level}，連續 ${progress.streak} 天`">
          <span class="lvl__badge fig">Lv.{{ power.level }}</span>
          <span class="lvl__streak zh" :class="{ 'lvl__streak--on': progress.streak > 0 }">連續 {{ progress.streak }} 天</span>
        </RouterLink>
      </div>
      <!-- the scenery shows through here -->
      <div class="hero__sky" aria-hidden="true" />
    </header>

    <RouterLink v-if="needsKey" to="/settings" class="nudge zh">
      還沒設定 Gemini API Key：句子的發音、答錯時的老師講解、對話與短文需要它。點這裡設定。
    </RouterLink>

    <!-- ============ Friday to Sunday: one paper ============ -->
    <section v-if="session.examDay && exam.done" class="now now--done">
      <div class="now__row">
        <div class="now__text">
          <p class="now__n zh">{{ exam.monthly ? '月考' : '週考' }}　已交卷</p>
          <h2 class="now__t"><span class="fig">{{ exam.done.pct }}</span><small class="zh">分</small></h2>
          <p class="now__m zh">{{ gradeLine(exam.done.pct, !!exam.done.monthly) }}</p>
        </div>
        <Seal :text="examGrade.seal" :tone="GRADE_SEAL_TONE" :size="84" />
      </div>
      <p class="now__rest zh">星期五到日不用複習，星期一照常上課。</p>
      <RouterLink to="/stats" class="btn btn--ghost btn--block zh">看歷次成績</RouterLink>
    </section>
    <section v-else-if="session.examDay && current" class="now">
      <div class="now__row">
        <div class="now__text">
          <p class="now__n zh">星期五到日只有這一件事</p>
          <h2 class="now__t zh">{{ current.label }}</h2>
          <p class="now__m zh">{{ META.exam(current) }}</p>
        </div>
        <Seal text="試" tone="ink" :size="76" />
      </div>
      <button class="btn btn--primary btn--block now__go zh" :disabled="!ready" @click="go(current)">
        <span>{{ ready ? '開始作答' : '載入中…' }}</span><span v-if="ready" class="now__min">約 {{ examMinutes(exam.monthly) }} 分鐘</span>
      </button>
    </section>
    <section v-else-if="session.examDay" class="now now--done">
      <p class="now__n zh">考試日</p>
      <h2 class="now__t zh">好好休息</h2>
      <p class="now__m zh">還沒有學過的字可以考。星期一開始上課，下個星期五就會有第一份考卷。</p>
    </section>

    <!-- ============ a weekday: the period that is on now ============ -->
    <section v-else-if="session.allDone" class="now now--done">
      <div class="now__row">
        <div class="now__text">
          <p class="now__n zh">{{ total }} 節都上完了</p>
          <h2 class="now__t zh">今天到這裡</h2>
          <p class="now__m zh">複習量已經排到{{ nextDay }}。想再練，下面每一節都可以重上。</p>
        </div>
        <Bowl :level="1" :size="92"><b class="fig bowl__n">{{ total }}/{{ total }}</b></Bowl>
      </div>
      <RouterLink to="/summary" class="btn btn--primary btn--block zh">看今天的成績</RouterLink>
    </section>
    <section v-else-if="current" class="now">
      <div class="now__row">
        <div class="now__text">
          <p class="now__n zh">{{ ready ? `第${ORDINAL[currentIndex]}節` : '今天' }}　{{ session.plan.track === 'A' ? '文法日' : '基礎日' }}</p>
          <h2 class="now__t zh">{{ ready ? current.label : '準備中' }}</h2>
          <p class="now__m zh">{{ ready ? META[current.key]?.(current) : '正在載入你的進度，一下子就好。' }}</p>
        </div>
        <Bowl :level="doneShare" :size="92"><b class="fig bowl__n">{{ session.completedCount }}/{{ total }}</b><small class="zh bowl__s">節</small></Bowl>
      </div>
      <button class="btn btn--primary btn--block now__go zh" :disabled="!ready" @click="go(current)">
        <span>{{ ready ? '開始' : '載入中…' }}</span>
        <span v-if="ready && !current.empty && MINUTES(current)" class="now__min">約 {{ MINUTES(current) }} 分鐘</span>
      </button>
    </section>

    <!-- the day's pace, when it differs from the setting, and why -->
    <p v-if="session.pace.note && !session.examDay" class="pace zh" :class="`pace--${session.pace.reason}`">
      <span class="pace__t">{{ session.pace.reason === 'ready' ? '狀態很好' : '今天放慢' }}</span>{{ session.pace.note }}
    </p>

    <!-- ============ this week ============ -->
    <section class="week card" aria-label="這一週">
      <div v-for="d in week" :key="d.label" class="wk" :class="{ 'wk--done': d.done, 'wk--today': d.today, 'wk--missed': d.past && !d.done }">
        <span class="wk__dot" />
        <span class="wk__l zh">{{ d.label }}</span>
      </div>
      <span class="week__sep" aria-hidden="true" />
      <RouterLink to="/exam" class="wk wk--exam" :class="{ 'wk--done': !!exam.done, 'wk--today': session.examDay && !exam.done }">
        <Seal v-if="exam.done" :text="examGrade.seal" :tone="GRADE_SEAL_TONE" :size="30" />
        <span v-else class="wk__dot wk__dot--exam zh">考</span>
        <span class="wk__l zh">五六日</span>
      </RouterLink>
    </section>

    <!-- ============ the timetable ============ -->
    <section v-if="!session.examDay" class="quest">
      <div class="quest__head">
        <h2 class="quest__title">今日課表</h2>
        <span class="quest__count zh">約 {{ session.plan.shownMinutes }} 分鐘</span>
      </div>

      <ol class="steps">
        <li
          v-for="(p, i) in session.phaseStatus" :key="p.key"
          class="step"
          :class="{ 'step--done': p.done, 'step--current': p.current, 'step--locked': !p.unlocked, 'step--empty': p.empty && !p.done, 'step--two': p.key === 'stock' }"
        >
          <button class="step__btn" :disabled="!p.unlocked || !ready" @click="go(p)">
            <span class="step__n" aria-hidden="true"><PixelIcon :name="ICON[p.key] || 'book'" /></span>
            <span class="step__body">
              <span class="step__label zh">{{ p.label }}</span>
              <span class="step__meta zh">{{ META[p.key]?.(p) }}</span>
            </span>
            <span class="step__end">
              <span v-if="p.done" class="step__tick zh">完成</span>
              <span v-else-if="p.current" class="step__go zh">現在</span>
              <span v-else-if="!p.empty" class="step__min num">{{ MINUTES(p) }} 分</span>
              <span class="step__i num" aria-hidden="true">{{ i + 1 }}</span>
            </span>
          </button>
        </li>
      </ol>
    </section>

    <!-- v7.4: the song of the week, quietly: something to look forward to, not something to do -->
    <RouterLink v-if="song" to="/song" class="songcard zh">
      <PixelIcon name="radio" class="songcard__ic" />
      <span class="songcard__body">
        <span class="songcard__k">本週一歌</span>
        <span class="songcard__t"><span class="songcard__en">{{ song.title }}</span> — {{ song.artist }}</span>
      </span>
      <UiIcon name="chevR" tight class="songcard__go" />
    </RouterLink>

    <!-- v7.5: 本期觀察, the coach's note for the period (no note, no table yet, offline: no card) -->
    <section v-if="coach" class="coach">
      <div class="sec__head"><h2 class="sec__t">本期觀察</h2><span class="coach__date zh">{{ periodLabel(coach.period) }}</span></div>
      <RouterLink to="/coach" class="coach__card card">
        <span class="coach__t zh">{{ coach.title }}</span>
        <span class="coach__p zh">{{ coachPreview }}</span>
        <span class="coach__more zh">看全部</span>
      </RouterLink>
    </section>

    <!-- one word part a day -->
    <section v-if="wotd" class="wotd">
      <div class="sec__head">
        <h2 class="sec__t">今日零件</h2>
        <AudioButton :text="wotd.w" size="sm" />
      </div>
      <div class="wotd__body card">
        <WordAnatomy :word="wotd.w" size="md" />
        <RouterLink :to="`/parts?unit=${wotd.unit}`" class="wotd__more zh">這個零件的整個單元</RouterLink>
      </div>
    </section>

    <!-- play -->
    <section class="play">
      <div class="sec__head"><h2 class="sec__t">{{ session.examDay ? '想多練一點' : '下課玩一下' }}</h2><RouterLink to="/games" class="sec__link zh">全部遊戲</RouterLink></div>
      <div class="play__row">
        <RouterLink to="/games/wordle" class="pl">
          <span class="pl__i" aria-hidden="true"><UiIcon name="grid" /></span>
          <span class="pl__t zh">每日猜字</span><span class="pl__s zh">五個字母，六次機會</span>
        </RouterLink>
        <RouterLink to="/games/rain" class="pl">
          <span class="pl__i" aria-hidden="true"><UiIcon name="drop" /></span>
          <span class="pl__t zh">單字雨</span><span class="pl__s zh">落地前點出意思</span>
        </RouterLink>
        <RouterLink to="/games/builder" class="pl">
          <span class="pl__i" aria-hidden="true"><UiIcon name="blocks" /></span>
          <span class="pl__t zh">零件積木</span><span class="pl__s zh">60 秒拼字</span>
        </RouterLink>
      </div>
    </section>

    <!-- report card: one panel -->
    <section class="nums">
      <div class="sec__head"><h2 class="sec__t">成績單</h2><RouterLink to="/stats" class="sec__link zh">詳細數據</RouterLink></div>
      <div class="card rc">
        <div class="power">
          <span class="power__t zh">{{ titleOf(power.level) }}<span class="power__xp">字力 <b class="fig">{{ power.xp }}</b></span></span>
          <span class="power__bar"><span :style="{ width: power.pct + '%' }" /></span>
          <span class="power__hint zh">每個字用越難的方式答對，字力越高；忘記會掉。</span>
        </div>
        <dl class="metrics">
          <div class="metric"><dt class="zh">今日已答</dt><dd class="fig">{{ progress.today.total_count }}</dd></div>
          <div class="metric"><dt class="zh">正確率</dt><dd class="fig">{{ accuracy === null ? '—' : accuracy + '%' }}</dd></div>
          <div class="metric"><dt class="zh">分鐘</dt><dd class="fig">{{ session.minutesToday }}</dd></div>
          <div class="metric"><dt class="zh">待複習</dt><dd class="fig">{{ session.plan.reviewCount }}</dd></div>
        </dl>
        <div class="prog">
          <div class="prog__head">
            <span class="zh">這一階段</span>
            <span class="prog__scope num">1–{{ settings.target }}</span>
            <span class="prog__pct fig">{{ coverage.pct.toFixed(1) }}%</span>
          </div>
          <div class="prog__bar">
            <div class="prog__seen" :style="{ width: coverage.pct + '%' }" />
            <div class="prog__mastered" :style="{ width: coverage.masteredPct + '%' }" />
          </div>
          <div class="prog__legend zh">
            <span><i class="sw sw--seen" />學過 {{ coverage.seen }}</span>
            <span><i class="sw sw--mastered" />熟練 {{ coverage.mastered }}</span>
            <span class="dim">還有 {{ Math.max(0, settings.target - coverage.seen) }}</span>
          </div>
          <div class="bands">
            <div v-for="b in bandProgress" :key="b.key" class="band">
              <span class="band__l zh">{{ b.desc }}</span>
              <span class="bar"><span class="bar__fill" :style="{ width: b.pct + '%' }" /></span>
              <span class="band__n num">{{ b.seen }}/{{ b.total }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home { display: flex; flex-direction: column; gap: var(--sp-5); }

/* ---- hero: date and title over the scenery ---- */
.hero { display: flex; flex-direction: column; margin-bottom: calc(var(--sp-3) * -1); }
.hero__meta { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--sp-3); padding: 0 4px; }
.hero__date { font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.hero .page-title { font-size: 2.25rem; line-height: 1.1; }
/* v8.0: under a dark sky (PixelScene sets :root[data-night]) the date and title are paper-white; under
   a mid-grey dusk sky (:root[data-dusk]) the date takes the title's full ink */
:root[data-night] .hero__date, :root[data-night] .hero .page-title { color: #F6F0E2; text-shadow: 0 1px 2px rgba(20, 24, 48, 0.45); }
:root[data-dusk] .hero__date { color: var(--ink); }
/* room for the temple, the pagoda and the deer between the title and the card;
   on a short screen 60 pt less, as the scene itself moves up (PixelScene sceneTop) */
.hero__sky { height: calc(236px + clamp(-60px, (100dvh - 844px) / 2, 0px)); }

.lvl { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; flex-shrink: 0; padding: 7px 14px 6px; border-radius: 18px; }
.lvl__badge { font-size: var(--step-0); line-height: 1.1; }
.lvl__streak { font-size: 11px; font-weight: 600; color: var(--ink-3); }
.lvl__streak--on { color: var(--jade); }

.pace { padding: 12px 16px; border-radius: var(--radius-lg); background: var(--amber-wash); color: var(--ink); font-size: var(--step--1); line-height: 1.6; }
.pace--ready { background: var(--jade-wash); }
.pace__t { display: inline-block; font-weight: 700; color: var(--amber); margin-right: 8px; }
.pace--ready .pace__t { color: var(--jade); }
.nudge { display: block; padding: 12px 16px; background: var(--amber-wash); color: var(--ink); font-size: var(--step--1); border-radius: var(--radius-lg); line-height: 1.55; }

/* ---- now ---- */
.now { position: relative; display: flex; flex-direction: column; gap: var(--sp-4); padding: var(--sp-5) var(--sp-5) var(--sp-4); border-radius: var(--radius-xl); }
.now__row { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); }
.now__text { min-width: 0; }
.now__n { font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.now__t { font-size: 2rem; font-weight: 800; letter-spacing: -0.015em; line-height: 1.15; margin-top: 2px; }
.now__t .fig { font-size: 3.1rem; line-height: 1; }
.now__t small { font-size: var(--step-0); font-weight: 600; color: var(--ink-2); margin-left: 4px; }
.now__m { font-size: var(--step--1); color: var(--ink-2); line-height: 1.55; margin-top: 6px; }
.now__rest { font-size: var(--step--1); color: var(--jade); font-weight: 600; line-height: 1.55; }
.now .btn { --h: 56px; font-size: var(--step-1); }
.now__go { justify-content: space-between; padding: 0 var(--sp-5) 0 var(--sp-6); }
.now__min { font-size: var(--step--1); font-weight: 500; opacity: 0.8; }
/* v7.0.1: the count and its unit on two clear lines (Safari set 節 into the foot of the 8) */
.bowl__n { display: block; font-size: var(--step-1); line-height: 1; }
.bowl__s { display: block; margin-top: 6px; font-size: 11px; line-height: 1; font-weight: 600; letter-spacing: 0.12em; color: var(--ink-2); }

/* ---- the week ---- */
.week { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 12px var(--sp-4) 10px; }
/* no corner leaf on the week strip: it sat on the 考 circle */
.week.card::after { content: none; }
.wk { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 34px; }
.wk__dot { color: #fff; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 1px 2px rgba(58, 46, 38, 0.16), inset 0 0 0 1px var(--rule); background: var(--surface-2); }
/* v8: a day done gets the teacher's red brush circle (multiply, like ink) */
.wk--done .wk__dot { background: url('@/assets/art/objects/mark-circle.webp') center / 112% 112% no-repeat; box-shadow: none; mix-blend-mode: multiply; }
.wk--today .wk__dot { box-shadow: inset 0 0 0 2px var(--ink); background: transparent; }
/* today, once answered: the red circle stays (the rule above comes later and would blank it) */
.wk--today.wk--done .wk__dot { box-shadow: none; background: url('@/assets/art/objects/mark-circle.webp') center / 112% 112% no-repeat; }
.wk--today.wk--done .wk__l { color: var(--ink); }
.wk--missed .wk__dot { background: transparent; box-shadow: inset 0 0 0 1px var(--rule-strong); }
.wk__l { font-size: 11px; font-weight: 600; color: var(--ink-3); }
.wk--today .wk__l { color: var(--ink); }
.week__sep { width: 1px; align-self: stretch; margin: 2px 4px; background: var(--rule-strong); }
.wk__dot--exam { font-size: 12px; font-weight: 700; color: var(--ink-3); }
.wk--exam.wk--today .wk__dot--exam { color: var(--seal); box-shadow: inset 0 0 0 2px var(--seal); }
.wk--exam .seal { margin: -1px 0; }

/* ---- the timetable ---- */
.quest { border-radius: var(--radius-xl); padding: var(--sp-4) 0 6px; overflow: hidden; }
.quest__head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-2); padding: 0 var(--sp-5) var(--sp-2); }
.quest__count { font-size: var(--step--1); color: var(--ink-2); }
.steps { display: flex; flex-direction: column; }
.step { position: relative; }
.step + .step .step__btn::before { content: ''; position: absolute; left: 66px; right: 0; top: 0; height: 0.5px; background: var(--rule); }
.step__btn { position: relative; width: 100%; display: grid; grid-template-columns: 36px 1fr auto; align-items: center; gap: 14px; padding: 10px var(--sp-4) 10px var(--sp-4); text-align: left; min-height: 60px; transition: background 0.15s; }
.step__btn:active:not(:disabled) { background: var(--surface-2); }
.step__n { width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center; background: var(--surface-2); box-shadow: inset 0 1px 2px rgba(58, 46, 38, 0.1); }
.step--current .step__n { background: var(--sun-wash); box-shadow: inset 0 0 0 1.5px var(--sun-edge); }
.step--done .step__n { background: var(--jade-wash); }
.step__body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.step__label { font-weight: 700; font-size: var(--step-0); letter-spacing: -0.01em; }
.step__meta { font-size: var(--step--2); color: var(--ink-2); line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* 盤點 says two numbers (how many wait, how many today): with a very large pile they do not fit on the one line — then two lines, never cut off */
.step--two .step__meta { white-space: normal; text-wrap: balance; }
.step__end { display: flex; align-items: center; gap: 8px; }
.step__i { display: none; }
.step__min { font-size: var(--step--1); color: var(--ink-3); }
.step__tick { font-size: var(--step--2); font-weight: 700; color: var(--jade); }
.step__go { font-size: var(--step--2); font-weight: 700; color: var(--gold-ink); background: var(--lacquer); padding: 3px 11px; border-radius: 999px; }
.step--done .step__label { color: var(--ink-2); font-weight: 600; }
.step--locked .step__btn { opacity: 0.5; }
.step--empty .step__label { text-decoration: line-through; text-decoration-color: var(--ink-3); }

.sec__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--sp-3); padding: 0 4px; }

/* ---- the song of the week: a quiet line, not a card that asks for anything ---- */
.songcard { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; margin-top: calc(var(--sp-2) * -1); padding: 10px 14px 10px 16px; border-radius: var(--r-control); background: url('@/assets/art/objects/washi-center.webp') 0 0 / 96px 96px, #FCF5E7; box-shadow: inset 0 0 0 0.75px rgba(192, 150, 63, 0.7), 0 6px 14px -10px rgba(58, 46, 38, 0.4); transition: transform 0.4s var(--spring); }
.songcard:active { transform: scale(0.98); }
.songcard__k { display: inline-flex; align-items: center; gap: 6px; font-size: var(--step--2); font-weight: 700; color: var(--ink-2); white-space: nowrap; }
/* title and artist whole: a long name takes a second line rather than being cut */
.songcard__t { min-width: 0; font-size: var(--step--1); color: var(--ink-2); line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.songcard__en { font-family: var(--font-word); font-weight: 600; color: var(--ink); }
.songcard__body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.songcard__go { color: var(--ink-3); }
.sec__link { font-size: var(--step--1); color: var(--pen); font-weight: 600; }

/* ---- v7.5: 本期觀察 — its title and first three lines; the whole card opens it ---- */
.coach__date { font-size: var(--step--1); color: var(--ink-2); }
/* the heading and its date sit on the scenery (the pagoda): a paper halo, and the date a small paper tab, as the login kicker */
.coach .sec__t, .coach__date { text-shadow: 0 0 6px rgba(250, 246, 236, 0.95), 0 0 2px rgba(250, 246, 236, 0.9); }
.coach .sec__t, .coach__date { padding: 1px 10px; border-radius: 999px; background: rgba(250, 246, 236, 0.86); box-shadow: 0 0 0 1px rgba(192, 150, 63, 0.35); }
.coach .sec__t { padding: 2px 12px; margin-left: -4px; }
.coach__card { display: flex; flex-direction: column; gap: 6px; padding: var(--sp-4) var(--sp-5); transition: transform 0.4s var(--spring); }
.coach__card:active { transform: scale(0.98); }
.coach__t { font-weight: 700; font-size: var(--step-0); line-height: 1.45; }
.coach__p { font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.coach__more { align-self: flex-end; font-size: var(--step--1); font-weight: 600; color: var(--pen); }

.wotd__body { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-5) var(--sp-4) var(--sp-4); }
.wotd__more { font-size: var(--step--1); color: var(--pen); align-self: center; font-weight: 600; }

.play__row { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-2); }
.pl { display: flex; flex-direction: column; gap: 2px; padding: 14px 12px 12px; min-height: 116px; border-radius: 20px; transition: transform 0.4s var(--spring); }
.pl:active { transform: scale(0.96); }
.pl__i { width: 38px; height: 38px; border-radius: var(--r-inset); display: grid; place-items: center; margin-bottom: 8px; background: var(--pen-wash); color: var(--pen); }
.pl__t { font-weight: 700; font-size: var(--step--1); }
.pl__s { font-size: var(--step--2); color: var(--ink-2); line-height: 1.4; }

/* ---- report card ---- */
.rc { display: flex; flex-direction: column; overflow: hidden; }
.power { display: flex; flex-direction: column; gap: 10px; padding: var(--sp-5) var(--sp-5) var(--sp-4); }
.power__t { display: flex; align-items: baseline; justify-content: space-between; font-weight: 800; font-size: var(--step-1); }
.power__xp { font-weight: 500; font-size: var(--step--1); color: var(--ink-2); }
.power__xp .fig { font-size: var(--step-2); color: var(--ink); margin-left: 4px; }
.power__bar { height: 8px; border-radius: 4px; background: var(--surface-3); overflow: hidden; box-shadow: inset 0 1px 2px rgba(58, 46, 38, 0.14); }
.power__bar span { display: block; height: 100%; border-radius: 4px; background: linear-gradient(90deg, var(--gold-fill), var(--gold)); }
.power__hint { font-size: var(--step--2); color: var(--ink-2); }
.metrics { display: grid; grid-template-columns: repeat(4, 1fr); box-shadow: inset 0 0.5px 0 var(--rule), inset 0 -0.5px 0 var(--rule); }
.metric { display: flex; flex-direction: column; align-items: center; padding: 14px 2px 12px; }
.metric + .metric { box-shadow: inset 0.5px 0 0 var(--rule); }
.metric dt { font-size: var(--step--2); color: var(--ink-2); order: 2; }
.metric dd { font-size: var(--step-3); line-height: 1.15; }
.prog { display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-4) var(--sp-5) var(--sp-5); }
.prog__head { display: flex; align-items: baseline; gap: var(--sp-2); font-weight: 600; }
.prog__scope { flex: 1; color: var(--ink-3); font-size: var(--step--1); }
.prog__pct { font-size: var(--step-1); }
.prog__bar { position: relative; height: 8px; border-radius: 4px; background: var(--surface-3); overflow: hidden; }
.prog__seen, .prog__mastered { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 4px; }
.prog__seen { background: color-mix(in srgb, var(--pen-hi) 42%, transparent); }
.prog__mastered { background: var(--green); }
.prog__legend { display: flex; gap: var(--sp-3); font-size: var(--step--2); color: var(--ink-2); flex-wrap: wrap; }
.sw { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; vertical-align: -1px; }
.sw--seen { background: color-mix(in srgb, var(--pen-hi) 42%, transparent); } .sw--mastered { background: var(--green); }
.bands { display: flex; flex-direction: column; gap: 8px; margin-top: var(--sp-2); }
.band { display: grid; grid-template-columns: 7.5em 1fr auto; gap: var(--sp-2); align-items: center; font-size: var(--step--2); color: var(--ink-2); }
.band__n { color: var(--ink-3); }
</style>
