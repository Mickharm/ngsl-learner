/**
 * v7.5 — 本期觀察: the coach's note to this learner for the current period.
 *
 * Written on the Mac at each 「更新題庫」 (what went well, what to watch, two or
 * three things to work on) and kept in `coach_notes` (supabase/schema.sql §13).
 * The app only reads it, and each learner can read only their own visible notes.
 *
 * Read once a day, on the home screen's first look, and kept with the rest of
 * the day's state (stores/session.js loadCoachNote). What a read means:
 *
 *   · a note, or none          an answer: kept for the day
 *   · the table is not there   (the SQL has not been pasted yet: a 404, or
 *                              PostgREST's "relation does not exist") — an
 *                              answer too: no card today, and no error
 *   · anything else            (offline, a timeout, the server) no answer:
 *                              nothing is kept, the card stays hidden, and the
 *                              next look at the home screen asks again
 *
 * Pure, apart from readCoachNote, which is handed its client
 * (scripts/test-coach-note.mjs).
 */

/** What the app reads of a note. `focus` stays on the server: nothing uses it yet. */
export const NOTE_COLUMNS = 'id, period, title, body'

/** A row as the app shows it; null when it cannot be shown (hidden, no title, no text). */
function toNote (r) {
  if (!r || typeof r !== 'object' || r.visible === false) return null
  const title = String(r.title ?? '').trim()
  const body = String(r.body ?? '').replace(/\r\n?/g, '\n').trim()
  if (!title || !body) return null
  return { id: r.id ?? null, period: String(r.period ?? '').slice(0, 10), title, body }
}

/** The newest of these rows that can be shown: the latest period (the same period: the latest written). */
export function newestNote (rows) {
  let best = null
  for (const r of Array.isArray(rows) ? rows : [rows]) {
    const n = toNote(r)
    if (!n) continue
    if (!best || n.period > best.period || (n.period === best.period && Number(n.id) > Number(best.id))) best = n
  }
  return best
}

/** PostgREST's ways of saying a table is not there: Postgres's own code, and the schema cache's (v12.2+). */
const NO_TABLE = new Set(['42P01', 'PGRST205'])

/** Is this the answer of a database in which coach_notes has not been created yet? */
export function tableMissing (error, status = 0) {
  if (!error) return false
  if (status === 404 || NO_TABLE.has(String(error.code || ''))) return true
  return /relation\b.*\bdoes not exist|could not find the table/i.test(String(error.message || ''))
}

/**
 * What one read means for the day (see the head of this file).
 * @param {{ data?: any, error?: any, status?: number }} res  what supabase-js answered
 * @returns {{ keep: boolean, note: object|null, missing?: boolean }}
 */
export function readOutcome (res) {
  if (!res || typeof res !== 'object') return { keep: false, note: null }
  const { data = null, error = null, status = 0 } = res
  if (!error) return { keep: true, note: newestNote(data) }
  if (tableMissing(error, status)) return { keep: true, note: null, missing: true }
  return { keep: false, note: null }
}

/**
 * Ask for this learner's newest visible note. Never throws; a network that
 * neither answers nor fails is given up after `timeoutMs`.
 * @param {object} client  a supabase-js client
 * @param {string} uid
 * @param {object} [o]
 * @param {boolean} [o.online]   false: nothing is asked (offline, the card stays hidden)
 * @param {number} [o.timeoutMs]
 */
export async function readCoachNote (client, uid, { online = true, timeoutMs = 15000 } = {}) {
  if (!client || !uid || !online) return { keep: false, note: null }
  const ctl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null
  try {
    // the user_id and visible filters say what RLS already enforces: this learner's notes, the visible ones
    let q = client.from('coach_notes').select(NOTE_COLUMNS)
      .eq('user_id', uid).eq('visible', true)
      .order('period', { ascending: false }).order('id', { ascending: false })
      .limit(1)
    if (ctl) q = q.abortSignal(ctl.signal)
    return readOutcome(await q)
  } catch {
    return { keep: false, note: null }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/** The note's text as paragraphs (a blank line between two); a single line break stays inside its paragraph. */
export function paragraphs (body) {
  return String(body || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
}

/** What the home card shows: the paragraphs one under another (the card keeps the first three lines). */
export function notePreview (body) {
  return paragraphs(body).join('\n')
}

/** '2026-12-15' → '12 月 15 日', the way the home screen writes a date; '' for anything else. */
export function periodLabel (period) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(period || ''))
  return m ? `${Number(m[2])} 月 ${Number(m[3])} 日` : ''
}
