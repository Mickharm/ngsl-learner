/**
 * v9 — the stores themselves (settings, progress, session) in front of a made-up server: what the tests of the
 * pure rules cannot see, because it happens between them — a reload, two devices, no connection, a save that
 * failed, midnight.
 *
 *   node scripts/test-stores.mjs
 *
 * The stores are bundled once, the way the app is, with the database, IndexedDB and speech replaced. A device is
 * its storage; a page on it is the bundle imported anew. Time is made up as well: `wait` moves the clock and runs
 * the timers that fall due.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }

/* ---------------- the bundle ---------------- */

const STORES = ['auth', 'settings', 'words', 'progress', 'lessons', 'grammar', 'essentials', 'parts', 'spelling', 'session']
const HAND = 'globalThis.__device'
const REPLACED = {
  '@/lib/supabase': 'export const supabase = __device.supabase; export const isOnline = () => __device.online()',
  '@/lib/idb': `export const { ${['STORE', 'idbGet', 'idbGetAll', 'idbPut', 'idbPutMany', 'idbDelete', 'idbClear', 'idbCount'].join(', ')} } = __device.idb`,
  '@/lib/tts': 'export const prefetch = () => {}; export const prefetchesSpeech = () => false',
  // big, and nothing here asks what is in them
  '@/data/words.seed.json': 'export default {}',
  '@/data/stories': 'export default []',
  '@/data/series': 'export default []; export const CAST = {}',
  // the questions of the lessons (test-lesson.mjs)
  '@/lib/grammarGames': 'export const grammarSource = {}, essentialsSource = {}',
  '@/lib/partsGames': 'export const partsSource = {}',
  '@/lib/spellingGames': 'export const spellingSource = () => ({})',
  'virtual:stores': `export { createPinia, setActivePinia } from 'pinia'\n${STORES.map(s => `export * from '@/stores/${s}'`).join('\n')}`
}
const NAMES = Object.keys(REPLACED)
const { output } = [await build({
  root: ROOT, configFile: false, logLevel: 'error',
  resolve: { alias: { '@': join(ROOT, 'src') } },
  define: { 'globalThis.localStorage': 'localStorage' },
  plugins: [{
    name: 'replaced', enforce: 'pre',
    // (by number: a name ending in .json would be parsed as such)
    resolveId: id => { const i = NAMES.findIndex(r => id === r || id === join(ROOT, 'src', r.slice(2))); return i < 0 ? null : `\0replaced:${i}` },
    load: id => (id.startsWith('\0replaced:') ? REPLACED[NAMES[id.slice(10)]] : null)
  }],
  build: {
    write: false, minify: false, target: 'esnext', modulePreload: false, chunkSizeWarningLimit: 1e5,
    rollupOptions: {
      input: 'virtual:stores', preserveEntrySignatures: 'strict',
      output: {
        inlineDynamicImports: true,
        // what a page takes from its browser, it takes from its device
        banner: `const __device = ${HAND}; const { localStorage, window, document, setTimeout, clearTimeout, setInterval, clearInterval, Date } = __device`
      }
    }
  }
})].flat()[0]
const DIR = mkdtempSync(join(tmpdir(), 'ngsl-stores-'))
const FILE = join(DIR, 'stores.mjs')
writeFileSync(FILE, output.find(o => o.type === 'chunk').code)
process.on('exit', () => rmSync(DIR, { recursive: true, force: true }))

/* ---------------- time ---------------- */

const RealDate = Date
/** Local time, as the learner's phone shows it. */
const at = s => new RealDate(s).getTime()
let now = at('2026-12-10T08:00')
let timers = []
let timerId = 0
class FakeDate extends RealDate {
  constructor (...a) { super(...(a.length ? a : [now])) }
  static now () { return now }
}
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise(resolve => setImmediate(resolve)) }
async function wait (ms) {
  await settle()
  const end = now + ms
  for (;;) {
    timers = timers.filter(t => !t.page.closed)
    const t = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at)[0]
    if (!t) break
    now = Math.max(now, t.at)
    if (t.every) t.at += t.every; else timers = timers.filter(o => o !== t)
    t.fn()
    await settle()
  }
  now = end
  await settle()
}

/* ---------------- the server ---------------- */

const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
const KEYS = { card_progress: ['user_id', 'word_id'], daily_log: ['user_id', 'day'], user_settings: ['user_id'], grammar_progress: ['user_id', 'grammar_id'] }

