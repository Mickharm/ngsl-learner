/**
 * The hurried thumb: it presses what can be pressed until the screen moves on.
 * It is how the robot plays every screen that has no player of its own, and
 * the way out of every screen that has one. The point is not the score — it
 * is that no sequence of taps leaves the learner on a screen with nothing to
 * press.
 *
 *   thumb(ctx)              one press → what was pressed (or a move's own words), null when there was nothing
 *   playOn(ctx, o)          presses until the station says it is done ('done'), its screen is left ('left'), or
 *                           the screen stops responding ('stuck', which fails the run)
 *
 * It finds its way by the attributes of the spec (data-opt, data-next, data-act …), so a screen it has never seen
 * is got through as well; the classes further down are those of the screens that came before the attributes.
 * What it should do on a particular screen is that screen's module's:
 *   ctx.moves     tried first, in order: async ctx => what was done, or null when it is not that screen
 */
import { playWord } from './words.mjs'
import { measure } from './watch.mjs'

/** In this order; within one line, any of them. Behind an answer sheet nothing is pressed. */
const ANSWERS = [
  // (a pile to put a word on, a place to cut a word at: with the options, as neither leads anywhere alone)
  '[data-q][data-state="ask"] :is([data-opt], [data-pile], [data-cut]):not([disabled])',
  // 點出故事裡說明這件事的那一句: its options are the sentences of the text
  'body:has([data-q="find"][data-state="ask"]) [data-at]',
  '.sortbtn:not([disabled])', '.qopt:not([disabled])', '.popt:not([disabled])', '.dopt:not([disabled])', '.zone:not([disabled])',
  '.sortrow:not(:has(.bkt--on)) .bkt:not([disabled])',
  '.tapw:not([disabled])', '.tok:not(.tok--on):not([disabled])', '.wtile:not(.wtile--on):not([disabled])',
  '.mcard:not([disabled]):not(.mcard--done):not(.mcard--right)', '.opt:not([disabled])', '.optw:not([disabled])', '.gopt:not([disabled])', '.quiz__opt:not([disabled])',
  '.split__gap', 'button.lt:not([disabled])', '.tile:not([disabled])', '.topic:not([disabled])',
  '.abc__btn:not([disabled])', '.pill:not([disabled]):not(.pill--used)', '.unit--next', '.book', '.tick',
  // whatever else a question has to press
  '[data-q][data-state="ask"] button:not([disabled]):not([data-act]):not([data-next])'
]
const ON = ['[data-next]', '.as__next']
const CHECK = ['[data-act="check"]:not([disabled])', '[data-act="none"]:not([disabled])']
const FORWARD = [...CHECK, '[data-act="play"]:not([disabled])', '[data-act="dock"]', '.btn--primary:not([disabled]):not([data-act="next-station"])', '.btn--ink:not([disabled])', 'button:has-text("不等評分")', 'button:has-text("看答案")', '.guess__skip', '.wg__idk', 'button:has-text("下一"):not([data-act="next-station"])', 'button:has-text("繼續")', 'button:has-text("完成")', 'button:has-text("我不想猜")']
/** Tried only when nothing else has moved the screen for a while. */
const LAST = ['[data-act]:not([disabled]):not([data-act="next-station"]):not([data-act="more"])', 'button:has-text("跳過這個階段")', 'button:has-text("跳過"):not([data-act="next-station"])']

/**
 * idle     looks since the screen last changed
 * tried    how often each line was pressed since the station last got further (`since`: presses in all)
 */
export function init (ctx) { ctx.lastClickError = ''; ctx.idle = 0; ctx.since = 0; ctx.tried = new Map() }

