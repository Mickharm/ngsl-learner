/**
 * v7.0.5 — the day's sentences (src/lib/dayAudio.js) are the sentences the
 * screens actually play. A plan that lists a different sentence makes it for
 * nothing and the screen still waits; this checks each part against the
 * screen's own way of choosing (restated here from the view, line by line).
 *
 *   node scripts/test-day-audio.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import STUDIO from '../src/data/grammar-studio.js'
import GRAMMAR from '../src/data/grammar.js'
import STORIES from '../src/data/stories.js'
import PART2 from '../src/data/part2.js'
import { makeForms } from '../src/lib/forms.js'
import { makeFrames, taskFor, linksOf } from '../src/lib/tasks.js'
import { modeFor, LADDER } from '../src/lib/wordsrs.js'
import { buildListenRound } from '../src/lib/listening.js'
import { selectPart2, layoutPart2, lineOf } from '../src/lib/part2.js'
import { composeExam } from '../src/lib/exam.js'
import { makeLookup } from '../src/lib/lexicon.js'
import {
  discoverSpeech, reviewSentences, learnSentences, partsWords, grammarSentences, storySentences,
  listenSentences, examSentences, dayAudioPlan
} from '../src/lib/dayAudio.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
const affix = read('src/data/affix.json')
const forms = makeForms({ raw: WORDFORMS, base, affix })
const words = base.filter(b => seed[b.id]).map(b => ({ id: b.id, headword: b.h, band: b.b, family: b.f || [], ...seed[b.id], enriched: true }))
const byId = new Map(words.map(w => [w.id, w]))
const wordOf = id => byId.get(id) || null
const frames = makeFrames(words)
const lookup = makeLookup(base)

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }
const DAY = 86400000
const now = Date.parse('2026-12-07T09:00:00+08:00')

/* ---- review: ReviewView fixes mode, seed and turn when an item is first shown ---- */
{
  // cards on every rung, reviewed 0–6 times
  const cards = words.slice(30, 1530).map((w, i) => ({
    wordId: w.id, state: 'review', stepIndex: 100 + (i % LADDER.length), reps: i % 7, lapses: 0, ease: 5,
    intervalDays: 3, dueAt: now - DAY, lastReviewedAt: now - 3 * DAY, introducedAt: now - 30 * DAY, streak: 1, lastGrade: 2
  }))
  const listed = reviewSentences({ cards, wordOf, forms, frames })
  // ReviewView.vue: it.mode = modeFor(card, word) || 'meaning'; it.seed = id * 31 + reps; it.turn = reps
  const shown = []
  for (const c of cards) {
    const w = wordOf(c.wordId)
    const t = taskFor({ word: w, mode: modeFor(c, w) || 'meaning', pool: words.slice(0, 300), forms, frames, seed: c.wordId * 31 + (c.reps || 0), turn: c.reps || 0 })
    if (t.sentence?.en) shown.push(t.sentence.en)
  }
  ok(listed.length === shown.length && listed.every((s, i) => s === shown[i]), `the review plan is the sentence every task shows (${listed.length} of ${cards.length} tasks have one)`)
  ok(new Set(shown).size > shown.length * 0.9, 'and those are different sentences (the turn rotates them)')
  // the options do not change the sentence: the plan builds tasks with no pool
  const one = cards[5]; const w = wordOf(one.wordId)
  ok(taskFor({ word: w, mode: modeFor(one, w), pool: [], forms, frames, seed: 1, turn: one.reps }).sentence?.en === taskFor({ word: w, mode: modeFor(one, w), pool: words.slice(0, 50), forms, frames, seed: 99, turn: one.reps }).sentence?.en, "a task's sentence depends on its turn only")
}

/* ---- new words: LearnView's guess, its three examples, its phrases ---- */
{
  const ids = words.slice(200, 208).map(w => w.id)
  const list = learnSentences({ ids, wordOf, collocOf: id => linksOf(wordOf(id), forms).colloc.map(c => c.en) })
  // the guess shows examples[0] of each word; MEET shows examples.slice(0, 3) and links.colloc
  for (const id of ids) {
    const w = wordOf(id)
    for (const ex of w.examples.slice(0, 3)) ok(list.includes(ex.en), `${w.headword}: example "${ex.en}"`)
    for (const c of linksOf(w, forms).colloc) ok(list.includes(c.en), `${w.headword}: phrase "${c.en}"`)
  }
  ok(ids.every((id, i) => list[i] === wordOf(id).examples[0].en), 'every word\'s first sentence comes before any second one (the guess is the first thing on screen)')
}

/* ---- word parts: every example word of the unit (PartsView's buttons, PartsGame's items) ---- */
{
  const { UNITS } = await import('../src/data/morphology.js')
  for (const u of UNITS) {
    const list = partsWords(u)
    ok(list.length === u.ex.length && u.ex.every(e => list.includes(e[0])), `${u.id}: its ${u.ex.length} example words`)
  }
  ok(partsWords(null).length === 0, 'no unit today, nothing')
}

/* ---- grammar: GrammarView speaks s.replace(/^✗\s*\/, '').replace(/\(.*?\)/g, '') of lines with letters ---- */
{
  let lines = 0
  for (const g of GRAMMAR) {
    const list = grammarSentences(g, STUDIO)
    for (const s of STUDIO[g.id]?.discover?.shown || []) {
      if (!/[a-z]{2}/i.test(s)) continue
      const spoken = s.replace(/^✗\s*/, '').replace(/\(.*?\)/g, '')
      ok(discoverSpeech(s) === spoken && list.includes(spoken), `${g.id}: "${spoken}"`)
      lines++
    }
    for (const ex of g.examples || []) ok(list.includes(ex.en), `${g.id}: example "${ex.en}"`)
  }
  ok(lines > 30, `discovery lines checked: ${lines}`)
  ok(grammarSentences(null, STUDIO).length === 0, 'no point, nothing')
}

