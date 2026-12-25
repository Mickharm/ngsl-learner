/**
 * v9 — the app, played: a learner who lives through days of practice, in a real browser, against the built app.
 *
 *   npm run build && node scripts/play.mjs            (or: npm run play)
 *   SHOTS=dir node scripts/play.mjs                   also save a screenshot of every new kind of screen
 *   DAYS=3,5,3 SEED=3 node scripts/play.mjs           three days, five days off, three more; another learner
 *   PLAY=wrong DAYS=1 node scripts/play.mjs           a day of wrong answers only (right · mixed)
 *   ONLY=spelling node scripts/play.mjs               one station or type, on a day that has it, and nothing else
 *   PART=round|two|update|update2 node scripts/play.mjs     a round and its paper · two devices · v8 → v9 in mid-day
 *
 * This file is the day loop. What a station's screens are, how they are answered and what is checked there is that
 * station's module's, in scripts/robot/; robot/README.md says how they fit together, and lists every environment
 * variable.
 *
 * Supabase and Gemini are answered here, in memory (rows are kept the way the real tables keep them, so what one day
 * writes is what the next one reads); the clock is moved from day to day; speech is written down, not heard.
 *
 * A day's stations are played in any order, the way it is offered: one is left in the middle for another and gone
 * back to, the page is loaded again in the middle of each, the day ends early now and then. Every vocabulary task is
 * answered by a player who knows the dictionary (robot/words.mjs), every example question by one who knows the
 * content (robot/follow.mjs). What has no player is got through by a hurried thumb (robot/thumb.mjs): it presses
 * what can be pressed until the screen moves on. The point of that is not the score — it is that no sequence of taps
 * leaves the learner on a screen with nothing to press.
 *
 * What fails the run (and see the modules):
 *   · a console error or an uncaught exception, anywhere
 *   · whatever robot/watch.mjs sees after an answer: a mistake without its reason, a second example, a page wider
 *     than the screen, a button that goes on and cannot be reached, a request to Gemini nobody asked for
 *   · a screen that stops responding; a station that is not ticked when it has been played, or is ticked before
 *   · a reload, or another station in between, that loses what was done
 *   · points at home that are not the day rows' sum; a lesson whose turn moves with the calendar
 */
import { writeFileSync } from 'node:fs'
import { openRobot, closeRobot, finish, speechReport, speechSummary, tagOf, DAY } from './robot/core.mjs'
import * as watch from './robot/watch.mjs'
import * as follow from './robot/follow.mjs'
import * as thumb from './robot/thumb.mjs'
import * as words from './robot/words.mjs'
import * as read from './robot/read.mjs'
import * as lesson from './robot/lesson.mjs'
import * as listen from './robot/listen.mjs'
import * as exam from './robot/exam.mjs'
import * as home from './robot/home.mjs'
import * as devices from './robot/devices.mjs'

/** In the order their hooks are called. */
const MODULES = [words, read, lesson, listen, exam, home]

const ctx = await openRobot()
for (const m of [follow, thumb, ...MODULES]) m.init?.(ctx)
const HOOKS = Object.fromEntries(['morning', 'evening', 'afterwards', 'finish'].map(h => [h, MODULES.map(m => m[h]).filter(Boolean)]))
const PLAYERS = Object.assign({}, ...MODULES.map(m => m.players))
ctx.moves = MODULES.flatMap(m => m.moves || [])
ctx.truths = MODULES.map(m => m.truthOf).filter(Boolean)
ctx.screens = Object.assign({}, ...MODULES.map(m => m.screens))

const { opt, START, page, state, check, checks, shot, fullShot, tap, vis, chance, rand, stats, routeNow } = ctx
const STATIONS = ['review', 'learn', 'listen', 'lesson', 'read']
const isLeft = s => s.state === 'todo' || s.state === 'part'
const shuffled = list => list.map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
/** What the run did to the stations beside playing them. */
const cutsDone = { reload: {}, jump: 0, early: 0, looked: 0, notCut: {} }

/** Day `d` of the calendar, opened: { d, date, tag, s: what the app says of it in the morning }. */
async function openedDay (d) {
  const date = new Date(START.getTime() + d * DAY)
  const tag = ctx.dayLabel = tagOf(date)
  if (d > 0) await home.openDay(ctx, date)
  return { d, date, tag, s: await state() }
}

/** Ticked without being played: stations, and types on a day that has them. */
const tick = async keys => {
  const today = (await state()).stations.filter(x => keys.includes(x.key) || keys.includes(x.type)).map(x => x.type || x.key)
  await ctx.call(({ session }, keys) => keys.forEach(k => session.markDone(k)), today)
}

/* ---------------- in the middle of a station ---------------- */
let cut = null      // { key, tag, type, reload, jump: after so many questions, seen }

