/**
 * The robot's core: what every station's player stands on, and nothing about
 * any one station.
 *
 *   readOptions(env)   the run's options (every environment variable is listed in README.md)
 *   openRobot(opt)     → ctx: the built app in a real browser, in front of a server answered here, in memory
 *   openDevice(ctx, { name, dist })   → a second phone in front of the same server: a ctx of its own, whose page,
 *                      storage and clock are its own and everything else the first one's
 *   closeRobot(ctx)
 *   finish(ctx)        the checks every run ends with: console errors, YouTube, cut-off requests
 *   speechReport(ctx, tag), speechSummary(ctx)   AUDIO=1: how long each sentence waited
 *   tagOf(date) dayOf(date)   "12/3(四)" · "2026-12-03"
 *   USER_ID, LEARNERS, DAY (ms)
 *
 * `ctx` is the one object handed from module to module. On it:
 *
 *   opt                  the options
 *   rand() chance(p)     the run's dice (SEED)
 *   wantsRight()         is the next answer to be a right one? (PLAY, WRONG)
 *   dict                 the dictionary the player knows, read from src/data: base seed lookup headOf idOfHead
 *                        cuts frames squish zhKey glossesOf fullOf
 *   me START             the learner played, the morning the run starts on
 *   db PILE coach ai youtube      the fake server: its tables as they are NOW, and what was asked of the rest
 *                                 (ai.log: every request to Gemini, with the screen it came from; ai.replies: a
 *                                 station's module may play the model: prompt => an object, a text, or null)
 *   isPileRow pileNow             the old pile, worked out from the server's rows
 *   page URL0            the page (Playwright) and the app's address
 *   dayLabel             set by the day loop: requests and errors are kept under it
 *   slowCards            set to n: the learner's cards take n ms to arrive; back to 0 answers those waiting
 *   startClock(date) setClock(date) now()     the time in the app
 *   offline(on)          this phone has no connection (the app itself still loads, as from its service worker)
 *   state()              what the app's stores say of the day (never of a right answer)
 *   call(fn, …args)      runs fn({ session, progress, settings }, …args) in the page
 *   look()               what the page says of itself through its attributes: screen, step, questions, sheet
 *   check(name, pass, detail)     one check (a failed one is printed at once and fails the run); all in `checks`
 *   shot(name)           a screenshot of a new kind of screen (SHOTS), and the check that nothing is wider than it;
 *                        fullShot(name): the whole page, however long (FULL=1)
 *   wider() widest()     by how many px the page is too wide, and what makes it so. (Never by comparing with
 *                        innerWidth: a phone zooms out until a page that is too wide fits, and they are the same again)
 *   vis(sel) tap(sel) textOf(sel) routeNow() quiet(ms) reload()     the page, looked at and pressed
 *   heard(n)             the last n things that were played to the learner, in full: { text, word, voice, at }
 *   held()               waits until taps are taken again (lib/tapGuard.js)
 *   openStation(key) goHome() gone(route) stationState(key)      the stations, from the home screen and back
 *   between(n)           a station's player says "between two questions": here the day loop may reload the page, leave
 *                        and come back … → true: the screen has to be read again
 *   errors vueWarns consoleAll cutOff seenShots            what the run has collected
 *
 * A station's module adds its own tallies in its init(ctx) (README.md).
 *
 * Nothing is heard: the page's sound is off before the app loads (mute, below), unless SOUND=1.
 */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeLookup } from '../../src/lib/lexicon.js'
import { taskFor, makeFrames } from '../../src/lib/tasks.js'
import { makeForms } from '../../src/lib/forms.js'
import WORDFORMS from '../../src/data/wordforms.js'
import { watchPage, attach, newTally } from './watch.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const BASE = '/ngsl-learner/'
export const DAY = 86400000
export const USER_ID = '11111111-2222-3333-4444-555555555555'
// WHO=2 plays as the third learner (玟廷, whose character is the cat); default Dai
export const LEARNERS = [{ name: 'Dai', email: 'dai@ngsl.app', avatar: 'him' }, { name: 'Xin', email: 'xin@ngsl.app', avatar: 'her' }, { name: '玟廷', email: 'wenting@ngsl.app', avatar: 'cat' }]
const iso = t => new Date(t).toISOString()
/** A row of daily_log as the table gives it back: every column, the ones not written at their defaults. */
export const dayRow = (day, o = {}) => ({ user_id: USER_ID, day, new_count: 0, review_count: 0, correct_count: 0, total_count: 0, grammar_correct: 0, grammar_total: 0, article_done: false, article_correct: 0, article_total: 0, seconds: 0, completed: false, ...o })
export const OLD_PAPERS = [
  { week: '2026-11-16', day: '2026-11-20', monthly: 0, pct: 62, s: { listen: [5, 9], vocab: [11, 18], grammar: [7, 10] }, c: { pos: 4, listening: 3 }, ms: 1290 },
  { week: '2026-11-23', day: '2026-11-28', monthly: 0, pct: 38, s: { listen: [3, 9], vocab: [6, 18], grammar: [5, 10] }, c: { pos: 6, spelling: 4 }, ms: 1410 }
]
export const dayOf = date => new Date(date).toLocaleDateString('sv')
export const tagOf = date => `${date.getMonth() + 1}/${date.getDate()}(${['日', '一', '二', '三', '四', '五', '六'][date.getDay()]})`

