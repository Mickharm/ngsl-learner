<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { PX, loadArt, makeWorld, makeStage } from '@/lib/pixelWorld'
import { sceneGround } from '@/lib/chrome'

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
let w0 = 0; let h0 = 0; let g0 = 0; let ro = null

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const hashHour = () => { const m = /[#&?]t=([\d.]+)/.exec(location.hash); return m ? Number(m[1]) : null }   // #t=18.2 pins the hour (for screenshots)
const hour = () => { const f = hashHour(); if (f !== null) return f; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 }
const parallax = () => { const max = document.documentElement.scrollHeight - innerHeight; return max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0 }
const safeTop = () => probe.value?.offsetHeight || 0
/**
 * Where the scene starts (pt): under the status bar, and higher when the page's first card stands higher than the
 * picture was made for — on a short screen, and v9 on a home page with five stations under its card, which says
 * where that is (lib/chrome.js sceneGround). Then the deer stand just above the card's edge.
 */
const DEER_FEET = 305                          // from the scene's own top
const TITLE = 96                               // how far a page title on the picture reaches down, under the status bar
const sceneTop = (h) => (sceneGround.value
  ? Math.min(safeTop(), sceneGround.value - DEER_FEET - 9)
  : safeTop() + Math.max(-60, Math.min(0, (h - 844) / 2)))

function layout () {
  const el = root.value
  if (!el || !eWorld || !ready) return
  const w = el.clientWidth; const h = el.clientHeight
  if (!w || !h || (w === w0 && Math.abs(h - h0) < 2 && g0 === sceneGround.value)) return
  w0 = w; h0 = h; g0 = sceneGround.value
  // (0: a page whose title is on the picture; else there are no words on it, and its branches hang where they were painted)
  eWorld.resize(w, h, sceneTop(h), safeTop(), sceneGround.value ? 0 : TITLE)
  worldEl.value.style.width = `${worldEl.value.width * PX}px`
  worldEl.value.style.height = `${worldEl.value.height * PX}px`
  eStage.resize(w)
  stageEl.value.style.width = `${stageEl.value.width * PX}px`
  stageEl.value.style.height = `${stageEl.value.height * PX}px`
  sky = null
}

/** v8.0: what the stage's fog and the moss under it are now: they follow the hour. */
function follow () {
  if (!dock.value) return
  if (eStage.fog) dock.value.style.setProperty('--fog', eStage.fog)
  if (eStage.moss) dock.value.style.setProperty('--moss', eStage.moss)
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
  stop(); ro?.disconnect(); eWorld = null
  document.removeEventListener('visibilitychange', onVis)
  window.removeEventListener('click', onClick)
})
watch(() => props.stage, start)
// the page's card has moved: the picture with it, in the same frame
watch(sceneGround, () => { if (!ready) return; layout(); paint(T || 2) }, { flush: 'sync' })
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
   under it, its own moss (--moss) carries on behind the tab bar.
   (v9: it stands on the home indicator's inset like the bar does. It used to rise by only a third of it, and on
   a phone without a home button the two learners stood behind the bar up to their knees) */
.px__dock { position: fixed; left: 0; right: 0; z-index: 150; height: 161px; pointer-events: none; bottom: env(safe-area-inset-bottom, 0px); transition: opacity 0.35s ease; }
.px__dock[data-on="false"] { opacity: 0; visibility: hidden; }
/* (v9: as low and short on every screen as it was on a short one: the last of the five stations stands right above it) */
.px__dock::before { content: ''; position: absolute; left: 0; right: 0; top: -14px; height: 78px; background: linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--fog, #F4F2EC) 86%, transparent) 30%, var(--fog, #F4F2EC) 46%); }
/* (behind the picture, whose moss goes on for 60 pt under the strip: plain green only where even that ends) */
.px__dock::after { content: ''; position: absolute; z-index: -1; left: 0; right: 0; top: calc(100% - 2px); height: 60px; background: var(--moss, #8FA344); }
.px__dock canvas { top: 0; }
</style>
