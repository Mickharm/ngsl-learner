/**
 * Is the build on screen the build on the server — and if not, make it so.
 *
 * v5.2.1 (2026-11-08): the deploy was live (gh-pages, sw.js on the CDN both
 * pointed at 5.2.1) and a device still showed 5.2.0 the next day. The update
 * path until now was "ask the browser to re-check sw.js and trust it": when
 * the new worker does not install or take control, nothing tells the page,
 * and nothing tries again harder.
 *
 * Now the server publishes `version.json` (emitted by vite.config.js, kept
 * OUT of the precache, fetched with no-store). The page compares that sha
 * with its own baked-in one, so "stale" is a fact rather than a guess:
 *
 *   1. same sha → current, done;
 *   2. different → reg.update(), wait for the new worker to take control;
 *   3. still not in control after UPDATE_WAIT_MS → drop the worker and its
 *      caches, reload from the network. The next load registers a fresh
 *      worker for the current build.
 *
 * Step 3 runs at most once per HARD_RESET_GAP_MS (sessionStorage guard) so a
 * broken deploy can never put the app into a reload loop. Offline → no-op.
 * Learning data lives in IndexedDB/localStorage/Supabase, never in the
 * Cache Storage cleared here.
 *
 * v7.0.5 — WHEN the page reloads into the new build. Until now it reloaded
 * the moment the new worker took over (vite-plugin-pwa's autoUpdate client,
 * and step 2 above). The new build — about 4 MB, the dictionary included —
 * finishes downloading a few seconds to a few tens of seconds after the app
 * is opened: on a morning after a deploy, that is in the middle of the first
 * review word. The reload cut the lesson, and (until session.ready) the
 * reloaded review decided from not-yet-loaded data that nothing was due and
 * marked itself done. Now the worker is registered here (vite.config.js:
 * injectRegister false) and the reload waits:
 *
 *   · not in a lesson (home, the notebook, settings…) → reload now;
 *   · in a lesson → at the next screen change (main.js router guard loads
 *     the screen the learner was going to, in the new build), or when the
 *     app comes back to the foreground on a screen that is not a lesson.
 */
/* global __BUILD_SHA__ __APP_VERSION__ */
const BASE = import.meta.env.BASE_URL || '/'
export const LOCAL = { version: __APP_VERSION__, sha: __BUILD_SHA__ }
const UPDATE_WAIT_MS = 15000
const HARD_RESET_GAP_MS = 10 * 60 * 1000
const GUARD = 'ngsl.hardUpdate'

/** What waits for a safe moment: null | 'reload' | 'reset' (reset = drop the worker and caches first). */
let pending = null
let applying = false
/** A newer worker took over this page after it loaded: the reload is coming, nothing to escalate. */
let replaced = false
let isBusy = () => false
/** Runs before the page reloads into a new build (main.js: send the learner's queued answers). */
let beforeReload = () => Promise.resolve()

