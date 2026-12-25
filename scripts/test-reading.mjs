/**
 * v9.0 — the reading pages (src/lib/reading.js), on every story and every episode: the text is set without losing or
 * changing a word, the quotation marks close, each saying is underlined where it is said, and every question can be
 * answered from the text it points into; a tap on any word of them is answered on the device.
 *
 *   node scripts/test-reading.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import STORIES from '../src/data/stories.js'
import SERIES, { CAST } from '../src/data/series.js'
import EVIDENCE from '../src/data/evidence.js'
import { storySentences, seriesSentences } from '../src/lib/dayAudio.js'
import { linesOf, voiceOf } from '../src/lib/series.js'
import { makeLookup } from '../src/lib/lexicon.js'
import {
  curly, paragraphsOf, playlist, readingMs, plainOf, sayingsAt, piecesOf, placesOf, storyQuestions, episodeQuestions, isRight, rightOf, picksOf
} from '../src/lib/reading.js'

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }
const straight = s => s.replace(/[\u201c\u201d]/g, '"').replace(/\u2019/g, "'")
/** Every quotation opens and closes, in turn; what a mark touches is the quotation, not the space beside it. */
function quotesClose (s, tag) {
  const marks = [...s.matchAll(/[\u201c\u201d]/g)].map(m => m[0]).join('')
  ok(/^(\u201c\u201d)*$/.test(marks), () => `${tag}: the marks open and close in turn — ${s}`)
  ok(!/\u201c(\s|$)|(^|\s)\u201d/.test(s), () => `${tag}: no mark beside a space — ${s}`)
  ok(!/["']/.test(s), () => `${tag}: no straight mark left — ${s}`)
}

/* ---- the marks ---- */
ok(curly('"No," she said. "It\'s Mr. Bell\'s."') === '\u201cNo,\u201d she said. \u201cIt\u2019s Mr. Bell\u2019s.\u201d', 'curly: opening, closing, apostrophe')
ok(curly('"Tom said ("yes")"').length === '"Tom said ("yes")"'.length, 'curly keeps the length: places in a line stay true')

/* ---- stories ---- */
let paragraphs = 0; let joined = 0; let cuts = 0
for (const s of STORIES) {
  for (const [p, page] of s.pages.entries()) {
    const paras = paragraphsOf(page.lines, p)
    paragraphs += paras.length
    ok(paras.every(x => x.length && x.every(y => y.en && y.zh)), `${s.id} block ${p}: no empty paragraph, in either language`)
    // nothing lost: the parts of a line, put together again, are the line (the marks between two sentences of one speaker aside)
    const parts = paras.flat()
    ok(parts.map(x => x.at).filter((a, i, l) => a !== l[i - 1]).join() === page.lines.map((_, i) => `${p}:${i}`).join(), `${s.id} block ${p}: every line once, in order`)
    const bare = x => x.replace(/["「」\s]/g, '')
    for (const [i, l] of page.lines.entries()) {
      const mine = parts.filter(x => x.at === `${p}:${i}`)
      ok(bare(straight(mine.map(x => x.en).join(' '))) === bare(l.en) && bare(mine.map(x => x.zh).join('')) === bare(l.zh), () => `${s.id} ${p}:${i}: the words are the line's (${mine.map(x => x.en).join(' ')})`)
      if (l.cut) { ok(mine.length === 2, `${s.id} ${p}:${i}: cut in two`); cuts++ }
    }
    for (const [k, para] of paras.entries()) {
      const en = para.map(x => x.en).join(' '); const zh = para.map(x => x.zh).join('')
      quotesClose(en, `${s.id} block ${p} paragraph ${k}`)
      ok(/^(「[^「」]*」|[^「」])*$/.test(zh), () => `${s.id} block ${p} paragraph ${k}: the Chinese quotations close — ${zh}`)
      ok(!/\u201d \u201c/.test(en) && !/」「/.test(zh), () => `${s.id} block ${p} paragraph ${k}: two quotations side by side are two people: a paragraph each — ${en}`)
    }
    joined += page.lines.slice(1).filter((l, i) => page.lines[i].en.endsWith('"') && l.en.startsWith('"') && !l.br && !page.lines[i].cut).length
  }
  const list = playlist(s)
  ok(list.map(x => x.en).join('|') === storySentences(s).join('|'), `${s.id}: what is read aloud is what the day fetches, as it was recorded`)
  ok(list.every((x, i) => x.after === (list[i + 1] && list[i + 1].at.split(':')[0] !== x.at.split(':')[0] ? 480 : 160)), `${s.id}: a longer pause between two blocks`)
}
ok(cuts === 4 && joined === 8, `cuts ${cuts}, quotations joined ${joined}`)

/* ---- episodes ---- */
for (const e of SERIES) {
  const lines = linesOf(e)
  for (const l of lines) quotesClose(curly(l.en), `${e.id} ${l.page}:${l.i}`)
  const list = playlist(e, { gap: 280, pageGap: 700, voice: who => voiceOf(CAST, who) })
  ok(JSON.stringify(list.map(x => ({ text: x.en, voice: x.voice }))) === JSON.stringify(seriesSentences(e, CAST).first), `${e.id}: every line in its speaker's voice, as the day fetches them`)
  const at = sayingsAt(e)
  const found = Object.entries(at).flatMap(([a, l]) => l.map(x => ({ a, ...x })))
  ok(found.length === e.phrases.length && new Set(found.map(x => x.k)).size === e.phrases.length, `${e.id}: each saying is underlined once`)
  for (const [a, spans] of Object.entries(at)) {
    const [p, i] = a.split(':').map(Number); const text = curly(e.pages[p].lines[i].en)
    const pieces = piecesOf(text, spans)
    ok(pieces.map(x => x.text).join('') === text && pieces.filter(x => x.k >= 0).length === spans.length, `${e.id} ${a}: the pieces are the line`)
    for (const x of pieces.filter(x => x.k >= 0)) ok(straight(x.text).toLowerCase() === (e.phrases[x.k].form || e.phrases[x.k].en).toLowerCase(), `${e.id} ${a}: "${x.text}" is the saying`)
    // a saying does not begin or end inside a word
    for (const s of spans) ok(!/[A-Za-z]/.test(text[s.from - 1] || '') && !/[A-Za-z]/.test(text[s.to] || ''), `${e.id} ${a}: whole words only`)
  }
}
ok(piecesOf('abc', []).length === 1 && piecesOf('abc', [{ k: 0, from: 0, to: 3 }]).length === 1, 'a line without a saying, a line that is one')

/* ---- a tap on a word ---- */
ok(plainOf('Thursday') === '星期四' && plainOf('Thirty') === '三十' && plainOf('Mondays') === '星期一' && plainOf('Mr') === '先生' && plainOf('Ms') === '女士', 'days, numbers, titles')
ok(plainOf('March') === '三月' && plainOf('march') === null && plainOf('may') === null && plainOf('ms') === null, 'the month, not the verb')
ok(plainOf('Grace', ['Grace']) === '名字' && plainOf('Grace\u2019s', ['Grace']) === '名字' && plainOf('grace', ['Grace']) === null && plainOf('Grace') === null, 'a name, where the text has it')
ok(plainOf('Lin', ['Lin'], p => CAST[p].zh) === 'Kai 的太太' && Object.keys(CAST).every(p => CAST[p].zh), 'whose name it is')
// as composables/useWordCard.js answers it: at once, or from the list, or from the text's own glosses; the dictionary service is not needed
const lookup = makeLookup(JSON.parse(readFileSync(new URL('../src/data/words.base.json', import.meta.url), 'utf8')))
const taps = new Map()
for (const t of [...STORIES, ...SERIES]) {
  for (const l of linesOf(t)) {
    for (const [w] of curly(l.en).matchAll(/[A-Za-z]+(?:['\u2019-][A-Za-z]+)*/g)) {
      const how = plainOf(w, t.names) ? 'plain' : lookup(w) ? 'list' : Object.keys(t.gloss || {}).some(g => w.toLowerCase().startsWith(g)) ? 'gloss' : ''
      ok(how, `${t.id} ${l.page}:${l.i}: a tap on "${w}" says what it means`)
      taps.set(how, (taps.get(how) || 0) + 1)
    }
  }
}

/* ---- questions ---- */
ok(placesOf([3, 1]).join() === '3:1' && placesOf([3, 1, 3, 0]).join() === '3:1,3:0' && placesOf(undefined).length === 0, 'places')
const slots = turn => STORIES.map(s => storyQuestions(s, EVIDENCE.stories[s.id], turn).filter(q => q.kind === 'quiz').map(q => q.options.findIndex(o => o.right)).join(''))
for (const s of STORIES) {
  for (const turn of [0, 1, 2]) {
    const qs = storyQuestions(s, EVIDENCE.stories[s.id], turn)
    ok(qs.map(q => q.kind).join() === 'quiz,quiz,quiz,find' && qs.map(q => q.ref).join() === [1, 2, 3, 'find'].map(x => `${s.id}:${x}`).join(), `${s.id}: three questions and a sentence to find`)
    ok(JSON.stringify(storyQuestions(s, EVIDENCE.stories[s.id], turn)) === JSON.stringify(qs), `${s.id}: a reload shows them as they were`)
    for (const [k, q] of qs.slice(0, 3).entries()) {
      const d = s.quiz[k]
      ok(q.options.filter(o => o.right).length === 1 && straight(q.options.find(o => o.right).text) === d.options[d.answer], `${q.ref}: the right one is the file's`)
      ok([...q.options.map(o => straight(o.text))].sort().join('|') === [...d.options].sort().join('|'), `${q.ref}: the three options`)
    }
    ok(new Set(qs.slice(0, 3).map(q => q.options.findIndex(o => o.right))).size === 3, `${s.id}: the right answers stand in three places`)
    for (const q of qs) ok(q.at.length && q.at.every(a => { const [p, i] = a.split(':').map(Number); return s.pages[p]?.lines[i] }), `${q.ref}: proved by a sentence of the text`)
  }
}
ok(slots(0).filter((x, i) => x !== slots(1)[i]).length > STORIES.length / 2, 'read again, the right answers stand elsewhere in most stories')
const tally = [0, 0, 0]
for (const e of SERIES) {
  const qs = episodeQuestions(e, EVIDENCE.series[e.id])
  ok(qs.map(q => q.ref).join() === [1, 2, 3, 'r1', 'r2'].map(x => `${e.id}:${x}`).join(), `${e.id}: three questions and two replies`)
  for (const [k, q] of qs.entries()) {
    ok(q.options.length === 3 && q.options.filter(o => o.right).length === 1, `${q.ref}: one right of three`)
    tally[q.options.findIndex(o => o.right)]++
    if (q.kind === 'quiz') ok(q.at.length > 0 && straight(q.options.find(o => o.right).text) === e.quiz[k].options[e.quiz[k].answer], `${q.ref}: right as in the file, with its proof`)
    else {
      const r = e.replies[k - 3]
      ok(q.say === r.q && q.options.find(o => o.right).say === r.right[0] && q.options.every(o => o.zh && (o.right || o.why)), `${q.ref}: heard as recorded; every wrong answer says why`)
    }
  }
}
ok(Math.max(...tally) - Math.min(...tally) <= 6, `episodes: the right ones evenly over the places (${tally.join('/')})`)

/* ---- a sitting ---- */
{
  const s = STORIES[0]; const qs = storyQuestions(s, EVIDENCE.stories[s.id])
  const right = [...qs.slice(0, 3).map(q => q.options.findIndex(o => o.right)), qs[3].at[0]]
  ok(rightOf(qs, right) === 4 && isRight(qs[3], qs[3].at[0]) && !isRight(qs[3], '0:0'), 'all right')
  ok(rightOf(qs, right.map((p, k) => (k < 3 ? (p + 1) % 3 : '0:0'))) === 0, 'all wrong')
  ok(picksOf([0, 2, 1, '2:2'], qs).length === 4 && picksOf([0, 9, 1], qs).length === 1 && picksOf([0, 1, 2, 1], qs).length === 3 && picksOf([0, 1, 2, '0:1', 3], qs).length === 4, 'kept answers: only those that fit')
  ok(picksOf(null, qs).length === 0 && picksOf('x', qs).length === 0 && picksOf([null], qs).length === 0, 'nothing kept, or nonsense: from the first question')
}
ok(readingMs('No.') === 1400 && readingMs('one two three four five six seven eight') === 2640, 'a line that made no sound stands as long as it takes to read')

console.log(`reading: ${n} checks ok (${STORIES.length} stories in ${paragraphs} paragraphs, ${joined} quotations joined; ${SERIES.length} episodes, right answers ${tally.join('/')}; words tapped: ${[...taps].map(x => x.join(' ')).join(', ')})`)