function makeServer (tables = {}) {
  const db = { card_progress: [], daily_log: [], user_settings: [], grammar_progress: [], review_log: [], error_log: [], ...copy(tables) }
  const server = {
    db,
    /** (table, op, page) → 'refused': not done · 'lost': done, but the answer never arrives · a number: that much later */
    trouble: () => '',
    writes: [],
    settingsOf: (uid = 'u1') => db.user_settings.find(r => r.user_id === uid)?.payload,
    dayOf: (day, uid = 'u1') => db.daily_log.find(r => r.user_id === uid && r.day === day),
    client: page => ({ from: table => ask(page, table) })
  }
  function ask (page, table) {
    let op = 'select'; let body = null; let one = false; let from = 0; let to = Infinity
    const where = []
    const test = f => { where.push(f); return q }
    const change = (name, rows) => { op = name; body = copy(rows); return q }
    const q = {
      select: () => q, order: () => q, retry: () => q, abortSignal: () => q,
      eq: (k, v) => test(r => String(r[k]) === String(v)),
      is: (k, v) => test(r => (r[k] ?? null) === v),
      in: (k, list) => test(r => list.map(String).includes(String(r[k]))),
      gte: (k, v) => test(r => r[k] >= v),
      like: (k, v) => test(r => String(r[k]).startsWith(v.replace('%', ''))),
      range: (a, b) => { from = a; to = b + 1; return q },
      limit: x => { to = x; return q },
      maybeSingle: () => { one = true; return q },
      upsert: rows => change('upsert', rows), insert: rows => change('insert', rows), update: patch => change('update', patch), delete: () => change('delete'),
      then: (yes, no) => run().then(yes, no)
    }
    async function run () {
      await new Promise(resolve => setImmediate(resolve))
      if (page.closed) return new Promise(() => {})
      const failed = { data: null, error: { message: 'TypeError: Failed to fetch' } }
      if (page.device.offline) return failed
      const t = server.trouble(table, op, page)
      if (t === 'refused') return failed
      for (let i = 0; i < Number(t); i++) await new Promise(resolve => setImmediate(resolve))
      const hit = r => where.every(f => f(r))
      let error = null
      if (op === 'select') {
        const rows = db[table].filter(hit)
        return { data: copy(one ? rows[0] ?? null : rows.slice(from, to)), error: null }
      }
      server.writes.push({ table, op, body, device: page.device.name })
      if (op === 'delete') db[table] = db[table].filter(r => !hit(r))
      else if (op === 'update') for (const r of db[table].filter(hit)) Object.assign(r, body)
      else {
        for (const row of [body].flat()) {
          const i = KEYS[table] ? db[table].findIndex(r => KEYS[table].every(k => String(r[k]) === String(row[k]))) : -1
          if (i < 0) db[table].push(row)
          else if (op === 'insert') error = { message: 'duplicate key' }
          else db[table][i] = { ...db[table][i], ...row }
        }
      }
      return t === 'lost' ? failed : { data: null, error }
    }
    return q
  }
  return server
}

/* ---------------- devices and pages ---------------- */

const STORE = { WORDS: 'words', CARDS: 'cards', META: 'meta', OUTBOX: 'outbox', ARTICLES: 'articles' }
/** Something a real IndexedDB would have refused without a word (a reactive proxy): it must not happen. */
const refusedByIdb = []

function makeDevice (server, name = 'phone') {
  const kept = {}
  const device = { name, server, offline: false, ls: new Map(), db: s => (kept[s] ||= new Map()) }
  return device
}
let loads = 0
/** The app is opened on a device: App.vue's start, without the screens. */
async function open (device, { uid = 'u1', ms = 0 } = {}) {
  const page = { device, closed: false }
  const put = (s, v, key) => {
    if (page.closed) return
    try { device.db(s).set(key ?? (s === STORE.CARDS ? v.wordId : v.id), structuredClone(v)) } catch (e) { refusedByIdb.push(`${s} ${key}: ${e.message}`) }
  }
  const timer = every => (fn, t = 0) => { timers.push({ id: ++timerId, at: now + t, every: every ? t : 0, fn, page }); return timerId }
  const clear = id => { timers = timers.filter(t => t.id !== id) }
  const window = new EventTarget()
  const document = Object.assign(new EventTarget(), {
    visibilityState: 'visible', hidden: false, createElement: () => ({}), documentElement: { setAttribute () {}, removeAttribute () {}, dataset: {} }
  })
  globalThis.__device = {
    window, document, Date: FakeDate, setTimeout: timer(false), setInterval: timer(true), clearTimeout: clear, clearInterval: clear,
    localStorage: {
      getItem: k => (device.ls.has(k) ? device.ls.get(k) : null),
      setItem: (k, v) => { if (!page.closed) device.ls.set(k, String(v)) },
      removeItem: k => { if (!page.closed) device.ls.delete(k) }
    },
    online: () => !device.offline,
    supabase: device.server.client(page),
    idb: {
      STORE,
      idbGet: async (s, k) => copy(device.db(s).get(k)), idbGetAll: async s => copy([...device.db(s).values()]),
      idbPut: async (s, v, k) => put(s, v, k), idbPutMany: async (s, list) => { for (const v of list || []) put(s, v) },
      idbDelete: async (s, k) => { if (!page.closed) device.db(s).delete(k) }, idbClear: async s => { if (!page.closed) device.db(s).clear() },
      idbCount: async s => device.db(s).size
    }
  }
  const app = await import(`${pathToFileURL(FILE)}?page=${++loads}`)
  app.setActivePinia(app.createPinia())
  const stores = {}
  for (const s of STORES) stores[s] = app[`use${s[0].toUpperCase()}${s.slice(1)}`]()
  const { auth, settings, words, progress, lessons, session } = stores
  const boot = async () => {
    await settings.load()
    await Promise.allSettled([words.hydrate(), progress.load(), lessons.load()])
    session.markBooted(uid)
  }
  Object.assign(page, stores, {
    close () { page.closed = true },
    show (on) { document.visibilityState = on ? 'visible' : 'hidden'; document.hidden = !on; document.dispatchEvent(new Event('visibilitychange')) },
    /** The connection is back (App.vue listens as well as the stores). */
    async online () {
      device.offline = false
      window.dispatchEvent(new Event('online'))
      if (!progress.dayKnown || !settings.synced) await boot(); else progress.flush()
      await wait(2000)
    },
    async signIn (id) { uid = id; auth.session = { user: { id, email: `${id}@example.org` } }; await boot(); await wait(2000) }
  })
  auth.session = { user: { id: uid, email: `${uid}@example.org` } }
  await boot()
  await wait(ms || 2000)
  return page
}

/* ---------------- a learner ---------------- */