/** The run's options, from the environment. */
export function readOptions (env = process.env) {
  const only = env.ONLY || ''
  // DAYS=6: six days in a row · DAYS=3,5,3: three days practised, five days off, three more
  const spans = String(env.DAYS || (only ? 1 : 6)).split(',').map(Number)
  if (!spans.every(n => n >= 0)) throw new Error(`DAYS=${env.DAYS}: a number of days, or days on, off, on … with commas`)
  const play = env.PLAY || 'mixed'
  if (!['right', 'wrong', 'mixed'].includes(play)) throw new Error(`PLAY=${play}: right, wrong or mixed`)
  return {
    port: Number(env.PORT || 4179),
    dist: env.DIST || '',                       // '' = dist
    v8: env.V8 || '/tmp/ngsl-v8-base',          // a build of v8 (PART=two, PART=update)
    // what is played
    part: env.PART || '',
    spans, days: spans.filter((n, i) => i % 2 === 0).reduce((a, n) => a + n, 0),
    from: Number(env.FROM || 0),
    who: Number(env.WHO || 0),
    seed: Number(env.SEED || 1),
    play,
    wrong: play === 'right' ? 0 : play === 'wrong' ? 1 : Number(env.WRONG ?? 0.25),
    order: env.ORDER || 'any',                  // app: the stations as the app leads from one to the next
    cuts: env.CUTS !== '0',                     // 0: no reload, no jump to another station, no early end
    only,
    skip: env.SKIP ? env.SKIP.split(',') : null,
    rounds: Number(env.ROUNDS || 20),
    steps: Number(env.STEPS || 6000),
    // in what
    browser: env.BROWSER || 'chromium',
    playwright: env.PW_MODULE || 'playwright',
    chromePath: env.CHROME_PATH || '',
    webkitPath: env.WEBKIT_PATH || '',
    homeDir: env.HOME || '',
    view: (env.VIEW || '390x844').split('x').map(Number),
    scale: Number(env.SCALE || 2),
    // speech
    sound: !!env.SOUND,
    speed: Number(env.SPEED || (env.AUDIO || env.SOUND ? 1 : 5)),   // recordings are played this many times faster
    audio: !!env.AUDIO,
    ttsMs: Number(env.TTS_MS || 0),
    ttsRpm: Number(env.TTS_RPM || 0),
    ttsModels: Number(env.TTS_MODELS || 1),
    tap: !!env.TAP,
    pace: Number(env.PACE || 0),
    // what is written down
    shots: env.SHOTS || '',
    full: !!env.FULL,
    trace: Number(env.TRACE || 0),
    ttsLog: env.TTSLOG || '',
    checkLog: env.CHECKLOG || ''
  }
}

export async function openRobot (opt = readOptions()) {
  const ctx = { opt, name: '', dayLabel: 'setup', slowCards: 0, checks: [], errors: [], consoleAll: [], cutOff: [], vueWarns: new Map(), seenShots: new Set(), youtube: [], speechAll: [], servers: [], writes: [], count: { reloads: 0 }, watch: newTally() }
  if (opt.shots) mkdirSync(opt.shots, { recursive: true })
  let rseed = opt.seed
  ctx.rand = () => { rseed = (rseed * 1664525 + 1013904223) >>> 0; return rseed / 4294967296 }
  ctx.chance = p => ctx.rand() < p
  ctx.wantsRight = () => (opt.play === 'right' ? true : opt.play === 'wrong' ? false : !ctx.chance(opt.wrong))
  ctx.dict = readDictionary()
  ctx.between = async () => false             // (play.mjs)
  ctx.ai = { calls: 0, tutor: 0, tts: {}, rpm: {}, limited: 0, ttsBy: {}, log: [], replies: [] }   // tts: day → [texts asked for]
  seedServer(ctx)
  ctx.browser = await launch(opt)
  // DIST=dist-dev: a development build, whose Vue warns (a folder of the repo, or an absolute path)
  ctx.URL0 = await serveApp(ctx, opt.port, () => opt.dist || 'dist')
  await openPhone(ctx)
  return ctx
}

/** A phone in front of the server: its storage, its connection, its page. */
async function openPhone (dev) {
  await openTab(dev)
  await answerServer(dev)
  await answerGemini(dev)
  await openPage(dev)
  addHelpers(dev)
  attach(dev)
}

/**
 * A second phone (or tablet) of the same learner: the same server, checks, dice and dictionary; a page, a storage,
 * a clock and a connection of its own. With `dist` (a folder, or a function that says which) it runs another build,
 * from a port of its own (PORT + 1, + 2 …). `old`: that build is one of v8, which robot/watch.mjs does not judge.
 */
export async function openDevice (ctx, { name, dist = '', old = false } = {}) {
  const dev = Object.create(ctx)
  dev.name = name
  dev.old = old
  dev.dayLabel = ctx.dayLabel
  dev.isOffline = false; dev.onlineAt = 0; dev.slowCards = 0     // (its own: not the first phone's)
  if (dist) dev.URL0 = await serveApp(ctx, ctx.opt.port + ctx.servers.length, typeof dist === 'function' ? dist : () => dist)
  await openPhone(dev)
  return dev
}

export async function closeRobot (ctx) {
  await ctx.browser.close()
  for (const s of ctx.servers) s.close()
}

/* ---------------- the dictionary the player knows ---------------- */
function readDictionary () {
  const base = JSON.parse(readFileSync(join(ROOT, 'src/data/words.base.json'), 'utf8'))
  const seed = JSON.parse(readFileSync(join(ROOT, 'src/data/words.seed.json'), 'utf8'))
  const lookup = makeLookup(base)
  const headOf = new Map(base.map(w => [w.id, w.h.toLowerCase()]))
  const idOfHead = new Map(base.map(w => [w.h.toLowerCase(), w.id]))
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
  return { base, seed, lookup, headOf, idOfHead, squish, cuts, frames, zhKey, glossesOf, fullOf }
}

/* ---------------- the app: a folder, served ---------------- */
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' }
/** @param {() => string} dist  the folder, asked at every request: a run may put another build in its place (PART=update) @returns the app's address */
async function serveApp (ctx, port, dist) {
  const server = http.createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (!p.startsWith(BASE)) { res.writeHead(302, { Location: BASE }); return res.end() }
    p = p.slice(BASE.length) || 'index.html'
    try {
      const buf = await readFile(join(resolve(ROOT, dist()), p))
      res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' }); res.end(buf)
    } catch { res.writeHead(404); res.end() }
  })
  // this machine only: without a host Node listens on every interface, which
  // puts the app on whatever network the laptop happens to be on
  await new Promise((resolve, reject) => { server.on('error', reject); server.listen(port, '127.0.0.1', resolve) })
  ctx.servers.push(server)
  return `http://127.0.0.1:${port}${BASE}`
}

