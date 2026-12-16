/**
 * v7 — the app, played. A learner who lives through a Thursday (the last
 * class day), Friday to Sunday (the week's paper — v7.1) and the class days
 * after it, in a real browser, against the built app.
 *
 *   npm run build && node scripts/play.mjs            (or: npm run play)
 *   SHOTS=dir node scripts/play.mjs                   also save a screenshot of every new kind of screen
 *   DAYS=8 SEED=3 WRONG=0.3 node scripts/play.mjs     longer, another learner, more mistakes
 *                                                    (DAYS=8: all four games and both tracks come round)
 *
 * Supabase and Gemini are answered here, in memory (rows are kept the way the
 * real tables keep them, so what Thursday writes is what Monday reads); the
 * clock is moved from day to day; speech is recorded instead of spoken.
 *
 * The player knows the dictionary: it reads the sentence on the screen, finds
 * the word it was cut from, and can answer every vocabulary task correctly —
 * and it chooses not to, some of the time, in every way a learner can be
 * wrong: a wrong pick, a pick marked as a guess, 不知道, a misspelling, a
 * relative typed for the word, a give-up after the hint. Everything else in
 * the day (grammar, word parts, listening, stories, games) it plays the way a
 * hurried thumb would: it presses what can be pressed until the screen moves
 * on. The point of that half is not the score — it is that no sequence of
 * taps leaves the learner on a screen with nothing to press.
 *
 * What fails the run:
 *   · a console error or an uncaught exception, anywhere
 *   · a page wider than the screen
 *   · a screen that stops responding (no way forward for 40 steps)
 *   · a class day that cannot be finished; an exam day that is not exactly
 *     one paper; a paper whose result is not kept; a streak the exam days broke
 *   · a vocabulary answer the app marks differently from the dictionary
 *   · v7.3.1, the stock-taking (盤點): a word that passed and has more than its due date changed; a review_log
 *     row, a notebook row or a review counted for it (the day is marked practised with one answer, once); a
 *     second answer for the same word that writes anything; a pile card in the day's review; a tap taken while
 *     a new word comes up; a day's plan (is there a period, how many) that changes during the day
 *   · v7.4.1, 盤點 five words a screen: a screen that is not five pile words (fewer on the last) and two more
 *     meanings than words, each word's own once and two of none; two words of a screen sharing a meaning; a
 *     meaning below the screen (VIEW=375x667 is an iPhone SE); a mark or a dimmed meaning other than the answer
 *     calls for; a reload, or leaving and coming back, that shows another screen; missed words not taught
 *   · v7.4, the series (影集): a class day without its episode just before 遊戲時間, or an exam day with one; an
 *     episode that is not the next one in order; a line not heard in the listening stage; one voice for all
 *     the speakers; a second episode offered the same day; a replay that ticks or moves anything; the song of
 *     the week loading anything from YouTube
 */
// PW_MODULE: a newer Playwright, when the installed Safari engine is newer than this repo's (see BROWSER)
const { chromium, webkit } = process.env.PW_MODULE ? await import(process.env.PW_MODULE) : await import('playwright')
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeLookup } from '../src/lib/lexicon.js'
import { taskFor, makeFrames } from '../src/lib/tasks.js'
import { makeForms } from '../src/lib/forms.js'
import { spreadDays, stockCount } from '../src/lib/inventory.js'
import WORDFORMS from '../src/data/wordforms.js'
import SERIES, { CAST } from '../src/data/series.js'
import RECORDED from '../src/data/recorded.js'
import { clipId } from '../src/lib/audioTts.js'
import { speakersOf, starsFor, sourceLine } from '../src/lib/series.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = '/ngsl-learner/'
const PORT = Number(process.env.PORT || 4179)
const DAYS = Number(process.env.DAYS || 6)
const WRONG = Number(process.env.WRONG ?? 0.25)
const SHOTS = process.env.SHOTS || ''
let rseed = Number(process.env.SEED || 1)
const rand = () => { rseed = (rseed * 1664525 + 1013904223) >>> 0; return rseed / 4294967296 }
const chance = p => rand() < p
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

/* ---------------- the dictionary the player knows ---------------- */
const base = JSON.parse(readFileSync(join(ROOT, 'src/data/words.base.json'), 'utf8'))
const seed = JSON.parse(readFileSync(join(ROOT, 'src/data/words.seed.json'), 'utf8'))
const lookup = makeLookup(base)
const headOf = new Map(base.map(w => [w.id, w.h.toLowerCase()]))
const squish = s => String(s).replace(/\s+/g, ' ').trim().toLowerCase()
/** "before|after" of every sentence → the word it was cut at */
const cuts = new Map()
/**
 * "before|after" of every collocation → EVERY word that completes it. Many
 * words share a frame (＿ example: typical, classic), so the player reads the
 * Chinese and the printed first letter the way a learner does.
 */
const frames = new Map()
const zhKey = zh => String(zh || '').replace(/[\s.…⋯．。，,、；;:：（）()／/~～—\-「」『』]/g, '')
for (const b of base) {
  const e = seed[b.id]; if (!e) continue
  const forms = new Set([b.h.toLowerCase(), ...(b.f || []).map(f => String(f).toLowerCase())])
  const cut = text => {
    const m = [...String(text).matchAll(/[A-Za-z']+/g)].find(t => forms.has(t[0].toLowerCase()))
    return m ? { key: squish(text.slice(0, m.index)) + '|' + squish(text.slice(m.index + m[0].length)), hit: { id: b.id, head: b.h.toLowerCase(), answer: m[0].toLowerCase() } } : null
  }
  for (const ex of e.examples || []) { const c = cut(ex.en); if (c) { if (!cuts.has(c.key)) cuts.set(c.key, []); cuts.get(c.key).push(c.hit) } }
  for (const c of e.confusables || []) {
    if (c.kind !== 'colloc') continue
    const k = cut(c.word); if (!k) continue
    if (!frames.has(k.key)) frames.set(k.key, [])
    frames.get(k.key).push({ ...k.hit, zh: zhKey(c.diff) })
  }
}
const glossesOf = id => (seed[id]?.meanings || []).map(m => String(m.zh).replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim())
const fullOf = id => [...new Set(glossesOf(id).filter(Boolean))].slice(0, 2).join('；')

/* ---------------- the server: the built app ---------------- */
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' }
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (!p.startsWith(BASE)) { res.writeHead(302, { Location: BASE }); return res.end() }
  p = p.slice(BASE.length) || 'index.html'
  try {
    // DIST=dist-dev: a development build, whose Vue warns (a folder of the repo, or an absolute path)
    const buf = await readFile(join(resolve(ROOT, process.env.DIST || 'dist'), p))
    res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' }); res.end(buf)
  } catch { res.writeHead(404); res.end() }
})
// this machine only: without a host Node listens on every interface, which
// puts the app on whatever network the laptop happens to be on
await new Promise(r => server.listen(PORT, '127.0.0.1', r))
const URL0 = `http://127.0.0.1:${PORT}${BASE}`

/* ---------------- the learner the run starts with ---------------- */
const USER_ID = '11111111-2222-3333-4444-555555555555'
// WHO=2 plays as the third learner (玟廷, whose character is the cat); default Dai
const LEARNERS = [{ name: 'Dai', email: 'dai@ngsl.app', avatar: 'him' }, { name: 'Xin', email: 'xin@ngsl.app', avatar: 'her' }, { name: '玟廷', email: 'wenting@ngsl.app', avatar: 'cat' }]
const ME = LEARNERS[Number(process.env.WHO || 0)]
const START = new Date(2026, 11, 3 + Number(process.env.FROM || 0), 9, 0, 0)        // Thursday 3 December 2026, 09:00 (FROM=4 starts on the Monday)
const DAY = 86400000
const iso = t => new Date(t).toISOString()
const SESSION = () => ({
  access_token: 'stub-access', refresh_token: 'stub-refresh', token_type: 'bearer', expires_in: 360000,
  expires_at: Math.floor(START.getTime() / 1000) + 40 * 86400,
  user: { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: ME.email, user_metadata: { display_name: ME.name }, app_metadata: {}, created_at: iso(START) }
})
// 150 words already in the deck, on every rung, some due, some due on the exam days, a few leeches.
// v7.3: the first 90 were met in lessons (each at its own time — they are in the learning lane), the last 60
// were written by a placement test in one instant (they are not); a few were answered wrong last time.
const ids = base.map(w => w.id).filter(id => seed[id]).slice(20, 170)
const cards = ids.map((id, i) => {
  const level = i % 5
  const due = i < 14 ? -1 : i < 26 ? 1 + (i % 2) : 3 + (i % 9)
  return {
    user_id: USER_ID, word_id: id, state: 'review', ease: 5 + (i % 3), interval_days: 1.5 + (i % 12), step_index: 100 + level,
    due_at: iso(START.getTime() + due * DAY), reps: 2 + (i % 5), lapses: i % 23 === 0 ? 3 : i % 11 === 0 ? 1 : 0, streak: 1, last_grade: i % 17 === 3 ? 0 : 2,
    last_reviewed_at: iso(START.getTime() - (2 + (i % 6)) * DAY), introduced_at: iso(START.getTime() - (i < 30 ? 2 : 30) * DAY - (i < 90 ? i * 60000 : 0)), updated_at: iso(START)
  }
})
// Two more, on the top rung, due today, whose next task is a collocation that
// ANOTHER word of the dictionary also completes — one with a different first
// letter (take a b＿＿ ｜ rest: "right too"), one with the same (as far as I
// r＿＿ ｜ recall: simply right). Picked from the dictionary as it is now.
{
  const forms = makeForms({ raw: WORDFORMS, base, affix: JSON.parse(readFileSync(join(ROOT, 'src/data/affix.json'), 'utf8')) })
  const all = base.filter(b => seed[b.id]).map(b => ({ id: b.id, headword: b.h, family: b.f || [], ...seed[b.id] }))
  const frames0 = makeFrames(all)
  const want = { also: null, twin: null }
  for (const w of all.slice(170, 900)) {
    if (!/^[a-z]+$/.test(w.headword)) continue
    for (const turn of [2, 3, 4, 5]) {
      const t = taskFor({ word: w, mode: 'cloze', pool: [], forms, frames: frames0, seed: 1, turn })
      if (t.kind !== 'colloc') continue
      if (!want.also && t.alsoOk.length && t.accept.length === 1) want.also = { id: w.id, turn }
      else if (!want.twin && t.accept.length > 1 && want.also?.id !== w.id) want.twin = { id: w.id, turn }
    }
    if (want.also && want.twin) break
  }
  for (const x of Object.values(want)) {
    if (x) cards.push({ ...cards[0], word_id: x.id, step_index: 104, reps: x.turn, lapses: 0, interval_days: 9, due_at: iso(START.getTime() - DAY), introduced_at: iso(START.getTime() - 30 * DAY) })
  }
}
// v7.3.1: 100 more, written by an older placement test and never looked at since — the pile the stock-taking
// (lib/inventory.js) is for: one shared instant 60 days ago, due 40 days ago. The first three are the longest
// words of the dictionary (the screen sets the word on one line). Sixty are the first class day's count and
// the week's paper asks some twenty of the rest (its older words are the weakest, which these are), so the
// pile lasts into a second class day and then is gone.
const PILE = (() => {
  const taken = new Set(cards.map(c => c.word_id))
  const longest = base.filter(w => seed[w.id]).sort((a, b) => b.h.length - a.h.length || a.id - b.id).slice(0, 3).map(w => w.id)
  return [...new Set([...longest, ...base.map(w => w.id).filter(id => seed[id]).slice(900, 1020)])].filter(id => !taken.has(id)).slice(0, 100)
})()
// Every second one is a row of the OLD format (SM-2: step_index under 100, ease 2.5), the way two learners'
// piles mostly are: the app converts those when it loads them (lib/wordsrs.js migrateLegacy) and writes them
// back converted the first time it writes them at all — which, for a word that passes, is here.
for (const [k, id] of PILE.entries()) {
  cards.push({
    user_id: USER_ID, word_id: id, state: 'review', ...(k % 2 ? { ease: 2.5, interval_days: 12, step_index: 0 } : { ease: 4, interval_days: 12, step_index: 102 }),
    due_at: iso(START.getTime() - 40 * DAY), reps: 1, lapses: 0, streak: 1, last_grade: 2,
    last_reviewed_at: iso(START.getTime() - 60 * DAY), introduced_at: iso(START.getTime() - 60 * DAY), updated_at: iso(START)
  })
}
// The pile is not only those 100. It is what lib/inventory.js says it is: a review card overdue by more than a
// fortnight and not being learned — not missed last time, and not a lesson word met in the last 60 days (a
// placement test's cards never are). The 60 placement cards of the starting deck (due 12/6–12/14) share a fifth
// of the day's reviews with everything else outside the lane, and the ones it never reaches join the pile a
// fortnight after they fell due: one on 12/20, more from 12/21 (DAYS ≥ 18). Worked out here from the server's
// rows, by that rule, and not taken from the app.
const PLACED = new Set([START.getTime() - 30 * DAY, START.getTime() - 60 * DAY])
const isPileRow = (r, now) => !!r && r.state === 'review' && Date.parse(r.due_at) <= now - 14 * DAY && r.last_grade !== 0 &&
  (PLACED.has(Date.parse(r.introduced_at)) || now - Date.parse(r.introduced_at) >= 60 * DAY)
const pileNow = now => db.card_progress.filter(r => isPileRow(r, now)).map(r => r.word_id)
const idOfHead = new Map(base.map(w => [w.h.toLowerCase(), w.id]))
const db = {
  card_progress: cards,
  daily_log: [1, 2, 3].map(k => ({ user_id: USER_ID, day: new Date(START.getTime() - k * DAY).toLocaleDateString('sv'), new_count: 8, review_count: 20, correct_count: 22, total_count: 28, seconds: 1500, completed: true })),
  user_settings: [{ user_id: USER_ID, payload: { geminiKey: 'stub-key', newPerDay: 6, reviewCap: 24, dailyMinutes: 40, targetWords: 1500 } }],
  grammar_progress: ['g01', 'g02', 'g03', 'g04', 'g05'].map((id, i) => ({ user_id: USER_ID, grammar_id: id, state: 'review', ease: 2.5, interval_days: 3, step_index: 0, due_at: iso(START.getTime() + (i === 0 ? -1 : 4) * DAY), reps: 2, lapses: 0, streak: 1, correct: 8, attempts: 10 })),
  error_log: [], review_log: [], articles: [], dialogues: [], profiles: []
}
const KEYS = { card_progress: ['word_id'], daily_log: ['day'], user_settings: ['user_id'], grammar_progress: ['grammar_id'] }
/**
 * v7.5: 本期觀察 (coach_notes). Not there at first (the SQL not pasted yet: PostgREST answers 404 "relation does not
 * exist"); then there, read the way RLS lets a learner read it — their own visible notes — with the query's own
 * filters, order, limit and columns applied as PostgREST does. Every request is logged by day; the app never writes.
 */
const coach = { table: false, rows: [], reads: [], writes: 0 }
const OTHER_ID = '99999999-8888-7777-6666-555555555555'
const COACH_NOTE = {
  title: '這兩週：複習穩了，拼字要再慢一點',
  body: '這兩週你幾乎每天都有來，複習答對的比例也慢慢往上走。看句子選意思這一類，已經很少需要用猜的。\n\n' +
    '要留意的是拼字：常常差一兩個字母，尤其是字尾。答錯的字，先把正確的拼法看完，再按下一題。\n\n' +
    '接下來兩週的重點：\n・拼字題先在心裡唸一次再拼\n・聽力題聽完整句再選\n・新字的例句，跟著唸一遍'
}
let errId = 1
let slowCards = 0

/* ---------------- browser ---------------- */
// VIEW=375x667: an iPhone SE's screen instead of the 390×844 of the phones in use (v7.4.1: 盤點 must fit it)
const [VW, VH] = (process.env.VIEW || '390x844').split('x').map(Number)
const CHROME = [process.env.CHROME_PATH].find(p => p && existsSync(p))
// BROWSER=webkit: Safari's engine, the one every iPhone browser uses
const WEBKIT = [process.env.WEBKIT_PATH, join(process.env.HOME || '', 'Library/Caches/ms-playwright/webkit-2388/pw_run.sh')].find(p => p && existsSync(p))
const browser = process.env.BROWSER === 'webkit' ? await webkit.launch({ executablePath: WEBKIT }) : await chromium.launch({ executablePath: CHROME })
const ctx = await browser.newContext({
  viewport: { width: VW, height: VH }, deviceScaleFactor: Number(process.env.SCALE || 2), isMobile: true, hasTouch: true, colorScheme: 'light',
  // AUDIO=1 plays as iOS 27, where Web Speech is silent and every sentence is a Gemini TTS request
  userAgent: process.env.AUDIO
    ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
    : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
})
await ctx.addInitScript(() => {
  // AUDIO=1: every play of the audio engine reports how long it waited (lib/audioTts.js speakAudio)
  window.__ttsTrace = []
  // speech is recorded, not spoken (v7.4: with its pitch — the series' four people at four pitches)
  const log = { spoken: [], pitch: [] }
  window.__tts = log
  class U { constructor (t) { this.text = t; this.volume = 1; this.rate = 1; this.pitch = 1; this.voice = null } }
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices: () => [{ voiceURI: 'stub', name: 'Stub Samantha', lang: 'en-US', localService: true, default: true }],
    addEventListener () {}, removeEventListener () {},
    speak (u) { if (u.volume > 0) { log.spoken.push(u.text); log.pitch.push(u.pitch) } synth.speaking = true; setTimeout(() => { synth.speaking = false; u.onend?.({}) }, 30) },
    cancel () { synth.speaking = false }, pause () {}, resume () {}
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true })
})
// v7.4: the song of the week links to YouTube and must load nothing from it (no embed, no thumbnail)
const youtube = []
for (const host of ['**/*youtube.com/**', '**/*youtube-nocookie.com/**', '**/*ytimg.com/**', '**/*googlevideo.com/**', '**/youtu.be/**']) {
  await ctx.route(host, r => { youtube.push(r.request().url()); return r.abort() })
}
await ctx.route('**/registerSW.js', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }))
await ctx.route('**/sw.js', r => r.fulfill({ status: 404, body: '' }))
await ctx.route('**/version.json*', r => r.fulfill({ status: 404, body: '' }))
await ctx.route('**/*.supabase.co/**', async route => {
  const req = route.request(); const url = new URL(req.url()); const path = url.pathname
  const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) })
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } })
  if (path.includes('/auth/v1/token')) return json(SESSION())
  if (path.includes('/auth/v1/user')) return json(SESSION().user)
  if (path.includes('/auth/v1/')) return json({})
  const table = path.replace('/rest/v1/', '').split('/')[0]
  if (table === 'coach_notes') {
    coach.reads.push({ day: dayLabel, method: req.method(), query: url.search })
    if (req.method() !== 'GET') { coach.writes++; return json({ code: '42501', details: null, hint: null, message: 'permission denied for table coach_notes' }, 403) }
    if (!coach.table) return json({ code: '42P01', details: null, hint: null, message: 'relation "public.coach_notes" does not exist' }, 404)
    const p = url.searchParams
    let rows = coach.rows.filter(r => r.user_id === USER_ID && r.visible)   // RLS
    for (const [k, v] of p) if (!['select', 'order', 'limit'].includes(k) && v.startsWith('eq.')) rows = rows.filter(r => String(r[k]) === v.slice(3))
    const order = (p.get('order') || '').split(',').filter(Boolean).map(o => o.split('.'))
    rows = [...rows].sort((a, b) => { for (const [c, dir] of order) { const x = a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0; if (x) return dir === 'desc' ? -x : x } return 0 })
    if (p.get('limit')) rows = rows.slice(0, Number(p.get('limit')))
    const cols = (p.get('select') || '*').split(',').map(c => c.trim())
    return json(cols.includes('*') ? rows : rows.map(r => Object.fromEntries(cols.map(c => [c, r[c]]))))
  }
  if (!(table in db)) return json([])
  const q = url.searchParams
  const eq = (row, k) => { const v = q.get(k); return !v?.startsWith('eq.') || String(row[k]) === v.slice(3) }
  if (req.method() === 'GET') {
    // slowCards: the learner's cards take this long to arrive (a lesson opened by a reload has to wait for them);
    // set back to 0, a request that is waiting is answered at once
    if (table === 'card_progress') { const until = Date.now() + slowCards; while (slowCards && Date.now() < until) await new Promise(r => setTimeout(r, 100)) }
    let rows = db[table].filter(r => eq(r, 'day') && eq(r, 'grammar_id'))
    if (table === 'error_log' && q.get('resolved_at') === 'is.null') rows = rows.filter(r => !r.resolved_at)
    if (table === 'grammar_progress' && q.get('grammar_id')?.startsWith('like.')) { const pre = q.get('grammar_id').slice(5).replace('%', ''); rows = rows.filter(r => String(r.grammar_id).startsWith(pre)) }
    const single = (req.headers().accept || '').includes('vnd.pgrst.object')
    return single ? json(rows.at(-1) ?? null) : json(rows)
  }
  let body = []
  try { body = JSON.parse(req.postData() || '[]') } catch { /* ignore */ }
  const arr = Array.isArray(body) ? body : [body]
  if (req.method() === 'POST') {
    const keys = KEYS[table]
    for (const row of arr) {
      if (table === 'error_log') { db.error_log.push({ id: errId++, resolved_at: null, ...row }); continue }
      const i = keys ? db[table].findIndex(r => keys.every(k => String(r[k]) === String(row[k]))) : -1
      if (i >= 0) db[table][i] = { ...db[table][i], ...row }; else db[table].push(row)
    }
    return json([])
  }
  if (req.method() === 'PATCH' && table === 'error_log') {
    const list = (q.get('id') || '').replace(/^(eq\.|in\.\()/, '').replace(/\)$/, '').split(',')
    for (const r of db.error_log) if (list.includes(String(r.id))) Object.assign(r, arr[0])
    return json([])
  }
  if (req.method() === 'DELETE' && table === 'card_progress') {
    const list = (q.get('word_id') || '').replace(/^in\.\(/, '').replace(/\)$/, '').split(',')
    db.card_progress = db.card_progress.filter(r => !list.includes(String(r.word_id)))
  }
  return json([])
})
const ai = { calls: 0, tutor: 0, tts: {}, rpm: {}, limited: 0, ttsBy: {} }   // tts: day → [texts asked for]
const TTS_MS = Number(process.env.TTS_MS || 0)
const TAP = !!process.env.TAP
const PACE = Number(process.env.PACE || 0)
const TTS_RPM = Number(process.env.TTS_RPM || 0)
// the key's speech models (the real one has five: 3.8 flash, 3.8 flash-lite, 3.1 flash, 2.5 flash, 2.5 pro)
const TTS_MODELS = process.env.AUDIO ? ['gemini-9-flash-tts', 'gemini-9-flash-lite-tts', 'gemini-8-flash-tts', 'gemini-7-flash-tts', 'gemini-7-pro-tts'].slice(0, Number(process.env.TTS_MODELS || 1)) : []
let dayLabel = 'setup'
const SILENCE = Buffer.alloc(9600).toString('base64')   // 0.2 s of 24 kHz 16-bit PCM
await ctx.route('**/generativelanguage.googleapis.com/**', async route => {
  const req = route.request(); ai.calls++
  const j = b => route.fulfill({ contentType: 'application/json', body: JSON.stringify(b) })
  if (req.method() === 'GET') return j({ models: [...TTS_MODELS.map(n => ({ name: `models/${n}`, supportedGenerationMethods: ['generateContent'] })), { name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-9-flash-lite', supportedGenerationMethods: ['generateContent'] }] })
  const body = req.postData() || ''
  if (body.includes('"AUDIO"')) {
    if (!process.env.AUDIO) return route.fulfill({ status: 429, body: '{}' })
    let text = ''; try { text = JSON.parse(body).contents?.[0]?.parts?.map(p => p.text).join(' ') || '' } catch { /* keep '' */ }
    // TTS_RPM: Google's per-minute limit, per model (as the real key has: 10)
    const model = (url => decodeURIComponent(url.split('/models/')[1] || '').split(':')[0])(req.url())
    const now = Date.now()
    const hits = (ai.rpm[model] = (ai.rpm[model] || []).filter(t => now - t < 60000))
    if (TTS_RPM && hits.length >= TTS_RPM) {
      ai.limited++
      return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: { code: 429, message: 'You exceeded your current quota. Quota exceeded for metric: generativelanguage.googleapis.com/generate_requests_per_model, limit: 10 per minute (GenerateRequestsPerMinutePerProjectPerModel)', status: 'RESOURCE_EXHAUSTED', details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: `${Math.ceil((hits[0] + 60000 - now) / 1000)}s` }] } }) })
    }
    hits.push(now)
    ;(ai.tts[dayLabel] = ai.tts[dayLabel] || []).push(text)
    ;(ai.ttsBy[model] = (ai.ttsBy[model] || 0) + 1)
    // TTS_MS: how long the model takes to make a sentence (2.7–5.4 s measured on the real key)
    if (TTS_MS) await new Promise(r => setTimeout(r, TTS_MS))
    return j({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: SILENCE } }] } }] })
  }
  if (body.includes('寫三行')) { ai.tutor++; return j({ candidates: [{ content: { parts: [{ text: '這一格前面有冠詞，要放名詞。\n動詞用在主詞後面，名詞用在冠詞後面。\n看空格前一個字就能判斷詞性。' }] } }] }) }
  // everything else the day may ask for is declined: the app has to cope
  return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { message: 'stub: unavailable' } }) })
})

