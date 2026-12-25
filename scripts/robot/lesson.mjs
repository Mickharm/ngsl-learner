/**
 * 今日一課 in its four kinds and 主題對話, played by somebody who knows the content.
 *
 *   players               grammar spelling essentials parts: the rule card, 更多說明 now and then, every question, the
 *                         example after a mistake (follow.mjs), the result
 *   answerLesson(ctx)     the lesson question on the screen — of a lesson, or of a paper — answered right or wrong as
 *                         PLAY wants → { ref, type, right }, or null when none is asked
 *   truthOf(ref)          what is right for a question (`g07:d3`, `sp01:hear:night`), read from src/data
 *   talk                  the chat, with a model that answers (played here) or without one; the sentences to put in order
 *
 * What fails the run here: a question marked otherwise than the content says; a sheet that shows another answer as the
 * right one; more than nine questions or three examples; two questions of a kind in a row; a spelling question that
 * shows its word or plays another; a result that counts wrong; points that are not the right answers, in the day's row
 * on the server as well; a lesson that is ticked before its last question or not with it.
 */
import { GRAMMAR_BY_ID } from '../../src/data/grammar.js'
import GRAMMAR_TIPS from '../../src/data/grammar-tips.js'
import { ESSENTIAL_BY_ID } from '../../src/data/essentials.js'
import ESSENTIAL_TIPS from '../../src/data/essentials-tips.js'
import STUDIO, { TENSES } from '../../src/data/grammar-studio.js'
import VERB_LINES from '../../src/data/verb-lines.js'
import { UNIT_BY_ID as PARTS_BY_ID, PARTS, parseParts, familyOf } from '../../src/data/morphology.js'
import SPELLING from '../../src/data/spelling.js'
import { TALK_BY_ID } from '../../src/data/talk-topics.js'
import { ordersOf, plain } from '../../src/lib/talk.js'
import { buildWord } from './follow.mjs'

const MOST = 9; const OWN = 5; const EXAMPLES = 3
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim()
const bare = zh => zh.replace(/（[^）]*）/g, '')
const POS = { 'n.': '名詞', 'v.': '動詞', 'adj.': '形容詞', 'adv.': '副詞' }

/* ---------------- what is right, from the content ---------------- */

