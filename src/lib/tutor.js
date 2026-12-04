/**
 * The teacher's note on a miss (v7): asked for the moment an answer is wrong,
 * kept on the device, never waited for.
 *
 * The feedback sheet opens at once with what the app can work out by itself
 * (lib/explain.js). This adds three lines only a reader of the sentence can
 * write. Measured at about 0.6 s on the fast tier — it arrives while the
 * learner is still reading the first paragraph — and the same miss on the
 * same word is never asked twice.
 *
 * Nothing here can fail loudly: no key, no network, a slow or odd answer all
 * come back as "no note", and the sheet is complete without it.
 */
import { explainMiss } from './gemini.js'
import { idbGet, idbPut, STORE } from './idb.js'
import { isHant } from './hant.js'

let keyProvider = () => ''
export function setTutorKey (fn) { keyProvider = fn }

const memory = new Map()
const pending = new Map()
const TIMEOUT_MS = 6000

/** A stable name for "this word, missed this way". */
export function noteKey ({ wordId, kind = '', given = '' }) {
  return `why:${wordId}:${kind}:${String(given).toLowerCase().slice(0, 40)}`
}

/** Lines the model returned are shown only if they are what was asked for. */
export function acceptNote (lines) {
  if (!Array.isArray(lines)) return null
  const out = lines.map(l => String(l || '').trim()).filter(l => l.length >= 4 && l.length <= 80)
  if (out.length < 2) return null
  if (!out.every(l => /[一-鿿]/.test(l) && isHant(l))) return null
  return out.slice(0, 3)
}

/**
 * @param {object} q  { wordId, kind, headword, pos, zh, sentence, sentenceZh, given, givenZh, task, cause }
 * @returns {Promise<string[]|null>}
 */
export function teacherNote (q) {
  const k = noteKey(q)
  if (memory.has(k)) return Promise.resolve(memory.get(k))
  if (pending.has(k)) return pending.get(k)
  const p = (async () => {
    try {
      const saved = await idbGet(STORE.META, k)
      if (Array.isArray(saved) && saved.length) { memory.set(k, saved); return saved }
    } catch { /* no store: ask */ }
    const key = String(keyProvider() || '').trim()
    if (!key) return null
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = setTimeout(() => ctl?.abort(), TIMEOUT_MS)
    try {
      const lines = acceptNote(await explainMiss({ ...q, key, signal: ctl?.signal }))
      if (!lines) return null
      memory.set(k, lines)
      idbPut(STORE.META, lines, k)
      return lines
    } catch { return null } finally { clearTimeout(timer) }
  })().finally(() => pending.delete(k))
  pending.set(k, p)
  return p
}
