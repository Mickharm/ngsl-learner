/**
 * Words: 複習 and 新單字, screen by screen, and every task with one word on a
 * screen (WordGame) wherever it is asked — the notebook, the paper. 大掃除 has
 * a file of its own, stock.mjs.
 *
 *   playWord(ctx)      answers the one word on the screen → true (false: there is none). The right answer is worked out
 *                      from the dictionary (solve), then given, or not, in every way a learner can be wrong, and what
 *                      the app made of it is compared with what was meant. Closes the sheet and goes on.
 *   readTask(ctx) solve(ctx, t)   the two halves of that: what is on the screen; the word it was cut from
 *   truthOf(ref)       what an option may say that the word `word:ID` means (for follow.mjs)
 *   answerRow(ctx)     answers the next word of a screen of several (match, gap); reads and checks the screen first
 *   listenTo(ctx, sel) TAP=1: presses a speaker and waits until it has played
 *
 * For the day loop (README.md, "a station's module"): init, players, moves, morning, evening, afterwards, finish.
 *
 * The player knows the dictionary: it finds the word a sentence was cut from, the meaning that belongs to a word, the
 * tiles that spell what was heard. What each word of the day was meant to be answered is kept (ctx.words.today) and
 * compared with the server's rows in the evening.
 *
 * What fails the run here:
 *   · an answer the app marks differently from the dictionary; two right answers on a screen, or none
 *   · a word asked twice in a day, or graded twice, or with another grade, mode, rung or date than spec 2.2–2.5 says;
 *     a word of the warm-up that leaves a review
 *   · a screen that is not as the spec has it: more than five words or two of one lesson, a sound that is not the word's
 *   · new words in the order they were met: in the match, in its meanings, in the builds; a layout seen the last time
 *   · the page after a set: points, words missed; the seven meanings or the bank below the fold
 */
import { DAY, dayOf } from './core.mjs'
import { measure } from './watch.mjs'
import { buildWord } from './follow.mjs'
import * as stock from './stock.mjs'

export function init (ctx) {
  dict = ctx.dict
  // ctx.stats: every word task of the run, by how it was answered and what the app made of it (play.mjs prints it)
  ctx.stats = { word: 0, right: 0, wrong: 0, idk: 0, mismatch: 0, also: 0, same: 0, twin: 0, cueless: 0, helped: 0, kinds: {}, causes: {} }
  ctx.words = {
    today: new Map(),        // id → { how, right, unknown, helped }: the day's reviews as they were meant
    warm: new Map(),         // … and its words of the old pile
    before: new Map(),       // the cards as they stood in the morning
    lesson: { met: [], at: 0, board: '' }, layouts: [],
    set: null, sets: 0, bad: [], looks: [], screens: { match: 0, gap: 0, ear: 0, twoAlike: 0 }, follows: 0, most: 0, rescues: 0, order: { same: 0, of: 0 }, pages: 0
  }
  // the speakers TAP=1 has pressed already
  ctx.tapped = new Set()
  stock.init(ctx)
}
const bad = (ctx, what) => { if (ctx.words.bad.length < 40) ctx.words.bad.push(`${ctx.dayLabel} ${what}`) }
const headsOf = (ctx, ids) => ids.map(id => ctx.dict.headOf.get(id)).join(', ')