/** A drill or an item of the studio, by its place in the data (d3 x0 m1 s2), or a verb's sentence (v3-see). */
function drill (unit, key) {
  if (key[0] === 'v') {
    const [, n, base, , ] = key.match(/^v(\d)-(.+)$/)
    const row = ESSENTIAL_BY_ID[unit].table.rows.find(r => r[0] === base)
    const line = VERB_LINES.find(l => l[0] === Number(n) && l[1] === base)
    return line && { texts: row[n - 1].replace(/\s*\/\w+\/$/, '').split(' / ') }
  }
  const [u, tips] = GRAMMAR_BY_ID[unit] ? [GRAMMAR_BY_ID[unit], GRAMMAR_TIPS[unit]] : [ESSENTIAL_BY_ID[unit], ESSENTIAL_TIPS[unit]]
  const d = { d: u.drills, x: u.extra, m: tips.more, s: STUDIO[unit]?.items }[key[0]]?.[Number(key.slice(1))]
  if (!d) return null
  if (d.type === 'timeline') return { texts: [TENSES[d.answer].label] }
  if (d.type === 'blocks') return { places: d.blocks }
  if (d.type === 'sort') return { piles: d.items.map(x => [x.t, x.b]) }
  if (d.type === 'order') return { orders: [d.answer, ...(d.alt || [])].map(norm) }
  if (d.type === 'correct') return { texts: [d.answer], fixes: norm(d.answer) }
  return { texts: [String(d.options[d.answer]) === '—' ? '—（不加字）' : String(d.options[d.answer])] }
}
function wordParts (id, type, w) {
  const unit = PARTS_BY_ID[id]; const ex = unit.ex.find(e => e[0] === w)
  if (type === 'trap') return { texts: [ex ? '是，它是零件' : '不是，整個字一起記'] }
  if (!ex) return { texts: ['形容詞'] }      // friendly: -ly, and no adverb
  const tiles = parseParts(ex[1])
  const mine = tiles.find(t => unit.parts.includes(t.ref) || unit.parts.includes(familyOf(t.ref)))
  switch (type) {
    case 'meaning': return { texts: [ex[2]] }
    case 'part': return { texts: [bare(PARTS[mine.ref].zh)] }
    case 'pos': return { texts: [POS[ex[3]], w] }      // the class of the word, or the word of the class
    case 'build': return { pieces: tiles.map(t => t.text) }
    case 'split': { let at = 0; return { cuts: tiles.slice(0, -1).map(t => (at += t.text.length)) } }
  }
  return null
}
const shown = pat => pat.replace('_', '＿')
/** How a word stands on its card, its spelling of the sound left out: n＿t, t＿m */
function framed (w, pat) {
  if (pat[1] !== '_') { const i = w.indexOf(pat); return `${w.slice(0, i)}＿${w.slice(i + pat.length)}` }
  const i = w.search(new RegExp(`${pat[0]}[^aeiou]+e`)); const e = w.indexOf('e', i + 1)
  return `${w.slice(0, i)}＿${w.slice(i + 1, e)}＿${w.slice(e + 1)}`
}
function spelled (id, type, w) {
  const unit = SPELLING.find(u => u.id === id)
  const twice = unit.pats.every(p => p[0] === p[1])      // sp07: one letter or two; what is written with one says so in its note
  if (type === 'sort') return { words: twice ? [...unit.words.map(x => [framed(x.w, x.pat), '兩個', x.w]), ...unit.odd.map(o => [framed(o.w, o.note.match(/只有一個 `(\w)`/)[1]), '一個', o.w])] : unit.words.map(x => [framed(x.w, x.pat), shown(x.pat), x.w]) }
  const x = unit.words.find(x => x.w === w)
  if (type === 'build') return { word: w }
  return { texts: [type === 'gap' && (twice || x.pat[1] === '_') ? w : shown(x.pat)], word: w }
}

/** { texts } an option · { orders } a sentence · { fixes } the wrong word · { places } · { piles } · { words } · { pieces } · { cuts } · { word } */
export function truthOf (ref) {
  const [unit, key, w] = ref.split(':')
  return unit.startsWith('sp') ? spelled(unit, key, w) : w ? wordParts(unit, key, w) : drill(unit, key)
}

/* ---------------- the question on the screen ---------------- */

const readQuestion = ctx => ctx.page.evaluate(() => {
  const e = [...document.querySelectorAll('[data-q][data-ref]:not([data-follow])')].at(-1)
  if (!e) return null
  const text = x => (x?.innerText || '').replace(/\s+/g, ' ').trim()
  const has = s => !!e.querySelector(s)
  return {
    type: e.dataset.q, ref: e.dataset.ref, state: e.dataset.state, text: text(e), from: text(document.querySelector('.ls__from')),
    // (a time line has figures of its own in the picture)
    options: [...e.querySelectorAll('[data-opt]')].map(o => text(o.querySelector('.gg__zone') || o)), piles: [...e.querySelectorAll('.sp__name')].map(text),
    places: e.querySelectorAll('.cb__place').length, line: has('.sb__line'), drawn: { sentence: has('.sb'), chunks: has('.cb'), cuts: has('[data-cut]'), tokens: has('.tapw') }
  }
})
const others = (list, k) => list.map((x, i) => i).filter(i => i !== k)
const any = (ctx, list) => list[Math.floor(ctx.rand() * list.length)]

/** The tiles, in order, that make one of the sentences: their indices, or null. */
function lineUp (tiles, sentences) {
  const go = (rest, used) => {
    if (!rest) return used.length === tiles.length ? used : null
    for (let i = 0; i < tiles.length; i++) {
      const t = norm(tiles[i]); if (used.includes(i) || !(rest + ' ').startsWith(t + ' ')) continue
      const hit = go(rest.slice(t.length).trim(), [...used, i]); if (hit) return hit
    }
    return null
  }
  for (const s of sentences) { const hit = go(s, []); if (hit) return hit }
  return null
}
/** Two of them changed so that it is wrong, or null when every order is right. */
function mixUp (order, wrong) {
  for (let i = 0; i < order.length; i++) for (let j = order.length - 1; j > i; j--) { const o = [...order]; [o[i], o[j]] = [o[j], o[i]]; if (wrong(o)) return o }
  return null
}

