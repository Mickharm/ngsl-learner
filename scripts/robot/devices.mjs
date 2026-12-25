/**
 * What only shows with two devices, or two versions of the app, on one learner's data.
 *
 *   twoDevices(ctx)   PART=two: a paper finished without a connection on the phone, a lesson and a clip on the
 *                     tablet, both online again: one learner. Then a tab still running v8 saves an old copy of the
 *                     settings over it all, and the next start of v9 puts it right
 *   updated(ctx, late)   PART=update: a day begun in v8, the page loaded again as v9 in the middle of the review, with
 *                     answers of v8 still waiting to be sent: what was done stays done, nothing is asked twice, and the
 *                     day can be finished. PART=update2: the same after v8's lesson of the day
 *
 * Both need a build of v8 (V8=folder; /tmp/ngsl-v8-base). A second device is openDevice() of core.mjs: a ctx of its
 * own, on which every function of the robot works.
 */
import { openDevice, dayRow, dayOf, DAY } from './core.mjs'
import { playOn } from './thumb.mjs'
import { playPaper } from './exam.mjs'
import { signIn, openDay, readHome, roundOnServer, sumOf, dueType } from './home.mjs'

const payload = ctx => ctx.db.user_settings[0].payload
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b))
const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v)
/** What must be the same on every device. (`rounds` by id: which device wrote a row does not matter) */
const shared = s => ({ rounds: [...(s.rounds || [])].sort((a, b) => (a.id < b.id ? -1 : 1)), turns: { lesson: s.turns?.lesson || 0, read: s.turns?.read || 0 }, lv: s.listen?.lv, seen: s.listen?.seen || {}, log: s.listen?.log || [] })
const short = x => JSON.stringify({ ...x, rounds: x.rounds.map(r => `${r.id} n${r.n} ${r.pct ?? ''} carry ${r.carry}`) })