/* ---------------- one word on a screen ---------------- */
/** What is on the screen of one word. */
export const readTask = ctx => ctx.page.evaluate(() => {
  const g = document.querySelector('.wg'); if (!g) return null
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim()
  const kind = [...g.classList].find(c => c.startsWith('wg--'))?.slice(4)
  const sent = g.querySelector('.wg__sentence')?.cloneNode(true)
  let marked = ''; let cue = ''
  for (const e of sent?.querySelectorAll('.wg__gap, .wg__mark') || []) {
    if (e.matches('.wg__mark')) marked = clean(e.textContent)
    else cue = e.textContent.replace(/[^A-Za-z']/g, '').toLowerCase()
    e.textContent = '\u0000'
  }
  const [before = '', after = ''] = (sent?.textContent || '').split('\u0000')
  const all = sel => [...g.querySelectorAll(sel)].map(e => clean(e.textContent))
  return {
    kind, id: Number(g.closest('[data-ref^="word:"]')?.dataset.ref.slice(5)) || 0, state: g.dataset.state || '', exam: !g.dataset.q, before, after, marked, cue,
    word: clean(g.querySelector('.wg__word')?.textContent), title: clean(g.querySelector('.wg__ask')?.textContent),
    askZh: clean(g.querySelector('.wg__zh')?.textContent), gloss: clean([...(g.querySelector('.wg__gloss')?.childNodes || [])].filter(n => !n.matches?.('.wg__pos')).map(n => n.textContent).join('')),
    nudged: !!g.querySelector('.wg__form .wg__note'), options: all('.wg__opts .opt'), zh: !!g.querySelector('.wg__opts .opt.zh'),
    tiles: all('.cb__tile, .lb__tile'), places: g.querySelectorAll('.cb__place, .lb__place').length, chunks: !!g.querySelector('.cb'), typed: !!g.querySelector('.wg__input')
  }
}).catch(() => null)

/** The last words that were played, newest first. */
const saidWords = async (ctx, n = 4) => (await ctx.heard(40).catch(() => [])).filter(e => e.word && !e.part).slice(-n).reverse().map(e => e.text.toLowerCase())
/** Waits until `head` (or, not knowing it, any word that `fits`) has been played. → it, or '' */
async function heardWord (ctx, fits, ms = 5000) {
  for (let t = 0; t < ms; t += 60) {
    const w = (await saidWords(ctx, 1)).find(fits); if (w) return w
    await ctx.page.waitForTimeout(60)
  }
  return ''
}
const EAR = ['listen', 'chunk', 'spell']

/** The word on the screen, from the dictionary: { id, head, answer, twins?, alts? } — null when it cannot be told. */
export function solve (ctx, t) {
  const { squish, frames, zhKey, cuts, lookup, headOf, idOfHead, fullOf } = ctx.dict
  const key = squish(t.before) + '|' + squish(t.after)
  const is = id => (id ? { id, head: headOf.get(id), answer: headOf.get(id) } : null)
  // (a headword before a form of another: `mine` is its own card, and also a form of I)
  if (EAR.includes(t.kind)) return is(t.said && (idOfHead.get(t.said) || lookup(t.said)))
  if (t.kind === 'gloss') return is(t.options.map(o => lookup(o)).find(id => fullOf(id) === t.gloss))
  if (t.kind === 'colloc') {
    // the words that make this phrase with this meaning; the printed letter picks one
    const same = (frames.get(key) || []).filter(c => c.zh === zhKey(t.askZh))
    const mine = same.filter(c => c.answer.startsWith(t.cue))
    return mine.length ? { ...mine[0], twins: mine.slice(1).map(c => c.answer), alts: same.filter(c => !c.answer.startsWith(t.cue)).map(c => c.answer) } : null
  }
  // more than one word can have this sentence: the screen tells which (its letter, its options)
  const fits = c => (!t.cue || c.answer.startsWith(t.cue)) && (t.zh || !t.options.length || t.options.map(o => o.toLowerCase()).includes(c.answer) || t.options.includes(c.head))
  const same = cuts.get(key) || []
  const hit = same.find(fits) || same[0] || is(lookup(t.marked || t.word))
  return hit && t.kind === 'type' ? { ...hit, alts: saysSame(ctx, hit, t) } : hit
}
/** Other words with the printed letter that say the same as this one does here (a gift s＿＿: store, for shop): one of their first two meanings, whole, and the part of speech. */
export function saysSame (ctx, hit, t) {
  const { base, seed } = ctx.dict
  const line = x => x.replace(/\s/g, '').toLowerCase()
  const each = m => String(m?.zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/).map(g => g.trim()).filter(Boolean).map(g => `${m.pos} ${g}`)
  const by = ctx.words.byMeaning ||= new Map()
  if (!by.size) for (const b of base) for (const k of (seed[b.id]?.meanings || []).slice(0, 2).flatMap(each)) by.set(k, [...(by.get(k) || []), b])
  const e = seed[hit.id]
  const s = e.examples.find(x => line(x.en) === line(t.before + hit.answer + t.after))
  const own = [hit.head, ...(base.find(b => b.id === hit.id).f || []).map(f => f.toLowerCase())]
  return [...new Set((s ? each(e.meanings[s.m || 0]) : []).flatMap(k => by.get(k) || []))].map(b => b.h.toLowerCase())
    .filter(h => h[0] === t.cue && !own.includes(h) && t.cue + h !== hit.answer)
}

/** Every meaning the dictionary lists for a word: in a sentence it is the one that the translation has (the key to success: 關鍵). */
let dict = null
const allOf = id => (dict.seed[id]?.meanings || []).flatMap(m => String(m.zh).replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/).map(g => g.trim()).filter(Boolean))
/** … what is right for an example about a word, where its options are meanings (follow.mjs) */
export const truthOf = ref => (/^word:\d+$/.test(ref) ? { texts: allOf(Number(ref.slice(5))) } : null)

export async function playWord (ctx) {
  const { opt, page, stats, check, shot, vis, tap, chance, rand } = ctx
  const { fullOf, headOf } = ctx.dict
  let t = await readTask(ctx)
  if (!t || !t.kind) return false
  if (t.state === 'done') { await goOn(ctx); return true }
  await ctx.held()
  // PACE=ms: read the question first, the way a learner does; on the paper at least half a second — it ignores a
  // tap the instant an item appears (the second one of a double tap)
  if (opt.pace) await page.waitForTimeout(opt.pace)
  else if (t.exam) await page.waitForTimeout(450)
  if (t.kind === 'chunk' || t.kind === 'spell') {
    await page.locator('.wg .cb--build, .wg .lb--build').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
    t = await readTask(ctx); if (!t) return false
  }
  if (EAR.includes(t.kind)) {
    // what is played is the word that is asked (on the paper: the one whose meaning is on the card)
    t.said = await heardWord(ctx, w => (t.id ? w === headOf.get(t.id) : !t.gloss || [fullOf(ctx.dict.lookup(w)), ...glossesOf(ctx.dict.lookup(w))].includes(t.gloss)))
    if (!t.said) bad(ctx, `${t.kind} ${t.id ? headOf.get(t.id) : t.gloss}: its word is not played — ${(await saidWords(ctx)).join(', ')}`)
  }
  const hit = solve(ctx, t)
  stats.word++; stats.kinds[t.kind] = (stats.kinds[t.kind] || 0) + 1
  if (t.kind === 'type' || t.kind === 'colloc') check('a typed gap prints the first letter of its word', t.cue.length === 1 && (!hit || hit.answer.startsWith(t.cue)), `${t.kind} ${hit?.head}: gap shows "${t.cue}"`)
  if (!hit) check('the word on the screen is in the dictionary', false, `${t.kind} ${t.before}＿${t.after} ${t.askZh || t.gloss || t.word}`)
  if (hit && t.id && hit.id !== t.id && !(ctx.dict.cuts.get(ctx.dict.squish(t.before) + '|' + ctx.dict.squish(t.after)) || []).some(c => c.id === t.id)) bad(ctx, `${t.kind}: the screen is about ${headOf.get(t.id)}, and asks for ${hit.head}`)
  if (stats.kinds[t.kind] === 1) await shot(`word-${t.kind}`)
  // the two cards put in the deck for it are answered the way they were put there for, once
  const met = t.kind === 'type' ? stats.same : stats.also
  const special = !!hit && !t.exam && opt.play !== 'wrong' && ((hit.alts?.length && !met) || (hit.twins?.length && !stats.twin))
  const right = !!hit && (special || ctx.wantsRight())
  let idk = !hit || (!right && chance(0.35)); let helped = false

  if (t.options.length) {
    const mine = hit ? allOf(hit.id) : []
    // the option is the word's two senses (by ear) or the one its sentence uses
    const at = !hit ? -1 : t.zh ? (t.options.indexOf(fullOf(hit.id)) >= 0 ? t.options.indexOf(fullOf(hit.id)) : t.options.findIndex(o => mine.includes(o)))
      : t.options.findIndex(o => [hit.answer, hit.head].includes(o.toLowerCase()))
    if (hit && at < 0) { stats.mismatch++; check('the right answer is among the options', false, `${t.kind} ${hit.head}: ${t.options.join(' | ')}`) }
    if (hit && t.zh && t.options.some((o, k) => k !== at && o.split('；').some(x => mine.includes(x)))) check('no second option carries one of the answer\'s meanings', false, `${t.kind} ${hit.head}: ${t.options.join(' | ')}`)
    if (at < 0) idk = true
    if (idk) await tap('.wg__idk')
    else {
      const others = t.options.map((o, k) => k).filter(k => k !== at)
      await page.locator('.wg__opts .opt').nth(right ? at : others[Math.floor(rand() * others.length)]).click({ timeout: 2000 }).catch(() => {})
    }
  } else if (t.tiles.length) {
    const way = hit && buildWord(t.tiles, t.places, hit.head)
    if (hit && !way) { stats.mismatch++; check('the word can be built from its tiles', false, `${hit.head}: ${t.tiles.join(' ')} into ${t.places}`) }
    const wrong = way && !right && !idk && misbuilt(ctx, t.tiles, way, hit.head)
    if (!way || (!right && !wrong)) idk = true
    if (idk) await tap('.wg__idk')
    else for (const k of right ? way : wrong) { await page.locator('.wg .cb__tile, .wg .lb__tile').nth(k).click({ timeout: 2000 }).catch(() => {}); if (opt.pace) await page.waitForTimeout(350) }
    if (!right && !idk && t.kind !== 'listen' && !stats.causes.built) { stats.causes.built = 1; await page.waitForTimeout(450); await shot('word-built-wrong') }
  } else if (t.typed) {
    const type = async text => { const i = page.locator('.wg__input'); await i.fill(text, { timeout: 2000 }).catch(() => {}); await i.press('Enter', { timeout: 2000 }).catch(() => {}) }
    if (idk) await tap('.wg__idk')
    else if (!right) await type(chance(0.5) ? hit.answer.slice(0, -1) + (hit.answer.endsWith('x') ? 'z' : 'x') : 'banana')
    else {
      // another word that makes the same phrase, or says the same, is "right too", and costs nothing: more letters are printed where it takes them
      if (hit.alts?.length && !t.exam && (t.kind === 'colloc' || !met || chance(0.4))) {
        stats[t.kind === 'type' ? 'same' : 'also']++
        await type(hit.alts[0]); await page.waitForTimeout(90)
        const now = await readTask(ctx)
        check(`another right ${t.kind === 'type' ? 'word' : 'collocation'} is answered "right too", not marked`, !!now?.nudged && now.state === 'ask' && now.cue.length >= t.cue.length && !(await vis('.as')), `${hit.alts[0]} for ${hit.head} (${t.before}＿${t.after})`)
        if (!met) await shot(t.kind === 'type' ? 'word-same' : 'word-also')
        t.cue = now?.cue || t.cue
      }
      // help first: the sound, then a letter — right, and HARD
      if (!t.exam && !special && (!stats.helped || chance(0.15))) {
        stats.helped++; helped = true
        await tap('[data-act="hear"]'); await page.waitForTimeout(80)
        if (await tap('[data-act="letter"]')) await page.waitForTimeout(80)
        if (stats.helped === 1) await shot('word-help')
      }
      // a word that the printed letter cannot tell from the answer is the answer
      if (hit.twins?.length && (!stats.twin || chance(0.5))) { stats.twin++; await type(hit.twins[0]) }
      // the printed first letter may be typed again or left out
      else if (!helped && t.cue && hit.answer.startsWith(t.cue) && hit.answer.length > 2 && chance(0.3)) { stats.cueless++; await type(hit.answer.slice(t.cue.length)) }
      else await type(hit.answer)
    }
  }
  if (idk) stats.idk++
  if (t.exam) { await page.waitForTimeout(90); return true }     // no marks and no sheet on the paper

  // what did the app decide? A right answer has its 繼續 on the page, a wrong one comes with a sheet.
  await page.waitForFunction(() => document.querySelector('.as, .wg__next') || !document.querySelector('.wg[data-state]'), null, { timeout: 6000 }).catch(() => {})
  const marked = await vis('.as--wrong') ? 'wrong' : await vis('.wg__next') ? 'right' : 'nothing'
  if (hit && marked !== (right ? 'right' : 'wrong')) {
    stats.mismatch++
    await shot(`mismatch-${stats.mismatch}-${hit.head}`)
    check('the app marks an answer the way the dictionary does', false, `${t.kind} ${hit.head}: meant ${right ? 'right' : idk ? '不知道' : 'wrong'}, marked ${marked} — ${JSON.stringify(t)}`)
  }
  if (right) stats.right++; else stats.wrong++
  const where = await ctx.page.evaluate(() => { const r = [...document.querySelectorAll('[data-screen]')].at(-1); return `${r?.dataset.screen} ${r?.dataset.step}` }).catch(() => '')
  if (hit && where === 'review run') asked(ctx, hit.id, { how: t.kind === 'spell' || t.kind === 'chunk' ? (t.chunks ? 'chunk' : 'spell') : 'one', kind: t.kind, right, unknown: idk, helped })
  if (hit && where === 'learn build') asked(ctx, hit.id, { how: 'learn', kind: t.kind, right, unknown: idk, helped })
  if (where === 'review rescue') ctx.words.rescues++
  await goOn(ctx)
  return true
}
/** The pieces of a word in a wrong order, or with one that does not belong. Null: there is no such way. */
function misbuilt (ctx, tiles, way, word) {
  const spare = tiles.map((x, i) => i).filter(i => !way.includes(i))
  for (let k = 0; k < 12; k++) {
    const order = [...way]
    const i = Math.floor(ctx.rand() * order.length)
    if (spare.length && (order.length < 2 || ctx.chance(0.4))) order[i] = spare[Math.floor(ctx.rand() * spare.length)]
    else { const j = i ? i - 1 : 1; [order[i], order[j]] = [order[j], order[i]] }
    if (order.map(x => tiles[x]).join('') !== word) return order
  }
  return null
}

/** Whatever stands between an answer and the next question: the sheet and its example, or a right answer's own 繼續. */
async function goOn (ctx) {
  const { page, vis, tap, stats } = ctx
  if (await vis('.as')) return sheet(ctx)
  const s = await readTask(ctx)
  if (s?.state !== 'done') return
  // sometimes it is left to go on by itself
  if (ctx.chance(0.6)) { await page.waitForTimeout(60); await ctx.held(); await tap('.wg__next') }
  await page.waitForFunction(({ id, kind }) => { const g = document.querySelector('.wg'); return !g || g.dataset.state !== 'done' || g.dataset.ref !== `word:${id}` || !g.classList.contains(`wg--${kind}`) }, { id: s.id, kind: s.kind }, { timeout: 12000 }).catch(() => bad(ctx, `${s.kind} ${ctx.dict.headOf.get(s.id)}: right, and the next question does not come by itself`))
  stats.on = (stats.on || 0) + 1
}
/** The sheet after a mistake, to its end: the example, then 繼續, unless it goes on by itself. */
async function sheet (ctx) {
  const { page, tap, stats } = ctx
  const s = await page.evaluate(() => {
    const e = document.querySelector('.as'); if (!e) return null
    const f = e.querySelector('[data-follow]')
    return { cause: f?.dataset.follow || '', asks: !!f && f.dataset.state === 'ask', reason: e.querySelector('[data-reason]')?.textContent.trim() || '', screen: [...document.querySelectorAll('[data-screen]')].at(-1)?.dataset.screen }
  }).catch(() => null)
  if (!s) return
  // (a set of the review may be waiting while new words are learned)
  if (s.cause) { stats.causes[s.cause] = (stats.causes[s.cause] || 0) + 1; if (ctx.words.set && s.screen === 'review') ctx.words.set.follows++ }
  if (ctx.opt.pace) await page.waitForTimeout(ctx.opt.pace * 2)
  // now and then the whole explanation is read first
  if (s.asks && (!stats.why || ctx.chance(0.06))) {
    stats.why = (stats.why || 0) + 1
    await ctx.held()
    if (await tap('.as [data-act="more"]')) { await page.waitForTimeout(350); await ctx.shot('word-why'); await ctx.held(); await tap('.as [data-act="more"]') }
  }
  await ctx.playFollow()
  await page.waitForFunction(r => { const e = document.querySelector('.as'); return !e || e.querySelector('[data-next]') || (e.querySelector('[data-reason]')?.textContent.trim() || '') !== r }, s.reason, { timeout: 6000 }).catch(() => {})
  await page.waitForTimeout(260)      // (the brush mark is stamped on: for a moment it is larger than its place)
  await measure(ctx)
  await ctx.held()
  await tap('.as [data-next]')
  await page.waitForFunction(r => { const e = document.querySelector('.as'); return !e || (e.querySelector('[data-reason]')?.textContent.trim() || '') !== r }, s.reason, { timeout: 4000 }).catch(() => {})
}

/* ---------------- several words on a screen ---------------- */
/** The screen of several words, as it stands: match (.mg) or gap (.gp). */
export const readGroup = ctx => ctx.page.evaluate(() => {
  const g = document.querySelector('.mg, .gp'); if (!g) return null
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim()
  const shown = e => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const rows = [...g.querySelectorAll('[data-row]')].map(r => {
    const en = r.querySelector('.gp__en')?.cloneNode(true)
    if (en) en.querySelector('.gp__gap').textContent = '\u0000'
    const [before = '', after = ''] = (en?.textContent || '').split('\u0000')
    const w = r.querySelector('.mg__text'); const zh = r.querySelector('.mg__zh'); const line = document.createRange()
    if (zh) line.selectNodeContents(zh)
    return {
      id: Number(r.dataset.row), text: clean(w?.textContent), ear: !!r.querySelector('.mg__ear'), zh: clean(r.querySelector('.mg__zh, .gp__zh')?.textContent), before, after,
      gap: clean(r.querySelector('.gp__in')?.textContent).replace('\u200B', ''), now: /--now/.test(r.className), mark: r.className.match(/__row--(right|wrong|void)/)?.[1] || '', idk: !!r.querySelector('[data-act="unknown"]'),
      cut: !!w && (w.scrollWidth > w.clientWidth + 1 || w.getBoundingClientRect().height > 40 || (!!zh && w.getBoundingClientRect().right > line.getBoundingClientRect().left - 4))
    }
  })
  const options = [...g.querySelectorAll('[data-opt]')].map(o => ({ text: clean(o.textContent), shut: o.disabled, bottom: o.getBoundingClientRect().bottom, h: o.getBoundingClientRect().height }))
  const root = [...document.querySelectorAll('[data-screen]')].at(-1)
  const next = g.querySelector('[data-next]')
  return {
    kind: g.dataset.q, state: g.dataset.state, rows, options, next: !!next && shown(next), title: clean(g.querySelector('.mg__ask, .gp__ask')?.textContent),
    screen: root?.dataset.screen, step: root?.dataset.step, key: rows.map(r => r.id).join('.'), vh: innerHeight, sy: Math.round(scrollY), low: Math.max(0, ...[...g.querySelectorAll('[data-opt], [data-act]')].filter(shown).map(e => e.getBoundingClientRect().bottom)),
    moving: !!document.querySelector('.page-enter-active, .page-leave-active')
  }
}).catch(() => null)

const practised = t => t.screen === 'learn' || t.step === 'rescue'
const isWarm = t => t.title.startsWith('暖身')
/** Every meaning in this Chinese, without its ending: 最近的 is no other meaning than 最近. */
const pieces = zh => String(zh).replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/).map(g => g.replace(/[\s.…]/g, '')).filter(Boolean).map(g => (g.length > 1 ? g.replace(/[的地得了]$/, '') : g))
/** Which choices are right for a row, by the dictionary: their places. */
function rightsOf (ctx, t, row) {
  const { fullOf, seed, cuts, squish, headOf } = ctx.dict
  if (t.kind === 'match') {
    const own = t.options.map((o, i) => (o.text === fullOf(row.id) ? i : -1)).filter(i => i >= 0)
    // (two new words may mean the same: either meaning is right for either)
    const mine = (seed[row.id]?.meanings || []).flatMap(m => pieces(m.zh))
    const also = t.options.map((o, i) => (!own.includes(i) && pieces(o.text).some(p => mine.includes(p)) ? i : -1)).filter(i => i >= 0)
    return { own: own[0] ?? -1, all: [...own, ...also] }
  }
  const words = (cuts.get(squish(row.before) + '|' + squish(row.after)) || []).filter(c => c.answer === c.head).map(c => c.head)
  const all = t.options.map((o, i) => (words.includes(o.text) ? i : -1)).filter(i => i >= 0)
  return { own: t.options.findIndex(o => o.text === headOf.get(row.id)), all }
}

