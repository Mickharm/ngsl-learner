#!/usr/bin/env node
/**
 * The teacher's note (v7.3): which misses are asked about at once, under what
 * name a note is kept, and what the request says. Nothing here makes a
 * request — the tutor is given a stand-in for fetch and no key unless a test
 * sets one.
 *
 *   node scripts/test-tutor.mjs
 */
import { noteKey, tutorTriage, missHistory, acceptNote, teacherNote, setTutorKey, AGAIN_AT } from '../src/lib/tutor.js'
import { explainMissPrompt } from '../src/lib/gemini.js'
import { CAUSES } from '../src/lib/explain.js'

let n = 0
function ok (cond, name, detail = '') {
  n++
  if (!cond) { console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`); process.exit(1) }
}

/* ---- which misses are asked about at once ---- */
const first = { recent: 1, lapses: 0 }
ok(tutorTriage({ ...first, cause: 'family' }) === 'now', 'the wrong part of speech is put right at once')
ok(tutorTriage({ ...first, cause: 'form' }) === 'now', '… and the wrong form')
ok(tutorTriage({ ...first, cause: 'meaning' }) === 'now', '… and the wrong meaning, taken with confidence')
ok(tutorTriage({ ...first, cause: 'lookalike', hasOther: true }) === 'now', '… and one known word taken for another')
ok(tutorTriage({ ...first, cause: 'lookalike' }) === 'ask', 'a look-alike that is no word the app knows is a slip')
for (const c of ['spelling', 'listening', 'recall']) ok(tutorTriage({ ...first, cause: c }) === 'ask', `${c}: the sheet explains, the tutor waits to be asked`)
ok(tutorTriage({ ...first, cause: 'unknown', unknown: true }) === 'ask', '不知道 is something to learn, not something to put right')
ok(tutorTriage({ ...first, cause: 'meaning', guessed: true }) === 'ask', 'a marked guess believed nothing')
ok(tutorTriage({ ...first, cause: 'family', fresh: true }) === 'ask', "a new word's first answer is not a wrong idea yet")
ok(AGAIN_AT === 2, 'the second miss inside the window is "again"')
for (const c of Object.keys(CAUSES)) {
  ok(tutorTriage({ cause: c, recent: 2, unknown: c === 'unknown' }) === 'now', `${c}: missed again → asked at once`)
  ok(tutorTriage({ cause: c, recent: 1, lapses: 3, unknown: c === 'unknown' }) === 'now', `${c}: a leech → asked at once`)
}
ok(tutorTriage({ cause: 'spelling', recent: 2, fresh: true, guessed: true }) === 'now', 'again wins over guessed and fresh')
ok(tutorTriage() === 'ask' && tutorTriage({ cause: 'nonsense' }) === 'ask', 'nothing known about the miss: never asked unprompted')
// every cause the app can name is decided one way or the other
for (const c of Object.keys(CAUSES)) ok(['now', 'ask'].includes(tutorTriage({ cause: c, recent: 1 })), `${c} is decided`)

/* ---- the name a note is kept under ---- */
const q = { wordId: 12, kind: 'pick', given: 'Affect', sent: 'abc123def456' }
ok(noteKey(q) === noteKey({ ...q, given: 'affect' }), 'the answer given is compared without case')
ok(noteKey(q) !== noteKey({ ...q, sent: 'ffffffffffff' }), 'the same miss in another sentence is another note')
ok(noteKey(q) !== noteKey({ ...q, again: true }), 'a repeated miss is asked about anew (its request carries the history)')
ok(noteKey(q) !== noteKey({ ...q, kind: 'type' }) && noteKey(q) !== noteKey({ ...q, wordId: 13 }) && noteKey(q) !== noteKey({ ...q, given: 'effect' }), 'word, task and answer are part of the name')
ok(noteKey({ wordId: 1 }) === noteKey({ wordId: 1, sent: '', again: false, given: '', kind: '' }), 'missing parts are empty, not "undefined"')
ok(!noteKey(q).startsWith('why:'), 'not the name of the notes kept before 7.3 (those were written for one fixed sentence)')

/* ---- what the request says ---- */
ok(missHistory({ recent: 1, before: ['x'] }) === '', 'a first miss has no history')
ok(missHistory({ recent: 3, before: ['effect', 'Effect', 'affect', '', 'effort'], given: 'affect' }) === '這個字最近兩週已經錯 3 次，之前答成：effect、Effect、effort。', 'how often, and as what — not the answer just given', missHistory({ recent: 3, before: ['effect', 'Effect', 'affect', '', 'effort'], given: 'affect' }))
ok(missHistory({ recent: 2, before: [] }) === '這個字最近兩週已經錯 2 次。', 'no earlier answers: only the count')
ok(missHistory({ recent: 5, before: ['a', 'b', 'c', 'd', 'e'] }).split('、').length === 3, 'at most three earlier answers')
const base = { headword: 'effect', pos: 'n.', zh: '影響', sentence: 'It had a big _____ on me.', sentenceZh: '它對我影響很大。', given: 'affect', givenZh: '影響（動詞）', task: '選字', cause: '詞性' }
const p0 = explainMissPrompt(base)
ok(p0.includes('正確答案：effect（n. 影響）') && p0.includes('學生的答案：affect（影響（動詞））') && p0.includes('句子：It had a big _____ on me.（它對我影響很大。）') && p0.includes('初步判斷的原因：詞性'), 'the request states the item, the answer and the cause')
ok(!p0.includes('最近兩週'), 'a first miss says nothing of history')
const p1 = explainMissPrompt({ ...base, history: missHistory({ recent: 3, before: ['effort'], given: 'affect' }) })
ok(p1.includes('這個字最近兩週已經錯 3 次，之前答成：effort。') && p1.includes('具體、好記的方法'), 'a repeated miss says how often and as what, and asks for something to remember it by')
ok(p1.replace(/這個字最近兩週[^\n]*\n/, '') === p0, 'the history is one added line; the rest of the request is unchanged')
ok(explainMissPrompt({ headword: 'effect' }).includes('學生答不出來（按了不知道）'), 'no answer given: said so')
ok((p1.match(/第[一二三]行/g) || []).length >= 3 && p1.includes('三行'), 'three lines are asked for')

/* ---- nothing is asked unless it should be ---- */
const calls = []
// only the requests that ask for text are counted (the first one of a session also reads the model list)
globalThis.fetch = async (url, init) => { if (String(url).includes(':generateContent')) calls.push(String(url).replace(/key=[^&]+/, 'key=…')); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '這一格前面有冠詞，要放名詞。\n動詞用在主詞後面，名詞用在冠詞後面。\n看空格前一個字就能判斷詞性。' }] } }] }), text: async () => '' } }
setTutorKey(() => '')
ok(await teacherNote({ ...base, wordId: 900, kind: 'pick' }) === null && calls.length === 0, 'no key: no note, no request')
setTutorKey(() => 'test-key')
ok(await teacherNote({ ...base, wordId: 901, kind: 'pick' }, { savedOnly: true }) === null && calls.length === 0, 'savedOnly never asks, key or not')
const lines = await teacherNote({ ...base, wordId: 901, kind: 'pick' })
ok(Array.isArray(lines) && lines.length === 3 && calls.length === 1, 'asked once', `${calls.length} requests, ${JSON.stringify(lines)}`)
ok((await teacherNote({ ...base, wordId: 901, kind: 'pick' })).length === 3 && calls.length === 1, 'the same miss again: from memory')
ok((await teacherNote({ ...base, wordId: 901, kind: 'pick' }, { savedOnly: true }))?.length === 3 && calls.length === 1, 'savedOnly finds what was written')
await teacherNote({ ...base, wordId: 901, kind: 'pick', sent: 'ffffffffffff' })
ok(calls.length === 2, 'the same miss in another sentence is asked about')
await Promise.all([teacherNote({ ...base, wordId: 902, kind: 'pick' }), teacherNote({ ...base, wordId: 902, kind: 'pick' })])
ok(calls.length === 3, 'two askers of one note share one request')

/* ---- what is accepted ---- */
ok(acceptNote(['這一格要放名詞。', '動詞在主詞後面。']).length === 2 && acceptNote(['only english here', 'still english']) === null && acceptNote(['短']) === null && acceptNote('x') === null, 'only Chinese lines of a sane length are shown')

console.log(`tutor: ${n} checks ok`)
