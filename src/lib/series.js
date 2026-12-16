/**
 * v7.4.0 — 影集 and 每週一歌: which episode is the day's, what an episode says and in whose voice, how a
 * sitting is scored, which song is this week's. Pure — the views and the session store own the storage
 * (device-local, per learner, like the stories' log) and the playing.
 *
 * Episodes are watched in order, one a class day: the day's episode is the first one without stars, and
 * it stays the day's (session.fixSeries) once its period has been opened, so that finishing it does not
 * put the next one in its place the same day. v8.0: and at most one NEW episode a calendar day, however it
 * is opened (canStartNew).
 */
import { scoped } from './userScope.js'

/** Where this device keeps a learner's episodes ({ [id]: { stars, at, opens } }) and songs ({ [id]: { quiz, at } }). */
export const seriesKey = uid => scoped('ngsl.series', uid)
export const songsKey = uid => scoped('ngsl.songs', uid)

export function readLog (key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {} } catch { return {} }
}
export function writeLog (key, log) {
  try { localStorage.setItem(key, JSON.stringify(log)) } catch { /* private mode: the sitting still counts for the day */ }
}

/** The first episode (in order) that has no stars yet; null when all of them have. */
export function nextEpisode (index, log = {}) {
  return (index || []).find(e => !(log?.[e.id]?.stars >= 1)) || null
}

/** The episode after `id` in the order of the series, or null (the end of what is written so far). */
export function episodeAfter (index, id) {
  const i = (index || []).findIndex(e => e.id === id)
  return i >= 0 ? index[i + 1] || null : null
}

/** Opened once more. Returns a new log. */
export function logOpen (log, id) {
  const e = log?.[id] || {}
  return { ...(log || {}), [id]: { ...e, opens: (e.opens || 0) + 1 } }
}

/**
 * Finished on `day` with `stars`: the best stars are kept, the day is the latest. Returns a new log.
 * v8.0: `first` is the day it was first finished — the day it was a NEW episode (an entry from before v8.0
 * has none: a replay of it takes the day it was last finished before, the best that is known).
 */
export function logFinish (log, id, day, stars) {
  const e = log?.[id] || {}
  const first = e.first || (e.stars >= 1 ? (e.at || '') : day)
  return { ...(log || {}), [id]: { ...e, stars: Math.max(e.stars || 0, stars), at: day, first, opens: Math.max(1, e.opens || 0) } }
}

/**
 * v8.0 — one NEW episode a calendar day, strictly (weekends too): a new episode (one never finished before)
 * may be begun only if none was finished for the first time on `day` (YYYY-MM-DD, local). Old ones can be
 * watched again at any time. (An entry from before v8.0 counts by the day it was last finished.)
 */
export function newFinishedOn (log, day) {
  return Object.values(log || {}).some(e => e?.stars >= 1 && (e.first || e.at) === day)
}
export function canStartNew (log, day) { return !newFinishedOn(log, day) }

/** Stars for a sitting, as the stories give them: all right 3, at least three of five 2, otherwise 1. */
export function starsFor (right, total = 5) {
  if (total > 0 && right >= total) return 3
  if (right >= Math.ceil(total * 0.6)) return 2
  return 1
}

/** Every line of an episode in order, with the page it is on. */
export function linesOf (ep) {
  return (ep?.pages || []).flatMap((p, page) => (p.lines || []).map((l, i) => ({ ...l, page, i })))
}

/** Who speaks in an episode, in the order they first speak. */
export function speakersOf (ep) {
  return [...new Set(linesOf(ep).map(l => l.who))]
}

/** A speaker's recorded voice (data/series.js CAST); an unknown name is the first voice. */
export const voiceOf = (cast, who) => cast?.[who]?.voice || 'normal'

/**
 * The line of the dialogue a saying came from: the first that has it as written (`form`, when the dialogue
 * inflects it — "made it" for make it), letter case aside. null if none (the test makes sure there is one).
 */
export function sourceLine (ep, phrase) {
  const want = String(phrase?.form || phrase?.en || '').toLowerCase()
  if (!want) return null
  return linesOf(ep).find(l => String(l.en).toLowerCase().includes(want)) || null
}

/** A reply item of an episode in the shape of data/part2.js (for lib/part2.js layoutPart2). */
export const replyItem = (ep, k) => ({ id: `${ep.id}-r${k + 1}`, ...ep.replies[k] })

/**
 * Everything the episode screen can play, in the order it plays it: the lines in their speakers' voices
 * (the listening stage and the script), then the sayings and their examples, the reply questions in the
 * first voice and the responses in the second. Items for lib/tts.js prefetch: { text, voice }.
 */
export function episodeAudio (ep, cast) {
  if (!ep) return { lines: [], rest: [] }
  const lines = linesOf(ep).map(l => ({ text: l.en, voice: voiceOf(cast, l.who) }))
  const rest = []
  for (const p of ep.phrases || []) rest.push({ text: p.en, voice: 'normal' }, { text: p.ex, voice: 'normal' })
  for (const r of ep.replies || []) {
    rest.push({ text: r.q, voice: 'normal' })
    for (const o of [r.right, ...(r.wrong || [])]) if (o?.[0]) rest.push({ text: o[0], voice: 'second' })
  }
  return { lines, rest }
}

/* ---------------- 每週一歌 ---------------- */

/**
 * This week's song: the newest whose Monday (`week`, YYYY-MM-DD) is not after `day`. Before the first one
 * starts, the first one; after the last, the last stays.
 */
export function songOfWeek (songs, day) {
  const list = [...(songs || [])].sort((a, b) => a.week.localeCompare(b.week))
  if (!list.length) return null
  return list.filter(s => s.week <= day).at(-1) || list[0]
}

/** The songs whose week has passed (not this week's), newest first. */
export function earlierSongs (songs, day) {
  const now = songOfWeek(songs, day)
  return [...(songs || [])].filter(s => s !== now && s.week <= day).sort((a, b) => b.week.localeCompare(a.week))
}

/** May this song be opened on `day`? This week's and the earlier ones — not a song whose week is still to come. */
export function songOpen (songs, id, day) {
  const s = (songs || []).find(x => x.id === id)
  return !!s && (s === songOfWeek(songs, day) || s.week <= day)
}

/**
 * v7.4.0 — where a question's right answer is placed (0, 1, 2). A seeded shuffle of the options left the right
 * one in the same place too often (one song had all three answers first; replies were third in 17 of 32).
 * Each set of three questions takes a seeded permutation of the three places, so every place is used once per
 * set and the order differs from set to set.
 *
 * @param {number} seed   one number per set of questions (an episode, a song)
 * @param {number} k      the question's index in the set
 * @returns {number}
 */
export function answerSlot (seed, k) {
  const perm = [0, 1, 2]
  let s = (Math.imul((Number(seed) | 0) ^ 0x5bd1e995, 2654435761) >>> 0) || 1
  for (let i = 2; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const j = s % (i + 1); [perm[i], perm[j]] = [perm[j], perm[i]] }
  return perm[((k % 3) + 3) % 3]
}

/** `order` (indices into the options) with the option `answer` moved to place `slot`; the others keep their order. */
export function withAnswerAt (order, answer, slot) {
  const rest = order.filter(i => i !== answer)
  rest.splice(Math.max(0, Math.min(slot, rest.length)), 0, answer)
  return rest
}