const iso = t => new RealDate(t).toISOString()
const HOUR = 3600000
const DAY = 24 * HOUR
/** A word met in a lesson twenty days ago, unless told otherwise. */
const card = (id, due, o = {}) => ({
  user_id: 'u1', word_id: id, state: 'review', ease: 5, interval_days: 5, step_index: 101, due_at: iso(due), reps: 3, lapses: 0, streak: 2, last_grade: 2,
  last_reviewed_at: iso(due - 5 * DAY), introduced_at: iso(due - 20 * DAY - id * 1000), ...o
})
const T0 = at('2026-12-10T08:00')
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i)
/** The old pile: placed by a test months ago (all in one instant), long overdue. */
const old = id => card(id, T0 - 40 * DAY, { last_reviewed_at: iso(T0 - 60 * DAY), introduced_at: iso(T0 - 60 * DAY), reps: 1, streak: 1 })
const learner = () => ({
  user_settings: [{ user_id: 'u1', payload: { geminiKey: 'the-key', newPerDay: 6, reviewCap: 24, autoPace: false, targetWords: 1500, dailyMinutes: 40 } }],
  // ten due since last night, ten at noon, ten tomorrow at noon; forty of the pile
  card_progress: [
    ...range(100, 110).map(id => card(id, T0 - 10 * HOUR)), ...range(110, 120).map(id => card(id, T0 + 4 * HOUR)),
    ...range(120, 130).map(id => card(id, T0 + 28 * HOUR)), ...range(200, 240).map(old)
  ],
  daily_log: [
    { user_id: 'u1', day: '2026-12-09', new_count: 6, review_count: 20, correct_count: 22, total_count: 26, seconds: 1500 },
    // this morning, still with v8: eight right answers in the grammar lesson
    { user_id: 'u1', day: '2026-12-10', grammar_correct: 8, grammar_total: 10, seconds: 300 }
  ]
})
const GOOD = 2; const HARD = 1; const AGAIN = 0
const state = (page, key) => page.session.stations.find(s => s.key === key)

/* ================ the first start of v9, and the day it fixes ================ */
{
  now = T0
  const server = makeServer(learner())
  const phone = makeDevice(server)
  let p = await open(phone)

  // everybody's first round starts at zero: what was done under v8 is written down as the anchor
  eq(p.session.round.points, 0, 'the answers from before the update are not points')
  eq([p.session.round.n, p.session.round.left, p.session.round.ready], [1, 250, false], 'round 1, 250 to go')
  eq(server.settingsOf().rounds, [{ id: '2026-12-10T000000', n: 0, day: '2026-12-10', p0: 8, carry: 0 }], 'the anchor is on the server')
  eq(server.settingsOf().geminiKey, 'the-key', 'the key is still in the row')

  ok(p.session.ready && !p.session.noData, 'lessons may open')
  // every word due before midnight, the pile's weakest to warm up with
  const review = copy(p.session.reviewDay)
  eq([...review.due].sort((a, b) => a - b), range(100, 120), 'the review has the words due now and those due at noon, not those of tomorrow')
  eq(review.warm.length, 20, 'two sets, ten old words before each')
  ok(review.warm.every(id => id >= 200), 'the warm-up is from the pile')
  eq([p.session.types.lesson.type, p.session.types.read.type], ['grammar', 'series'], 'the first turns')
  eq(p.session.stations.map(s => `${s.key}:${s.state}`), ['review:todo', 'learn:todo', 'listen:todo', 'lesson:todo', 'read:todo'], 'five stations, all open')
  const fixed = copy(p.session.phase)

  p.close(); p = await open(phone)
  eq(copy(p.session.phase), fixed, 'a reload: the same day')

  // nine in the evening: the list has not moved, although ten more fell due and the pile has been looked at again
  p.close(); now = at('2026-12-10T21:00'); p = await open(phone)
  eq(copy(p.session.reviewDay), review, 'the same review in the evening')

  const [w1, w2, w3] = review.due
  p.progress.gradeCard(w1, GOOD); p.progress.gradeCard(w2, HARD); p.progress.gradeCard(w3, AGAIN)
  eq(p.session.round.points, 2, 'right is a point, slow and right too; wrong is not')
  eq(p.session.reviewTodo.due.length, 17, 'three behind')
  eq(p.session.reviewDay.due.length, 20, 'and the day is as long as it was')
  eq(state(p, 'review').state, 'part', 'begun')
  p.progress.gradeCard(w1, GOOD)
  eq(p.session.pointsToday, 8 + 2, 'one review per word and day')

  // closed within the second, before anything was sent; then opened without a connection
  p.close(); phone.offline = true; p = await open(phone)
  eq(p.session.round.points, 2, 'the answers of a page that was closed at once, offline')
  eq(p.session.reviewTodo.due.length, 17, '… and the words they were about')
  await p.online()
  eq(server.dayOf('2026-12-10').correct_count, 2, 'sent when the connection is back')
  eq([server.dayOf('2026-12-10').grammar_correct, server.dayOf('2026-12-10').seconds], [8, 300], '… on top of what the server had')
  eq(server.db.review_log.length, 3, 'each review once')

  /* ---- its turn moves once a day ---- */
  const tablet = makeDevice(server, 'tablet')
  const t = await open(tablet)
  eq(t.session.types.lesson.type, 'grammar', 'the other device has the same lesson today')
  eq(t.session.reviewTodo.due.length, 17, '… and knows what was reviewed on the first')
  p.session.markDone('lesson'); p.session.markDone('grammar'); p.session.markDone('lesson')
  eq(p.settings.state.turns, { lesson: 1, read: 0 }, 'one turn, however often it is said')
  eq(p.session.lesson.type, 'grammar', 'today\'s lesson stays what it was')
  await wait(2000)
  eq(server.settingsOf().turns, { lesson: 1, read: 0 }, 'on the server')
  t.session.markDone('lesson')
  await wait(2000)
  eq(server.settingsOf().turns, { lesson: 1, read: 0 }, 'the same lesson finished on the second device: still one turn')
  t.close()

  // a day ended early: what is left of the review does not come back by itself, but it can be asked for
  p.session.markDone('review')
  eq(state(p, 'review').state, 'done', 'ended')
  eq(p.session.reviewMore.length, 17, 'what was left is there for somebody who goes on')
  eq(p.session.addReview(12), 12, 'one more set')
  eq([state(p, 'review').state, p.session.reviewTodo.due.length], ['part', 12], 'the station is open again, with that set')
  for (const id of p.session.reviewTodo.due) p.progress.gradeCard(id, GOOD)
  eq(state(p, 'review').state, 'done', 'and done when it is')
  for (const k of ['learn', 'listen', 'read']) p.session.markDone(k)
  eq([p.session.allDone, p.session.nextRoute('read'), p.session.minutesLeft], [true, '/done', 0], 'nothing left: on to /done')
  for (const c of p.session.reviewMore) p.progress.gradeCard(c.wordId, GOOD)
  await wait(2000)
  const late = await open(makeDevice(server, 'a third'))
  eq([state(late, 'review').state, late.session.reviewDay], ['done', { warm: [], due: [] }], 'a device first opened now: the review was given on another, and nothing is asked again')
  late.close()

  /* ---- the next morning, the app left open; the evening before, the story was read on another device ---- */
  // (its settings arrive last: the day must wait for them)
  server.settingsOf().turns.read = 2
  server.trouble = table => (table === 'user_settings' ? 60 : '')
  p.show(false); now = at('2026-12-11T07:30'); p.show(true); await wait(3000)
  server.trouble = () => ''
  eq(p.session.phase.day, '2026-12-11', 'a new day')
  eq([p.session.types.lesson.type, p.session.types.lesson.at, p.session.types.lesson.id], ['spelling', 1, 'sp01'], 'the next lesson in turn')
  eq([p.session.types.read.type, p.session.types.read.at], ['series', 2], 'the next text in turn, as the other device left it')
  ok(p.session.reviewDay.due.includes(120) && !p.session.reviewDay.due.includes(w1), 'today\'s words, not yesterday\'s')
  eq(p.session.round.points, 19, 'yesterday counts for the round')
  p.session.markDone('lesson', '2026-12-10')
  eq(state(p, 'lesson').state, 'todo', 'a lesson begun yesterday does not tick today')
  p.close()
}

