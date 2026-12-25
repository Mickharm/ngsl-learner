/**
 * What 學習數據 draws (views/StatsView.vue), and what the learner is told about a word there, in 我的 and in 單字庫.
 * Pure.
 */
import { pointsOf, papersOf } from './round.js'
import { localDay, practised } from './day.js'
import { keptLine } from './exam.js'
import { STATE } from './srs.js'
import { ladderOf, LADDER_TOP } from './wordsrs.js'

const num = v => Math.max(0, Number(v) || 0)
const WEEKDAY = '日一二三四五六'
/** 2026-12-05 → 12/5 */
export const shortDate = day => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`

/** Five weeks: wide enough on a phone for a finger to find a day. */
export const WINDOW = 35

/**
 * The last days up to today, oldest first, days without practice included.
 *
 * `points` is the day's number the learner knows from the end of the day (lib/round.js pointsOf); `share` is that out
 * of everything answered, null where nothing was. Earlier days are shown as they were counted then (changeAt).
 *
 * @param {Map<string, object>} days  lib/round.js daysWith()
 */
export function daySeries (days, today, n = WINDOW) {
  const [y, m, d] = today.split('-').map(Number)
  return Array.from({ length: n }, (_, k) => {
    const at = new Date(y, m - 1, d - (n - 1 - k))
    const day = localDay(at.getTime())
    const row = days.get(day)
    const points = pointsOf(row)
    const asked = num(row?.total_count) + num(row?.grammar_total) + num(row?.article_total)
    return {
      day, date: shortDate(day), weekday: WEEKDAY[at.getDay()], points, asked,
      share: asked ? Math.min(1, points / asked) : null,
      seconds: num(row?.seconds), minutes: Math.round(num(row?.seconds) / 60), practised: practised(row)
    }
  })
}

/** The window as one line: what it adds up to. `share`: null when nothing was answered. */
export function totals (series) {
  const sum = k => series.reduce((a, d) => a + d[k], 0)
  const asked = sum('asked')
  return { days: series.filter(d => d.practised).length, points: sum('points'), minutes: Math.round(sum('seconds') / 60), share: asked ? Math.min(1, sum('points') / asked) : null }
}

/**
 * Where the counting changed: until v8 a slow right answer went down as a wrong one, since the learner's first day
 * of v9 (the anchor of the rounds) it counts. The index of that day in the series; -1 when it is not in it, or when
 * there is nothing before it to compare with.
 */
export function changeAt (series, rounds) {
  const anchor = (rounds || []).filter(r => r?.n === 0 && r.day).map(r => r.day).sort()[0]
  const i = anchor ? series.findIndex(d => d.day === anchor) : -1
  return i > 0 && series.slice(0, i).some(d => d.share !== null) ? i : -1
}

/** The accuracy line in percent of the plot (y from the top), through the days that have one. */
export function accuracyLine (series) {
  const at = series.map((d, i) => ({ i, x: (i + 0.5) / series.length * 100, y: d.share === null ? null : (1 - d.share) * 100 })).filter(p => p.y !== null)
  if (at.length < 2) return null
  const line = at.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')
  return { at, line, area: `${line} L${at.at(-1).x.toFixed(2)},100 L${at[0].x.toFixed(2)},100 Z`, last: at.at(-1) }
}

/**
 * Every paper there is, oldest first: the weekly ones of v7 and v8 (settings.exams) under the name they had, then one
 * per round. They stand side by side and are not averaged: a weekly paper asked one rung above what had been learned.
 */
export function paperList (exams, rounds) {
  return [
    // (its week's Monday only for a row older than the `day` field)
    ...(exams || []).filter(e => e?.week && Number.isFinite(Number(e.pct))).map(e => ({ key: `w${e.week}`, day: String(e.day || e.week).slice(0, 10), name: e.monthly ? '月考' : '週考', pct: Number(e.pct), old: true, kept: '' })),
    ...papersOf(rounds).map(r => ({ key: r.id, day: r.day, name: `第 ${r.n} 輪`, pct: num(r.pct), old: false, kept: r.s?.words?.[1] ? keptLine(r.s) : '' }))
  ].map((p, i) => ({ ...p, i, date: shortDate(p.day) })).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.i - b.i))
}

/**
 * How far a word has come, by the last step it has PASSED. Its rung (lib/wordsrs.js ladderOf) is the step it is asked
 * next: a word on the spelling rung has been picked for a sentence and not spelled yet, one on the top rung has been
 * spelled. The lowest: just learned, or forgotten all the way down.
 */
export const REACHED = ['還不熟', '認得', '聽得懂', '選得出', '拼得出']
export const reachedOf = card => REACHED[ladderOf(card)]

/** The whole list in three heaps. The same names and the same count wherever they are shown. */
export const WORD_KINDS = [{ key: 'can', label: '拼得出' }, { key: 'know', label: '還在練' }, { key: 'left', label: '還沒學' }]
export const kindOf = card => (!card || card.state === STATE.NEW ? 'left' : ladderOf(card) >= LADDER_TOP ? 'can' : 'know')
