import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { supabase, isOnline } from '@/lib/supabase'
import { TOTAL_WORDS, DEFAULT_SETTINGS } from '@/config'
import { onModelResolved } from '@/lib/gemini'
import { mergeSettings } from '@/lib/settingsMerge'
import { scoped } from '@/lib/userScope'
import { useAuth } from './auth'

/**
 * v9 — how the settings survive.
 *
 * They are one row per learner, written whole. Through v8 a write that failed was forgotten (the client answers
 * `{ error }`, it does not throw, and nobody looked), and the next start took the server's copy: the change was
 * gone. A start whose read had failed wrote its defaults over the row at the next change — the Gemini key with it.
 * And the copy on the device was one for everybody who uses it. Since the rounds, the turns and the listening
 * level live here too:
 *
 *   · every write is read → merge (lib/settingsMerge.js) → write; without a read nothing is written;
 *   · what was changed here stays noted (`unsaved`, on the device) until a write has been confirmed, and is tried
 *     again at the next change, when the network is back, and when the app comes to the foreground;
 *   · the copy on the device belongs to one learner, and so does the note.
 */
const MIRROR = 'ngsl.settings'
const UNSAVED = 'ngsl.settings.unsaved'
/** Through v8: whose the device's one copy was. */
const V8_OWNER = 'ngsl.settings.owner'

const TIMEOUT_MS = 15_000
const AWAY_MS = 5 * 60_000

const store = {
  get (k) { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } },
  set (k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } },
  drop (k) { try { localStorage.removeItem(k) } catch { /* private mode */ } }
}

/** gemini-3.5-flash never existed: every call went through a slow 404 first */
const clean = s => (s.geminiModel === 'gemini-3.5-flash' ? { ...s, geminiModel: 'gemini-1.5-flash' } : s)

/** This learner's copy on this device; at the first start of v9 the device's v8 copy, if it was theirs. */
function readMirror (uid) {
  const own = store.get(scoped(MIRROR, uid))
  if (own) return own
  let owner = ''
  try { owner = localStorage.getItem(V8_OWNER) } catch { /* private mode */ }
  return owner && owner === uid ? store.get(MIRROR) : null
}

/** A request that neither answers nor fails would hold every later save behind it. */
async function ask (request) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try { return await request(ctl.signal) } catch (error) { return { data: null, error } } finally { clearTimeout(timer) }
}

const GLASS_KEY = 'ngsl.glass'

