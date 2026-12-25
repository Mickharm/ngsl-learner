/** What 學習數據 draws, and how far a word has come (src/lib/statsView.js). */
import { daySeries, totals, changeAt, accuracyLine, paperList, shortDate, WINDOW, kindOf, reachedOf, REACHED, WORD_KINDS } from '../src/lib/statsView.js'
import { V2_BASE, LADDER, LADDER_TOP } from '../src/lib/wordsrs.js'
import { daysWith } from '../src/lib/round.js'

let fails = 0; let n = 0
const eq = (a, b, msg) => { n++; const x = JSON.stringify(a); const y = JSON.stringify(b); if (x !== y) { fails++; console.log(`FAIL ${msg}: ${x} — expected ${y}`) } }

const row = (day, c, t, extra = {}) => ({ day, correct_count: c, total_count: t, grammar_correct: 0, grammar_total: 0, article_correct: 0, article_total: 0, seconds: 600, ...extra })
const days = daysWith([row('2026-12-20', 30, 50), row('2026-12-22', 20, 25, { grammar_correct: 5, grammar_total: 5 }), row('2026-12-23', 0, 0, { seconds: 300 })], row('2026-12-25', 8, 10, { article_correct: 2, article_total: 5 }))
const s = daySeries(days, '2026-12-25')
eq([s.length, s[0].day, s.at(-1).day, s.at(-1).date, s.at(-1).weekday], [WINDOW, '2026-11-21', '2026-12-25', '12/25', '五'], 'five weeks up to today')
eq([s.at(-1).points, s.at(-1).asked, s.at(-1).share], [10, 15, 10 / 15], 'every kind of answer of a day')
eq([s.at(-4).points, s.at(-4).share], [25, 25 / 30], 'lessons count')
eq([s.at(-3).share, s.at(-3).practised, s.at(-3).minutes], [null, true, 5], 'a day with nothing answered has no share, but was practised')
eq([s.at(-2).practised, s.at(-2).share, s.at(-2).points], [false, null, 0], 'a day off')
eq(totals(s), { days: 4, points: 65, minutes: 35, share: 65 / 95 }, 'what it adds up to')
eq(totals(daySeries(new Map(), '2026-12-25')), { days: 0, points: 0, minutes: 0, share: null }, 'nothing yet')
eq(daySeries(new Map(), '2026-03-02', 3).map(d => d.day), ['2026-02-28', '2026-03-01', '2026-03-02'], 'over the end of a month')

const anchor = day => [{ id: `${day}T000000`, n: 0, day, p0: 0, carry: 0 }]
eq(s[changeAt(s, anchor('2026-12-22'))]?.day, '2026-12-22', 'the day the counting changed')
eq(changeAt(s, anchor('2026-12-20')), -1, 'nothing before it: no mark')
eq(changeAt(s, anchor('2026-10-01')), -1, 'longer ago than the chart goes back')
eq([changeAt(s, []), changeAt(s, undefined)], [-1, -1], 'no rounds')

const line = accuracyLine(s)
eq(line.at.map(p => s[p.i].day), ['2026-12-20', '2026-12-22', '2026-12-25'], 'the line goes through the days with answers')
eq([line.at[0].y, Math.round(line.last.y)], [40, 33], 'higher is better')
eq(accuracyLine(daySeries(new Map(), '2026-12-25')), null, 'no line without two days')

const papers = paperList(
  [{ week: '2026-12-14', day: '2026-12-20', pct: 45 }, { week: '2026-12-07', pct: 62, monthly: true }, { week: '2026-12-21' }, null],
  [...anchor('2026-12-26'), { id: '2027-01-08T201500', n: 1, day: '2027-01-08', pct: 77, s: { words: [14, 18], lessons: [6, 8], listen: [3, 4] } }]
)
eq(papers.map(p => `${p.date} ${p.name} ${p.pct}`), ['12/7 月考 62', '12/20 週考 45', '1/8 第 1 輪 77'], 'the old ones under their own name, in the order of time; an anchor is no paper')
eq(papers.map(p => p.kept), ['', '', '18 個字裡記住 14 個'], 'what was kept')
eq(paperList(undefined, undefined), [], 'no papers')
eq([shortDate('2026-12-05'), shortDate('2027-01-10')], ['12/5', '1/10'], 'dates')

// a rung is the step asked next; the learner is told the last one passed
const card = level => ({ state: 'review', stepIndex: V2_BASE + level })
eq(LADDER.map(l => reachedOf(card(l.level))), ['還不熟', '認得', '聽得懂', '選得出', '拼得出'], 'how far a word has come')
eq([REACHED.length, reachedOf(card(LADDER.findIndex(l => l.key === 'spell') + 1))], [LADDER.length, '拼得出'], 'one past the spelling rung has been spelled')
eq([undefined, { state: 'new', stepIndex: 0 }, card(0), card(LADDER_TOP - 1), card(LADDER_TOP)].map(kindOf), ['left', 'left', 'know', 'know', 'can'], 'the three heaps')
eq(WORD_KINDS.map(k => k.key), ['can', 'know', 'left'], 'each of them has a name')

console.log(`${n - fails} ok, ${fails} failed`)
process.exit(fails ? 1 : 0)
