#!/usr/bin/env node
/**
 * v7.3 — a listening item nobody heard is not marked.
 *
 * The built app in a real browser, as an iPhone on iOS 27 (there every clip is a file played through Web
 * Audio), with the recordings failing, arriving late, hanging, or working. Supabase and Gemini are answered
 * here, in memory; nothing leaves this machine.
 *
 *   npm run build && node scripts/test-unheard.mjs        (DIST=dist-robot, PORT=4183 to change the defaults)
 *
 * Chromium's test build cannot decode AAC, so every request under /audio/ is answered here: a short WAV
 * (sound works), an error after `ms` (will not load), or nothing at all (hangs).
 *
 * (a) to (e) are played in the round of words and sentences, the practice at /listen-round.
 *
 *   (a) every recording fails      banner, pass-over, 0 of 0, no error rows, no Gemini speech request
 *   (b) the clip is still loading   an answer is passed over, not marked (also: play again, answer at once)
 *   (c) the fetch hangs             "still on its way" within ~2 s, given up as not loaded within ~9 s
 *   (d) a double tap                on the skip button or an option: ONE item passed, the station is not ticked
 *   (e) sound works                 every answer IS marked: mid-clip, after a replay, autoplay off, 應答
 *   (f) Review, 聽音選義            void: the cards stay due, nothing is graded
 *   (g) the paper of a round        void is recorded, the paper resumes after it, the score leaves it out
 */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { join, dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = process.env.REPO || join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = resolve(ROOT, process.env.DIST || 'dist')
const { chromium } = createRequire(join(ROOT, 'package.json'))('playwright')
const BASE = '/ngsl-learner/'
const PORT = Number(process.env.PORT || 4183)
const URL0 = `http://127.0.0.1:${PORT}${BASE}`
const DAY = 86400000; const iso = t => new Date(t).toISOString()
const TODAY = new Date(2026, 11, 7, 9, 0, 0).getTime()
const dayOf = t => new Date(t).toLocaleDateString('sv')
const USER = '11111111-2222-3333-4444-555555555555'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
const sleep = ms => new Promise(r => setTimeout(r, ms))

let checks = 0; const failed = []
function ok (name, cond, detail = '') {
  checks++
  if (cond) console.log(`ok   ${name}`)
  else { failed.push(name); console.log(`FAIL ${name}${detail ? ' — ' + detail : ''}`) }
}

/** 1.5 s of quiet 16-bit mono PCM: long enough to answer "mid-clip". */
const WAV = (() => {
  const rate = 8000; const len = rate * 1.5; const b = Buffer.alloc(44 + len * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + len * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(len * 2, 40)
  return b
})()

/* ---------------- the built app, on this machine only ---------------- */
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (!p.startsWith(BASE)) { res.writeHead(302, { Location: BASE }); return res.end() }
  p = p.slice(BASE.length) || 'index.html'
  try { const buf = await readFile(join(DIST, p)); res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' }); res.end(buf) } catch { res.writeHead(404); res.end() }
})
await new Promise(r => server.listen(PORT, '127.0.0.1', r))
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })

/* ---------------- a learner, a deck, and the two services ---------------- */
const base = JSON.parse(readFileSync(join(ROOT, 'src/data/words.base.json'), 'utf8'))
const seed = JSON.parse(readFileSync(join(ROOT, 'src/data/words.seed.json'), 'utf8'))
const wordIds = base.map(w => w.id).filter(id => seed[id])
/** `count` words in the deck, the first `due` of them due today; `rung(i)`: 1 is 聽音選義. */
const deck = (start, { count, due, rung = () => 1 }) => wordIds.slice(20, 20 + count).map((id, i) => ({
  user_id: USER, word_id: id, state: 'review', ease: 5, interval_days: 3, step_index: 100 + rung(i),
  due_at: iso(start + (i < due ? -1 : 4 + (i % 7)) * DAY), reps: 2 + (i % 4), lapses: 0, streak: 1, last_grade: 2,
  last_reviewed_at: iso(start - 3 * DAY), introduced_at: iso(start - 30 * DAY - i * 60000), updated_at: iso(start)
}))

