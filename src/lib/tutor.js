/**
 * The teacher's note on a miss (v7): three lines that only a reader of the
 * sentence can write, kept on the device.
 *
 * v9: written when the learner asks for them (問老師, in the full explanation)
 * and never by themselves. A miss is answered by one line and one example
 * (lib/followup.js); a note already on the device is shown without asking.
 *
 * Nothing here can fail loudly: no key, no network, a slow or odd answer all
 * come back as "no note", and the explanation is complete without it.
 *
 * The note is kept under the sentence it was written for, and the request says
 * how often the word has been missed and as what (v7.3).
 */
import { explainMiss } from './gemini.js'
import { idbGet, idbPut, STORE } from './idb.js'
import { isHant } from './hant.js'

let keyProvider = () => ''
export function setTutorKey (fn) { keyProvider = fn }

const memory = new Map()
const pending = new Map()
const TIMEOUT_MS = 6000

/**
 * A stable name for "this word, missed this way, in this sentence". v7.3: the
 * sentence is part of the name — a word now meets several sentences, and a
 * note about one of them read wrongly under another; so is "again", because
 * the request for a repeated miss carries its history and gets another answer.
 */
export function noteKey ({ wordId, kind = '', given = '', sent = '', again = false }) {
  return `why2:${wordId}:${kind}:${String(given).toLowerCase().slice(0, 40)}:${sent || ''}:${again ? 'r' : ''}`
}

/** Missed this often in two weeks, a word is being missed AGAIN. */
export const AGAIN_AT = 2

/** One line for the request: how often, and as what. '' for a first miss. */
export function missHistory ({ recent = 0, before = [], given = '' } = {}) {
  if (recent < AGAIN_AT) return ''
  const others = [...new Set((before || []).map(g => String(g || '').trim()).filter(g => g && g.toLowerCase() !== String(given || '').toLowerCase()))].slice(0, 3)
  return `這個字最近兩週已經錯 ${recent} 次${others.length ? `，之前答成：${others.join('、')}` : ''}。`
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
 * @param {object} q  { wordId, kind, headword, pos, zh, sentence, sentenceZh, given, givenZh, task, cause, sent, again, history }
 * @param {{ savedOnly?: boolean }} [o]  `savedOnly`: a note already on this device, or null — nothing is asked
 * @returns {Promise<string[]|null>}
 */
export function teacherNote (q, { savedOnly = false } = {}) {
  const k = noteKey(q)
  if (memory.has(k)) return Promise.resolve(memory.get(k))
  if (pending.has(k)) return pending.get(k)
  const saved = async () => {
    try {
      const lines = await idbGet(STORE.META, k)
      if (Array.isArray(lines) && lines.length) { memory.set(k, lines); return lines }
    } catch { /* no store */ }
    return null
  }
  if (savedOnly) return saved()
  const p = (async () => {
    const had = await saved()
    if (had) return had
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
