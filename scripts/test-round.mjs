/**
 * v9 — points and rounds (lib/round.js): they add up over days off and months off, a paper closes a round without
 * giving its own answers to the next, and two devices agree.
 *
 *   node scripts/test-round.mjs
 */
import assert from 'node:assert/strict'
import {
  ROUND_GOAL, CARRY_MAX, HISTORY_DAYS, pointsOf, papersOf, lastRound, daysWith, roundPoints, roundState, needsAnchor, anchorRow, carryOf,
  paperRow, mergeRounds, historyFrom
} from '../src/lib/round.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }
/** A day's row: words right, lessons right, listening and texts right. */
const row = (day, words = 0, lessons = 0, other = 0) => ({ day, correct_count: words, total_count: words * 2, grammar_correct: lessons, article_correct: other })
const at = (y, m, d, h = 20, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s).getTime()
const state = (rounds, rows, today = { day: '2099-01-01' }) => roundState({ rounds, days: daysWith(rows, today) })
const result = { pct: 80, sections: { words: [15, 18] }, causes: { spelling: 2 } }

/* ---- a point is a right answer ---- */
eq([pointsOf(row('d', 30, 8, 12)), pointsOf(null), pointsOf({}), pointsOf({ correct_count: '7', grammar_correct: null, article_correct: -3 })], [50, 0, 0, 7], 'words, lessons, and the rest')

/* ---- the first round ---- */
{
  ok(needsAnchor([]) && needsAnchor(undefined) && !needsAnchor([anchorRow('2026-12-28', 31)]), 'an anchor is written once')
  eq(anchorRow('2026-12-28', 31), { id: '2026-12-28T000000', n: 0, day: '2026-12-28', p0: 31, carry: 0 }, 'it says where v9 began')
  const rounds = [anchorRow('2026-12-28', 31)]
  const before = Array.from({ length: 20 }, (_, i) => row(`2026-12-${String(i + 1).padStart(2, '0')}`, 40))
  eq(state(rounds, [...before, row('2026-12-28', 31)]).points, 0, 'the days of v8, and the morning of the update, are not in it')
  eq(state(rounds, [...before, row('2026-12-28', 31, 5, 4)]).points, 9, 'what came after it on that day is')
  const s = state(rounds, before)
  ok(s.n === 1 && s.points === 0 && s.left === ROUND_GOAL && !s.ready && s.last === null, 'round 1, at zero; the anchor is not a paper')
  eq([state([], before).points, state(undefined, before).n], [0, 1], 'before the settings are read: round 1, at zero')
}

/* ---- three days on, five off, three on ---- */
{
  const rounds = [anchorRow('2026-12-28', 0)]
  const on = [row('2026-12-28', 40, 9, 11), row('2026-12-29', 35, 0, 10), row('2026-12-30', 45, 8, 7)]
  eq(state(rounds, on).points, 165, 'three days')
  eq(state(rounds, [...on, { day: '2027-01-02', seconds: 0 }]).points, 165, 'five days off take nothing away')
  const back = [...on, row('2027-01-05', 40, 9, 11), row('2027-01-06', 30, 0, 2)]
  const s = state(rounds, back, row('2027-01-06', 31, 0, 4))
  eq([s.points, s.left, s.ready], [165 + 60 + 35, 0, true], 'and it goes on where it was; today\'s row in memory is ahead of the one read')
  // four months off: the days are still read, however old
  const later = new Date(2027, 4, 20).getTime()
  eq(historyFrom(rounds, later), '2026-12-28', 'the rows are read back to where the round began …')
  eq(historyFrom([anchorRow('2027-05-01', 0)], later), '2027-01-20', '… and never less than four months (統計)')
  ok(HISTORY_DAYS === 120 && historyFrom([], later) === '2027-01-20', 'no round yet')
  eq(state(rounds, [...on, row('2027-05-20', 10)]).points, 175, 'four months later the points are there')
}