/* ---------------- PART=two ---------------- */
export async function twoDevices (ctx) {
  const { check, db, START, opt } = ctx
  const day = k => dayOf(START.getTime() + k * DAY)
  // a round that is full: 22 + 260
  db.daily_log = [
    dayRow(day(-3), { review_count: 20, correct_count: 22, total_count: 28, seconds: 1500 }),
    dayRow(day(-2), { review_count: 90, correct_count: 98, total_count: 120, grammar_correct: 12, grammar_total: 14, article_correct: 30, article_total: 36, seconds: 1800 }),
    dayRow(day(-1), { review_count: 80, correct_count: 84, total_count: 100, grammar_correct: 9, grammar_total: 12, article_correct: 27, article_total: 33, seconds: 1700 })
  ]
  payload(ctx).rounds = [{ id: `${day(-3)}T000000`, n: 0, day: day(-3), p0: 22, carry: 0 }]

  // a tab of v8, open since before the update
  const old = await openDevice(ctx, { name: 'v8 tab', dist: opt.v8, old: true })
  await signIn(old, START)
  check('the build of v8 is one', (await old.state()).v === 8, opt.v8)
  // (where a switch is changed — and where v8 has no clock running: see the end)
  await old.page.goto(old.URL0 + '#/settings')
  const tablet = await openDevice(ctx, { name: 'tablet' })
  await signIn(ctx, START); await signIn(tablet, START)

  // the phone, without a connection: the whole paper
  await ctx.offline()
  let h = await readHome(ctx)
  check('phone, offline: the paper is offered', !!h.exam, h.card)
  await ctx.tap('[data-act="exam"]'); await ctx.gone('/')
  const end = await playPaper(ctx)
  check('phone, offline: the paper can be written to its result', end.step === 'result', JSON.stringify(end))
  await ctx.shot('two-paper-offline')
  await ctx.page.waitForTimeout(1300)
  const mine = await ctx.state()
  const row = mine.rounds.find(r => r.n === 1)
  check('phone, offline: … and it is kept there; the server knows nothing of it', !!row && !payload(ctx).rounds.some(r => r.n === 1), `phone ${JSON.stringify(row)}, server ${JSON.stringify(payload(ctx).rounds)}`)
  if (!row) return
  await ctx.goHome()

  // the tablet meanwhile, online: the day's lesson and its clip
  const first = await tablet.state()
  for (const key of ['lesson', 'listen']) {
    const st = first.stations.find(x => x.key === key)
    const route = await tablet.openStation(key)
    await playOn(tablet, { route, station: key, label: `tablet ${st.type || key}` })
    await tablet.goHome()
  }
  let t = await tablet.state()
  if (!Object.keys(t.listen?.seen || {}).length) {
    // (the clips are W4's: until their station is there, what it will write is written by hand)
    console.log('  no clip was heard in the listening station (is it built yet?): settings.listen is written by hand')
    await tablet.call(({ settings }) => settings.set({ listen: { lv: 2, at: Date.now(), log: [1, 1, 1, 1], seen: { k101: 20790, k102: 20790 } } }))
  }
  await tablet.page.waitForTimeout(1300); await tablet.quiet()
  t = await tablet.state()
  // (a clip of the paper has been heard as well)
  const heard = { ...mine.listen?.seen, ...t.listen?.seen }
  check('tablet: the lesson and the listening are done, its turn has moved, the clip is noted', t.turns?.lesson === dueType('lesson', 0).at + 1 && Object.keys(t.listen?.seen || {}).length > 0, `${JSON.stringify(t.turns)} ${JSON.stringify(t.listen)}`)
  check('… and all of it is on the server', payload(ctx).turns?.lesson === t.turns?.lesson && same(payload(ctx).listen, t.listen), JSON.stringify(payload(ctx).listen))

  // the phone is online again; both are opened anew
  await ctx.offline(false); await ctx.page.waitForTimeout(3500); await ctx.quiet()
  const alike = async when => {
    const [a, b] = [await ctx.state(), await tablet.state()]
    const all = { phone: shared(a), tablet: shared(b), server: shared(payload(ctx)) }
    check(`${when}: papers, turns, listening level and clips heard are the same on both and on the server`, same(all.phone, all.tablet) && same(all.phone, all.server) && all.phone.rounds.some(r => r.id === row.id) && all.phone.turns.lesson === t.turns.lesson && same(all.phone.seen, heard), Object.entries(all).map(([k, v]) => `${k} ${short(v)}`).join(' ‖ '))
    const mine = roundOnServer(ctx)
    check(`${when}: the same round and points on both, the sum of the server's days`, a.round.n === 2 && b.round.n === 2 && a.round.points === mine.points && b.round.points === mine.points, `phone ${a.round.n}: ${a.round.points}, tablet ${b.round.n}: ${b.round.points}, server ${mine.n}: ${mine.points}`)
  }
  await ctx.reload(); await tablet.reload(); await ctx.page.waitForTimeout(1500); await ctx.reload(); await tablet.reload(); await ctx.page.waitForTimeout(1200)
  await alike('both online and loaded again')
  const today = db.daily_log.find(r => r.day === day(0)); const log = db.review_log.filter(r => dayOf(r.reviewed_at) === day(0))
  check('the day\'s row holds the answers of both', today.grammar_total > 0 && today.total_count === log.length && log.length >= 14, `${JSON.stringify(today)}; ${log.length} reviews logged`)
  await ctx.shot('two-phone'); await tablet.shot('two-tablet')

  // the old tab saves a switch: v8 writes the whole row, as it was when the tab was opened
  await old.call(({ settings }) => settings.set({ newPerDay: 7 }))
  await old.page.waitForTimeout(1300); await old.quiet()
  const lost = shared(payload(ctx))
  check('(v8 writes its own old copy of the settings over the row: without this the rest proves nothing)', payload(ctx).newPerDay === 7 && !lost.rounds.some(r => r.n === 1) && !lost.turns.lesson, short(lost))
  await ctx.reload(); await ctx.page.waitForTimeout(1800); await ctx.quiet()
  await tablet.reload(); await ctx.page.waitForTimeout(1500); await ctx.quiet()
  await alike('after a tab of v8 has saved its old copy and v9 has started again')
  check('… and the switch it changed is changed', (await ctx.call(({ settings }) => settings.state.newPerDay)) === 7 && payload(ctx).newPerDay === 7, JSON.stringify(payload(ctx).newPerDay))
  h = await readHome(ctx)
  check('home says the same as ever: round 2', h.round === 2 && h.points === roundOnServer(ctx).points, h.card)

  // its home screen has a clock running, and v8 writes the day's row whole with every ten seconds of it: its own counts
  const had = sumOf(db.daily_log.find(r => r.day === day(0)))
  await old.page.goto(old.URL0 + '#/'); await old.page.waitForTimeout(12_500); await old.quiet()
  await old.page.goto(old.URL0 + '#/settings')
  const under = sumOf(db.daily_log.find(r => r.day === day(0)))
  await ctx.call(({ session }) => session.addRight(1, 1)); await ctx.page.waitForTimeout(1500); await ctx.quiet()
  await ctx.reload(); await tablet.reload(); await ctx.page.waitForTimeout(1200)
  const [a, b] = [await ctx.state(), await tablet.state()]
  check('a tab of v8 left open on its home screen does not take the day\'s points away', under < had && a.points === had + 1 && b.points === had + 1, `${had} points; v8's clock wrote a row of ${under}; one more answer on the phone, and it has ${a.points}, the tablet ${b.points}`)
  await old.drain(true); await tablet.drain(true)
}