/** The lines with something visible in them: [{ sel, at: [indices] }], in order. A sound that is on is not turned off. */
const offered = (ctx, lines) => ctx.page.evaluate(lines => {
  const over = document.querySelector('.as')
  const seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && (!over || over.contains(e)) }
  const out = []
  for (const sel of lines) {
    if (sel.includes('"play"') && window.__robot?.sounding()) continue
    let all; try { all = [...document.querySelectorAll(sel)] } catch { continue }
    const at = all.map((e, i) => (seen(e) ? i : -1)).filter(i => i >= 0)
    if (at.length) out.push({ sel, at })
  }
  return out
}, lines).catch(() => [])
async function pressOne (ctx, lines) {
  const { page, rand, tried } = ctx
  // the first line there is — but one that was pressed three times and has led nowhere (it opens and closes, plays and
  // stops) comes after those that have not
  const worn = h => Math.floor((tried.get(h.sel) || 0) / 3)
  const first = hits => hits.sort((a, b) => worn(a) - worn(b))[0]
  let hit = first(await offered(ctx, lines.filter(s => !s.includes(':has-text('))))
  if (!hit || worn(hit)) for (const sel of lines) if (sel.includes(':has-text(') && (!hit || worn({ sel }) < worn(hit)) && await page.locator(sel).first().isVisible().catch(() => false)) { hit = { sel, at: [0] }; break }
  if (!hit) return null
  tried.set(hit.sel, (tried.get(hit.sel) || 0) + 1)
  ctx.lastClickError = ''
  await page.locator(hit.sel).nth(hit.at[Math.floor(rand() * hit.at.length)]).click({ timeout: 1500 }).catch(e => { ctx.lastClickError = String(e?.message || e).split('\n').slice(0, 6).join(' / ').slice(0, 400) })
  return hit.sel
}

export async function thumb (ctx) {
  await ctx.held()
  const did = await ctx.playFollow(); if (did) return did
  // (a page of v8, PART=update, is got through without them: they and playWord know v9's screens)
  if (!ctx.old && !(await ctx.vis('.as'))) for (const move of ctx.moves) { const m = await move(ctx); if (m) return m }
  // a choice that has to be confirmed has both, and may be made and taken back for ever: sometimes the one, sometimes
  // the other (v8's words are nobody's: 不知道 is the short way through them)
  if (ctx.chance(0.4)) { const n = await pressOne(ctx, [...ON, ...CHECK, ...(ctx.old ? ['.wg__idk'] : [])]); if (n) return n }
  if (ctx.since > 30 && ctx.chance(0.4)) { const n = await pressOne(ctx, FORWARD); if (n) return n }
  return await pressOne(ctx, ANSWERS) || await pressOne(ctx, ON) || await pressOne(ctx, FORWARD) || (ctx.idle > 12 ? await pressOne(ctx, LAST) : null)
}

/**
 * The screen in a few words: `sig`, to see whether anything has changed; `at`, whether the station has got further —
 * its step, its questions and its count, which nothing that only opens, plays or is taken back changes.
 */
const signature = ctx => ctx.page.evaluate(() => {
  const main = document.querySelector('main'); const root = [...document.querySelectorAll('[data-screen]')].at(-1)
  let h = 0; for (const c of main?.innerText || '') h = (h * 31 + c.charCodeAt(0)) | 0
  return {
    sig: [root?.dataset.step || '', h, document.querySelectorAll('[class*="--done"], [class*="--found"], [class*="--open"], [class*="--on"], [class*="--right"], [class*="--used"]').length, document.querySelectorAll('[data-state="done"]').length, !!document.querySelector('.as'), (main?.innerText || '').slice(0, 120)].join('|'),
    at: [root?.dataset.step || '', document.querySelector('.shead__count')?.textContent.trim() || '', document.querySelectorAll('.opt--right, .qopt--right').length > 0, ...[...document.querySelectorAll('[data-q]')].map(e => `${e.dataset.q} ${e.dataset.ref || ''} ${e.dataset.state || ''}`)].join('|')
  }
}).catch(() => ({ sig: '', at: '' }))
/** So many presses that lead nowhere are enough: buttons that open and close, a choice made and taken back. */
const CIRCLES = 400
/** Something is being played: the screen may well have nothing to press until it has been heard. */
const playing = ctx => ctx.page.evaluate(() => !!window.__robot?.sounding()).catch(() => false)

