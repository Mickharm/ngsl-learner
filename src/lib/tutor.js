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
 *
 * v7.3 — not every miss is asked about (tutorTriage). A wrong idea is put
 * right on the spot: the wrong meaning taken with confidence, the wrong part
 * of speech or form, one word taken for another, the same word missed again.
 * A slip of spelling, a word not caught by ear, 不知道, a guess, the first
 * miss of a new word: the sheet's own explanation is the answer to those, and
 * what they need is another meeting with the word — they are logged, and the
 * next content update is written from them. The teacher is still one tap
 * away (問老師). The note is kept under the sentence it was written for, and
 * the request says how often the word has been missed and as what.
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

/** A word missed this often inside the window is being missed AGAIN. */
export const AGAIN_AT = 2
export const AGAIN_DAYS = 14

/**
 * Is this miss asked about at once, or only if the learner asks?
 *
 * @param {object} m
 * @param {string}  m.cause     lib/explain.js CAUSES key
 * @param {boolean} [m.unknown] 不知道 was tapped
 * @param {boolean} [m.guessed] a marked guess
 * @param {boolean} [m.hasOther] the answer given is another word the app knows
 * @param {number}  [m.recent]  misses of this word in the last AGAIN_DAYS days, this one included
 * @param {number}  [m.lapses]  the card's lapses
 * @param {boolean} [m.fresh]   the word's first graded answer
 * @returns {'now'|'ask'}
 */
export function tutorTriage ({ cause = '', unknown = false, guessed = false, hasOther = false, recent = 0, lapses = 0, fresh = false } = {}) {
  // the same word again: meeting it once more has not been enough
  if (recent >= AGAIN_AT || lapses >= 3) return 'now'
  // nothing was believed, so there is nothing to put right — only something to learn
  if (unknown || guessed || fresh) return 'ask'
  if (cause === 'family' || cause === 'form' || cause === 'meaning') return 'now'
  if (cause === 'lookalike') return hasOther ? 'now' : 'ask'
  return 'ask'   // spelling, listening, recall
}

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
