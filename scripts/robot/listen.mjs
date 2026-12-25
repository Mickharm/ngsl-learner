/**
 * Listening: 聽力 (the clips of the day, step by step), and the listening
 * bubbles among the games.
 *
 *   playListen(ctx, day, st)   the station, opened from home, to its end
 *   clip(ctx)                  a move: the next thing to do on the screen of a clip, whoever opened it. Questions are
 *                              answered from src/data, right or wrong as PLAY wants, and the mark the app gives is
 *                              compared with what was meant
 *   bubble(ctx)                pops the word that was just said (sometimes another one)
 *   paperAnswer(item)          for the paper: the right option of a listening item, from src/data; -1 if it is not there
 *
 * What fails the run here: the way on before a clip was played to its end; a line of it, or its topic, to be read
 * before that; other lines or voices than its own; a mark, a point or a row in the log that is not what was answered;
 * a level that does not follow from the results.
 *
 * The round of words and sentences (課程) has no player of its own: the thumb presses its options.
 */
import CLIPS from '../../src/data/clips.js'
import SCENES from '../../src/data/clips-series.js'
import SERIES from '../../src/data/series.js'

const VOICE = { Emma: 'normal', Kai: 'second', Ray: 'third', Lin: 'fourth' }
const squash = s => String(s || '').replace(/\s+/g, ' ').trim()
const clipOf = id => {
  const c = [...CLIPS, ...SCENES].find(c => c.id === id)
  return c && (c.lines ? c : { ...c, level: 3, lines: SERIES.find(e => e.id === c.ep).pages[c.page].lines })
}

export const paperAnswer = item => {
  const c = clipOf(item.id)
  const q = c && [c.topic, ...c.details].find(q => q.q_zh === item.ask)
  return q ? item.options.indexOf(q.options[q.answer]) : -1
}

export function init (ctx) { ctx.clips = { meant: {}, played: 0, passed: 0, bad: [], asked: { topic: 0, words: 0, detail: 0, gap: 0 }, right: 0 } }

/** The screen of a clip, or null: { step, sound, next, q: { kind, ref, state, options: [{ text, mark }] }, silent, text } */
const read = ctx => ctx.page.evaluate(() => {
  const root = document.querySelector('[data-screen="listen"]')
  if (!root) return null
  const seen = e => !!e && e.getBoundingClientRect().height > 0
  const q = [...root.querySelectorAll('[data-q]')].filter(seen).at(-1)
  const mark = o => ['right', 'found', 'wrong', 'missed', 'mute', 'rest'].find(m => new RegExp(`--${m}(?![a-z])`).test(o.className)) || ''
  return {
    step: root.dataset.step, sound: root.querySelector('[data-sound]')?.dataset.sound || '', next: seen(root.querySelector('main [data-next]')), sheet: seen(document.querySelector('.as')),
    silent: seen(root.querySelector('[data-act="skip"]')), text: root.querySelector('main')?.innerText || '',
    q: q && { kind: q.dataset.q, ref: q.dataset.ref, state: q.dataset.state, options: [...q.querySelectorAll('[data-opt]')].map(o => ({ text: (o.dataset.word || o.textContent).trim(), mark: mark(o) })) }
  }
}).catch(() => null)
const pointsNow = ctx => ctx.call(({ session }) => session.pointsToday)

/** A step of a clip: nothing wider than the screen, and (SHOTS) one picture of it, once it holds still. */
async function look (ctx, name) {
  if (ctx.opt.shots && !ctx.seenShots.has(name)) await ctx.page.waitForTimeout(350)
  await ctx.shot(name)
}

/** The big button, to the end. False when nothing could be played. */
async function hear (ctx) {
  const { page } = ctx
  await ctx.held()
  await page.locator('[data-act="play"]').first().click({ timeout: 2000 }).catch(() => {})
  await page.waitForFunction(() => { const s = document.querySelector('[data-sound]')?.dataset.sound; return s === 'play' || !!document.querySelector('[data-act="skip"]') }, null, { timeout: 12000 }).catch(() => {})
  await page.waitForFunction(() => { const s = document.querySelector('[data-sound]')?.dataset.sound; return s !== 'play' && s !== 'load' }, null, { timeout: 60000 }).catch(() => {})
  return !(await read(ctx))?.silent
}