/**
 * @param {string} o.route    the screen's route: another one = it was left
 * @param {string} o.station  the station, whose end is its 下一站
 * @param {string} o.label    for the checks and screenshots
 * @param {() => Promise<boolean>} [o.until]   stops there ('until'): asked whenever no answer sheet is open
 */
export async function playOn (ctx, { route, station, label, until = null }) {
  const { opt, page, check, shot, vis, routeNow } = ctx
  let last = ''; let place = null; let changed = Date.now(); let pressed = null
  ctx.idle = 0
  for (let step = 0; step < opt.steps; step++) {
    const r = await routeNow()
    if (r !== route) return 'left'
    const sheet = await vis('.as')
    if (!sheet && await vis('[data-act="next-station"]') && await ctx.stationState(station) === 'done') { await measure(ctx); return 'done' }
    if (until && !sheet && await until()) return 'until'
    const { sig, at } = await signature(ctx)
    if (sig !== last) { changed = Date.now(); ctx.idle = 0 } else ctx.idle++
    last = sig
    if (at !== place) { place = at; ctx.since = 0; ctx.tried = new Map() }
    if (ctx.since > CIRCLES) {
      await shot(`circles-${label}`)
      check(`${label}: the screen leads on`, false, `${ctx.since} presses on ${r} and no further than "${at.slice(0, 160)}": ${[...ctx.tried].map(([k, n]) => `${k} ${n}×`).join(', ').slice(0, 300)}`)
      return 'stuck'
    }
    const quiet = Date.now() - changed
    if (ctx.idle > 40 && quiet > (await playing(ctx) ? 90_000 : 6000)) {
      await shot(`stuck-${label}`)
      // what a tap in the middle of the screen would actually land on
      const under = await page.evaluate(() => [0.25, 0.4, 0.55, 0.7].map(f => { const e = document.elementFromPoint(innerWidth / 2, innerHeight * f); return e ? `${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 2).join('.')}` : 'nothing' }).join(' | ')).catch(() => '')
      const t0 = Date.now(); await page.evaluate(() => 1).catch(() => {})
      check(`${label}: the screen keeps responding`, false, `no way forward on ${r}: ${sig.slice(0, 160).replace(/\n/g, ' ')} — a tap lands on: ${under} — the page answers in ${Date.now() - t0} ms — last press: ${ctx.lastClickError || 'went through'}`)
      return 'stuck'
    }
    // (a word is a question; of the thumb's own presses about four are)
    if (ctx.idle === 0 && await ctx.between(pressed === 'word' ? 1 : 0.25)) { last = ''; pressed = null; continue }
    if (step % 12 === 0) {
      // v8.0 QA: a screen is captured once it has finished appearing (the page-enter fade over, and a moment more)
      if (opt.shots) { await page.waitForFunction(() => !document.querySelector('.page-enter-active'), null, { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(300) }
      await shot(`${label.split(' ').at(-1)}-${(await page.evaluate(() => [...document.querySelectorAll('[data-screen]')].at(-1)?.dataset.step || document.querySelector('.chip, .step, .phase__t, h1, h2')?.textContent.trim().slice(0, 8) || '')).replace(/[^\w\u4e00-\u9fff-]/g, '')}`)
    }
    pressed = null
    if (!sheet && !ctx.old && await vis('.wg')) { await ctx.held(); if (await playWord(ctx)) pressed = 'word' }
    pressed = pressed || await thumb(ctx)
    if (step < opt.trace) console.log(`    ${step} ${r} ← ${pressed}${ctx.lastClickError ? ` (${ctx.lastClickError.slice(0, 80)})` : ''}  | ${sig.split('|').at(-1).slice(0, 60).replace(/\n/g, ' ')}`)
    await page.waitForTimeout(pressed ? 60 : 120)
    if (pressed) { ctx.since++; await measure(ctx) }
  }
  check(`${label}: finishes`, false, `more than ${opt.steps} steps`)
  return 'steps'
}