/** @param {number} [o.points]  points of the round so far (250: its paper is ready) */
async function open ({ start = TODAY, cards, points = 0 }) {
  const db = {
    card_progress: cards,
    daily_log: points ? [{ user_id: USER, day: dayOf(start - DAY), new_count: 0, review_count: points, correct_count: points, total_count: points + 40, grammar_correct: 0, grammar_total: 0, article_done: false, article_correct: 0, article_total: 0, seconds: 1800, completed: true }] : [],
    user_settings: [{ user_id: USER, payload: { geminiKey: 'stub-key', newPerDay: 6, reviewCap: 24, dailyMinutes: 40, rounds: [{ id: `${dayOf(start - 9 * DAY)}T000000`, n: 0, day: dayOf(start - 9 * DAY), p0: 0, carry: 0 }] } }],
    grammar_progress: [], error_log: [], review_log: []
  }
  const KEYS = { card_progress: ['word_id'], daily_log: ['day'], user_settings: ['user_id'] }
  const audio = { mode: 'wav', ms: 0, hung: [], busy: 0 }   // wav | fail | hang; busy: requests not answered yet
  const ai = { tts: 0, tutor: 0 }
  const session = () => ({ access_token: 'stub', refresh_token: 'stub', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(start / 1000) + 40 * 86400, user: { id: USER, aud: 'authenticated', role: 'authenticated', email: 'dai@ngsl.app', user_metadata: { display_name: 'Dai' }, app_metadata: {}, created_at: iso(start) } })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: UA })
  await ctx.addInitScript(() => {
    window.__ttsTrace = []   // lib/audioTts.js adds an entry each time a clip is about to sound
    // where the learner is: "3/10", whether a station's end (or the paper's) is up, and the route
    window.__where = () => `${(document.querySelector('.shead__count')?.innerText || '').replace(/\s+/g, '')}|${document.querySelector('.res__title, .sum, .ex__result') ? 'end' : ''}|${location.hash}`
  })
  // no service worker, no update check: the page under test is the build on disk
  for (const [glob, status] of [['**/registerSW.js', 200], ['**/sw.js', 404], ['**/version.json*', 404]]) await ctx.route(glob, r => r.fulfill({ status, contentType: 'text/javascript', body: '' }))
  await ctx.route('**/audio/**', async route => {
    const { mode, ms } = audio
    if (mode === 'hang') { audio.hung.push(route); return }
    audio.busy++
    if (ms) await sleep(ms)
    audio.busy--
    if (mode === 'wav') return route.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }).catch(() => {})
    return route.abort('internetdisconnected').catch(() => {})
  })
  await ctx.route('**/*.supabase.co/**', async route => {
    const req = route.request(); const url = new URL(req.url()); const q = url.searchParams
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) })
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } })
    if (url.pathname.includes('/auth/v1/token')) return json(session())
    if (url.pathname.includes('/auth/v1/user')) return json(session().user)
    if (url.pathname.includes('/auth/v1/')) return json({})
    const table = url.pathname.replace('/rest/v1/', '').split('/')[0]
    if (!(table in db)) return json([])
    if (req.method() === 'GET') {
      const eq = (row, k) => { const v = q.get(k); return !v?.startsWith('eq.') || String(row[k]) === v.slice(3) }
      let rows = db[table].filter(r => eq(r, 'day'))
      if (table === 'error_log' && q.get('resolved_at') === 'is.null') rows = rows.filter(r => !r.resolved_at)
      return (req.headers().accept || '').includes('vnd.pgrst.object') ? json(rows.at(-1) ?? null) : json(rows)
    }
    let body = []
    try { body = JSON.parse(req.postData() || '[]') } catch { /* ignore */ }
    if (req.method() === 'POST') {
      for (const row of Array.isArray(body) ? body : [body]) {
        const keys = KEYS[table]
        const i = keys ? db[table].findIndex(r => keys.every(k => String(r[k]) === String(row[k]))) : -1
        if (i >= 0) db[table][i] = { ...db[table][i], ...row }; else db[table].push(row)
      }
    }
    return json([])
  })
  await ctx.route('**/generativelanguage.googleapis.com/**', async route => {
    const body = route.request().postData() || ''
    if (body.includes('"AUDIO"')) ai.tts++
    if (body.includes('寫三行')) ai.tutor++
    return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { message: 'stub: unavailable' } }) })
  })

  const page = await ctx.newPage()
  page.setDefaultTimeout(6000)   // a control that is not there fails its scenario, it does not stall the run
  const errors = []
  const NOISE = /Failed to load resource|bad HTTP response code \(404\)|stub: unavailable|net::ERR|internetdisconnected/i
  page.on('console', m => { if (m.type() === 'error' && !NOISE.test(m.text())) errors.push(m.text().slice(0, 240)) })
  page.on('pageerror', e => errors.push('PAGEERROR ' + String(e.message).slice(0, 240)))
  await page.clock.install({ time: new Date(start) })
  await page.clock.resume()
  await page.goto(URL0 + '#/login', { waitUntil: 'networkidle' })
  await page.locator('.book').first().click()
  await page.locator('#pw').fill('correct-horse')
  await page.evaluate(id => localStorage.setItem(`ngsl.placed.${id}`, '1'), USER)
  await page.locator('form .btn--primary').click()
  await loaded(page)
  return { page, ctx, db, ai, audio, errors }
}

