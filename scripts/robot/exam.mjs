/**
 * The round, and the paper at its end.
 *
 *   playRound(ctx)              PART=round: a round fourteen points short of full, practised to its end; the paper
 *                               offered, put off, quiet; begun one evening, finished the next day; the row it leaves,
 *                               the points that go on into the next round; 統計
 *   offered(ctx, day)           the day loop, at home: a paper that is ready is put off, begun or gone on with, as the
 *                               dice fall; before that, nothing is said of it
 *   playPaper(ctx, { stopAt })  the paper on the screen, from wherever it is, to its result — or until so many items
 *                               are answered and it is left by the ✕. → { answered, step }
 *   playResult(ctx, opened)     its result against the server's row and the sums made here, 訂正, and home
 *
 * Its words are answered by playWord (words.mjs). Its lesson questions by answerLesson (lesson.mjs → { right }, right
 * null: it cannot tell) and its listening by paperAnswer (listen.mjs: the item → the right option, -1), where those
 * modules have them; else from the lesson and word data (ctx.known(), follow.mjs). What nobody knows is the thumb's.
 *
 * What fails the run here: a paper offered before 250 points; one that comes back after it was put off; one that does
 * not go on at the item it was left at; a result that is not kept, or not what was answered; a next round that does
 * not begin with what was gained beside the paper.
 */
import { DAY, USER_ID, OLD_PAPERS, dayRow, dayOf } from './core.mjs'
import { playWord } from './words.mjs'
import * as lesson from './lesson.mjs'
import * as listen from './listen.mjs'
import { thumb, playOn } from './thumb.mjs'
import { measure } from './watch.mjs'
import { signIn, openDay, readHome, pointsAtHome, roundOnServer, sumOf, GOAL, OFFER } from './home.mjs'

const CARRY_MAX = 100; const ITEMS = 30
/** The unfinished paper on this device: { n, items, answers }, or null. */
export const paperNow = ctx => ctx.page.evaluate(uid => JSON.parse(localStorage.getItem(`ngsl.paper.${uid}`) || 'null'), USER_ID)
const step = ctx => ctx.page.evaluate(() => document.querySelector('[data-screen="exam"]')?.dataset.step || '')

export function init (ctx) {
  // meant: how this script answered, by item (null: it cannot tell whether that is right)
  ctx.paper = { taken: 0, half: 0, later: 0, meant: [], blind: 0, early: [] }
}

/** Answers the item on the screen. → true / false as it was meant, null when the content does not say what is right */
async function answerItem (ctx) {
  const { page, tap, chance, rand, paper } = ctx
  const kind = await page.evaluate(() => {
    const e = [...document.querySelectorAll('[data-screen="exam"] [data-q]')].at(-1)
    return e?.closest('[data-q="lesson"]') ? 'lesson' : e?.dataset.q || ''
  })
  await ctx.held()
  if (kind === 'word') { await playWord(ctx); return null }
  if (kind === 'lesson') { const a = await lesson.answerLesson?.(ctx); if (typeof a?.right === 'boolean') return a.right }
  const run = await paperNow(ctx); const it = run?.items[run.answers.length]
  let k = -1; let options = []
  if (kind === 'lesson' && it?.q?.options) {
    options = it.q.options
    const texts = ctx.known().asked.get(ctx.keyOf(it.q.q)); if (texts) { const hits = options.map((o, i) => (texts.has(String(o)) ? i : -1)).filter(i => i >= 0); if (hits.length === 1) k = hits[0] }
    await page.waitForTimeout(450)
  } else if (kind === 'listen' && it?.options) {
    options = it.options
    await page.waitForFunction(() => document.querySelector('[data-q="listen"] [data-opt]:not([disabled])'), null, { timeout: 8000 }).catch(() => {})
    const heard = ctx.keyOf((await ctx.heard(1))[0]?.text || '')
    k = listen.paperAnswer?.(it) ?? -1
    if (k < 0) k = options.findIndex(o => ctx.known().zhOf.get(heard)?.has(o))
    if (chance(0.1) && await tap('.plis__skip')) return false      // 跳過
  } else { await thumb(ctx); return null }
  const right = k >= 0 ? ctx.wantsRight() : null
  const others = options.map((o, i) => i).filter(i => i !== k)
  const i = right ? k : others[Math.floor(rand() * others.length)]
  await page.locator('[data-screen="exam"] [data-q]').last().locator('[data-opt], .gopt, .qopt, .opt').nth(i).click({ timeout: 2000 }).catch(e => { ctx.lastClickError = String(e.message).split('\n')[0] })
  if (right === null) paper.blind++
  return right
}

