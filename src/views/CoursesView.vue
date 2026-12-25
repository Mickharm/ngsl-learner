<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useLessonKinds } from '@/composables/useLessonKinds'
import { LEVELS, levelOf } from '@/lib/listenLadder'
import { songOfWeek } from '@/lib/series'
import { storyKeys } from '@/lib/storyPlan'
import PART2 from '@/data/part2'
import STORIES from '@/data/stories'
import SERIES_INDEX from '@/data/series-index'
import SONGS from '@/data/songs'
import Cover from '@/components/ui/Cover.vue'
import Phrases from '@/components/ui/Phrases.vue'
import StarMarks from '@/components/ui/StarMarks.vue'
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * 課程: everything the app has, in the order the day uses it, each with how far along it is. The day picks its own
 * piece of each; this is where a learner opens something on purpose.
 *
 * A line with an arrow down opens its list in place, one at a time; one with an arrow to the right is a page. What
 * carries 今天 is today's own and still to do: opened from here it counts for the day (?phase=1), so that the home
 * page does not ask for it again. Everything else opened here is practice and ticks nothing.
 */
const router = useRouter()
const auth = useAuth()
const progress = useProgress()
const session = useSession()
const settings = useSettings()

/* ---------------- lessons ---------------- */

const kinds = useLessonKinds()
const SAYS = { today: '今天', next: '下一課' }
const lessons = computed(() => kinds.value.map(k => {
  const today = k.units.find(u => u.state === 'today')
  return {
    key: k.type, title: k.title, done: k.started, total: k.total, unit: '課',
    today: !!today && !today.done,
    sub: today && !today.done ? today.title : k.next ? `接下來：${k.next.title}` : '全部上過了',
    list: k.units.map(u => ({
      id: u.id, n: u.n, title: u.title, to: u.to, near: u.state !== 'later', today: u.state === 'today' && !u.done,
      says: u.done ? '今天上過了' : SAYS[u.state] || (u.state === 'later' ? (u.to ? '' : '還沒開放') : u.strong ? '熟練' : u.due ? '可以複習' : '學過')
    }))
  }
}))

/* ---------------- listening ---------------- */

// v9: the three levels of short conversations; under them what the day's listening was until v8
const part2Done = computed(() => Object.values(progress.part2Log).filter(r => r.right > 0).length)
const listening = computed(() => {
  const lv = levelOf(settings.state.listen)
  const due = !session.isDone('listen')
  const nameOf = i => (i < 3 ? `${LEVELS[i].name}的對話` : LEVELS[i].name)
  const levels = [1, 2, 3].map(i => {
    const open = i < 3 || seriesDone.value > 0       // (a scene is one of an episode already watched)
    return {
      id: `lv${i}`, n: i, title: nameOf(i), today: i === lv && due,
      to: !open ? '' : i === lv && due ? '/listen?phase=1' : `/listen?lv=${i}`,
      says: !open ? '看過一集影集才有' : i !== lv ? '' : due ? '今天' : '現在這一級'
    }
  })
  return {
    key: 'listen', title: '聽力', today: due, sub: `現在聽${nameOf(lv)}`,
    list: [
      ...levels,
      { id: 'round', title: '聽單字與句子', to: '/listen-round', says: '' },
      // v6.1: the question–response shape of TOEIC Part 2; counted: answered right at least once
      { id: 'part2', title: '應答聽力（多益 Part 2）', to: '/listen-round?part2=1', says: `${part2Done.value}/${PART2.length}` }
    ]
  }
})

/* ---------------- the series ---------------- */

/*
 * v7.4 — 影集: the episodes in order. One watched is replayed from here (?ep=, nothing ticked); the next
 * one opens too — as the day's 讀・看・說 when it is today's and still to do, so that watching it here does
 * not leave the day asking for another one; any further one waits its turn.
 * v8.0: one NEW episode a calendar day — once one has been finished for the first time today, the next one
 * says 明天開放 (session.seriesNewOpen); the ones already watched stay open.
 */