/* ================ the new words: opened again in the middle of them ================ */
{
  now = T0
  const server = makeServer(learner())
  const phone = makeDevice(server)
  let p = await open(phone)
  const six = copy(p.session.lockNewIds())
  eq(six.length, 6, 'six new words')
  p.settings.set({ newPerDay: 4 })
  await wait(2000)
  eq(p.session.newIds.length, 4, 'before the first of them a changed setting counts')
  p.settings.set({ newPerDay: 6 })
  await wait(2000)
  eq(copy(p.session.lockNewIds()), six, 'the lesson is opened')
  p.progress.gradeCard(six[1], GOOD)
  await wait(3000)
  eq([state(p, 'learn').state, state(p, 'learn').part], ['part', { done: 1, total: 6 }], 'one of six')
  p.close(); p = await open(phone)
  eq(copy(p.session.newIds), six, 'the same six (the settings read again are no change)')
  eq(copy(p.session.lockNewIds()), six, '… for the lesson too')
  eq(state(p, 'learn').part, { done: 1, total: 6 }, 'still one of six')
  p.close()
}

/* ================ a round: three days, five away, one more; the paper; round two ================ */
{
  now = at('2026-12-10T19:00')
  const server = makeServer(learner())
  const phone = makeDevice(server); const tablet = makeDevice(server, 'tablet')
  const practise = async (day, points, device = phone) => {
    now = at(`${day}T19:00`)
    const p = await open(device)
    p.session.addRight(points, points + 5)
    await wait(2000)
    p.close()
  }
  for (const day of ['2026-12-10', '2026-12-11', '2026-12-12']) await practise(day, 80)
  now = at('2026-12-18T19:00')
  let p = await open(phone)
  ok(p.session.welcomeBack, 'back after five days')
  eq([p.session.round.points, p.session.round.ready], [240, false], 'nothing was lost by staying away')
  eq(p.session.monthDays, 4, 'four days this month (one of them before the update)')
  p.session.addRight(9, 9)
  ok(!p.session.round.ready, '249: not yet')
  p.session.addRight(1)
  ok(p.session.round.ready, '250: the paper opens')
  ok(!p.session.welcomeBack === false, 'the line belongs to the whole day')

  // put off, and practised further on another device
  p.session.putOffPaper()
  ok(p.session.round.later, 'put off')
  await wait(2000)
  p.close()
  await practise('2026-12-19', 130, tablet)
  now = at('2026-12-20T10:00'); p = await open(phone)
  eq([p.session.round.points, p.session.round.ready, p.session.round.later], [380, true, true], 'still open, still put off')

  // the paper: begun, left, taken up again after a reload; its answers are points of the day as well
  const run = { n: p.session.round.n, seed: 1, at: now, spent: 0, answers: [], items: range(0, 4).map(i => ({ type: 'word', id: i, section: i < 3 ? 'words' : 'listen' })) }
  ok(!p.session.openPaper(), 'none begun yet')
  const answer = correct => { run.answers.push({ correct, cause: correct ? '' : 'confused' }); if (correct) p.session.addRight(1); else p.session.addRight(0, 1); p.session.savePaper(run) }
  answer(true); answer(true)
  eq(p.session.round.open, { done: 2, total: 4 }, 'begun')
  await wait(2000)
  p.close(); p = await open(phone)
  eq(p.session.openPaper().answers.length, 2, 'taken up where it was left')
  answer(true); answer(false)
  const got = p.session.finishPaper(run)
  eq([got.pct, got.right, got.total, got.sections], [75, 3, 4, { words: [3, 3], listen: [0, 1] }], 'marked')
  eq([got.row.n, got.row.goal, got.row.carry, got.row.p0], [1, 250, 100, 3], 'closed at 380: a hundred are carried over, the paper\'s own answers are not')
  eq([p.session.round.n, p.session.round.points, p.session.round.ready, p.session.round.open, p.session.round.later], [2, 100, false, null, false], 'round two')
  p.session.addRight(5)
  eq(p.session.round.points, 105, 'and what is practised after the paper counts for it, the same day')
  await wait(2000)
  const t = await open(tablet)
  eq([t.session.round.n, t.session.round.points], [2, 105], 'the other device is in the same round')
  t.close(); p.close()

  /* ---- four months away ---- */
  now = at('2027-04-25T09:00'); p = await open(phone)
  eq([p.session.round.n, p.session.round.points], [2, 105], 'four months later: the round is where it was')
  p.close()
}