export async function playPaper (ctx, { stopAt = 0 } = {}) {
  const { page, check, shot, vis, routeNow, paper } = ctx
  if (await step(ctx) === 'intro') {
    await shot('paper-intro'); await measure(ctx)
    const said = (await page.locator('main').innerText()).replace(/\s+/g, '')
    check('the paper says what is in it and that it can be left', said.includes(`${ITEMS}題`) && /回來會接著寫|可以離開/.test(said), said.slice(0, 160))
    await ctx.held(); await page.locator('[data-next]').first().click(); await page.waitForTimeout(400)
  }
  const kinds = new Set(); let stuck = 0; let answered = 0
  for (let guard = 0; guard < 400 && await step(ctx) === 'run'; guard++) {
    const run = await paperNow(ctx); if (!run) break
    const n = answered = run.answers.length
    if (stopAt && n >= stopAt) break
    const kind = await page.evaluate(() => [...document.querySelectorAll('[data-screen="exam"] [data-q]')].at(-1)?.dataset.q || '')
    if (!kinds.has(kind)) { kinds.add(kind); await page.waitForTimeout(250); await shot(`paper-${kind}`) }
    const head = (await page.locator('.shead__count').first().innerText().catch(() => '')).replace(/\s/g, '')
    if (head && head !== `${n + 1}/${run.items.length}`) check('the paper\'s header counts the item on the screen', false, `item ${n + 1}: "${head}"`)
    const meant = await answerItem(ctx)
    const moved = await page.waitForFunction(([uid, n]) => { const r = JSON.parse(localStorage.getItem(`ngsl.paper.${uid}`) || 'null'); return !r || r.answers.length > n }, [USER_ID, n], { timeout: 2500 }).then(() => true).catch(() => false)
    if (moved) { paper.meant[n] = meant; answered = n + 1; stuck = 0; await measure(ctx) } else if (++stuck > 6) { check(`the paper: item ${n + 1} (${kind}) can be answered`, false, `${JSON.stringify(run.items[n]).slice(0, 200)} — last press: ${ctx.lastClickError || 'went through'}`); await shot('stuck-paper'); break }
    if (await vis('.as')) check('nothing is marked before the paper is finished', false, `item ${n + 1} shows an answer sheet`)
  }
  await page.waitForTimeout(500)
  if (await step(ctx) === 'run' && stopAt) { await ctx.goHome(); check('the paper can be left by its ✕', await routeNow() === '/', await routeNow()) }
  return { answered, step: await step(ctx) }
}

