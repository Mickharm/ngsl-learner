/**
 * v9 — points and rounds. Pure.
 *
 * Until v8 a paper came every week, whatever had been practised, and the marks fell. Now a right answer is a
 * point, and the paper opens once a round has ROUND_GOAL of them: after four or five practice days in a row, or
 * after as many spread over two months. Nothing expires, and nothing is lost by staying away.
 *
 * It is all worked out from two synced things, so every device sees the same round:
 *
 *   daily_log         the right answers of each day (pointsOf)
 *   settings.rounds   one row per finished paper: the day it ended on, and that day's points at that moment (p0,
 *                     the paper's own answers included — they must not start the next round)
 *
 *   points = carry + the days after the last paper + what its own day has gained since
 *
 * A learner without a paper has an ANCHOR row (n: 0) instead, written on the first start of v9 (stores/session.js):
 * the days of v8 counted other things, so everybody's first round starts at zero.
 */

import { localDay } from './day.js'

export const ROUND_GOAL = 250
/** What was gained beyond the goal before the paper was opened goes into the next round, up to this. */
export const CARRY_MAX = 100
/** The day rows are read at least this far back (統計 shows them too); further if the last paper is older. */
export const HISTORY_DAYS = 120
/** Rows kept in the settings: some years of papers. */
const KEEP = 100

const num = v => Math.max(0, Number(v) || 0)
/** An id is the learner's local date and time, so the order of ids is the order of time — an anchor's too. */
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
const rowsOf = rounds => (Array.isArray(rounds) ? rounds : []).filter(r => r && r.id && r.day)

/** The points of a day: every right answer in its daily_log row. */
export function pointsOf (row) {
  return num(row?.correct_count) + num(row?.grammar_correct) + num(row?.article_correct)
}

/** The finished papers, oldest first. */
export const papersOf = rounds => rowsOf(rounds).filter(r => r.n >= 1).sort(byId)

/**
 * What the current round is counted from: the newest paper; with none, the anchor. Of two anchors the EARLIEST,
 * so that one written late (a device that had not seen the first) cannot start a running round again.
 */
export function lastRound (rounds) {
  return papersOf(rounds).at(-1) || rowsOf(rounds).filter(r => !(r.n >= 1)).sort(byId)[0] || null
}

/**
 * The day rows with today's on top of them. A device that is offline knows only part of today, so of two rows of
 * one day the one with more points counts: a day's counts only ever grow.
 */
export function daysWith (history, today) {
  const by = new Map()
  for (const d of [...(history || []), today]) {
    const day = d?.day && String(d.day).slice(0, 10)
    if (day && (!by.has(day) || pointsOf(d) >= pointsOf(by.get(day)))) by.set(day, d)
  }
  return by
}

/** @param {Map<string, object>} days  daysWith() */
export function roundPoints (last, days) {
  if (!last) return 0
  let sum = num(last.carry)
  for (const [day, row] of days) {
    if (day > last.day) sum += pointsOf(row)
    else if (day === last.day) sum += Math.max(0, pointsOf(row) - num(last.p0))
  }
  return sum
}

/**
 * Where the learner stands. Without an anchor it is round 1 at 0.
 * @returns {{ n:number, points:number, goal:number, left:number, ready:boolean, last:object|null }}
 */
export function roundState ({ rounds, days, goal = ROUND_GOAL }) {
  const papers = papersOf(rounds)
  const points = roundPoints(lastRound(rounds), days)
  return {
    // (two devices may each have finished the same round's paper: both count as that one)
    n: papers.reduce((n, r) => Math.max(n, r.n), 0) + 1,
    points,
    goal,
    left: Math.max(0, goal - points),
    ready: points >= goal,
    last: papers.at(-1) || null
  }
}

export const needsAnchor = rounds => rowsOf(rounds).length === 0
export const anchorRow = (day, points) => ({ id: `${day}T000000`, n: 0, day, p0: num(points), carry: 0 })

export const carryOf = (opened, goal = ROUND_GOAL) => Math.min(CARRY_MAX, Math.max(0, num(opened) - goal))

/**
 * The row of a finished paper.
 *
 * @param {object} a
 * @param {number} a.n        the round it closes
 * @param {number} a.opened   the round's points when the paper was opened (without the paper's own answers)
 * @param {number} a.p0       today's points now
 * @param {{ pct:number, sections:object, causes:object }} a.result  lib/paper.js scorePaper()
 * @param {number} a.ms       time spent on it, in milliseconds
 */
export function paperRow ({ n, opened, p0, result, ms = 0, now = Date.now(), goal = ROUND_GOAL }) {
  const d = new Date(now)
  const day = localDay(now)
  const time = [d.getHours(), d.getMinutes(), d.getSeconds()].map(v => String(v).padStart(2, '0')).join('')
  return {
    id: `${day}T${time}`,
    n, day, at: now, goal, p0: num(p0), carry: carryOf(opened, goal),
    pct: result.pct, s: result.sections, c: result.causes, ms: Math.max(0, Math.round(ms))
  }
}

/**
 * Two copies of the rows, one row per id. The server's copy of a row wins; a row only this device has (a paper
 * finished offline) is kept. The oldest go when there are very many — never the one the round is counted from.
 */
export function mergeRounds (server, local) {
  const by = new Map()
  for (const r of [...rowsOf(local), ...rowsOf(server)]) by.set(r.id, r)
  return [...by.values()].sort(byId).slice(-KEEP)
}

/** The first day whose row is needed for the current round. */
export function historyFrom (rounds, now = Date.now(), days = HISTORY_DAYS) {
  const d = new Date(now)
  d.setDate(d.getDate() - days)
  const since = localDay(d.getTime())
  const last = lastRound(rounds)
  return last && last.day < since ? last.day : since
}