/* ================ the first start of v9 without a connection ================ */
for (const next of ['2026-12-10T20:00', '2026-12-11T08:00']) {
  now = T0
  const server = makeServer(learner())
  const phone = makeDevice(server)
  // (the words are on the device; the settings of v8 know no round)
  server.trouble = table => (table === 'user_settings' ? 'refused' : '')
  let p = await open(phone); p.close()
  phone.db('meta').clear(); phone.offline = true
  p = await open(phone)
  eq([p.session.ready, p.settings.synced, p.session.round.points], [true, false, 0], 'v9 starts from the copy of the words')
  p.session.addRight(7); p.progress.gradeCard(100, GOOD); p.progress.gradeCard(101, AGAIN); await wait(2000)
  eq(p.session.round.points, 8, 'what is practised counts at once')
  p.close(); p = await open(phone); p.session.addRight(2); await wait(2000)
  eq(p.session.round.points, 10, 'after a reload as well')
  // the connection is back, first without the settings; the eight right answers given to v8 that morning are none of the round's
  now = at(next); p.close(); phone.offline = false; p = await open(phone); await wait(3000)
  eq([p.session.round.points, server.settingsOf().rounds], [10, undefined], `${next}: the day has been read, the settings not yet`)
  p.session.addRight(1); await wait(2000)
  server.trouble = () => ''
  await p.settings.load(); await wait(3000)
  eq(server.settingsOf().rounds, [{ id: '2026-12-10T000000', n: 0, day: '2026-12-10', p0: 8, carry: 0 }], 'the round is counted from the first day, without them')
  p.session.addRight(1); await wait(2000)
  eq([p.session.round.points, server.dayOf('2026-12-10').article_correct + (server.dayOf('2026-12-11')?.article_correct || 0)], [12, 11], 'and nothing was lost')
  p.close()
}

/* ================ one day on two devices; a write that is lost; midnight ================ */
{
  now = at('2026-12-10T19:00:30')   // (half a minute off, so that the app's own look at the clock comes after midnight's answers)
  const server = makeServer(learner())
  const phone = makeDevice(server); const tablet = makeDevice(server, 'tablet')
  const p = await open(phone); const t = await open(tablet)
  p.session.addRight(3); t.session.addRight(5); t.progress.bumpDay({ seconds: 60 }); p.progress.bumpDay({ seconds: 60 })
  await wait(2000)
  eq([server.dayOf('2026-12-10').article_correct, server.dayOf('2026-12-10').seconds], [8, 420], 'both are in the day')
  p.session.addRight(1); await wait(2000)
  eq(p.session.round.points, 9, 'and each device hears of the other when it writes')

  // the write arrives, the answer to it does not
  let lost = 1
  server.trouble = (table, op) => (table === 'daily_log' && op === 'upsert' && lost-- > 0 ? 'lost' : '')
  p.session.addRight(2); await wait(2000)
  p.session.addRight(1); await wait(2000)
  eq(server.dayOf('2026-12-10').article_correct, 12, 'sent again without counting twice')
  server.trouble = () => ''

  // answers waiting on one device, as many on the other: a row that was never sent is not taken for one that arrived
  phone.offline = true
  for (let i = 0; i < 3; i++) { p.session.addRight(1); await wait(1000) }
  t.session.addRight(2); await wait(2000)
  await p.online()
  eq(server.dayOf('2026-12-10').article_correct, 17, 'three on the one and two on the other are five')

  // midnight between an answer and its sending
  // (the evening's lesson was done on another device)
  now = at('2026-12-10T23:59:59.700')
  server.settingsOf().turns = { lesson: 1, read: 0 }
  p.session.addRight(4)
  await wait(3000)
  eq(server.dayOf('2026-12-10').article_correct, 21, 'the last answers of the day are yesterday\'s')
  ok(!server.dayOf('2026-12-11')?.article_correct, 'and not today\'s')
  eq(p.session.round.points, 21, 'the round has them')
  await wait(60000)
  eq([p.session.phase.day, p.session.types.lesson.at], ['2026-12-11', 1], 'the new day begins on the screen, with the turns as they are now')

  // answers without a connection the evening before, sent the next day
  t.close(); tablet.offline = true; now = at('2026-12-11T22:00')
  const t2 = await open(tablet)
  t2.session.addRight(7)
  await wait(2000); t2.close()
  p.show(false); now = at('2026-12-12T08:00'); p.show(true); await wait(3000)
  p.session.addRight(2); await wait(2000)
  const t3 = await open(tablet)
  await t3.online()
  eq([server.dayOf('2026-12-11').article_correct, server.dayOf('2026-12-12').article_correct], [7, 2], 'each day keeps its own')
  eq(t3.session.round.points, 21 + 7 + 2, 'nothing lost, nothing twice')
  p.close(); t3.close()
}