/** A fresh screen, against the spec. */
function checkGroup (ctx, t) {
  const { words: w, dict } = ctx
  const heads = headsOf(ctx, t.rows.map(r => r.id)); const n = t.rows.length
  w.screens[t.kind]++
  if (t.rows.some(r => r.ear)) w.screens.ear++
  const most = t.kind === 'match' ? 5 : 4
  if (n < 1 || n > most || new Set(t.rows.map(r => r.id)).size !== n) bad(ctx, `${t.kind} ${heads}: ${n} words`)
  if (t.kind === 'match' ? t.options.length > 7 || t.options.length < n + 1 : t.options.length !== n + 2) bad(ctx, `${t.kind} ${heads}: ${t.options.length} choices for ${n} words`)
  if (new Set(t.options.map(o => o.text)).size !== t.options.length) bad(ctx, `${t.kind} ${heads}: two choices are the same — ${t.options.map(o => o.text).join(' | ')}`)
  const lesson = new Map()
  for (const r of t.rows) {
    const { own, all } = rightsOf(ctx, t, r)
    if (own < 0) bad(ctx, `${t.kind} ${dict.headOf.get(r.id)}: nothing on the screen is right — ${t.options.map(o => o.text).join(' | ')}`)
    else if (all.length !== 1 && t.screen !== 'learn') bad(ctx, `${t.kind} ${dict.headOf.get(r.id)}: ${all.map(i => t.options[i].text).join(' and ')} are both right`)
    if (r.text && r.text.toLowerCase() !== dict.headOf.get(r.id)) bad(ctx, `${dict.headOf.get(r.id)} is written ${r.text}`)
    if (r.cut) bad(ctx, `${r.text}: does not fit its line`)
    const c = w.before.get(r.id)
    if (c && t.screen === 'review' && t.step === 'run' && !isWarm(t) && !dict.placed?.has(c.introduced_at)) { const d = dayOf(c.introduced_at); lesson.set(d, (lesson.get(d) || 0) + 1) }
  }
  if ([...lesson.values()].some(k => k > 2)) bad(ctx, `${t.kind} ${heads}: more than two words of one lesson`)
  // everything that is tapped is on the screen at once, also on the smallest phone
  if (!t.moving && (t.low > t.vh + 0.5 || t.sy > 0)) bad(ctx, `${t.kind} ${heads}: goes below the screen (${Math.round(t.low)} of ${t.vh}, scrolled ${t.sy})`)
  if (t.options.some(o => o.h < 43.5)) bad(ctx, `${t.kind} ${heads}: a choice is less than 44 points high`)
  if (t.screen === 'review' && t.step === 'run') look(ctx, t.kind === 'match' ? 'match' : 'gap')
  if (t.screen === 'learn') checkBoard(ctx, t)
}
/** Two screens of one kind in a row? */
function look (ctx, kind) { const w = ctx.words; if (w.looks.at(-1) === kind) w.screens.twoAlike++; w.looks.push(kind) }
/** The match of new words: not in the order they were met in, nor in the layout of the last one. */
function checkBoard (ctx, t) {
  const { words: w } = ctx; const met = w.lesson.met.slice(-t.rows.length)
  const place = id => met.indexOf(id)
  const rows = t.rows.map(r => place(r.id)); const chips = t.options.map(o => met.findIndex(id => ctx.dict.fullOf(id) === o.text)).filter(i => i >= 0)
  if (rows.includes(-1)) return      // (entered half-way)
  const inOrder = a => a.every((x, i) => x === i)
  // (two words have two orders only: rather this one than last time's, see shuffleNot)
  if (rows.length > 2 && (inOrder(rows) || (chips.length === rows.length && inOrder(chips)))) bad(ctx, `the match of ${headsOf(ctx, met)} stands in the order they were met in: ${rows.join()} | ${chips.join()}`)
  const now = [rows.join(), chips.join()]
  if (w.lesson.board && w.lesson.board.length === 2 && (w.lesson.board[0] === now[0] || w.lesson.board[1] === now[1]) && now[0].length === w.lesson.board[0].length && rows.length > 2) bad(ctx, `the match has the layout of the last one: ${now.join(' | ')}`)
  w.lesson.board = now
}

