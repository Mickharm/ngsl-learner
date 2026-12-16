<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'
import PART2 from '@/data/part2'
import { useProgress } from '@/stores/progress'
import { useGrammar } from '@/stores/grammar'
import { useEssentials } from '@/stores/essentials'
import { useParts } from '@/stores/parts'
import { isMastered } from '@/lib/srs'
import STORIES from '@/data/stories'
import SERIES_INDEX from '@/data/series-index'
import SONGS from '@/data/songs'
import { useSession } from '@/stores/session'
import { todayKey } from '@/stores/progress'
import { songOfWeek } from '@/lib/series'
import Cover from '@/components/ui/Cover.vue'
import StarMarks from '@/components/ui/StarMarks.vue'

/**
 * 課程 — every strand in one place, each with how far along it is. The day's
 * quest already picks today's piece of each; this is where the learner goes
 * back to something on purpose.
 */
const router = useRouter()
const auth = useAuth()
const progress = useProgress()
const grammar = useGrammar()
const essentials = useEssentials()
const parts = useParts()
const session = useSession()

const storyStars = computed(() => {
  try { return JSON.parse(localStorage.getItem(`ngsl.stories.${auth.userId}`) || '{}') } catch { return {} }
})
const storiesDone = computed(() => Object.values(storyStars.value).filter(v => v >= 1).length)

const showGrammar = ref(false)
const points = computed(() => grammar.all.map((g, i) => {
  const r = grammar.recOf(g.id)
  const today = grammar.todayPoint?.id === g.id
  return {
    ...g, n: i + 1, today,
    open: !!r || today,
    status: today ? '今天' : !r ? '還沒學' : isMastered(r) ? '熟練' : r.dueAt <= Date.now() ? '該複習' : '學過'
  }
}))

/*
 * v7.4 — 影集: the episodes in order. One watched is replayed from here (?ep=, no period ticked); the next
 * one opens too — as the day's period when it is today's and the period is still to do, so that watching
 * it here does not leave the period asking for another one; any further one waits its turn.
 * v8.0: one NEW episode a calendar day — once one has been finished for the first time today, the next one
 * says 明天開放 (session.seriesNewOpen); the ones already watched stay open.
 */
const showSeries = ref(false)
const seriesStars = id => session.seriesLog[id]?.stars || 0
const seriesDone = computed(() => SERIES_INDEX.filter(e => seriesStars(e.id) >= 1).length)
const periodOpen = computed(() => session.runsToday('series') && !session.isDone('series'))
function episodeRoute (e) {
  if (periodOpen.value && session.seriesToday?.id === e.id) return '/series?phase=1'
  return `/series?ep=${e.id}`
}
const episodes = computed(() => SERIES_INDEX.map(e => {
  const stars = seriesStars(e.id)
  const isNext = session.seriesEpisode?.id === e.id
  const nextOpen = isNext && (session.seriesNewOpen || session.seriesToday?.id === e.id)
  return {
    ...e, stars,
    open: stars >= 1 || nextOpen,
    status: stars >= 1 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : nextOpen ? (session.seriesToday?.id === e.id && periodOpen.value ? '今天' : '下一集') : isNext ? '明天開放' : '還沒開放'
  }
}))
/**
 * The 影集 line itself: today's episode while its period is to do, else the next one, else the last watched.
 * v8.0: the next one only while a new one may still be begun today — otherwise the line opens the list.
 */
const seriesTo = computed(() => {
  const e = (periodOpen.value && session.seriesToday) || (session.seriesNewOpen && session.seriesEpisode) || (!session.seriesEpisode && SERIES_INDEX.at(-1))
  return e ? episodeRoute(e) : ''
})
const song = computed(() => songOfWeek(SONGS, todayKey()))

