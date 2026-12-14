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
 */
// PW_MODULE: a newer Playwright, when the installed Safari engine is newer than this repo's (see BROWSER)
const { chromium, webkit } = process.env.PW_MODULE ? await import(process.env.PW_MODULE) : await import('playwright')
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeLookup } from '../src/lib/lexicon.js'
import { taskFor, makeFrames } from '../src/lib/tasks.js'
import { makeForms } from '../src/lib/forms.js'
import WORDFORMS from '../src/data/wordforms.js'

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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' }
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (!p.startsWith(BASE)) { res.writeHead(302, { Location: BASE }); return res.end() }
  p = p.slice(BASE.length) || 'index.html'
  try {
    const buf = await readFile(join(ROOT, process.env.DIST || 'dist', p))   // DIST=dist-dev: a development build, whose Vue warns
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
const db = {
  card_progress: cards,
  daily_log: [1, 2, 3].map(k => ({ user_id: USER_ID, day: new Date(START.getTime() - k * DAY).toLocaleDateString('sv'), new_count: 8, review_count: 20, correct_count: 22, total_count: 28, seconds: 1500, completed: true })),
  user_settings: [{ user_id: USER_ID, payload: { geminiKey: 'stub-key', newPerDay: 6, reviewCap: 24, dailyMinutes: 40, targetWords: 1500 } }],
  grammar_progress: ['g01', 'g02', 'g03', 'g04', 'g05'].map((id, i) => ({ user_id: USER_ID, grammar_id: id, state: 'review', ease: 2.5, interval_days: 3, step_index: 0, due_at: iso(START.getTime() + (i === 0 ? -1 : 4) * DAY), reps: 2, lapses: 0, streak: 1, correct: 8, attempts: 10 })),
  error_log: [], review_log: [], articles: [], dialogues: [], profiles: []
}
const KEYS = { card_progress: ['word_id'], daily_log: ['day'], user_settings: ['user_id'], grammar_progress: ['grammar_id'] }
let errId = 1

/* ---------------- browser ---------------- */
const CHROME = [process.env.CHROME_PATH].find(p => p && existsSync(p))
// BROWSER=webkit: Safari's engine, the one every iPhone browser uses
const WEBKIT = [process.env.WEBKIT_PATH, join(process.env.HOME || '', 'Library/Caches/ms-playwright/webkit-2388/pw_run.sh')].find(p => p && existsSync(p))
const browser = process.env.BROWSER === 'webkit' ? await webkit.launch({ executablePath: WEBKIT }) : await chromium.launch({ executablePath: CHROME })
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.SCALE || 2), isMobile: true, hasTouch: true, colorScheme: 'light',
  // AUDIO=1 plays as iOS 27, where Web Speech is silent and every sentence is a Gemini TTS request
  userAgent: process.env.AUDIO
    ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
    : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
})
await ctx.addInitScript(() => {
  // AUDIO=1: every play of the audio engine reports how long it waited (lib/audioTts.js speakAudio)
  window.__ttsTrace = []
  // speech is recorded, not spoken
  const log = { spoken: [] }
  window.__tts = log
  class U { constructor (t) { this.text = t; this.volume = 1; this.rate = 1; this.pitch = 1; this.voice = null } }
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices: () => [{ voiceURI: 'stub', name: 'Stub Samantha', lang: 'en-US', localService: true, default: true }],
    addEventListener () {}, removeEventListener () {},
    speak (u) { if (u.volume > 0) log.spoken.push(u.text); synth.speaking = true; setTimeout(() => { synth.speaking = false; u.onend?.({}) }, 30) },
    cancel () { synth.speaking = false }, pause () {}, resume () {}
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true })
})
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
  if (!(table in db)) return json([])
  const q = url.searchParams
  const eq = (row, k) => { const v = q.get(k); return !v?.startsWith('eq.') || String(row[k]) === v.slice(3) }
  if (req.method() === 'GET') {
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
page.on('console', m => {
  if (m.type() === 'error' && !NOISE.test(m.text())) errors.push(m.text().slice(0, 300))
  if (m.type() === 'warning' && m.text().startsWith('[Vue warn]')) { const k = m.text().split('\n')[0].slice(0, 200); vueWarns.set(k, (vueWarns.get(k) || 0) + 1) }
})
page.on('pageerror', e => errors.push('PAGEERROR: ' + String(e.message).slice(0, 300)))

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
    } else if (!t.exam && chance(0.2)) {
      // asks for help first: the sound, then a letter — still right, but helped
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
  if (await vis('.comp__box')) {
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
    review: s.reviewCards.length, exams: (st.state.exams || []).length, cards: g.cards.size, today: g.today.total_count
  }
})

await page.clock.install({ time: START })
await page.clock.resume()
await page.goto(URL0 + '#/login', { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await shot('login')
{
  const names = await page.locator('.book .book__name').allTextContents()
  check('the login screen offers the three learners (v7.0.1: 玟廷 is back)', names.join() === LEARNERS.map(l => l.name).join(), names.join(' | '))
  // every name has a portrait drawn (a canvas with something on it)
  const drawn = await page.evaluate(() => [...document.querySelectorAll('.book canvas')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n }))
  check('each learner has a portrait', drawn.length === 3 && drawn.every(n => n > 60), drawn.join(','))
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

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']
let streakBefore = null
for (let d = 0; d < DAYS; d++) {
  const date = new Date(START.getTime() + d * DAY)
  const tag = `${date.getMonth() + 1}/${date.getDate()}(${WEEKDAY[date.getDay()]})`
  dayLabel = tag
  const examDay = [5, 6, 0].includes(date.getDay())   // v7.1: Friday to Sunday
  if (d > 0) {
    await setClock(date)
    await page.goto(URL0 + '#/', { waitUntil: 'networkidle' })
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('progress')?.loaded, null, { timeout: 8000 }).catch(() => {})
    await page.waitForTimeout(700)
  }
  let s = await state()
  await shot(examDay ? (s.examDone ? 'home-exam-done' : 'home-exam') : (date.getDay() === 4 ? 'home-thursday' : 'home-weekday'))
  console.log(`${tag}: ${s.phases.map(p => p.key).join(' › ')}  (待複習 ${s.review}/${s.due} · 連續 ${s.streak})`)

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
    for (let k = 0; k < Number(process.env.ROUNDS || 14); k++) {
      s = await state()
      const cur = s.phases.find(p => p.current)
      if (!cur) break
      await page.evaluate(() => scrollTo(0, 0))
      await tap('.now__go'); await page.waitForTimeout(450)
      await playPhase(`${['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][date.getDay()]}-${cur.key}`)
      await page.waitForTimeout(350)
      const after = await state()
      const p2 = after.phases.find(p => p.key === cur.key)
      check(`${tag}: ${cur.key} is finished after it is played`, p2?.done || p2?.empty, JSON.stringify(p2))
    }
    s = await state()
    check(`${tag}: the whole timetable can be finished`, s.allDone, s.phases.filter(p => !p.done && !p.empty).map(p => p.key).join(','))
    await shot(`home-done`)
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
check('no console errors', errors.length === 0, errors.slice(0, 4).join(' ‖ '))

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
