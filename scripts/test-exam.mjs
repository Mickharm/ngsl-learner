/**
 * The marks of a paper, and the weekly results of v7 and v8, which stay in 統計 (lib/exam.js). The papers of v9 are
 * in test-paper.mjs and test-round.mjs.
 *
 *   node scripts/test-exam.mjs
 */
import assert from 'node:assert/strict'
import { mergeExams, GRADES, gradeOf, keptLine, comparison } from '../src/lib/exam.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }

ok(gradeOf(95).seal === '優' && gradeOf(80).seal === '良' && gradeOf(62).seal === '可' && gradeOf(30).seal === '閱', 'four seals, the last without a verdict')
ok([90, 75, 60, 0].every((p, i) => gradeOf(p) === GRADES[i]) && [100, 89, 74, 59].every((p, i) => gradeOf(p) === GRADES[i]), 'each from its own mark up')
ok(gradeOf(-1) === GRADES[3] && gradeOf(undefined) === GRADES[3], 'whatever is handed in')

// what the result says
ok(keptLine({ words: [14, 18], lessons: [6, 8], listen: [3, 4] }) === '18 個字裡記住 14 個', 'the words lead')
ok(keptLine({ words: [18, 18] }) === '18 個字都記住了' && keptLine({ words: [0, 18] }) === '這 18 個字會再回來', 'all of them; none of them')
ok(keptLine({ lessons: [5, 8], listen: [2, 4] }) === '12 題裡答對 7 題' && keptLine() === '0 題裡答對 0 題', 'a paper without words')
ok(comparison(77, 68) === '比上一次多 9 分' && comparison(70, 70) === '和上一次一樣' && comparison(70, 73) === '和上一次差不多', 'beside the last paper: more, the same, one question less')
ok(comparison(60, 77) === '' && comparison(60, null) === '' && comparison(60, undefined) === '', 'a mark that fell is not mentioned, and the first paper has nothing beside it')

const week = i => new Date(Date.UTC(2026, 0, 5 + i * 7)).toISOString().slice(0, 10)
const merged = mergeExams([{ week: '2026-11-30', pct: 70 }], [{ week: '2026-12-07', pct: 82 }])
ok(merged.map(e => e.week).join() === '2026-11-30,2026-12-07', 'a result only one copy has is kept, in order')
ok(mergeExams([{ week: '2026-12-07', pct: 90 }], [{ week: '2026-12-07', pct: 82 }])[0].pct === 90, 'the same week on both: the server\'s row')
ok(mergeExams(undefined, null).length === 0 && mergeExams([null, {}], [{ pct: 4 }]).length === 0, 'nothing on either side; what is not a row')
const many = mergeExams(Array.from({ length: 70 }, (_, i) => ({ week: week(i), pct: 50 })))
ok(many.length === 60 && many[59].week === week(69), 'sixty weeks are kept, the oldest dropped')

console.log(`exam: ${n} checks ok`)