const courses = computed(() => [
  { key: 'parts', title: '字首字尾', sub: '15 個單元：合成字、字尾、字首、字根', to: '/parts', done: parts.stats.started, total: parts.stats.total },
  { key: 'grammar', title: '文法', sub: '先看句子猜規則，再用時間軸和色塊理解', to: '/grammar', done: grammar.stats.started, total: grammar.stats.total },
  { key: 'story', title: '故事屋', sub: '分級圖文故事，每個字都能點', to: '/story', done: storiesDone.value, total: STORIES.length },
  { key: 'essentials', title: '基礎知識', sub: '日期、數字、詞性、多益 Part 5 必考', to: '/essentials', done: essentials.stats.started, total: essentials.stats.total },
  // v6.1: the question–response shape of TOEIC Part 2; "done" = answered right at least once
  { key: 'part2', title: '應答聽力', sub: '多益 Part 2：聽一個問題，從三個回應裡選接得上的', to: '/listen?part2=1', done: Object.values(progress.part2Log).filter(r => r.right > 0).length, total: PART2.length },
  // v7.4: one episode a class day, in four voices
  { key: 'series', title: '影集', sub: '一天一集：Kai 和美國團隊的日常對話，四個人四種聲音', to: seriesTo.value, done: seriesDone.value, total: SERIES_INDEX.length }
])

const practice = computed(() => [
  { title: '聽力', sub: '只聽不看，再看答案', to: '/listen' },
  { title: '主題對話', sub: '和 AI 角色用英文聊一個情境', to: '/talk' },
  { title: '旅遊會話', sub: '20 個出國情境', to: '/travel' },
  { title: '每日文章', sub: 'AI 用你今天的字寫一篇短文', to: '/article' },
  // v7.4: the song of the week
  ...(song.value ? [{ title: '本週一歌', sub: `${song.value.title} — ${song.value.artist}`, to: '/song' }] : [])
])

function openCourse (c) {
  if (!c.to && c.key === 'series') { showSeries.value = true; return }
  router.push(c.to)
}
</script>