/** What must still be true after the page was loaded again, or another station was in between. */
const standing = async () => {
  const s = await state()
  const day = { date: s.today?.day, 'the review': s.reviewDay, 'the new words': s.newIds, 'the types': Object.fromEntries(Object.entries(s.types || {}).map(([k, t]) => [k, t && [t.type, t.at]])), 'the pace': s.pace, 'the turns': s.turns }
  return { s, day, points: s.points, done: s.stations.filter(x => x.state === 'done').map(x => x.key).join() }
}
/** What of it is not: '' when nothing is. */
const lostOf = (a, b) => {
  const other = Object.keys(a.day).find(k => JSON.stringify(a.day[k]) !== JSON.stringify(b.day[k]))
  return other ? `${other}: ${JSON.stringify(a.day[other])} → ${JSON.stringify(b.day[other])}` : b.points < a.points ? `points: ${a.points} → ${b.points}` : a.done !== b.done ? `done: ${a.done || '—'} → ${b.done || '—'}` : ''
}

async function reloadHere () {
  const { key, tag, type } = cut
  const route = await routeNow(); const before = await standing()
  await ctx.reload()
  const after = await standing()
  const lost = lostOf(before, after)
  check(`${tag}: ${type}, loaded again in the middle: the same screen, the same day, nothing lost`, !lost && await routeNow() === route, lost || `${route} → ${await routeNow()}, ${JSON.stringify(after.s.stations.find(x => x.key === key))}`)
  cutsDone.reload[type] = (cutsDone.reload[type] || 0) + 1
}
/** Leaves by the ✕ for another station, does a little of that, and comes back. */
async function jumpAway () {
  const { key, tag, type } = cut; const mine = cut
  const route = await routeNow(); const before = await standing()
  const others = before.s.stations.filter(x => isLeft(x) && x.key !== key)
  if (!others.length) return false
  const other = others[Math.floor(rand() * others.length)]
  cut = null
  await ctx.goHome()
  const there = await ctx.openStation(other.key)
  for (let k = 0; k < 8 && await routeNow() === there; k++) { if (!(await vis('.wg') && !(await vis('.as')) && await words.playWord(ctx))) await thumb.thumb(ctx); await page.waitForTimeout(120); await watch.measure(ctx) }
  await ctx.goHome()
  const back = await ctx.openStation(key)
  const after = await standing()
  if (other.key === 'learn') ctx.words.lesson.board = ''     // (the thumb may have met a board there)
  // (the other station may have begun the day's new words meanwhile, or given points; and a station left with its last
  // answer is over when it is opened again)
  const now = after.s.stations.find(x => x.key === key); const { part } = before.s.stations.find(x => x.key === key)
  check(`${tag}: ${type}, left in the middle for ${other.type || other.key}, is gone back to`, back === route && (isLeft(now) || part?.done >= part?.total) && after.points >= before.points && JSON.stringify(after.s.reviewDay) === JSON.stringify(before.s.reviewDay), `${route} → ${there} → ${back}, ${JSON.stringify(now)}, points ${before.points} → ${after.points}`)
  cutsDone.jump++
  cut = mine
  return true
}
ctx.between = async (weight = 1) => {
  if (!cut) return false
  cut.seen += weight
  // (new words: once the first of them has been learned. Before that there is nothing to lose: a new plan is the old one)
  const due = cut.reload && cut.seen >= cut.reload && (cut.type !== 'learn' || cut.seen > 40 || (await state()).today?.new_count > 0)
  if (due) { cut.reload = 0; await reloadHere(); return true }
  if (cut.jump && cut.seen >= cut.jump) { cut.jump = 0; return jumpAway() }
  return false
}

/* ---------------- a station, a day ---------------- */

/** One station, by its own player or by the thumb — then the thumb, until the station says it is done. */
async function playStation (day, st, handedOn = false) {
  const { tag } = day; const type = st.type || st.key; const label = `${tag} ${type}`
  cut = opt.cuts ? { key: st.key, tag, type, seen: 0, reload: 2 + rand() * 3, jump: chance(0.25) ? 4 + rand() * 4 : 0 } : null
  await page.evaluate(() => scrollTo(0, 0))
  const player = PLAYERS[type] || PLAYERS[st.key]; const route = st.route.split('?')[0]
  if (handedOn && ctx.screens[route]) await ctx.screens[route](ctx)
  else if (player) { if (handedOn) await ctx.goHome(); await player(ctx, day, st) } else if (!handedOn) await ctx.openStation(st.key)
  let end = await thumb.playOn(ctx, { route, station: st.key, label })
  // (left by the app or by its player before the end: opened once more, it must go on to it)
  if (end === 'left' && await ctx.stationState(st.key) !== 'done') { await ctx.openStation(st.key); end = await thumb.playOn(ctx, { route, station: st.key, label }) }
  if (cut?.reload) cutsDone.notCut[type] = (cutsDone.notCut[type] || 0) + 1
  cut = null
  await page.waitForTimeout(300)
  const after = (await state()).stations.find(x => x.key === st.key)
  check(`${tag}: ${type} is ticked when it has been played`, after.state === 'done' || after.state === 'empty', `${end}; ${JSON.stringify(after)}`)
  if (end === 'stuck') await page.goto(ctx.URL0 + '#/')
  return end
}