/* ---------------- the learner the run starts with: the server's tables on the first morning ---------------- */
/** Fills ctx.db. (Called again, the server is as it was on the first morning.) */
export function seedServer (ctx) {
  const { opt, dict: { base, seed } } = ctx
  const START = ctx.START = new Date(2026, 11, 3 + opt.from, 9, 0, 0)        // Thursday 3 December 2026, 09:00 (FROM=4 starts on the Monday)
  ctx.me = LEARNERS[opt.who]
  // 150 words already in the deck, on every rung, some due, some due on the exam days, a few leeches.
  // v7.3: the first 90 were met in lessons (each at its own time — they are in the learning lane), the last 60
  // were written by a placement test in one instant (they are not); a few were answered wrong last time.
  const ids = ctx.deckIds = base.map(w => w.id).filter(id => seed[id]).slice(20, 170)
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
  const PILE = ctx.PILE = (() => {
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
  ctx.isPileRow = (r, now) => !!r && r.state === 'review' && Date.parse(r.due_at) <= now - 14 * DAY && r.last_grade !== 0 &&
    (PLACED.has(Date.parse(r.introduced_at)) || now - Date.parse(r.introduced_at) >= 60 * DAY)
  ctx.pileNow = now => ctx.db.card_progress.filter(r => ctx.isPileRow(r, now)).map(r => r.word_id)
  ctx.db = {
    card_progress: cards,
    daily_log: [1, 2, 3].map(k => dayRow(dayOf(START.getTime() - k * DAY), { new_count: 8, review_count: 20, correct_count: 22, total_count: 28, seconds: 1500, completed: true })),
    // (exams: two weekly papers of v8, which 統計 goes on showing)
    user_settings: [{ user_id: USER_ID, payload: { geminiKey: 'stub-key', newPerDay: 6, reviewCap: 24, dailyMinutes: 40, targetWords: 1500, exams: OLD_PAPERS } }],
    grammar_progress: ['g01', 'g02', 'g03', 'g04', 'g05'].map((id, i) => ({ user_id: USER_ID, grammar_id: id, state: 'review', ease: 2.5, interval_days: 3, step_index: 0, due_at: iso(START.getTime() + (i === 0 ? -1 : 4) * DAY), reps: 2, lapses: 0, streak: 1, correct: 8, attempts: 10 })),
    error_log: [], review_log: [], articles: [], dialogues: [], profiles: []
  }
  /**
   * v7.5: 本期觀察 (coach_notes). Not there at first (the SQL not pasted yet: PostgREST answers 404 "relation does not
   * exist"); then there, read the way RLS lets a learner read it — their own visible notes — with the query's own
   * filters, order, limit and columns applied as PostgREST does. Every request is logged by day; the app never writes.
   */
  ctx.coach = { table: false, rows: [], reads: [], writes: 0 }
}

/* ---------------- in the page, before the app: silence, and speech written down ---------------- */
/**
 * The Mac this runs on is in use: nothing the robot plays may be heard. Chromium is silent when headless
 * (Playwright passes --mute-audio); WebKit has no such switch, so the page's sound is turned to zero just before
 * the speaker. Everything else stays: clips load, decode, play for their full time and report their end; an
 * OfflineAudioContext is not touched. SOUND=1 leaves the sound on.
 */
function mute () {
  if (window.__muted) return   // (a Playwright that mutes its pages by itself was here first)
  window.__muted = true
  if (window.AudioNode) {
    const connect = AudioNode.prototype.connect; const zero = new WeakMap()
    AudioNode.prototype.connect = function (to, ...rest) {
      if (!(to instanceof AudioDestinationNode) || (window.OfflineAudioContext && to.context instanceof OfflineAudioContext)) return connect.call(this, to, ...rest)
      let g = zero.get(to.context)
      if (!g) { g = to.context.createGain(); g.gain.value = 0; connect.call(g, to); zero.set(to.context, g) }
      connect.call(this, g, ...rest)
      return to
    }
  }
  if (window.HTMLMediaElement) {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { try { this.volume = 0 } catch { /* read-only on iOS */ } return play.call(this) }
  }
  if (window.SpeechSynthesis) {
    const speak = SpeechSynthesis.prototype.speak
    SpeechSynthesis.prototype.speak = function (u) { try { u.volume = 0 } catch { /* keep it */ } return speak.call(this, u) }
  }
}
function recordSpeech () {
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
}

/** Recordings played `times` as fast (SPEED): a day of the robot has minutes of them, and nobody is listening. */
function hurry (times) {
  const start = window.AudioBufferSourceNode?.prototype.start
  if (!start || !(times > 1)) return
  AudioBufferSourceNode.prototype.start = function (...a) {
    if (!(window.OfflineAudioContext && this.context instanceof OfflineAudioContext)) this.playbackRate.value *= times
    return start.apply(this, a)
  }
}

/** Without a connection (ctx.offline): kept in the phone's storage, so that a reload finds it as it was. */
function network () {
  const off = () => { try { return localStorage.getItem('robot.offline') === '1' } catch { return false } }
  Object.defineProperty(Navigator.prototype, 'onLine', { get: () => !off(), configurable: true })
}

/* ---------------- browser ---------------- */
async function launch (opt) {
  // PW_MODULE: a newer Playwright, when the installed Safari engine is newer than this repo's (see BROWSER)
  const { chromium, webkit } = await import(opt.playwright)
  const CHROME = [opt.chromePath].find(p => p && existsSync(p))
  // BROWSER=webkit: Safari's engine, the one every iPhone browser uses
  const WEBKIT = [opt.webkitPath, join(opt.homeDir, 'Library/Caches/ms-playwright/webkit-2388/pw_run.sh')].find(p => p && existsSync(p))
  return opt.browser === 'webkit' ? webkit.launch({ executablePath: WEBKIT }) : chromium.launch({ executablePath: CHROME })
}
async function openTab (dev) {
  const { opt, youtube } = dev
  // VIEW=375x667: an iPhone SE's screen instead of the 390×844 of the phones in use (v7.4.1: 盤點 must fit it)
  const [VW, VH] = opt.view
  const tab = dev.tab = await dev.browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: opt.scale, isMobile: true, hasTouch: true, colorScheme: 'light',
    // AUDIO=1 plays as iOS 27, where Web Speech is silent and every sentence is a Gemini TTS request
    userAgent: opt.audio
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
      : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  })
  // One script, because the order of several is not promised: the mute comes before anything else.
  await tab.addInitScript([opt.sound ? null : mute, recordSpeech, network, watchPage].filter(Boolean).map(f => `;(${f})()`).join('\n') + `\n;(${hurry})(${opt.speed})`)
  // v7.4: the song of the week links to YouTube and must load nothing from it (no embed, no thumbnail)
  for (const host of ['**/*youtube.com/**', '**/*youtube-nocookie.com/**', '**/*ytimg.com/**', '**/*googlevideo.com/**', '**/youtu.be/**']) {
    await tab.route(host, r => { youtube.push(r.request().url()); return r.abort() })
  }
  await tab.route('**/registerSW.js', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }))
  await tab.route('**/sw.js', r => r.fulfill({ status: 404, body: '' }))
  await tab.route('**/version.json*', r => r.fulfill({ status: 404, body: '' }))
}