<template>
  <main class="shell courses">
    <header>
      <h1 class="page-title">課本目錄</h1>
      <p class="lead zh">每天的課表會自動排好每一科的進度；想回頭複習哪一課，從這裡翻過去。</p>
    </header>

    <ol class="toc">
      <li v-for="(c, i) in courses" :key="c.key" class="toc__item">
        <button class="toc__row" @click="openCourse(c)">
          <span class="toc__n">第{{ ['一', '二', '三', '四', '五', '六', '七'][i] }}冊</span>
          <span class="toc__t kai">{{ c.title }}</span>
          <span class="toc__dots" aria-hidden="true" />
          <span class="toc__p num">{{ c.done }}<small>/{{ c.total }}</small></span>
        </button>
        <p class="toc__s zh">{{ c.sub }}</p>
        <span class="toc__bar" aria-hidden="true"><span :style="{ width: (c.total ? c.done / c.total * 100 : 0) + '%' }" /></span>

        <ol v-if="c.key === 'grammar' && showGrammar" class="points">
          <li v-for="p in points" :key="p.id">
            <button class="point" :class="{ 'point--today': p.today }" :disabled="!p.open" @click="router.push(p.today ? '/grammar' : `/grammar?point=${p.id}`)">
              <span class="point__n num">{{ p.n }}</span>
              <span class="point__t zh">{{ p.title }}</span>
              <span class="point__s zh">{{ p.status }}</span>
            </button>
          </li>
        </ol>
        <button v-if="c.key === 'grammar'" class="toc__more zh" @click="showGrammar = !showGrammar">{{ showGrammar ? '收起 30 個文法點' : '展開 30 個文法點' }}</button>

        <ol v-if="c.key === 'series' && showSeries" class="points">
          <li v-for="e in episodes" :key="e.id">
            <button class="point point--ep" :class="{ 'point--today': e.status === '今天' }" :disabled="!e.open" @click="router.push(episodeRoute(e))">
              <span class="point__n num">{{ e.ep }}</span>
              <Cover :id="e.id" :size="44" />
              <span class="point__t zh"><span class="ep__en">{{ e.title }}</span> <span class="ep__zh">{{ e.title_zh }}</span></span>
              <StarMarks v-if="e.stars" class="point__s ep__stars" :n="e.stars" :size="13" />
              <span v-else class="point__s zh">{{ e.status }}</span>
            </button>
          </li>
        </ol>
        <button v-if="c.key === 'series'" class="toc__more zh" @click="showSeries = !showSeries">{{ showSeries ? '收起' : `展開 ${SERIES_INDEX.length} 集` }}</button>
      </li>
    </ol>

    <section>
      <h2 class="sec kai">練習本</h2>
      <ul class="plist">
        <li v-for="p in practice" :key="p.to">
          <RouterLink :to="p.to" class="prac">
            <span class="prac__t">{{ p.title }}</span>
            <span class="prac__s zh">{{ p.sub }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.courses { display: flex; flex-direction: column; gap: var(--sp-6); }
.lead { color: var(--ink-2); font-size: var(--step--1); line-height: 1.6; margin-top: 6px; }
.toc { display: flex; flex-direction: column; padding: 4px var(--sp-5); border-radius: var(--radius-xl); background: radial-gradient(130% 110px at var(--lx) 0, var(--sheen), transparent 70%), var(--surface); box-shadow: var(--rim), var(--shadow-1); -webkit-backdrop-filter: blur(22px) saturate(140%); backdrop-filter: blur(22px) saturate(140%); }
.toc__item { padding: var(--sp-4) 0; }
.toc__item + .toc__item { border-top: 0.5px solid var(--rule-strong); }
.toc__row { width: 100%; display: flex; align-items: baseline; gap: var(--sp-2); text-align: left; }
.toc__n { font-size: var(--step--1); color: var(--pen); font-weight: 600; flex-shrink: 0; }
.toc__t { font-size: var(--step-2); font-weight: 700; }
.toc__dots { flex: 1; border-bottom: 1.5px dotted var(--rule-strong); transform: translateY(-5px); min-width: 12px; }
.toc__p { font-size: var(--step-2); font-family: var(--font-fig); font-variant-numeric: lining-nums; }
.toc__p small { font-size: 0.7em; color: var(--ink-3); }
.toc__s { font-size: var(--step--1); color: var(--ink-2); margin-top: 2px; }
.toc__bar { display: block; height: 4px; background: var(--surface-3); margin-top: 10px; border-radius: 2px; overflow: hidden; }
.toc__bar span { display: block; height: 100%; border-radius: 2px; background: linear-gradient(90deg, var(--pen), var(--pen-hi)); }
.toc__more { margin-top: 8px; font-size: var(--step--1); color: var(--pen); }
.points { display: flex; flex-direction: column; margin-top: 8px; }
.point { width: 100%; display: grid; grid-template-columns: 26px 1fr auto; gap: var(--sp-2); align-items: center; padding: 9px 2px; text-align: left; border-bottom: 0.5px solid var(--rule); }
.point:disabled { opacity: 0.4; }
/* v8: each episode with its cover */
.point--ep { grid-template-columns: 26px 44px 1fr auto; gap: var(--sp-3); }
.point--today .point__t { background: linear-gradient(transparent 55%, var(--hl-yellow) 55%); }
.point__n { color: var(--ink-3); font-size: var(--step--1); }
.point__t { font-size: var(--step--1); font-weight: 600; line-height: 1.4; justify-self: start; }
.point__s { font-size: var(--step--2); color: var(--ink-3); white-space: nowrap; }
/* each title stays whole: a long pair wraps between the English and the Chinese, never inside either */
.ep__en { display: inline-block; font-family: var(--font-word); margin-right: 0.6em; }
.ep__zh { display: inline-block; font-weight: 500; color: var(--ink-2); text-wrap: balance; }
.ep__stars { flex-shrink: 0; }
/* an odd item at the end of the two-column practice list takes the whole row */
.plist li:last-child:nth-child(odd) { grid-column: 1 / -1; }
.sec { margin-bottom: var(--sp-2); }
.plist { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.prac { display: flex; flex-direction: column; gap: 3px; padding: var(--sp-3); min-height: 80px; }
.prac__t { font-weight: 700; font-size: var(--step-1); }
.prac__s { font-size: var(--step--2); color: var(--ink-2); line-height: 1.45; }
</style>