const press = async (ctx, sel, n = 0) => { await ctx.page.locator(sel).nth(n).click({ timeout: 2000 }).catch(e => { ctx.lastClickError = String(e?.message || e).split('\n')[0] }); await ctx.page.waitForTimeout(40 + ctx.rand() * 60) }
const Q = '[data-q][data-ref]:not([data-follow])'
const pressAll = async (ctx, order) => { for (const i of order) await press(ctx, `${Q} [data-opt]`, i) }
const checkIt = async ctx => { await ctx.held(); await press(ctx, `${Q} [data-act="check"]`) }

/** → true or false: how it was answered; null: the content does not say what is right */
async function give (ctx, q, t, want) {
  const { page } = ctx
  if (t.orders || t.places) {
    const same = t.places ? o => o.every((k, i) => t.places.find(b => b[0] === q.options[k])[1] === t.places[i][1]) : o => t.orders.includes(norm(o.map(k => q.options[k]).join(' ')))
    const order = t.places ? t.places.map(b => q.options.indexOf(b[0])) : lineUp(q.options, t.orders)
    if (!order || order.includes(-1)) return null
    const bad = want ? null : mixUp(order, o => !same(o))
    await pressAll(ctx, bad || order)
    // (taken back and put again: the same sentence)
    if (!t.places && ctx.chance(0.2)) { const n = await page.locator('.sb__line .sb__tile').count(); await press(ctx, '.sb__line .sb__tile', n - 1); await press(ctx, `${Q} .sb__bank [data-opt]`, (bad || order).at(-1)) }
    await checkIt(ctx)
    return !bad
  }
  if (t.fixes && q.drawn.tokens) {
    const said = o => norm(o.join(' '))
    const i = q.options.findIndex((w, i) => said(q.options.filter((_, j) => j !== i)) === t.fixes || said(q.options.map((x, j) => (j === i ? t.fixes.split(' ')[j] || '' : x))) === t.fixes)
    if (i < 0) return null
    await press(ctx, `${Q} [data-opt]`, want ? i : any(ctx, others(q.options, i)))
    return want
  }
  if (t.piles || t.words) {
    let ok = true; const miss = want ? -1 : Math.floor(ctx.rand() * q.options.length)
    for (let i = 0; i < q.options.length; i++) {
      const hits = (t.piles || t.words).filter(x => x[0] === q.options[i])
      let mine = hits[0]
      if (hits.length > 1) { await press(ctx, `${Q} [data-opt]`, i); await page.waitForTimeout(400); const said = (await ctx.heard(1))[0]?.text; mine = hits.find(x => x[2] === said) || mine }
      const k = q.piles.indexOf(mine?.[1]); if (k < 0) return null
      const to = i === miss ? any(ctx, others(q.piles, k)) : k
      if (to !== k) ok = false
      await press(ctx, `${Q} [data-pile]`, to)
    }
    await checkIt(ctx)
    return ok
  }
  if (t.cuts) {
    const all = await page.locator(`${Q} [data-cut]`).evaluateAll(l => l.map(e => Number(e.dataset.cut)))
    // (ac·tion is as right as act·ion)
    const cuts = want ? t.cuts : [any(ctx, all.filter(c => !t.cuts.includes(c) && !/^(a?t|s)?ion$/.test(q.ref.split(':')[2].slice(c))))]
    for (const c of cuts) await press(ctx, `${Q} [data-cut]`, all.indexOf(c))
    await checkIt(ctx)
    return want
  }
  if (t.pieces || (t.word && !t.texts)) {
    if (!t.pieces) await page.waitForFunction(() => !document.querySelector('.cb--wait'), null, { timeout: 6000 }).catch(() => {})
    const now = t.pieces ? q : await readQuestion(ctx)
    const order = t.pieces ? t.pieces.map(p => now.options.indexOf(p)) : buildWord(now.options, now.places, t.word)
    if (!order || order.includes(-1)) return null
    const spare = others(now.options, -1).filter(i => !order.includes(i) && !order.some(k => now.options[k] === now.options[i]))
    const bad = want ? null : spare.length ? order.map((k, i) => (i ? k : any(ctx, spare))) : mixUp(order, o => o.map(k => now.options[k]).join('') !== order.map(k => now.options[k]).join(''))
    await pressAll(ctx, bad || order)
    return !bad
  }
  const k = q.options.findIndex(o => t.texts.includes(o))
  if (k < 0) return null
  await press(ctx, `${Q} [data-opt]`, want ? k : any(ctx, others(q.options, k)))
  return want
}