/* ---------------- the server: Supabase, answered from ctx.db ---------------- */
/** The tables whose rows have a key of their own (supabase/schema.sql); the others count. `stamp`: filled in by the server. */
const TABLES = {
  card_progress: { key: ['user_id', 'word_id'] }, daily_log: { key: ['user_id', 'day'] }, user_settings: { key: ['user_id'] },
  grammar_progress: { key: ['user_id', 'grammar_id'] }, profiles: { key: ['id'] },
  review_log: { stamp: 'reviewed_at' }, error_log: { stamp: 'created_at', blank: { resolved_at: null } }, articles: { stamp: 'created_at' }, dialogues: { stamp: 'created_at' }
}
/** One condition of PostgREST: eq.5 · gte.2026-12-01 · in.(a,b) · is.null · like.e% · not.is.null */
function meets (value, test) {
  if (test.startsWith('not.')) return !meets(value, test.slice(4))
  const at = test.indexOf('.'); const op = test.slice(0, at); const arg = test.slice(at + 1)
  if (op === 'is') return arg === 'null' ? value == null : String(value) === arg
  if (value == null) return false
  if (op === 'eq') return String(value) === arg
  if (op === 'neq') return String(value) !== arg
  if (op === 'in') return arg.slice(1, -1).split(',').map(x => x.replace(/^"|"$/g, '')).includes(String(value))
  if (op === 'like') return new RegExp(`^${arg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`).test(String(value))
  const [a, b] = typeof value === 'number' ? [value, Number(arg)] : [String(value), arg]
  if (op === 'gte') return a >= b
  if (op === 'gt') return a > b
  if (op === 'lte') return a <= b
  if (op === 'lt') return a < b
  throw new Error(`the robot's server does not know the condition ${test}`)
}
const NOT_COLUMNS = ['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']
const matching = (rows, q) => rows.filter(r => [...q].every(([k, v]) => NOT_COLUMNS.includes(k) || meets(r[k], v)))
/** The rows a GET is answered with: its conditions, order, offset and limit, and only the columns it asks for. */
function selected (rows, q) {
  let out = matching(rows, q)
  const order = (q.get('order') || '').split(',').filter(Boolean).map(o => o.split('.'))
  if (order.length) out = [...out].sort((a, b) => { for (const [c, dir] of order) { const x = a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0; if (x) return dir === 'desc' ? -x : x } return 0 })
  const from = Number(q.get('offset') || 0)
  out = out.slice(from, q.get('limit') ? from + Number(q.get('limit')) : undefined)
  const cols = (q.get('select') || '*').split(',').map(c => c.trim())
  return cols.includes('*') ? out : out.map(r => Object.fromEntries(cols.map(c => [c, r[c] ?? null])))
}