/** One option taken, or some words: what the app made of it, and the points it gave. */
async function answered (ctx, c, kind, right, press, marked) {
  const { page, clips } = ctx
  const bad = what => clips.bad.push(`${ctx.dayLabel} ${c.id} ${kind}: ${what}`)
  const before = await pointsNow(ctx)
  await ctx.held()
  await press()
  await page.waitForFunction(kind => { const q = document.querySelector(`[data-q="${kind}"]`); return !q || q.dataset.state === 'done' }, kind, { timeout: 3000 }).catch(() => {})
  // (a gap that was filled in rightly goes by itself: the mark may be gone when it is looked for)
  const s = await read(ctx); const wrong = s?.q?.state === 'done' && s.q.kind === kind ? marked(s.q.options) : ''
  if (wrong) bad(wrong)
  const gain = await pointsNow(ctx) - before
  // (practice after the station gives none)
  if (gain !== (right ? 1 : 0) && !(gain === 0 && await ctx.stationState('listen') === 'done' && !(await ctx.call(({ session }) => !!session.kept('listen')?.cur)))) bad(`${gain} points for ${right ? 'a right' : 'a wrong'} answer`)
  clips.asked[kind]++; if (right) clips.right++
  if (s?.q?.state === 'done' && !(kind === 'gap' && right)) await look(ctx, `clip-${kind}-${right ? 'right' : 'wrong'}`)
  return `clip ${c.id}: ${kind} ${right ? 'right' : 'wrong'}`
}

/** One of three: taken by its text. */
async function choose (ctx, s, c, kind, options, answer) {
  const { page, clips, rand } = ctx
  if (s.q.options.map(o => o.text).join() !== options.join() && [...s.q.options.map(o => o.text)].sort().join() !== [...options].sort().join()) clips.bad.push(`${c.id} ${kind}: shows ${s.q.options.map(o => o.text).join(' / ')}`)
  const right = ctx.wantsRight(); const others = options.filter(o => o !== answer)
  const take = right ? answer : others[Math.floor(rand() * others.length)]
  const at = s.q.options.findIndex(o => o.text === take)
  const did = await answered(ctx, c, kind, right, () => page.locator(`[data-q="${kind}"] [data-opt]`).nth(at).click({ timeout: 2000 }).catch(() => {}),
    now => (now.every(o => o.mark === (o.text === answer ? 'right' : o.text === take ? 'wrong' : 'mute')) ? '' : `took "${take}" for "${answer}", marked ${now.map(o => `${o.text}:${o.mark}`).join(' ')}`))
  return { did, right, take }
}