const seriesStars = id => session.seriesLog[id]?.stars || 0
const seriesDone = computed(() => SERIES_INDEX.filter(e => seriesStars(e.id) >= 1).length)
const stillToday = computed(() => session.types.read?.type === 'series' && !session.isDone('read'))
const isTodays = e => stillToday.value && session.seriesToday?.id === e.id
const series = computed(() => {
  const list = SERIES_INDEX.map(e => {
    const stars = seriesStars(e.id)
    const isNext = session.seriesEpisode?.id === e.id
    const open = stars >= 1 || (isNext && (session.seriesNewOpen || session.seriesToday?.id === e.id))
    return {
      id: e.id, n: e.ep, en: e.title, zh: e.title_zh, stars, near: open, today: isTodays(e),
      to: !open ? '' : isTodays(e) ? '/series?phase=1' : `/series?ep=${e.id}`,
      says: isTodays(e) ? '今天' : open ? '下一集' : isNext ? '明天開放' : '還沒開放'
    }
  })
  const next = list.find(e => e.today) || list.find(e => !e.stars)
  return {
    key: 'series', title: '影集', done: seriesDone.value, total: SERIES_INDEX.length, unit: '集', today: !!next?.today, list,
    sub: !next ? '全部看完了，隨時可以再看' : next.today ? `第 ${next.n} 集：${next.zh}` : next.to ? `接下來：第 ${next.n} 集，${next.zh}` : '新的一集明天開放'
  }
})

/* ---------------- the pages ---------------- */

const storiesDone = computed(() => {
  try { return Object.values(JSON.parse(localStorage.getItem(storyKeys(auth.userId).stars) || '{}')).filter(v => v >= 1).length } catch { return 0 }
})
const talkToday = computed(() => session.types.read?.type === 'talk' && !session.isDone('read'))
const song = computed(() => songOfWeek(SONGS, todayKey()))

const groups = computed(() => [
  lessons.value,
  [listening.value],
  [series.value, { key: 'story', title: '故事屋', sub: '有圖的短故事，每個字都能點開看意思', to: '/story', done: storiesDone.value, total: STORIES.length }],
  [
    { key: 'talk', title: '主題對話', sub: '選一個情境，用英文聊幾句', to: talkToday.value ? '/talk?phase=1' : '/talk', today: talkToday.value },
    { key: 'article', title: '今日閱讀', sub: '用你正在學的字，現寫一篇短文', to: '/article' },
    { key: 'travel', title: '旅遊會話', sub: '20 個出國的情境', to: '/travel' },
    // v7.4: the song of the week
    ...(song.value ? [{ key: 'song', title: '本週一歌', sub: `${song.value.title}，${song.value.artist}`, to: '/song', en: true }] : [])
  ]
])

/* ---------------- one list open at a time ---------------- */

const open = ref(kept.open)
const all = ref(kept.all)
/** Up to the one that comes next and two more; the rest of the list on demand. */
function rowsOf (c) {
  if (all.value || c.key === 'listen') return c.list
  return c.list.slice(0, c.list.findLastIndex(r => r.near) + 3)
}
/** The line that was tapped stays under the finger when a list above it closes. */
async function toggle (c, ev) {
  const el = ev.currentTarget
  const y = el.getBoundingClientRect().top
  open.value = open.value === c.key ? '' : c.key
  all.value = false
  Object.assign(kept, { open: open.value, all: false })
  await nextTick()
  window.scrollBy(0, el.getBoundingClientRect().top - y)
}
function showAll () { all.value = kept.all = true }

const root = ref(null)
/** Back from something that was opened in a list: the list is open where it was. From anywhere else: all closed. */
onMounted(() => {
  if (!open.value) return
  // gone back to (the page left is ahead in the history), or sent here by it (it is behind)
  const from = [window.history.state?.forward, window.history.state?.back].map(p => String(p || '').split('?')[0])
  const c = groups.value.flat().find(x => x.key === open.value)
  if (!c?.list?.some(r => r.to && from.includes(r.to.split('?')[0]))) { open.value = kept.open = ''; all.value = kept.all = false; return }
  // (after the router has put the page to its top)
  setTimeout(() => root.value?.querySelector(`[data-course="${c.key}"]`)?.scrollIntoView({ block: 'start' }), 30)
})
</script>

<script>
/** Which list was left open (this visit of the app). */
const kept = { open: '', all: false }
</script>