/** The result, against what the server holds and what was answered. `before`: the run as it was before its last items. */
export async function playResult (ctx) {
  const { page, check, shot, tap, db, paper } = ctx
  check('the paper ends on its result', await step(ctx) === 'result', await step(ctx))
  await shot('paper-result'); await measure(ctx)
  await page.waitForTimeout(1300); await ctx.quiet(4000)
  const row = [...(db.user_settings[0].payload.rounds || [])].sort((a, b) => (a.id < b.id ? -1 : 1)).at(-1)
  const said = (await page.locator('main').innerText()).replace(/\s+/g, ' ')
  check('the result is in settings.rounds on the server', row?.n >= 1 && row.goal === GOAL && row.day === dayOf(ctx.now()), JSON.stringify(row))
  if (!(row?.n >= 1)) return null
  const pairs = Object.values(row.s); const right = pairs.reduce((a, p) => a + p[0], 0); const total = pairs.reduce((a, p) => a + p[1], 0)
  check('its marks are the answers\'', row.pct === Math.round(right / total * 100) && total <= ITEMS && total >= ITEMS - 4 && said.includes(`${row.pct}`), `${row.pct} for ${JSON.stringify(row.s)}: ${said.slice(0, 60)}`)
  const at = { lessons: [18, 26], listen: [26, 30] }
  for (const [key, [from, to]] of Object.entries(at)) {
    const mine = paper.meant.slice(from, to)
    if (row.s[key] && mine.length === to - from && mine.every(m => m !== null && m !== undefined)) check(`the paper's ${key} are marked as they were answered`, row.s[key][0] === mine.filter(Boolean).length, `${mine.filter(Boolean).length} meant right, marked ${row.s[key].join('/')}`)
  }
  // what the round had without the paper: the points of its days, less the paper's own right answers
  const opened = roundOnServer(ctx, { without: row.id }).points - right
  const today = sumOf(db.daily_log.find(r => r.day === row.day))
  check('the next round begins with what was gained beyond 250 beside the paper', row.carry === Math.min(CARRY_MAX, Math.max(0, opened - GOAL)) && row.p0 === today, `carry ${row.carry}, p0 ${row.p0}; the days give ${opened} beside the paper, ${today} today`)
  // 訂正: at most eight, one at a time, each with its one line and what follows it
  const button = (await page.locator('[data-next]').first().innerText().catch(() => '')).trim()
  const missed = Math.min(8, total - right)
  check('訂正 offers what was missed, eight at most', missed ? button.replace(/\s/g, '') === `訂正${missed}題` : !/訂正/.test(button), `"${button}", ${total - right} missed`)
  let fixed = 0
  if (missed) {
    await ctx.held(); await tap('[data-next]'); await page.waitForTimeout(400); await shot('paper-fix')
    let last = ''
    for (let i = 0; i < 80 && await step(ctx) === 'fix'; i++) {
      const head = await page.locator('.shead__count').first().innerText().catch(() => '')
      if (head !== last) { last = head; fixed++; await measure(ctx) }
      await ctx.held()
      if (!(await ctx.playFollow()) && !(await tap('[data-next]'))) await page.waitForTimeout(200)
      await page.waitForTimeout(150)
    }
    check('訂正 goes through all of them', await step(ctx) === 'end' && fixed === missed, `${fixed} of ${missed}, then ${await step(ctx)}`)
  } else if (await ctx.vis('[data-next]')) { await ctx.held(); await tap('[data-next]'); await page.waitForTimeout(400) }
  if (await step(ctx) === 'end') { await shot('paper-end'); await measure(ctx); await ctx.held(); await tap('[data-next]') }
  await ctx.gone('/exam', 1500); await ctx.goHome()
  paper.taken++; paper.meant = []
  const h = await readHome(ctx)
  check('home: the next round, an ordinary day, no paper', h.round === row.n + 1 && !h.exam && !OFFER.test(h.card), h.card)
  return row
}