/* ---- stories: every line, as read aloud and on its button ---- */
for (const s of STORIES) {
  const list = storySentences(s)
  ok(list.length === s.pages.reduce((k, p) => k + p.lines.length, 0) && list[0] === s.pages[0].lines[0].en, `${s.id}: every line, in order`)
}

/* ---- listening: what ListenView builds (pickRound / pickP2) ---- */
{
  const dayWords = words.slice(400, 432)
  const pool = words.slice(100, 700)
  const part2Log = { [PART2[3].id]: { right: 1, wrong: 2 } }
  const known = new Set(pool.map(w => w.id))
  const daySeed = Number('2026-12-07'.replace(/-/g, '')) % 100000
  for (const [count, p2n] of [[14, 4], [24, 8], [6, 3]]) {
    const listed = listenSentences({ dayWords, pool, count, part2: PART2, part2Count: p2n, part2Log, known, lookup, seed: daySeed })
    // ListenView.vue pickRound / pickP2 / warm
    const round = buildListenRound(dayWords, pool, { count, seed: daySeed })
    const picked = selectPart2(PART2, { log: part2Log, known, lookup, n: p2n, seed: daySeed })
    const laid = picked.map((it, i) => layoutPart2(it, daySeed + i * 13 + (part2Log[it.id]?.right || 0) + (part2Log[it.id]?.wrong || 0)))
    const warm = [...round.map(it => it.audio), ...laid.flatMap(it => ['q', ...it.options.map((_, i) => i)].map(which => lineOf(it, which)))].filter(Boolean)
    ok(JSON.stringify(listed) === JSON.stringify(warm), `listening (${count} + ${p2n}): the plan is the round's own warm-up list (${warm.length} clips)`)
    ok(listed.some(x => typeof x === 'object' && x.pitch > 1), 'the second speaker keeps its own voice')
  }
  ok(listenSentences({ dayWords: words.slice(0, 1), pool, count: 10, part2: [], part2Count: 0, known, lookup, seed: 1 }).length === 0, 'fewer than two of the day\'s words: no round')
}

/* ---- the weekend paper: the sentences its dictation items play ---- */
{
  const cards = words.slice(40, 240).map((w, i) => ({
    wordId: w.id, state: 'review', stepIndex: 100 + (i % 5), reps: 2 + (i % 4), lapses: i % 3, ease: 5, intervalDays: 4,
    dueAt: now - DAY, lastReviewedAt: now - 2 * DAY, introducedAt: now - (i < 100 ? 3 : 20) * DAY, streak: 1, lastGrade: 2
  }))
  const sat = Date.parse('2026-12-12T10:00:00+08:00')
  const paper = composeExam({ now: sat, cards, reviews: [], wordOf, forms, grammar: [] })
  const listed = examSentences({ paper, wordOf, forms, frames })
  const dict = paper.sections.flatMap(s => s.items).filter(it => it.type === 'word' && it.mode === 'dictation')
  // ExamView renders <WordGame :mode="item.mode" :seed="item.seed" :turn="item.turn" exam>; WordGame says s.en
  const said = dict.map(it => taskFor({ word: wordOf(it.wordId), mode: it.mode, pool: [], forms, frames, seed: it.seed, turn: it.turn }).sentence?.en).filter(Boolean)
  ok(dict.length > 0 && listed.length === said.length && listed.every((s, i) => s === said[i]), `the paper: ${listed.length} dictation sentences, in the paper's order`)
}

/* ---- the day: phase order, done and empty phases left out, each clip once ---- */
{
  const parts = { review: () => ['A.', 'B.'], learn: () => ['C.', 'A.'], listen: () => ['D.', { text: 'E.', pitch: 1.12 }, { text: 'E.', pitch: 1.12 }], grammar: () => { throw new Error('broken') } }
  const day = dayAudioPlan({ phases: [{ key: 'review' }, { key: 'learn' }, { key: 'grammar' }, { key: 'listen' }], parts })
  ok(JSON.stringify(day) === JSON.stringify(['A.', 'B.', 'C.', 'D.', { text: 'E.', pitch: 1.12 }]), `in the day's order, each once, a broken part skipped: ${JSON.stringify(day)}`)
  // a period's extras wait until every period's first needs are listed
  const tiered = dayAudioPlan({
    phases: [{ key: 'learn' }, { key: 'read' }],
    parts: { learn: () => ({ first: ['W1 first.', 'W2 first.'], later: ['W1 second.', 'W1 phrase'] }), read: () => ['Story line one.'] }
  })
  ok(JSON.stringify(tiered) === JSON.stringify(['W1 first.', 'W2 first.', 'Story line one.', 'W1 second.', 'W1 phrase']), `extras come after every period's first needs: ${JSON.stringify(tiered)}`)
  const later = dayAudioPlan({ phases: [{ key: 'review', done: true }, { key: 'learn', empty: true }, { key: 'listen' }], parts })
  ok(JSON.stringify(later) === JSON.stringify(['D.', { text: 'E.', pitch: 1.12 }]), 'a period done (or empty) is not planned')
}

console.log(`day-audio: ${n} checks ok`)