let serial = 1
async function answerServer (dev) {
  /** Signed in for forty days from now, whenever that is: a run may be four months long. */
  const session = () => {
    const { me, START } = dev; const life = 40 * 86400
    return {
      access_token: 'stub-access', refresh_token: 'stub-refresh', token_type: 'bearer', expires_in: life, expires_at: Math.floor(dev.now() / 1000) + life,
      user: { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: me.email, user_metadata: { display_name: me.name }, app_metadata: {}, created_at: iso(START) }
    }
  }
  await dev.tab.route('**/*.supabase.co/**', async route => {
    if (dev.isOffline) return route.abort('internetdisconnected').catch(() => {})
    const { db, coach } = dev
    const req = route.request(); const url = new URL(req.url()); const path = url.pathname; const q = url.searchParams; const method = req.method()
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) }).catch(() => {})
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } })
    if (path.includes('/auth/v1/token')) return json(session())
    if (path.includes('/auth/v1/user')) return json(session().user)
    if (path.includes('/auth/v1/')) return json({})
    const table = path.replace('/rest/v1/', '').split('/')[0]
    if (table === 'coach_notes') {
      coach.reads.push({ day: dev.dayLabel, method, query: url.search })
      if (method !== 'GET') { coach.writes++; return json({ code: '42501', details: null, hint: null, message: 'permission denied for table coach_notes' }, 403) }
      if (!coach.table) return json({ code: '42P01', details: null, hint: null, message: 'relation "public.coach_notes" does not exist' }, 404)
      return json(selected(coach.rows.filter(r => r.user_id === USER_ID && r.visible), q))   // RLS
    }
    if (!(table in db)) return json([])
    const T = TABLES[table]
    if (method === 'GET') {
      // slowCards: the learner's cards take this long to arrive (a lesson opened by a reload has to wait for them);
      // set back to 0, a request that is waiting is answered at once
      if (table === 'card_progress') { const until = Date.now() + dev.slowCards; while (dev.slowCards && Date.now() < until) await new Promise(r => setTimeout(r, 100)) }
      const rows = selected(db[table], q)
      const single = (req.headers().accept || '').includes('vnd.pgrst.object')
      return single ? json(rows.at(-1) ?? null) : json(rows)
    }
    let body = []
    try { body = JSON.parse(req.postData() || '[]') } catch { /* ignore */ }
    const arr = Array.isArray(body) ? body : [body]
    dev.writes.push({ day: dev.dayLabel, dev: dev.name, method, table, n: arr.length })
    if (method === 'POST') {
      const prefer = req.headers().prefer || ''
      const out = []
      for (const row of arr) {
        const i = T.key ? db[table].findIndex(r => T.key.every(k => String(r[k]) === String(row[k]))) : -1
        // an insert is refused when the row is there: nothing of it is written
        if (i >= 0 && !/resolution=/.test(prefer)) return json({ code: '23505', details: null, hint: null, message: `duplicate key value violates unique constraint "${table}_pkey"` }, 409)
        if (i >= 0) db[table][i] = { ...db[table][i], ...row }
        else db[table].push({ ...(T.key ? {} : { id: serial++ }), ...T.blank, ...(T.stamp ? { [T.stamp]: iso(dev.now()) } : {}), ...row })
        out.push(i >= 0 ? db[table][i] : db[table].at(-1))
      }
      return json(/return=representation/.test(prefer) ? out : [], 201)
    }
    if (method === 'PATCH') for (const r of matching(db[table], q)) Object.assign(r, arr[0])
    if (method === 'DELETE') { const gone = new Set(matching(db[table], q)); db[table] = db[table].filter(r => !gone.has(r)) }
    return json([])
  })
}

/* ---------------- the server: Gemini (speech on AUDIO=1, the tutor's note; everything else is refused) ---------------- */
const SILENCE = Buffer.alloc(9600).toString('base64')   // 0.2 s of 24 kHz 16-bit PCM
async function answerGemini (dev) {
  const { opt, ai } = dev
  // the key's speech models (the real one has five: 3.8 flash, 3.8 flash-lite, 3.1 flash, 2.5 flash, 2.5 pro)
  const TTS_MODELS = opt.audio ? ['gemini-9-flash-tts', 'gemini-9-flash-lite-tts', 'gemini-8-flash-tts', 'gemini-7-flash-tts', 'gemini-7-pro-tts'].slice(0, opt.ttsModels) : []
  await dev.tab.route('**/generativelanguage.googleapis.com/**', async route => {
    if (dev.isOffline) return route.abort('internetdisconnected').catch(() => {})
    const req = route.request(); ai.calls++
    ai.log.push({ old: !!dev.old, t: dev.now(), day: dev.dayLabel, at: (dev.page?.url() || '').split('#')[1] || '/', what: req.method() === 'GET' ? 'models' : (req.postData() || '').includes('"AUDIO"') ? 'speech' : (req.postData() || '').includes('寫三行') ? 'tutor' : 'text' })
    const j = b => route.fulfill({ contentType: 'application/json', body: JSON.stringify(b) })
    if (req.method() === 'GET') return j({ models: [...TTS_MODELS.map(n => ({ name: `models/${n}`, supportedGenerationMethods: ['generateContent'] })), { name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-9-flash-lite', supportedGenerationMethods: ['generateContent'] }] })
    const body = req.postData() || ''
    if (body.includes('"AUDIO"')) {
      if (!opt.audio) return route.fulfill({ status: 429, body: '{}' })
      let text = ''; try { text = JSON.parse(body).contents?.[0]?.parts?.map(p => p.text).join(' ') || '' } catch { /* keep '' */ }
      // TTS_RPM: Google's per-minute limit, per model (as the real key has: 10)
      const model = (url => decodeURIComponent(url.split('/models/')[1] || '').split(':')[0])(req.url())
      const now = Date.now()
      const hits = (ai.rpm[model] = (ai.rpm[model] || []).filter(t => now - t < 60000))
      if (opt.ttsRpm && hits.length >= opt.ttsRpm) {
        ai.limited++
        return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: { code: 429, message: 'You exceeded your current quota. Quota exceeded for metric: generativelanguage.googleapis.com/generate_requests_per_model, limit: 10 per minute (GenerateRequestsPerMinutePerProjectPerModel)', status: 'RESOURCE_EXHAUSTED', details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: `${Math.ceil((hits[0] + 60000 - now) / 1000)}s` }] } }) })
      }
      hits.push(now)
      ;(ai.tts[dev.dayLabel] = ai.tts[dev.dayLabel] || []).push(text)
      ;(ai.ttsBy[model] = (ai.ttsBy[model] || 0) + 1)
      // TTS_MS: how long the model takes to make a sentence (2.7–5.4 s measured on the real key)
      if (opt.ttsMs) await new Promise(r => setTimeout(r, opt.ttsMs))
      return j({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: SILENCE } }] } }] })
    }
    if (body.includes('寫三行')) { ai.tutor++; return j({ candidates: [{ content: { parts: [{ text: '這一格前面有冠詞，要放名詞。\n動詞用在主詞後面，名詞用在冠詞後面。\n看空格前一個字就能判斷詞性。' }] } }] }) }
    let prompt = ''; try { prompt = JSON.parse(body).contents[0].parts.map(p => p.text || '').join('\n') } catch { /* not a text request */ }
    for (const f of ai.replies) { const r = f(prompt); if (r) return j({ candidates: [{ content: { parts: [{ text: typeof r === 'string' ? r : JSON.stringify(r) }] } }] }) }
    // everything else the day may ask for is declined: the app has to cope
    return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { message: 'stub: unavailable' } }) })
  })
}

