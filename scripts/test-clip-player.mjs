/**
 * v9 — a clip as one thing with a play button (src/lib/clipPlayer.js), with a made-up sound: when the next step
 * opens, what happens without a sound, and that nothing goes on playing behind the learner's back.
 *
 *   node scripts/test-clip-player.mjs
 */
import assert from 'node:assert/strict'
import { clipPlayer, WAIT_MS, SLOW } from '../src/lib/clipPlayer.js'

let n = 0
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }

/* ---- time and sound, made up ---- */
let now = 1e6
let timers = []
let id = 0
globalThis.setTimeout = (fn, ms = 0) => { timers.push({ id: ++id, at: now + ms, fn }); return id }
globalThis.clearTimeout = x => { timers = timers.filter(t => t.id !== x) }
Date.now = () => now
const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve() }
async function wait (ms) {
  await settle()
  const end = now + ms
  for (;;) {
    const t = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at)[0]
    if (!t) break
    now = Math.max(now, t.at)
    timers = timers.filter(o => o !== t)
    t.fn()
    await settle()
  }
  now = end
  await settle()
}

const LINES = [{ text: 'One.', voice: 'normal' }, { text: 'Two.', voice: 'second' }, { text: 'Three.', voice: 'normal' }]
/** @param {object} w  loads: ms until the files are in · fails · secs: lengths · engine · late: line 2 is "over" this much after its end · mute: this line makes no sound */
function world (w = {}) {
  const heard = []
  let cut = null
  const io = {
    unlockAudio: () => {}, engine: () => w.engine || 'system',
    sleep: ms => new Promise(resolve => setTimeout(resolve, ms)),
    stopSpeaking: () => { cut?.(); cut = null },
    loadRecorded: () => new Promise((resolve, reject) => setTimeout(() => (w.fails ? reject(new Error('nofile')) : resolve(w.secs || [1, 1, 1])), w.loads ?? 5)),
    speak: (text, o) => new Promise(resolve => {
      io.stopSpeaking()
      const i = LINES.findIndex(l => l.text === text)
      if (w.mute === i) { o.onSilent(); return resolve(false) }
      const mine = { text, voice: o.voice, rate: o.rate, at: now, over: false }
      heard.push(mine)
      o.onStart()
      const t = setTimeout(() => { cut = null; mine.over = true; resolve(true) }, 1000 + (i === 1 ? w.late || 0 : 0))
      cut = () => { clearTimeout(t); resolve(false) }
    })
  }
  return { p: clipPlayer(() => LINES, () => ({ rate: 0.9 }), io), heard, w, io, said: () => heard.map(h => h.text + (h.over ? '' : '…')).join(' ') }
}

{
  const { p, heard, said } = world()
  p.toggle(); await wait(500)
  eq([p.state.value, p.at.value, p.ms.value, p.ends.value], ['play', 0, 1000, 0], 'it plays, and nothing is open yet')
  await wait(1000)
  eq([p.at.value, heard[1].voice, heard[1].at - heard[0].at], [1, 'second', 1350], 'the next line in its own voice, a breath later')
  await wait(2000)
  eq([p.state.value, p.ends.value, p.whole.value], ['play', 0, false], 'in the last line: still not open')
  await wait(500)
  eq([p.state.value, p.ends.value, p.whole.value, said()], ['idle', 1, true, 'One. Two. Three.'], 'open at the end of the last one')
  p.toggle(); await wait(6000)
  eq([p.ends.value, heard.length], [2, 6], 'again, from the start')
}

/* ---- pause, go on, start over; tapping twice ---- */
{
  const { p, said } = world()
  p.toggle(); await wait(100); p.toggle(); await wait(100)
  eq(p.state.value, 'play', 'the second tap of a double tap is not a pause')
  await wait(1600); p.toggle(); await wait(5000)
  eq([p.state.value, p.at.value, said()], ['pause', 1, 'One. Two.…'], 'paused in the second line, and it stays quiet')
  p.toggle(); await wait(4000)
  eq([said(), p.ends.value], ['One. Two.… Two. Three.', 1], 'it goes on with that line from its beginning, and the end counts')
  p.toggle(); await wait(1500); p.pause(); p.again(); await wait(4500)
  eq([said().slice(-16), p.ends.value], ['One. Two. Three.', 2], 'or from the start')
}

