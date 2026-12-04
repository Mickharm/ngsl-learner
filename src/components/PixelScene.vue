<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { PX, makeWorld, makeStage } from '@/lib/pixelWorld'

/**
 * The place behind the app (v7): a pixel-art Kyoto in autumn, washed very
 * pale, and — on the home screens — the strip of moss at the bottom where the
 * two learners and their cat live.
 *
 * Both are small canvases, one cell = 2 px, scaled up unsmoothed. One
 * requestAnimationFrame drives them: the landscape repaints about ten times a
 * second (clouds, a deer lowering its head), the stage every frame.
 *
 *   stage  true   arriving and finishing: the stage is shown and everything moves
 *   stage  false  inside a lesson: no stage, and the landscape is painted once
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
  who: { type: String, default: 'him' },       // whose character reacts: him | her
  cheer: { type: Number, default: 0 }
})

// how pale the picture is: the finance app's 0.7 on a home screen, paler
// still behind a lesson, where there are words to read on top of it
const WASH_HOME = 0.74
const WASH_LESSON = 0.86
const wash = () => (props.stage ? WASH_HOME : WASH_LESSON)
const DOCK_H = 160
const SS = 0.75
const WORLD_EVERY = 6

const root = ref(null)
const worldEl = ref(null)
const stageEl = ref(null)
const dock = ref(null)

let eWorld = null; let eStage = null
let raf = 0; let timer = 0; let running = false
let last = 0; let T = 0; let frame = 0; let sky = null
let w0 = 0; let h0 = 0; let ro = null

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const hashHour = () => { const m = /[#&?]t=([\d.]+)/.exec(location.hash); return m ? Number(m[1]) : null }   // #t=18.2 pins the hour (for screenshots)
const hour = () => { const f = hashHour(); if (f !== null) return f; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 }
const parallax = () => { const max = document.documentElement.scrollHeight - innerHeight; return max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0 }

function layout () {
  const el = root.value
  if (!el || !eWorld) return
  const w = el.clientWidth; const h = el.clientHeight
  if (!w || !h || (w === w0 && Math.abs(h - h0) < 2)) return
  w0 = w; h0 = h
  eWorld.resize(w, h)
  worldEl.value.style.width = `${worldEl.value.width * PX}px`
  worldEl.value.style.height = `${worldEl.value.height * PX}px`
  eStage.resize(w / SS, DOCK_H / SS)
  stageEl.value.style.width = `${stageEl.value.width * PX * SS}px`
  stageEl.value.style.height = `${stageEl.value.height * PX * SS}px`
  sky = null
}

function paint (t) {
  sky = eWorld.draw(t, hour(), parallax(), wash())
  if (props.stage) eStage.draw(t, sky, wash())
  if (eStage.fog && dock.value) dock.value.style.setProperty('--fog', eStage.fog)
}

function tick (now) {
  if (!running) return
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0))
  last = now; T += dt; frame++
  if (frame % WORLD_EVERY === 0 || !sky) sky = eWorld.draw(T, hour(), parallax(), wash())
  eStage.update(dt)
  eStage.draw(T, sky, wash())
  if (frame % 15 === 0 && eStage.fog && dock.value) dock.value.style.setProperty('--fog', eStage.fog)
  raf = requestAnimationFrame(tick)
}

function stop () { running = false; cancelAnimationFrame(raf); clearInterval(timer) }
function start () {
  stop()
  if (!eWorld || document.hidden) return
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
  const a = eStage.hit((e.clientX - r.left) / SS, (e.clientY - r.top) / SS)
  if (a) { eStage.jump(a, a.isCat ? 'heart' : 'note'); if (!running) paint(T + 0.1) }
}

onMounted(() => {
  eWorld = makeWorld(worldEl.value)
  eStage = makeStage(stageEl.value, 86 / SS)
  layout(); start()
  ro = new ResizeObserver(() => { layout(); if (!running) paint(T || 2) })
  ro.observe(root.value)
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('click', onClick)
})
onUnmounted(() => {
  stop(); ro?.disconnect()
  document.removeEventListener('visibilitychange', onVis)
  window.removeEventListener('click', onClick)
})
watch(() => props.stage, start)
watch(() => props.cheer, n => { if (n && props.stage && eStage) eStage.burst(props.who === 'her' ? eStage.her : eStage.him) })
</script>

<template>
  <!-- two siblings, not one wrapper: the picture sits BEHIND the page
       (z-index -1) and the stage in FRONT of it (150); a common positioned
       parent would be one stacking context and could only be one of the two -->
  <div ref="root" class="px__world" aria-hidden="true"><canvas ref="worldEl" class="px__canvas" /></div>
  <div ref="dock" class="px__dock" :data-on="props.stage ? 'true' : 'false'" aria-hidden="true"><canvas ref="stageEl" class="px__canvas" /></div>
</template>

<style scoped>
.px__world { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
/* paper fibre over the picture; also keeps the washes from banding */
.px__world::after {
  content: ''; position: absolute; inset: 0; opacity: 0.36; pointer-events: none;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .44  0 0 0 0 .36  0 0 0 0 .28  0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}
.px__canvas { display: block; position: absolute; left: 0; top: 0; image-rendering: crisp-edges; image-rendering: pixelated; }
/* the stage: over the content, under the tab bar; a mist the colour of the
   moss above it, so content fades before it reaches the characters */
.px__dock { position: fixed; left: 0; right: 0; z-index: 150; height: 160px; pointer-events: none; bottom: calc(max(12px, env(safe-area-inset-bottom, 0px) - 10px) - 12px); transition: opacity 0.35s ease; }
.px__dock[data-on="false"] { opacity: 0; visibility: hidden; }
.px__dock::before { content: ''; position: absolute; left: 0; right: 0; top: -56px; height: 134px; background: linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--fog, #E6EEDC) 82%, transparent) 30%, var(--fog, #E6EEDC) 54%); }
.px__dock::after { content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 60px; background: var(--fog, #E6EEDC); }
.px__dock canvas { top: 0; }
</style>
