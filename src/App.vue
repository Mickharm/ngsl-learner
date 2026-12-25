<script setup>
import { onMounted, computed, watch, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useSettings } from '@/stores/settings'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useLessons } from '@/stores/lessons'
import { useToast } from '@/stores/toast'
import TabBar from '@/components/TabBar.vue'
import PixelScene from '@/components/PixelScene.vue'
import { useSession } from '@/stores/session'
import { PROFILES } from '@/config'
import ToastHost from '@/components/ToastHost.vue'
import { drillFocus, sceneGround } from '@/lib/chrome'

const route = useRoute()
const auth = useAuth()
const settings = useSettings()
const words = useWords()
const progress = useProgress()
const lessons = useLessons()
const toast = useToast()

const showChrome = computed(() => route.meta.chrome !== false && auth.signedIn && !drillFocus.value)
// v7: the stage (the two learners and the cat) is for arriving and finishing;
// inside a lesson there is only the still landscape
const showStage = computed(() => route.meta.scene === 'open')
// v8.0: on a short screen the sign-in page has no room for the characters' strip under its name cards
const tall = ref(typeof innerHeight === 'number' ? innerHeight >= 740 : true)
if (typeof window !== 'undefined') window.addEventListener('resize', () => { tall.value = innerHeight >= 740 })
const showChars = computed(() => showStage.value && (tall.value || route.name !== 'login'))
// v9: the sign-in page is laid out for the scene as it was; the other home screens say where their cards begin (useSceneGround)
watch(() => route.name, name => { if (name === 'login') sceneGround.value = 0 })
const me = computed(() => PROFILES.find(p => p.email === auth.user?.email)?.avatar || 'him')
const session = useSession()
watch(showChars, on => { document.documentElement.dataset.stage = on ? 'on' : 'off' }, { immediate: true })
// the learner's character cheers when they come back to a home screen with
// one more station done than when they left it — not on every visit
const cheer = ref(0)
let seenDone = null
watch([showStage, () => session.completedCount], ([on, n]) => {
  if (!on) return
  if (seenDone !== null && n > seenDone) cheer.value++
  seenDone = n
}, { immediate: true })

/**
 * Load the signed-in learner's data, once per learner, then say so
 * (session.ready). It used to be started twice on a cold start (the userId
 * watcher and onMounted), and nothing told the screens when it was done.
 *
 * A network that neither answers nor fails still gets its lessons after
 * BOOT_WAIT_MS, from what is on the device (the card mirror, the settings
 * copy) — the same thing every lesson did before 7.0.5. v9: with no connection
 * at all they open at once (through v8 those twelve seconds were every start
 * on the underground).
 */
const BOOT_WAIT_MS = 12000
let booting = null
function bootUserData () {
  const uid = auth.userId
  if (!uid) return Promise.resolve()
  if (booting?.uid === uid) return booting.done
  const slow = setTimeout(() => { if (auth.userId === uid) session.markBooted(uid, false) }, BOOT_WAIT_MS)
  const done = (async () => {
    try {
      await settings.load().catch(() => {})
      await Promise.allSettled([words.hydrate(), progress.load(), lessons.load()])
    } finally {
      clearTimeout(slow)
      if (booting?.done === done) booting = null
    }
    if (auth.userId === uid) session.markBooted(uid)
  })()
  booting = { uid, done }
  return done
}

/**
 * A lesson opens only once the learner's data is in (session.ready). A
 * lesson reached from the home screen finds it in already; one opened by a
 * reload (an update, iOS restarting the page) waits here for a moment
 * instead of deciding from empty stores.
 */
const holdLesson = r => r.meta.chrome === false && !r.meta.public && auth.signedIn && !session.ready

// v7.0.5: the day's sentences start being fetched when a lesson opens (session.warmDayAudio)
watch([() => route.fullPath, () => session.ready], ([, ok]) => {
  if (ok && route.meta.chrome === false && !route.meta.public && route.name !== 'setup') session.warmDayAudio()
})

onMounted(async () => {
  settings.applyTheme()
  if (!auth.ready) await auth.init()
  if (auth.signedIn) await bootUserData()

  window.addEventListener('online', () => {
    // v9: started without a connection, so what a start reads has not been read: today's row, the settings
    if (!progress.dayKnown || !settings.synced) bootUserData()
    else progress.flush()
    toast.info('已恢復連線，進度同步中')
  })
})

watch(() => auth.userId, async id => { if (id) await bootUserData() })

// The backdrop is lit by the signed-in learner's colour; signed out, all three.
watch(() => auth.user?.email, email => {
  const accent = PROFILES.find(p => p.email === email)?.accent
  if (accent) document.documentElement.dataset.learner = accent
  else delete document.documentElement.dataset.learner
}, { immediate: true })
</script>

<template>
  <PixelScene :stage="showStage" :characters="showChars" :who="me" :cheer="cheer" />
  <!-- Enter-only page transition: the old page leaves at once, the new one
       settles in over 140 ms. v3 faded out, waited, then faded in — 360 ms of
       blank screen on every tap. -->
  <RouterView v-slot="{ Component, route: r }">
    <Transition name="page">
      <main v-if="holdLesson(r)" class="shell boot-wait" aria-busy="true">
        <div class="boot-wait__dots" aria-hidden="true"><span /><span /><span /></div>
        <p class="boot-wait__t zh">正在載入你的進度</p>
        <RouterLink v-if="session.noData" to="/" class="btn btn--quiet zh">回首頁</RouterLink>
      </main>
      <component :is="Component" v-else />
    </Transition>
  </RouterView>

  <TabBar v-if="showChrome" />
  <ToastHost />
</template>

<style scoped>
/* a lesson waiting for the learner's data (see holdLesson) */
.boot-wait { min-height: 70dvh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-3); }
.boot-wait__t { font-size: var(--step--1); color: var(--ink-2); }
.boot-wait__dots { display: flex; gap: 6px; }
.boot-wait__dots span { width: 8px; height: 8px; border-radius: 50%; background: var(--jade); animation: boot-bounce 1.1s ease-in-out infinite; }
.boot-wait__dots span:nth-child(2) { animation-delay: 0.14s; }
.boot-wait__dots span:nth-child(3) { animation-delay: 0.28s; }
@keyframes boot-bounce {
  0%, 70%, 100% { transform: translateY(0); opacity: 0.4; }
  35% { transform: translateY(-7px); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) { .boot-wait__dots span { animation: none; opacity: 0.7; } }
</style>