export async function answerLesson (ctx) {
  await ctx.held()
  const q = await readQuestion(ctx)
  if (!q || q.state === 'done') return null
  const truth = truthOf(q.ref)
  const right = truth ? await give(ctx, q, truth, ctx.wantsRight()) : null
  return { ref: q.ref, type: q.type, q, truth, right }
}

/* ---------------- a lesson ---------------- */

export function init (ctx) {
  ctx.lesson = { lessons: 0, asked: {}, right: 0, wrong: 0, examples: 0, bad: [], blind: [], repeats: [] }
  ctx.talk = { talks: 0, sentences: 0, kinds: {}, said: [], model: false }
  ctx.ai.replies?.push(prompt => model(ctx, prompt))
}

const stepNow = ctx => ctx.page.evaluate(() => [...document.querySelectorAll('[data-screen]')].at(-1)?.dataset.step || '').catch(() => '')
const rowOf = ctx => ctx.db.daily_log.find(r => r.day === ctx.dayKey) || {}
/** What the day keeps of a station that was begun, or null. (In the middle of another one the day loop looks in here, and its thumb presses what it finds.) */
const keptOf = (ctx, key) => ctx.page.evaluate(k => JSON.parse(JSON.stringify(document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('session')?.kept(k) || null)), key).catch(() => null)

/** What the sheet says, once it is up: { wrong, answer }. */
async function sheetOf (ctx) {
  await ctx.page.waitForFunction(() => document.querySelector('.as'), null, { timeout: 4000 }).catch(() => {})
  return ctx.page.evaluate(() => { const s = document.querySelector('.as'); const t = s?.querySelector('.as__line--answer .as__t'); return s && { wrong: s.classList.contains('as--wrong'), answer: (t?.textContent || '').trim(), covered: !!t?.classList.contains('as__cover') } })
}
/** The right answer as the sheet may show it. */
const says = (t, q, answer) => (t.texts ? t.texts.includes(answer) || t.fixes === norm(answer) || answer === t.word || (t.fixes && /→|不要/.test(answer)) : t.orders ? t.orders.includes(norm(answer)) : t.places ? norm(answer) === norm(t.places.map(b => b[0]).join(' '))
  : t.piles ? t.piles.some(([w, p]) => answer === `${w}：${p}`) : t.words ? t.words.some(x => x[2] === answer) : t.cuts ? answer.replace(/・/g, '') === q.ref.split(':')[2] : t.pieces ? answer === t.pieces.join('') : answer === t.word)