export async function serverBuild () {
  try {
    const r = await fetch(`${BASE}version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return null
    const j = await r.json()
    return j && j.sha ? j : null
  } catch { return null }
}

function waitForControl (ms) {
  return new Promise(resolve => {
    if (!navigator.serviceWorker) return resolve(false)
    if (replaced) return resolve(true)
    const t = setTimeout(() => resolve(false), ms)
    navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); resolve(true) }, { once: true })
  })
}

async function hardReset () {
  try { sessionStorage.setItem(GUARD, String(Date.now())) } catch { /* ignore */ }
  try {
    const regs = await navigator.serviceWorker?.getRegistrations?.() || []
    await Promise.all(regs.map(r => r.unregister()))
  } catch { /* ignore */ }
  try {
    const keys = await caches.keys()
    await Promise.all(keys.map(k => caches.delete(k)))
  } catch { /* ignore */ }
  const u = new URL(location.href)
  u.searchParams.set('u', Date.now().toString(36))
  location.replace(u.toString())
}

function mayHardReset () {
  try { return Date.now() - Number(sessionStorage.getItem(GUARD) || 0) > HARD_RESET_GAP_MS } catch { return true }
}

/** A reload (or a reset) is waiting for the learner to leave the lesson. */
export function updatePending () { return !!pending || applying }

/**
 * Go to the new build — now, or once the learner is not in a lesson.
 * @param {'reload'|'reset'} kind
 */
export function reloadWhenSafe (kind = 'reload') {
  if (pending !== 'reset') pending = kind
  if (!isBusy()) applyPendingUpdate()
}

/**
 * Do the waiting reload, landing on `path` (the screen the learner was going
 * to) when given. Returns true when the page is on its way out — the caller
 * must not go on with what it was doing.
 */
export function applyPendingUpdate (path = '') {
  if (applying) return true
  if (!pending) return false
  applying = true
  const kind = pending
  pending = null
  // replaceState fires no hashchange: the router does not start a navigation
  // the reload is about to throw away
  try { if (path) history.replaceState(null, '', `${location.pathname}${location.search}#${path}`) } catch { /* ignore */ }
  // what was answered last goes to the server first (at most a couple of seconds)
  const go = () => { if (kind === 'reset') hardReset(); else location.reload() }
  Promise.race([Promise.resolve().then(beforeReload).catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(go, go)
  return true
}

/**
 * @param {{ force?: boolean, onStatus?: (s: {state: string, server?: object}) => void }} [opt]
 *   force: the learner pressed the button — reload now, skip the hard-reset guard.
 * @returns {Promise<'current'|'offline'|'updating'|'reset'|'stuck'>}
 */
export async function ensureLatest ({ force = false, onStatus = () => {} } = {}) {
  onStatus({ state: 'checking' })
  const server = await serverBuild()
  if (!server) { onStatus({ state: 'offline' }); return 'offline' }
  if (server.sha === LOCAL.sha) { onStatus({ state: 'current', server }); return 'current' }

  onStatus({ state: 'updating', server })
  // the new worker is already in charge; the page is only waiting for a safe moment
  if (replaced && !force) return 'updating'
  const reg = await navigator.serviceWorker?.getRegistration?.().catch(() => null)
  if (reg) {
    await reg.update().catch(() => {})
    if (await waitForControl(UPDATE_WAIT_MS)) {
      if (force) { pending = 'reload'; applyPendingUpdate() } else reloadWhenSafe('reload')
      return 'updating'
    }
  }
  if (force) { onStatus({ state: 'reset', server }); pending = 'reset'; applyPendingUpdate(); return 'reset' }
  if (mayHardReset()) { onStatus({ state: 'reset', server }); reloadWhenSafe('reset'); return 'reset' }
  onStatus({ state: 'stuck', server })
  return 'stuck'
}

/**
 * Register the service worker and keep the page on the current build.
 *
 * @param {{ busy?: () => boolean, before?: () => Promise }} opt
 *   busy: true while a lesson is on screen — a reload then waits (see top).
 *   before: runs before the reload (bounded to 2.5 s).
 */
export function startUpdates ({ busy, before } = {}) {
  if (busy) isBusy = busy
  if (before) beforeReload = before
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : null
  if (!sw) return
  // the first install taking over a page that had no worker is not an update
  const hadController = !!sw.controller
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return
    replaced = true
    reloadWhenSafe('reload')
  })
  sw.register(`${BASE}sw.js`, { scope: BASE }).then(() => {
    let last = Date.now()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return
      // back in the foreground, on a screen that is not a lesson: the waiting reload can happen now
      if (pending && !isBusy()) { applyPendingUpdate(); return }
      if (Date.now() - last < 60_000) return
      last = Date.now()
      ensureLatest()
    })
    // and once per launch: compare with the server's version.json, escalate
    // to a clean reload if the worker never takes the new build (v5.2.2)
    setTimeout(() => ensureLatest(), 3000)
  }).catch(() => { /* no service worker here (private mode, file://, a test server) — the app still runs */ })
}