/* ---------------- what the checks read off the page ---------------- */
const loaded = page => page.waitForFunction(() => { const p = document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia; return !!p?._s.get('progress')?.loaded && !!p._s.get('session')?.ready }, null, { timeout: 15000 })
const seen = (loc, timeout = 6000) => loc.first().waitFor({ state: 'visible', timeout }).then(() => true, () => false)
const gone = (loc, timeout = 3000) => loc.first().waitFor({ state: 'hidden', timeout }).then(() => true, () => false)
const where = page => page.evaluate(() => window.__where())
const at = async page => Number((await where(page)).split('/')[0])
const totalOf = async page => Number((await where(page)).split('|')[0].split('/')[1])
const moved = (page, from, timeout = 3000) => page.waitForFunction(f => window.__where() !== f, from, { timeout }).then(() => true, () => false)
/** Taps are taken again: not for a moment after an item has come up under the finger (lib/tapGuard.js). */
const free = page => page.waitForFunction(() => Date.now() >= (window.__tapsHeld || 0), null, { timeout: 3000 }).then(() => true, () => false)
/** The k-th clip sounds, and an answer would be taken. */
const sounding = async (page, k) => await page.waitForFunction(k => window.__ttsTrace.length >= k, k, { timeout: 6000 }).then(() => true, () => false) && free(page)
const plays = page => page.evaluate(() => window.__ttsTrace.length)
const muted = (page, text = '沒有播出來', sel = '.lis__mute') => page.locator(sel, { hasText: text })
const store = page => page.evaluate(() => {
  const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
  const s = p._s.get('session'); const g = p._s.get('progress'); const st = p._s.get('settings')
  // the round's score is on its last screen and nowhere else: 「聽力練習完成，答對 3 / 15」
  const score = (document.querySelector('.res__title')?.innerText.match(/(\d+)\s*\/\s*(\d+)/) || []).slice(1).map(Number)
  return { right: score[0] ?? null, total: score[1] ?? null, doneListen: s.isDone('listen'), due: g.dueCards.length, open: g.errors.length, answered: g.today.total_count || 0, paper: (st.state.rounds || []).findLast(r => r.n >= 1) || null }
})
const setAutoPlay = (page, v) => page.evaluate(v => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('settings').set({ autoPlayAudio: v }), v)
/** Open the round of words and sentences on its first screen; returns its 開始 button. */
async function listenIntro (page) {
  await page.goto(URL0 + '#/')
  await page.goto(URL0 + '#/listen-round')
  const go = page.locator('main.lis > .btn--primary')
  await seen(go)
  return go
}
/** Press until the screen moves on (the paper does not take a tap in an item's first moments). */
async function press (page, sel) {
  const from = await where(page)
  for (let i = 0; i < 15; i++) { await page.locator(sel).first().click({ timeout: 1500 }).catch(() => {}); if (await moved(page, from, 300)) return true }
  return false
}
/** One scenario. If it cannot be played to its end that is a failed check, and the next one still runs. */
async function part (name, fn) {
  try { await fn() } catch (err) { ok(`${name} can be played to its end`, false, String(err?.message || err).split('\n')[0]) }
}
const upTo = n => Array.from({ length: n }, (_, i) => i + 1).join()