export const useSettings = defineStore('settings', () => {
  const auth = useAuth()
  const state = ref({ ...DEFAULT_SETTINGS })
  /** The first attempt to read them is over: `state` is the learner's — from the server or, offline, this device's copy. */
  const loaded = ref(false)
  /** The server's copy has been read for this learner. Only then is it known what they have, and may anything be written. */
  const synced = ref(false)
  const saving = ref(false)
  /** A read is on its way: another device may have moved the turns or closed a round (stores/session.js waits for it). */
  const reading = ref(false)

  let saveTimer = null

  /**
   * Glass is a property of the device, not the account (a slow phone wants
   * the lite mode, the same learner's iPad does not), so it lives in this
   * browser only. auto = full glass unless the OS asks to reduce transparency.
   */
  const glass = ref(readGlass())
  function readGlass () {
    try { return localStorage.getItem(GLASS_KEY) || 'auto' } catch { return 'auto' }
  }
  function setGlass (v) {
    glass.value = v
    try { localStorage.setItem(GLASS_KEY, v) } catch { /* private mode: this session only */ }
    applyTheme()
  }

  /** Theme is applied to <html> so CSS tokens resolve before first paint. */
  function applyTheme (theme = state.value.theme) {
    const root = document.documentElement
    // v7 is light only (paper is not a night colour; the scene behind it goes
    // to night by itself). The stored `theme` is kept, unused.
    void theme
    root.setAttribute('data-theme', 'light')
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-transparency: reduce)').matches
    if (glass.value === 'lite' || (glass.value === 'auto' && reduce)) root.setAttribute('data-glass', 'lite')
    else root.removeAttribute('data-glass')
  }

  /* ---------------- this learner's copy on this device ---------------- */

  /** The keys changed here since the last write that was confirmed. */
  let unsaved = new Set()
  /** The last merge found something the server lacks, and it has not been written yet. */
  let behind = false
  /** Counts the changes: one made while a write is on its way is not in it. */
  let edits = 0
  const waiting = () => unsaved.size > 0 || behind

  function keep () {
    if (!auth.userId) return
    store.set(scoped(MIRROR, auth.userId), state.value)
    if (unsaved.size) store.set(scoped(UNSAVED, auth.userId), [...unsaved])
    else store.drop(scoped(UNSAVED, auth.userId))
  }

  /** Another learner on this device: at once, so that nothing is read from (or written to) the last one's copy. */
  function open (uid) {
    clearTimeout(saveTimer)
    loaded.value = false
    synced.value = false
    behind = false
    state.value = clean({ ...DEFAULT_SETTINGS, ...(uid ? readMirror(uid) : null) })
    const noted = uid ? store.get(scoped(UNSAVED, uid)) : null
    unsaved = new Set(Array.isArray(noted) ? noted : [])
  }
  watch(() => auth.userId, uid => { open(uid); if (uid) load() }, { flush: 'sync' })
  if (auth.userId) open(auth.userId)

  /* ---------------- the server ---------------- */

  /** One round trip. @returns {Promise<'saved'|'changed'|'failed'>} 'changed': something was set while it was on its way */
  async function sync (uid) {
    const table = () => supabase.from('user_settings')
    // (the client tries a failed read again for seven seconds; without a connection there is nothing to wait for)
    const { data, error } = await ask(s => table().select('payload').eq('user_id', uid).retry(isOnline()).abortSignal(s).maybeSingle())
    if (error || auth.userId !== uid) return 'failed'

    const { value, ahead } = mergeSettings(data?.payload, state.value, unsaved)
    state.value = clean(value)
    synced.value = true
    applyTheme()
    if (!data || ahead) {
      behind = true
      const at = edits
      const row = { user_id: uid, payload: JSON.parse(JSON.stringify(state.value)), updated_at: new Date().toISOString() }
      keep()
      // no row was found: insert, which is refused if there is one after all, rather than overwrite it
      const wrote = await ask(s => (data ? table().upsert(row) : table().insert(row)).abortSignal(s))
      if (auth.userId !== uid || wrote.error) return 'failed'
      if (edits !== at) return 'changed'
    }
    unsaved = new Set()
    behind = false
    keep()
    // v8's one copy for the whole device has been taken over (or belongs to somebody who has signed in since)
    store.drop(MIRROR); store.drop(V8_OWNER)
    return 'saved'
  }

  let running = null
  /** Bring both copies together. Two calls at once share the one that is on its way. */
  function load () {
    applyTheme()
    const uid = auth.userId
    if (!uid) { loaded.value = true; return Promise.resolve() }
    if (running?.uid === uid) return running.done
    clearTimeout(saveTimer)
    const run = { uid }
    reading.value = true
    run.done = (async () => {
      saving.value = waiting()
      try { for (let i = 0; i < 5; i++) if (await sync(uid) !== 'changed') break } catch { /* tried again as any failed save is */ }
      if (running === run) { running = null; saving.value = false; reading.value = false }
      if (auth.userId === uid) loaded.value = true
    })()
    running = run
    return run.done
  }
  /** Save what is not saved yet, now. (Reading first is what makes it safe, so it is the same thing.) */
  const persist = load

  function set (patch) {
    state.value = { ...state.value, ...patch }
    edits++
    for (const k of Object.keys(patch)) unsaved.add(k)
    keep()
    if ('theme' in patch) applyTheme()
    clearTimeout(saveTimer)
    saveTimer = setTimeout(persist, 700)
  }

  /** 清空進度: the papers, the turns and the listening level start over; the Gemini key and the switches stay. */
  function wipeProgress () {
    const { rounds, exams, turns, listen, paperLater } = DEFAULT_SETTINGS
    set({ rounds, exams, turns, listen, paperLater, wipedAt: Date.now() })
    return persist()
  }

  let hiddenAt = 0
  function wake () {
    // going to the background is when iOS may end the page: what is waiting goes now
    if (document.visibilityState !== 'visible') { hiddenAt = Date.now(); if (waiting()) load(); return }
    const away = hiddenAt ? Date.now() - hiddenAt : 0
    hiddenAt = 0
    if (auth.userId && (waiting() || !synced.value || away > AWAY_MS)) load()
  }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('pageshow', e => { if (e.persisted) wake() })
    window.addEventListener('online', () => { if (auth.userId && (waiting() || !synced.value)) load() })
  }

  // gemini.js switches models by itself when the configured one 404s; keep the
  // discovery so the next session does not have to repeat it.
  onModelResolved(model => {
    if (model && model !== state.value.geminiModel) set({ geminiModel: model })
  })

  const hasGeminiKey = computed(() => !!state.value.geminiKey?.trim())

  /**
   * Highest NGSL rank this learner is working towards: no new word comes from
   * beyond it (session planNew). The whole list until placement sets a ceiling.
   * No screen shows it, so what a screen counts, it counts over the whole list.
   */
  const target = computed(() => state.value.targetWords || TOTAL_WORDS)

  return { state, loaded, synced, saving, reading, hasGeminiKey, target, load, set, persist, wipeProgress, applyTheme, glass, setGlass }
})