export async function clip (ctx) {
  const { page, clips, chance, rand } = ctx
  const s = await read(ctx)
  if (!s || s.step === 'load' || s.step === 'end') return null
  const kept = id => (clips.meant[id] = clips.meant[id] || { gaps: [] })
  if (s.sheet) { await ctx.held(); await ctx.tap('.as__next'); await page.waitForTimeout(150); return 'clip: 繼續' }

  if (s.step === 'hear') {
    if (s.next) { await look(ctx, 'clip-heard'); await ctx.held(); await ctx.tap('main [data-next]'); await page.waitForTimeout(150); return 'clip: 猜猜看' }
    await look(ctx, 'clip-hear')
    // nothing of what is said can be read before it has been heard, in either language
    const told = [...CLIPS, ...SCENES.map(c => clipOf(c.id))].find(c => c.lines.some(l => s.text.includes(l.en) || s.text.includes(l.zh)))
    if (told) clips.bad.push(`${told.id}: a line can be read before it is heard`)
    if (!(await hear(ctx))) { clips.passed++; await ctx.held(); await ctx.tap('[data-act="skip"]'); return 'clip: passed over' }
    // (its id is not on the screen yet: the lines are compared at its first question)
    clips.last = (await ctx.heard(8))
    return 'clip: heard'
  }

  const c = s.q && clipOf(s.q.ref.split(':')[0])
  if (s.step === 'topic' && c && s.q.state === 'ask') {
    const lines = (clips.last || []).slice(-c.lines.length)
    if (clips.last && lines.map(l => `${l.voice} ${squash(l.text)}`).join() !== c.lines.map(l => `${VOICE[l.who]} ${l.en.slice(0, 60)}`).join()) clips.bad.push(`${c.id}: played ${lines.map(l => `${l.voice} "${l.text}"`).join(' ')}`)
    if (clips.last && !lines.every(l => l.ended)) clips.bad.push(`${c.id}: the way on was open before the end`)
    clips.last = null
    await look(ctx, 'clip-topic')
    const { did, right } = await choose(ctx, s, c, 'topic', c.topic.options, c.topic.options[c.topic.answer])
    Object.assign(kept(c.id), { topic: right, gaps: [] })
    return did
  }
  if (s.step === 'words' && c && s.q.state === 'ask') {
    if ([...s.q.options.map(o => o.text)].sort().join() !== [...c.keys, ...c.decoys].sort().join()) clips.bad.push(`${c.id} words: shows ${s.q.options.map(o => o.text).join(' ')}`)
    await look(ctx, 'clip-words')
    const right = ctx.wantsRight()
    // right: two thirds of them and one false at most. Wrong: too few, or two that were not said, or nothing at all
    const need = Math.ceil(c.keys.length * 2 / 3)
    const mixed = list => [...list].sort(() => rand() - 0.5)
    const take = right ? [...mixed(c.keys).slice(0, chance(0.5) ? need : c.keys.length), ...(chance(0.3) ? [c.decoys[0]] : [])]
      : chance(0.3) ? [] : chance(0.5) ? mixed(c.keys).slice(0, need - 1) : [...c.keys, ...c.decoys.slice(0, 2)]
    await ctx.held()
    for (const w of take) await page.locator(`[data-word="${w}"]`).click({ timeout: 2000 }).catch(() => {})
    const did = await answered(ctx, c, 'words', right, () => ctx.tap(take.length ? '[data-act="check"]' : '[data-act="none"]'), now => {
      const off = now.filter(o => o.mark !== (c.keys.includes(o.text) ? (take.includes(o.text) ? 'found' : 'missed') : take.includes(o.text) ? 'wrong' : 'rest'))
      return off.length ? `took ${take.join(' ') || 'nothing'}, marked ${off.map(o => `${o.text}:${o.mark}`).join(' ')}` : ''
    })
    Object.assign(kept(c.id), { words: right, take })
    return did
  }
  if (s.step === 'detail') {
    if (!s.q) { if (await hear(ctx)) return 'clip: heard again'; await page.waitForTimeout(500); return null }
    if (s.q.state === 'ask') {
      await look(ctx, 'clip-detail')
      const d = c.details.find(d => squash(s.text).includes(squash(d.q_zh))) || c.details[0]
      const { did, right, take } = await choose(ctx, s, c, 'detail', d.options, d.options[d.answer])
      Object.assign(kept(c.id), { detail: right, q: c.details.indexOf(d), taken: take })
      return did
    }
  }
  if (s.step === 'text' && c && s.q.kind === 'gap' && s.q.state === 'ask') {
    await look(ctx, 'clip-gap')
    const n = Number(s.q.ref.split(':')[1]); const g = [...c.gaps].sort((a, b) => a.line - b.line)[n]
    const { did, right } = await choose(ctx, s, c, 'gap', [g.word, ...g.wrong], g.word)
    kept(c.id).gaps[n] = right
    if (right) await page.waitForFunction(ref => document.querySelector('[data-q="gap"]')?.dataset.ref !== ref, s.q.ref, { timeout: 3000 }).catch(() => {})
    return did
  }
  if (s.next) {
    if (s.step === 'text') {
      clips.played++
      await look(ctx, 'clip-text')
      if (chance(0.3)) { await ctx.held(); await ctx.tap('[data-act="zh"]'); await ctx.tap('[data-act="line"]'); await page.waitForTimeout(200) }
      if (chance(0.08)) { const by = chance(0.5) ? 'easy' : 'hard'; await ctx.held(); if (await ctx.tap(`[data-act="${by}"]`)) { clips.byHand = (clips.byHand || 0) + 1; await page.waitForTimeout(200); return `clip: ${by}` } }
    }
    await ctx.held(); await ctx.tap('main [data-next]'); await page.waitForTimeout(150)
    return 'clip: on'
  }
  return null
}