/** 下一站: the first station left after this one, wrapping round; 今天到這裡 when there is none. → its key, or null */
async function handOn (day, st) {
  const s = (await state()).stations; const i = STATIONS.indexOf(st.key)
  const next = [...s.slice(i + 1), ...s.slice(0, i + 1)].find(isLeft)
  // (some stations hand on by themselves: 主題對話 left out for today)
  if (await routeNow() === st.route.split('?')[0]) {
    if (!(await vis('[data-act="next-station"]'))) { await ctx.goHome(); return null }
    await ctx.held(); await tap('[data-act="next-station"]'); await ctx.gone(st.route.split('?')[0])
  }
  const at = await routeNow()
  if (at === '/') return null
  check(`${day.tag}: 下一站 after ${st.type || st.key} is the next one left (${next ? next.type || next.key : '今天到這裡'})`, at === (next ? next.route.split('?')[0] : '/done'), at)
  return next && at === next.route.split('?')[0] ? next.key : null
}

async function playDay (day) {
  // SKIP=review,talk starts the day with those ticked (to get at another one quickly)
  if (opt.skip) await tick(opt.skip)
  const order = opt.order === 'app' ? null : shuffled(STATIONS)
  // how much of it: now and then not all (always once in a run of several days: the second day)
  const some = opt.cuts && !opt.skip && (day.nth === 1 ? opt.days > 2 : chance(0.12)) ? 2 + Math.floor(rand() * 2) : STATIONS.length
  let handed = null; const played = []; const broken = new Set()
  for (let k = 0; k < opt.rounds; k++) {
    if (!handed) await exam.offered(ctx, day)
    const s = await state()
    // (one that got stuck has failed the run: the others are played all the same)
    const left = s.stations.filter(x => isLeft(x) && !broken.has(x.key))
    if (!left.length || (played.length >= some && !handed)) break
    const st = left.find(x => x.key === handed) || (order ? order.map(key => left.find(x => x.key === key)).find(Boolean) : left.find(x => x.key === s.next) || left[0])
    const end = await playStation(day, st, !!handed)
    played.push(st.type || st.key)
    handed = null
    if (end === 'stuck' || end === 'steps') { broken.add(st.key); await ctx.goHome(); continue }
    if (opt.order === 'app' || chance(0.35)) handed = await handOn(day, st)
    if (!handed || broken.has(handed)) { handed = null; await ctx.goHome() }
    // 今天到這裡, and then on after all
    if (!handed && await routeNow() === '/' && left.length > 1 && opt.cuts && chance(0.25)) { cutsDone.looked++; await home.endOfDay(ctx, day) }
  }
  day.played = played
  const s = await state()
  day.ended = s.allDone ? 'all' : 'early'
  if (s.allDone || played.length < some) check(`${day.tag}: every station of the day can be finished`, s.allDone, s.stations.filter(isLeft).map(x => x.key).join(','))
  else cutsDone.early++
  await home.endOfDay(ctx, day)
  await shot(s.allDone ? 'home-done' : 'home-some-done')
  console.log(`  ${day.tag}: played ${played.join(' › ')}${s.allDone ? '' : ', the rest left'} · ${s.points} points today, round ${s.round.n}: ${s.round.points}/${s.round.goal}`)
}

/** The run: the coach's two days, the days of DAYS, then the pages around the day. */
async function playDays () {
  await home.signIn(ctx, new Date(START.getTime() - home.PRE * DAY))
  await home.coachNote(ctx)
  const at = []; let from = 0
  opt.spans.forEach((n, i) => { if (i % 2 === 0) for (let k = 0; k < n; k++) at.push(from + k); from += n })
  for (const [nth, d] of at.entries()) {
    const day = { ...await openedDay(d), nth, away: nth ? d - at[nth - 1] - 1 : 0 }
    const { tag, s } = day
    await shot(day.away > 2 ? 'home-back' : 'home-morning')
    await fullShot(`home-day${nth + 1}`)
    console.log(`${tag}${day.away ? `, after ${day.away} days away` : ''}: ${s.stations.map(x => `${x.type || x.key}${x.state === 'todo' ? '' : ` (${x.state})`} ${x.minutes}`).join(' › ')} 分 · 待複習 ${s.reviewDay?.due.length ?? '—'}${s.reviewDay?.warm.length ? `＋${s.reviewDay.warm.length}` : ''} · 第 ${s.round.n} 輪 ${s.round.points}/${s.round.goal}`)
    for (const f of HOOKS.morning) await f(ctx, day)
    await playDay(day)
    for (const f of HOOKS.evening) await f(ctx, day)
    if (opt.audio) await speechReport(ctx, tag)
  }
  await home.aroundTheDay(ctx)
  for (const f of HOOKS.afterwards) await f(ctx)
  if (opt.cuts) {
    console.log(`  in the middle of a station: loaded again ${JSON.stringify(cutsDone.reload)}, left for another one ${cutsDone.jump}× · 今天到這裡 looked at ${cutsDone.looked}×, days ended early ${cutsDone.early}${Object.keys(cutsDone.notCut).length ? ` · over before the reload came ${JSON.stringify(cutsDone.notCut)}` : ''}`)
    if (!opt.skip && opt.days > 2) check('each station was loaded again in the middle at least once', ['review', 'learn', 'listen'].every(k => cutsDone.reload[k]) && Object.keys(cutsDone.reload).length >= 5, JSON.stringify(cutsDone.reload))
  }
}