/* ---------------- on an ordinary day ---------------- */
export async function offered (ctx, { tag }) {
  const { check, shot, tap, chance, paper, page } = ctx
  const s = await ctx.state(); const h = await readHome(ctx)
  const full = s.round.points >= GOAL
  if (!full && !s.round.open) { if (h.exam || h.later) check(`${tag}: no paper before the round is full`, false, `${s.round.points} points: ${h.card}`); return }
  if (!s.round.later || s.round.open) {
    check(`${tag}: the round is full: the paper is offered${s.round.open ? ' again, where it was left' : ', and can be put off'}`, !!h.exam && (s.round.open ? h.card.includes(`寫到第 ${s.round.open.done} 題`) : !!h.later), h.card)
    if (!s.round.open && chance(0.4)) {
      paper.later++
      await tap('[data-act="exam-later"]'); await page.waitForTimeout(300)
      const now = await readHome(ctx)
      check(`${tag}: put off, the day is as always, with one quiet line`, !now.later && now.card.includes('考卷隨時可以寫') && (!!now.start || s.allDone), now.card)
      return
    }
  } else if (!chance(0.25)) return
  await shot('home-paper')
  await tap('[data-act="exam"]'); await ctx.gone('/')
  const half = chance(0.4) && !s.round.open
  const r = await playPaper(ctx, { stopAt: half ? 10 + Math.floor(ctx.rand() * 10) : 0 })
  if (half) paper.half++
  else if (r.step) await playResult(ctx)
}