/* ---------------- PART=update ---------------- */
/** v8's day from its first period on, until `enough`. By the thumb alone: the stations' players know v9's screens. */
async function beginOld (dev, enough) {
  for (let i = 0; i < 20; i++) {
    const s = await dev.state(); const route = await dev.routeNow()
    if (enough(s)) return s
    if (route === '/') { if (!(await dev.tap('.now__go'))) break; await dev.page.waitForTimeout(450); continue }
    if (await playOn(dev, { route, station: '', label: `v8${route.replace('/', '-')}`, until: async () => enough(await dev.state()) }) === 'stuck') break
  }
  dev.check('v8 is played as far as it is meant to be', false, `at ${await dev.routeNow()}`)
  return dev.state()
}
const STATION = { review: 'review', learn: 'learn', listen: 'listen', grammar: 'lesson', essentials: 'lesson', parts: 'lesson', series: 'read', read: 'read', write: 'read' }

export async function updated (ctx, late = false) {
  const { opt, START } = ctx
  // early: 盤點 is played, and the last three answers of v8 are given without a connection: they wait in its queue
  // when v9 starts. Late: 盤點 is ticked, everything after it played
  const { name, unsent, enough } = late
    ? { name: 'after the lesson', unsent: 0, enough: s => s.done.grammar || s.done.essentials }
    : { name: 'in mid-review', unsent: 3, enough: (s, first) => s.done.stock && first.reviewIds.length - s.reviewIds.length >= 5 }
  let build = opt.v8
  const dev = await openDevice(ctx, { name, dist: () => build, old: true })
  const { page } = dev; const db = () => ctx.db
  await signIn(dev, START)
  const first = await dev.state()
  dev.check('the day begins in v8', first.v === 8, opt.v8)
  if (late) await dev.call(({ session }) => session.markDone('stock'))
  const was = await beginOld(dev, s => enough(s, first))
  await page.waitForTimeout(1500); await dev.quiet()
  if (unsent) { await dev.offline(); await beginOld(dev, s => s.today.total_count >= was.today.total_count + unsent) }
  const old = await dev.state()
  const did = Object.keys(old.done).filter(k => old.done[k])
  const day = dayOf(dev.now()); const row = () => db().daily_log.find(r => r.day === day); const log = () => db().review_log.filter(r => dayOf(r.reviewed_at) === day)
  // (盤點 counts as one answer in the day's row and leaves nothing in the log)
  const stock = old.done.stock && !late ? 1 : 0
  console.log(`  ${name}: v8 left with ${did.join(', ')} done, ${old.today.total_count} answers, ${old.today.seconds} s; at ${await dev.routeNow()}; ${log().length} reviews on the server`)
  dev.check(`(${unsent || 'no'} answers of v8 wait to be sent: without them the rest proves less)`, old.today.total_count - stock - log().length === unsent, `${old.today.total_count} answers, ${stock} of them for 盤點, ${log().length} on the server`)

  build = opt.dist || 'dist'
  // (connected again only as v9 starts: v8 has no moment to send what waits)
  dev.isOffline = false; dev.onlineAt = Date.now(); await page.evaluate(() => localStorage.setItem('robot.offline', '0'))
  await dev.drain(true); dev.old = false
  await dev.reload(); await page.waitForTimeout(2500); await dev.quiet()
  const s = await dev.state()
  dev.check('… and goes on in v9', s.v === 9, JSON.stringify(s).slice(0, 80))
  if (s.v !== 9) return
  await dev.shot(`update-${unsent ? 1 : 2}`)
  const state = key => s.stations.find(x => x.key === key).state
  const want = {}; for (const k of did) if (STATION[k]) want[STATION[k]] = true
  dev.check('what was done in v8 is done, and nothing else is', s.stations.every(x => (x.state === 'done') === !!want[x.key] || (x.state === 'empty' && !want[x.key])), `v8: ${did.join(', ')}; v9: ${s.stations.map(x => `${x.key} ${x.state}`).join(', ')}`)
  dev.check('every answer given in v8 is on the server, and counted once', row()?.total_count === old.today.total_count && log().length === old.today.total_count - stock, `v8 counted ${old.today.total_count}${stock ? ', one of them for 盤點' : ''}; the row ${row()?.total_count}, the log ${log().length}`)
  dev.check('its time is kept', (row()?.seconds || 0) >= old.today.seconds && (s.day.seconds || 0) >= old.seconds, `${old.seconds} s → day ${s.day.seconds}, row ${row()?.seconds}`)
  const asked = new Set(log().map(r => r.word_id))
  dev.check('no word reviewed in v8 is asked again', s.reviewTodo.due.every(id => !asked.has(id)) && (s.reviewDay.due.length > 0 || state('review') === 'done'), `${s.reviewTodo.due.filter(id => asked.has(id)).map(id => ctx.dict.headOf.get(id)).join(', ')}; ${s.reviewTodo.due.length} left`)
  if (old.done.stock) dev.check('the old pile was asked today: no warm-up on top of it', !s.reviewDay.warm.length, `${s.reviewDay.warm.length} words`)
  if (old.newIds?.length) dev.check('the day\'s new words are the ones it had begun with', same(s.newIds, old.newIds), `${JSON.stringify(old.newIds)} → ${JSON.stringify(s.newIds)}`)
  dev.check('the round starts at zero, today\'s answers of v8 not in it', s.round.n === 1 && s.round.points === 0 && s.points === sumOf(row()), `${s.round.points}; today ${s.points}`)
  dev.check('a lesson done in v8 does not move the turns of v9', !(s.turns?.lesson) && !(s.turns?.read), JSON.stringify(s.turns))
  await dev.goHome(); await page.waitForTimeout(500)
  const h = await readHome(dev)
  dev.check('home: round 1 at 0, the stations as they are', h.round === 1 && h.points === 0 && h.rows.length === 5, `${h.card}; ${h.rows.map(r => `${r.key} ${r.state}`).join(', ')}`)
  await dev.shot(`update-home-${unsent ? 1 : 2}`)

  // the rest of the day in v9
  for (const st of s.stations) {
    if (!['todo', 'part'].includes((await dev.state()).stations.find(x => x.key === st.key).state)) continue
    const route = await dev.openStation(st.key)
    await playOn(dev, { route, station: st.key, label: `${name}, ${st.type || st.key}` })
    await dev.goHome()
  }
  await page.waitForTimeout(1500); await dev.quiet()
  const end = await dev.state()
  dev.check('the day can be finished', end.allDone, end.stations.map(x => `${x.key} ${x.state}`).join(', '))
  const times = new Map(); for (const r of log()) times.set(r.word_id, (times.get(r.word_id) || 0) + 1)
  const twice = [...times].filter(([id, n]) => n > 1 && !(end.newIds || []).includes(id)).map(([id, n]) => `${ctx.dict.headOf.get(id)} ${n}×`)
  dev.check('no word was graded twice in the day, in v8 and v9 together', !twice.length, twice.slice(0, 8).join(', '))
  dev.check('the day\'s row counts what the log holds', row().total_count === log().length + stock, `${row().total_count}, ${log().length}`)
  // the next morning is one of v9
  await openDay(dev, new Date(START.getTime() + DAY))
  const next = await dev.state()
  const types = { lesson: dueType('lesson', want.lesson ? 0 : dueType('lesson', 0).at + 1).type, read: dueType('read', want.read ? 0 : dueType('read', 0).at + 1).type }
  dev.check('the next day has its five stations, the types in turn', next.stations.every(x => x.state === 'todo' || x.state === 'empty') && next.types.lesson.type === types.lesson && next.types.read.type === types.read, `${next.stations.map(x => `${x.type || x.key} ${x.state}`).join(', ')}, meant ${JSON.stringify(types)}`)
  await dev.drain(true)
}
