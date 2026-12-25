/**
 * Around the stations: signing in, the home screen and what it says, 今天到這裡, 本期觀察 (the coach's note), the
 * other pages.
 *
 *   signIn(ctx, date)     the app's first opening, on `date`, and the learner chosen and signed in
 *   coachNote(ctx)        the two days before the run and its first morning: the note's table missing, then
 *                         empty for this learner, then the note on the home screen and opened; 這次改了什麼, read
 *   openDay(ctx, date)    the next morning: the clock moves on with the app open, then the page is loaded again
 *   readHome(ctx)         what the home screen says, read off it
 *   pointsAtHome(ctx, when)   the round's points on it are the sum of the server's rows
 *   endOfDay(ctx, day)    今天到這裡, looked at, and back
 *   aroundTheDay(ctx)     every page that is not a station, looked at once; the notebook's drills
 *   sumOf(row) roundOnServer(ctx)   points worked out from the server's rows, not by the app's own functions
 *
 * For the day loop (README.md, "a station's module"): morning, evening, finish.
 *
 * What fails the run here: a day that is not five open stations; a lesson or text out of turn, or a turn that
 * moved although it was not finished; a review longer after days away; any word about days missed; points that
 * are not the sum of the days; a word graded twice in one day.
 */
import { join } from 'node:path'
import { DAY, USER_ID, LEARNERS, tagOf, dayOf } from './core.mjs'
import { NOT_BUILT } from '../../src/lib/day.js'
import { playWord } from './words.mjs'

/** The two days before the run's first, played for 本期觀察 only. */
export const PRE = 2
/** The points of a full round. */
export const GOAL = 250
/** The home card offers the paper, or says that it waits. (That a full round has one may be said at any time.) */
export const OFFER = /考卷準備好了|考卷隨時可以寫|寫到第/
const OTHER_ID = '99999999-8888-7777-6666-555555555555'
const COACH_NOTE = {
  title: '這兩週：複習穩了，拼字要再慢一點',
  body: '這兩週你幾乎每天都有來，複習答對的比例也慢慢往上走。看句子選意思這一類，已經很少需要用猜的。\n\n' +
    '要留意的是拼字：常常差一兩個字母，尤其是字尾。答錯的字，先把正確的拼法看完，再按下一題。\n\n' +
    '接下來兩週的重點：\n・拼字題先在心裡唸一次再拼\n・聽力題聽完整句再選\n・新字的例句，跟著唸一遍'
}

/** The learner's cards are in (this device's copy, or the server's). */
export const cardsLoaded = ctx => ctx.page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('progress')?.loaded, null, { timeout: 8000 }).catch(() => {})

