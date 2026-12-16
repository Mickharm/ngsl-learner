<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { PX, loadArt, makeWorld, makeStage } from '@/lib/pixelWorld'

/**
 * The place behind the app: a pixel Kyoto in autumn (v8: painted layers and
 * sprite sheets, src/lib/pixelWorld.js) and — on the home screens — the strip
 * of moss at the bottom where the two learners and their cat live.
 *
 * Both are small canvases, one cell = one art pixel = 1.5 pt, scaled up
 * unsmoothed. One requestAnimationFrame drives them: the landscape repaints
 * about ten times a second (clouds, a deer lowering her head), the stage
 * every frame.
 *
 *   stage  true   arriving and finishing: the stage is shown and everything
 *                 moves; the picture is clear at the top and fades toward the
 *                 paper behind the cards
 *   stage  false  inside a lesson: no stage, the picture paler, painted once
 *                 and left alone — nothing behind a word being learned moves
 *
 * It follows the real hour (dusk at dusk, lit windows at night). A hidden
 * tab stops it; "reduce motion" paints one still frame a minute.
 *
 * `cheer` (a counter) makes the signed-in learner's character jump with a
 * star: the home screen bumps it when a period has just been finished.
 */
const props = defineProps({
  stage: { type: Boolean, default: false },
  // v8.0: the scene open (a home screen's wash, everything moving) but the characters' strip left out — the sign-in page on a short screen
  characters: { type: Boolean, default: true },
  who: { type: String, default: 'him' },       // whose character reacts: him | her | cat
  cheer: { type: Number, default: 0 }
})

// How pale the picture is. A home screen: clear at the top, a little paler at
// the deer, then toward the paper where the cards begin (pixelWorld draws the
// gradient against the scene's near grass). Inside a lesson: one flat, paler
// wash, as before. The stage: the ground a little, the characters hardly.
const WASH_HOME = { top: 0.06, mid: 0.2, low: 0.9 }
const WASH_LESSON = 0.86
const WASH_STAGE = { ground: 0.38, chars: 0.04 }
const wash = () => (props.stage ? WASH_HOME : WASH_LESSON)
const WORLD_EVERY = 6

const root = ref(null)
const worldEl = ref(null)
const stageEl = ref(null)
const dock = ref(null)
const probe = ref(null)

let eWorld = null; let eStage = null
let raf = 0; let timer = 0; let running = false; let ready = false
let last = 0; let T = 0; let frame = 0; let sky = null
let w0 = 0; let h0 = 0; let ro = null

/**
 * v8.0: the ink of the home screen's date and title, by how light the sky is
 * behind them (relative luminance of pixelWorld's p.head): light lettering
 * under a night sky (and a dark dawn or late dusk), the full dark ink when
 * the sky is mid-grey (dusk) — where the date's softer grey would not read.
 */
const lum = (c) => c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
const skyInk = (p) => { if (p.night > 0.45) return 'night'; const L = lum(p.head || p.top); return L < 0.2 ? 'night' : L < 0.45 ? 'dusk' : '' }
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const hashHour = () => { const m = /[#&?]t=([\d.]+)/.exec(location.hash); return m ? Number(m[1]) : null }   // #t=18.2 pins the hour (for screenshots)
const hour = () => { const f = hashHour(); if (f !== null) return f; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 }
const parallax = () => { const max = document.documentElement.scrollHeight - innerHeight; return max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0 }
const safeTop = () => probe.value?.offsetHeight || 0
/**
 * Where the scene starts (pt): under the status bar, and on a short screen up
 * to 60 pt higher — by the same amount the home screen's title area shrinks
 * (DashboardView .hero__sky), so the deer stay just above the first card.
 */
const sceneTop = (h) => safeTop() + Math.max(-60, Math.min(0, (h - 844) / 2))

function layout () {
  const el = root.value
  if (!el || !eWorld || !ready) return
  const w = el.clientWidth; const h = el.clientHeight
  if (!w || !h || (w === w0 && Math.abs(h - h0) < 2)) return
  w0 = w; h0 = h
  eWorld.resize(w, h, sceneTop(h), safeTop())
  worldEl.value.style.width = `${worldEl.value.width * PX}px`
  worldEl.value.style.height = `${worldEl.value.height * PX}px`
  eStage.resize(w)
  stageEl.value.style.width = `${stageEl.value.width * PX}px`
  stageEl.value.style.height = `${stageEl.value.height * PX}px`
  sky = null
}

/**
 * v8.0: what the stage's fog and the moss under it are now (they follow the
 * hour), and whether the sky behind the home screen's title is dark enough
 * for light lettering (:root[data-night], DashboardView).
 */
let nightNow = null
function follow () {
  if (dock.value) {
    if (eStage.fog) dock.value.style.setProperty('--fog', eStage.fog)
    if (eStage.moss) dock.value.style.setProperty('--moss', eStage.moss)
  }
  const k = sky ? skyInk(sky) : ''
  if (k !== nightNow) {
    nightNow = k; const d = document.documentElement.dataset
    if (k === 'night') d.night = ''; else delete d.night
    if (k === 'dusk') d.dusk = ''; else delete d.dusk
  }
}

function paint (t) {
  sky = eWorld.draw(t, hour(), parallax(), wash())
  if (props.stage) eStage.draw(t, sky, WASH_STAGE)
  follow()
}

function tick (now) {
  if (!running) return
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0))
  last = now; T += dt; frame++
  if (frame % WORLD_EVERY === 0 || !sky) sky = eWorld.draw(T, hour(), parallax(), wash())
  eStage.update(dt)
  eStage.draw(T, sky, WASH_STAGE)
  if (frame % 15 === 0) follow()
  raf = requestAnimationFrame(tick)
}