<template>
  <main ref="root" class="shell courses">
    <header>
      <h1 class="page-title zh">課程</h1>
      <p class="lead zh">每天的五站從這裡輪流排。想自己挑，就從這裡翻。</p>
    </header>

    <section v-for="(g, i) in groups" :key="i" class="card toc">
      <div v-for="c in g" :key="c.key" class="toc__item" :data-course="c.key">
        <component
          :is="c.list ? 'button' : 'RouterLink'" class="toc__row"
          v-bind="c.list ? { type: 'button', 'aria-expanded': open === c.key } : { to: c.to }"
          @click="c.list && toggle(c, $event)"
        >
          <span class="toc__b">
            <span class="toc__h">
              <span class="toc__t zh">{{ c.title }}</span>
              <span v-if="c.today" class="today zh">今天</span>
              <span v-if="c.total" class="toc__dots" aria-hidden="true" />
              <span v-if="c.total" class="toc__p num">{{ c.done }}<small>/{{ c.total }}</small></span>
            </span>
            <span class="toc__s" :class="{ zh: !c.en }"><Phrases :text="c.sub" /></span>
          </span>
          <span class="toc__a" :class="{ 'is-up': open === c.key }"><UiIcon :name="c.list ? 'chevD' : 'chevR'" tight /></span>
        </component>

        <template v-if="c.list && open === c.key">
          <ol class="points">
            <li v-for="r in rowsOf(c)" :key="r.id">
              <button class="point" :class="{ 'point--ep': r.en, 'point--now': r.today || r.says === '下一課' || r.says === '下一集' }" :disabled="!r.to" @click="router.push(r.to)">
                <span class="point__n num">{{ r.n }}</span>
                <Cover v-if="r.en" :id="r.id" :size="44" />
                <span v-if="r.en" class="point__t zh"><span class="ep__en">{{ r.en }}</span> <span class="ep__zh">{{ r.zh }}</span></span>
                <span v-else class="point__t zh"><Phrases :text="r.title" /></span>
                <StarMarks v-if="r.stars" class="point__s" :n="r.stars" :size="13" />
                <span v-else-if="r.today" class="today zh">今天</span>
                <span v-else class="point__s zh">{{ r.says }}</span>
              </button>
            </li>
          </ol>
          <button v-if="rowsOf(c).length < c.list.length" class="toc__more zh" @click="showAll">看全部 {{ c.list.length }} {{ c.unit }}</button>
        </template>
      </div>
    </section>
  </main>
</template>

<style scoped>
.courses { display: flex; flex-direction: column; gap: var(--sp-4); }
.lead { font-size: 0.875rem; line-height: 1.6; color: var(--ink-2); }

.toc { padding: 2px 18px; }
/* (the leaf would sit on the first line's number) */
.toc::after { content: none; }
.toc__item { scroll-margin-top: calc(env(safe-area-inset-top) + 10px); }
.toc__item + .toc__item { box-shadow: inset 0 0.5px 0 var(--rule); }
.toc__row { width: 100%; min-height: 62px; display: flex; align-items: center; gap: 14px; padding: 9px 0; text-align: left; }
.toc__b { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.toc__h { display: flex; align-items: baseline; gap: 8px; }
.toc__t { font-size: 1.125rem; font-weight: 700; line-height: 1.4; }
/* a table of contents: dots from the name to the number */
.toc__dots { flex: 1; min-width: 12px; border-bottom: 1.5px dotted var(--rule-strong); transform: translateY(-4px); }
.toc__p { font-size: 1.0625rem; font-weight: 600; }
.toc__p small { font-size: 0.8125rem; font-weight: 500; color: var(--ink-2); }
.toc__s { font-size: 0.8125rem; line-height: 1.5; color: var(--ink-2); }
/* (one box for both arrows, or the counts beside them do not line up) */
.toc__a { flex: 0 0 16px; display: grid; justify-items: end; color: var(--ink-3); transition: transform 0.2s; }
.toc__a.is-up { transform: rotate(180deg); }
.today { flex-shrink: 0; align-self: center; padding: 1px 8px; border-radius: 999px; background: var(--jade-wash); font-size: 0.75rem; font-weight: 700; line-height: 1.6; color: var(--jade-ink); }

.points { margin: 0 0 6px; padding: 2px 0; box-shadow: inset 0 0.5px 0 var(--rule); }
.point { width: 100%; min-height: 46px; display: grid; grid-template-columns: 1.5em 1fr auto; align-items: center; gap: 10px; padding: 7px 0; text-align: left; font-size: 0.9375rem; }
/* v8: each episode with its cover */
.point--ep { grid-template-columns: 1.5em 44px 1fr auto; min-height: 58px; }
.point__n { font-size: 0.8125rem; color: var(--ink-2); }
.point__t { min-width: 0; line-height: 1.45; text-wrap: balance; }
.point__s { font-size: 0.8125rem; color: var(--ink-2); white-space: nowrap; }
.point--now .point__t { font-weight: 700; }
.point:disabled .point__n, .point:disabled .point__t, .point:disabled .ep__zh { color: var(--ink-3); }
.point:disabled :deep(.cover) { opacity: 0.55; }
/* each title stays whole: a long pair wraps between the English and the Chinese, never inside either */
.ep__en { display: inline-block; font-family: var(--font-word); margin-right: 0.5em; }
.ep__zh { display: inline-block; font-size: 0.875rem; font-weight: 400; color: var(--ink-2); text-wrap: balance; }
.toc__more { width: 100%; min-height: 46px; margin-bottom: 6px; font-size: 0.9375rem; font-weight: 600; color: var(--pen); }
</style>
