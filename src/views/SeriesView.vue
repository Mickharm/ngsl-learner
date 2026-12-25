<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useSession } from '@/stores/session'
import { todayKey } from '@/stores/progress'
import SERIES from '@/data/series'
import SessionHeader from '@/components/SessionHeader.vue'
import EpisodePage from '@/components/read/EpisodePage.vue'

/**
 * 影集: today's episode (?phase=1), or one of them watched again (?ep=d03, from 課程: nothing ticked, nothing handed
 * on). The episode itself is components/read/EpisodePage.vue; which one it is, is decided here, when the screen opens.
 */
const session = useSession()
const router = useRouter()
const route = useRoute()

const phase = route.query.phase === '1'
/** the day the screen was opened on: an episode begun before midnight is not the next day's (session.markDone) */
const day = todayKey()

function pickEpisode () {
  if (phase) {
    const today = session.fixSeries(day)
    return today ? SERIES.find(e => e.id === today.id) || null : null
  }
  const e = SERIES.find(x => x.id === route.query.ep)
  // a replay: one already watched, or the next one; an episode further on waits its turn.
  // v8.0: the next one only while a new one may be begun today (or it is today's)
  const nextOk = session.seriesEpisode?.id === e?.id && (session.seriesNewOpen || session.seriesToday?.id === e?.id)
  return e && (session.seriesLog[e.id]?.stars >= 1 || nextOk) ? e : null
}
const ep = pickEpisode()
if (ep) session.noteSeriesOpen(ep.id)

onMounted(() => { session.startClock(); if (!ep && !phase) router.replace('/courses') })
onUnmounted(() => session.stopClock())
</script>

<template>
  <EpisodePage v-if="ep" :ep="ep" :phase="phase" :day="day" />

  <!-- nothing to watch today -->
  <div v-else class="view" data-screen="series" data-step="none">
    <SessionHeader title="影集" />
    <main class="shell none">
      <!-- v8.0: one new episode a day; the next one is there, but not before tomorrow -->
      <h2 class="none__t zh">{{ session.seriesEpisode ? '今天的新一集看過了' : '這一批看完了' }}</h2>
      <p class="none__n zh">{{ session.seriesEpisode ? '下一集明天開放。' : '下一批在路上。' }}想再看一次，從課程的「影集」挑一集。</p>
      <button class="btn btn--primary btn--block zh" type="button" data-act="next-station" @click="router.push(session.nextRoute('series'))">{{ session.nextName }}</button>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.none { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); padding-top: var(--sp-7); text-align: center; }
.none__t { font-size: var(--step-2); }
.none__n { font-size: var(--step-0); color: var(--ink-2); line-height: 1.7; max-width: 26ch; text-wrap: balance; margin-bottom: var(--sp-3); }
</style>
