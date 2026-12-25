<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute, onBeforeRouteUpdate } from 'vue-router'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import STORIES, { LEVEL_LABEL } from '@/data/stories'
import { planStory, logOpen, logFinish, storyLevel, storyKeys } from '@/lib/storyPlan'
import SessionHeader from '@/components/SessionHeader.vue'
import StoryPage from '@/components/read/StoryPage.vue'
import Cover from '@/components/ui/Cover.vue'
import StarMarks from '@/components/ui/StarMarks.vue'

/**
 * 故事屋: the shelf (from 課程), one of its stories (?id=s05), or today's (?phase=1). The story itself is
 * components/read/StoryPage.vue; the stars and the log the rotation runs on are kept here, on this device.
 */
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const auth = useAuth()
const router = useRouter()
const route = useRoute()

/** the day the screen was opened on */
const day = todayKey()
// (kept here: on the way out the route is the next screen's already)
const query = ref(route.query)
onBeforeRouteUpdate(to => { query.value = to.query })
const inPhase = computed(() => query.value.phase === '1')

const KEYS = storyKeys(auth.userId)
const read = key => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {} } catch { return {} } }
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private mode */ } }
const stars = ref(read(KEYS.stars))
const log = ref(read(KEYS.log))

const plan = computed(() => planStory({ day, stories: STORIES, level: storyLevel(progress.stats.seen), stars: stars.value, log: log.value }))
const REASON_LABEL = {
  today: '今天的故事', reread: '隔幾天再讀一次', new: '推薦你讀', unfinished: '上次沒讀完', stretch: '挑戰高一級', oldest: '好久沒讀了'
}

/** The story the day was given; null when today's 讀 is something else. */
const given = computed(() => { const t = session.types.read; return (t?.type === 'story' && STORIES.find(s => s.id === t.id)) || null })
/** The one on the screen. The day's: from the first look at this screen on. */
let today = null
const story = computed(() => {
  if (!inPhase.value) return STORIES.find(s => s.id === query.value.id) || null
  return (today ||= given.value || plan.value.story)
})
/** The card at the top of the shelf: the day's story while it is still to be read, else what the plan says. */
const own = computed(() => (session.isDone('read') ? null : given.value))
const rec = computed(() => (own.value ? { story: own.value, reason: 'today' } : plan.value))
/** how often it was finished before this sitting */
const turn = ref(0)
watch(story, s => {
  if (!s) return
  turn.value = log.value[s.id]?.finishes || 0
  log.value = logOpen(log.value, s.id, day)
  write(KEYS.log, log.value)
}, { immediate: true })
function onFinish (n) {
  const id = story.value.id
  stars.value = { ...stars.value, [id]: Math.max(stars.value[id] || 0, n) }
  log.value = logFinish(log.value, id, day)
  write(KEYS.stars, stars.value)
  write(KEYS.log, log.value)
}

/** A story of the shelf; the day's own opens as the day's. */
const open = s => router.push({ path: '/story', query: s === own.value ? { phase: 1 } : { id: s.id } })
onMounted(() => session.startClock())
onUnmounted(() => session.stopClock())
</script>

<template>
  <StoryPage v-if="story" :key="story.id" :story="story" :phase="inPhase" :day="day" :turn="turn" @finish="onFinish" />

  <div v-else class="view" data-screen="story" data-step="shelf">
    <SessionHeader title="故事屋" exit-to="/courses" />
    <main class="shell hub">
      <p class="hub__lead zh">短短的故事，<b>幾乎每個字你都學過</b>。讀完回答 4 題。</p>
      <button class="rec card" data-act="read" @click="open(rec.story)">
        <Cover :id="rec.story.id" :size="72" />
        <span class="rec__body">
          <span class="eyebrow">{{ REASON_LABEL[rec.reason] }}</span>
          <span class="rec__title">{{ rec.story.title }}</span>
          <span class="rec__zh zh">{{ rec.story.title_zh }} · {{ LEVEL_LABEL[rec.story.level] }}</span>
        </span>
      </button>
      <div v-for="lvl in [1, 2, 3]" :key="lvl" class="shelf">
        <div class="shelf__head"><span class="chip">{{ LEVEL_LABEL[lvl] }}</span></div>
        <div class="shelf__row">
          <button v-for="s in STORIES.filter(x => x.level === lvl)" :key="s.id" class="book" :data-story="s.id" @click="open(s)">
            <Cover :id="s.id" :size="76" class="book__cover" />
            <span class="book__title">{{ s.title }}</span>
            <StarMarks class="book__stars" :n="stars[s.id] || 0" :size="13" />
          </button>
        </div>
      </div>
      <RouterLink v-if="settings.hasGeminiKey" to="/article" class="btn btn--ghost btn--block zh">今日閱讀：現寫一篇短文</RouterLink>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.hub { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.hub__lead { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }
.rec { display: flex; align-items: center; gap: var(--sp-4); padding: var(--sp-4); text-align: left; }
.rec__body { display: flex; flex-direction: column; gap: 2px; }
.rec__title { font-family: var(--font-word); font-size: var(--step-2); font-weight: 600; line-height: 1.25; }
.rec__zh { font-size: var(--step--1); color: var(--ink-3); }
.shelf { display: flex; flex-direction: column; gap: var(--sp-2); }
.shelf__row { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: var(--sp-2); }
.book { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: var(--sp-3) var(--sp-2); }
.book__cover { margin-bottom: 4px; }
.book__title { font-family: var(--font-word); font-size: var(--step--1); text-align: center; line-height: 1.25; }
.book__stars { margin-top: 2px; }
</style>
