/**
 * v9.0 — the evidence (src/data/evidence.js) is held to the texts it points into: every story and episode is
 * covered, every index exists, where an explanation names a page or quotes a line, the evidence is that page and
 * that line, and the marked line is the one the question talks about. An edit that moves a line in a story or an
 * episode is stopped here before the app marks the wrong one. Whether a line really proves the answer is a reader's
 * job; this catches what can be counted.
 *
 *   node scripts/test-evidence.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import EVIDENCE from '../src/data/evidence.js'
import STORIES from '../src/data/stories.js'
import SERIES from '../src/data/series.js'
import { isHant } from '../src/lib/hant.js'
import { makeLookup, wordTokens } from '../src/lib/lexicon.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const CJK = /[㐀-鿿]/

/* ---- the marked line is the one the question talks about ----
 * An edit that moves a line leaves the numbers in evidence.js as they were. So the marked line has to have more words
 * in common with the question, its right answer and its explanation than any other line of the text. (Tried when it
 * was written: with each mark moved by one line, up and down, 322 of 330 were found.) Where another line has more of
 * the same words but does not say it, the marked one was chosen by reading; how that line begins is written here. */
const READ = {
  's01 find': '"No, I did not," she says.', 's05 question 2': 'The phone changed the words', 's08 find': 'Gate 31 was at the other end',
  's11 find': 'Unfortunately, she had never thought', 'd01 question 1': 'Wow. Did you apply', 'd02 question 3': 'It was this.',
  'd03 question 1': 'Oh, he\'s having dinner.', 'd07 question 1': 'Let me see. They all failed', 'd09 question 3': 'I slept for two.',
  'd16 question 1': 'Is it about the customer?', 'd17 question 3': 'Just a little, please.', 'd20 question 1': 'Eleven.',
  'd21 question 3': 'Sorry. I have to touch base',
  's27 question 2': '"Did I miss the decision?"', 's28 question 2': '"He didn\'t," said the woman.', 's30 question 3': '"Dear Mr. Hall,"',
  's31 find': 'Eddie looked behind him.', 's32 question 3': '"What an extraordinary table,"'
}
const lookup = makeLookup(JSON.parse(readFileSync(new URL('../src/data/words.base.json', import.meta.url), 'utf8')))
const LITTLE = new Set(`the a an is are was were be to of in on at for and or but he she it they you i his her their my your we us him them
  that this not do does did have has had with as from so`.split(/\s+/))
/** The words of an English text, whatever their form; the pairs of neighbouring characters of a Chinese one. */
const words = t => new Set(wordTokens(t).map(w => w.toLowerCase()).filter(w => !LITTLE.has(w)).map(w => lookup(w) || w))
const pairsOf = t => new Set(t.split(/[^㐀-鿿]+/).flatMap(r => [...r].slice(1).map((c, i) => r[i] + c)))
const common = (a, b) => [...a].filter(x => b.has(x)).length
let byWords = 0
function talkedAbout (tag, text, at, en, zh) {
  const lines = at.map(([p, l]) => text.pages[p].lines[l])
  if (READ[tag]) return ok(lines.some(l => l.en.startsWith(READ[tag])), `${tag}: marks the line that begins "${READ[tag]}" (now: ${lines.map(l => l.en).join(' / ')})`)
  const E = words(en); const Z = pairsOf(zh)
  const score = l => 2 * common(words(l.en), E) + common(pairsOf(l.zh), Z)
  const best = text.pages.flatMap(p => p.lines).reduce((a, b) => score(b) > score(a) ? b : a)
  ok(lines.some(l => score(l) === score(best)), `${tag}: marks "${lines[0].en}", but "${best.en}" has more words of the question. If the mark is right all the same, write in READ how its line begins`)
  byWords++
}

/* ---- nothing missing, nothing left over ---- */
ok(JSON.stringify(Object.keys(EVIDENCE)) === JSON.stringify(['stories', 'series']), 'two parts: stories and series')
const same = (part, list) => {
  const have = Object.keys(EVIDENCE[part]); const want = list.map(x => x.id)
  ok(want.every(id => have.includes(id)), `${part}: every one is covered (missing: ${want.filter(id => !have.includes(id)).join(', ') || 'none'})`)
  ok(have.every(id => want.includes(id)), `${part}: no id that does not exist (${have.filter(id => !want.includes(id)).join(', ') || 'none'})`)
}
same('stories', STORIES)
same('series', SERIES)