async function playLesson (ctx, day, station) {
  const { page, lesson, check, shot, tap, vis } = ctx
  const type = station.type; const tag = `${day.tag}: ${type}`
  ctx.dayKey = day.s.day?.day || new Date(ctx.now()).toLocaleDateString('sv')
  const points = (await ctx.state()).points
  const kept = await keptOf(ctx, 'lesson'); const before = kept?.got || []
  await ctx.openStation('lesson')
  await shot(`${type}-rule`)
  const words = await ctx.textOf('.rule__t')
  if (await stepNow(ctx) === 'rule' && ctx.chance(0.35)) {
    await ctx.held(); await tap('[data-act="more"]'); await page.waitForTimeout(400); await shot(`${type}-more`); await ctx.fullShot(`${type}-more`)
    check(`${tag}: 更多說明 opens the teaching page`, await stepNow(ctx) === 'more', await stepNow(ctx))
    if (ctx.chance(0.5)) { await tap('.shead__exit'); await page.waitForTimeout(300); check(`${tag}: … and ‹ leads back to the rule`, await stepNow(ctx) === 'rule', await stepNow(ctx)) }
  }
  const seen = []; let score = 0; let examples = 0; let fresh = true; let sheet = null
  for (let guard = 0; guard < 80; guard++) {
    const at = await stepNow(ctx)
    if (at === 'result') break
    if (at === 'rule' || at === 'more') { await ctx.held(); await tap('[data-next]'); await page.waitForTimeout(250); fresh = true; continue }
    if (at !== 'ask') break
    if (await vis('.as')) { await onward(); continue }
    const q0 = await readQuestion(ctx); if (!q0) { await page.waitForTimeout(100); continue }
    if (fresh && /^(hear|gap|build|sort)$/.test(q0.type) && q0.ref.startsWith('sp')) await heardOnly(q0)
    fresh = false
    if (!(q0.type in lesson.asked)) { await page.waitForTimeout(450); await shot(`${type}-${q0.type}`) }
    const a = await answerLesson(ctx); if (!a) { await page.waitForTimeout(100); continue }
    lesson.asked[a.type] = (lesson.asked[a.type] || 0) + 1
    seen.push(a)
    check(`${tag}: a lesson has ${MOST} questions at most`, before.length + seen.length <= MOST, seen.map(x => x.ref).join(' '))
    sheet = await sheetOf(ctx)
    if (a.right == null) lesson.blind.push(`${a.ref} (${a.type}): ${a.q.options.join(' | ')}`)
    else if (!sheet || sheet.wrong === a.right) lesson.bad.push(`${a.ref} (${a.type}) meant ${a.right ? 'right' : 'wrong'}, marked ${sheet ? (sheet.wrong ? 'wrong' : 'right') : 'not at all'}`)
    else if (sheet.wrong && !sheet.covered && sheet.answer && !says(a.truth, a.q, sheet.answer)) lesson.bad.push(`${a.ref} (${a.type}): the sheet says 「${sheet.answer}」 is right`)
    if (sheet && !sheet.wrong) score++
    await page.waitForTimeout(ctx.opt.shots ? 500 : 60)
    await shot(`${type}-${a.type}-${sheet?.wrong ? 'wrong' : 'right'}`)
    await onward()
    if (await stepNow(ctx) === 'ask' && await ctx.between()) fresh = true
  }
  async function onward () {
    for (let i = 0; i < 60 && await vis('.as'); i++) {
      if (await ctx.playFollow()) { examples++; await page.waitForTimeout(200); continue }
      await ctx.held()
      // (a right answer goes on by itself: now and then it is waited for)
      if (!(ctx.chance(0.2) && !(await vis('.as--wrong'))) && await vis('.as [data-next]')) await tap('.as [data-next]')
      await page.waitForTimeout(120)
    }
  }
  /** The word is played, and is not there to be read. */
  async function heardOnly (q) {
    const word = q.ref.split(':')[2]; if (!word) return
    await page.waitForFunction(w => (window.__ttsTrace || []).slice(-3).some(e => e.text === w), word, { timeout: 5000 }).catch(() => {})
    const said = (await ctx.heard(3)).map(e => e.text)
    check(`${tag}: a spelling question plays its word`, said.includes(word), `${q.ref}: ${said.join(', ') || 'nothing'}`)
    const choices = truthOf(q.ref).texts?.includes(word)
    check(`${tag}: … and does not show it`, choices || !new RegExp(`\\b${word}\\b`).test(q.text), `${q.ref}: ${q.text}`)
  }

  await page.waitForTimeout(500)
  await shot(`${type}-result`)
  lesson.lessons++; lesson.right += score; lesson.wrong += seen.length - score; lesson.examples += examples
  const units = seen.map(a => a.ref.split(':')[0]); const unit = kept?.unit || units[0]
  const n = before.length + seen.length; const won = before.filter(Boolean).length + score; const own = Math.max(0, OWN - before.length)
  const text = await page.evaluate(() => (document.querySelector('.rc__title')?.innerText || '').trim())
  check(`${tag} ends with its result`, await stepNow(ctx) === 'result', `${await stepNow(ctx)} after ${seen.length} questions`)
  check(`${tag}: the result counts what was answered`, text === (won === n ? `${won} 題全對` : `${n} 題答對 ${won} 題`), `「${text}」, ${won} of ${n}`)
  check(`${tag}: five questions on the rule (${words}), then up to four on earlier ones`, units.filter(u => u === unit).length === own && units.slice(0, own).every(u => u === unit) && n >= OWN && n <= MOST, `${before.length ? `${before.length} before, ` : ''}${units.join(' ')}`)
  check(`${tag}: ${EXAMPLES} examples at most`, examples <= EXAMPLES, `${examples}`)
  const twice = seen.slice(1, OWN).filter((a, i) => a.type === seen[i].type)
  if (twice.length) lesson.repeats.push(`${units[0]}: ${seen.map(a => a.type).join(' ')}`)
  check(`${tag}: no question is asked twice`, new Set(seen.map(a => a.ref)).size === seen.length, seen.map(a => a.ref).join(' '))
  // the points: the right answers of the lesson, in the day's row on the server as well
  const after = await ctx.state()
  check(`${tag}: a point for every right answer`, after.points === points + score, `${points} → ${after.points}, ${score} right`)
  await page.waitForTimeout(1500)
  check(`${tag}: … and they are on the server`, (rowOf(ctx).grammar_total || 0) >= seen.length && (rowOf(ctx).grammar_correct || 0) >= score, JSON.stringify(rowOf(ctx)))
  check(`${tag}: its unit has a row with its next day`, ctx.db.grammar_progress.some(r => r.grammar_id === unit && Date.parse(r.due_at) > ctx.now()), JSON.stringify(ctx.db.grammar_progress.find(r => r.grammar_id === unit) || null))
}