try {
  /* ================= recordings that will not load ================= */
  {
    const DUE = 6
    const { page, ctx, db, ai, audio, errors } = await open({ cards: deck(TODAY, { count: 60, due: DUE }) })

    await part('(a)', async () => {   // every recording fails, 0.3 s after it is asked for
      audio.mode = 'fail'; audio.ms = 300
      await (await listenIntro(page)).click()
      const total = await totalOf(page)
      ok('(a) a recording that will not load: the item says its sound did not play', await seen(muted(page)) && await page.locator('.lis__mute button').isVisible())
      let from = await where(page)
      await page.locator('.opt').first().click()
      ok('(a) an answer given to it is passed over, with a word of why, and not marked', await moved(page, from) && await at(page) === 2 && !(await page.locator('.as').isVisible()) && await seen(page.locator('.toast', { hasText: '沒有計分' }), 1500))
      for (let k = 2; k <= total; k++) {
        if (!(await seen(muted(page)))) break
        from = await where(page)
        await page.locator('.lis__mute button').click()
        if (!(await moved(page, from))) break
      }
      const s = (await seen(page.locator('.res__title'), 3000)) ? await store(page) : {}
      ok('(a) every item can be passed over, and the round ends 0 of 0', s.total === 0 && s.right === 0, `${s.right} / ${s.total}`)
      ok('(a) … saying how many had no sound', (await page.locator('.res__passed').innerText().catch(() => '')).includes(String(total)))
      ok('(a) no error rows, and nothing asked of Gemini for a text that has a recording', s.open === 0 && db.error_log.length === 0 && ai.tts === 0, `open ${s.open}, rows ${db.error_log.length}, speech requests ${ai.tts}`)
    })

    await part('(b)', async () => {   // the first clip fails; "play again" is tapped and the answer comes while it reloads
      audio.mode = 'fail'; audio.ms = 300
      await (await listenIntro(page)).click()
      await seen(muted(page))
      audio.ms = 2500
      await page.locator('.player__big').click()
      const hid = await gone(page.locator('.lis__mute'), 1500)
      let from = await where(page)
      await page.locator('.opt').first().click()
      ok('(b) play again on a muted item, answer during the reload: passed over, not marked', hid && await moved(page, from) && await at(page) === 2 && !(await page.locator('.as').isVisible()) && (await store(page)).open === 0)
      // … and the next item's own clip is on its way: 1.5 s later the screen says so
      const waiting = await seen(muted(page, '還在路上'), 3000)
      from = await where(page)
      await page.locator('.opt').first().click()
      ok('(b) an answer while the clip is still loading is passed over, not marked', waiting && await moved(page, from) && await at(page) === 3 && !(await page.locator('.as').isVisible()) && (await store(page)).open === 0)
    })

    await part('(c)', async () => {   // a fetch that never answers
      // Nothing of (b) may still be on its way, and the first screen's own prefetch fails at once: the 4 s
      // clock of the first clip starts at 開始.
      audio.mode = 'fail'; audio.ms = 0
      while (audio.busy) await sleep(50)
      const go = await listenIntro(page)
      audio.mode = 'hang'
      await go.click()
      const t0 = Date.now()
      const onItsWay = await seen(muted(page, '還在路上'), 3000); const tWait = Date.now() - t0
      ok(`(c) a fetch that hangs: "still on its way", with the skip button, after ${tWait} ms`, onItsWay && await page.locator('.lis__mute button').isVisible())
      const gaveUp = await seen(muted(page), 10000 - tWait); const tFail = Date.now() - t0
      ok(`(c) … and given up as not loaded after ${tFail} ms (two tries of 4 s)`, gaveUp && tFail >= 7500 && tFail <= 10000)
    })
    for (const r of audio.hung.splice(0)) r.abort().catch(() => {})

    await part('(d)', async () => {   // a double tap on every unheard item, by turns on an option and on the skip button
      audio.mode = 'fail'; audio.ms = 300
      await (await listenIntro(page)).click()
      const total = await totalOf(page)
      const met = []
      for (let k = 1; k <= total; k++) {
        if (!(await seen(muted(page)))) break
        met.push(await at(page))
        const option = page.locator('.opt, .abc__btn').first()
        const from = await where(page)
        await (k % 2 && await option.isVisible() ? option : page.locator('.lis__mute button')).dblclick({ delay: 120 })
        if (!(await moved(page, from))) break
      }
      const s = (await seen(page.locator('.res__title'), 3000)) ? await store(page) : {}
      ok('(d) a double tap, on an option or on the skip button, passes ONE item over', met.join() === upTo(total), `items met: ${met.join()}`)
      ok('(d) … the next item is not answered, the screen stays and the station is not ticked', s.total === 0 && s.open === 0 && s.doneListen === false && (await where(page)).includes('#/listen'), JSON.stringify(s))
    })

    await part('(f)', async () => {   // 複習: every due word is asked by ear, several on a screen
      audio.mode = 'fail'; audio.ms = 300
      await page.goto(URL0 + '#/')
      await page.goto(URL0 + '#/review')
      const met = []; let sheet = false
      for (let k = 1; k <= DUE; k++) {
        if (!(await seen(muted(page, '沒有聲音', '.mg__row--now'), 8000))) break
        const now = await page.locator('.mg').getAttribute('data-ref')
        met.push(now)
        // a meaning tapped all the same, or 先跳過, twice in quick succession
        await (k % 2 ? page.locator('.mg .opt:enabled').first() : page.locator('.mg__row--now [data-act="skip"]')).dblclick({ delay: 120 })
        if (!(await page.waitForFunction(was => document.querySelector('.mg')?.dataset.ref !== was, now, { timeout: 4000 }).then(() => true, () => false))) break
        sheet = sheet || await page.locator('.as').isVisible()
      }
      const over = page.locator('[data-screen="review"][data-step="page"]')
      const s = (await seen(over, 4000)) ? await store(page) : {}
      ok('(f) 複習 by ear with no sound: an answer and a double tap on 先跳過 each pass ONE word over', met.length === DUE && new Set(met).size === DUE && !sheet, `words met: ${met.join()}, a sheet opened: ${sheet}`)
      ok('(f) … nothing is graded: the cards stay due, no review, no error row, no tutor request', s.due === DUE && s.answered === 0 && s.open === 0 && db.review_log.length === 0 && ai.tutor === 0, JSON.stringify(s))
      ok('(f) … and the page after the set says so', (await over.innerText().catch(() => '')).includes(`有 ${DUE} 個字的聲音沒播出來，沒有計分`), await over.innerText().catch(() => ''))
    })
    ok('no page error with the recordings failing', errors.length === 0, errors.join(' | '))
    await ctx.close()
  }

  /* ================= sound works ================= */
  {
    const { page, ctx, errors } = await open({ cards: deck(TODAY, { count: 60, due: 6 }) })
    await part('(e)', async () => {
      await (await listenIntro(page)).click()
      const total = await totalOf(page)
      let banner = false; let words = 0; let missed = 0
      /** The answer sheet is up: the answer was marked. */
      const wasMarked = async () => { const up = await seen(page.locator('.as'), 2000); words++; if (await page.locator('.as--wrong').isVisible()) missed++; return up }
      // item 1: the answer comes while the clip is sounding
      await sounding(page, 1)
      await page.locator('.opt').first().click()
      const midClip = await wasMarked()
      // item 2: heard, played again, answered in the same breath
      await page.locator('.as__next').click()
      await sounding(page, 2)
      await page.locator('.player__big').click()
      await page.locator('.opt').first().click()
      const afterReplay = await wasMarked()
      // item 3: autoplay off and never played — the learner's own choice, and it is marked
      await setAutoPlay(page, false)
      let k = await plays(page)
      await page.locator('.as__next').click()
      await seen(page.locator('.opt:not([disabled])')); await free(page)
      await page.locator('.opt').first().click()
      const neverPlayed = await wasMarked() && await plays(page) === k
      ok('(e) sound working: an answer is marked mid-clip, right after a replay, and with autoplay off', midClip && afterReplay && neverPlayed, `mid-clip ${midClip}, after a replay ${afterReplay}, never played ${neverPlayed}`)
      await setAutoPlay(page, true)
      // the rest of the words and sentences, each answered as its clip begins
      let marked = true
      for (let i = 4; i <= total; i++) {
        k = await plays(page)
        await page.locator('.as__next').click()
        await seen(page.locator('.abc__btn, .opt:not([disabled]), .lis__input:not([disabled])'))
        if (await page.locator('.abc__btn').first().isVisible()) break
        await sounding(page, k + 1)
        banner = banner || await page.locator('.lis__mute').isVisible()
        if (await page.locator('.lis__input').isVisible()) { await page.locator('.lis__input').fill('zzz'); await page.locator('button:has-text("檢查")').click() } else await page.locator('.opt').first().click()
        marked = await wasMarked() && marked
      }
      // 應答: the question is heard (it is still sounding), no response is played, one is picked
      let part2 = 0
      for (let i = 0; i < 12; i++) {
        await seen(page.locator('.abc__btn, .res__title'))
        if (!(await page.locator('.abc__btn').first().isVisible())) break
        await sounding(page, k + 1)
        banner = banner || await page.locator('.lis__mute').isVisible()
        await page.locator('.abc__btn').first().click()
        if (!(await seen(page.locator('.tx__next'), 2000))) break
        part2++
        k = await plays(page)
        await page.locator('.tx__next').click()
      }
      const s = (await seen(page.locator('.res__title'), 3000)) ? await store(page) : {}
      ok('(e) … 應答 picked after hearing only the question is marked', part2 > 0 && part2 === total - words, `${part2} of ${total - words}`)
      ok('(e) … the round is scored in full: nothing passed over, no banner', marked && !banner && s.total === total && !(await page.locator('.res__passed').isVisible()), `${s.right} / ${s.total}, of ${total}`)
      ok('(e) … and a miss that WAS heard leaves its row', missed > 0 && s.open === missed, `open rows ${s.open}, missed ${missed}`)
    })
    ok('no page error with sound working', errors.length === 0, errors.join(' | '))
    await ctx.close()
  }

  /* ================= the paper of a full round ================= */
  {
    const { page, ctx, ai, audio, errors } = await open({ cards: deck(TODAY, { count: 150, due: 14, rung: i => i % 5 }), points: 250 })
    await part('(g)', async () => {
      const run = () => page.evaluate(() => { const k = Object.keys(localStorage).find(k => k.startsWith('ngsl.paper')); try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } })
      const given = async n => { for (let t = 0; t < 40; t++) { const r = await run(); if (!r || r.answers.length > n) return true; await sleep(50) } return false }
      audio.mode = 'fail'; audio.ms = 300
      await page.goto(URL0 + '#/exam')
      await page.locator('[data-next]').first().click()      // 開始作答
      await seen(page.locator('[data-q]'))
      const items = (await run())?.items || []
      const toHear = items.map((it, i) => (it.type === 'listen' ? i : -1)).filter(i => i >= 0)
      // nothing can be heard but the last listening item: each is left by its own button; the words are skipped
      let voided = 0; let resumed = null; let words = 0; let heard = false
      for (let i = 0; i < items.length; i++) {
        const it = items[i]
        // a word that is played and not shown (heard, or spelled from its sound): its banner comes with the failed clip
        if (it.type === 'word' && await page.locator('.wg--listen, .wg--chunk, .wg--spell').isVisible()) await seen(page.locator('.wg__mute'), 5000)
        if (it.type === 'listen' && i === toHear.at(-1)) {
          heard = await seen(page.locator('[data-q="listen"] [data-opt]:not([disabled])'))
          await press(page, '[data-q="listen"] [data-opt]')
        } else if (it.type === 'listen') {
          ok(`(g) the paper: item ${i + 1}, unheard, takes no answer`, !(await page.locator('[data-q="listen"] [data-opt]:not([disabled])').count()))
          if (i === toHear.at(-2)) { await seen(page.locator('.plis__skip')); audio.mode = 'wav'; audio.ms = 0 }   // the last one will be heard
          voided++
          await press(page, '.plis__skip')
        } else if (await page.locator('.wg__mute').isVisible()) { voided++; await press(page, '.wg__mute button') } else { words++; await press(page, '.wg__idk, .wg__skip') }
        if (!(await given(i))) break
        if (i === toHear[1]) {
          const answers = (await run())?.answers || []
          await page.goto(URL0 + '#/')
          await page.reload()
          await loaded(page)
          await page.goto(URL0 + '#/exam')
          resumed = answers.length === i + 1 && answers[i].void && !answers[i].correct && await seen(page.locator('[data-q="listen"]')) && await at(page) === i + 2
          ok('(g) an unheard item is recorded void, and coming back resumes after it', resumed, `${answers.length} answers, the last ${JSON.stringify(answers.at(-1))}, back at ${await where(page)}`)
        }
      }
      const s = (await seen(page.locator('[data-screen="exam"][data-step="result"]'), 3000)) ? await store(page) : {}
      const asked = Object.values(s.paper?.s || {}).reduce((a, x) => a + x[1], 0)
      ok('(g) … the score leaves the void items out: 聽力 of 1', toHear.length === 4 && heard && voided >= 3 && s.paper?.s?.listen?.[1] === 1 && asked === items.length - voided, `${voided} void of ${items.length}, heard ${heard}, kept ${JSON.stringify(s.paper?.s)}`)
      ok('(g) … no void item was a review, and the paper asks nothing of the tutor', s.answered === words && ai.tutor === 0, `answers graded ${s.answered}, words answered ${words}; tutor requests ${ai.tutor}`)
    })
    ok('no page error in the paper', errors.length === 0, errors.join(' | '))
    await ctx.close()
  }
} catch (err) {
  ok('the run finishes', false, String(err?.stack || err).split('\n').slice(0, 3).join(' / '))
} finally {
  await browser.close().catch(() => {})
  await new Promise(r => server.close(r))
}

console.log(failed.length ? `unheard: ${failed.length} of ${checks} checks FAILED\n${failed.map(f => '  ✗ ' + f).join('\n')}` : `unheard: ${checks} checks ok`)
process.exit(failed.length ? 1 : 0)