/** The next word of the screen, answered: right, a wrong choice, 不認得; now and then not the one whose turn it is. → what was done */
export async function answerRow (ctx) {
  const { page, chance, rand, stats, words: w, dict, shot, opt } = ctx
  await ctx.held()
  let t = await readGroup(ctx)
  if (!t) return null
  const label = `${t.kind}-${t.step === 'rescue' ? 'rescue' : isWarm(t) ? 'warm' : t.screen === 'learn' ? 'new' : t.rows.some(r => r.ear) ? 'ear' : 'words'}`
  if (t.next) { await shot(`${label}-told`); await ctx.held(); await ctx.tap('.mg [data-next], .gp [data-next]'); await page.waitForTimeout(120); return 'told: on' }
  if (t.state !== 'ask') { await page.waitForTimeout(80); return 'group: ended' }
  if (w.key !== `${t.step} ${t.key}`) {
    w.key = `${t.step} ${t.key}`; w.half = false
    if (t.rows.every(r => !r.mark)) { await page.waitForTimeout(opt.shots ? 260 : 0); t = await readGroup(ctx) || t; checkGroup(ctx, t); await shot(label) }
    // (come upon half-way: how it was laid out has been missed, and the next one cannot be compared with it)
    else if (t.screen === 'learn') w.lesson.board = ''
  }
  if (opt.pace) await page.waitForTimeout(opt.pace)
  // now and then another word is taken first
  let row = t.rows.find(r => r.now)
  const open = t.rows.filter(r => !r.mark)
  if (open.length > 1 && chance(0.12)) {
    const other = open.filter(r => r !== row)[Math.floor(rand() * (open.length - 1))]
    await page.locator(`[data-row="${other.id}"] button`).first().click({ timeout: 2000 }).catch(() => {})
    await page.waitForTimeout(40)
    t = await readGroup(ctx) || t
    if (!t.rows.find(r => r.id === other.id)?.now) bad(ctx, `${dict.headOf.get(other.id)}: tapped, and it is not its turn`)
    row = t.rows.find(r => r.now) || other
  }
  if (!row) return 'group: ended'
  const head = dict.headOf.get(row.id)
  if (row.ear && !(await heardWord(ctx, x => x === head))) bad(ctx, `${head}: asked by ear, and it is not played — ${(await saidWords(ctx)).join(', ')}`)
  const { own, all } = rightsOf(ctx, t, row)
  const right = own >= 0 && !t.options[own].shut && ctx.wantsRight()
  const others = t.options.map((o, i) => i).filter(i => !all.includes(i) && !t.options[i].shut)
  const idk = !right && (!others.length || chance(0.4))
  const kind = t.kind === 'match' ? (row.ear ? 'ear' : 'match') : 'gap'
  stats.word++; stats.kinds[kind] = (stats.kinds[kind] || 0) + 1
  const pick = right ? own : others[Math.floor(rand() * others.length)]
  // (the same choice twice within half a second is taken for a double tap)
  if (!idk && w.last?.text === t.options[pick].text) await page.waitForTimeout(Math.max(0, 480 - (Date.now() - w.last.at)))
  if (!idk) w.last = { text: t.options[pick].text, at: Date.now() }
  if (idk) { stats.idk++; await page.locator(t.kind === 'match' ? `[data-row="${row.id}"] [data-act="unknown"]` : '.gp [data-act="unknown"]').first().click({ timeout: 2000 }).catch(() => {}) }
  else await page.locator('.mg [data-opt], .gp [data-opt]').nth(pick).click({ timeout: 2000 }).catch(() => {})
  await page.waitForTimeout(50)
  const now = await readGroup(ctx)
  for (const r of now?.rows || []) if (r.cut) bad(ctx, `${r.text}: does not fit its line beside 「${r.zh}」`)
  const mark = now?.key === t.key ? now.rows.find(r => r.id === row.id)?.mark : null
  if (practised(t)) {
    // practice: a wrong choice is not the end of it — put right at once
    if (!right && mark) bad(ctx, `${head}: wrong in practice (${idk ? '不認得' : t.options[pick].text}, not ${t.options[own]?.text}), and it is marked ${mark}: ${t.key} ${now.rows.map(r => `${r.text} ${r.mark || (r.now ? 'now' : '–')}`).join(', ')}`)
    if (!right) {
      await page.waitForTimeout(420); await page.locator('.mg [data-opt], .gp [data-opt]').nth(own).click({ timeout: 2000 }).catch(() => {})
      const done = await page.waitForFunction(id => { const r = document.querySelector(`[data-row="${id}"]`); return !r || /__row--right/.test(r.className) }, row.id, { timeout: 2000 }).then(() => true, () => false)
      if (!done) bad(ctx, `${head}: the right choice after a wrong one does not put it right`)
    }
    if (t.step === 'rescue') w.rescues++
    if (right) stats.right++; else stats.wrong++
    return `practice: ${head}`
  }
  if (mark != null && mark !== (right ? 'right' : 'wrong')) { stats.mismatch++; bad(ctx, `${kind} ${head}: meant ${right ? 'right' : idk ? '不認得' : `wrong (${t.options[pick]?.text})`}, marked ${mark || 'nothing'}`) }
  if (right) stats.right++; else stats.wrong++
  if (isWarm(t)) warmed(ctx, row.id, { right, unknown: idk }); else asked(ctx, row.id, { how: 'group', kind, right, unknown: idk })
  // the last one: its sheets, then the next screen comes by itself
  if (now?.key === t.key && now.rows.every(r => r.mark) || !now) await endOfGroup(ctx, t, label)
  return `${kind}: ${head}`
}
async function endOfGroup (ctx, t, label) {
  const { page, words: w } = ctx
  const here = `${t.step} ${t.key}`
  const gone = () => readGroup(ctx).then(x => !x || `${x.step} ${x.key}` !== here)
  for (let k = 0; k < 400; k++) {
    if (await ctx.vis('.as')) { await ctx.shot(`${label}-missed`); await sheet(ctx); continue }
    if (await gone()) break
    const x = await readGroup(ctx)
    if (x?.next) { await ctx.shot(`${label}-told`); await measure(ctx); await ctx.held(); await ctx.tap('.mg [data-next], .gp [data-next]') }
    await page.waitForTimeout(80)
  }
  if (isWarm(t) && w.set) w.set.warm++
}