/** Whose turn it is: a type that rotates is given to the day (the settings on the server say so), a station takes what the day has. */
const TURNS = { grammar: ['lesson', 0], spelling: ['lesson', 1], essentials: ['lesson', 2], parts: ['lesson', 5], series: ['read', 0], story: ['read', 1], talk: ['read', 3] }

/** ONLY=key: that station alone, on DAYS days. */
async function playOnly (key) {
  const [station, turn] = TURNS[key] || [key]
  if (!STATIONS.includes(station)) { check(`ONLY=${key} is a station or a type`, false, `${STATIONS.join(', ')} · ${Object.keys(TURNS).join(', ')}`); return }
  if (turn != null) ctx.db.user_settings[0].payload.turns = { lesson: 0, read: 0, [station]: turn }
  await home.signIn(ctx, START)
  for (let d = 0, played = 0, passed = 0; played < opt.days; d++) {
    const day = { ...await openedDay(d), nth: played, away: 0 }
    const st = day.s.stations.find(x => x.key === station)
    if (!isLeft(st) || (turn != null && st.type !== key)) {
      if (++passed < 8) { await tick([station]); continue }
      check(`ONLY=${key}: one of the next eight days has it, with something to do`, false, `none up to ${day.tag}; today it is ${JSON.stringify(st)}`)
      return
    }
    passed = 0; played++
    console.log(`${day.tag}: only ${key}${st.type && st.type !== key ? ` (${st.type})` : ''} · ${st.title || ''}`)
    await shot('home-only')
    await playStation(day, st)
    await handOn(day, st)
    await ctx.goHome()
    if (opt.audio) await speechReport(ctx, day.tag)
  }
}

const t0 = Date.now()
if (opt.part === 'round') await exam.playRound(ctx)
else if (opt.part === 'two') await devices.twoDevices(ctx)
else if (opt.part === 'update' || opt.part === 'update2') await devices.updated(ctx, opt.part === 'update2')
else if (opt.part) check(`PART=${opt.part} is a part: round, two, update, update2`, false)
else if (opt.only) await playOnly(opt.only)
else await playDays()

await ctx.drain(true)
if (!opt.part) for (const f of HOOKS.finish) f(ctx)
follow.finish(ctx)
watch.finish(ctx)
finish(ctx)
await closeRobot(ctx)

/** How a word task can be answered beside right or wrong (words.mjs counts those it knows). */
const WAYS = { idk: '不知道', guess: '用猜的', retry: '再試', helped: '有提示', also: '也對', twin: '同字母', cueless: '省略首字母' }
const failed = checks.filter(c => !c[1])
if (opt.audio) speechSummary(ctx)
console.log(`\n${opt.part ? `PART=${opt.part}` : `played ${opt.days} days${opt.only ? `, only ${opt.only}` : ''}`} (${opt.play}, ${opt.browser} ${opt.view.join('×')}, ${Math.round((Date.now() - t0) / 1000)} s): ${stats.word} word tasks (${stats.right} right, ${stats.wrong} wrong; ${Object.entries(WAYS).filter(([k]) => k in stats).map(([k, t]) => `${t} ${stats[k]}`).join(', ')})`)
console.log(`  kinds  ${JSON.stringify(stats.kinds)}\n  causes ${JSON.stringify(stats.causes)}`)
console.log(`${checks.length - failed.length}/${checks.length} checks passed${failed.length ? '\n' + failed.map(c => `  ✗ ${c[0]} → ${c[2]}`).join('\n') : ''}`)
// CHECKLOG=file: every check of the run, to compare two runs with
if (opt.checkLog) writeFileSync(opt.checkLog, JSON.stringify({ checks, stats, errors: ctx.errors }, null, 1))
process.exit(failed.length ? 1 : 0)