/* ---------------- 主題對話 ---------------- */

const REPLIES = 4; const SENTENCES = 3
/** What the learner says here, and what a teacher makes of it: [said, better, why], '' when nothing is wrong. */
const LINES = [
  ['I want big latte', "I'd like a large latte.", "點餐用 I'd like，比 I want 客氣"],
  ['Yesterday I go to the office with my friend and we have lunch there', 'Yesterday I went to the office with my friend and we had lunch there.', 'yesterday 是過去的事，用 went 和 had'],
  ['How long time it take', 'How long does it take?', '問要多久用 How long does it take'],
  ['Do you have some 三明治', 'Do you have any sandwiches?', '三明治是 sandwich，問有沒有用 any'],
  ['I am agree with you. Thank you!', 'I agree with you. Thank you!', '`agree` 是動詞，前面不加 `am`'],
  ['Can you help me, please?', '', ''], ['No, thank you.', '', ''], ['That sounds good. What time?', '', '']
]
/** The model: a turn, or the report on the whole talk. Asked for anything else, or in a talk without it: nothing (503). */
function model (ctx, prompt) {
  const t = ctx.talk
  if (!t.model || !t.said) return null
  if (prompt.includes('學生剛剛說：')) {
    const said = prompt.split('學生剛剛說：')[1].split('\n')[0].trim()
    const [, better, why] = LINES.find(l => l[0] === said) || []
    const left = Number(prompt.match(/turns_left：(\d)/)?.[1] ?? 9)
    return { reply_en: left ? 'I see. And what else?' : 'All right. Have a nice day!', reply_zh: left ? '好的，還有呢？' : '好的，祝你有美好的一天！', understood: true, fix: better || '', note_zh: why || '', goals_done: [true, left < 3, left < 1], hint_en: 'I would like …', end: !left }
  }
  if (!prompt.includes('good、fixes、next') || !t.report) return null
  return { good: { quote: t.said.at(-1), why_zh: '回答得很清楚' }, fixes: LINES.filter(l => l[1] && t.said.includes(l[0])).slice(0, 3).map(([said, better, why_zh]) => ({ said, better, why_zh })), next: { en: 'Can I pay by card?', zh: '可以刷卡嗎？' } }
}
async function sayLine (ctx) {
  const { page, talk } = ctx
  const left = LINES.map(l => l[0]).filter(l => !talk.said.includes(l))
  const line = any(ctx, left)
  await page.fill('.comp__box', line); talk.said.push(line)
  if (ctx.chance(0.5)) await page.press('.comp__box', 'Enter'); else await press(ctx, '.comp__send')
  await page.waitForFunction(() => !document.querySelector('.bub--typing'), null, { timeout: 30000 }).catch(() => {})
  await page.waitForTimeout(250)
}
/** The thumb cannot write. */
async function write (ctx) {
  if (!/\/talk/.test(ctx.page.url()) || !await ctx.page.locator('.comp__box:not([disabled])').count()) return null
  await sayLine(ctx); return 'talk'
}
export const moves = [write]