/* ---------------- what the day's words were meant to be ---------------- */
const newSet = () => ({ right: 0, warm: 0, missed: [], follows: 0 })
function asked (ctx, id, a) {
  const w = ctx.words
  if (w.today.has(id)) bad(ctx, `${ctx.dict.headOf.get(id)} is asked twice today (${w.today.get(id).how}, ${a.how})`)
  w.today.set(id, a)
  if (a.how === 'learn') return
  w.set = w.set || newSet()
  if (a.right) w.set.right++; else w.set.missed.push(id)
  if (a.how !== 'group') look(ctx, a.how === 'chunk' || a.how === 'spell' ? 'spell' : a.kind)
}
function warmed (ctx, id, a) {
  const w = ctx.words
  if (w.warm.has(id) || w.today.has(id)) bad(ctx, `${ctx.dict.headOf.get(id)} is asked twice today (暖身)`)
  w.warm.set(id, a)
  w.set = w.set || newSet()
  if (!a.right) w.set.missed.push(id)
}

/** The page after a set: what it says, and on. */
async function setPage (ctx) {
  const { page, vis, words: w, dict, check } = ctx
  if (!(await vis('.sp'))) return null
  const p = await page.evaluate(() => {
    const t = e => (e?.textContent || '').replace(/\s+/g, ' ').trim(); const e = document.querySelector('.sp')
    return { title: t(e.querySelector('.sp__t')), plus: Number(t(e.querySelector('.sp__plus')).replace('+', '')) || 0, missed: [...e.querySelectorAll('.sp__w b')].map(t), good: [...e.querySelectorAll('.sp__good b')].map(t), acts: [...e.querySelectorAll('[data-act]')].map(b => b.dataset.act), screen: [...document.querySelectorAll('[data-screen]')].at(-1)?.dataset.screen }
  })
  if (w.paged !== `${p.title} ${p.plus}`) {
    w.paged = `${p.title} ${p.plus}`
    await ctx.shot(p.screen === 'learn' ? 'learn-page' : p.missed.length ? 'set-page' : 'set-page-clean')
    if (p.screen === 'review' && w.set && !w.set.half) {
      w.pages++; w.sets++
      const missed = [...new Set(w.set.missed)].map(id => dict.headOf.get(id))
      const right = w.set.right + w.set.warm
      check('the page after a set has its points and the words that were missed', p.plus === right && p.missed.map(x => x.toLowerCase()).sort().join() === missed.slice(0, 8).sort().join(), `${p.title} +${p.plus} ${p.missed.join(',')} — meant +${right} (${w.set.right} words, ${w.set.warm} warm-up screens) ${missed.join(',')}`)
      w.most = Math.max(w.most, w.set.follows)
      if (w.set.follows > 4) bad(ctx, `${w.set.follows} example questions in one set`)
      if (!p.acts.includes('next-station')) bad(ctx, 'the page after a set has no way to the next station')
    }
    if (p.screen === 'review') { w.set = null; w.looks.push('page') }
  }
  await ctx.held()
  if (p.acts.includes('again')) { await ctx.tap('.sp [data-act="again"]'); await page.waitForTimeout(150); return 'another set' }
  return null
}

