/**
 * v9 — two copies of a learner's settings into one. Pure (stores/settings.js keeps the copies).
 *
 * Until v8 the settings were a page of switches, and a save that failed cost a switch. Now they carry the rounds,
 * the turns and the listening level, so nothing in them may be lost or moved back: not by a save that failed, not
 * by a second device, not by a tab still running v8, which writes its own old copy of the whole row.
 *
 *   rounds, exams   by id / by week: a paper only one copy has is kept
 *   turns           the larger number
 *   listen          the copy changed last; clips heard: both lists together
 *   news            the larger number: what has been read on one device is read
 *   the rest        the server's, except what was changed here and has not been saved yet — and a key the
 *                   server's copy does not have at all is taken from here rather than dropped
 *
 * `wipedAt`: the moment the learner cleared their progress. Merging would bring the old papers straight back from
 * the other copy, so of two copies that disagree about it, the later one is right about all four.
 */
import { mergeRounds } from './round.js'
import { mergeExams } from './exam.js'

const num = v => Number(v) || 0

export const BLANK_LISTEN = Object.freeze({ lv: 1, at: 0, log: [], seen: {} })

export function mergeTurns (a, b) {
  const out = {}
  for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) out[k] = Math.max(num(a?.[k]), num(b?.[k]))
  return out
}

/** `at`: when it last changed; the server's copy wins a tie. `seen`: { clipId: the day it was last heard }. */
export function mergeListen (server, local) {
  if (!server || !local) return server || local || { ...BLANK_LISTEN }
  const seen = { ...local.seen }
  for (const [id, day] of Object.entries(server.seen || {})) seen[id] = Math.max(num(seen[id]), num(day))
  return { ...(num(local.at) > num(server.at) ? local : server), seen }
}

/** The same value, whatever order the keys are in (the database keeps them in its own). */
export function same (a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const k of keys) if (!same(a[k], b[k])) return false
  return true
}

/**
 * @param {object|null} server    the row's payload (null: the learner has no row yet)
 * @param {object|null} local     this device's copy, of the same learner
 * @param {Iterable<string>} [unsaved]  the keys changed here since the last save that went through
 * @returns {{ value:object, ahead:boolean }}  `ahead`: there is something in it the server does not have
 */
export function mergeSettings (server, local, unsaved = []) {
  const theirs = server || {}
  const mine = local || {}
  const value = { ...mine, ...theirs }
  for (const k of unsaved) if (k in mine) value[k] = mine[k]

  const wiped = num(theirs.wipedAt) - num(mine.wipedAt)
  const only = wiped > 0 ? theirs : wiped < 0 ? mine : null
  value.wipedAt = Math.max(num(theirs.wipedAt), num(mine.wipedAt))
  value.rounds = only ? only.rounds || [] : mergeRounds(theirs.rounds, mine.rounds)
  value.exams = only ? only.exams || [] : mergeExams(theirs.exams, mine.exams)
  value.turns = mergeTurns(only ? only.turns : theirs.turns, only ? null : mine.turns)
  value.listen = only ? only.listen || { ...BLANK_LISTEN } : mergeListen(theirs.listen, mine.listen)
  if (theirs.news || mine.news) value.news = Math.max(num(theirs.news), num(mine.news))
  return { value, ahead: !same(value, theirs) }
}