/* ================ an old app that writes the day over with less ================ */
{
  now = at('2026-12-10T19:00:30')
  const server = makeServer(learner())
  const phone = makeDevice(server)
  let p = await open(phone)
  p.session.addRight(20); p.progress.bumpDay({ seconds: 600 }); await wait(2000)
  const full = copy(server.dayOf('2026-12-10'))
  /** What a tab of v8 does: the row whole, with the few answers it knows of. */
  const v8 = (day, o = {}) => Object.assign(server.dayOf(day), { article_correct: 1, article_total: 1, seconds: 310, ...o })

  // in the middle of the evening, and one more answer
  v8('2026-12-10'); p.session.addRight(1); await wait(2000)
  eq([p.session.round.points, server.dayOf('2026-12-10').article_correct, server.dayOf('2026-12-10').seconds], [21, 21, full.seconds], 'the answers it wrote over are back with the next one')
  // and the app closed; opened again without an answer
  v8('2026-12-10'); p.close(); p = await open(phone)
  eq(p.session.round.points, 21, 'a reload does not take them away')
  await wait(3000)
  eq(server.dayOf('2026-12-10').article_correct, 21, 'and they are put back on the server')
  const writes = server.writes.length
  await wait(60000)
  eq(server.writes.filter((w, i) => i >= writes && w.table === 'daily_log').length, 0, 'once')

  // the evening before, after the last look
  v8('2026-12-10'); p.close(); now = at('2026-12-11T08:00'); p = await open(phone); await wait(3000)
  eq([p.session.round.points, server.dayOf('2026-12-10').article_correct], [21, 21], 'nor from the day before')
  p.close()

  // without a connection in the evening, and still without one in the morning: each answer once
  phone.offline = true; p = await open(phone); p.session.addRight(4); await wait(2000); p.close()
  now = at('2026-12-12T08:00'); p = await open(phone)
  eq(p.session.round.points, 25, 'what waits to be sent is not counted on top of itself')
  await p.online()
  eq([p.session.round.points, server.dayOf('2026-12-11').article_correct], [25, 4], 'nor when it is sent')

  // progress that was reset on another device is gone here, too
  p.session.addRight(3); await wait(2000); p.close()
  server.db.daily_log = []; p = await open(phone); await wait(3000)
  eq([p.session.round.points, server.db.daily_log.reduce((a, d) => a + (d.article_correct || 0), 0)], [0, 0], 'no row at all is a reset, not an old app')
  p.close()
}

/* ================ a paper finished without a connection ================ */
{
  now = at('2026-12-10T19:00')
  const server = makeServer(learner())
  const phone = makeDevice(server); const tablet = makeDevice(server, 'tablet')
  let p = await open(phone); const t = await open(tablet)
  p.session.addRight(260); await wait(2000); p.close()
  t.show(false); now += HOUR; t.show(true); await wait(3000)
  ok(t.session.round.ready, 'both devices may open it')

  phone.offline = true; now = at('2026-12-11T12:00'); p = await open(phone)
  eq([p.session.round.points, p.session.round.ready], [260, true], 'the round is known without a connection')
  const run = at => ({ n: 1, seed: 1, at, spent: 1000, answers: [{ correct: true }, { correct: false }], items: [{ type: 'word', id: 1, section: 'words' }, { type: 'word', id: 2, section: 'words' }] })
  p.session.addRight(1, 2); p.session.finishPaper(run(now))
  await wait(2000)
  eq([p.session.round.n, p.session.round.points], [2, 10], 'round two, offline')
  t.settings.set({ ttsRate: 0.8 }); await wait(2000)
  p.close(); now += HOUR; p = await open(phone)
  eq([p.session.round.n, p.session.round.points], [2, 10], 'a reload does not undo it')
  await p.online()
  eq(server.settingsOf().rounds.map(r => r.n), [0, 1], 'the paper is on the server')
  eq([server.settingsOf().ttsRate, server.settingsOf().geminiKey], [0.8, 'the-key'], 'with what the other device had set meanwhile')
  eq([p.session.round.n, p.session.round.points], [2, 10], 'and the phone still says the same')
  t.show(false); now += HOUR; t.show(true); await wait(3000)
  eq([t.session.round.n, t.session.round.points, t.settings.state.ttsRate], [2, 10, 0.8], 'so does the tablet')
  p.close(); t.close()
}

/* ================ settings that could not be saved, or not even read ================ */
{
  now = T0
  const server = makeServer(learner())
  const phone = makeDevice(server)
  let p = await open(phone)
  server.trouble = (table, op) => (table === 'user_settings' && op !== 'select' ? 'refused' : '')
  p.settings.set({ newPerDay: 9 }); await wait(2000)
  eq(server.settingsOf().newPerDay, 6, 'refused')
  p.close(); p = await open(phone)
  eq(p.settings.state.newPerDay, 9, 'the change is still here after a reload (through v8 the server\'s old value came back)')
  server.trouble = () => ''
  p.show(false); await wait(2000)
  eq(server.settingsOf().newPerDay, 9, 'and is saved as soon as it can be')
  p.close()

  // a device that has never been used, started without a connection: it knows nothing and may write nothing
  const tablet = makeDevice(server, 'tablet'); tablet.offline = true
  p = await open(tablet)
  ok(p.settings.loaded && !p.settings.synced, 'nothing could be read')
  p.session.fixDay({ force: true })
  eq([p.session.phase.review, p.session.ready, p.session.noData], [undefined, false, true], 'a day is not fixed from nothing, and no lesson opens')
  p.settings.set({ ttsRate: 0.7 })
  server.trouble = (table, op) => (table === 'user_settings' && op === 'select' ? 'refused' : '')
  server.writes.length = 0
  tablet.offline = false; await wait(5000)
  p.settings.set({ ttsLeadIn: 3 }); await wait(5000)
  eq(server.writes.filter(w => w.table === 'user_settings').length, 0, 'without a read nothing is written')
  server.trouble = () => ''
  await p.online()
  const s = server.settingsOf()
  eq([s.geminiKey, s.newPerDay, s.reviewCap, s.targetWords, s.ttsRate, s.ttsLeadIn], ['the-key', 9, 24, 1500, 0.7, 3], 'then the learner\'s settings, with the two changes')
  eq(s.rounds.length, 1, 'and one anchor')
  eq([p.session.phase.review?.due.length, p.session.ready, p.session.noData], [20, true, false], 'the day is fixed once the data is in')
  p.close()
}