/* ---- pages an explanation names: 第一頁 … 第五頁, 最後一頁, 最後一句 ---- */
const DIGIT = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5 }
function namedPages (zh, text) {
  const out = new Set()
  for (const m of zh.matchAll(/第([一二三四五])(?:、([一二三四五]))?頁/g)) { out.add(DIGIT[m[1]] - 1); if (m[2]) out.add(DIGIT[m[2]] - 1) }
  if (/最後一頁|^最後一句/.test(zh)) out.add(text.pages.length - 1)
  return out
}
const flat = s => s.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim()

/** One question's entry: whole numbers that exist in the text. Returns its lines as [page, line] pairs. */
function pairs (tag, entry, text) {
  ok(Array.isArray(entry) && (entry.length === 2 || entry.length === 4) && entry.every(Number.isInteger), `${tag}: [page, line] or [page, line, page2, line2] (${JSON.stringify(entry)})`)
  const two = entry.length === 4 ? [entry.slice(0, 2), entry.slice(2)] : [entry]
  for (const [p, l] of two) ok(text.pages[p] && text.pages[p].lines[l], `${tag}: page ${p} line ${l} exists`)
  if (two.length === 2) ok(String(two[0]) !== String(two[1]), `${tag}: the second line is another one`)
  return two
}

let twoLines = 0; let named = 0; let quoted = 0
function quizOf (text, list) {
  ok(Array.isArray(list) && list.length === text.quiz.length, `${text.id}: one entry per question (${list?.length} of ${text.quiz.length})`)
  return text.quiz.flatMap((q, i) => {
    const tag = `${text.id} question ${i + 1}`
    const at = pairs(tag, list[i], text); if (at.length === 2) twoLines++
    // the page the explanation names is where the evidence is
    const pages = namedPages(q.explain_zh, text)
    if (pages.size) { ok(at.some(([p]) => pages.has(p)), `${tag}: on a page its explanation names (${[...pages].map(p => p + 1).join(', ')}, evidence ${at.map(a => a[0] + 1).join(', ')})`); named++ }
    // and one of the lines the explanation quotes is the line that is marked
    const quotes = [...q.explain_zh.matchAll(/「([^」]*)」/g)].map(m => m[1]).filter(x => !CJK.test(x)).map(flat).filter(x => x.split(' ').length >= 3)
    if (quotes.length) {
      const lines = at.map(([p, l]) => flat(text.pages[p].lines[l].en))
      ok(quotes.some(x => lines.some(l => l.includes(x))), `${tag}: marks a line its explanation quotes (${JSON.stringify(quotes)})`); quoted++
    }
    const cited = [...q.explain_zh.matchAll(/「([^」]*)」/g)].map(m => m[1])
    talkedAbout(tag, text, at, [q.q, q.options[q.answer], ...cited].join(' '), q.explain_zh + '｜' + q.q_zh)
    return at
  })
}

/* ---- stories: three questions and one sentence to find ---- */
const statements = new Set()
for (const s of STORIES) {
  const e = EVIDENCE.stories[s.id]
  ok(JSON.stringify(Object.keys(e)) === JSON.stringify(['quiz', 'find']), `${s.id}: quiz and find`)
  const marked = quizOf(s, e.quiz)
  const { zh, at } = e.find
  ok(typeof zh === 'string' && CJK.test(zh) && isHant(zh) && zh.length <= 20 && !/[。！？!?]$/.test(zh), `${s.id} find: a short statement in Traditional Chinese, at most 20 characters (${zh}, ${zh.length})`)
  ok(!statements.has(zh), `${s.id} find: a statement of its own`); statements.add(zh)
  ok(Array.isArray(at) && at.length === 2, `${s.id} find: one line`)
  pairs(`${s.id} find`, at, s)
  ok(!marked.some(m => String(m) === String(at)), `${s.id} find: not a line the quiz has marked already (${at})`)
  // copied from the translation it would only test the eye: the statement says it in other words
  const line = s.pages[at[0]].lines[at[1]].zh
  ok(!line.includes(zh), `${s.id} find: not simply the line's own Chinese`)
  talkedAbout(`${s.id} find`, s, [at], '', zh)
}

/* ---- episodes: three questions; the replies ask what you would answer and have no evidence ---- */
for (const s of SERIES) quizOf(s, EVIDENCE.series[s.id])

console.log(`evidence: ${n} checks ok (${STORIES.length} stories, ${SERIES.length} episodes, ${(STORIES.length + SERIES.length) * 3} questions, ${twoLines} with two lines; ${named} pages and ${quoted} quotes agree with the explanations, ${byWords} lines with the words of their question)`)