/* ---- one line; slowly; another one before the first is over ---- */
{
  const { p, heard, said } = world()
  p.line(2); await wait(300)
  eq([p.state.value, p.at.value, p.only.value], ['play', 2, true], 'one line by itself')
  await wait(1000)
  eq([p.state.value, p.ends.value, p.whole.value, said()], ['idle', 0, false, 'Three.'], '… opens nothing')
  p.line(0, { slow: true }); await wait(300)
  eq([heard.at(-1).rate, p.ms.value > 1200], [SLOW, true], 'slowly: the ring takes longer, too')
  p.line(1); await wait(1500)
  eq([said(), p.state.value], ['Three. One.… Two.', 'idle'], 'a newer tap wins, and the older run ends there')
  p.toggle(); await wait(700); p.line(2); await wait(3000)
  eq([said().endsWith('One.… Three.'), p.ends.value], [true, 0], 'a line in the middle of the clip: the clip does not go on behind it')
}

/* ---- no sound ---- */
{
  const slow = world({ loads: WAIT_MS + 2000 })
  slow.p.toggle(); await wait(WAIT_MS - 10)
  eq([slow.p.silent.value, slow.p.state.value], [false, 'load'], 'on its way')
  await wait(20)
  eq([slow.p.silent.value, slow.p.sounded.value], [true, false], 'nothing after three seconds: it can be passed over')
  await wait(2100)
  eq([slow.p.silent.value, slow.p.state.value], [false, 'play'], 'it came after all')

  const dead = world({ fails: true })
  dead.p.toggle(); await wait(100)
  eq([dead.p.silent.value, dead.p.state.value, dead.said()], [true, 'idle', ''], 'a file that will not load: said at once, and no other voice steps in')
  dead.w.fails = false
  dead.p.toggle(); await wait(5000)
  eq([dead.p.silent.value, dead.p.ends.value], [false, 1], 'another try can work')

  const bare = world({ secs: [1, null, 1], engine: 'audio' })
  bare.p.toggle(); await wait(100)
  eq([bare.p.silent.value, bare.said()], [true, ''], 'files only, and a line without one: Gemini is not asked')
  const own = world({ secs: [1, null, 1] })
  own.p.toggle(); await wait(5000)
  eq([own.p.ends.value, own.said()], [1, 'One. Two. Three.'], 'where the device has a voice of its own, that one says it')

  const hole = world({ mute: 1 })
  hole.p.toggle(); await wait(1600)
  eq([hole.p.silent.value, hole.p.state.value, hole.p.at.value, hole.p.ends.value], [true, 'pause', 1, 0], 'silent in the middle: it stands at that line, and nothing opens')
}

/* ---- the phone took the sound away: `speak` says "over" long after ---- */
{
  const { p, w } = world({ late: 2600 })
  p.toggle(); await wait(6000)
  eq([p.state.value, p.at.value, p.ends.value], ['pause', 1, 0], 'a line that took far too long was not heard')
  w.late = 0
  p.toggle(); await wait(3000)
  eq(p.ends.value, 1, '… it is played again, and then the clip has been heard')
}

/* ---- another sound of the page; another step; another clip ---- */
{
  const { p, io, said } = world()
  p.toggle(); await wait(300); io.stopSpeaking(); await wait(5000)
  eq([p.state.value, said()], ['pause', 'One.…'], 'stopped from outside: it waits, it does not talk over the other sound')
  p.stop(); await wait(100)
  eq([p.state.value, p.at.value], ['idle', 0], 'another step')
  p.toggle(); await wait(20); p.stop(); await wait(5000)
  eq([p.state.value, said()], ['idle', 'One.… One.…'], 'left while it was playing')
  const late = world({ loads: 800 })
  late.p.toggle(); await wait(100); late.p.stop(); await wait(5000)
  eq([late.said(), late.p.ends.value], ['', 0], 'left while it was loading: nothing begins to play on the next page')
  p.toggle(); await wait(5000); p.reset()
  eq([p.ends.value, p.whole.value, p.sounded.value], [0, false, false], 'as if it had never been played')
  eq(timers.length, 0, 'no timer is left')
}

console.log(`clip-player: ${n} assertions passed`)
process.exit(0)