/* ================ the update in the middle of a day of v8; two learners on one device ================ */
{
  now = T0
  const server = makeServer(learner())
  server.db.user_settings.push({ user_id: 'u2', payload: { geminiKey: 'another-key', newPerDay: 4 } })
  const phone = makeDevice(server)
  phone.ls.set('ngsl.session.u1', JSON.stringify({ day: '2026-12-10', done: { review: true, stock: true, grammar: true }, runs: { listen: 1 }, stockDone: 60, startedAt: 1, seconds: 900 }))
  // v8 kept one copy of the settings for the whole device, and whose it was
  phone.ls.set('ngsl.settings', JSON.stringify({ geminiKey: 'the-key', newPerDay: 6, ttsRate: 1 })); phone.ls.set('ngsl.settings.owner', 'u1')
  const p = await open(phone)
  eq(p.session.stations.map(s => s.state), ['done', 'todo', 'todo', 'done', 'todo'], 'what was done under v8 stays done')
  eq(p.session.reviewDay.warm, [], 'the pile was asked today already')
  p.session.markDone('lesson'); p.session.markDone('grammar')
  eq(p.settings.state.turns.lesson, 0, 'and takes no turn')
  ok(!phone.ls.has('ngsl.settings') && phone.ls.has('ngsl.settings.u1'), 'the device\'s copy now belongs to its learner')

  await p.signIn('u2')
  eq(p.session.stations.map(s => s.state).includes('done'), false, 'the next learner starts their own day')
  eq([p.settings.state.geminiKey, p.settings.state.newPerDay, p.progress.cards.size, p.session.round.points], ['another-key', 4, 0, 0], 'with their own settings and words')
  p.session.addRight(6); await wait(2000)
  await p.signIn('u1')
  eq([p.settings.state.geminiKey, p.session.round.points, p.session.stations[0].state], ['the-key', 0, 'done'], 'and the first one finds theirs again')
  eq(server.dayOf('2026-12-10', 'u2').article_correct, 6, 'nothing went to the wrong learner')

  // the app left open overnight by the first; the second signs in and nothing of theirs can be read
  p.session.addRight(9); await wait(2000)
  now = at('2026-12-11T00:00:10'); phone.offline = true
  p.auth.session = { user: { id: 'u2', email: 'u2@example.org' } }
  eq([p.progress.cards.size, p.session.ready], [0, false], 'the first one\'s words are gone from the memory at once')
  await p.signIn('u2')
  eq([p.progress.cards.size, p.session.round.points, p.session.ready], [0, 6, false], 'not one word of the other; their own points, from their copy on this device')
  p.progress.tick(); await wait(1000)
  ok(!JSON.stringify([...phone.db('meta')].filter(([k]) => /:u2$/.test(k))).includes('"article_correct":9'), 'nothing of the first in the copies of the second')
  p.close()
}

/* ================ the lessons: without a connection, on two devices, twice in a day ================ */
{
  now = at('2026-12-10T19:00')
  const server = makeServer(learner())
  const phone = makeDevice(server); const tablet = makeDevice(server, 'tablet')
  const row = id => server.db.grammar_progress.find(r => r.grammar_id === id)
  let p = await open(phone)
  eq([p.session.lesson.type, p.session.lesson.id], ['grammar', 'g01'], 'today\'s lesson has its unit from the first look')
  eq([p.session.fixLesson('grammar'), p.session.fixLesson('spelling')], ['g01', null], 'its screen asks for it; another lesson\'s screen gets none')

  // finished in the underground, the app closed at once
  phone.offline = true
  const before = p.session.pointsToday
  p.grammar.submit('g01', { correct: 5, total: 5 })
  p.lessons.noteSub({ ref: 'g01:a', key: 'd1', right: false, day: '2026-12-10' })
  p.session.markDone('lesson', '2026-12-10')
  eq(p.session.pointsToday, before, 'the stores give no points: practice would get them, too')
  await wait(500); p.close()
  p = await open(phone)
  eq([p.grammar.recOf('g01')?.reps, p.lessons.subs['g01:a']?.wrong], [1, 1], 'after a reload without a connection it is still there')
  eq([p.session.lesson.id, p.grammar.todayUnit.id], ['g01', 'g02'], 'and today\'s lesson is still the one that was done')
  ok(!row('g01'), 'the server does not have it yet')
  await p.online()
  eq([row('g01').reps, row('g01').correct, row('g01').state], [1, 5, 'review'], 'now it does')
  const t = await open(tablet)
  eq([t.grammar.recOf('g01').reps, t.grammar.todayUnit.id], [1, 'g02'], 'and so does the other device')

  // a second sitting the same day proves nothing about remembering
  const due = p.grammar.recOf('g01').dueAt
  p.grammar.submit('g01', { correct: 5, total: 5, slot: false })
  eq([p.grammar.recOf('g01').dueAt, p.grammar.recOf('g01').attempts, p.grammar.recOf('g01').reps], [due, 10, 1], 'its answers count, the unit goes no further away')
  p.grammar.submit('g01', { correct: 1, total: 5, slot: false })
  eq([p.grammar.recOf('g01').dueAt, p.progress.errors.filter(e => e.kind === 'grammar').length], [now + DAY, 1], 'failed, it comes back tomorrow, and the notebook has it')
  await wait(2000)

  // a read that fails changes nothing; one that the server refuses holds up nobody else
  server.trouble = (table, op) => (table === 'grammar_progress' ? 'refused' : '')
  p.show(false); now += HOUR; p.show(true); await wait(3000)
  eq(p.grammar.recOf('g01').attempts, 15, 'the rows are still there')
  p.spelling.submit('sp01', { correct: 4, total: 5 }); p.session.addRight(4); await wait(2000)
  eq([server.dayOf('2026-12-10').article_correct, row('sp01')], [4, undefined], 'the day is sent, the lesson waits')
  server.trouble = () => ''
  p.show(false); await wait(1000); p.show(true); await wait(1000)
  eq([row('sp01').reps, row('g01').attempts], [1, 15], 'and goes with the next chance')

  // done on both devices since: the one with more sittings stands
  t.close(); tablet.offline = true
  const t2 = await open(tablet)
  t2.grammar.submit('g02', { correct: 5, total: 5 }); await wait(500)
  now += 2 * DAY; p.show(false); p.show(true); await wait(1000)
  p.grammar.submit('g02', { correct: 3, total: 5 }); now += DAY; p.grammar.submit('g02', { correct: 4, total: 5 }); await wait(1000)
  await t2.online()
  eq([t2.grammar.recOf('g02').reps, row('g02').reps, row('g02').correct], [2, 2, 7], 'the newer of two histories')
  // one answer about a unit, outside its lesson
  p.grammar.observe('g02', false); await wait(500)
  ok(p.grammar.recOf('g02').dueAt <= now + DAY && row('g02').attempts === 11, 'a miss elsewhere brings it back tomorrow')
  // for the paper
  const seen = p.session.paperContext().lessons
  eq(seen.map(l => `${l.kind}:${l.id}`).sort(), ['grammar:g01', 'grammar:g02', 'spelling:sp01'], 'the paper knows the lessons of every kind')
  ok(seen.every(l => l.at <= now && l.at > at('2026-12-10T00:00')), 'and when they were done')

  await p.progress.resetAll(); await p.lessons.forgetAll(); p.session.resetToday(); await wait(2000)
  p.close(); p = await open(phone)
  eq([p.lessons.rows.size, Object.keys(p.lessons.subs).length], [0, 0], 'cleared with the progress')
  p.close(); t2.close()
}

