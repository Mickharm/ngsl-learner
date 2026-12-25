/**
 * v8 — the art: what can be checked without a browser.
 *
 *   node scripts/test-art.mjs
 *
 * · every sprite frame lies inside its sheet, its foot point inside the frame,
 *   and a standing figure's feet on its bottom rows (the stage puts them on
 *   the feet line by that point);
 * · the pictures are the sizes the code places them at (one art pixel each);
 * · every UI glyph is a set of whole pixels inside its 15×15 grid;
 * · every story and every episode in the data has its cover, and no cover
 *   is for something that does not exist (d17–d24 may arrive before their
 *   episodes: they are allowed);
 * · every place a listening clip is in has its picture, and no picture is of
 *   another place;
 * · an explanation's ✅ / ❌ become the brush marks, and the text around them
 *   is still escaped.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FRAMES, WHOLE, BUBBLE_OF } from '../src/lib/pixelFrames.js'
import { UI } from '../src/lib/uiGlyphs.js'
import { inlineMd } from '../src/lib/format.js'
import STORIES from '../src/data/stories.js'
import SERIES_INDEX from '../src/data/series-index.js'
import CLIPS from '../src/data/clips.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ART = join(ROOT, 'src/assets/art')
let fails = 0; let n = 0
const ok = (cond, msg) => { n++; if (!cond) { fails++; console.log('  ✗ ' + msg) } }
/** width and height from a PNG's header */
const png = (f) => { const b = readFileSync(join(ART, f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } }
/** the same from a WebP's (with the extended header, as Chromium writes them; null: another kind) */
const webp = (f) => { const b = readFileSync(join(ART, f)); return b.toString('latin1', 12, 16) === 'VP8X' ? { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 } : null }

// sprite sheets
for (const [sheet, frames] of Object.entries(FRAMES)) {
  const s = png(`chars/${sheet}.png`)
  for (const [name, f] of Object.entries(frames)) {
    ok(f.x >= 0 && f.y >= 0 && f.x + f.w <= s.w && f.y + f.h <= s.h, `${sheet}.${name} lies inside its ${s.w}×${s.h} sheet`)
    ok(f.fx >= 0 && f.fx < f.w && f.fy >= 0 && f.fy < f.h, `${sheet}.${name}: its foot point is inside the frame`)
    ok(f.fy >= f.h - 2, `${sheet}.${name}: the feet are on the frame's bottom rows`)
  }
}
for (const k of ['front', 'side', 'joy', 'read', 'walk1', 'walk2', 'walk3', 'walk4']) ok(FRAMES.him[k] && FRAMES.her[k], `him and her both have ${k}`)
for (const k of ['sitFront', 'sitSide', 'sleep', 'standSide', 'standTailUp', 'paw', 'walk1', 'walk2', 'walk3', 'walk4']) ok(FRAMES.cat[k], `the cat has ${k}`)
const DEER = { stag: 'stag-stand', doe: 'doe-stand', doeDown: 'doe-headdown', doeGraze: 'doe-graze' }
for (const [k, file] of Object.entries(DEER)) { const s = png(`deer/${file}.png`); const [fx, fy] = WHOLE[k]; ok(fx < s.w && fy === s.h - 1, `${file}: foot point (${fx}, ${fy}) on its bottom row`) }
for (const [kind, num] of Object.entries(BUBBLE_OF)) { const s = png(`icons/bubble-${num}.png`); ok(s.w === 17 && s.h === 17, `bubble ${kind} → bubble-${num}, 17×17`) }

// the scene's pictures, at the sizes scene.json gives (the code places them in art px)
const SIZES = { 'scene/far.png': [256, 170], 'scene/mid.png': [307, 204], 'scene/near.png': [307, 204], 'scene/stage.png': [256, 107], 'sky/sun.png': [19, 19], 'sky/moon.png': [14, 20] }
for (const [f, [w, h]] of Object.entries(SIZES)) { const s = png(f); ok(s.w === w && s.h === h, `${f} is ${w}×${h} (is ${s.w}×${s.h})`) }
for (let i = 1; i <= 16; i++) { const s = png(`icons/lesson-${String(i).padStart(2, '0')}.png`); ok(s.w === 19 && s.h === 19, `lesson icon ${i} is 19×19`) }
for (const who of ['him', 'her', 'cat']) { const s = png(`avatars/${who}.png`); ok(s.w === 29 && s.h === 37, `avatar ${who} is 29×37`) }

// UI glyphs: whole pixels inside the grid
for (const [name, g] of Object.entries(UI)) {
  ok(g.d && g.d.length > 0, `glyph ${name} has pixels`)
  for (const path of [g.d, g.l].filter(Boolean)) {
    const runs = [...path.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)]
    ok(runs.length && runs.map(m => m[0]).join('') === path, `glyph ${name}: only whole-pixel runs`)
    ok(runs.every(m => +m[1] + +m[3] <= g.w && +m[2] < g.h && m[3] === m[4]), `glyph ${name}: inside its ${g.w}×${g.h} grid`)
  }
}
for (const name of ['home', 'courses', 'games', 'words', 'me', 'speakerWaves', 'heart', 'heartEmpty', 'chevL', 'chevR', 'close', 'send']) ok(UI[name], `glyph ${name} exists`)

// covers
const covers = new Set(readdirSync(join(ART, 'covers')).map(f => f.replace(/\.webp$/, '')))
for (const s of STORIES) ok(covers.has(s.id), `story ${s.id} has a cover`)
for (const e of SERIES_INDEX) ok(covers.has(e.id), `episode ${e.id} has a cover`)
const known = new Set([...STORIES.map(s => s.id), ...SERIES_INDEX.map(e => e.id)])
for (const id of covers) ok(known.has(id) || /^d(1[7-9]|2[0-4])$/.test(id), `cover ${id} belongs to a story or an episode`)
for (const id of covers) { const s = webp(`covers/${id}.webp`); ok(s?.w === 450 && s.h === 450, `cover ${id} is 450×450 (is ${s?.w}×${s?.h})`) }

// the places of the listening clips (views/ListenView.vue)
const places = new Set(readdirSync(join(ART, 'places')).map(f => f.replace(/\.webp$/, '')))
const heard = new Set(CLIPS.map(c => c.place))
for (const p of heard) ok(places.has(p), `the place ${p} has its picture`)
for (const p of places) { const s = webp(`places/${p}.webp`); ok(heard.has(p), `the picture ${p} is of a clip's place`); ok(s?.w === 600 && s.h === 288, `the picture ${p} is 600×288 (is ${s?.w}×${s?.h})`) }

// ✅ / ❌ in explanations
const md = inlineMd('❌ `a <b>` → ✅ **ok**')
ok(md === '<i class="ink-mark ink-mark--no" role="img" aria-label="錯"></i> <code>a &lt;b&gt;</code> → <i class="ink-mark ink-mark--ok" role="img" aria-label="對"></i> <strong>ok</strong>', `marks and escaping: ${md}`)

console.log(`${n - fails}/${n} art checks passed`)
process.exit(fails ? 1 : 0)