export async function signIn (ctx, date) {
  const { page, check, shot, vis, routeNow, URL0, me } = ctx
  ctx.dayLabel = tagOf(date)   // the first read of coach_notes is made by the first look at home, after signing in
  await ctx.startClock(date)
  await page.goto(URL0 + '#/login', { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await shot('login')
  {
    const names = await page.locator('.book .book__name').allTextContents()
    check('the login screen offers the three learners (v7.0.1: 玟廷 is back)', names.join() === LEARNERS.map(l => l.name).join(), names.join(' | '))
    // every name has a portrait (v8: the avatar picture, loaded, at 1.5 pt per art pixel)
    const drawn = await page.evaluate(() => [...document.querySelectorAll('.book .face img')].map(i => (i.complete && i.naturalWidth === 29 ? Math.round(i.getBoundingClientRect().width * 10) / 10 : 0)))
    check('each learner has a portrait', drawn.length === 3 && drawn.every(w => w === 43.5), drawn.join(','))
  }
  await page.locator('.book').nth(LEARNERS.indexOf(me)).click()
  await page.waitForTimeout(200)
  await shot('login-password')
  check('only 玟廷 is offered the first-use sign-up link', (await vis('button:has-text("第一次使用")')) === (me.name === '玟廷'))
  await page.locator('#pw').fill('correct-horse')
  await page.evaluate(id => localStorage.setItem(`ngsl.placed.${id}`, '1'), USER_ID)
  await page.locator('form .btn--primary').click()
  await page.waitForFunction(() => location.hash === '#/' || location.hash === '#/setup', null, { timeout: 8000 }).catch(() => {})
  if ((await routeNow()) !== '/') await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
  await cardsLoaded(ctx)
  await ctx.booted()
  await page.waitForTimeout(900)
}

/** The clock moves on to `date` with the app open, then the page is loaded again: the next morning. */
export async function openDay (ctx, date) {
  const { page, quiet, setClock, URL0 } = ctx
  ctx.dayLabel = tagOf(date)
  await setClock(date)
  await settleCoach(ctx)
  await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
  await quiet(5000)
  await page.reload({ waitUntil: 'networkidle' })
  await cardsLoaded(ctx)
  await ctx.booted()
  await page.waitForTimeout(500)
}

/* ---------------- v7.5: the coach's note (本期觀察) ---------------- */
const coachReadsOn = (ctx, tag) => ctx.coach.reads.filter(r => r.day === tag).length
/** Wait for today's read to be made and kept (an answer: a note, none, or no table), then look at the home screen. */
async function coachHome (ctx) {
  const { page } = ctx
  await page.waitForFunction(() => !!document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('session')?.phase?.coach, null, { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(300)
  return page.evaluate(() => ({ card: !!document.querySelector('.coach__card'), kept: !!document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('session').phase.coach, route: location.hash }))
}
/**
 * The clock has just moved to a new day with the home screen open: the app begins that day's read at once. Let it
 * be kept before the robot reloads the page — a reload in the middle of a read only reads again (a learner who
 * reloads at that instant costs one more request; it is the robot's reload that is not a learner's).
 */
const settleCoach = ctx => ctx.page.waitForFunction(() => {
  const s = document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('session')
  if (!s || !document.querySelector('.home')) return true   // not on the home screen: no read under way
  s.rollIfNewDay(); return !!s.phase.coach
}, null, { timeout: 3000 }).catch(() => {})
async function coachDay (ctx, date) {
  const { page, setClock, URL0 } = ctx
  ctx.dayLabel = tagOf(date)
  await setClock(date)
  await settleCoach(ctx)
  await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
  await page.reload({ waitUntil: 'networkidle' })
  await cardsLoaded(ctx)
}

/** The two days before the run and its first morning. */
export async function coachNote (ctx) {
  const { opt, page, coach, check, shot, vis, tap, routeNow, errors, consoleAll, URL0, START } = ctx
  // Day −2: the app is updated, the SQL is not pasted yet. The read is answered 404 "relation does not exist".
  const tag = tagOf(new Date(START.getTime() - 2 * DAY))
  ctx.dayLabel = tag
  const h = await coachHome(ctx)
  // no console error at all (beyond the browser's own line for a 404 response), and nothing said about coach_notes
  const aboutIt = consoleAll.filter(m => /coach/i.test(m.text + ' ' + m.url) && !/Failed to load resource: the server responded with a status of 404/.test(m.text))
  check(`${tag} 本期觀察: with the table missing (404, relation does not exist) the card is hidden and there are no console errors`, coach.reads.length === 1 && h.kept && !h.card && errors.length === 0 && aboutIt.length === 0, `reads ${coach.reads.length}, kept ${h.kept}, card ${h.card}, errors ${JSON.stringify([...errors, ...aboutIt.map(m => m.text)].slice(0, 3))}`)
  await page.goto(URL0 + '#/me'); await page.waitForTimeout(250); await page.goto(URL0 + '#/'); await page.waitForTimeout(500)
  check(`${tag} 本期觀察: … and the home screen looked at again the same day does not ask again`, coachReadsOn(ctx, tag) === 1 && !(await vis('.coach__card')), `reads today ${coachReadsOn(ctx, tag)}`)

  // That evening the SQL is pasted. The table holds another learner's note and a draft of this learner's (hidden).
  coach.table = true
  coach.rows.push(
    { id: 1, user_id: OTHER_ID, period: '2026-12-02', title: '別人的觀察（不該出現在這裡）', body: '這是另一位學習者的。', focus: {}, visible: true },
    { id: 2, user_id: USER_ID, period: '2026-12-16', title: '還沒公開的草稿（不該出現）', body: '還在寫。', focus: {}, visible: false }
  )

  // Day −1: no note for this learner yet → no card. During the day the coach writes this period's note (and last
  // period's): read once a day, it waits for tomorrow.
  const d1 = new Date(START.getTime() - DAY)
  await coachDay(ctx, d1)
  const h1 = await coachHome(ctx)
  check(`${tagOf(d1)} 本期觀察: with no note for this learner (another learner's, and a hidden one, in the table) the card is hidden`, coachReadsOn(ctx, tagOf(d1)) === 1 && h1.kept && !h1.card, `reads today ${coachReadsOn(ctx, tagOf(d1))}, kept ${h1.kept}, card ${h1.card}`)
  coach.rows.push(
    { id: 3, user_id: USER_ID, period: '2026-12-02', title: COACH_NOTE.title, body: COACH_NOTE.body, focus: { words: [ctx.deckIds[0]] }, visible: true },
    { id: 4, user_id: USER_ID, period: '2026-11-18', title: '上一期的觀察（舊的）', body: '上一期。', focus: {}, visible: true }
  )
  await page.goto(URL0 + '#/me'); await page.waitForTimeout(250); await page.goto(URL0 + '#/'); await page.waitForTimeout(500)
  check(`${tagOf(d1)} 本期觀察: a note written during the day is not read until the next day (once a day)`, coachReadsOn(ctx, tagOf(d1)) === 1 && !(await vis('.coach__card')), `reads today ${coachReadsOn(ctx, tagOf(d1))}`)

  // The run's first day: the newest visible note of this learner shows, and opens.
  await coachDay(ctx, START)
  const h2 = await coachHome(ctx)
  const card = await page.evaluate(() => {
    const p = document.querySelector('.coach__p')
    return {
      title: document.querySelector('.coach__t')?.textContent.trim() || '', text: p?.textContent || '',
      lines: p ? Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)) : 0, cut: p ? p.scrollHeight > p.clientHeight + 1 : false,
      more: document.querySelector('.coach__more')?.textContent.trim() || ''
    }
  })
  const first = COACH_NOTE.body.split('\n\n')[0]
  check(`${tagOf(START)} 本期觀察: the newest visible note shows on the home screen — its title, the first three lines and 看全部`, coachReadsOn(ctx, tagOf(START)) === 1 && h2.card && card.title === COACH_NOTE.title && card.text.startsWith(first) && card.lines === 3 && card.cut && card.more === '看全部', JSON.stringify({ reads: coachReadsOn(ctx, tagOf(START)), ...card, text: card.text.slice(0, 40) }))
  await page.locator('.coach__card').first().scrollIntoViewIfNeeded().catch(() => {})
  await page.evaluate(() => scrollBy(0, 120)); await page.waitForTimeout(250)
  await shot('coach-home')
  await page.locator('.coach__more').first().click().catch(() => {})
  await page.locator('.cn__title').first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => {})
  await page.waitForTimeout(300)
  const full = await page.evaluate(() => ({ route: location.hash, title: document.querySelector('.cn__title')?.textContent.trim() || '', date: document.querySelector('.cn__k')?.textContent.trim() || '', paras: [...document.querySelectorAll('.cn__p')].map(e => e.textContent) }))
  const want = COACH_NOTE.body.split('\n\n')
  check(`${tagOf(START)} 本期觀察: 看全部 opens the whole note — its date, title and every paragraph`, full.route === '#/coach' && full.title === COACH_NOTE.title && full.date === '12 月 2 日' && full.paras.join('|') === want.join('|'), JSON.stringify(full).slice(0, 300))
  await shot('coach-note')
  if (opt.shots) await page.screenshot({ path: join(opt.shots, 'coach-note-full.png'), fullPage: true }).catch(() => {})
  await tap('.shead__exit'); await page.waitForTimeout(400)
  check(`${tagOf(START)} 本期觀察: ‹ goes back to the home screen, the card still there, nothing asked again`, (await routeNow()) === '/' && (await vis('.coach__card')) && coachReadsOn(ctx, tagOf(START)) === 1, `${await routeNow()}, reads ${coachReadsOn(ctx, tagOf(START))}`)
  await readNews(ctx)
}

/* ---------------- v9: 這次改了什麼 ---------------- */
/** src/lib/news.js, once it is there */
const NEWS = await import('../../src/lib/news.js').catch(() => null)
/** Told to somebody who knew the app before v9, until it has been read: once, on whatever device. */
async function readNews (ctx) {
  if (!NEWS) return
  const { page, check, shot, vis, tap, db } = ctx
  await page.evaluate(() => scrollTo(0, 0))
  const said = await vis('[data-act="news-done"]') ? await page.locator('main').innerText() : ''
  check('這次改了什麼 is told to a learner from before v9, with the day under it', NEWS.NEWS_LINES.every(l => said.includes(l)) && await vis('[data-act="start"]'), said.replace(/\s+/g, ' ').slice(0, 160) || 'it is not there')
  await shot('home-news')
  await tap('[data-act="news-done"]'); await page.waitForTimeout(1300); await ctx.quiet(4000)
  const kept = db.user_settings[0].payload.news
  await ctx.reload(); await page.waitForTimeout(400)
  check('… once: 知道了 is kept in the settings on the server', !(await vis('[data-act="news-done"]')) && kept === NEWS.NEWS, `news ${kept}`)
}

/* ---------------- what the home screen says ---------------- */
export const readHome = ctx => ctx.page.evaluate(() => {
  const seen = e => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const t = e => (e?.innerText || '').replace(/\s+/g, ' ').trim()
  const act = n => t([...document.querySelectorAll(`[data-act="${n}"]`)].find(seen))
  const num = s => Number((s.match(/\d+/) || [NaN])[0])
  const card = document.querySelector('[data-round]')
  // points: of the round; ball: the number in it, null when it only says that it is full
  const ball = document.querySelector('.bowl__full') ? null : num(t(document.querySelector('.bowl__n')))
  return {
    route: location.hash.replace(/^#/, '') || '/', text: t(document.querySelector('main')),
    round: Number(card?.dataset.round), card: t(card), points: Number(card?.dataset.points ?? num(t(card).replace(/^.*?輪/, ''))), ball,
    rows: [...document.querySelectorAll('[data-station]')].map(e => ({ key: e.dataset.station, state: e.dataset.state, type: e.dataset.type || null, text: t(e), open: !e.querySelector('button')?.disabled })),
    start: act('start'), exam: act('exam'), later: act('exam-later'), again: act('again'), finish: act('finish-day')
  }
})

/** Points, worked out here from the rows as the server holds them: every right answer is one. */
export const sumOf = r => (r?.correct_count || 0) + (r?.grammar_correct || 0) + (r?.article_correct || 0)
const byId = (a, b) => (a.id < b.id ? -1 : 1)
/** The round as the server's rows give it: { n, points, last }. `without`: as it was before that paper's row. */
export function roundOnServer (ctx, { without = null } = {}) {
  const rounds = (ctx.db.user_settings[0]?.payload.rounds || []).filter(r => r.id !== without)
  const papers = rounds.filter(r => r.n >= 1).sort(byId)
  const last = papers.at(-1) || rounds.filter(r => !r.n).sort(byId)[0]
  let points = last?.carry || 0
  for (const r of ctx.db.daily_log) points += !last || r.day < last.day ? 0 : r.day === last.day ? Math.max(0, sumOf(r) - last.p0) : sumOf(r)
  return { n: Math.max(0, ...papers.map(p => p.n)) + 1, points, last }
}
export async function pointsAtHome (ctx, when) {
  // the day's row is sent about a second after the last answer
  await ctx.page.waitForTimeout(1100); await ctx.quiet(4000)
  let h = await readHome(ctx); let mine = roundOnServer(ctx)
  if (h.points !== mine.points) { await ctx.page.waitForTimeout(1500); h = await readHome(ctx); mine = roundOnServer(ctx) }
  ctx.check(`${when}: the points on the home screen are the sum of the server's days`, h.points === mine.points && (h.ball === null ? mine.points >= GOAL : h.ball === mine.points) && h.round === mine.n, `home: round ${h.round}, ${h.points} (in the ball: ${h.ball ?? 'full'}); the rows: round ${mine.n}, ${mine.points}`)
  return h
}

/* ---------------- 今天到這裡 ---------------- */
export async function endOfDay (ctx, { tag }) {
  const { page, check, shot, vis, tap, routeNow, db } = ctx
  if (await routeNow() !== '/done') {
    if (await routeNow() !== '/') await ctx.goHome()
    const s = await ctx.state()
    const offered = await vis('[data-act="finish-day"]')
    check(`${tag}: 今天到這裡 is offered once there is a point, and not before`, offered === s.points > 0, `${s.points} points, ${offered ? 'offered' : 'not offered'}`)
    if (!offered) return
    await tap('[data-act="finish-day"]'); await ctx.gone('/')
  }
  await page.waitForTimeout(400)
  const s = await ctx.state()
  const said = (await page.locator('main').first().innerText().catch(() => '')).replace(/\s+/g, ' ')
  const row = () => db.daily_log.find(r => r.day === dayOf(ctx.now()))
  await page.waitForTimeout(900); await ctx.quiet(4000)
  const numbers = [`今天的分數 +${sumOf(row())}分`, `這個月練習 第 ${s.monthDays}天`].map(x => x.replace(/\s/g, ''))
  const plain = said.replace(/\s/g, '')
  check(`${tag}: 今天到這裡 says what was done — the day's points, time and days`, await routeNow() === '/done' && numbers.every(n => plain.includes(n)) && plain.includes('練習時間'), `${await routeNow()}: ${said.slice(0, 160)} — meant ${numbers.join(' · ')}`)
  check(`${tag}: … and says 練完了 only when all five are done`, plain.includes('今天練完了') === s.allDone, `${s.allDone ? 'all done' : 'some left'}: ${said.slice(0, 60)}`)
  const bad = said.match(SCOLDING)
  check(`${tag}: … with no word about what was not done`, !bad, bad?.[0])
  await shot(s.allDone ? 'done' : 'done-early')
  await tap('[data-next]'); await ctx.gone('/done')
  if (await routeNow() !== '/') { check(`${tag}: 回首頁 leads home`, false, await routeNow()); await ctx.goHome() }
}
/** What nobody wants to read after a day off. (連續 = a streak) */
const SCOLDING = /連續|中斷|落後|補課|沒有練習|沒練|逾期|過期|欠|還差/
/** Left over from the days of a timetable, or broken. */
export const STALE = /上課日|星期[五六日]到|下星期|週考|月考|結算|undefined|NaN|\[object/

/* ---------------- the pages around the day ---------------- */
export async function aroundTheDay (ctx) {
  const { page, check, shot, fullShot, vis, tap, routeNow, URL0 } = ctx
  const before = await ctx.state()
  const stale = []; const empty = []
  for (const [route, name] of [['#/errors', 'errors'], ['#/stats', 'stats'], ['#/courses', 'courses'], ['#/me', 'me'], ['#/browse', 'browse'], ['#/settings', 'settings'], ['#/games', 'games'], ['#/stock', 'stock'], ['#/song', 'song'], ['#/exam', 'exam-closed'], ['#/summary', 'summary'], ['#/travel', 'travel'],
    // the stations' own screens, opened from 課程: practice, which ticks nothing
    ['#/listen', 'practice-listen'], ['#/grammar', 'practice-grammar'], ['#/essentials', 'practice-essentials'], ['#/parts', 'practice-parts'], ['#/series', 'practice-series'], ['#/story', 'practice-story'], ['#/talk', 'practice-talk'], ['#/article', 'practice-article']]) {
    await page.goto(URL0 + route, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    await shot(name)
    await fullShot(name)
    const text = (await page.locator('main').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
    // (統計 goes on showing the weekly papers of v8 under their name)
    const bad = (name === 'stats' ? text.replace(/週考/g, '') : text).match(STALE)
    if (bad) stale.push(`${route} 「${text.slice(Math.max(0, bad.index - 12), bad.index + 18)}」`)
    if (text.length < 10) empty.push(`${route} "${text}"`)
    if (name === 'summary') check('/summary, the old address, leads to 今天到這裡', await routeNow() === '/done', await routeNow())
    if (name === 'exam-closed') { const s = await ctx.state(); if (!s.round.ready) check('/exam before the round is full says how far it is', text.replace(/\s/g, '').includes(`再${s.round.left}分`), text.slice(0, 120)) }
    if (name === 'browse' && await tap('.wrow')) { await page.waitForTimeout(600); await shot('browse-word'); await fullShot('browse-word') }
    if (name === 'errors') {
      check('the notebook opens on a diagnosis by cause, once there is a mistake', await vis('.dx') || !ctx.db.error_log.some(e => e.kind === 'word' && e.payload?.cause), 'no .dx panel')
      if (await tap('.dx__go')) { await page.waitForTimeout(300); for (let i = 0; i < 6 && await vis('.wg'); i++) await playWord(ctx); await shot('errors-drill'); await page.goto(URL0 + route); await page.waitForTimeout(300) }
      if (await tap('.lee .btn')) { await page.waitForTimeout(300); await shot('errors-leech'); for (let i = 0; i < 4 && await vis('.wg'); i++) await playWord(ctx) }
    }
  }
  check('no page speaks of class days, weekly papers or shows a broken text', !stale.length, stale.join(' ‖ '))
  check('every page shows something', !empty.length, empty.join(' ‖ '))
  const after = await ctx.state()
  check('a lesson opened from 課程 ticks nothing and moves no turn', JSON.stringify(after.stations.map(x => x.state === 'done')) === JSON.stringify(before.stations.map(x => x.state === 'done')) && JSON.stringify(after.turns) === JSON.stringify(before.turns), `${JSON.stringify(before.turns)} → ${JSON.stringify(after.turns)}`)
}

/* ---------------- the day loop's hooks ---------------- */
const ROWS = ['review', 'learn', 'listen', 'lesson', 'read']
/** The rotations of the spec (section 1), written down here again: the app's own list is what is being checked. */
const CYCLE = { lesson: ['grammar', 'spelling', 'essentials', 'grammar', 'spelling', 'parts'], read: ['series', 'story', 'series', 'talk'] }
/** The type whose turn it is, and the turn it takes (a type that is not built yet is passed over). */
export function dueType (station, turn) {
  for (let at = turn; ; at++) { const type = CYCLE[station][at % CYCLE[station].length]; if (!NOT_BUILT.includes(type)) return { type, at } }
}
const practised = r => (r.total_count || 0) + (r.grammar_total || 0) + (r.article_total || 0) > 0 || (r.seconds || 0) >= 60

export function init (ctx) {
  // the turns as they must stand, by what was finished; null: not looked at yet
  ctx.home = { turns: null, longest: 0 }
}

/** The day as the home screen gives it, nothing played yet. */
export async function morning (ctx, { tag, date, away, s }) {
  const { opt, check, home, db } = ctx
  const h = await pointsAtHome(ctx, tag)
  if (!home.turns) home.turns = { lesson: s.turns?.lesson || 0, read: s.turns?.read || 0 }
  const want = { lesson: dueType('lesson', home.turns.lesson).type, read: dueType('read', home.turns.read).type }
  check(`${tag}: five stations in the suggested order, all open, none done`, h.rows.map(r => r.key).join() === ROWS.join() && h.rows.every(r => (r.state === 'todo' && r.open) || r.state === 'empty'), h.rows.map(r => `${r.key}:${r.state}${r.open ? '' : ' shut'}`).join(' '))
  check(`${tag}: the lesson and the text whose turn it is (${want.lesson}, ${want.read})`, h.rows.find(r => r.key === 'lesson')?.type === want.lesson && h.rows.find(r => r.key === 'read')?.type === want.read, `${h.rows.map(r => r.type).filter(Boolean).join(', ')}; turns ${JSON.stringify(s.turns)}`)
  check(`${tag}: the review is no longer than the learner's cap, however long the pause`, s.reviewDay.due.length <= s.cap && s.reviewDay.warm.length <= 20, `${s.reviewDay.due.length} due of ${s.due}, cap ${s.cap}, warm-up ${s.reviewDay.warm.length}`)
  check(`${tag}: 歡迎回來 after three days away or more, and only then`, /歡迎回來/.test(h.text) === away >= 3, `${away} days away: ${h.text.match(/歡迎回來[^。]*。[^。]*。/)?.[0] || 'nothing'}`)
  const bad = h.text.match(SCOLDING) || h.text.match(STALE)
  check(`${tag}: nothing on the home screen about days missed, a streak or a weekday`, !bad, bad && h.text.slice(Math.max(0, bad.index - 10), bad.index + 20))
  const days = db.daily_log.filter(r => r.day.slice(0, 7) === dayOf(date).slice(0, 7) && practised(r)).length
  check(`${tag}: 這個月練了 N 天 counts the days practised`, days ? h.text.replace(/\s/g, '').includes(`這個月練了${days}天`) : !h.text.includes('這個月練了'), `${days} by the rows: ${h.text.match(/這個月練了[^天]*天/)?.[0] || 'nothing'}`)
  if (!s.round.open && s.round.points < GOAL) check(`${tag}: the round is not full, and no paper is offered`, !h.exam && !h.later && !OFFER.test(h.card), h.card)
  if (h.start) check(`${tag}: 開始 names the first station left`, h.start.includes(h.rows.find(r => r.state !== 'empty').text.split(' ')[0]) && h.start.startsWith('開始'), h.start)
  home.longest = Math.max(home.longest, s.minutesLeft)
  if (opt.skip) return
  check(`${tag}: the day is planned at no more than half an hour`, s.minutesLeft <= 30, `${s.minutesLeft} minutes: ${s.stations.map(x => `${x.key} ${x.minutes}`).join(', ')}`)
}

/** The day is over: its rows on the server, its turns, 本期觀察 (read once a day, and the note shown all day). */
export async function evening (ctx, { tag, date, s: first }) {
  const { page, check, db, home } = ctx
  await pointsAtHome(ctx, `${tag}, in the evening`)
  const s = await ctx.state()
  const day = dayOf(date)
  const row = db.daily_log.find(r => r.day === day)
  const log = db.review_log.filter(r => dayOf(r.reviewed_at) === day)
  // a word that was new today is asked several times in its lesson; every other word has one review a day
  const times = new Map(); for (const r of log) times.set(r.word_id, (times.get(r.word_id) || 0) + 1)
  const twice = [...times].filter(([id, n]) => n > 1 && !(s.newIds || []).includes(id)).map(([id, n]) => `${ctx.dict.headOf.get(id)} ${n}×`)
  check(`${tag}: no word was graded twice in the day`, !twice.length, twice.slice(0, 8).join(', '))
  check(`${tag}: the day's row counts what the log holds`, !row || (row.total_count === log.length && row.correct_count === log.filter(r => r.grade > 0).length), `row ${row?.correct_count}/${row?.total_count}, log ${log.filter(r => r.grade > 0).length}/${log.length}`)
  // the turns: moved on by the lesson that was finished, not by the day
  for (const key of ['lesson', 'read']) if (s.stations.find(x => x.key === key).state === 'done') home.turns[key] = dueType(key, home.turns[key]).at + 1
  check(`${tag}: a turn moves when its station is finished, and only then`, ['lesson', 'read'].every(k => (s.turns?.[k] || 0) === home.turns[k] || (!(s.turns?.[k]) && !home.turns[k])), `${JSON.stringify(first.turns)} → ${JSON.stringify(s.turns)}, meant ${JSON.stringify(home.turns)}`)
  check(`${tag}: … and is on the server`, ['lesson', 'read'].every(k => (db.user_settings[0].payload.turns?.[k] || 0) === home.turns[k]), JSON.stringify(db.user_settings[0].payload.turns))
  const held = await page.evaluate(() => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('session').coachNote?.title || '')
  check(`${tag}: 本期觀察 is read once today, and the note is today's all day`, coachReadsOn(ctx, tag) === 1 && held === COACH_NOTE.title, `reads ${coachReadsOn(ctx, tag)}, note "${held}"`)
}

export function finish (ctx) {
  const { opt, coach, check, home } = ctx
  if (opt.only) return
  check('本期觀察: the app never wrote to coach_notes, and read it once a day', coach.writes === 0 && coach.reads.length === PRE + opt.days && coach.reads.every(r => /user_id=eq\./.test(r.query) && /visible=eq\.true/.test(r.query) && /limit=1/.test(r.query)), `${coach.writes} writes, ${coach.reads.length} reads for ${PRE + opt.days} days: ${coach.reads.map(r => r.day).join(' ')}`)
  console.log(`  the longest day planned: ${home.longest} minutes`)
}
