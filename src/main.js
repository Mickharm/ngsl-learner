import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { startUpdates, updatePending, applyPendingUpdate } from './lib/updater'
import App from './App.vue'
import router from './router'
import './styles/main.css'
import base from './data/words.base.json'
import { setHeadwords, setKeyProvider, expectRecorded, setRecorded } from './lib/audioTts'
import { setFallbackNotifier } from './lib/tts'
import { setTutorKey } from './lib/tutor'
import { useSettings } from './stores/settings'
import { useToast } from './stores/toast'
import { useProgress } from './stores/progress'
import lacquerNormal from './assets/art/objects/lacquer-pill-normal.webp'
import lacquerPressed from './assets/art/objects/lacquer-pill-pressed.webp'

// v8.0: the lacquer of the main button is asked for before the first page, so no button is ever painted without it
for (const url of [lacquerNormal, lacquerPressed]) { const im = new Image(); im.decoding = 'async'; im.src = url }

const app = createApp(App)
app.use(createPinia())
app.use(router)

// v6.2.0: audio-file speech for devices whose Web Speech is silent (iOS 27)
setHeadwords(base.map(w => w.h))
// v7.2.0: which sentences are recorded — a chunk of its own, so the first paint does not wait for it;
// until it is in, nothing is asked of Gemini (audioTts.recordedReady)
expectRecorded()
import('./data/recorded.js').then(m => setRecorded(m.default), () => setRecorded(null))
setKeyProvider(() => useSettings().state.geminiKey)
setTutorKey(() => useSettings().state.geminiKey)
const FALLBACK = {
  nokey: '這一句沒有預錄的語音，要 Gemini API Key 才能唸（設定頁）',
  quota: 'Gemini 語音每分鐘的上限到了，等幾秒再按一次',
  daily: '今天的句子語音額度用完了（台灣時間 16:00 重新計算）；單字發音不受影響',
  cap: 'Gemini 這個月的花費上限到了（AI Studio › Spend 可以調高），句子語音先暫停；單字發音不受影響',
  nomodel: '這把 Gemini Key 沒有可用的語音模型，沒有預錄的句子暫時唸不出來',
  nofile: '音檔下載失敗（網路不穩？），可以再按一次播放'
}
setFallbackNotifier(code => useToast().push(FALLBACK[code] || '這一句的語音暫時產生不出來，可以再按一次', { kind: 'warn', ms: 4200 }))

app.mount('#app')

/**
 * Pick up a new deploy without the learner doing anything.
 *
 * Up to v3.0.0 the service worker was registered by the plugin's bare
 * registerSW.js: a new build installed and took control in the background,
 * but the page on screen stayed the old build until a manual reload — on a
 * home-screen app that meant "it still shows 2.0". From v3 to v7.0.4 the
 * plugin's autoUpdate client reloaded the page the moment the new worker
 * took over — which, on the first launch after a deploy, was a few seconds
 * into the first lesson (see lib/updater.js, v7.0.5).
 *
 * Now (lib/updater.js): on launch and every time the app comes back to the
 * foreground it compares its build with the server's version.json and, if
 * stale, updates — escalating to a clean reload when the worker does not take
 * over. The reload itself waits until the learner is not in a lesson: a
 * lesson is any screen without the tab bar (meta.chrome false), and the
 * guard below turns the next screen change into a load of that screen in the
 * new build.
 */
const inLesson = () => {
  const m = router.currentRoute.value?.meta || {}
  return m.chrome === false && !m.public
}
router.beforeEach((to, from) => {
  // the first navigation of a page load has nothing old to leave behind
  if (!from.matched.length || !updatePending()) return true
  return applyPendingUpdate(to.fullPath) ? false : true
})
// the answers still queued go to the server before the page reloads
startUpdates({ busy: inLesson, before: () => useProgress().flush() })