function stop () { running = false; cancelAnimationFrame(raf); clearInterval(timer) }
function start () {
  stop()
  if (!eWorld || !ready || document.hidden) return
  paint(T || 1.5); paint(T || 1.5)
  // inside a lesson, or with reduced motion: a still picture, refreshed with the hour
  if (!props.stage || reduce()) { timer = setInterval(() => paint(T || 2), 60000); return }
  running = true; last = performance.now(); raf = requestAnimationFrame(tick)
}

function onVis () { if (document.hidden) stop(); else start() }
/** Tap a character and it jumps; the stage itself never takes a touch. */
function onClick (e) {
  if (!props.stage || !eStage) return
  const r = stageEl.value.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
  const a = eStage.hit(e.clientX - r.left, e.clientY - r.top)
  if (a) { eStage.jump(a, a.isCat ? 'heart' : 'note'); if (!running) paint(T + 0.1) }
}

onMounted(() => {
  eWorld = makeWorld(worldEl.value)
  eStage = makeStage(stageEl.value)
  ro = new ResizeObserver(() => { layout(); if (ready && !running) paint(T || 2) })
  ro.observe(root.value)
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('click', onClick)
  // the pictures are precached: a moment, not a wait
  loadArt().then(() => { if (!eWorld) return; ready = true; layout(); start() })
})
onUnmounted(() => {
  stop(); ro?.disconnect(); eWorld = null; delete document.documentElement.dataset.night; delete document.documentElement.dataset.dusk
  document.removeEventListener('visibilitychange', onVis)
  window.removeEventListener('click', onClick)
})
watch(() => props.stage, start)
// for checking the picture (screenshots): the stage, so its characters can be posed (makeStage › pose)
defineExpose({ stage: () => eStage })
watch(() => props.cheer, n => { if (n && props.stage && eStage) eStage.burst(eStage[props.who] || eStage.him) })
</script>

<template>
  <!-- two siblings, not one wrapper: the picture sits BEHIND the page
       (z-index -1) and the stage in FRONT of it (150); a common positioned
       parent would be one stacking context and could only be one of the two -->
  <div ref="root" class="px__world" aria-hidden="true"><canvas ref="worldEl" class="px__canvas" /><i ref="probe" class="px__probe" /></div>
  <div ref="dock" class="px__dock" :data-on="props.stage && props.characters ? 'true' : 'false'" aria-hidden="true"><canvas ref="stageEl" class="px__canvas" /></div>
</template>

<style scoped>
.px__world { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
/* how far down the status bar reaches: the scene starts under it */
.px__probe { position: absolute; left: 0; top: 0; width: 1px; height: env(safe-area-inset-top, 0px); visibility: hidden; }
.px__canvas { display: block; position: absolute; left: 0; top: 0; image-rendering: crisp-edges; image-rendering: pixelated; }
/* the stage: over the content, under the tab bar. Above it the page fades into
   the paper (--fog), so content is gone before it reaches the characters;
   under it, its own moss (--moss) carries on behind the tab bar */
.px__dock { position: fixed; left: 0; right: 0; z-index: 150; height: 161px; pointer-events: none; bottom: calc(max(12px, env(safe-area-inset-bottom, 0px) - 10px) - 12px); transition: opacity 0.35s ease; }
.px__dock[data-on="false"] { opacity: 0; visibility: hidden; }
.px__dock::before { content: ''; position: absolute; left: 0; right: 0; top: -60px; height: 124px; background: linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--fog, #F4F2EC) 86%, transparent) 30%, var(--fog, #F4F2EC) 46%); }
/* a short screen: the fog starts lower and is shorter, so the card above the characters stays clear */
@media (max-height: 700px) { .px__dock::before { top: -24px; height: 88px; } }
.px__dock::after { content: ''; position: absolute; left: 0; right: 0; top: calc(100% - 2px); height: 60px; background: var(--moss, #8FA344); }
.px__dock canvas { top: 0; }
</style>