/* ================ whose turn it is: a new unit's, or the weakest one's ================ */
{
  now = at('2026-12-10T19:00')
  const server = makeServer(learner())
  const phone = makeDevice(server)
  phone.db('meta').set('grammarLog:u1', [{ id: 'g03', k: 'n', d: '2026-12-08' }])   // left by v8, grammar's alone
  let p = await open(phone)
  for (const [id, correct] of [['g01', 4], ['g02', 2], ['g03', 5]]) p.grammar.submit(id, { correct, total: 5, slot: false })
  for (const type of ['essentials', 'parts', 'spelling']) {
    const [a, b, c] = p[type].all.map(u => u.id)
    eq(p[type].todayUnit.id, a, `${type}: the first unit`)
    p[type].submit(a, { correct: 4, total: 5 }); p[type].submit(b, { correct: 2, total: 5 })
    eq(p[type].todayUnit.id, c, `${type}: nothing is due yet, the next one`)
  }
  now += 9 * DAY; await wait(1000); p.close(); p = await open(phone)
  eq(p.grammar.todayUnit.id, 'g02', 'grammar: after the new point of v8 the weakest one due')
  for (const type of ['essentials', 'parts', 'spelling']) {
    const [a, b, c, d] = p[type].all.map(u => u.id)
    eq([p[type].dueList.map(u => u.id).sort(), p[type].todayUnit.id], [[a, b], b], `${type}: after two new ones the weakest one due, not the first of the course; a reload knows`)
    p[type].submit(a, { correct: 5, total: 5, slot: false })
    eq(p[type].todayUnit.id, b, `${type}: practised from the list, no turn is taken`)
    p[type].submit(b, { correct: 3, total: 5 })
    eq(p[type].todayUnit.id, c, `${type}: after the review a new one, although others may be due`)
    p[type].submit(c, { correct: 5, total: 5 })
    now += 9 * DAY; p.progress.tick()
    ok([a, b].includes(p[type].todayUnit.id) && p[type].nextNew.id === d, `${type}: and a review again`)
  }
  await p.progress.resetAll(); await p.lessons.forgetAll(); await wait(1000)
  eq([p.lessons.turns, p.grammar.todayUnit.id, phone.db('meta').has('grammarLog:u1'), phone.db('meta').has('lessonTurns:u1')], [{}, 'g01', false, false], 'cleared with the progress')
  p.close()
}

/* ================ the progress is cleared ================ */
{
  now = T0
  const server = makeServer(learner())
  const phone = makeDevice(server); const tablet = makeDevice(server, 'tablet')
  const p = await open(phone); const t = await open(tablet)
  p.session.addRight(300); p.session.markDone('lesson'); await wait(2000)
  t.show(false); now += HOUR; t.show(true); await wait(3000)
  ok(t.session.round.ready && t.settings.state.turns.lesson === 1, 'the tablet has seen it')
  await p.progress.resetAll(); await p.settings.wipeProgress(); p.session.resetToday(); await wait(2000)
  eq([p.session.round.n, p.session.round.points, p.settings.state.turns, p.settings.state.geminiKey], [1, 0, { lesson: 0, read: 0 }, 'the-key'], 'cleared, the key kept')
  t.show(false); now += HOUR; t.show(true); await wait(3000)
  eq([t.session.round.points, t.settings.state.turns.lesson, server.settingsOf().rounds.length], [0, 0, 1], 'the other device does not bring it back')
  p.close(); t.close()
}

eq(refusedByIdb, [], 'only plain data goes to IndexedDB')
console.log(`stores: ${n} checks ok`)