/* ---------------- the page, and everything that goes wrong on it ---------------- */
const NOISE = /bad HTTP response code \(404\)|Failed to load resource: the server responded with a status of (404|429|503)|stub: unavailable/
/** What a browser says of a request made without a connection. */
const NO_NETWORK = /ERR_INTERNET_DISCONNECTED|ERR_FAILED|Failed to fetch|Load failed|NetworkError|Failed to load resource|due to access control checks/
const CUT_MAX = 10
async function openPage (dev) {
  const { errors, consoleAll, cutOff, vueWarns } = dev
  const page = dev.page = await dev.tab.newPage()
  // WebKit reports a request that a page load cut off as a page error, "… due to access control checks" — the
  // day's audio being fetched ahead, a read held back on purpose (slowCards), an answer's write. Such a message
  // is counted, not failed, only within 20 s of a reload (or a load of another page) THIS SCRIPT made — a page
  // load the app made itself does not count. Audio fetched ahead is counted and printed (the day's first reloads
  // cut a burst of it: 20–170 a run in WebKit); requests for data, at most CUT_MAX a run and two more a reload.
  let navAt = -1e9
  const where = () => `${dev.name ? dev.name + ', ' : ''}${dev.dayLabel} ${page.url().split('#')[1] || '/'}`
  const offLine = m => (dev.isOffline || Date.now() - (dev.onlineAt || 0) < 5000) && NO_NETWORK.test(m)
  // vueWarns: a development build only — what the templates use and the scripts never define
  // consoleAll, v7.5: every message, noise included (what the missing coach_notes table may have caused)
  page.on('console', m => {
    consoleAll.push({ type: m.type(), text: m.text().slice(0, 300), url: m.location()?.url || '' })
    // the same cut-off requests may also be reported on the console (counted with the page errors below)
    if (m.type() === 'error' && /due to access control checks/.test(m.text()) && Date.now() - navAt < 20000) { cutOff.push({ day: dev.dayLabel, url: m.text().split(' due to')[0], audio: /\/audio\//.test(m.text()) }); return }
    if (m.type() === 'error' && !NOISE.test(m.text()) && !offLine(m.text())) errors.push(`${m.text().slice(0, 300)} [${where()}]`)
    if (m.type() === 'warning' && m.text().startsWith('[Vue warn]')) { const k = m.text().split('\n')[0].slice(0, 200); vueWarns.set(k, (vueWarns.get(k) || 0) + 1) }
  })
  {
    const reload = page.reload.bind(page); const go = page.goto.bind(page)
    // (written down first: what the page has recorded goes with it)
    page.reload = async (...a) => { await dev.drain?.(true); navAt = Date.now(); dev.count.reloads++; return reload(...a) }
    // a change of the hash only is not a page load — but in WebKit this script's goto cancels what is on its way
    // all the same (v8: the morning's refresh of the cards, asked for when the clock moves on, cut by the goto to
    // #/ made while the home screen waits for its coach's note), so every goto of this script opens the window
    page.goto = async (url, ...a) => { await dev.drain?.(); navAt = Date.now(); return go(url, ...a) }
  }
  page.on('pageerror', e => {
    const m = String(e.message)
    if (/due to access control checks/.test(m) && Date.now() - navAt < 20000) { cutOff.push({ day: dev.dayLabel, url: m.split(' due to')[0], audio: /\/audio\//.test(m) }); return }
    if (offLine(m)) return
    // (where: the day, and how long after this script's last page load — a cut-off outside the window says which)
    errors.push(`PAGEERROR (${where()}, ${Math.round((Date.now() - navAt) / 1000)} s after this script's last page load): ` + m.slice(0, 300))
  })
  const pending = new Set()
  // requests on their way (a reload made by this script waits for them where nothing depends on its timing)
  page.on('request', r => { pending.add(r) })
  for (const ev of ['requestfinished', 'requestfailed']) page.on(ev, r => { pending.delete(r) })
  dev.quiet = async (ms = 8000) => { for (let t = 0; t < ms && pending.size > 0; t += 100) await page.waitForTimeout(100) }
}

/* ---------------- checks, screenshots, the clock, the app's own view of the day ---------------- */
function addHelpers (dev) {
  const { opt, page, checks, seenShots } = dev
  const check = dev.check = (name, pass, detail = '') => {
    if (dev.name) name = `${dev.name}: ${name}`
    checks.push([name, !!pass, detail])
    if (!pass) console.log(`  FAIL ${name}  → ${detail}`)
  }
  /**
   * How much wider than the screen the page is, or something in an answer sheet or the dock than that (what is fixed
   * to the screen does not widen the page). Not by innerWidth: a phone zooms out until a page that is too wide fits.
   * Looked at twice: a mark that is being stamped is bigger for an instant.
   */
  dev.wider = async () => { const wide = await tooWide(); if (wide <= 1) return wide; await page.waitForTimeout(600); return Math.min(wide, await tooWide()) }
  const tooWide = () => page.evaluate(w => Math.max(document.scrollingElement.scrollWidth - w, ...[...document.querySelectorAll('.as, .as__body, .qd__in')].map(e => e.scrollWidth - e.clientWidth)), opt.view[0]).catch(() => 0)
  /** What it is that is too wide: the box that reaches furthest to the right, and what is written in it. */
  dev.widest = () => page.evaluate(w => {
    const cut = (e, at) => { for (let p = e.parentElement; p && p !== at; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false }
    const furthest = (at, edge) => [...at.querySelectorAll('*')].map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.width && x.r.right > edge + 1 && !cut(x.e, at)).sort((a, b) => b.r.right - a.r.right)[0]
    const name = e => e.tagName.toLowerCase() + [...e.classList].map(c => '.' + c).join('')
    const inner = [...document.querySelectorAll('.as, .as__body, .qd__in')].find(e => e.scrollWidth - e.clientWidth > 1)
    const at = document.scrollingElement.scrollWidth > w + 1 || !inner ? document.body : inner
    const edge = at === inner ? at.getBoundingClientRect().left + at.clientLeft + at.clientWidth : w - scrollX
    const far = furthest(at, edge)
    return (at === inner ? `in ${name(at)}, ${at.clientWidth} wide: ` : '') + (far ? `${name(far.e)} 「${(far.e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)}」 from ${Math.round(far.r.left)} to ${Math.round(far.r.right)}` : 'no element by its own box')
  }, opt.view[0]).catch(() => '')
  dev.shot = async name => {
    const wide = await dev.wider()
    if (wide > 1) check(`no horizontal overflow on ${name}`, false, `${wide}px wider than the screen: ${await dev.widest()}`)
    if (!opt.shots || seenShots.has(name)) return
    seenShots.add(name)
    await page.screenshot({ path: join(opt.shots, `${String(seenShots.size).padStart(2, '0')}-${String(name).replace(/[\\/]/g, '-')}.png`) })
  }
  // FULL=1: the whole of a long page as well, not only its first screen
  dev.fullShot = async name => { if (opt.full && opt.shots) await page.screenshot({ path: join(opt.shots, `zz-full-${name}.png`), fullPage: true }).catch(() => {}) }
  dev.vis = async sel => page.locator(sel).first().isVisible().catch(() => false)
  dev.tap = async (sel, o = {}) => { const l = page.locator(sel).first(); if (await l.isVisible().catch(() => false)) { await l.click({ timeout: 2000, ...o }).catch(() => {}); return true } return false }
  dev.routeNow = () => page.evaluate(() => location.hash.replace(/^#/, '').split('?')[0] || '/')
  dev.textOf = async sel => ((await page.locator(sel).first().textContent().catch(() => '')) || '').trim()

  /* the clock: the page's own, moved on by the robot and running from there */
  let clock = { at: dev.START.getTime(), since: Date.now() }
  dev.now = () => clock.at + Date.now() - clock.since
  dev.startClock = async d => {
    await page.clock.install({ time: d })
    await page.clock.resume()
    clock = { at: +d, since: Date.now() }
  }
  dev.setClock = async d => {
    await page.clock.setSystemTime(d)
    clock = { at: +d, since: Date.now() }
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  }

  dev.offline = async (on = true) => {
    dev.isOffline = on
    if (!on) dev.onlineAt = Date.now()
    await page.evaluate(on => { localStorage.setItem('robot.offline', on ? '1' : '0'); window.dispatchEvent(new Event(on ? 'offline' : 'online')) }, on)
  }
  dev.heard = (n = 5) => page.evaluate(n => (window.__ttsTrace || []).slice(-n).map(e => ({ text: e.text, word: !!e.word, part: e.part || null, voice: e.voice || '', at: e.at, ended: e.ended })), n)

  dev.call = (fn, ...args) => page.evaluate(([f, args]) => {
    const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
    const S = { session: p._s.get('session'), progress: p._s.get('progress'), settings: p._s.get('settings') }
    return new Function('S', 'args', `return (${f})(S, ...args)`)(S, args)
  }, [String(fn), args])

  dev.state = () => page.evaluate(() => {
    const p = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia
    const s = p._s.get('session'); const g = p._s.get('progress'); const st = p._s.get('settings')
    const copy = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)))
    const own = { today: copy(g.today), cards: g.cards.size, due: g.dueCards.length, cap: st.state.reviewCap, pile: s.stockPile.map(c => c.wordId), newIds: copy(s.newIds), seriesToday: s.seriesToday?.id || null, seriesNext: s.seriesEpisode?.id || null, seriesLog: copy(s.seriesLog) }
    // a build of v8 (PART=update): a chain of periods
    if (!s.stations) {
      return { v: 8, ...own, allDone: s.allDone, done: copy(s.phase.done), seconds: s.phase.seconds, reviewIds: s.reviewCards.map(c => c.wordId) }
    }
    const stations = copy(s.stations)
    return {
      v: 9, ...own,
      stations, next: s.nextStation?.key || null, allDone: s.allDone, minutesLeft: s.minutesLeft, types: copy(s.types), lesson: copy(s.lesson),
      reviewDay: copy(s.reviewDay), reviewTodo: copy(s.reviewTodo), pace: copy(s.pace),
      round: copy(s.round), points: s.pointsToday, monthDays: s.monthDays, welcome: s.welcomeBack, minutes: s.minutesToday,
      turns: copy(st.state.turns), rounds: copy(st.state.rounds), listen: copy(st.state.listen), exams: copy(st.state.exams), later: st.state.paperLater, day: copy(s.phase)
    }
  })

  dev.look = () => page.evaluate(() => {
    const seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
    const text = e => (e?.innerText || '').replace(/\s+/g, ' ').trim()
    const root = [...document.querySelectorAll('[data-screen]')].at(-1)
    const sheet = document.querySelector('.as')
    return {
      route: location.hash.replace(/^#/, '').split('?')[0] || '/', screen: root?.dataset.screen || null, step: root?.dataset.step || '',
      questions: [...document.querySelectorAll('[data-q]')].filter(seen).map(e => ({ q: e.dataset.q, ref: e.dataset.ref || '', state: e.dataset.state || '', follow: 'follow' in e.dataset, options: [...e.querySelectorAll('[data-opt]')].filter(seen).map(o => ({ text: text(o), open: !o.disabled })) })),
      sheet: sheet && { wrong: sheet.classList.contains('as--wrong'), reasons: [...sheet.querySelectorAll('[data-reason]')].map(text), evidence: !!sheet.querySelector('[data-evidence]') },
      next: [...document.querySelectorAll('[data-next]')].filter(seen).map(text), acts: [...document.querySelectorAll('[data-act]')].filter(e => seen(e) && !e.disabled).map(e => e.dataset.act)
    }
  })

  /** Taps are ignored for a moment after a screen has changed (lib/tapGuard.js): until that is over. */
  dev.held = () => page.waitForFunction(() => Date.now() >= (window.__tapsHeld || 0), null, { timeout: 5000 }).catch(() => {})

  /* the stations, from the home screen and back */
  dev.stationState = key => page.evaluate(key => document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('session')?.stations?.find(s => s.key === key)?.state || '', key).catch(() => '')
  /** Opens a station the way a learner does: its row, or 開始 when it is the one the app suggests. → its route */
  dev.openStation = async key => {
    if (await dev.routeNow() !== '/') await dev.goHome()
    await page.locator('[data-screen="home"] [data-station]').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})
    const start = await dev.vis('[data-act="start"]') && (await dev.state()).next === key && dev.chance(0.5)
    await page.locator(start ? '[data-act="start"]' : `[data-station="${key}"] button`).first().click({ timeout: 3000 }).catch(e => check(`${dev.dayLabel}: ${key} can be opened from the home screen`, false, String(e.message).split('\n')[0]))
    await dev.gone('/')
    return dev.routeNow()
  }
  /** Home by the screen's own ✕ (or by the address, where it has none). */
  dev.goHome = async () => {
    if (await dev.routeNow() !== '/' && await dev.tap('.shead__exit')) await page.waitForFunction(() => /^#?\/?$/.test(location.hash), null, { timeout: 1500 }).catch(() => {})
    if (await dev.routeNow() !== '/') await page.goto(dev.URL0 + '#/')
    await page.locator('[data-screen="home"]').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(250)
  }
  /** The route is not `route` any more, and the new screen is up. */
  dev.gone = async (route, ms = 5000) => {
    await page.waitForFunction(r => (location.hash.replace(/^#/, '').split('?')[0] || '/') !== r, route, { timeout: ms }).catch(() => {})
    await page.waitForFunction(() => !document.querySelector('.page-enter-active, .page-leave-active, .boot-wait'), null, { timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(120)
  }

  /** The page loaded again where it is — cut off in the middle of whatever it was doing — and ready to go on. */
  dev.reload = async () => {
    await page.reload({ waitUntil: 'load' })
    await dev.booted()
  }
  /** The learner's data is in, and the screen that waited for it is up. */
  dev.booted = async (ms = 15000) => {
    await page.waitForFunction(() => {
      const p = document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia
      const s = p?._s.get('session'); const g = p?._s.get('progress')
      return !!g?.loaded && (s?.ready ?? s?.booted ?? true) && !document.querySelector('.boot-wait, .page-enter-active') && !!document.querySelector('main')
    }, null, { timeout: ms }).catch(() => {})
    await page.waitForTimeout(150)
  }
}

/* ---------------- speech: how long each sentence waited (AUDIO=1) ---------------- */
export async function speechReport (ctx, tag) {
  const t = await ctx.page.evaluate(() => { const x = window.__ttsTrace || []; window.__ttsTrace = []; return x }).catch(() => [])
  const sent = t.filter(e => !e.word)
  const by = {}
  for (const e of sent) { const r = (e.at || '').replace(/^#/, '').split('?')[0] || '/'; (by[r] = by[r] || []).push(e.waited) }
  const slow = sent.filter(e => e.waited > 400)
  console.log(`  speech ${tag}: ${sent.length} sentences played, ${slow.length} waited > 0.4 s` +
    (slow.length ? ` (avg ${Math.round(slow.reduce((a, e) => a + e.waited, 0) / slow.length)} ms, max ${Math.max(...slow.map(e => e.waited))} ms)` : '') +
    ` — ${Object.entries(by).map(([r, w]) => `${r} ${w.filter(x => x > 400).length}/${w.length}`).join(', ')}`)
  ctx.speechAll.push(...sent.map(e => ({ ...e, day: tag })))
}
export function speechSummary (ctx) {
  const { ai, speechAll, opt } = ctx
  console.log('\nGemini TTS requests per day (limit: 100 a day, 10 a minute):')
  for (const [d, list] of Object.entries(ai.tts)) console.log(`  ${d}: ${list.length} requests, ${new Set(list).size} different sentences`)
  console.log(`  by model: ${JSON.stringify(ai.ttsBy)}; refused for the per-minute limit: ${ai.limited}`)
  const slow = speechAll.filter(e => e.waited > 400)
  console.log(`  played: ${speechAll.length} sentences, ${slow.length} waited > 0.4 s${slow.length ? `, avg ${Math.round(slow.reduce((a, e) => a + e.waited, 0) / slow.length)} ms` : ''}`)
  if (opt.ttsLog) writeFileSync(opt.ttsLog, JSON.stringify({ requests: ai.tts, plays: speechAll }, null, 1))
}

/* ---------------- what every run must hold, whatever was played ---------------- */
export function finish (ctx) {
  const { opt, check, vueWarns, youtube, errors, cutOff } = ctx
  if (opt.dist) check('Vue has nothing to warn about (development build)', vueWarns.size === 0, [...vueWarns].map(([k, n]) => `${n}× ${k}`).join(' | ').slice(0, 1500))
  check('nothing was loaded from YouTube', youtube.length === 0, youtube.slice(0, 3).join(' | '))
  check('no console errors', errors.length === 0, errors.slice(0, 4).join(' ‖ '))
  const data = cutOff.filter(c => !c.audio)
  console.log(`  requests on their way when this script reloaded, cut off (WebKit reports them as page errors): ${cutOff.length} — audio fetched ahead ${cutOff.length - data.length}, data ${data.length}${data.length ? ': ' + data.map(c => `${c.day} ${c.url.split('?')[0].split('/').pop()}`).join(', ') : ''}`)
  const cutMax = CUT_MAX + 2 * ctx.count.reloads
  check(`at most ${cutMax} data requests (not audio fetched ahead) cut off by this script's own reloads`, data.length <= cutMax, data.map(c => `${c.day} ${c.url.slice(0, 80)}`).join(' | '))
}