async function playTalk (ctx, day, station) {
  const { page, talk, check, shot, tap, vis } = ctx
  const tag = `${day.tag}: talk`
  const kept = await keptOf(ctx, 'read')
  if (kept?.messages?.length) talk.said = kept.messages.filter(m => m.who === 'me').map(m => m.en)
  else Object.assign(talk, { said: [], model: ctx.chance(0.6), report: ctx.chance(0.75) })
  ctx.dayKey = day.s.day?.day || new Date(ctx.now()).toLocaleDateString('sv')
  let points = (await ctx.state()).points
  // (the day loop may answer something at another station in between: that is not the talk's)
  const between = async () => { const was = (await ctx.state()).points; const cut = await ctx.between(); if (cut) points += (await ctx.state()).points - was; return cut }
  const calls = () => ctx.ai.log.filter(c => c.what === 'text' && c.at.startsWith('/talk')).length
  const asked = calls()
  await ctx.openStation('read')
  const bubbles = () => page.locator('.bub:not(.bub--typing)').count()
  if (await stepNow(ctx) === 'brief') { await shot('talk-brief'); await ctx.held(); await tap('[data-next]'); await page.waitForTimeout(350) }
  for (let guard = 0; guard < 12 && await stepNow(ctx) === 'chat'; guard++) {
    if (await vis('[data-act="end"]') && ctx.chance(0.12)) { await ctx.held(); await tap('[data-act="end"]'); await page.waitForTimeout(300); break }
    if (await vis('[data-act="hint"]') && ctx.chance(0.3)) { await tap('[data-act="hint"]'); await page.waitForTimeout(80) }
    await sayLine(ctx); await shot(`talk-chat${talk.said.length}`)
    const n = await bubbles()
    if (await stepNow(ctx) === 'chat' && await between()) check(`${tag}: a talk that was left is where it was`, await bubbles() === n && await stepNow(ctx) === 'chat', `${n} → ${await bubbles()} lines, ${await stepNow(ctx)}`)
  }
  if (kept?.step !== 'fix') {
    check(`${tag}: ${REPLIES} replies at most`, talk.said.length <= REPLIES && await stepNow(ctx) === 'end', `${talk.said.length}, ${await stepNow(ctx)}`)
    await page.waitForFunction(() => document.querySelector('.over [data-next]'), null, { timeout: 30000 }).catch(() => {})
    await page.waitForTimeout(400); await shot('talk-end')
    check(`${tag}: what was good is said in one line`, !!(await ctx.textOf('.over__t')), await ctx.textOf('.over'))
    await ctx.held(); await tap('.over [data-next]'); await page.waitForTimeout(400)
  }

  let n = kept?.got?.length || 0; let right = kept?.got?.filter(Boolean).length || 0
  for (let guard = 0; guard < 20 && await stepNow(ctx) === 'fix'; guard++) {
    if (await vis('.as')) { await leaveSheet(); continue }
    if (n && await between()) { await page.waitForTimeout(300); continue }
    const q = await readQuestion(ctx); if (!q) { await page.waitForTimeout(100); continue }
    const said = await ctx.textOf('.fix__said'); const why = await ctx.textOf('.fix__why')
    const topic = TALK_BY_ID[q.ref.split(':')[1]]
    const known = [...LINES.map(l => l[1]), ...topic.samples].flatMap(x => x.split(/(?<=[.!?]) /)).filter(Boolean)
    const order = lineUp(q.options, known.map(norm))
    n++
    check(`${tag}: a sentence of the learner, a reason and the better one in pieces`, talk.said.some(x => x.includes(said)) && !!why && !!order, `「${said}」 ${why} · ${q.options.join(' | ')}`)
    if (!order) break
    const want = await ctx.wantsRight()
    // a longer sentence has its first word in place already (of two alike, one of them)
    const given = await page.locator(`${Q} [data-opt]`).evaluateAll(l => l.findIndex(e => e.disabled))
    if (given >= 0) { const at = order.indexOf(given); check(`${tag}: the word that is given is the first`, norm(q.options[given]) === norm(q.options[order[0]]), q.options[given]); [order[0], order[at]] = [order[at], order[0]] }
    const rest = given >= 0 ? order.slice(1) : order
    const mixed = want ? null : rest.length < 2 ? null : [...rest].reverse()
    const laid = [...(given >= 0 ? [given] : []), ...(mixed || rest)]
    const really = ordersOf(order.map(k => q.options[k]).join(' ')).includes(plain(laid.map(k => q.options[k]).join(' ')))
    await ctx.held(); await pressAll(ctx, mixed || rest); await shot(`talk-fix${n}`); await checkIt(ctx)
    const sheet = await sheetOf(ctx)
    check(`${tag}: it is marked as it is`, !!sheet && sheet.wrong === !really, `${q.options.join(' | ')}: meant ${really ? 'right' : 'wrong'}, marked ${sheet?.wrong ? 'wrong' : 'right'}`)
    if (!really) check(`${tag}: … and the sheet shows the sentence`, known.map(norm).includes(norm(sheet?.answer || '')), sheet?.answer)
    if (really) right++
    await page.waitForTimeout(ctx.opt.shots ? 500 : 60); await shot(`talk-fix${n}-${really ? 'right' : 'wrong'}`)
    await leaveSheet()
  }
  async function leaveSheet () { await ctx.held(); if (await vis('.as [data-next]')) await tap('.as [data-next]'); await page.waitForTimeout(250) }

  await page.waitForTimeout(400); await shot('talk-result')
  check(`${tag} ends with its result, after ${SENTENCES} sentences at most`, await stepNow(ctx) === 'result' && n <= SENTENCES, `${await stepNow(ctx)}, ${n}`)
  const heard = talk.model ? talk.said.filter(x => LINES.find(l => l[0] === x)?.[1] === '').length : 0
  const after = await ctx.state()
  check(`${tag}: a point for every sentence that was right, or was put right`, after.points === points + Math.min(talk.said.length, heard + right), `${points} → ${after.points}: ${heard} said right, ${right} of ${n} put right`)
  check(`${tag}: a reply is one request, the end one more`, !talk.model || calls() - asked <= talk.said.length + (talk.report ? 1 : 3), `${calls() - asked} for ${talk.said.length} replies`)
  talk.talks++; talk.sentences += n; talk.kinds[talk.model ? (talk.report ? 'model' : 'no report') : 'script'] = (talk.kinds[talk.model ? (talk.report ? 'model' : 'no report') : 'script'] || 0) + 1
}

export const players = { grammar: playLesson, spelling: playLesson, essentials: playLesson, parts: playLesson, talk: playTalk }

export function finish (ctx) {
  const { lesson, talk, check } = ctx
  if (talk.talks) console.log(`  talks: ${talk.talks} (${Object.entries(talk.kinds).map(([k, n]) => `${k} ${n}`).join(', ')}), ${talk.sentences} sentences put in order`)
  if (!lesson.lessons) return
  console.log(`  lessons: ${lesson.lessons}, ${lesson.right + lesson.wrong} questions (${lesson.right} right, ${lesson.wrong} wrong), ${lesson.examples} examples — ${Object.entries(lesson.asked).map(([k, n]) => `${k} ${n}`).join(', ')}${lesson.blind.length ? `; answered blindly: ${lesson.blind.slice(0, 3).join(' ‖ ')}` : ''}`)
  check('a lesson question is marked as its content says', !lesson.bad.length, lesson.bad.slice(0, 4).join(' ‖ '))
  check('… and the content says of every one what is right', !lesson.blind.length, lesson.blind.slice(0, 4).join(' ‖ '))
  check('two questions of a kind do not stand side by side', !lesson.repeats.length, lesson.repeats.slice(0, 3).join(' ‖ '))
}