/* ---------------- new words ---------------- */
/** The guess before the card. Right or wrong, it is no answer that counts. */
async function guess (ctx) {
  const { page, vis, dict, words: w, chance, shot } = ctx
  if (!(await vis('.guess'))) return null
  const g = await page.evaluate(() => {
    const e = document.querySelector('.guess'); const t = x => (x?.textContent || '').replace(/\s+/g, ' ').trim()
    return { id: Number(e.dataset.ref.slice(5)), state: e.dataset.state, options: [...e.querySelectorAll('[data-opt]')].map(t), right: [...e.querySelectorAll('.opt--right')].map(t), mark: t(e.querySelector('mark')), parts: !!e.querySelector('.ana'), sum: t(e.querySelector('.ana__formula')) }
  })
  if (g.state !== 'ask') { if (chance(0.6)) { await ctx.held(); await ctx.tap('.guess [data-next]') } await page.waitForTimeout(150); return 'guess: seen' }
  await shot(g.parts ? 'guess-parts' : 'guess-sentence')
  await ctx.held()
  if (ctx.opt.pace) await page.waitForTimeout(ctx.opt.pace)
  const rights = g.options.map((o, i) => (o === dict.fullOf(g.id) || allOf(g.id).includes(o) ? i : -1)).filter(i => i >= 0)
  if (rights.length !== 1 || g.options.length < 3) bad(ctx, `guess ${dict.headOf.get(g.id)}: ${rights.length} right of ${g.options.join(' | ')}`)
  if (!g.parts && dict.lookup(g.mark) !== g.id && !(dict.seed[g.id].examples || []).some(x => x.en.includes(g.mark))) bad(ctx, `guess ${dict.headOf.get(g.id)}: the marked word is ${g.mark}`)
  if (g.parts && !g.sum.endsWith('→ ？')) bad(ctx, `guess ${dict.headOf.get(g.id)}: its card tells the answer (${g.sum})`)
  if (chance(0.15)) { await ctx.tap('.guess [data-act="skip"]'); await page.waitForTimeout(80); return 'guess: skipped' }
  const right = ctx.wantsRight()
  const k = right ? rights[0] : g.options.findIndex((o, i) => !rights.includes(i))
  await page.locator('.guess [data-opt]').nth(k).click({ timeout: 2000 }).catch(() => {})
  await page.waitForTimeout(120)
  const lit = await page.evaluate(() => [...document.querySelectorAll('.guess .opt--right')].map(e => e.textContent.trim())).catch(() => [])
  if (lit.length && lit.join() !== g.options[rights[0]]) bad(ctx, `guess ${dict.headOf.get(g.id)}: ${lit.join()} is marked as right`)
  await shot(right ? 'guess-right' : 'guess-wrong')
  w.lesson.guessed = g.id
  return `guess: ${dict.headOf.get(g.id)}`
}
/** The card of a new word: read, sometimes opened, and on. */
async function meet (ctx) {
  const { page, vis, dict, words: w, chance, shot, opt } = ctx
  if (!(await vis('.wcard')) || !(await vis('[data-screen="learn"]'))) return null
  await page.waitForFunction(() => !document.querySelector('.page-enter-active'), null, { timeout: 2000 }).catch(() => {})
  const c = await page.evaluate(() => {
    const e = document.querySelector('.wcard'); const t = x => (x?.textContent || '').replace(/\s+/g, ' ').trim()
    return { head: [...e.querySelectorAll('.sc__chunk')].map(t).join(''), zh: [...e.querySelectorAll('.wc__means .zh')].map(t), exs: [...e.querySelectorAll('.wc__en')].map(t), more: !!e.querySelector('[data-act="more"]'), next: t(document.querySelector('.lab__next .btn')) }
  })
  const id = dict.lookup(c.head)
  if (w.lesson.met.at(-1) !== id) {
    w.lesson.met.push(id)
    if (opt.shots) await page.waitForTimeout(400)
    await shot('meet')
    if (c.zh.join() !== (dict.seed[id]?.meanings || []).map(m => m.zh).join() || !c.exs.length || c.exs.length > 2 || c.exs.some(x => !dict.seed[id].examples.some(e => e.en === x))) bad(ctx, `the card of ${c.head}: ${c.zh.join()} · ${c.exs.length} sentences`)
    if (opt.pace) await page.waitForTimeout(opt.pace * 3)
    if (opt.tap) await listenTo(ctx, '.wc__ex .audio')
    if (c.more && (!w.opened || chance(0.15))) { w.opened = (w.opened || 0) + 1; await ctx.held(); await ctx.tap('.wcard [data-act="more"]'); await page.waitForTimeout(300); await shot('meet-open') }
  }
  await ctx.held(); await measure(ctx)
  await ctx.tap('.lab__next .btn'); await page.waitForTimeout(120)
  return `card: ${c.head}`
}

