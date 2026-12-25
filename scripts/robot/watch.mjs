/**
 * What must hold after every answer, whatever the station — looked at by the
 * page itself, because an answer sheet can close before a robot looks at it.
 *
 *   watchPage()      runs in the page before the app: writes down every answer sheet, every reason, example and
 *                    proving line, every wrong mark, every press
 *   attach(dev)      dev.drain(): what was written down since the last time, judged. (Called by every reload.)
 *   measure(ctx)     the page as it stands after a press: its width, the button that goes on
 *   finish(ctx)      the checks, one a rule and screen, with how often it was broken and the first cases
 *
 * It reads the attributes of the spec (section 9, "Attributes for the robot"), and of the shared parts only the
 * answer sheet's own classes. The rules:
 *
 *   · a wrong answer shows one line of reason, 1 to 26 characters, or the line that proves the right one
 *   · it is followed by one example at most
 *   · nothing is asked of Gemini unless 問老師 was tapped or the screen lives of it (AI_SCREENS)
 *   · nothing is wider than the screen
 *   · the button that goes on (data-next) can be reached, is 44 points high, and there is only one
 */
import { tagOf } from './core.mjs'

/** The longest reason (scripts/test-tips.mjs TIP_MAX, and spellReason). */
const REASON_MAX = 26
const HAN = /[\u4E00-\u9FFF]/
/** What takes up the line, as scripts/test-tips.mjs counts it: all but spaces and the English in it (the sheet has taken off its backticks). */
export const sizeOf = s => [...String(s).replace(/\/[^/\s]{1,24}\//g, '').replace(/[-'’_]?[A-Za-z\u00C0-\u03FF]+(?:[-'’·_ /.]+[A-Za-z\u00C0-\u03FF]+)*[-'’_]?/g, '').replace(/\s/g, '')].length
/** Screens that may ask Gemini by themselves: the learner went there to talk, to have a text written, to try the key. */
const AI_SCREENS = /^\/(talk|write|article|travel|settings)\b/

export function watchPage () {
  const W = window.__robot = { log: [], open: new Map(), marked: new WeakSet(), said: new WeakMap(), playing: 0, soundAt: 0 }
  // Is something being played? (Or was a moment ago: there are pauses between the lines of a dialogue, and a clip takes
  // a moment to load.) A screen may have nothing to press until it has been heard, and ▶ pressed again would stop it.
  W.sounding = () => W.playing > 0 || Date.now() - W.soundAt < 1500
  const start = window.AudioBufferSourceNode?.prototype.start
  if (start) {
    AudioBufferSourceNode.prototype.start = function (...a) {
      if (!(window.OfflineAudioContext && this.context instanceof OfflineAudioContext)) { W.playing++; this.addEventListener('ended', () => { W.playing--; W.soundAt = Date.now() }, { once: true }) }
      return start.apply(this, a)
    }
  }
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim()
  const at = () => location.hash.replace(/^#/, '') || '/'
  const shown = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const add = (list, x) => { if (x && !list.includes(x)) list.push(x) }
  /** An example, so that a second one is told from the first: its cause, kind and id, and the words of its sentence. */
  const exampleOf = f => [f.dataset.follow, f.dataset.q || 'evidence', f.dataset.ref || '', clean([...(f.querySelector('.fu__stem')?.childNodes || [])].filter(n => n.nodeType === 3).map(n => n.data).join(' '))].join('|')
  const asked = () => { const q = [...document.querySelectorAll('[data-q]:not([data-follow])')].at(-1); return q ? `${q.dataset.q} ${q.dataset.ref || ''}`.trim() : '' }

  function look () {
    for (const s of document.querySelectorAll('.as')) {
      let r = W.open.get(s)
      if (!r) W.open.set(s, r = { kind: 'sheet', t: Date.now(), at: at(), q: asked(), wrong: s.classList.contains('as--wrong'), reasons: [], pairs: [], evidence: false, most: 0 })
      const reasons = [...s.querySelectorAll('[data-reason]')].map(e => clean(e.textContent))
      r.most = Math.max(r.most, reasons.length)
      for (const x of reasons) add(r.reasons, x || '(empty)')
      for (const f of s.querySelectorAll('[data-follow]')) add(r.pairs, `${reasons[0] || ''} → ${exampleOf(f)}`)
      if (s.querySelector('[data-evidence]')) r.evidence = true
    }
    for (const [s, r] of W.open) if (!s.isConnected) { W.open.delete(s); W.log.push(r) }
    // … and where there is no sheet: a question in the dock, a screen of several words, 訂正
    for (const e of document.querySelectorAll('[data-reason], [data-evidence], [data-follow]')) {
      if (e.closest('.as') || !shown(e)) continue
      const kind = 'follow' in e.dataset ? 'follow' : 'reason' in e.dataset ? 'reason' : 'evidence'
      const what = kind === 'follow' ? exampleOf(e) : clean(e.textContent)
      if (W.said.get(e) === what) continue
      W.said.set(e, what)
      W.log.push({ kind, t: Date.now(), at: at(), q: asked(), what, reasons: [...document.querySelectorAll('[data-reason]')].filter(shown).map(x => clean(x.textContent)), evidence: kind === 'evidence' || !!e.querySelector('[data-evidence]') })
    }
    for (const e of document.querySelectorAll('.opt--wrong, [data-opt][class*="--wrong"], [data-opt][class*="--miss"]')) {
      if (W.marked.has(e) || e.closest('.as')) continue
      W.marked.add(e)
      W.log.push({ kind: 'wrong', t: Date.now(), at: at(), q: asked(), what: clean(e.textContent).slice(0, 40) })
    }
  }
  new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-state', 'data-ref', 'data-step'] })
  document.addEventListener('click', e => {
    const b = e.target?.closest?.('button, a, [data-opt], [data-act]')
    if (b?.dataset.act === 'play') W.soundAt = Date.now()
    if (b) W.log.push({ kind: 'press', t: Date.now(), at: at(), act: b.dataset.act || '', opt: 'opt' in b.dataset, next: 'next' in b.dataset, text: clean(b.innerText || b.getAttribute('aria-label')).slice(0, 24) })
  }, true)
  /** `all`: the page is about to go, and what is still on the screen with it. */
  window.__robotDrain = all => {
    if (all) for (const [s, r] of W.open) { W.open.delete(s); W.log.push({ ...r, cut: true }) }
    return W.log.splice(0)
  }
}

export function newTally () {
  return { wrong: {}, marks: [], sheets: [], reasons: 0, evidence: 0, examples: 0, longest: '', noReason: {}, badReason: {}, second: {}, wide: {}, next: {}, nexts: 0, askedAt: [], presses: 0, last: [] }
}
const note = (by, key, what) => { (by[key] = by[key] || []).push(what) }
const screenOf = at => String(at).split('?')[0]

function judge (w, r, tag) {
  const here = screenOf(r.at)
  if (r.kind === 'press') {
    w.presses++
    w.last.push(`${here} ${r.act ? `[${r.act}] ` : ''}${r.text}`); if (w.last.length > 12) w.last.shift()
    if (/問老師/.test(r.text) || r.act === 'ask') w.askedAt.push(r.t)
    return
  }
  const line = s => {
    w.reasons++
    if (sizeOf(s) > sizeOf(w.longest)) w.longest = s
    if (!HAN.test(s) || sizeOf(s) < 1 || sizeOf(s) > REASON_MAX) note(w.badReason, here, `${tag} ${r.q}: ${sizeOf(s)} characters "${s}"`)
  }
  if (r.kind === 'sheet') {
    w.sheets.push(r.t)
    if (r.most > 1) note(w.badReason, here, `${tag} ${r.q}: ${r.most} reasons at once`)
    r.reasons.forEach(line)
    if (r.wrong) {
      note(w.wrong, here, r.q)
      if (r.evidence) w.evidence++
      // (cut: the page was loaded again while the sheet was coming up)
      if (!r.reasons.length && !r.evidence && !r.cut) note(w.noReason, here, `${tag} ${r.q || 'a wrong answer'}`)
    }
    w.examples += r.pairs.length
    const by = {}
    for (const p of r.pairs) note(by, p.split(' → ')[0], p.split(' → ')[1])
    for (const [reason, list] of Object.entries(by)) if (list.length > 1) note(w.second, here, `${tag} "${reason}": ${list.join(' then ')}`)
    return
  }
  if (r.kind === 'reason') line(r.what)
  if (r.kind === 'evidence') w.evidence++
  if (r.kind === 'follow') {
    w.examples++
    if (r.reasons.length > 1) note(w.badReason, here, `${tag} ${r.q}: ${r.reasons.length} reasons at once`)
    if (!r.reasons.length && !r.evidence) note(w.noReason, here, `${tag} an example without its reason: ${r.what}`)
  }
  if (r.kind === 'wrong') w.marks.push({ t: r.t, here, q: r.q })
}

export function attach (dev) {
  dev.drain = async (all = false) => {
    const list = await dev.page.evaluate(all => window.__robotDrain?.(all) || [], all).catch(() => [])
    // (a page of v8, PART=update: it has its own rules)
    if (!dev.old) for (const r of list) judge(dev.watch, r, tagOf(new Date(r.t)))
    return list
  }
}

/** The page as it stands. A button that goes on and cannot be hit where it is, is scrolled to and tried again. */
export async function measure (ctx) {
  const { page, watch: w } = ctx
  if (ctx.old) return null
  const look = scroll => page.evaluate(scroll => {
    const over = document.querySelector('.as')
    const buttons = [...document.querySelectorAll('[data-next]')].filter(b => {
      const r = b.getBoundingClientRect()
      // (behind an answer sheet the page waits)
      return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden' && (!over || over.contains(b))
    })
    if (scroll) buttons[0]?.scrollIntoView({ block: 'center' })
    const root = [...document.querySelectorAll('[data-screen]')].at(-1)
    return {
      at: location.hash.replace(/^#/, '').split('?')[0] || '/', step: root?.dataset.step || '',
      moving: !!document.querySelector('.page-enter-active') || (over?.getAnimations?.().length || 0) > 0,
      next: buttons.map(b => {
        const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return { text: (b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 16), h: Math.round(r.height * 10) / 10, y: Math.round(r.top), hit: !!hit && b.contains(hit), over: hit ? `${hit.tagName.toLowerCase()}.${String(hit.className).split(' ')[0]}` : 'nothing' }
      })
    }
  }, scroll).catch(() => null)
  let m = await look(false)
  if (!m) return null
  m.wide = await ctx.wider()
  const key = `${m.at}${m.step ? ' ' + m.step : ''}`
  if (m.wide > 1) note(w.wide, key, `${m.wide}px: ${await ctx.widest()}`)
  if (!m.next.length || m.moving) return m
  if (m.next.length > 1) note(w.next, key, `${m.next.length} buttons that go on: ${m.next.map(n => n.text).join(' | ')}`)
  if (!m.next[0].hit) {
    m = await look(true)
    if (!m?.next.length || m.moving) return m
    if (!m.next[0].hit) note(w.next, key, `「${m.next[0].text}」 cannot be reached at ${ctx.opt.view.join('×')}: a tap at ${m.next[0].y} lands on ${m.next[0].over}`)
  }
  w.nexts++
  if (m.next[0].h < 43.5) note(w.next, key, `「${m.next[0].text}」 is ${m.next[0].h} points high`)
  return m
}

const count = by => Object.values(by).reduce((a, l) => a + l.length, 0)
/** "/review 4×: first case · second" */
const told = (by, n = 2) => Object.entries(by).map(([k, l]) => `${k} ${l.length}×: ${[...new Set(l)].slice(0, n).join(' · ')}`).join(' ‖ ').slice(0, 900)

export function finish (ctx) {
  const { check, watch: w, ai } = ctx
  // (an option marked wrong whose answer sheet came up a moment later is one mistake, not two)
  for (const m of w.marks) if (!w.sheets.some(t => Math.abs(t - m.t) < 2000)) note(w.wrong, m.here, m.q)
  const wrong = count(w.wrong)
  console.log(`  after every answer: ${wrong} wrong ones seen (${Object.entries(w.wrong).map(([k, l]) => `${k} ${l.length}`).join(', ')}) · ${w.reasons} reasons, the longest ${sizeOf(w.longest)}${w.longest ? ` 「${w.longest}」` : ''} · ${w.evidence} proving lines · ${w.examples} examples`)
  // one check a screen: the stations are built by different hands
  for (const at of Object.keys(w.wrong)) check(`${at}: every wrong answer says why, in one line or with the line that proves it`, !w.noReason[at], told({ [at]: w.noReason[at] || [] }))
  for (const at of Object.keys(w.noReason)) if (!w.wrong[at]) check(`${at}: every example comes with its reason`, false, told({ [at]: w.noReason[at] }))
  if (w.reasons) check(`a reason is one line of 1 to ${REASON_MAX} characters`, !count(w.badReason), told(w.badReason, 3))
  if (w.examples) check('a mistake is followed by one example at most', !count(w.second), told(w.second))
  check('nothing is wider than the screen, on any screen', !count(w.wide), told(w.wide))
  if (w.nexts) check(`the button that goes on is one, can be reached at ${ctx.opt.view.join('×')} and is 44 points high (${w.nexts} seen)`, !count(w.next), told(w.next))
  const alone = ai.log.filter(r => !r.old && !AI_SCREENS.test(r.at) && !w.askedAt.some(t => r.t >= t - 1000 && r.t < t + 90_000))
  check('nothing is asked of Gemini unless 問老師 or 主題對話 was opened', !alone.length, told(alone.reduce((by, r) => { note(by, screenOf(r.at), `${r.day} ${r.what}`); return by }, {})))
}