async function playListen (ctx, day, st) {
  const { page, check, clips, db } = ctx; const { tag } = day
  const levelOf = async () => (await ctx.call(({ settings }) => JSON.parse(JSON.stringify(settings.state.listen || {})))).lv || 1
  const lv = await levelOf(); const rows = () => db.error_log.filter(r => r.kind === 'clip')
  const byHand = clips.byHand || 0
  await ctx.openStation(st.key)
  await page.waitForFunction(() => { const s = document.querySelector('[data-screen="listen"]')?.dataset.step; return s && s !== 'load' }, null, { timeout: 8000 }).catch(() => {})
  let still = 0
  for (let k = 0; k < 400 && still < 40; k++) {
    if (await page.evaluate(() => document.querySelector('[data-screen="listen"]')?.dataset.step || 'end') === 'end') break
    const did = await clip(ctx)
    if (k < ctx.opt.trace) console.log(`    ${k} ${did}`)
    still = did ? 0 : still + 1
    if (!did) await page.waitForTimeout(150)
    if (did && await ctx.between(/right|wrong/.test(did) ? 1 : 0)) clips.last = null
  }
  await page.waitForTimeout(400); await look(ctx, 'clip-end'); await ctx.quiet(3000)
  const now = await ctx.call(({ settings, session }) => JSON.parse(JSON.stringify({ listen: settings.state.listen, kept: session.kept('listen') })))
  const done = now.kept?.done || []
  check(`${tag}: listening: every mark, point and voice is the one the clips' data asks for`, !clips.bad.length, clips.bad.slice(0, 5).join(' ‖ '))
  check(`${tag}: listening: what came of each clip is what was answered`, done.length > 0 && done.every(d => { const m = clips.meant[d.id]; return m && m.topic === d.topic && m.words === d.words && m.detail === d.detail && m.gaps.filter(Boolean).length === d.gaps }), JSON.stringify(done.map(d => [d, clips.meant[d.id]])))
  // (the station may have been opened before today, and a clip of it heard then)
  const mine = rows().filter(r => done.some(d => d.id === r.ref_id))
  check(`${tag}: listening: a row for each clip on the server`, mine.length === done.length && mine.every(r => { const m = clips.meant[r.ref_id]; return m && r.payload.ok === (m.detail && (m.topic || m.words)) && r.payload.q === m.q }), JSON.stringify(mine.map(r => [r.ref_id, r.payload.ok])))
  check(`${tag}: listening: heard, with today's date, and in the last results`, done.every(d => now.listen.seen[d.id] > 0 && now.listen.log.some(e => e.c === d.id)), JSON.stringify(now.listen))
  // one level at a time, and never by a bad day alone. (It moves after a clip: what came after that one does not count)
  const after = (of, n, f) => done.some((_, k) => now.listen.log.slice(0, now.listen.log.length - k).slice(-of).filter(f).length >= n)
  const to = await levelOf()
  // all of it understood: something longer is offered on the last page as well
  if (await ctx.vis('.end [data-act="easy"]') && ctx.chance(0.4)) {
    await ctx.held(); await ctx.tap('.end [data-act="easy"]'); await page.waitForTimeout(200)
    check(`${tag}: listening: 太簡單 on the last page: one level up, and it says so`, await levelOf() === to + 1 && !(await ctx.vis('.end [data-act="easy"]')) && /下次聽/.test(await ctx.textOf('.end')), `${to} → ${await levelOf()}`)
  }
  if (byHand === (clips.byHand || 0)) check(`${tag}: listening: the level follows the results`, to === lv || (to === lv + 1 && after(5, 4, e => e.ok)) || (to === lv - 1 && after(4, 3, e => !e.ok)), `${lv} → ${to}: ${JSON.stringify(now.listen.log)}`)
  clips.bad = []
}

async function bubble (ctx) {
  const { page, vis, chance, rand } = ctx
  if (!(await vis('.tank .bub'))) return null
  const said = await page.evaluate(() => (window.__tts?.spoken || []).slice(-1)[0] || '')
  const texts = await page.evaluate(() => [...document.querySelectorAll('.tank .bub')].map(e => e.textContent.trim().toLowerCase()))
  let k = texts.indexOf(String(said).trim().toLowerCase())
  if (k < 0 || chance(0.15)) k = Math.floor(rand() * texts.length)
  // (they move: no waiting for them to hold still)
  await page.locator('.tank .bub').nth(k).dispatchEvent('click').catch(() => {})
  await page.waitForTimeout(120)
  return `bubble: ${texts[k]}`
}

export const players = { listen: playListen }
export const moves = [bubble, clip]

export function finish (ctx) {
  const { check, clips, opt } = ctx
  if (!clips.played) return
  console.log(`clips: ${clips.played} played, ${clips.passed} passed over; asked ${JSON.stringify(clips.asked)}, ${clips.right} right`)
  check('listening: no clip was passed over for want of its sound', !clips.passed, `${clips.passed} of ${clips.played + clips.passed}`)
  if (!opt.only && opt.days > 2 && opt.play === 'mixed') check('listening: every kind of question came up', ['topic', 'words', 'detail'].every(k => clips.asked[k] > 0), JSON.stringify(clips.asked))
}