/**
 * TAP=1: press a sentence's speaker the way a learner does, and wait until it
 * has played (or 12 s) — how long it waited is in the app's trace.
 */
export async function listenTo (ctx, sel) {
  const { opt, page, tapped } = ctx
  const b = page.locator(sel).first()
  if (!(await b.isVisible().catch(() => false))) return false
  const key = await b.getAttribute('aria-label').catch(() => '')
  if (!key || tapped.has(key)) return false
  tapped.add(key)
  // a learner reads the line before pressing its speaker
  if (opt.pace) await page.waitForTimeout(Math.min(2500, opt.pace / 2))
  const n = await page.evaluate(() => (window.__ttsTrace || []).length)
  await b.click({ timeout: 1500 }).catch(() => {})
  await page.waitForFunction(k => (window.__ttsTrace || []).length > k, n, { timeout: 12000 }).catch(() => {})
  return true
}

/* ---------------- the thumb, on screens with words ---------------- */
const group = async ctx => (await ctx.vis('.mg, .gp') ? answerRow(ctx) : null)
/** The memory game: a word and its meaning; the player knows the dictionary and sometimes guesses. */
async function memory (ctx) {
  const { opt, page, vis, shot, chance, rand, seenShots } = ctx
  const { lookup, glossesOf, fullOf } = ctx.dict
  if (!(await vis('.card3'))) return null
  const cards = await page.evaluate(() => [...document.querySelectorAll('.card3')].map((e, i) => ({ i, text: e.querySelector('.card3__face')?.textContent.trim() || '', en: !!e.querySelector('.card3__face--en'), shut: !e.classList.contains('card3--open') && !e.classList.contains('card3--done') })))
  const shut = cards.filter(c => c.shut)
  if (!shut.length) return null
  let pair = null
  for (const c of shut.filter(x => x.en)) {
    const id = lookup(c.text); if (!id) continue
    const mine = [...glossesOf(id), fullOf(id)]
    const z = shut.find(x => !x.en && mine.includes(x.text))
    if (z) { pair = [c, z]; break }
  }
  if (!pair || chance(0.2)) pair = [shut[Math.floor(rand() * shut.length)], shut[Math.floor(rand() * shut.length)]]
  for (const c of pair) { await page.locator('.card3').nth(c.i).click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(140) }
  // two cards turned (after the 0.35 s turn): only their faces show, the rest only their backs
  if (opt.shots && !seenShots.has('memory-open')) { await page.waitForTimeout(250); await shot('memory-open') }
  await page.waitForTimeout(700)
  return `memory: ${pair.map(c => c.text).join(' + ')}`
}
export const moves = [group, setPage, guess, meet, memory]

/* ---------------- the stations ---------------- */
/** Screen after screen, until the station has nothing more of ours to answer. */
async function playOn (ctx, route) {
  const { page } = ctx
  for (let idle = 0; idle < 60;) {
    if (await ctx.routeNow() !== route) return
    if (await ctx.vis('.as')) { await sheet(ctx); continue }
    const did = await ctx.vis('.wg') ? (await playWord(ctx) && 'word') : await group(ctx) || await setPage(ctx) || await guess(ctx) || await meet(ctx)
    if (await ctx.vis('.sp') && !did) return      // the page at the end: the day loop's
    if (!did) { idle++; await page.waitForTimeout(100); continue }
    idle = 0
    await measure(ctx)
    await page.waitForTimeout(40)
    if (await ctx.between()) { ctx.words.key = '' }
  }
}
/** ONLY=review: a day without a morning and an evening of its own. */
async function alone (ctx, key, day) {
  await morning(ctx)
  await playOn(ctx, await ctx.openStation(key))
  await evening(ctx, day)
}
const player = key => async (ctx, day) => (ctx.opt.only ? alone(ctx, key, day) : playOn(ctx, await ctx.openStation(key)))
export const players = { review: player('review'), learn: player('learn') }
export const screens = {
  '/review': async ctx => { await playOn(ctx, '/review'); return true },
  '/learn': async ctx => { await playOn(ctx, '/learn'); return true }
}

/* ---------------- the day loop's hooks ---------------- */
const rungOf = r => (r.step_index >= 100 ? r.step_index - 100 : null)
/** The day is open: the cards as they are, and the day's words not yet asked. */
export async function morning (ctx) {
  const w = ctx.words
  w.today = new Map(); w.warm = new Map(); w.set = null; w.looks = []; w.key = ''; w.paged = ''; w.lesson.met = []
  w.before = new Map(ctx.db.card_progress.map(r => [r.word_id, { ...r }]))
  w.log = ctx.db.review_log.length; w.notes = ctx.db.error_log.length
  // (a placement test writes its cards in one instant: they are of no lesson — stores/progress.js placedAt)
  const at = new Map(); for (const r of ctx.db.card_progress) at.set(r.introduced_at, (at.get(r.introduced_at) || 0) + 1)
  ctx.dict.placed = new Set([...at].filter(([, n]) => n > 1).map(([t]) => t))
}

