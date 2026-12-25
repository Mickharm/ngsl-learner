/**
 * The example question that answers a mistake (components/ui/FollowUp.vue), whatever station it comes up in: played
 * by somebody who knows the content, and its mark compared with what was meant.
 *
 *   playFollow(ctx)    answers the one that is open → what was done, null when none is
 *   readFollow(ctx)    what is on the screen: { kind, cause, ref, state, stem, mark, options, build }
 *   rightOf(ctx, f)    which option is right, worked out from src/data; -1 when it cannot be told from there. (Asked
 *                      last: ctx.truths, what the stations' modules know of their own questions — README.md, truthOf)
 *   buildWord(ctx, tiles, places, word)   the tiles, in order, that spell the word (ChunkBuild), or null
 *
 * On ctx: `playFollow` (the thumb calls it before anything else; a station's player may), `follow`, the tally, and
 * known(): { asked, right, zhOf }, the content's own answers, by keyOf(stem or sentence).
 */
import GRAMMAR from '../../src/data/grammar.js'
import GRAMMAR_TIPS from '../../src/data/grammar-tips.js'
import ESSENTIALS from '../../src/data/essentials.js'
import ESSENTIAL_TIPS from '../../src/data/essentials-tips.js'

const GAP = '___'
const keyOf = s => String(s || '').replace(/[_＿]{2,}/g, GAP).replace(/[‘’]/g, "'").replace(/`/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
/** "at / on" fills two gaps */
const fill = (stem, option) => {
  const n = stem.split(GAP).length - 1; const two = option.split(/\s*\/\s*/)
  let i = 0
  return keyOf(stem.replaceAll(GAP, () => (n > 1 && two.length === n ? two[i++] : i++ ? '' : option)))
}

/** Every question of the lesson data by its stem → the right texts; every sentence known to be right; the words' sentences → their Chinese. */
function readContent (dict) {
  const asked = new Map(); const right = new Set(); const zhOf = new Map()
  const add = (stem, text) => { const k = keyOf(stem); if (!asked.has(k)) asked.set(k, new Set()); asked.get(k).add(text); right.add(fill(k, text)) }
  const lesson = d => {
    if (d?.options && Number.isInteger(d.answer)) add(d.q, String(d.options[d.answer]))
    if (typeof d?.answer === 'string') for (const s of [d.answer, ...(d.alt || [])]) right.add(keyOf(s))
  }
  for (const u of [...GRAMMAR, ...ESSENTIALS]) {
    for (const d of [...(u.drills || []), ...(Array.isArray(u.extra) ? u.extra : [])]) lesson(d)
    for (const e of u.examples || []) if (e?.en) right.add(keyOf(e.en))
  }
  for (const t of [...Object.values(GRAMMAR_TIPS), ...Object.values(ESSENTIAL_TIPS)]) for (const d of t.more || []) lesson(d)
  for (const e of Object.values(dict.seed)) for (const x of e.examples || []) { const k = keyOf(x.en); right.add(k); if (!zhOf.has(k)) zhOf.set(k, new Set()); zhOf.get(k).add(x.zh) }
  return { asked, right, zhOf }
}

export function init (ctx) {
  ctx.follow = { asked: 0, right: 0, wrong: 0, blind: {}, bad: [], causes: {} }
  let content = null
  ctx.known = () => (content = content || readContent(ctx.dict))
  ctx.keyOf = keyOf
  ctx.playFollow = function () { return playFollow(this) }      // (on a second device: its own page)
}

export const readFollow = ctx => ctx.page.evaluate(() => {
  const f = [...document.querySelectorAll('[data-follow]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }).at(-1)
  if (!f) return null
  const stem = f.querySelector('.fu__stem')?.cloneNode(true)
  const mark = stem?.querySelector('.fu__mark')?.textContent.trim() || ''
  stem?.querySelectorAll('.fu__gap').forEach(g => { g.textContent = '___' })
  const cb = f.querySelector('.cb')
  return {
    kind: f.dataset.q || 'evidence', cause: f.dataset.follow, ref: f.dataset.ref || '', state: f.dataset.state || '',
    stem: (stem?.textContent || '').replace(/\s+/g, ' ').trim(), mark,
    options: [...f.querySelectorAll('.fu__opt')].map(o => o.querySelector('span')?.textContent.trim() || ''),
    marked: f.classList.contains('fu--right') ? 'right' : f.classList.contains('fu--wrong') ? 'wrong' : '',
    build: cb && { phase: [...cb.classList].find(c => /^cb--/.test(c))?.slice(4), places: [...cb.querySelectorAll('.cb__place .cb__t')].map(e => e.textContent.trim()), tiles: [...cb.querySelectorAll('.cb__tile')].map(e => ({ text: e.textContent.trim(), used: e.disabled })) }
  }
}).catch(() => null)

/** What a station's module says is right for one of its questions: { texts }, the options · { word } or { pieces }, what is built. */
function told (ctx, ref) {
  for (const f of ctx.truths || []) { try { const t = f(ref); if (t) return t } catch { /* not a question of that station */ } }
  return null
}
export function rightOf (ctx, f) {
  const only = hits => (hits.length === 1 ? hits[0] : -1)
  const all = f.options.map((o, i) => i)
  if (f.kind !== 'pick') return -1
  const { asked, right } = ctx.known()
  const stem = keyOf(f.stem)
  const texts = asked.get(stem)
  if (texts) { const a = only(all.filter(i => texts.has(f.options[i]))); if (a >= 0) return a }
  if (stem.includes(GAP)) {
    const a = only(all.filter(i => right.has(fill(stem, f.options[i]))))
    if (a >= 0) return a
    // a phrase of a word (make a ___)
    const hits = ctx.dict.frames.get(stem.split(GAP).map(ctx.dict.squish).join('|')) || []
    const b = only(all.filter(i => hits.some(h => h.answer === f.options[i].toLowerCase())))
    if (b >= 0) return b
  } else if (f.mark) {
    const a = only(all.filter(i => meaningsOf(ctx, /^word:\d+$/.test(f.ref) ? Number(f.ref.slice(5)) : ctx.dict.lookup(f.mark)).includes(f.options[i])))
    if (a >= 0) return a
  }
  const mine = told(ctx, f.ref)?.texts
  return mine ? only(all.filter(i => mine.includes(f.options[i]))) : -1
}
/** Everything an option may show a word's meaning as. */
const meaningsOf = ({ dict }, id) => (id ? [dict.fullOf(id), ...dict.glossesOf(id), ...(dict.seed[id]?.meanings || []).map(m => m.zh)].map(String) : [])

/** Which tiles, in order, spell `word` over `places` places: their indices, or null. */
export function buildWord (tiles, places, word) {
  const go = (rest, used) => {
    if (!rest) return used.length === places ? used : null
    if (used.length >= places) return null
    for (let i = 0; i < tiles.length; i++) {
      if (used.includes(i) || !tiles[i] || !rest.startsWith(tiles[i])) continue
      const hit = go(rest.slice(tiles[i].length), [...used, i]); if (hit) return hit
    }
    return null
  }
  return go(String(word).toLowerCase(), [])
}

const settled = ctx => ctx.page.waitForFunction(() => { const f = [...document.querySelectorAll('[data-follow]')].at(-1); return !f || f.dataset.state !== 'ask' }, null, { timeout: 3000 }).catch(() => {})

export async function playFollow (ctx) {
  const { page, follow, chance, rand, shot } = ctx
  let f = await readFollow(ctx)
  if (!f || f.state !== 'ask') return null
  await ctx.held()
  let sure = false; let right = true; let what = ''
  if (f.kind === 'build') {
    // the word: by its number, as its station knows it, as it stands there to be looked at, or as it was heard
    const byId = /^word:\d+$/.test(f.ref) && ctx.dict.headOf.get(Number(f.ref.slice(5))); const mine = told(ctx, f.ref)
    const word = byId || mine?.word || mine?.pieces?.join('') || (f.build?.phase === 'look' ? f.build.places.join('') : (await ctx.heard(20)).filter(e => e.word).at(-1)?.text)
    if (!follow.causes[`${f.cause} build`]) await shot('follow-build')
    // the look is watched to its end, or cut short by the first tile, as the dice fall
    if (chance(0.5)) await page.waitForFunction(() => !document.querySelector('.cb--look, .cb--wait'), null, { timeout: 6000 }).catch(() => {})
    f = await readFollow(ctx); if (!f?.build) return 'follow: gone'
    const tiles = f.build.tiles.map(t => t.text); const places = f.build.places.length
    const way = word && buildWord(tiles, places, word)
    sure = !!way; right = sure && ctx.wantsRight()
    let order = way || tiles.map((t, i) => i).sort(() => rand() - 0.5).slice(0, places)
    if (way && !right) {
      // wrong: another order of the same pieces, or a piece that does not belong
      const spare = tiles.map((t, i) => i).filter(i => !way.includes(i) && !way.some(k => tiles[k] === tiles[i]))
      order = [...way]
      if (spare.length && (chance(0.5) || places < 2)) order[Math.floor(rand() * places)] = spare[Math.floor(rand() * spare.length)]
      else [order[0], order[places - 1]] = [order[places - 1], order[0]]
      right = order.map(i => tiles[i]).join('') === word       // (two pieces alike)
    }
    what = `${word}: ${order.map(i => tiles[i]).join('·')}`
    for (const i of order) { await page.locator('[data-follow] .cb__tile').nth(i).click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(60 + rand() * 120) }
    await ctx.tap('[data-follow] [data-act=check]')
  } else {
    if (!f.options.length) return null
    let k = rightOf(ctx, f)
    if (f.kind === 'hear') {
      // what is played — asked for again, so that it is not the sound of the question before. Its options: words, or meanings
      const plays = () => page.evaluate(() => (window.__ttsTrace || []).length)
      const n = await plays()
      await ctx.tap('[data-follow] [data-act=play]')
      await page.waitForFunction(n => (window.__ttsTrace || []).length > n, n, { timeout: 4000 }).catch(() => {})
      const said = (await plays()) > n ? (await ctx.heard(1))[0].text.toLowerCase() : ''
      k = f.options.findIndex(o => o.toLowerCase() === said)
      if (k < 0 && said) { const mine = meaningsOf(ctx, ctx.dict.lookup(said)); const hits = f.options.map((o, i) => (mine.includes(o) ? i : -1)).filter(i => i >= 0); if (hits.length === 1) k = hits[0] }
    }
    if (!follow.causes[`${f.cause} ${f.kind}`]) await shot(`follow-${f.kind}`)
    sure = k >= 0; right = sure && ctx.wantsRight()
    const others = f.options.map((o, i) => i).filter(i => i !== k)
    const i = right ? k : (sure ? others : f.options.map((o, i) => i))[Math.floor(rand() * (sure ? others.length : f.options.length))]
    what = `${f.stem || f.kind} → ${f.options[i]}`
    if (chance(0.2)) await ctx.tap('[data-follow] [data-act=zh]')
    await page.locator('[data-follow] .fu__opt').nth(i).click({ timeout: 1500 }).catch(e => { ctx.lastClickError = String(e?.message || e).split('\n')[0] })
  }
  await settled(ctx)
  const after = await readFollow(ctx)
  const key = `${f.cause || '?'} ${f.kind}`; follow.causes[key] = (follow.causes[key] || 0) + 1
  follow.asked++
  if (after && after.state === 'done') {
    await shot(after.marked === 'right' ? 'follow-right' : 'follow-wrong')
    if (after.marked === 'right') follow.right++; else follow.wrong++
    if (sure && (after.marked === 'right') !== right) follow.bad.push(`${ctx.dayLabel} ${key} ${f.ref}: ${what} — meant ${right ? 'right' : 'wrong'}, marked ${after.marked}`)
    if (!sure) (follow.blind[key] = follow.blind[key] || []).push(what)
  }
  return `follow: ${what}`
}

export function finish (ctx) {
  const { follow, check } = ctx
  if (!follow.asked) return
  const blind = Object.entries(follow.blind)
  console.log(`  example questions: ${follow.asked} answered (${follow.right} right, ${follow.wrong} wrong) — ${Object.entries(follow.causes).map(([k, n]) => `${k} ${n}`).join(', ')}${blind.length ? `; answered blindly, the content does not say what is right: ${blind.map(([k, l]) => `${k} ${l.length} (${l[0].slice(0, 60)})`).join(', ')}` : ''}`)
  check('an example question is marked as its content says', !follow.bad.length, follow.bad.slice(0, 3).join(' ‖ '))
}