const page = await ctx.newPage()
const errors = []
const NOISE = /bad HTTP response code \(404\)|Failed to load resource: the server responded with a status of (404|429|503)|stub: unavailable/
const vueWarns = new Map()   // a development build only: what the templates use and the scripts never define
const consoleAll = []        // v7.5: every message, noise included (what the missing coach_notes table may have caused)
page.on('console', m => {
  consoleAll.push({ type: m.type(), text: m.text().slice(0, 300), url: m.location()?.url || '' })
  // the same cut-off requests may also be reported on the console (counted with the page errors below)
  if (m.type() === 'error' && /due to access control checks/.test(m.text()) && Date.now() - navAt < 20000) { cutOff.push({ day: dayLabel, url: m.text().split(' due to')[0], audio: /\/audio\//.test(m.text()) }); return }
  if (m.type() === 'error' && !NOISE.test(m.text())) errors.push(m.text().slice(0, 300))
  if (m.type() === 'warning' && m.text().startsWith('[Vue warn]')) { const k = m.text().split('\n')[0].slice(0, 200); vueWarns.set(k, (vueWarns.get(k) || 0) + 1) }
})
// WebKit reports a request that a page load cut off as a page error, "… due to access control checks" — the
// day's audio being fetched ahead, a read held back on purpose (slowCards), an answer's write. Such a message
// is counted, not failed, only within 20 s of a reload (or a load of another page) THIS SCRIPT made — a page
// load the app made itself does not count. Audio fetched ahead is counted and printed (the day's first reloads
// cut a burst of it: 20–170 a run in WebKit); requests for data, at most CUT_MAX a run.
let navAt = -1e9
const cutOff = []
const CUT_MAX = 10
{
  const reload = page.reload.bind(page); const go = page.goto.bind(page)
  page.reload = (...a) => { navAt = Date.now(); return reload(...a) }
  // a change of the hash only is not a page load — but in WebKit this script's goto cancels what is on its way
  // all the same (v8: the morning's refresh of the cards, asked for when the clock moves on, cut by the goto to
  // #/ made while the home screen waits for its coach's note), so every goto of this script opens the window
  page.goto = (url, ...a) => { navAt = Date.now(); return go(url, ...a) }
}
page.on('pageerror', e => {
  const m = String(e.message)
  if (/due to access control checks/.test(m) && Date.now() - navAt < 20000) { cutOff.push({ day: dayLabel, url: m.split(' due to')[0], audio: /\/audio\//.test(m) }); return }
  // (where: the day, and how long after this script's last page load — a cut-off outside the window says which)
  errors.push(`PAGEERROR (${dayLabel}, ${Math.round((Date.now() - navAt) / 1000)} s after this script's last page load, at ${page.url().split('#')[1] || '/'}): ` + m.slice(0, 300))
})
const pending = new Set()
// requests on their way (a reload made by this script waits for them where nothing depends on its timing)
page.on('request', r => { pending.add(r) })
for (const ev of ['requestfinished', 'requestfailed']) page.on(ev, r => { pending.delete(r) })
const quiet = async (ms = 8000) => { for (let t = 0; t < ms && pending.size > 0; t += 100) await page.waitForTimeout(100) }

/* ---------------- checks ---------------- */
const checks = []
const check = (name, pass, detail = '') => { checks.push([name, !!pass, detail]); if (!pass) console.log(`  FAIL ${name}  → ${detail}`) }
const seenShots = new Set()
async function shot (name) {
  const wide = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)
  if (wide > 1) check(`no horizontal overflow on ${name}`, false, `${wide}px wider than the screen`)
  if (!SHOTS || seenShots.has(name)) return
  seenShots.add(name)
  await page.screenshot({ path: join(SHOTS, `${String(seenShots.size).padStart(2, '0')}-${String(name).replace(/[\\/]/g, '-')}.png`) })
}
const vis = async sel => page.locator(sel).first().isVisible().catch(() => false)
const tap = async (sel, o = {}) => { const l = page.locator(sel).first(); if (await l.isVisible().catch(() => false)) { await l.click({ timeout: 2000, ...o }).catch(() => {}); return true } return false }
const routeNow = () => page.evaluate(() => location.hash.replace(/^#/, '').split('?')[0] || '/')
const pinia = fn => page.evaluate(fn)

/* ---------------- the vocabulary player ---------------- */
const stats = { word: 0, right: 0, wrong: 0, idk: 0, guess: 0, retry: 0, mismatch: 0, also: 0, twin: 0, cueless: 0, helped: 0, kinds: {}, causes: {}, askShown: 0, asked: 0, askAnswered: 0, noteNow: 0 }
/** Read the word task on screen and say what the right answer is. */
async function readTask () {
  return page.evaluate(() => {
    const g = document.querySelector('.wg'); if (!g) return null
    const kind = [...g.classList].find(c => c.startsWith('wg--') && !/right|wrong/.test(c))?.slice(4)
    const text = sel => g.querySelector(sel)?.textContent || ''
    const sent = g.querySelector('.wg__sentence')
    let before = ''; let after = ''; let marked = ''
    if (sent) {
      const parts = [...sent.children]
      const gi = parts.findIndex(e => e.matches('.wg__gap, .wg__mark'))
      before = parts.slice(0, gi).map(e => e.textContent).join(''); after = parts.slice(gi + 1).map(e => e.textContent).join('')
      marked = sent.querySelector('.wg__mark')?.textContent || ''
    }
    return {
      kind, before, after, marked, word: text('.wg__word'),
      cue: (g.querySelector('.wg__gap')?.textContent || '').replace(/[^A-Za-z']/g, '').toLowerCase(),
      askZh: text('.wg__zh'), nudged: !!g.querySelector('.wg__nudge'),
      zh: [...g.querySelectorAll('.wg__grid .opt__zh')].map(e => e.textContent.trim()),
      en: [...g.querySelectorAll('.wg__list .optw')].map(e => e.textContent.trim()),
      tiles: [...g.querySelectorAll('.tiles .tile')].map(e => e.textContent.trim()),
      slots: g.querySelectorAll('.slots .slot').length,
      retry: !!g.querySelector('.wg__retry:not(.wg__nudge)'), exam: !g.querySelector('.wg__worth'),
      spoken: (window.__tts?.spoken || []).slice(-3)
    }
  })
}
function solve (t) {
  const key = squish(t.before) + '|' + squish(t.after)
  if (t.kind === 'colloc') {
    // the words that make this phrase with this meaning; the printed letter picks one
    const same = (frames.get(key) || []).filter(c => c.zh === zhKey(t.askZh))
    const mine = same.filter(c => c.answer.startsWith(t.cue))
    if (mine.length) return { ...mine[0], twins: mine.slice(1).map(c => c.answer), alts: same.filter(c => !c.answer.startsWith(t.cue)).map(c => c.answer) }
    return null
  }
  // more than one word can have this sentence: the screen tells which (its tiles, its letter, its options)
  const letters = t.tiles.join('')
  const fits = c => (!t.tiles.length || [...c.answer].every(ch => letters.split(ch).length - 1 >= c.answer.split(ch).length - 1)) &&
    (!t.cue || c.answer.startsWith(t.cue)) && (!t.en.length || t.en.includes(c.head) || t.en.includes(c.answer))
  const same = cuts.get(key) || []
  let hit = same.find(fits) || same[0]
  if (!hit && t.marked) { const id = lookup(t.marked); if (id) hit = { id, head: headOf.get(id), answer: t.marked.toLowerCase() } }
  if (!hit && t.word) { const id = lookup(t.word); if (id) hit = { id, head: headOf.get(id), answer: t.word.toLowerCase() } }
  if (!hit && (t.kind === 'listen')) {
    // the word that was spoken: the last single word the engine was handed
    const said = [...t.spoken].reverse().find(s => /^[a-z']+$/i.test(s.trim()))
    const id = said && lookup(said); if (id) hit = { id, head: headOf.get(id), answer: said.toLowerCase() }
  }
  return hit || null
}
async function playWord () {
  const t = await readTask()
  if (!t || !t.kind) return false
  // PACE=ms: read the question first, the way a learner does (the speech measurement needs a human pace);
  // on the paper at least half a second — it ignores a tap the instant an item appears (a double tap)
  if (PACE) await page.waitForTimeout(PACE)
  else if (t.exam) await page.waitForTimeout(450)
  const hit = solve(t)
  stats.word++; stats.kinds[t.kind] = (stats.kinds[t.kind] || 0) + 1
  if (t.kind === 'type' || t.kind === 'colloc') check('a typed gap prints the first letter of its word', t.cue.length === 1 && (!hit || hit.answer.startsWith(t.cue)), `${t.kind} ${hit?.head}: gap shows "${t.cue}"`)
  if (t.kind === 'colloc' && !hit) check('the collocation on screen is in the dictionary', false, `${t.before}＿${t.after} ${t.askZh}`)
  if (stats.kinds[t.kind] === 1) await shot(`word-${t.kind}`)
  // the two cards put in the deck for it are answered the way they were put there for, once
  const special = !!hit && !t.exam && ((hit.alts?.length && stats.also === 0) || (hit.twins?.length && stats.twin === 0))
  const miss = !hit || (!special && chance(WRONG))
  let helped = false
  let expect = !miss
  const settle = async () => { await page.waitForTimeout(90) }

  if (t.zh.length || t.en.length) {
    const opts = t.zh.length ? t.zh : t.en
    const sel = t.zh.length ? '.wg__grid .opt' : '.wg__list .optw'
    // the option is the word's two senses (no sentence) or the one sense its sentence uses
    const mine = hit ? glossesOf(hit.id) : []
    const rightIdx = !hit ? -1 : t.zh.length
      ? (opts.indexOf(fullOf(hit.id)) >= 0 ? opts.indexOf(fullOf(hit.id)) : opts.findIndex(o => mine.includes(o)))
      : opts.indexOf(hit.head)
    if (hit && t.zh.length) {
      const also = opts.filter((o, k) => k !== rightIdx && o.split('；').some(g => mine.includes(g)))
      if (also.length) check('no second option carries one of the answer\'s meanings', false, `${t.kind} ${hit.head}: ${opts.join(' | ')}`)
    }
    if (hit && rightIdx < 0) { stats.mismatch++; check('the right answer is among the options', false, `${t.kind} ${hit.head}: ${opts.join(' | ')}`) }
    const mode = miss ? (chance(0.35) ? 'idk' : chance(0.3) ? 'guess-wrong' : 'wrong') : (!t.exam && chance(0.12) ? 'guess-right' : 'right')
    if (mode === 'idk') { stats.idk++; expect = false; await tap('.wg__idk') } else {
      if (mode.startsWith('guess') && !t.exam) { stats.guess++; await tap('.wg__guess') }
      let i = rightIdx
      if (mode.endsWith('wrong') || rightIdx < 0) { i = (Math.max(0, rightIdx) + 1 + Math.floor(rand() * (opts.length - 1))) % opts.length; expect = false }
      await page.locator(sel).nth(i).click().catch(() => {})
    }
  } else if (t.tiles.length) {
    const spell = async word => {
      // a letter already on the board that is not locked there goes back first
      for (let k = 0; k < 12; k++) {
        const placed = page.locator('.slots .slot.slot--on:not(.slot--lock)').first()
        if (!(await placed.isVisible().catch(() => false))) break
        await placed.click({ timeout: 1000 }).catch(() => {})
      }
      for (const ch of word) {
        const btn = page.locator('.tiles .tile', { hasText: new RegExp(`^${ch}$`) }).first()
        // the tiles of a new word are a frame behind the word itself
        if (!(await btn.waitFor({ state: 'visible', timeout: 1500 }).then(() => true).catch(() => false))) return
        await btn.click().catch(() => {})
      }
    }
    if (!hit || (miss && chance(0.4))) { stats.idk++; expect = false; await tap('.wg__idk') } else if (miss) {
      // a misspelling: two letters swapped, then one more try (sometimes right, sometimes given up)
      const w = hit.head; const k = Math.max(0, Math.floor(rand() * (w.length - 1)))
      const bad = w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2)
      expect = false
      if (bad === w) { await tap('.wg__idk') } else {
        await spell(bad); await settle()
        if (await vis('.wg__retry')) {
          stats.retry++
          if (stats.retry === 1) await shot('word-retry')
          if (chance(0.6)) { const left = await page.locator('.slots .slot:not(.slot--lock)').count(); void left; const t2 = await readTask(); await spell(t2.tiles.filter(Boolean).length ? remaining(w, await lockedLetters()) : '') } else await tap('.wg__idk')
          // whatever is still open after the second try
          if (!(await vis('.as'))) { await tap('.wg__idk') }
        }
      }
    } else if (!t.exam && (stats.helped === 0 || chance(0.2))) {
      // asks for help first: the sound, then a letter — still right, but helped (the first spelling of the run
      // always does: on a short run one time in five may be never)
      stats.helped++; helped = true
      await tap('.wg__help'); await page.waitForTimeout(80)
      if (await tap('.wg__help:has(b)')) await page.waitForTimeout(80)
      if (stats.helped === 1) await shot('word-help')
      await spell(remaining(hit.head, await lockedLetters()))
    } else await spell(hit.head)
  } else {
    // typed: type / form / colloc / dictation
    const input = page.locator('.wg__input')
    const type = async text => { await input.fill(text); await input.press('Enter') }
    if (!hit || (miss && chance(0.35))) { stats.idk++; expect = false; await tap('.wg__idk') } else if (miss) {
      expect = false
      const wrongText = chance(0.5) ? hit.answer.slice(0, -1) + (hit.answer.endsWith('x') ? 'z' : 'x') : 'banana'
      await type(wrongText); await settle()
      if (await vis('.wg__retry')) { stats.retry++; if (chance(0.6)) await type(hit.answer); else await tap('.wg__idk') }
    } else {
      // another word that makes the same phrase is "right too", and costs nothing
      if (hit.alts?.length && !t.exam) {
        stats.also++
        await type(hit.alts[0]); await settle()
        const now = await readTask()
        check('another right collocation is answered "right too", not marked', !!now?.nudged && !(await vis('.as')) && !now.retry, `${hit.alts[0]} for ${hit.head} (${t.before}＿${t.after})`)
        if (stats.also === 1) await shot('word-also')
      }
      // a word that the printed letter cannot tell from the answer is the answer
      if (hit.twins?.length && (stats.twin === 0 || chance(0.5))) { stats.twin++; await type(hit.twins[0]) }
      // the printed first letter may be typed again or left out
      else if (t.cue && hit.answer.startsWith(t.cue) && hit.answer.length > 2 && chance(0.3)) { stats.cueless++; await type(hit.answer.slice(t.cue.length)) }
      else await type(hit.answer)
    }
  }
  await settle()
  if (t.exam) return true     // no sheet in the paper
  // the sheet: what did the app decide?
  await page.locator('.as').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
  const verdictRight = await vis('.as--right')
  if (hit && verdictRight !== expect) {
    stats.mismatch++
    // what was on the screen when it disagreed
    const seen = await page.evaluate(() => {
      const g = document.querySelector('.wg'); const q = sel => [...(g?.querySelectorAll(sel) || [])].map(e => e.textContent.trim()).join('')
      return { cls: g?.className, sheet: document.querySelector('.as')?.className || 'no sheet', slots: q('.slots .slot'), tiles: q('.tiles .tile'), input: g?.querySelector('.wg__input')?.value, retry: q('.wg__retry'), sentence: q('.wg__sentence') }
    }).catch(() => ({}))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `mismatch-${stats.mismatch}-${hit.head}.png`) }).catch(() => {})
    check('the app marks an answer the way the dictionary does', false, `${t.kind} ${hit.head}: expected ${expect ? 'right' : 'wrong'}, sheet says ${verdictRight ? 'right' : 'wrong'} — ${JSON.stringify(seen)} — read as ${JSON.stringify({ before: t.before, after: t.after, tiles: t.tiles, retry: t.retry })}`)
  }
  if (helped && verdictRight) {
    const said = (await page.locator('.as__verdict').first().textContent().catch(() => '') || '').trim()
    check('an answer given with help is right, and says it was helped', said.includes('提示'), `${hit?.head}: "${said}"`)
  }
  if (verdictRight) stats.right++; else {
    stats.wrong++
    const tag = (await page.locator('.as .why__tag').first().textContent().catch(() => '') || '').trim()
    const head = (await page.locator('.as .why__head').first().textContent().catch(() => '') || '').trim()
    if (!tag || head.length < 6) check('a wrong answer is told why', false, `${t.kind} ${hit?.head}: tag "${tag}" head "${head}"`)
    stats.causes[tag] = (stats.causes[tag] || 0) + 1
    if (stats.causes[tag] === 1) { await page.waitForTimeout(250); await shot(`why-${Object.keys(stats.causes).length}`) }
    // v7.3: the tutor is asked at once about a wrong idea; about a slip only if 問老師 is tapped
    await page.waitForTimeout(120)
    if (await vis('.as .tutor')) stats.noteNow++
    else if (await vis('.as .tutor-ask')) {
      stats.askShown++
      if (stats.asked < 6 && chance(0.5)) {
        stats.asked++
        const before = ai.tutor
        await tap('.as .tutor-ask')
        await page.locator('.as .tutor p').first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {})
        if (await vis('.as .tutor p') && !(await vis('.as .tutor-ask'))) stats.askAnswered++
        else check('問老師 brings the note', false, `${t.kind} ${hit?.head}: requests ${before} → ${ai.tutor}`)
      }
    }
  }
  if (TAP) await listenTo('.as .reveal__ex .audio')
  await tap('.as__next')
  await page.waitForTimeout(60)
  return true
}
/**
 * TAP=1: press a sentence's speaker the way a learner does, and wait until it
 * has played (or 12 s) — how long it waited is in the app's trace.
 */
const tapped = new Set()
async function listenTo (sel) {
  const b = page.locator(sel).first()
  if (!(await b.isVisible().catch(() => false))) return false
  const key = await b.getAttribute('aria-label').catch(() => '')
  if (!key || tapped.has(key)) return false
  tapped.add(key)
  // a learner reads the line before pressing its speaker
  if (PACE) await page.waitForTimeout(Math.min(2500, PACE / 2))
  const n = await page.evaluate(() => (window.__ttsTrace || []).length)
  await b.click({ timeout: 1500 }).catch(() => {})
  await page.waitForFunction(k => (window.__ttsTrace || []).length > k, n, { timeout: 12000 }).catch(() => {})
  return true
}
async function lockedLetters () { return page.evaluate(() => [...document.querySelectorAll('.slots .slot')].map(s => (s.classList.contains('slot--lock') ? s.textContent.trim() : ''))) }
function remaining (word, locked) { return [...word].filter((ch, i) => locked[i] !== ch).join('') }

/* ---------------- everything else: a hurried thumb ---------------- */
const PRESS = [
  '.as__next',
  '.sortbtn:not([disabled])', '.qopt:not([disabled])', '.popt:not([disabled])', '.dopt:not([disabled])', '.zone:not([disabled])',
  '.sortrow:not(:has(.bkt--on)) .bkt:not([disabled])',
  '.tapw:not([disabled])', '.tok:not(.tok--on):not([disabled])', '.wtile:not(.wtile--on)',
  '.mcard:not([disabled]):not(.mcard--done):not(.mcard--right)', '.opt:not([disabled])', '.optw:not([disabled])', '.gopt:not([disabled])', '.quiz__opt:not([disabled])', '.seqbank .seqcard',
  '.split__gap', 'button.lt:not([disabled])', '.tile:not([disabled])', '.topic:not([disabled])',
  '.abc__btn:not([disabled])', '.pill:not([disabled]):not(.pill--used)', '.unit--next', '.book', '.tick'
]
const FORWARD = ['button:has-text("不等評分")', '.btn--primary:not([disabled])', '.btn--ink:not([disabled])', 'button:has-text("看答案")', '.guess__skip', '.review__skip', '.lab__skip', '.lis__skip', 'button:has-text("跳過這個階段")', 'button:has-text("跳過")', 'button:has-text("下一")', 'button:has-text("繼續")', 'button:has-text("完成")', 'button:has-text("我不想猜")']
let lastClickError = ''
let talkFailSeen = false
async function thumb () {
  // A word on the screen belongs to the vocabulary player. The thumb only
  // closes its answer sheet: a sheet that closes by itself between two looks
  // used to leave the thumb pressing the NEXT word's letter tiles.
  if (await vis('.wg')) {
    if (await vis('.as')) { await tap('.as__next'); return '.as__next' }
    return 'word: wait'
  }
  // TAP=1: the new word's first example, and each line of the story, are listened to once
  if (TAP && await listenTo('.meet__ex .audio')) return 'listen: example'
  if (TAP && await listenTo('.lines .line .audio')) return 'listen: story line'
  // the conversation: say something, and end it as soon as the screen lets us
  // v8.0 QA: a reply on its way is waited for (the thumb used to leave by 跳過 while the AI was retrying)
  if (await vis('.bub--typing')) { await page.waitForTimeout(200); return 'talk: waiting for the reply' }
  if (await vis('.comp__box')) {
    // v8.0 QA: the AI could not be reached — said in the conversation, in words a learner reads, not in a toast
    // over the composer; the way out on a row of its own
    if (await vis('.failnote') && !talkFailSeen) {
      talkFailSeen = true
      await shot('talk-failed')
      check('talk: an unreachable AI is a line in the conversation, with the way out on its own row and no toast', (await textOf('.failnote')) === 'AI 現在連不上，等一下再送一次' && (await vis('.comp > .comp__out')) && !(await vis('.toast')), `"${await textOf('.failnote')}" · own row ${await vis('.comp > .comp__out')} · toast ${await vis('.toast')}`)
    }
    if (await tap('.pill--end')) return 'talk: end'
    await page.locator('.comp__box').fill('I would like to join, please.').catch(() => {})
    if (await tap('.comp__send:not([disabled])')) { await page.waitForTimeout(250); return 'talk: send' }
  }
  // the listening bubbles: pop the word that was just said (they move: no waiting for them to hold still)
  if (await vis('.tank .bub')) {
    const said = await page.evaluate(() => (window.__tts?.spoken || []).slice(-1)[0] || '')
    const texts = await page.evaluate(() => [...document.querySelectorAll('.tank .bub')].map(e => e.textContent.trim().toLowerCase()))
    let k = texts.indexOf(String(said).trim().toLowerCase())
    if (k < 0 || chance(0.15)) k = Math.floor(rand() * texts.length)
    await page.locator('.tank .bub').nth(k).dispatchEvent('click').catch(() => {})
    await page.waitForTimeout(120)
    return `bubble: ${texts[k]}`
  }
  // the memory game: a word and its meaning; the player knows the dictionary and sometimes guesses
  if (await vis('.card3')) {
    const cards = await page.evaluate(() => [...document.querySelectorAll('.card3')].map((e, i) => ({ i, text: e.querySelector('.card3__face')?.textContent.trim() || '', en: !!e.querySelector('.card3__face--en'), shut: !e.classList.contains('card3--open') && !e.classList.contains('card3--done') })))
    const shut = cards.filter(c => c.shut)
    if (shut.length) {
      let pair = null
      for (const c of shut.filter(x => x.en)) {
        const id = lookup(c.text); if (!id) continue
        const mine = [...glossesOf(id), fullOf(id)]
        const z = shut.find(x => !x.en && mine.includes(x.text))
        if (z) { pair = [c, z]; break }
      }
      if (!pair || chance(0.2)) pair = [shut[Math.floor(rand() * shut.length)], shut[Math.floor(rand() * shut.length)]]
      for (const c of pair) { await page.locator('.card3').nth(c.i).click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(140) }
      // v8.0 QA: two cards turned (after the 0.35 s turn): only their faces show, the rest only their backs
      if (SHOTS && !seenShots.has('memory-open')) { await page.waitForTimeout(250); await shot('memory-open') }
      await page.waitForTimeout(700)
      return `memory: ${pair.map(c => c.text).join(' + ')}`
    }
  }
  // the story's word hunt: find each listed word in the text (went counts for go)
  if (await vis('.huntbox')) {
    const want = await page.evaluate(() => [...document.querySelectorAll('.targets .target:not(.target--found)')].map(e => e.textContent.trim().toLowerCase()))
    const toks = await page.evaluate(() => [...document.querySelectorAll('.huntbox .tt__w')].map(e => e.textContent.trim().toLowerCase()))
    for (const w of want) {
      const id = lookup(w)
      const k = toks.findIndex(t => t === w || (id && lookup(t) === id))
      if (k >= 0) { await page.locator('.huntbox .tt__w').nth(k).click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(80); return `hunt: ${w}` }
    }
    if (await tap('.story__skip')) return 'hunt: give up'
  }
  // v8.0 QA: a long word to cut (nine letters or more) is on one line, nothing wider than the card
  if (!seenShots.has('split-long') && await vis('.split')) {
    const sp = await page.evaluate(() => { const e = document.querySelector('.split'); const ch = [...e.querySelectorAll('.split__ch')]; return { n: ch.length, rows: new Set(ch.map(c => Math.round(c.getBoundingClientRect().top))).size, over: e.scrollWidth - e.clientWidth } })
    if (sp.n >= 9) { await shot('split-long'); check('切切看: a long word stays on one line inside its card', sp.rows === 1 && sp.over <= 1, JSON.stringify(sp)) }
  }
  // a control that toggles is pressed once, then the screen's own button
  if (await vis('.split__gap--on') && await tap('.btn--primary:not([disabled])')) return 'split: done'
  for (const sel of PRESS) {
    const l = page.locator(sel)
    const n = await l.count().catch(() => 0)
    if (!n) continue
    const el = l.nth(Math.floor(rand() * n))
    if (await el.isVisible().catch(() => false)) { lastClickError = ''; await el.click({ timeout: 1500 }).catch(e => { lastClickError = String(e?.message || e).split('\n').slice(0, 6).join(' / ').slice(0, 400) }); return sel }
  }
  for (const sel of FORWARD) if (await tap(sel)) return sel
  return null
}

/** Play whatever phase is open until the app is back on the home screen. */
async function playPhase (label) {
  let idle = 0; let last = ''
  // one press of 開始 can run the rest of the day: each phase hands on to the next
  for (let step = 0; step < Number(process.env.STEPS || 6000); step++) {
    const r = await routeNow()
    if (r === '/') return true
    const sig = r + '|' + await page.evaluate(() => (document.querySelector('main')?.innerText.slice(0, 160) || '') + '|' + document.querySelectorAll('[class*="--done"], [class*="--found"], [class*="--open"], [class*="--on"], [class*="--right"]').length)
    idle = sig === last ? idle + 1 : 0; last = sig
    if (idle > 40) {
      await shot(`stuck-${label}`)
      // what a tap in the middle of the screen would actually land on
      const under = await page.evaluate(() => [0.25, 0.4, 0.55, 0.7].map(f => { const e = document.elementFromPoint(innerWidth / 2, innerHeight * f); return e ? `${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 2).join('.')}` : 'nothing' }).join(' | ')).catch(() => '')
      const t0 = Date.now(); await page.evaluate(() => 1).catch(() => {})
      check(`${label}: the screen keeps responding`, false, `no way forward on ${r}: ${sig.slice(0, 120).replace(/\n/g, ' ')} — a tap lands on: ${under} — the page answers in ${Date.now() - t0} ms — last press: ${lastClickError || 'went through'}`)
      await page.goto(URL0 + '#/'); return false
    }
    // v7.4: the day's episode, handed on to by the period before it, is played by the series player
    if (r === '/series' && !series.days.some(d => d.tag === dayLabel) && (await page.evaluate(() => location.hash.includes('phase=1')))) {
      await page.locator('.cov__title').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
      if (await vis('.cov__title')) { await playSeries(dayLabel); continue }
    }
    // v8.0 QA: a screen is captured once it has finished appearing (the page-enter fade over, and a moment more)
    if (step % 12 === 0 && SHOTS) { await page.waitForFunction(() => !document.querySelector('.page-enter-active'), null, { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(300) }
    if (step % 12 === 0) await shot(`${r.slice(1) || 'home'}-${(await page.evaluate(() => document.querySelector('main')?.className.split(' ').pop() + '-' + (document.querySelector('.chip, .step, .phase__t, h1, h2')?.textContent || '').trim().slice(0, 8))).replace(/[^\w\u4e00-\u9fff-]/g, '')}`)
    if (await vis('.wg') && !(await vis('.as'))) { if (await playWord()) continue }
    const pressed = await thumb()
    if (process.env.TRACE && step < Number(process.env.TRACE)) console.log(`    ${step} ${r} ← ${pressed}  | ${sig.slice(r.length + 1, r.length + 60).replace(/\n/g, ' ')}`)
    if (!pressed) {
      // nothing to press: the summary and result screens end on a link home
      if (!(await tap('a.btn--primary')) && !(await tap('a.btn'))) await page.waitForTimeout(150)
    }
    await page.waitForTimeout(pressed === '.as__next' ? 70 : 35)
  }
  check(`${label}: finishes`, false, 'more than 6000 steps')
  await page.goto(URL0 + '#/')
  return false
}

/* ---------------- v7.3.1: the stock-taking (盤點) ---------------- */
// (the sets: every word ever answered that way; `verdict`: how a word was answered the last time. A word can be
// taken stock of again — missed, then passed in the review, then left a fortnight overdue once more.)
const stock = { sittings: 0, right: new Set(), slow: new Set(), wrong: new Set(), idk: new Set(), verdict: new Map(), dimWrong: 0, aside: 0, tops: new Set(), doubleTap: 0, earlyNext: 0, earlyScreen: 0, screens: 0, taught: 0, reload: null, fit: 0 }
const cardRow = id => db.card_progress.find(r => r.word_id === id)
const dayRowOf = date => db.daily_log.find(r => r.day === date.toLocaleDateString('sv')) || {}
const counts = r => `${r.review_count || 0}/${r.new_count || 0}/${r.total_count || 0}/${r.correct_count || 0}`
/** The senses of a meaning as the screen shows it ("得到；獲得" → two). */
const piecesOf = zh => String(zh).split('；').filter(Boolean)

/** v7.4.1: the screen of five words and seven meanings, as it stands. */
const readStock = () => page.evaluate(() => {
  const rows = [...document.querySelectorAll('.stk__row')].map(r => {
    const w = r.querySelector('.stk__word')
    return {
      head: w?.textContent.trim() || '', now: r.classList.contains('stk__row--now'),
      mark: r.classList.contains('stk__row--pass') ? 'pass' : r.classList.contains('stk__row--miss') ? 'miss' : r.classList.contains('stk__row--gone') ? 'gone' : '',
      idk: !!r.querySelector('.stk__idk'), oneLine: !!w && w.scrollWidth <= w.clientWidth + 1 && w.getBoundingClientRect().height < 40
    }
  })
  const chips = [...document.querySelectorAll('.stk__chips .opt')].map(c => ({ text: c.textContent.trim(), used: c.classList.contains('opt--mute'), disabled: c.disabled, bottom: c.getBoundingClientRect().bottom, height: c.getBoundingClientRect().height }))
  return {
    rows, chips, header: (document.querySelector('.shead__count')?.textContent || '').replace(/\s/g, ''),
    wide: document.scrollingElement.scrollWidth - innerWidth, vh: innerHeight, sy: Math.round(scrollY),
    top: Math.round(document.querySelector('.stk__chips')?.getBoundingClientRect().top ?? -1), now: Date.now()
  }
})
const sameScreen = (a, b) => a.rows.map(r => r.head).join() === b.rows.map(r => r.head).join() && a.chips.map(c => c.text).join() === b.chips.map(c => c.text).join()
/** Wait until the screen on show is not `t` any more (another screen, the list of misses, or the result). */
const screenGone = t => page.waitForFunction(heads => {
  if (document.querySelector('.stk__teach, .stk__res')) return true
  const now = [...document.querySelectorAll('.stk__row .stk__word')].map(e => e.textContent.trim()).join()
  return now && now !== heads
}, t.rows.map(r => r.head).join(), { timeout: 4000 }).then(() => true).catch(() => false)

/** What a fresh screen must be: words of the pile, each with its one meaning, two meanings of none, all fitting. */
function checkScreen (t, bad, G) {
  const heads = t.rows.map(r => r.head)
  const ids = heads.map(h => idOfHead.get(h.toLowerCase()))
  const tag = heads.join(',')
  if (!t.rows.length || t.rows.length > 5 || t.chips.length !== t.rows.length + 2) bad.push(`${tag}: ${t.rows.length} words and ${t.chips.length} meanings`)
  if (new Set(t.chips.map(c => c.text)).size !== t.chips.length) bad.push(`${tag}: two meanings are the same — ${t.chips.map(c => c.text).join(' | ')}`)
  ids.forEach((id, k) => {
    // a word still to answer is in the pile by the rule now; one already marked has left it — it must be one answered here
    if (!id || (t.rows[k].mark ? !stock.verdict.has(id) : !isPileRow(cardRow(id), t.now))) bad.push(`${heads[k]}: not a word of the pile (${id ? JSON.stringify((({ due_at, introduced_at, last_grade, state }) => ({ due_at, introduced_at, last_grade, state }))(cardRow(id) || {})) : 'no such word'})`)
    else if (t.chips.filter(c => c.text === fullOf(id)).length !== 1) bad.push(`${heads[k]}: its meaning ${fullOf(id)} is not on the screen once — ${t.chips.map(c => c.text).join(' | ')}`)
  })
  // the two that are no word's: no sense of theirs is a sense of a word on the screen
  const own = new Set(ids.map(fullOf))
  const senses = new Set(ids.flatMap(id => glossesOf(id)))
  const spare = t.chips.filter(c => !own.has(c.text))
  if (spare.length !== 2 || spare.some(c => piecesOf(c.text).some(p => senses.has(p)))) bad.push(`${tag}: the meanings that fit none — ${spare.map(c => c.text).join(' | ')}`)
  // no two words of one screen share a meaning
  ids.forEach((a, i) => ids.forEach((b, j) => { if (i < j && a && b && piecesOf(fullOf(a)).some(p => glossesOf(b).includes(p))) bad.push(`${heads[i]} and ${heads[j]} share a meaning on one screen`) }))
  if (t.rows.some(r => !r.oneLine) || t.wide > 1) bad.push(`${tag}: a word does not fit on one line (page ${t.wide}px wider)`)
  // the five words and seven meanings on the screen at once, without scrolling (iPhone SE: VIEW=375x667)
  if (t.sy > 0 || Math.max(...t.chips.map(c => c.bottom)) > t.vh + 0.5) bad.push(`${tag}: the meanings go below the screen (${Math.round(Math.max(...t.chips.map(c => c.bottom)))} of ${t.vh}, scrolled ${t.sy})`)
  else stock.fit++
  if (t.chips.some(c => c.height < 44)) bad.push(`${tag}: a meaning is less than 44 pt tall`)
  if (G && !new RegExp(`^\\d+/${G}$`).test(t.header)) bad.push(`${tag}: the header says ${t.header}, not "n/${G}"`)
  if (t.rows.length === 5) stock.tops.add(`${t.top}/${t.sy}`)
  stock.screens++
}

/**
 * Answer the current word (or, `aside`, another word's own 不認得) one way, and see that the screen does what
 * that answer calls for. `how`: right | slow (right, after six seconds) | wrong | dim (a meaning already
 * matched, tapped for another word) | idk | aside. Returns the word's id.
 */
async function stockAnswer1 (t, how, bad, probe = false) {
  const k = how === 'aside' ? t.rows.map((r, i) => (!r.mark && !r.now ? i : -1)).filter(i => i >= 0).pop() : t.rows.findIndex(r => r.now)
  if (k == null || k < 0) return null
  const head = t.rows[k].head
  const id = idOfHead.get(head.toLowerCase())
  const right = t.chips.findIndex(c => c.text === fullOf(id))
  if (right < 0 && how !== 'aside') how = 'idk'
  if (how === 'dim' && !t.chips.some(c => c.used)) how = 'wrong'
  const nowBefore = t.rows.findIndex(r => r.now)
  let chip = -1
  if (how === 'right' || how === 'slow') {
    if (how === 'slow') await page.waitForTimeout(6100)
    chip = right
    if (probe) {
      // the second tap of a double tap — on the same meaning, and on the 不認得 that moved under the finger —
      // in the very frame the next word becomes the current one: not taken
      const p = await page.evaluate(i => new Promise(resolve => {
        document.querySelectorAll('.stk__chips .opt')[i].click()
        requestAnimationFrame(() => {
          const now = document.querySelector('.stk__row--now')
          if (!now) return resolve({ none: true })
          const h = now.querySelector('.stk__word').textContent.trim()
          document.querySelectorAll('.stk__chips .opt')[i]?.click(); now.querySelector('.stk__idk')?.click()
          setTimeout(() => {
            const r = [...document.querySelectorAll('.stk__row')].find(x => x.querySelector('.stk__word').textContent.trim() === h)
            resolve({ head: h, taken: !r || r.classList.contains('stk__row--pass') || r.classList.contains('stk__row--miss') })
          }, 60)
        })
      }), chip)
      if (!p.none) { stock.doubleTap++; if (p.taken) bad.push(`after ${head}: a tap in the moment ${p.head} became the current word was taken`) }
    } else await page.locator('.stk__chips .opt').nth(chip).click()
  } else if (how === 'wrong' || how === 'dim') {
    const cands = t.chips.map((c, i) => i).filter(i => i !== right && (how === 'dim' ? t.chips[i].used : !t.chips[i].used))
    chip = cands[Math.floor(rand() * cands.length)]
    await page.locator('.stk__chips .opt').nth(chip).click()
  } else {
    await page.locator('.stk__row').nth(k).locator('.stk__idk').click()
  }
  await page.waitForTimeout(60)
  const after = await readStock()
  if (sameScreen(after, t)) {
    const r = after.rows[k]
    const want = how === 'right' || how === 'slow' ? 'pass' : 'miss'
    if (r.mark !== want) bad.push(`${head}: answered ${how}, and the row shows "${r.mark}"`)
    if (want === 'pass' && !after.chips[chip].used) bad.push(`${head}: right, and its meaning is not dimmed`)
    if ((how === 'wrong' || how === 'dim') && after.chips[chip].used !== t.chips[chip].used) bad.push(`${head}: wrong, and the meaning tapped changed (${t.chips[chip].used} → ${after.chips[chip].used})`)
    if (after.chips.some(c => c.disabled)) bad.push(`${head}: a meaning was disabled — a dimmed one can still be tapped`)
    if (how === 'aside' && after.rows.findIndex(x => x.now) !== nowBefore) bad.push(`${head}: 不認得 on another word moved the current word`)
    if (how !== 'aside') {
      const next = after.rows.findIndex(x => x.now)
      const expect = after.rows.findIndex(x => !x.mark)
      if (next !== expect) bad.push(`${head}: after it, the current word is row ${next}, not the first unanswered (${expect})`)
    }
  }
  if (how === 'dim') stock.dimWrong++
  if (how === 'aside') stock.aside++
  stock[how === 'dim' ? 'wrong' : how === 'aside' ? 'idk' : how].add(id); stock.verdict.set(id, how === 'dim' ? 'wrong' : how === 'aside' ? 'idk' : how)
  // the screen as the answer left it (the last answer of a screen: it gives way in under half a second)
  stock.last = sameScreen(after, t) ? after : null
  // the next word takes no taps for a moment (lib/tapGuard.js): a learner reads it first anyway
  if (!stock.last?.rows.every(r => r.mark)) await page.waitForTimeout(480)
  return id
}

/**
 * Play screens until `n` words are answered (or the result is up). The first sitting's first screen is one of
 * each kind of answer, its second is all right (the next screen comes by itself); the rest as the dice fall.
 * `at.reload` / `at.home`: after that many answers, reload the page / go home, and come back.
 */
async function stockRun (n, bad, { first = false, G = 0, K = 0, at = {} } = {}) {
  const mine = { right: 0, slow: 0, miss: 0, ids: [] }
  let screenNo = 0
  while (mine.ids.length < n) {
    if (await vis('.stk__res')) break
    let t = await readStock()
    if (!t.rows.length) break
    checkScreen(t, bad, G)
    const plan = first && screenNo === 0 ? { 0: 'right', 1: 'wrong', 2: 'slow', 3: 'dim', 4: 'aside' } : null
    if (plan) await shot('stock-screen')
    // the first screen: 不認得 on the last word before anything else
    if (plan && t.rows.length === 5) { const id = await stockAnswer1(t, 'aside', bad); if (id) { mine.ids.push(id); mine.miss++ }; t = await readStock() }
    // the fourth: a learner who has read all five answers them in a run, a tap every 0.12 s — each one counts
    if (first && screenNo === 3 && !stock.fast && t.rows.length === 5 && t.rows.every(r => !r.mark) && mine.ids.length + 5 <= n) await fastScreen(t, bad, mine)
    while (mine.ids.length < n) {
      t = await readStock()
      const k = t.rows.findIndex(r => r.now)
      if (k < 0) break
      // a reload / leaving and coming back, in the middle of a screen: the same screen, as it was left
      for (const what of ['reload', 'home']) {
        if (at[what] !== mine.ids.length || stock[`did_${what}`]) continue
        stock[`did_${what}`] = true
        // (the answers' writes are let go first — sent 0.9 s after the last answer: WebKit reports a request cut
        // off by a reload as a page error, and what is checked here is the screen, not the outbox)
        if (what === 'reload') { await page.waitForTimeout(1400); await quiet(); await page.reload(); await page.waitForTimeout(300) } else { await page.goto(URL0 + '#/'); await page.waitForTimeout(400); await tap('.now__go') }
        await page.locator('.stk__intro .stk__title').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
        const intro = (await page.locator('.stk__intro').first().innerText().catch(() => '')).replace(/\s+/g, '')
        await tap('.stk__intro ~ .btn--primary'); await page.waitForTimeout(500)
        const back = await readStock()
        const same = sameScreen(back, t) && back.rows.map(r => r.mark).join() === t.rows.map(r => r.mark).join() && back.chips.map(c => c.used).join() === t.chips.map(c => c.used).join() && back.header === t.header
        stock[what] = { same, intro: intro.includes(`今天${K - mine.ids.length}個`) }
        if (!same) bad.push(`after a ${what}: another screen — ${t.rows.map(r => r.head + r.mark).join(',')} [${t.chips.map(c => c.text + (c.used ? '*' : '')).join('|')}] ${t.header} → ${back.rows.map(r => r.head + r.mark).join(',')} [${back.chips.map(c => c.text + (c.used ? '*' : '')).join('|')}] ${back.header}`)
        t = back
      }
      const how = plan ? plan[k] : first && screenNo === 1 ? 'right' : chance(WRONG) ? (chance(0.5) ? 'idk' : chance(0.3) ? 'dim' : 'wrong') : 'right'
      const id = await stockAnswer1(t, how, bad, (plan && k === 0) || (!first && screenNo === 0 && k === 0 && how === 'right'))
      if (id == null) break
      mine.ids.push(id)
      if (how === 'right') mine.right++; else if (how === 'slow') mine.slow++; else mine.miss++
      if (plan && k === 1) await shot('stock-run')
    }
    const done = stock.last
    if (mine.ids.length >= n && !done?.rows.every(r => r.mark)) break
    if (!done?.rows.every(r => r.mark)) { bad.push(`a screen was left before every word on it was answered: ${JSON.stringify(done?.rows)}`); break }
    // the screen is done: its misses are taught, or the next screen comes by itself
    const misses = done.rows.filter(r => r.mark === 'miss').map(r => r.head)
    if (misses.length) {
      const early = stock.earlyNext === 0
      if (early) {
        // 下一組 comes up where the meanings were: tapped in the frame it appears, it must not move on
        const pressed = await page.evaluate(() => new Promise(resolve => {
          const t0 = performance.now()
          const step = () => {
            const b = document.querySelector('.stk__next')
            if (b) { b.click(); return setTimeout(() => resolve({ held: !!document.querySelector('.stk__teach') }), 60) }
            if (performance.now() - t0 > 4000) return resolve({ none: true })
            requestAnimationFrame(step)
          }
          step()
        }))
        stock.earlyNext++
        if (!pressed.held) bad.push(`下一組 was taken in the moment it appeared (${JSON.stringify(pressed)})`)
      } else await page.locator('.stk__teach').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
      const list = await page.evaluate(() => [...document.querySelectorAll('.stk__reveal')].map(e => ({ head: e.querySelector('.stk__hw')?.textContent.trim() || '', text: e.innerText })))
      if (list.map(x => x.head).join() !== misses.join()) bad.push(`the list after the screen is ${list.map(x => x.head).join(',')}, the misses were ${misses.join(',')}`)
      for (const x of list) {
        const id = idOfHead.get(x.head.toLowerCase())
        if (!x.text.includes(String(seed[id]?.meanings?.[0]?.zh || '')) || !x.text.includes(seed[id]?.examples?.[0]?.en || '')) bad.push(`${x.head}: the list does not teach its meaning and a sentence — ${x.text.slice(0, 80)}`)
      }
      stock.taught += list.length
      if (first) await shot('stock-teach')
      await page.waitForTimeout(470)
      await tap('.stk__next')
      await page.waitForTimeout(80)
    } else if (stock.earlyScreen === 0) {
      // the next screen comes by itself: a tap in the frame it appears is not taken
      const p = await page.evaluate(heads => new Promise(resolve => {
        const t0 = performance.now()
        const step = () => {
          if (document.querySelector('.stk__res')) return resolve({ result: true })
          const now = [...document.querySelectorAll('.stk__row .stk__word')].map(e => e.textContent.trim()).join()
          if (now && now !== heads) {
            document.querySelectorAll('.stk__chips .opt')[0]?.click(); document.querySelector('.stk__idk')?.click()
            return setTimeout(() => resolve({ taken: !!document.querySelector('.stk__row--pass, .stk__row--miss') }), 60)
          }
          if (performance.now() - t0 > 4000) return resolve({ stuck: true })
          requestAnimationFrame(step)
        }
        step()
      }), done.rows.map(r => r.head).join())
      if (!p.result) { stock.earlyScreen++; if (p.taken || p.stuck) bad.push(`a tap in the moment the next screen came up was taken (${JSON.stringify(p)})`) }
    } else if (!(await screenGone(done))) bad.push(`${done.rows.map(r => r.head).join(',')}: all right, and the next screen did not come by itself`)
    await page.waitForTimeout(480)
    screenNo++
  }
  return mine
}

/**
 * Five meanings tapped 0.12 s apart, inside the page (nothing of this script between them): the five words'
 * own, but a spare one for the third. Each word must get the answer meant for it — none lost, none landing on
 * the next word.
 */
async function fastScreen (t, bad, mine) {
  const ids = t.rows.map(r => idOfHead.get(r.head.toLowerCase()))
  const rights = ids.map(id => t.chips.findIndex(c => c.text === fullOf(id)))
  const spare = t.chips.findIndex((c, i) => !rights.includes(i))
  if (rights.some(r => r < 0) || spare < 0) return
  const seq = rights.map((r, k) => (k === 2 ? spare : r))
  const marks = await page.evaluate(order => new Promise(resolve => {
    let k = 0
    const step = () => {
      document.querySelectorAll('.stk__chips .opt')[order[k]].click()
      if (++k < order.length) return setTimeout(step, 120)
      setTimeout(() => resolve([...document.querySelectorAll('.stk__row')].map(r => (r.classList.contains('stk__row--pass') ? 'pass' : r.classList.contains('stk__row--miss') ? 'miss' : ''))), 100)
    }
    step()
  }), seq)
  const want = seq.map((c, k) => (c === rights[k] ? 'pass' : 'miss'))
  stock.fast = { marks: marks.join(), want: want.join() }
  if (marks.join() !== want.join()) bad.push(`five answers 0.12 s apart: the rows show ${marks.join(',')}, meant ${want.join(',')}`)
  ids.forEach((id, k) => {
    mine.ids.push(id)
    if (want[k] === 'pass') { stock.right.add(id); stock.verdict.set(id, 'right'); mine.right++ } else { stock.wrong.add(id); stock.verdict.set(id, 'wrong'); mine.miss++ }
  })
  stock.last = { rows: t.rows.map((r, k) => ({ ...r, now: false, mark: marks[k] || 'miss' })), chips: t.chips }
}

/** What the result screen says, as numbers: [盤點了, 認得, 不認得]. */
const stockResult = () => page.evaluate(() => [document.querySelector('.stk__res .stk__title .num'), ...document.querySelectorAll('.stk__cells .sum__cell b')].map(e => Number(e?.textContent)))

/** The pile's cards as the app holds them (an old-format row is held converted), and the server's rows, before a batch. */
async function stockBefore (date) {
  const ids = [...new Set([...PILE, ...pileNow(await page.evaluate(() => Date.now()))])]
  const mem = await page.evaluate(ids => {
    const g = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('progress')
    return Object.fromEntries(ids.map(id => [id, g.cardOf(id) ? { ...g.cardOf(id) } : null]))
  }, ids)
  return {
    date, mem, reviews: db.review_log.length, day: { ...dayRowOf(date) }, wordRows: db.error_log.filter(e => e.kind === 'word').length, rows: db.error_log.length,
    cards: new Map(db.card_progress.filter(r => ids.includes(r.word_id)).map(r => [r.word_id, { ...r }]))
  }
}

/** The rows the stock-taking wrote, against the rows as they were (`was`) — and what it must not have written. */
async function stockRows (tag, ids, was, pileAtStart, cap) {
  await page.waitForTimeout(1400)   // the queue is sent 0.9 s after the last answer
  const now = await page.evaluate(() => Date.now())
  const bad = []
  // What an answer may never touch is compared with the server's row as it was. The rest — the rung, the
  // memory strength — with the card as the app held it: a row of the old format is written back converted.
  const KEPT = ['reps', 'lapses', 'streak', 'last_grade', 'last_reviewed_at', 'introduced_at']
  const near = (x, y) => Math.abs(Number(x) - Number(y)) < 1e-6
  const far = spreadDays(pileAtStart, cap)
  let old = 0
  for (const id of ids) {
    const a = was.cards.get(id); const m = was.mem[id]; const b = cardRow(id); const head = headOf.get(id)
    if (!a || !m || !b) { bad.push(`${head}: no row to compare`); continue }
    if (a.step_index < 100) old++
    const ahead = (Date.parse(b.due_at) - now) / DAY
    const inBook = db.error_log.slice(was.rows).filter(e => e.kind === 'word' && String(e.ref_id) === String(id))
    // this sitting's detail row (an earlier sitting may have one for the same word)
    const note = db.error_log.slice(was.rows).filter(e => e.kind === 'stock' && String(e.ref_id) === String(id))
    const v = stock.verdict.get(id)
    const p = note[0]?.payload || {}
    const asHeld = b.state === m.state && near(b.ease, m.ease) && near(b.interval_days, m.intervalDays)
    if (v === 'right' || v === 'slow') {
      // v7.4.1: no "slow" on the screen of five — a right answer after six seconds is a pass like any other
      const slow = v === 'slow'
      const diff = KEPT.filter(k => String(a[k]) !== String(b[k]))
      if (diff.length) bad.push(`${head}: passed, and ${diff.map(k => `${k} ${a[k]} → ${b[k]}`).join(', ')}`)
      if (!asHeld || b.step_index !== m.stepIndex) bad.push(`${head}: passed, and its memory is not the card's as the app held it — rung ${m.stepIndex} → ${b.step_index}, strength ${m.intervalDays} → ${b.interval_days}, difficulty ${m.ease} → ${b.ease}`)
      // a pass waits as long again as the word has lasted since its last real review (30–365 days, ±15%;
      // inventory.js stockDue); a card with no last review falls back to the first rule (30 + a window)
      const lasted = a.last_reviewed_at ? (now - Date.parse(a.last_reviewed_at)) / DAY : null
      const span = lasted === null ? [29.99, 30 + far] : [Math.min(365, Math.max(30, lasted)) * 0.85 - 0.05, Math.min(365, Math.max(30, lasted)) * 1.15 + 0.05]
      if (!(ahead > span[0] && ahead <= span[1])) bad.push(`${head}: ${slow ? 'right after six seconds' : 'passed'}, due in ${ahead.toFixed(1)} days (lasted ${lasted === null ? '—' : lasted.toFixed(1)})`)
      if (note.length !== 1 || p.v !== 'pass' || !note[0].resolved_at || 'given' in p || 'unknown' in p) bad.push(`${head}: its detail row is ${JSON.stringify(note.map(e => e.payload))}`)
    } else {
      const idk = v === 'idk'
      // 不認得 keeps the rung; a wrong pick costs one (never under the lowest)
      const rung = idk ? m.stepIndex : Math.max(100, m.stepIndex - 1)
      if (b.last_grade !== 0 || b.reps !== a.reps + 1 || b.step_index !== rung || !(ahead > 0.8 && ahead <= 2.01)) bad.push(`${head}: missed (${idk ? '不認得' : 'wrong'}), and the card is grade ${b.last_grade}, reps ${a.reps} → ${b.reps}, rung ${m.stepIndex} → ${b.step_index}, due in ${ahead.toFixed(1)} days`)
      // what was answered is in the detail row (born resolved), and nowhere else
      if (note.length !== 1 || p.v !== 'miss' || !note[0].resolved_at || (idk ? p.unknown !== 1 || 'given' in p : !p.given || !p.other || 'unknown' in p)) bad.push(`${head}: its detail row is ${JSON.stringify(note.map(e => e.payload))}`)
    }
    if (inBook.length) bad.push(`${head}: has a row in the notebook (${JSON.stringify(inBook.map(e => e.payload))})`)
  }
  check(`${tag}: 盤點 moves only the due date of a word that passed (30 days or more; a slow right answer too: no "slow" on a screen of five) — old-format cards too; a miss is scheduled as a miss and its answer kept in a detail row`, bad.length === 0, bad.slice(0, 6).join(' ‖ '))
  // (while there are any left: the pile's order puts the old-format cards first, so a first day of sixty can take
  // all fifty, and with no paper days between — FROM=4 — the second day's batch has none)
  const oldLeft = [...was.cards.values()].filter(r => r.step_index < 100).length
  if (ids.filter(id => PILE.includes(id)).length > 20 && oldLeft > 3) check(`${tag}: … and cards of the old format were among them`, old > 3, `${old} of ${ids.length} (${oldLeft} old-format rows were waiting)`)
  check(`${tag}: 盤點 writes no review_log row and no open mistake`, db.review_log.length === was.reviews && db.error_log.filter(e => e.kind === 'word').length === was.wordRows, `review_log ${was.reviews} → ${db.review_log.length}, word rows ${was.wordRows} → ${db.error_log.filter(e => e.kind === 'word').length}`)
  // the day is marked as practised by one answer, entered once (a day with nothing but 盤點 keeps the streak)
  const d0 = was.day; const d1 = dayRowOf(was.date); const n = (r, k) => r[k] || 0
  const marked = n(d0, 'total_count') > 0 ? 0 : 1
  check(`${tag}: 盤點 counts no review; the day gets one answer to its name, once`, n(d1, 'review_count') === n(d0, 'review_count') && n(d1, 'new_count') === n(d0, 'new_count') && n(d1, 'total_count') === n(d0, 'total_count') + marked && n(d1, 'correct_count') === n(d0, 'correct_count') + marked && n(d1, 'total_count') >= 1, `review/new/total/correct ${counts(d0)} → ${counts(d1)}`)
}

/** The store itself refuses what the screen would never ask: a word answered already, an answer without the pile's size. */
async function stockTwice (tag, doneIds, openId) {
  const r = await page.evaluate(([done, open]) => {
    const g = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('progress')
    const snap = () => JSON.stringify([done.map(id => g.cardOf(id)), open ? g.cardOf(open) : null, g.today.total_count, g.today.correct_count])
    const before = snap()
    const o = { pileSize: 50, reviewCap: 24 }
    const calls = []
    for (const id of done) calls.push(g.stockAnswer(id, 'pass', o), g.stockAnswer(id, 'slow', o), g.stockAnswer(id, 'miss', { ...o, unknown: true }))
    calls.push(g.stockAnswer(987654, 'pass', o))
    // a word still in the pile, with a verdict that is not one (a pass here would be legitimate: it is not probed)
    if (open) calls.push(g.stockAnswer(open, 'shrug', o), g.stockAnswer(open, '', o))
    return { calls: calls.length, nulls: calls.filter(x => x === null).length, same: before === snap() }
  }, [doneIds, openId || 0])
  check(`${tag}: a second answer for a word, an answer for no card, or an answer that is not a verdict, writes nothing`, r.same && r.nulls === r.calls && r.calls >= 4, JSON.stringify(r))
}

/**
 * The period, as the learner meets it. On the first day with a pile: opened by a reload while the cards are
 * still on their way; left half-way and come back to; one more batch begun and left. On later days: straight
 * through, and 下一節.
 */
async function playStock (tag, date) {
  const first = stock.sittings === 0
  stock.sittings++
  const s0 = await state()
  const was = await stockBefore(date)
  const K = s0.stockToday
  const bad = []
  const introText = async () => (await page.locator('.stk__intro').first().innerText().catch(() => '')).replace(/\s+/g, '')

  if (first) {
    // v7.0.5's door: the lesson is opened by a reload, and the cards arrive late. An empty store is not an empty pile.
    await quiet(5000)
    slowCards = 1500
    await page.goto(URL0 + '#/stock?phase=1'); await page.waitForTimeout(150)
    const reloaded = page.reload().catch(() => {})
    const held = await page.locator('.boot-wait').first().waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)
    await page.locator('.stk__intro .stk__title').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
    await reloaded
    slowCards = 0
    await page.waitForTimeout(300)
    const s1 = await state()
    check(`${tag}: 盤點 opened by a reload waits for the cards, and does not tick itself off on an empty store`, held && (await routeNow()) === '/stock' && !s1.phases.find(p => p.key === 'stock')?.done && s1.stockToday === K && (await vis('.stk__intro .stk__title')), `held ${held}, route ${await routeNow()}, ${JSON.stringify(s1.phases.find(p => p.key === 'stock'))}, today ${s1.stockToday}/${K}`)
    // The second lock. A device with no copy of the cards, and a network slower than App.vue is willing to wait
    // (12 s): the lesson is let through with an empty deck — no pile, as far as it can see. The screen waits.
    await clearCardMirror()
    await quiet(5000)
    slowCards = 13500
    const again = page.reload().catch(() => {})
    const waited = await page.locator('.stk__dots').first().waitFor({ state: 'visible', timeout: 16000 }).then(() => true).catch(() => false)
    const early = await page.evaluate(() => {
      const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
      const s = p._s.get('session'); const g = p._s.get('progress')
      return { route: location.hash, loaded: g.loaded, cards: g.cards.size, ready: s.ready, done: !!s.phase.done?.stock, intro: !!document.querySelector('.stk__intro .stk__title') }
    }).catch(e => ({ error: String(e) }))
    await page.locator('.stk__intro .stk__title').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
    await again
    slowCards = 0
    await page.waitForTimeout(300)
    const s1b = await state()
    check(`${tag}: … and let through with the cards still on their way (an empty deck), the screen itself waits for them`, waited && early.ready && !early.loaded && early.cards === 0 && !early.done && !early.intro && early.route.startsWith('#/stock') && (await routeNow()) === '/stock' && !s1b.phases.find(p => p.key === 'stock')?.done && s1b.stockToday === K && (await vis('.stk__intro .stk__title')), `${JSON.stringify(early)} → route ${await routeNow()}, today ${s1b.stockToday}/${K}`)
    check(`${tag}: … and the day's plan, fixed this morning, is the same after both reloads`, JSON.stringify(s1b.stockPlan) === JSON.stringify(s0.stockPlan), `${JSON.stringify(s0.stockPlan)} → ${JSON.stringify(s1b.stockPlan)}`)
  } else {
    await tap('.now__go'); await page.waitForTimeout(450)
  }
  const intro = await introText()
  check(`${tag}: 盤點 says how many are waiting, how many today and about how long — and promises neither "tomorrow" nor an end`, intro.includes(`現在有${s0.pile.length}個`) && intro.includes(`今天${K}個`) && intro.includes(`大約${Math.max(1, Math.round(K * 0.07))}分鐘`) && intro.includes('排回複習') && !/明天|四個月/.test(intro), intro)
  await shot('stock-intro')
  const G = Math.ceil(K / 5)
  if (first) {
    // 開始 sits right over the meanings: a second tap 0.38 s later (a slow double tap) lands on one of them.
    // Both taps are made inside the page, so this script's own slowness is not between them.
    const slowTap = await page.evaluate(() => new Promise(resolve => {
      document.querySelector('.stk__intro ~ .btn--primary').click()
      setTimeout(() => {
        const o = document.querySelectorAll('.stk__chips .opt')
        o[2]?.click(); document.querySelector('.stk__idk')?.click()
        setTimeout(() => resolve({ shown: o.length, taken: !!document.querySelector('.stk__row--pass, .stk__row--miss') }), 60)
      }, 380)
    }))
    check(`${tag}: a slow second tap on 開始 does not answer the first word`, slowTap.shown === 7 && !slowTap.taken, JSON.stringify(slowTap))
    await page.waitForTimeout(100)
  } else { await tap('.stk__intro ~ .btn--primary'); await page.waitForTimeout(500) }

  let mine
  if (first && K > 30) {
    // two screens and two words, then a reload: the same screen, the answers where they were (stockRun);
    // twenty-two words, then home and back: the batch goes on with the rest, on the screen that was left
    const a = await stockRun(22, bad, { first: true, G, K, at: { reload: 12 } })
    const left = await readStock()
    await page.goto(URL0 + '#/'); await page.waitForTimeout(400)
    const mid = await state()
    check(`${tag}: 盤點 left half-way is not finished, and today's count is what is left of it`, !mid.phases.find(p => p.key === 'stock')?.done && mid.phases.find(p => p.current)?.key === 'stock' && mid.stockToday === K - a.ids.length && mid.pile.length === s0.pile.length - a.ids.length, `done ${mid.stockDone}, today ${mid.stockToday}, pile ${mid.pile.length}`)
    await tap('.now__go'); await page.waitForTimeout(450)
    check(`${tag}: … and coming back, it offers the rest`, (await introText()).includes(`今天${K - a.ids.length}個`), await introText())
    await tap('.stk__intro ~ .btn--primary'); await page.waitForTimeout(500)
    const back = await readStock()
    check(`${tag}: … on the screen that was left, with its answers marked and its matched meanings dimmed`, sameScreen(back, left) && back.rows.map(r => r.mark).join() === left.rows.map(r => r.mark).join() && back.chips.map(c => c.used).join() === left.chips.map(c => c.used).join() && left.rows.some(r => r.mark) && left.rows.some(r => !r.mark), `${left.rows.map(r => r.head + ':' + r.mark).join(',')} → ${back.rows.map(r => r.head + ':' + r.mark).join(',')}`)
    check(`${tag}: a reload in the middle of a screen shows the same screen, as it was left, and the intro offers the rest`, stock.reload?.same && stock.reload?.intro, JSON.stringify(stock.reload))
    mine = await stockRun(K, bad, { G, K })
    // (the result counts the whole batch: what was answered before the reload and before going home too)
    mine.ids.unshift(...a.ids)
    for (const k of ['right', 'slow', 'miss']) mine[k] += a[k]
  } else {
    mine = await stockRun(K, bad, { first, G, K })
  }
  await page.locator('.stk__res').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
  await page.waitForTimeout(500)
  await shot('stock-result')
  const s2 = await state()
  const said = await stockResult()
  check(`${tag}: 盤點 ends on its result, with the counts of the whole batch (answers before a reload or leaving too)`, (await vis('.stk__res')) && said.join() === [mine.right + mine.slow + mine.miss, mine.right + mine.slow, mine.miss].join(), `screen ${said.join('/')}, played ${mine.right}+${mine.slow} slow/${mine.miss}`)
  check(`${tag}: every screen of 盤點 was five pile words (fewer on the last) and two more meanings than words, each word's own once and two of none, all on the screen; a right answer ticked its word and dimmed its meaning, a wrong one marked the word red and left the meaning; the missed words were taught after the screen`, bad.length === 0, bad.slice(0, 5).join(' ‖ '))
  check(`${tag}: 盤點 is ticked at its result and its words are out of the pile`, !!s2.phases.find(p => p.key === 'stock')?.done && mine.ids.length === K && s2.pile.length === s0.pile.length - K && s2.stockToday === 0, `answered ${mine.ids.length}/${K}, pile ${s0.pile.length} → ${s2.pile.length}, today ${s2.stockToday}`)
  check(`${tag}: no pile card is in the day's review`, !s2.reviewIds.some(id => s2.pile.includes(id) || (first && PILE.includes(id))), s2.reviewIds.filter(id => PILE.includes(id)).join(','))
  // one that passed and one that was missed, asked of the store again; and a word still in the pile, asked badly
  await stockTwice(tag, [mine.ids.find(id => stock.verdict.get(id) === 'right'), mine.ids.find(id => ['wrong', 'idk'].includes(stock.verdict.get(id)))].filter(Boolean), s2.pile[0])
  await stockRows(tag, mine.ids, was, s0.pile.length, s0.cap)

  const more = await vis('button:has-text("再盤一批")')
  check(`${tag}: 再盤一批 is offered while there is a pile, and only then`, more === s2.pile.length > 0, `pile ${s2.pile.length}, button ${more}`)
  const note = (await page.locator('.stk__note').first().innerText().catch(() => '')).replace(/\s+/g, '')
  check(`${tag}: the result says what is true — the missed words went back to the review, how many still wait; no count of days, no "all done"`, (mine.miss ? note.includes('不認得的已經排回複習，通常幾天內會問到。') : !note.includes('不認得')) && (s2.pile.length ? note.includes(`還有${s2.pile.length}個等著盤點。`) : note.includes('今天沒有要盤點的字了。')) && !/上課日|盤完|明天/.test(note), note)
  if (first && more) {
    // one more batch, begun and left by the ‹ of the header: what was answered counts, the rest waits
    await tap('button:has-text("再盤一批")'); await page.waitForTimeout(500)
    const was2 = await stockBefore(date)
    const size = await page.locator('.shead__count').first().innerText().catch(() => '')
    check(`${tag}: one more batch is the day's count again, off the pile as it is`, size.replace(/\s/g, '') === `1/${Math.ceil(Math.min(s2.pile.length, s0.stockPlan.count) / 5)}`, `header says "${size}", pile ${s2.pile.length}, the day's count ${s0.stockPlan.count}`)
    const extra = await stockRun(8, bad, { G: Math.ceil(Math.min(s2.pile.length, s0.stockPlan.count) / 5) })
    await tap('.shead__exit'); await page.waitForTimeout(400)
    const s3 = await state()
    check(`${tag}: one more batch takes more words out of the pile, and leaving it keeps the period done`, extra.ids.length === 8 && s3.pile.length === s2.pile.length - 8 && !!s3.phases.find(p => p.key === 'stock')?.done && (await routeNow()) === '/', `answered ${extra.ids.length}, pile ${s2.pile.length} → ${s3.pile.length}`)
    await stockRows(`${tag} (再盤一批)`, extra.ids, was2, s2.pile.length, s0.cap)
  } else {
    await tap('.stk__res ~ .btn--primary'); await page.waitForTimeout(450)
    const next = s2.phases.find(p => !p.done && !p.empty && p.key !== 'stock')
    const at = await routeNow()
    check(`${tag}: 下一節 goes on to the next period that is not done`, at !== '/stock' && (next ? at !== '/' : true), `on ${at}, next is ${next?.key}`)
  }
}

/** Empty this device's copy of the cards (IndexedDB), as on a phone that has never held them. */
const clearCardMirror = () => page.evaluate(() => new Promise(resolve => {
  const req = indexedDB.open('ngsl-learner')
  req.onerror = () => resolve(false)
  req.onsuccess = () => {
    const idb = req.result; const t = idb.transaction('cards', 'readwrite'); t.objectStore('cards').clear()
    t.oncomplete = () => { idb.close(); resolve(true) }; t.onerror = () => { idb.close(); resolve(false) }
  }
}))

/* ---------------- v7.4: the series (影集) and the song of the week ---------------- */
const series = { days: [], heard: 0, voices: new Set(), pitches: new Set(), recorded: 0, played: 0 }
const listed = (() => { const b = Buffer.from(RECORDED, 'base64'); const set = new Set(); for (let i = 0; i < b.length; i += 6) set.add(b.subarray(i, i + 6).toString('hex')); return set })()
/** Are this episode's lines recorded (each in its speaker's voice)? Until the coordinator adds them, not. */
const linesRecorded = ep => ep.pages.flatMap(p => p.lines).every(l => listed.has(clipId(CAST[l.who].voice, l.en)))
const said = () => page.evaluate(() => ({ spoken: [...(window.__tts?.spoken || [])], pitch: [...(window.__tts?.pitch || [])], trace: [...(window.__ttsTrace || [])] }))
const textOf = async sel => ((await page.locator(sel).first().textContent().catch(() => '')) || '').trim()

/**
 * One class day's episode, as a learner meets it: the cover, the listening (to the end on the first day —
 * paused and resumed on the way; later days skip to the script after a few lines), the script (a line's
 * Chinese, all of it, a word tapped, 全部播放), the sayings, the five questions (some wrong), the stars, 下一節.
 */
async function playSeries (tag) {
  const first = series.days.length === 0
  const s0 = await state()
  // from the home screen, or handed on to by the period before it (下一節)
  if ((await routeNow()) !== '/series') { await tap('.now__go'); await page.waitForTimeout(450) }
  await page.locator('.cov__title').first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => {})
  const title = await textOf('.cov__title')
  const ep = SERIES.find(e => e.title === title)
  const want = SERIES[series.days.length]
  check(`${tag}: 影集 opens the next episode in order (${want?.id}), one a class day`, (await routeNow()) === '/series' && ep && ep.id === want?.id && s0.seriesToday === want?.id, `route ${await routeNow()}, cover "${title}", today ${s0.seriesToday}`)
  if (!ep) { series.days.push({ tag, id: null }); return }   // (not again today: the thumb takes it from here)
  const cast = await page.locator('.cov .cast .who').allTextContents()
  check(`${tag}: the cover names who is in it, with their roles`, cast.join() === speakersOf(ep).join() && (await page.locator('.cov .cast__role').count()) === cast.length, cast.join(','))
  await page.waitForTimeout(300)   // (the page settles in over 140 ms)
  await shot('series-cover')

  // ---- listen ----
  const lines = ep.pages.flatMap(p => p.lines)
  const before = await said()
  await tap('button:has-text("先聽一遍")')
  await page.waitForTimeout(250)
  check(`${tag}: the listening stage shows no English`, !(await page.locator('main').innerText().catch(() => '')).includes(lines[0].en.slice(0, 18)), 'a line is on the screen')
  await shot('series-listen')
  if (first) {
    // pause after a few lines: nothing more is said while paused; 繼續 goes on from that line
    await page.waitForFunction(n => (window.__tts?.spoken.length || 0) + (window.__ttsTrace?.length || 0) >= n, before.spoken.length + before.trace.length + 3, { timeout: 20000 }).catch(() => {})
    await tap('.tune__ctl button:has-text("暫停")')
    // (a clip already on its way when 暫停 was pressed may still report in; after that, nothing)
    await page.waitForTimeout(400)
    const atPause = await said()
    await page.waitForTimeout(700)
    const still = await said()
    check(`${tag}: 暫停 stops the listening`, still.spoken.length + still.trace.length === atPause.spoken.length + atPause.trace.length && (await vis('.tune__ctl button:has-text("繼續")')), `${atPause.spoken.length + atPause.trace.length} → ${still.spoken.length + still.trace.length}`)
    await tap('.tune__ctl button:has-text("繼續")')
    const ended = await page.locator('.btn--primary:has-text("看對白")').first().waitFor({ state: 'visible', timeout: 90000 }).then(() => true).catch(() => false)
    check(`${tag}: the listening plays to its end and then offers the script`, ended && (await vis('button:has-text("再聽一次")')))
    await shot('series-listen-done')
    const after = await said()
    const spoken = after.spoken.slice(before.spoken.length).map((t, k) => ({ t, p: after.pitch[before.spoken.length + k] }))
    const traced = after.trace.slice(before.trace.length).filter(e => String(e.at || '').startsWith('#/series'))
    const heard = lines.filter(l => spoken.some(x => x.t === l.en) || traced.some(e => l.en.startsWith(e.text)))
    check(`${tag}: every line of the episode is played in the listening stage`, heard.length === lines.length, `${heard.length} of ${lines.length}`)
    // four people, four voices: recorded clips in their voices, or the device's own voice at their pitches
    for (const e of traced) { series.voices.add(e.voice); series.played++; if (e.recorded) series.recorded++ }
    for (const x of spoken) if (lines.some(l => l.en === x.t)) series.pitches.add(x.p)
    series.heard += heard.length
    if (traced.length) {
      check(`${tag}: the lines are asked for in more than one voice`, new Set(traced.map(e => e.voice)).size > 1, JSON.stringify([...new Set(traced.map(e => e.voice))]))
      if (linesRecorded(ep)) check(`${tag}: … and played from the recordings`, traced.every(e => e.recorded), `${traced.filter(e => e.recorded).length} of ${traced.length} from recordings`)
      else console.log(`  (the lines of ${ep.id} are not in recorded.js yet: "played from recordings in more than one voice" waits for the clips)`)
    }
    if (spoken.length) check(`${tag}: spoken by the device's own voice, the speakers have different pitches`, new Set(spoken.filter(x => lines.some(l => l.en === x.t)).map(x => x.p)).size > 1, JSON.stringify(spoken.slice(0, 6)))
    await tap('.btn--primary:has-text("看對白")')
  } else {
    await page.waitForTimeout(600)
    await tap('button:has-text("看對白")')
  }
  await page.waitForTimeout(250)

  // ---- read ----
  check(`${tag}: the script has every line, each with its speaker`, (await page.locator('.sl').count()) === lines.length && (await page.locator('.sl .who').count()) === lines.length && (await page.locator('.divider').count()) === ep.pages.length, `${await page.locator('.sl').count()} lines`)
  await shot('series-read')
  if (first) {
    await tap('.sl__zh')
    await page.waitForTimeout(100)
    check(`${tag}: 中文 shows that line's Chinese`, (await textOf('.sl__zh')) === lines[0].zh, await textOf('.sl__zh'))
    await tap('.chip--toggle')
    await page.waitForTimeout(100)
    const zh = await page.locator('.sl__zh').allTextContents()
    check(`${tag}: 全部顯示中文 shows all of it`, zh.every((t, k) => t.trim() === lines[k].zh), zh.slice(0, 3).join(' | '))
    await shot('series-read-zh')
    await tap('.chip--toggle')
    const target = page.locator('.sl .tt__w--today').first()
    if (await target.isVisible().catch(() => false)) {
      await target.click().catch(() => {})
      await page.locator('.pop').first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {})
      check(`${tag}: a target word is marked, and tapping it opens its card`, await vis('.pop'))
      await page.waitForTimeout(300)   // (it fades in)
      await shot('series-word')
      await tap('.pop__x')
    } else check(`${tag}: the episode's target words are marked in the script`, false, 'no .tt__w--today')
    const playAll = await said()
    await tap('button:has-text("全部播放")')
    const lit = await page.locator('.sl--on').first().waitFor({ state: 'visible', timeout: 6000 }).then(() => true).catch(() => false)
    await page.waitForTimeout(400)
    await tap('button:has-text("停止播放")')
    await page.waitForTimeout(400)
    const stopped = await said()
    await page.waitForTimeout(600)
    const later = await said()
    check(`${tag}: 全部播放 lights the line being read, and stops when asked`, lit && later.spoken.length + later.trace.length === stopped.spoken.length + stopped.trace.length && stopped.spoken.length + stopped.trace.length > playAll.spoken.length + playAll.trace.length && !(await vis('.sl--on')), `lit ${lit}`)
  }
  await tap('.btn--primary:has-text("這一集的說法")')
  await page.waitForTimeout(250)

  // ---- phrases ----
  const marks = await page.locator('.pc .pc__mark').allTextContents()
  check(`${tag}: one card per saying, each with the line it was heard in (the saying marked) and an example`, (await page.locator('.pc').count()) === ep.phrases.length && marks.length === ep.phrases.length && marks.every((m, k) => m.toLowerCase() === String(ep.phrases[k].form || ep.phrases[k].en).toLowerCase()) && (await page.locator('.pc .audio').count()) === ep.phrases.length * 3, marks.join(' | '))
  await shot('series-phrases')
  if (ep.notes_zh) { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(150); await shot('series-phrases-note') }
  await tap('.btn--primary:has-text("做題目")')
  await page.waitForTimeout(300)

  // ---- five questions ----
  let right = 0
  for (let k = 0; k < 5; k++) {
    await page.waitForTimeout(480)   // a new item takes no taps for a moment (lib/tapGuard.js)
    const wrongOnPurpose = k === 1 || k === 4 || chance(WRONG / 2)
    if (k < 3) {
      const q = ep.quiz[k]
      const shown = await textOf('.qcard__q')
      const opts = (await page.locator('.qopts .qopt').allTextContents()).map(t => t.trim())
      check(`${tag}: question ${k + 1} is the episode's, its three options shuffled`, shown === q.q && opts.length === 3 && [...opts].sort().join() === [...q.options].sort().join(), `${shown} | ${opts.join(' / ')}`)
      const pickText = wrongOnPurpose ? q.options[1 + (k % 2)] : q.options[0]
      if (k === 0) await shot('series-quiz')
      await page.locator('.qopts .qopt').nth(Math.max(0, opts.indexOf(pickText))).click().catch(() => {})
      if (!wrongOnPurpose) right++
      await page.waitForTimeout(120)
      check(`${tag}: question ${k + 1} says right or wrong and why`, (await vis('.qfb')) && (await textOf('.qfb__verdict')) === (wrongOnPurpose ? '再看一次' : '答對了') && (await vis('.qopts .qopt--right')))
      if (k === 1) await shot('series-quiz-answered')
    } else {
      const r = ep.replies[k - 3]
      check(`${tag}: reply ${k - 2} — the question is heard, not shown`, (await vis('.rq__play')) && !(await page.locator('main').innerText()).includes(r.q), r.q)
      const opts = (await page.locator('.ro .ro__en').allTextContents()).map(t => t.trim())
      check(`${tag}: reply ${k - 2} offers its three responses, each with a speaker button`, opts.length === 3 && [...opts].sort().join() === [r.right[0], ...r.wrong.map(w => w[0])].sort().join() && (await page.locator('.ro .audio').count()) === 3, opts.join(' / '))
      if (k === 3) await shot('series-reply')
      const pickText = wrongOnPurpose ? r.wrong[0][0] : r.right[0]
      await page.locator('.ro .ro__btn').nth(Math.max(0, opts.indexOf(pickText))).click().catch(() => {})
      if (!wrongOnPurpose) right++
      await page.waitForTimeout(120)
      const whys = (await page.locator('.ro .tx__why').allTextContents()).map(t => t.trim())
      check(`${tag}: reply ${k - 2}: after the answer, the question, the right response, each wrong one's reason and the Chinese`, (await vis('.tx__q')) && (await textOf('.tx__q .tx__en')).startsWith(r.q) && whys.length === 2 && whys.every(w => w.length > 4) && (await page.locator('.ro .tx__zh').count()) === 3 && (await vis('.ro__o--right')), whys.join(' | '))
      if (k === 4) await shot('series-reply-answered')
    }
    await tap('.qfb .btn--primary')
  }

  // ---- done ----
  await page.locator('.res__stars').first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {})
  const stars = ((await textOf('.res__stars')).match(/★/g) || []).length
  const next = SERIES[SERIES.indexOf(ep) + 1]
  const teaser = await textOf('.res__next')
  check(`${tag}: the stars are the stories' (${right} of 5 right → ${starsFor(right)}), and the next episode is named — opening tomorrow (one new episode a day)`, stars === starsFor(right) && (next ? teaser.includes(next.title) && teaser.includes('明天開放') : teaser.includes('下一批')), `${stars} stars · "${teaser}"`)
  await shot('series-done')
  const s1 = await state()
  check(`${tag}: finished: the period is done, the stars kept on this device, today's episode stays today's`, !!s1.phases.find(p => p.key === 'series')?.done && s1.seriesLog[ep.id]?.stars === stars && s1.seriesToday === ep.id && s1.seriesNext === (next?.id || null), JSON.stringify({ today: s1.seriesToday, next: s1.seriesNext, log: s1.seriesLog[ep.id] }))
  await tap('.res .btn--primary')
  await page.waitForTimeout(400)
  const after = await routeNow()
  check(`${tag}: 下一節 goes on to the next period that is not done`, after !== '/series', after)
  series.days.push({ tag, id: ep.id })
}

/** After the day: the period, opened again, is today's episode — not the next one; a replay from 課本目錄 ticks nothing. */
async function seriesAgain (tag) {
  const s0 = await state()
  await page.goto(URL0 + '#/series?phase=1'); await page.waitForTimeout(600)
  const title = await textOf('.cov__title')
  check(`${tag}: the period opened again shows today's episode, not the next`, title === SERIES.find(e => e.id === s0.seriesToday)?.title, `"${title}", today ${s0.seriesToday}, next ${s0.seriesNext}`)
  // the course list: watched ones replayable with their stars, the next one open, the rest waiting
  await page.goto(URL0 + '#/courses'); await page.waitForTimeout(500)
  await tap('.toc__more:has-text("集")')
  await page.waitForTimeout(200)
  const rows = await page.evaluate(() => [...document.querySelectorAll('.points .point')].filter(b => /集|★|☆|下一集|今天|明天開放|還沒開放/.test(b.innerText)).map(b => ({ t: b.innerText.replace(/\s+/g, ' '), off: b.disabled })))
  const seen = series.days.length
  // v8.0: one NEW episode a calendar day — today's new one is done, so the next one waits for tomorrow
  const okRows = rows.length === SERIES.length && rows.every((r, k) => (k < seen ? !r.off && /★/.test(r.t) : k === seen ? r.off && /明天開放/.test(r.t) : r.off))
  check(`${tag}: 課本目錄 lists the episodes — watched ones with their stars, the next one 明天開放 (a new one was finished today), the rest waiting`, okRows, rows.slice(0, seen + 2).map(r => `${r.t}${r.off ? ' (locked)' : ''}`).join(' | '))
  await shot('courses-series')
  // … and opened by its address it is not played either: back to the course list
  await page.goto(URL0 + `#/series?ep=${s0.seriesNext}`); await page.waitForTimeout(500)
  check(`${tag}: the next episode opened by its address (${s0.seriesNext}) the same day goes back to 課本目錄`, !!s0.seriesNext && (await routeNow()) === '/courses', await routeNow())
  await page.goto(URL0 + '#/courses'); await page.waitForTimeout(500)
  await tap('.toc__more:has-text("集")')
  await page.waitForTimeout(200)
  // a replay: straight to the questions, through to 返回 — nothing about the day moves
  await page.locator('.points .point:not([disabled])').first().click().catch(() => {})
  await page.waitForTimeout(500)
  const replayRoute = await page.evaluate(() => location.hash)
  await tap('button:has-text("直接看對白")'); await page.waitForTimeout(200)
  await tap('.btn--primary:has-text("這一集的說法")'); await page.waitForTimeout(200)
  await tap('.btn--primary:has-text("做題目")'); await page.waitForTimeout(300)
  for (let k = 0; k < 5; k++) {
    await page.waitForTimeout(480)
    if (k < 3) await page.locator('.qopts .qopt').first().click().catch(() => {})
    else await page.locator('.ro .ro__btn').first().click().catch(() => {})
    await page.waitForTimeout(100)
    await tap('.qfb .btn--primary')
  }
  await page.waitForTimeout(300)
  const back = await textOf('.res .btn--primary')
  await tap('.res .btn--primary'); await page.waitForTimeout(400)
  const s1 = await state()
  check(`${tag}: a replay from 課本目錄 (${replayRoute}) ends on 返回 to the course list, and moves neither the day nor the next episode`, replayRoute.includes('?ep=d01') && back === '返回' && (await routeNow()) === '/courses' && s1.seriesToday === s0.seriesToday && s1.seriesNext === s0.seriesNext && JSON.stringify(s1.phases) === JSON.stringify(s0.phases) && (s1.seriesLog.d01?.stars || 0) >= (s0.seriesLog.d01?.stars || 0), `${replayRoute} · "${back}" · today ${s0.seriesToday}→${s1.seriesToday}, next ${s0.seriesNext}→${s1.seriesNext}`)
  await page.goto(URL0 + '#/'); await page.waitForTimeout(400)
}

/** The song of the week, from the home screen's card: a plain link, nothing from YouTube, the questions. */
async function playSong (tag) {
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2)); await page.waitForTimeout(150)
  const card = (await textOf('.songcard')).replace(/\s+/g, ' ')
  await tap('.songcard'); await page.waitForTimeout(500)
  const link = await page.evaluate(() => { const a = document.querySelector('.sg a.btn'); return a ? { href: a.href, target: a.target, rel: a.rel, text: a.innerText.trim() } : null })
  check(`${tag}: 本週一歌 on the home screen opens the song; its link is a plain new-tab link to the official video`, card.startsWith('本週一歌') && (await routeNow()) === '/song' && !!link && /^https:\/\/www\.youtube\.com\/watch\?v=/.test(link.href) && link.target === '_blank' && /noopener/.test(link.rel) && /noreferrer/.test(link.rel) && link.text.includes('到 YouTube 看官方影片'), `${card} · ${JSON.stringify(link)}`)
  check(`${tag}: the song page embeds nothing`, (await page.locator('iframe, video, embed, object').count()) === 0)
  await shot('song')
  const pd = await vis('.lyr')
  if (pd) {
    check(`${tag}: a public-domain song has its words, each with a speaker button, said (not sung)`, (await page.locator('.lyr .lyr__l').count()) > 2 && (await page.locator('.lyr .audio').count()) === (await page.locator('.lyr .lyr__l').count()) && (await page.locator('main').innerText()).includes('這裡是唸的，不是唱的'))
    await page.locator('.lyr').first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(150)
    await shot('song-lyrics')
  }
  for (let k = 0; k < 3; k++) {
    await page.locator('.sq').nth(k).locator('.qopt').first().click().catch(() => {})
    await page.waitForTimeout(80)
  }
  await page.locator('.sq__done').first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(150)
  const doneText = await textOf('.sq__done')
  const kept = await page.evaluate(id => { try { return JSON.parse(localStorage.getItem(`ngsl.songs.${id}`) || '{}') } catch { return {} } }, USER_ID)
  check(`${tag}: the three questions are answered and kept on this device`, /答對 \d\/3/.test(doneText) && Object.values(kept).some(v => typeof v.quiz === 'number'), `${doneText} · ${JSON.stringify(kept)}`)
  await shot('song-quiz')
  await page.goto(URL0 + '#/'); await page.waitForTimeout(400)
}

/* ---------------- speech: how long each sentence waited (AUDIO=1) ---------------- */
const speechAll = []
async function speechReport (tag) {
  const t = await page.evaluate(() => { const x = window.__ttsTrace || []; window.__ttsTrace = []; return x }).catch(() => [])
  const sent = t.filter(e => !e.word)
  const by = {}
  for (const e of sent) { const r = (e.at || '').replace(/^#/, '').split('?')[0] || '/'; (by[r] = by[r] || []).push(e.waited) }
  const slow = sent.filter(e => e.waited > 400)
  console.log(`  speech ${tag}: ${sent.length} sentences played, ${slow.length} waited > 0.4 s` +
    (slow.length ? ` (avg ${Math.round(slow.reduce((a, e) => a + e.waited, 0) / slow.length)} ms, max ${Math.max(...slow.map(e => e.waited))} ms)` : '') +
    ` — ${Object.entries(by).map(([r, w]) => `${r} ${w.filter(x => x > 400).length}/${w.length}`).join(', ')}`)
  speechAll.push(...sent.map(e => ({ ...e, day: tag })))
}

/* ---------------- days ---------------- */
async function setClock (d) {
  await page.clock.setSystemTime(d)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
}
const state = () => pinia(() => {
  const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
  const s = p._s.get('session'); const g = p._s.get('progress'); const st = p._s.get('settings')
  return {
    phases: s.phaseStatus.map(x => ({ key: x.key, done: x.done, current: x.current, empty: x.empty, unlocked: x.unlocked })),
    examDay: s.examDay, examDone: !!s.exam.done, allDone: s.allDone, streak: g.streak, due: g.dueCards.length,
    review: s.reviewCards.length, exams: (st.state.exams || []).length, cards: g.cards.size, today: g.today.total_count,
    // v7.3.1: the pile, today's count of it, and the minutes the home screen shows against the plan's
    pile: s.stockPile.map(c => c.wordId), stockToday: s.stockToday, stockDone: s.stockDone, reviewIds: s.reviewCards.map(c => c.wordId),
    // the day's stock plan as it was fixed: { on, count, pile, lane, cap } (session.fixStock)
    stockPlan: s.phase.stock ? { ...s.phase.stock } : null,
    shown: s.plan.shownMinutes, planned: s.plan.estimatedMinutes, cap: st.state.reviewCap,
    seriesToday: s.seriesToday?.id || null, seriesNext: s.seriesEpisode?.id || null, seriesLog: JSON.parse(JSON.stringify(s.seriesLog))
  }
})

// v7.5: the run begins two days early, for 本期觀察 (see "the coach's note" below); the days played start at START
const PRE = 2
const tagOf = date => `${date.getMonth() + 1}/${date.getDate()}(${['日', '一', '二', '三', '四', '五', '六'][date.getDay()]})`
dayLabel = tagOf(new Date(START.getTime() - PRE * DAY))   // the first read of coach_notes is made by the first look at home, after signing in
await page.clock.install({ time: new Date(START.getTime() - PRE * DAY) })
await page.clock.resume()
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
await page.locator('.book').nth(LEARNERS.indexOf(ME)).click()
await page.waitForTimeout(200)
await shot('login-password')
check('only 玟廷 is offered the first-use sign-up link', (await vis('button:has-text("第一次使用")')) === (ME.name === '玟廷'))
await page.locator('#pw').fill('correct-horse')
await page.evaluate(id => localStorage.setItem(`ngsl.placed.${id}`, '1'), USER_ID)
await page.locator('form .btn--primary').click()
await page.waitForFunction(() => location.hash === '#/' || location.hash === '#/setup', null, { timeout: 8000 }).catch(() => {})
if ((await routeNow()) !== '/') await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('progress')?.loaded, null, { timeout: 8000 }).catch(() => {})
await page.waitForTimeout(900)

/* ---------------- v7.5: the coach's note (本期觀察), on the two days before the run and its first ---------------- */
const coachReadsOn = tag => coach.reads.filter(r => r.day === tag).length
/** Wait for today's read to be made and kept (an answer: a note, none, or no table), then look at the home screen. */
async function coachHome () {
  await page.waitForFunction(() => !!document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('session')?.phase?.coach, null, { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(300)
  return page.evaluate(() => ({ card: !!document.querySelector('.coach__card'), kept: !!document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('session').phase.coach, route: location.hash }))
}
/**
 * The clock has just moved to a new day with the home screen open: the app begins that day's read at once. Let it
 * be kept before the robot reloads the page — a reload in the middle of a read only reads again (a learner who
 * reloads at that instant costs one more request; it is the robot's reload that is not a learner's).
 */
const settleCoach = () => page.waitForFunction(() => {
  const s = document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('session')
  if (!s || !document.querySelector('.home')) return true   // not on the home screen: no read under way
  s.rollIfNewDay(); return !!s.phase.coach
}, null, { timeout: 3000 }).catch(() => {})
async function coachDay (date) {
  dayLabel = tagOf(date)
  await setClock(date)
  await settleCoach()
  await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('progress')?.loaded, null, { timeout: 8000 }).catch(() => {})
}
{
  // Day −2: the app is updated, the SQL is not pasted yet. The read is answered 404 "relation does not exist".
  const tag = tagOf(new Date(START.getTime() - 2 * DAY))
  dayLabel = tag
  const h = await coachHome()
  // no console error at all (beyond the browser's own line for a 404 response), and nothing said about coach_notes
  const aboutIt = consoleAll.filter(m => /coach/i.test(m.text + ' ' + m.url) && !/Failed to load resource: the server responded with a status of 404/.test(m.text))
  check(`${tag} 本期觀察: with the table missing (404, relation does not exist) the card is hidden and there are no console errors`, coach.reads.length === 1 && h.kept && !h.card && errors.length === 0 && aboutIt.length === 0, `reads ${coach.reads.length}, kept ${h.kept}, card ${h.card}, errors ${JSON.stringify([...errors, ...aboutIt.map(m => m.text)].slice(0, 3))}`)
  await page.goto(URL0 + '#/me'); await page.waitForTimeout(250); await page.goto(URL0 + '#/'); await page.waitForTimeout(500)
  check(`${tag} 本期觀察: … and the home screen looked at again the same day does not ask again`, coachReadsOn(tag) === 1 && !(await vis('.coach__card')), `reads today ${coachReadsOn(tag)}`)

  // That evening the SQL is pasted. The table holds another learner's note and a draft of this learner's (hidden).
  coach.table = true
  coach.rows.push(
    { id: 1, user_id: OTHER_ID, period: '2026-12-02', title: '別人的觀察（不該出現在這裡）', body: '這是另一位學習者的。', focus: {}, visible: true },
    { id: 2, user_id: USER_ID, period: '2026-12-16', title: '還沒公開的草稿（不該出現）', body: '還在寫。', focus: {}, visible: false }
  )

  // Day −1: no note for this learner yet → no card. During the day the coach writes this period's note (and last
  // period's): read once a day, it waits for tomorrow.
  const d1 = new Date(START.getTime() - DAY)
  await coachDay(d1)
  const h1 = await coachHome()
  check(`${tagOf(d1)} 本期觀察: with no note for this learner (another learner's, and a hidden one, in the table) the card is hidden`, coachReadsOn(tagOf(d1)) === 1 && h1.kept && !h1.card, `reads today ${coachReadsOn(tagOf(d1))}, kept ${h1.kept}, card ${h1.card}`)
  coach.rows.push(
    { id: 3, user_id: USER_ID, period: '2026-12-02', title: COACH_NOTE.title, body: COACH_NOTE.body, focus: { words: [ids[0]] }, visible: true },
    { id: 4, user_id: USER_ID, period: '2026-11-18', title: '上一期的觀察（舊的）', body: '上一期。', focus: {}, visible: true }
  )
  await page.goto(URL0 + '#/me'); await page.waitForTimeout(250); await page.goto(URL0 + '#/'); await page.waitForTimeout(500)
  check(`${tagOf(d1)} 本期觀察: a note written during the day is not read until the next day (once a day)`, coachReadsOn(tagOf(d1)) === 1 && !(await vis('.coach__card')), `reads today ${coachReadsOn(tagOf(d1))}`)

  // The run's first day: the newest visible note of this learner shows, and opens.
  await coachDay(START)
  const h2 = await coachHome()
  const card = await page.evaluate(() => {
    const p = document.querySelector('.coach__p')
    return {
      title: document.querySelector('.coach__t')?.textContent.trim() || '', text: p?.textContent || '',
      lines: p ? Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)) : 0, cut: p ? p.scrollHeight > p.clientHeight + 1 : false,
      more: document.querySelector('.coach__more')?.textContent.trim() || ''
    }
  })
  const first = COACH_NOTE.body.split('\n\n')[0]
  check(`${tagOf(START)} 本期觀察: the newest visible note shows on the home screen — its title, the first three lines and 看全部`, coachReadsOn(tagOf(START)) === 1 && h2.card && card.title === COACH_NOTE.title && card.text.startsWith(first) && card.lines === 3 && card.cut && card.more === '看全部', JSON.stringify({ reads: coachReadsOn(tagOf(START)), ...card, text: card.text.slice(0, 40) }))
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
  if (SHOTS) await page.screenshot({ path: join(SHOTS, 'coach-note-full.png'), fullPage: true }).catch(() => {})
  await tap('.shead__exit'); await page.waitForTimeout(400)
  check(`${tagOf(START)} 本期觀察: ‹ goes back to the home screen, the card still there, nothing asked again`, (await routeNow()) === '/' && (await vis('.coach__card')) && coachReadsOn(tagOf(START)) === 1, `${await routeNow()}, reads ${coachReadsOn(tagOf(START))}`)
}

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']
let streakBefore = null
for (let d = 0; d < DAYS; d++) {
  const date = new Date(START.getTime() + d * DAY)
  const tag = `${date.getMonth() + 1}/${date.getDate()}(${WEEKDAY[date.getDay()]})`
  dayLabel = tag
  const examDay = [5, 6, 0].includes(date.getDay())   // v7.1: Friday to Sunday
  if (d > 0) {
    await setClock(date)
    await settleCoach()
    await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
    await quiet(5000)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('progress')?.loaded, null, { timeout: 8000 }).catch(() => {})
    await page.waitForTimeout(700)
  }
  let s = await state()
  await shot(examDay ? (s.examDone ? 'home-exam-done' : 'home-exam') : (date.getDay() === 4 ? 'home-thursday' : 'home-weekday'))
  if (process.env.FULL && SHOTS) await page.screenshot({ path: join(SHOTS, `zz-full-home-day${d + 1}.png`), fullPage: true }).catch(() => {})
  console.log(`${tag}: ${s.phases.map(p => p.key).join(' › ')}  (待複習 ${s.review}/${s.due} · 連續 ${s.streak}${s.pile.length ? ` · 盤點 ${s.stockToday}/${s.pile.length}` : ''})`)

  // v7.3.1: 盤點 leads a class day while there is a pile, and is never part of an exam day
  check(`${tag}: 盤點 is the first period of a class day with a pile, and of no other day`, s.phases.findIndex(p => p.key === 'stock') === (!examDay && s.pile.length ? 0 : -1), `${s.phases.map(p => p.key).join(',')} · pile ${s.pile.length}`)
  check(`${tag}: no pile card is in the review`, !s.reviewIds.some(id => s.pile.includes(id)), s.reviewIds.filter(id => s.pile.includes(id)).join(','))
  {
    const want = pileNow(await page.evaluate(() => Date.now()))
    const extra = s.pile.filter(id => !want.includes(id)); const missing = want.filter(id => !s.pile.includes(id))
    check(`${tag}: the pile is every card overdue by more than a fortnight and not being learned — no more, no fewer`, !extra.length && !missing.length, `pile ${s.pile.length} (${s.pile.filter(id => !PILE.includes(id)).length} not of the starting 100), by the rule ${want.length}; extra ${extra.join(',')}, missing ${missing.join(',')}`)
  }
  // how many today: fixed on the day's first look at the loaded pile, by the rule of lib/inventory.js
  // (forty while the words being learned do not fit in a day's reviews, else sixty; never more than there are)
  const plan = s.stockPlan
  check(`${tag}: the day's 盤點 is planned once, from the pile and the lane as they are this morning`, !!plan && plan.pile === s.pile.length && plan.cap === s.cap && plan.count === stockCount(plan.pile, { laneDue: plan.lane, cap: plan.cap }) && plan.on === plan.count > 0 && s.stockToday === plan.count, JSON.stringify({ plan, pile: s.pile.length, today: s.stockToday }))
  const morning = s.phases.map(p => p.key).join()
  // v7.4: 影集 every class day, just before 遊戲時間; never on an exam day
  if (!examDay) check(`${tag}: 影集 is a period of the class day, just before 遊戲時間`, s.phases.findIndex(p => p.key === 'series') >= 0 && s.phases.findIndex(p => p.key === 'series') === s.phases.findIndex(p => p.key === 'play') - 1, s.phases.map(p => p.key).join(','))
  else check(`${tag}: no 影集 on an exam day`, !s.phases.some(p => p.key === 'series'), s.phases.map(p => p.key).join(','))
  if (!examDay && SERIES[series.days.length]) {
    const row = (await page.locator('.steps .step', { hasText: '影集' }).first().innerText().catch(() => '')).replace(/\s+/g, '')
    const ep = SERIES[series.days.length]
    check(`${tag}: the timetable names today's episode`, row.includes(`第${ep.ep}集${ep.title_zh}`.replace(/\s+/g, '')), row)
  }
  if (examDay) {
    check(`${tag}: an exam day (Friday to Sunday) is one paper and nothing else`, s.examDay && s.phases.length === 1 && s.phases[0].key === 'exam', s.phases.map(p => p.key).join(','))
    if (!s.examDone) {
      const before = s.exams
      await tap('.now__go'); await page.waitForTimeout(400)
      await shot('exam-intro')
      await tap('.btn--primary'); await page.waitForTimeout(300)
      await shot('exam-section')
      // leave half-way and come back: the paper resumes
      let answered = 0
      for (let i = 0; i < 400 && (await routeNow()) === '/exam'; i++) {
        if (await vis('.ex__result')) break
        if (await vis('.wg')) { await playWord(); answered++ } else if (await vis('.gg')) { await page.waitForTimeout(450); await thumb(); answered++ } else await tap('.btn--primary')
        await page.waitForTimeout(60)
        if (answered === 9) {
          await shot('exam-item')
          await page.goto(URL0 + '#/'); await page.waitForTimeout(300)
          const mid = await state()
          check(`${tag}: leaving the paper half-way does not finish it`, !mid.examDone)
          await page.goto(URL0 + '#/exam'); await page.waitForTimeout(500)
          const resumed = await page.locator('.shead__count').innerText().catch(() => '')
          // nine answered: the tenth item is next ("10/37") — or, when the first section has exactly nine items,
          // the next section's opening page, whose header counts what is done ("9/37")
          check(`${tag}: coming back resumes at the next item`, /^(9|1\d)\/\d+/.test(resumed.replace(/\s/g, '')), `header says "${resumed}"`)
          answered++
        }
      }
      await page.waitForTimeout(500)
      check(`${tag}: the paper ends on its result`, await vis('.ex__result'), await routeNow())
      await shot('exam-result')
      await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(150); await shot('exam-review')
      s = await state()
      check(`${tag}: the result is kept`, s.exams === before + 1 && s.examDone, `exams ${before} → ${s.exams}`)
      const saved = db.user_settings[0].payload.exams || []
      await page.waitForTimeout(900)
      check(`${tag}: … and reaches the server with the settings`, (db.user_settings[0].payload.exams || saved).length === s.exams, JSON.stringify(db.user_settings[0].payload.exams || []))
      await page.goto(URL0 + '#/'); await page.waitForTimeout(500)
      await shot('home-exam-done')
    } else {
      check(`${tag}: taken on an earlier exam day, there is nothing left to do`, s.allDone && !(await vis('.now__go')), JSON.stringify(s.phases))
    }
    if (streakBefore !== null) check(`${tag}: the streak is not broken by the exam days`, s.streak >= streakBefore, `${streakBefore} → ${s.streak}`)
  } else {
    // SKIP=review,learn starts the day with those periods already ticked (to get at a later one quickly)
    if (process.env.SKIP) await page.evaluate(keys => { const s = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('session'); keys.forEach(k => s.markDone(k)) }, process.env.SKIP.split(','))
    if (date.getDay() === 4) check(`${tag}: Thursday pulls in young cards due Friday to Sunday`, s.review > s.due || s.review >= 24, `review ${s.review}, due ${s.due}`)
    if (s.pile.length && !process.env.SKIP) {
      // the home screen: the period's line, and minutes counted from what was measured (lib/minutes.js)
      const row = (await page.locator('.steps .step').first().innerText().catch(() => '')).replace(/\s+/g, '')
      const head = (await page.locator('.quest__count').first().innerText().catch(() => '')).replace(/\s+/g, '')
      check(`${tag}: the timetable's first line is 盤點, with the pile and today's count`, row.startsWith('盤點') && row.includes(`很久沒複習的字${s.pile.length}個，今天盤${s.stockToday}個`), row)
      check(`${tag}: the day's minutes on the home screen are the measured ones, well under the plan's`, head === `約${s.shown}分鐘` && s.shown > 0 && s.shown < s.planned, `${head} · shown ${s.shown}, planned ${s.planned}`)
    }
    // a word missed in an earlier 盤點 is the review's from then on (lib/lane.js: the last answer was wrong)
    if (stock.sittings && !stock.laneSeen && [...stock.wrong, ...stock.idk].some(id => s.reviewIds.includes(id))) stock.laneSeen = true
    for (let k = 0; k < Number(process.env.ROUNDS || 14); k++) {
      s = await state()
      const cur = s.phases.find(p => p.current)
      if (!cur) break
      await page.evaluate(() => scrollTo(0, 0))
      // 盤點 has a player of its own; where it ends in the next period, the thumb goes on from there
      if (cur.key === 'stock') await playStock(tag, date)
      else if (cur.key === 'series') await playSeries(tag)
      else { await tap('.now__go'); await page.waitForTimeout(450) }
      await playPhase(`${['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][date.getDay()]}-${cur.key}`)
      await page.waitForTimeout(350)
      const after = await state()
      const p2 = after.phases.find(p => p.key === cur.key)
      check(`${tag}: ${cur.key} is finished after it is played`, p2?.done || p2?.empty, JSON.stringify(p2))
    }
    s = await state()
    check(`${tag}: the whole timetable can be finished`, s.allDone, s.phases.filter(p => !p.done && !p.empty).map(p => p.key).join(','))
    {
      // Words cross the fourteen-day line during the day (five old lesson words, put into this page's memory
      // and taken out again): the pile sees them, the day's plan does not — no new first period in front of a
      // day already done, no other count.
      const seen = await page.evaluate(() => {
        const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
        const g = p._s.get('progress'); const ss = p._s.get('session')
        const keep = g.cards; const next = new Map(keep)
        const now = Date.now(); const DAY = 86400000
        let k = 0
        for (let id = 2600; k < 5 && id <= 2801; id++) {
          if (next.has(id)) continue
          next.set(id, { wordId: id, state: 'review', ease: 5, intervalDays: 20, stepIndex: 103, dueAt: now - 15 * DAY, reps: 4, lapses: 0, streak: 2, lastGrade: 2, lastReviewedAt: now - 40 * DAY, introducedAt: now - (90 + k) * DAY })
          k++
        }
        const pile0 = ss.stockPile.length
        g.cards = next
        const out = { added: ss.stockPile.length - pile0, keys: ss.phaseStatus.map(x => x.key).join(), plan: JSON.stringify(ss.phase.stock), allDone: ss.allDone, current: ss.phaseStatus.find(x => x.current)?.key || '', today: ss.stockToday }
        g.cards = keep
        return out
      })
      check(`${tag}: the day's plan does not change when the pile does — 盤點 neither appears nor grows mid-day`, seen.added === 5 && seen.keys === morning && seen.plan === JSON.stringify(plan) && seen.allDone && !seen.current && seen.today === 0, `${JSON.stringify(seen)} · this morning: ${morning} ${JSON.stringify(plan)}`)
    }
    await shot(`home-done`)
    // v7.4: the first class day, once the day is done: the period again, the course list and a replay; the song
    if (series.days.length === 1 && !series.again) { series.again = true; await seriesAgain(tag); await playSong(tag) }
  }
  // v7.5: 本期觀察 is read once a day (its first look at home), and the day's note is the one shown all day
  {
    const held = await page.evaluate(() => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('session').coachNote?.title || '')
    check(`${tag}: 本期觀察 is read once today, and the note is today's all day`, coachReadsOn(tag) === 1 && held === COACH_NOTE.title, `reads ${coachReadsOn(tag)}, note "${held}"`)
  }
  if (process.env.AUDIO) await speechReport(tag)
  streakBefore = (await state()).streak
}

/* ---------------- the pages around the day ---------------- */
for (const [route, name] of [['#/errors', 'errors'], ['#/stats', 'stats'], ['#/courses', 'courses'], ['#/me', 'me'], ['#/browse', 'browse'], ['#/settings', 'settings'], ['#/games', 'games'], ['#/exam', 'exam-closed'], ['#/summary', 'summary'], ['#/travel', 'travel']]) {
  await page.goto(URL0 + route, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await shot(name)
  // FULL=1: the whole of a long page as well, not only its first screen
  if (process.env.FULL && SHOTS) await page.screenshot({ path: join(SHOTS, `zz-full-${name}.png`), fullPage: true }).catch(() => {})
  if (name === 'browse' && await tap('.wrow')) { await page.waitForTimeout(600); await shot('browse-word'); if (process.env.FULL && SHOTS) await page.screenshot({ path: join(SHOTS, 'zz-full-browse-word.png'), fullPage: true }).catch(() => {}) }
  if (name === 'errors') {
    check('the notebook opens on a diagnosis by cause', await vis('.dx'), 'no .dx panel')
    if (await tap('.dx__go')) { await page.waitForTimeout(300); for (let i = 0; i < 6 && await vis('.wg'); i++) await playWord(); await shot('errors-drill'); await page.goto(URL0 + route); await page.waitForTimeout(300) }
    if (await tap('.lee .btn')) { await page.waitForTimeout(300); await shot('errors-leech'); for (let i = 0; i < 4 && await vis('.wg'); i++) await playWord() }
  }
}

/* ---------------- v7.3.1: how many a day follows the lane (lib/inventory.js stockCount, through session.fixStock) ---------------- */
{
  const home = async () => { await page.goto(URL0 + '#/me'); await page.waitForTimeout(250); await page.goto(URL0 + '#/'); await page.waitForTimeout(450) }
  const capWas = (await state()).cap
  // A large pile (210 placement cards two months old) and thirty words answered wrong and due — in this page's
  // memory only. The lane is then over this learner's cap of 24 a day.
  await page.evaluate(() => {
    const g = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('progress')
    const now = Date.now(); const DAY = 86400000
    const next = new Map(g.cards); const size = g.cards.size
    for (let id = 2001; next.size < size + 210 && id <= 2801; id++) {
      if (!next.has(id)) next.set(id, { wordId: id, state: 'review', ease: 4, intervalDays: 12, stepIndex: 102, dueAt: now - 40 * DAY, reps: 1, lapses: 0, streak: 1, lastGrade: 2, lastReviewedAt: now - 60 * DAY, introducedAt: now - 60 * DAY })
    }
    let k = 0
    for (let id = 2300; k < 30 && id <= 2801; id++) {
      if (next.has(id)) continue
      next.set(id, { wordId: id, state: 'review', ease: 6, intervalDays: 1, stepIndex: 101, dueAt: now - DAY, reps: 3, lapses: 1, streak: 0, lastGrade: 0, lastReviewedAt: now - 2 * DAY, introducedAt: now - 20 * DAY + k * 60000 })
      k++
    }
    g.cards = next
  })
  await home()
  const s0 = await state()
  // 2026-12-15: the daily review cap is not to be raised (spec-7.3.2). However large the pile, the home screen
  // suggests no other cap, and nothing changes it.
  const homeText = (await page.locator('#app').innerText().catch(() => '')).replace(/\s+/g, '')
  check('a large pile: the home screen suggests no other review cap, and the cap stays as the learner set it', s0.pile.length >= 210 && !(await vis('.cap')) && !/複習上限/.test(homeText) && s0.cap === capWas && db.user_settings[0].payload.reviewCap === capWas, `pile ${s0.pile.length}, cap ${capWas} → ${s0.cap}`)

  // the day's plan decided again, once with a cap the lane does not fit in and once with one it does
  // (the probe makes the day look unstarted while it decides — a day already under way gets no period at all,
  // checked just below — and puts the day back as it was)
  const decide = (cap, fresh = true) => page.evaluate(([c, f]) => {
    const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
    p._s.get('settings').set({ reviewCap: c })
    const ss = p._s.get('session'); const pr = p._s.get('progress')
    const done = ss.phase.done; const total = pr.today.total_count
    ss.phase = { ...ss.phase, stock: undefined, done: f ? {} : done }
    if (f) pr.today = { ...pr.today, total_count: 0 }
    ss.fixStock()
    const first = { ...ss.phase.stock }
    ss.fixStock()   // … and a second look the same day decides nothing
    const again = JSON.stringify(ss.phase.stock) === JSON.stringify(first)
    ss.phase = { ...ss.phase, done }
    pr.today = { ...pr.today, total_count: total }
    return { ...first, again, started: Object.keys(done || {}).length + ' done, ' + total + ' answered' }
  }, [cap, fresh])
  const tight = await decide(24)
  const roomy = await decide(500)
  const late = await decide(24, false)
  check('a day already under way when the plan is first made (the app updated mid-day, a second device) gets no 盤點 period', late.on === false && late.count === 0 && late.late === true, JSON.stringify(late))
  check('the day\'s count of 盤點: forty while more words are being learned than a day\'s reviews hold, sixty when they fit', tight.count === 40 && tight.lane > 24 && tight.pile >= 210 && tight.on && tight.again && roomy.count === 60 && roomy.lane === tight.lane && roomy.again, `${JSON.stringify(tight)} · ${JSON.stringify(roomy)}`)
  // the learner's own cap back
  await page.evaluate(c => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('settings').set({ reviewCap: c }), capWas)
}

/* ---------------- v7.3.1: a network that never answers does not hold the day behind 盤點 ---------------- */
{
  // The app is opened on the period (iOS bringing the page back), on a device with no copy of the cards, and
  // the cards do not come. App.vue lets the lesson through after 12 s; the screen waits (it never runs on a
  // deck that is not loaded), and after another 12 s says so and offers to put the period off.
  // (Opened from a blank page: reached from inside the app on a day without the period, it would only hand on.)
  // The last day played may have done its 盤點 already (DAYS ≥ 19: 12/21 has one); it is undone here, in the
  // day's stored state the reload reads, so that a tick seen while waiting is the waiting screen's own doing.
  // (in the store too: it writes its own copy back when the page is left)
  await page.evaluate(uid => {
    const ss = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('session')
    const { stock, ...done } = ss.phase.done || {}
    if (stock) ss.phase = { ...ss.phase, done }
    const key = `ngsl.session.${uid}`
    const day = JSON.parse(localStorage.getItem(key) || 'null')
    if (day?.done?.stock) { delete day.done.stock; localStorage.setItem(key, JSON.stringify(day)) }
  }, USER_ID)
  await clearCardMirror()
  await page.goto('about:blank')
  slowCards = 90000
  const t0 = Date.now()
  const re = page.goto(URL0 + '#/stock?phase=1').catch(() => {})
  const hinted = await page.locator('.stk__wait').first().waitFor({ state: 'visible', timeout: 34000 }).then(() => true).catch(() => false)
  const took = (Date.now() - t0) / 1000
  const look = () => page.evaluate(() => {
    const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
    return { said: document.querySelector('.stk__desc')?.textContent.trim() || '', loaded: p._s.get('progress').loaded, intro: !!document.querySelector('.stk__intro .stk__title'), done: !!p._s.get('session').phase.done?.stock, route: location.hash }
  }).catch(e => ({ error: String(e) }))
  const waiting = await look()
  await tap('.stk__wait'); await page.waitForTimeout(400)
  const after = await look()
  slowCards = 0
  await re
  await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('progress')?.loaded, null, { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(400)
  check('盤點 waiting for cards that do not come says so after a while and can be put off for today — and does not run meanwhile', hinted && took > 20 && took < 32 && waiting.said === '資料還在載入。' && !waiting.loaded && !waiting.intro && !waiting.done && after.done && !after.route.startsWith('#/stock') && !after.loaded, `after ${took.toFixed(1)} s: ${JSON.stringify(waiting)} → ${JSON.stringify(after)}`)
}

if (stock.sittings) {
  check('盤點: every way of answering was played — right, right after six seconds (a pass), a wrong meaning, a matched (dimmed) meaning for another word, 不認得, and 不認得 on a word that was not the current one', stock.right.size > 5 && stock.slow.size > 0 && stock.wrong.size > 0 && stock.idk.size > 0 && stock.dimWrong > 0 && stock.aside > 0, `right ${stock.right.size}, slow ${stock.slow.size}, wrong ${stock.wrong.size} (dimmed ${stock.dimWrong}), 不認得 ${stock.idk.size} (another row ${stock.aside})`)
  check('盤點: the seven meanings are in the same place on every screen of five', stock.tops.size === 1, [...stock.tops].join(' | '))
  check(`盤點: the words and their meanings fit the screen (${VW}×${VH}) without scrolling, on every screen`, stock.screens > 0 && stock.fit === stock.screens, `${stock.fit} of ${stock.screens}`)
  check('盤點: a tap in the moment the current word changes, a new screen comes up, or 下一組 appears is not taken', stock.doubleTap > 0 && stock.earlyNext > 0 && stock.earlyScreen > 0, `double taps ${stock.doubleTap}, early 下一組 ${stock.earlyNext}, early new screen ${stock.earlyScreen}`)
  check('盤點: missed words were taught after their screen', stock.taught > 0, `${stock.taught} taught`)
  check('盤點: five answers tapped 0.12 s apart each went to its own word (none lost, none on the next word)', !!stock.fast && stock.fast.marks === stock.fast.want, JSON.stringify(stock.fast))
  if (stock.sittings > 1 || DAYS > 4) check('盤點: a word missed there is in the review on a later class day', !!stock.laneSeen, `${stock.wrong.size + stock.idk.size} missed`)
}
check('the tutor was asked about misses, and only about misses', ai.tutor > 0 && ai.tutor <= stats.wrong + stats.idk + 5, `${ai.tutor} notes for ${stats.wrong} misses`)
// v7.3: not about every miss — a slip, a guess, 不知道 and a new word's first miss wait for 問老師
check('the tutor is not asked about every miss', stats.askShown > 0 && ai.tutor < stats.wrong, `${ai.tutor} requests for ${stats.wrong} misses; asked at once ${stats.noteNow}, 問老師 offered ${stats.askShown}, tapped ${stats.asked}, answered ${stats.askAnswered}`)
check('問老師, when tapped, is answered', stats.asked === 0 || stats.askAnswered === stats.asked, `${stats.askAnswered} of ${stats.asked}`)
check('a miss carries its task and its sentence to the server', db.error_log.filter(e => e.kind === 'word' && e.payload?.task).length > 3 && db.error_log.some(e => e.kind === 'word' && /^[0-9a-f]{12}$/.test(e.payload?.sent || '')), `${db.error_log.filter(e => e.kind === 'word' && e.payload?.task).length} with a task, ${db.error_log.filter(e => e.kind === 'word' && e.payload?.sent).length} with a sentence`)
check('every way of being wrong was exercised', stats.idk > 0 && stats.guess > 0 && stats.retry > 0 && stats.wrong > 5 && stats.right > 20, JSON.stringify({ ...stats, kinds: undefined, causes: undefined }))
check('the ladder asked in many shapes', Object.keys(stats.kinds).length >= 7, JSON.stringify(stats.kinds))
check('misses were given several different causes', Object.keys(stats.causes).length >= 4, JSON.stringify(stats.causes))
check('no vocabulary answer was marked against the dictionary', stats.mismatch === 0, `${stats.mismatch} mismatches`)
if (process.env.DIST) check('Vue has nothing to warn about (development build)', vueWarns.size === 0, [...vueWarns].map(([k, n]) => `${n}× ${k}`).join(' | ').slice(0, 1500))
check('the sound and letter hints were used on spelling', stats.helped > 0, `${stats.helped} helped spellings`)
check('a collocation two words complete was met both ways (right too / simply right)', stats.also > 0 && stats.twin > 0, `也對 ${stats.also}, 同字母 ${stats.twin}`)
check('errors carry their cause to the server', db.error_log.filter(e => e.kind === 'word' && e.payload?.cause).length > 3, `${db.error_log.filter(e => e.payload?.cause).length} of ${db.error_log.length} rows`)
{
  const classDays = Array.from({ length: DAYS }, (_, d) => new Date(START.getTime() + d * DAY).getDay()).filter(w => ![5, 6, 0].includes(w)).length
  check('影集: an episode on every class day, in order, one a day', series.days.length === classDays && series.days.every((d, k) => d.id === SERIES[k].id), series.days.map(d => `${d.tag} ${d.id}`).join(', '))
  check('影集: the song of the week was opened from the home screen', !!series.again)
  console.log(`  series: ${series.days.map(d => d.id).join(' ')} · lines heard in the listening stage ${series.heard} · voices asked of the audio engine ${[...series.voices].join('/') || '—'} (${series.recorded}/${series.played} from recordings) · device-voice pitches ${[...series.pitches].join('/') || '—'}`)
}
check('本期觀察: the app never wrote to coach_notes, and read it once a day', coach.writes === 0 && coach.reads.length === PRE + DAYS && coach.reads.every(r => /user_id=eq\./.test(r.query) && /visible=eq\.true/.test(r.query) && /limit=1/.test(r.query)), `${coach.writes} writes, ${coach.reads.length} reads for ${PRE + DAYS} days: ${coach.reads.map(r => r.day).join(' ')}`)
check('nothing was loaded from YouTube', youtube.length === 0, youtube.slice(0, 3).join(' | '))
check('no console errors', errors.length === 0, errors.slice(0, 4).join(' ‖ '))
{
  const data = cutOff.filter(c => !c.audio)
  console.log(`  requests on their way when this script reloaded, cut off (WebKit reports them as page errors): ${cutOff.length} — audio fetched ahead ${cutOff.length - data.length}, data ${data.length}${data.length ? ': ' + data.map(c => `${c.day} ${c.url.split('?')[0].split('/').pop()}`).join(', ') : ''}`)
  check(`at most ${CUT_MAX} data requests (not audio fetched ahead) cut off by this script's own reloads`, data.length <= CUT_MAX, data.map(c => `${c.day} ${c.url.slice(0, 80)}`).join(' | '))
}

await browser.close()
server.close()
const failed = checks.filter(c => !c[1])
if (process.env.AUDIO) {
  console.log('\nGemini TTS requests per day (limit: 100 a day, 10 a minute):')
  for (const [d, list] of Object.entries(ai.tts)) console.log(`  ${d}: ${list.length} requests, ${new Set(list).size} different sentences`)
  console.log(`  by model: ${JSON.stringify(ai.ttsBy)}; refused for the per-minute limit: ${ai.limited}`)
  const slow = speechAll.filter(e => e.waited > 400)
  console.log(`  played: ${speechAll.length} sentences, ${slow.length} waited > 0.4 s${slow.length ? `, avg ${Math.round(slow.reduce((a, e) => a + e.waited, 0) / slow.length)} ms` : ''}`)
  if (process.env.TTSLOG) writeFileSync(process.env.TTSLOG, JSON.stringify({ requests: ai.tts, plays: speechAll }, null, 1))
}
console.log(`\nplayed ${DAYS} days: ${stats.word} word tasks (${stats.right} right, ${stats.wrong} wrong; 不知道 ${stats.idk}, 用猜的 ${stats.guess}, 再試 ${stats.retry}; 也對 ${stats.also}, 同字母 ${stats.twin}, 省略首字母 ${stats.cueless})`)
console.log(`  kinds  ${JSON.stringify(stats.kinds)}\n  causes ${JSON.stringify(stats.causes)}`)
console.log(`${checks.length - failed.length}/${checks.length} checks passed${failed.length ? '\n' + failed.map(c => `  ✗ ${c[0]} → ${c[2]}`).join('\n') : ''}`)
process.exit(failed.length ? 1 : 0)