/** The order the words of a lesson came in today, against the one before (spec, request 5). */
function lessonOrder (ctx, rows) {
  const w = ctx.words; const by = new Map()
  for (const r of rows) {
    const c = w.before.get(r.word_id); if (!c || ctx.dict.placed.has(c.introduced_at)) continue
    const d = dayOf(c.introduced_at); by.set(d, [...(by.get(d) || []), { id: r.word_id, last: Date.parse(c.last_reviewed_at) }])
  }
  for (const list of by.values()) if (list.length > 2) { w.order.of++; if (list.every((x, i) => !i || list[i - 1].last <= x.last)) w.order.same++ }
}

/** The day is over: every word that was answered against the server's rows. */
export async function evening (ctx, { tag }) {
  const { page, db, check, words: w, dict } = ctx
  if (!w.today.size && !w.warm.size) return
  await page.waitForTimeout(1300); await ctx.quiet(4000)
  const day = dayOf(ctx.now()); const out = []; const rows = db.review_log.filter(r => dayOf(r.reviewed_at) === day)
  const MODE = { meaning: 0, listen: 1, recall: 2, spell: 3, cloze: 4 }
  for (const [id, a] of w.today) {
    const head = dict.headOf.get(id); const mine = rows.filter(r => r.word_id === id); const was = w.before.get(id); const c = db.card_progress.find(r => r.word_id === id)
    if (mine.length !== 1 || !c) { out.push(`${head} (${a.how}, ${a.right ? 'right' : 'wrong'}): ${mine.length} rows in the log`); continue }
    const r = mine[0]
    const from = a.how === 'learn' ? 0 : rungOf(was) ?? null
    // spec 2.2, 2.4, 2.5: what a right answer is worth
    const grade = !a.right ? 0 : a.helped || a.how === 'chunk' ? 1 : a.how === 'one' ? null : 2
    if (grade == null ? !(r.grade >= 1) : Number(r.grade) !== grade) out.push(`${head} (${a.how}, ${a.right ? 'right' : 'wrong'}${a.helped ? ', helped' : ''}): graded ${r.grade}`)
    if (a.how === 'learn' || a.how === 'chunk' ? r.mode !== a.how : MODE[r.mode] == null) out.push(`${head} (${a.how}): logged as ${r.mode}`)
    if (from == null) continue
    const to = !a.right ? (a.unknown ? from : Math.max(0, from - 1)) : a.how === 'chunk' ? from : Math.min(4, from + 1)
    if (rungOf(c) !== to) out.push(`${head} (${a.how}, ${a.right ? 'right' : a.unknown ? '不知道' : 'wrong'}): rung ${from} → ${rungOf(c)}, meant ${to}`)
    const ahead = (Date.parse(c.due_at) - Date.parse(c.last_reviewed_at)) / DAY
    const cap = Math.min([2, 4, 8, 21, 365][to], a.right ? (a.how === 'chunk' ? 3 : 999) : 2)
    if (!(ahead > 0.8 && ahead <= cap + 0.01)) out.push(`${head} (${a.how}, ${a.right ? 'right' : 'wrong'}): due in ${ahead.toFixed(1)} days, ${cap} at most`)
  }
  check(`${tag}: every word was reviewed once, with the grade, mode, rung and date its screen gives it (${w.today.size} words)`, !out.length, out.slice(0, 6).join(' ‖ '))
  const cold = [...w.warm].filter(([id]) => rows.some(r => r.word_id === id)).map(([id]) => dict.headOf.get(id))
  check(`${tag}: a word of the warm-up leaves no review (${w.warm.size} words)`, !cold.length, cold.join(', '))
  const late = [...w.warm].map(([id, a]) => [id, a, db.card_progress.find(r => r.word_id === id)]).filter(([, a, c]) => { const d = (Date.parse(c.due_at) - ctx.now()) / DAY; return a.right ? d < 14 : d > 2.01 || c.last_grade !== 0 })
  check(`${tag}: … a known one waits for weeks, a missed one is back within two days`, !late.length, late.map(([id, a, c]) => `${dict.headOf.get(id)} ${a.right ? 'right' : 'missed'}: due ${c.due_at}, last grade ${c.last_grade}`).slice(0, 5).join(', '))
  lessonOrder(ctx, rows.filter(r => w.today.has(r.word_id) && w.today.get(r.word_id).how !== 'learn'))
}

/** After the last day: 大掃除, if anything is left of the pile. */
export const afterwards = ctx => stock.play(ctx)

/** The run's totals. ONLY=one station: just what must hold however little was played. */
export function finish (ctx) {
  const { opt, db, stats, words: w, check } = ctx
  const whole = !opt.only && opt.days > 2
  if (w.screens.match || w.screens.gap) {
    console.log(`  words: ${w.sets} sets, ${w.screens.match} match screens (${w.screens.ear} with words by ear), ${w.screens.gap} gap screens · two alike in a row ${w.screens.twoAlike}× · ${w.most} examples in a set at most, ${w.rescues} words rescued · ${stats.same}× another word that says the same · lessons in the order of last time ${w.order.same} of ${w.order.of}`)
    check('the screens of words are what the spec says, and mark what the dictionary says', !w.bad.length, `${w.bad.length}: ${w.bad.slice(0, 6).join(' ‖ ')}`)
  }
  if (stats.word) check('no vocabulary answer was marked against the dictionary', stats.mismatch === 0, `${stats.mismatch} mismatches`)
  if (w.order.of > 5) check('the words of a lesson do not come back in the order they last came in', w.order.same <= w.order.of / 5, `${w.order.same} of ${w.order.of}`)
  if (!whole) return
  check('a miss carries its task and its cause to the server', db.error_log.filter(e => e.kind === 'word' && e.payload?.task && e.payload?.cause).length > 3, `${db.error_log.filter(e => e.kind === 'word' && e.payload?.task).length} with a task, ${db.error_log.filter(e => e.payload?.cause).length} with a cause`)
  check('the ladder asked in many shapes', Object.keys(stats.kinds).length >= 7, JSON.stringify(stats.kinds))
  if (opt.play === 'mixed') {
    check('misses were given several different causes', Object.keys(stats.causes).length >= 5, JSON.stringify(stats.causes))
    check('every way of answering was played', stats.idk > 0 && stats.wrong > 5 && stats.right > 20 && stats.helped > 0, JSON.stringify({ ...stats, kinds: undefined, causes: undefined }))
    check('a collocation two words complete was met both ways (right too / simply right)', stats.also > 0 && stats.twin > 0, `也對 ${stats.also}, 同字母 ${stats.twin}`)
  }
}