/* ---------------- PART=round ---------------- */
export async function playRound (ctx) {
  const { check, shot, tap, page, db, START, URL0, routeNow } = ctx
  const day = k => dayOf(START.getTime() + k * DAY); const date = k => new Date(START.getTime() + k * DAY)
  // two days of the round behind them: 122 + 114 = 236 points, by words, lessons and the rest
  db.daily_log = [
    dayRow(day(-3), { review_count: 20, correct_count: 22, total_count: 28, seconds: 1500 }),
    dayRow(day(-2), { new_count: 6, review_count: 72, correct_count: 80, total_count: 104, grammar_correct: 12, grammar_total: 14, article_correct: 30, article_total: 36, seconds: 1800 }),
    dayRow(day(-1), { new_count: 6, review_count: 70, correct_count: 78, total_count: 100, grammar_correct: 9, grammar_total: 12, article_correct: 27, article_total: 33, seconds: 1700 })
  ]
  db.user_settings[0].payload.rounds = [{ id: `${day(-3)}T000000`, n: 0, day: day(-3), p0: 22, carry: 0 }]
  await signIn(ctx, START)
  // (這次改了什麼, read and put away: coachNote in home.mjs looks at it)
  if (await tap('[data-act="news-done"]')) await page.waitForTimeout(300)
  let h = await pointsAtHome(ctx, 'the round so far')
  const left = h.card.match(/再 ?(\d+) ?分/)?.[1]
  check('236 points: no paper is offered, and what is still missing is right where it is said', h.points === 236 && !h.exam && !h.later && !OFFER.test(h.card) && (!left || left === '14'), h.card)

  // practised until it is full, station after station
  const full = async () => (await ctx.state()).round.points >= GOAL
  for (const st of (await ctx.state()).stations) {
    if (await full() || st.state === 'empty') continue
    const route = await ctx.openStation(st.key)
    await playOn(ctx, { route, station: st.key, label: `to 250, ${st.type || st.key}`, until: full })
    await ctx.goHome()
    if (!(await full())) { h = await readHome(ctx); if (h.exam || h.later) check('… nor just before 250', false, h.card) }
  }
  h = await pointsAtHome(ctx, 'the round full')
  check('250 points: the paper is offered, with a way to put it off', h.points >= GOAL && /考卷準備好了/.test(h.card) && !!h.exam && !!h.later && !h.start, h.card)
  await shot('round-offered')
  await tap('[data-act="exam-later"]'); await page.waitForTimeout(400)
  const quiet = async when => { const q = await readHome(ctx); check(`put off: ${when}, one quiet line and the day as always`, !q.later && !!q.start && q.card.includes('考卷隨時可以寫') && !/考卷準備好了/.test(q.card), q.card) }
  await quiet('at once'); await shot('round-later')
  await page.waitForTimeout(1200); await ctx.reload(); await quiet('after a reload')
  await openDay(ctx, date(1)); await quiet('the next day')

  // more points on top of the 250, then half of the paper in the evening
  await practise(ctx, 'review', 8)
  await ctx.setClock(new Date(date(1).getTime() + 12 * 3600_000)); await page.waitForTimeout(300)
  await ctx.goHome()
  await tap('[data-act="exam"]'); await ctx.gone('/')
  check('taken later: the quiet line opens it', await routeNow() === '/exam' && await step(ctx) === 'intro', `${await routeNow()} ${await step(ctx)}`)
  const first = await playPaper(ctx, { stopAt: 15 })
  const kept = await paperNow(ctx)
  check('fifteen items one evening, thirty in all: 18 words, 8 lesson questions, 4 to listen to', first.answered === 15 && kept?.items.length === ITEMS && ['words', 'lessons', 'listen'].map(k => kept.items.filter(i => i.section === k).length).join() === '18,8,4', `${first.answered} of ${kept?.items.length}: ${['words', 'lessons', 'listen'].map(k => kept?.items.filter(i => i.section === k).length).join('/')}`)
  const due = (await ctx.state()).reviewDay.due
  check('no word of the day\'s review is on it', kept.items.filter(i => i.type === 'word').every(i => !due.includes(i.id)))
  h = await readHome(ctx)
  check('left half-way: home says where, and offers to go on', h.card.includes('寫到第 15 題') && h.exam.startsWith('接著寫') && !h.later, h.card)
  await shot('round-half')
  await openDay(ctx, date(2))
  h = await readHome(ctx)
  check('… the next day too', h.card.includes('寫到第 15 題') && h.exam.startsWith('接著寫'), h.card)
  await tap('[data-act="exam"]'); await ctx.gone('/')
  const again = await paperNow(ctx)
  check('… and it is the same paper, at the sixteenth item', await step(ctx) === 'run' && again?.answers.length === 15 && JSON.stringify(again.items) === JSON.stringify(kept.items), `${await step(ctx)}, ${again?.answers.length} answered`)
  await playPaper(ctx)
  const row = await playResult(ctx)
  if (!row) return
  check('it was the first round\'s', row.n === 1, JSON.stringify(row))
  await shot('round-two')
  h = await pointsAtHome(ctx, 'the second round begins')
  check('… and the second begins with the carry', h.round === 2 && h.points === row.carry, `${h.card}; carry ${row.carry}`)

  // the closed paper, 統計, and practice again
  await page.goto(URL0 + '#/exam'); await page.waitForTimeout(500)
  const closed = (await page.locator('main').innerText()).replace(/\s/g, '')
  check('/exam now: how far the round is, and the last paper', closed.includes(`再${GOAL - row.carry}分`) && closed.includes('第1輪') && closed.includes(`${row.pct}分`), closed.slice(0, 160))
  await shot('round-closed')
  await page.goto(URL0 + '#/stats'); await page.waitForTimeout(700)
  const stats = (await page.locator('main').innerText()).replace(/\s+/g, ' ')
  check('統計 has the round, and still the weekly papers of v8', /第 1 輪/.test(stats) && stats.includes(`${row.pct} 分`) && OLD_PAPERS.every(p => stats.includes(`${Number(p.day.slice(5, 7))}/${Number(p.day.slice(8))} 週考 ${p.pct} 分`)), stats.slice(0, 320))
  await shot('round-stats'); await ctx.fullShot('round-stats')
  await ctx.goHome()
  await openDay(ctx, date(3))
  await practise(ctx, 'review', 5)
  h = await pointsAtHome(ctx, 'the second round, a day on')
  check('… and grows by the answers of the next day', h.round === 2 && h.points === row.carry + sumOf(db.daily_log.find(r => r.day === day(3))) && !h.exam, `${h.points}: carry ${row.carry} + ${sumOf(db.daily_log.find(r => r.day === day(3)))}`)
}

/** So many more points in a station (or its end), then home. */
async function practise (ctx, key, points) {
  const from = (await ctx.state()).points
  const route = await ctx.openStation(key)
  await playOn(ctx, { route, station: key, label: `practice, ${key}`, until: async () => (await ctx.state()).points >= from + points })
  await ctx.goHome()
}