/* ---- the paper ---- */
{
  let rounds = [anchorRow('2026-12-28', 0)]
  const days = [row('2026-12-28', 60, 9, 11), row('2026-12-29', 60, 8, 12), row('2026-12-30', 60, 0, 10), row('2026-12-31', 50, 9, 6)]
  const open = state(rounds, days)
  eq([open.points, open.ready, open.left], [295, true, 0], 'ready')
  // the paper: 24 of 30 right, so the day's row has 24 more points when it ends
  const after = [...days.slice(0, 3), row('2026-12-31', 74, 9, 6)]
  const done = paperRow({ n: open.n, opened: state(rounds, after).points - 24, p0: 89, result, ms: 700_123.4, now: at(2026, 12, 31, 21, 5, 9) })
  eq([done.id, done.n, done.day, done.goal, done.p0, done.carry, done.pct, done.ms], ['2026-12-31T210509', 1, '2026-12-31', 250, 89, 45, 80, 700123], 'its row')
  eq([done.s, done.c], [result.sections, result.causes], 'with the parts and the causes')
  rounds = mergeRounds(rounds, [done])
  const next = state(rounds, after)
  eq([next.n, next.points, next.ready, next.last.pct], [2, 45, false, 80], 'round 2 starts with the 45 beyond the goal, without the paper\'s own 24')
  eq(state(rounds, [...days.slice(0, 3), row('2026-12-31', 80, 9, 6)]).points, 51, 'more practice that evening belongs to round 2')
  eq(state(rounds, [...after, row('2027-01-01', 30)]).points, 75, 'and so do the days after it')
  eq([carryOf(249), carryOf(250), carryOf(251), carryOf(900), carryOf(undefined)], [0, 0, 1, CARRY_MAX, 0], 'at most 100 are carried over')
  eq(roundPoints(null, daysWith(days, null)), 0, 'nothing to count from')
}

/* ---- two devices ---- */
{
  const start = [anchorRow('2026-12-28', 0)]
  const paper = (n, h, d = 31) => paperRow({ n, opened: 260, p0: 40, result, now: at(2026, 12, d, h) })
  // a paper finished offline on the phone; meanwhile the tablet saved its settings
  const phone = mergeRounds(start, [paper(1, 20)])
  eq(mergeRounds(start, phone).length, 2, 'the paper only the phone has is kept when it is online again')
  eq(mergeRounds(phone, start), phone, '… and reaches the tablet')
  // both devices finished the paper of round 1 before they saw each other's
  const both = mergeRounds([...start, paper(1, 20)], [...start, paper(1, 9)])
  eq(papersOf(both).length, 2, 'two papers of one round: both are kept')
  const s = roundState({ rounds: both, days: daysWith([row('2026-12-31', 55)], null) })
  ok(s.n === 2 && s.last.id === '2026-12-31T200000' && s.points === 10 + 15, 'the round is closed once, counted from the later one')
  // an anchor written late (a tablet that had not seen the first) does not start the round again
  const late = mergeRounds([anchorRow('2026-12-28', 0)], [anchorRow('2027-01-03', 25)])
  eq(lastRound(late).id, '2026-12-28T000000', 'of two anchors the earlier one counts')
  eq(state(late, [row('2026-12-30', 50), row('2027-01-03', 40)]).points, 90, 'so nothing of the round is lost')
  ok(lastRound([...late, paper(1, 20)]).n === 1 && lastRound([]) === null && lastRound('x') === null, 'a paper before any anchor')
  // the same row on both sides: the server's
  const mine = { ...paper(1, 20), pct: 10 }
  eq(papersOf(mergeRounds([...start, paper(1, 20)], [mine]))[0].pct, 80, 'the server\'s copy of a row wins')
  const many = Array.from({ length: 130 }, (_, i) => ({ ...paper(i + 1, 1), id: `20${String(27 + Math.floor(i / 12)).padStart(2, '0')}-${String(i % 12 + 1).padStart(2, '0')}-01T010000` }))
  const kept = mergeRounds(many, start)
  ok(kept.length === 100 && kept.at(-1).n === 130 && roundState({ rounds: kept, days: new Map() }).n === 131, 'the oldest go, the count goes on')
  eq(mergeRounds(undefined, null), [], 'nothing on either side')
  eq(mergeRounds([null, { id: 'x' }], [{ day: 'y' }]), [], 'what is not a row is dropped')
}

/* ---- one day read twice ---- */
{
  const days = daysWith([row('2026-12-30', 20), row('2026-12-31', 44)], row('2026-12-31', 12))
  eq(pointsOf(days.get('2026-12-31')), 44, 'offline, the row in memory knows less than the one read before')
  eq(pointsOf(daysWith([row('2026-12-31', 44)], row('2026-12-31', 45)).get('2026-12-31')), 45, 'online, more')
  eq(daysWith(null, null).size + daysWith([{ day: null }], undefined).size, 0, 'nothing')
  eq([...daysWith([{ day: '2026-12-30T00:00:00+00:00', correct_count: 3 }], null).keys()], ['2026-12-30'], 'a date as the database may send it')
}

console.log(`round: ${n} checks ok`)
