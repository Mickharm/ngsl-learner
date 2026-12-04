<script setup>
import { onMounted, computed, watch, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useSettings } from '@/stores/settings'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useGrammar } from '@/stores/grammar'
import { useEssentials } from '@/stores/essentials'
import { useParts } from '@/stores/parts'
import { useToast } from '@/stores/toast'
import TabBar from '@/components/TabBar.vue'
import PixelScene from '@/components/PixelScene.vue'
import { useSession } from '@/stores/session'
import { PROFILES } from '@/config'
import ToastHost from '@/components/ToastHost.vue'

const route = useRoute()
const auth = useAuth()
const settings = useSettings()
const words = useWords()
const progress = useProgress()
const grammar = useGrammar()
const essentials = useEssentials()
const parts = useParts()
const toast = useToast()

const showChrome = computed(() => route.meta.chrome !== false && auth.signedIn)
// v7: the stage (the two learners and the cat) is for arriving and finishing;
// inside a lesson there is only the still landscape
const showStage = computed(() => route.meta.scene === 'open')
const me = computed(() => PROFILES.find(p => p.email === auth.user?.email)?.avatar || 'him')
const session = useSession()
watch(showStage, on => { document.documentElement.dataset.stage = on ? 'on' : 'off' }, { immediate: true })
// the learner's character cheers when they come back to a home screen with
// one more period done than when they left it — not on every visit
const cheer = ref(0)
let seenDone = null
watch([showStage, () => session.completedCount], ([on, n]) => {
  if (!on) return
  if (seenDone !== null && n > seenDone) cheer.value++
  seenDone = n
}, { immediate: true })

async function bootUserData () {
  await settings.load()
  await Promise.all([words.hydrate(), progress.load(), grammar.load(), essentials.load(), parts.load()])
}

onMounted(async () => {
  settings.applyTheme()
  if (!auth.ready) await auth.init()
  if (auth.signedIn) await bootUserData()

  window.addEventListener('online', () => {
    progress.flush()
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
  <PixelScene :stage="showStage" :who="me" :cheer="cheer" />
  <!-- Enter-only page transition: the old page leaves at once, the new one
       settles in over 140 ms. v3 faded out, waited, then faded in — 360 ms of
       blank screen on every tap. -->
  <RouterView v-slot="{ Component }">
    <Transition name="page">
      <component :is="Component" />
    </Transition>
  </RouterView>

  <TabBar v-if="showChrome" />
  <ToastHost />
</template>
