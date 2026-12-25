/**
 * v9 — the paper at the end of a round (lib/paper.js and its three providers): what goes in it, for a learner with
 * a lot and for one with little; how it is kept while it is written; how it is marked.
 *
 *   node scripts/test-paper.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import GRAMMAR from '../src/data/grammar.js'
import ESSENTIALS from '../src/data/essentials.js'
import { UNITS } from '../src/data/morphology.js'
import { makeForms } from '../src/lib/forms.js'
import { makeFrames, taskFor } from '../src/lib/tasks.js'
import { LADDER, PRODUCE_FROM } from '../src/lib/wordsrs.js'
import { PAPER, PAPER_SIZE, composePaper, runKey, newRun, runOf, withAnswer, scorePaper, missedOf, FIX_MAX } from '../src/lib/paper.js'
import { keyOf } from '../src/lib/lesson.js'
import * as W from '../src/lib/paperWords.js'
import * as L from '../src/lib/paperLessons.js'
import * as H from '../src/lib/paperListen.js'
import CLIPS from '../src/data/clips.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
const forms = makeForms({ raw: WORDFORMS, base, affix: read('src/data/affix.json') })
const words = base.filter(b => seed[b.id]).map(b => ({ id: b.id, headword: b.h, band: b.b, family: b.f || [], ...seed[b.id], enriched: true }))
const byId = new Map(words.map(w => [w.id, w]))
const wordOf = id => byId.get(id) || null
const frames = makeFrames(words)

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }
const DAY = 86400000
const NOW = new Date(2027, 0, 8, 20).getTime()
const SINCE = NOW - 12 * DAY
const providers = { words: W.wordItems, lessons: c => L.lessonItems({ zhOf: w => `(${w})`, ...c }), listen: H.listenItems }

/* ---- a learner in the middle of the course ---- */
const rung = c => c.stepIndex - 100
const mk = (id, i, extra = {}) => ({
  wordId: id, state: 'review', stepIndex: 100 + (i % 5), intervalDays: 4, ease: 5, reps: 3 + (i % 5), lapses: 0, streak: 3, lastGrade: 2,
  introducedAt: NOW - (20 + i) * DAY, lastReviewedAt: NOW - (1 + (i % 10)) * DAY, dueAt: NOW + 2 * DAY, ...extra
})
const ids = words.slice(100, 400).map(w => w.id)
const cards = [
  ...ids.slice(0, 120).map((id, i) => mk(id, i)),                                                              // practised in this round
  ...ids.slice(120, 140).map((id, i) => mk(id, i, { lapses: 1, streak: 1, reps: 6 })),                         // … missed in it, right since
  ...ids.slice(140, 180).map((id, i) => mk(id, i, { lastReviewedAt: NOW - (22 + i) * DAY })),                  // not seen for three weeks
  ...ids.slice(180, 200).map((id, i) => mk(id, i, { lastGrade: 0, streak: 0, lapses: 2, stepIndex: 100 })),    // wrong the last time
  ...ids.slice(200, 230).map((id, i) => mk(id, i, { reps: 1, streak: 1 })),                                    // right once
  ...ids.slice(230, 250).map((id, i) => mk(id, i, { stepIndex: 104, intervalDays: 60 })),                      // mastered
  ...ids.slice(250, 260).map((id, i) => mk(id, i, { lastReviewedAt: NOW - 2 * 3600e3 }))                       // reviewed today
]
const cardOf = id => cards.find(c => c.wordId === id)
const missedIds = new Set(ids.slice(120, 140))
const reviews = [...missedIds].map(id => ({ word_id: id, grade: 0, reviewed_at: new Date(NOW - 6 * DAY).toISOString() }))
const skip = new Set(ids.slice(0, 40))                                                                         // today's review
const lesson = (kind, id, days, correct = 6, attempts = 8) => ({ kind, id, at: NOW - days * DAY, correct, attempts })
const lessons = [
  lesson('grammar', GRAMMAR[4].id, 2), lesson('essentials', ESSENTIALS[2].id, 5), lesson('parts', UNITS[1].id, 8), lesson('spelling', 'sp02', 9),
  lesson('grammar', GRAMMAR[0].id, 40, 7, 8), lesson('grammar', GRAMMAR[1].id, 45, 2, 8), lesson('essentials', ESSENTIALS[0].id, 50, 8, 8)
]
const pool = words.slice(100, 400)
const ctx = { n: 3, from: '2026-12-27T200000', now: NOW, since: SINCE, cards, reviews, placed: new Set(), wordOf, skip, lessons, listen: { lv: 1 } }
const paper = composePaper(ctx, providers)
const part = k => paper.items.filter(i => i.section === k)

eq([paper.items.length, part('words').length, part('lessons').length, part('listen').length], [PAPER_SIZE, PAPER.words, PAPER.lessons, PAPER.listen], '30 questions: 18 words, 8 of the lessons, 4 to listen to')
eq(PAPER.words + PAPER.lessons + PAPER.listen, PAPER_SIZE, 'the shares add up')
eq(JSON.parse(JSON.stringify(paper)), JSON.parse(JSON.stringify(composePaper({ ...ctx }, providers))), 'the same round gives the same paper')
ok(JSON.stringify(composePaper({ ...ctx, n: 4 }, providers).items) !== JSON.stringify(paper.items), 'the next one, another')
eq(JSON.parse(JSON.stringify(paper)), paper, 'it can be stored as it is')

/* ---- the words ---- */
{
  const list = part('words')
  ok(new Set(list.map(i => i.id)).size === list.length, 'no word twice')
  ok(list.every(i => !skip.has(i.id)), 'none of today\'s review')
  ok(list.every(i => NOW - cardOf(i.id).lastReviewedAt > DAY / 2), 'none that was answered today')
  ok(list.every(i => cardOf(i.id).lastGrade > 0 && W.timesRight(cardOf(i.id), new Set()) >= 2), 'each answered right at least twice, the last time too')
  const missed = list.filter(i => missedIds.has(i.id)).length
  ok(missed === W.MISSED_MAX, `six that were missed in this round and are right again (${missed})`)
  const old = list.filter(i => NOW - cardOf(i.id).lastReviewedAt >= W.OLD_DAYS * DAY).length
  ok(old === W.OLD_COUNT, `three not seen for three weeks (${old})`)
  ok(list.every(i => cardOf(i.id).lastReviewedAt >= SINCE || NOW - cardOf(i.id).lastReviewedAt >= W.OLD_DAYS * DAY), 'the others were practised in this round')
  let made = 0
  for (const i of list) {
    const c = cardOf(i.id)
    const passed = c.intervalDays >= 21 && rung(c) === 4 ? 4 : Math.max(0, rung(c) - 1)
    ok(LADDER.find(l => l.key === i.mode).level <= passed, () => `${wordOf(i.id).headword}: never above the rung it last passed (${rung(c)} → ${i.mode})`)
    if (i.level >= PRODUCE_FROM) made++
    const t = taskFor({ word: wordOf(i.id), mode: i.mode, pool, forms, frames, seed: i.seed, turn: i.turn })
    ok(t.kind && (t.options || t.tiles || t.accept?.length), () => `${wordOf(i.id).headword}: can be asked (${i.mode})`)
  }
  ok(made <= W.PRODUCE_MAX, `at most five to spell or type (${made})`)
  ok(list.every((i, k) => !k || i.level >= list[k - 1].level), 'the easier kinds come first')
}
{
  // the rung: mastered words at their own, the rest one below where they stand
  eq([[100, 3], [101, 3], [102, 3], [103, 3], [104, 5], [104, 40]].map(([stepIndex, intervalDays]) => W.rungToAsk({ stepIndex, intervalDays, state: 'review' })), [0, 0, 1, 2, 3, 4], 'the rung last passed')
  // twenty words that can only be spelled: five of them are, the others are asked to be picked
  const top = cards.slice(40, 120).map(c => ({ ...c, stepIndex: 104, intervalDays: 6 }))
  const list = W.wordItems({ ...ctx, cards: top, reviews: [], want: 18, seed: 5 })
  eq([list.length, list.filter(i => i.level >= PRODUCE_FROM).length], [18, W.PRODUCE_MAX], 'five to spell, whatever the rungs')
  // a placement test's own "right" is nobody's answer; a miss at the introduction is no lapse
  const placed = new Set([5])
  eq([
    W.timesRight({ introducedAt: 5, reps: 1, streak: 1 }, placed), W.timesRight({ introducedAt: 5, reps: 2, streak: 2 }, placed), W.timesRight({ introducedAt: 9, reps: 2, streak: 2 }, placed),
    W.timesRight({ introducedAt: 9, reps: 1, streak: 0 }, placed), W.timesRight({ introducedAt: 9, reps: 5, lapses: 2, streak: 1 }, placed), W.timesRight({}, null)
  ], [0, 1, 2, 0, 2, 0], 'how often a word was certainly right')
}

/* ---- the lessons ---- */
{
  const list = part('lessons')
  const now = new Set(lessons.slice(0, 4).map(l => l.id))
  ok(list.every(i => now.has(i.id)), 'from the lessons of this round …')
  ok(now.size === new Set(list.map(i => i.id)).size, '… all four kinds')
  const right = i => i.q.item.options?.[i.q.item.answer] ?? i.q.item.tokens?.[i.q.item.wrongIndex]
  ok(list.every(i => right(i) != null && (i.q.item.options || i.q.item.tokens).length >= 2 && L.askOf(i) && L.rightOf(i)), 'one tap each, with an answer among the options, and words for 訂正')
  ok(new Set(list.map(i => keyOf(i.q))).size === list.length, 'no question twice')
  ok(list.every(i => list.every(x => x === i || x.id !== i.id || i.also.includes(keyOf(x.q)))), 'each knows what else of its lesson is asked')
  const one = L.lessonItems({ lessons: [lessons[0], ...lessons.slice(4)], since: SINCE, seed: 7, want: 8 })
  ok(one.length === 8 && one.slice(0, 4).every(i => i.id === GRAMMAR[4].id), 'one lesson in the round: four questions of it …')
  eq([one[4].id, one.filter(i => i.id === GRAMMAR[1].id).length], [GRAMMAR[1].id, 2], '… then the weakest of the earlier ones, two of each')
  eq(L.lessonItems({ lessons: [], seed: 1, want: 8 }), [], 'no lesson done yet')
  eq(L.lessonItems({ lessons: [{ kind: 'songs', id: 's01', at: NOW, correct: 1, attempts: 1 }, { kind: 'grammar', id: 'nope', at: NOW }], seed: 1, want: 8 }), [], 'a lesson this version does not know')
  // the right option is not always at the same place; a miss has its reason and an example that the paper does not ask
  const places = [0, 0, 0, 0]
  for (let s = 1; s <= 60; s++) {
    const items = L.lessonItems({ lessons: s % 2 ? lessons : lessons.slice(s % 9, s % 9 + 2), since: SINCE, seed: s, want: 8 })
    const shown = new Set()
    for (const i of items) {
      if (i.q.item.options) places[i.q.item.answer]++
      const f = L.followFor(i, { given: 'x', right: L.rightOf(i), chose: '' })
      ok(f.reason && f.src === 'paper' && f.right, () => `${keyOf(i.q)}: 訂正 has a reason`)
      ok(!f.q?.ref || !items.some(x => keyOf(x.q) === f.q.ref), () => `${keyOf(i.q)}: its example is not another question of the paper (${f.q.ref})`)
      ok(f.q || f.evidence, () => `${keyOf(i.q)}: 訂正 has an example, or the sentence itself`)
      if (f.q) { ok(!shown.has(f.q.ref), () => `seed ${s}: ${f.q.ref} is the example of two mistakes`); shown.add(f.q.ref) }
    }
  }
  ok(places.slice(0, 3).every(p => p > 60), `the right answer moves about (${places})`)
}

/* ---- listening: two clips, what each is about and then one detail ---- */
{
  const list = part('listen')
  eq(list.map(i => i.part), ['topic', 'detail', 'topic', 'detail'], 'what it is about first: the other question gives that away')
  ok(list[0].id === list[1].id && list[2].id === list[3].id && list[0].id !== list[2].id, 'two clips')
  ok(list.every(i => i.options.length === 3 && i.options[i.answer] && i.ask && i.clip.lines[i.line] && i.clip.place), 'a question, three answers, the line that says so, the place')
  eq(H.listenSounds(paper.items).map(s => s.text), [...list[0].clip.lines, ...list[2].clip.lines].map(l => l.en), 'every line is fetched once while the first page is read')
  ok(H.listenSounds(paper.items).every(s => ['normal', 'second', 'third', 'fourth'].includes(s.voice)), '… in its own voice')

  const deal = (listen, more = {}) => H.listenItems({ listen, seed: 5, want: 4, ...more })
  const clip = id => CLIPS.find(c => c.id === id)
  const of = level => CLIPS.filter(c => c.level === level).map(c => c.id)
  for (const [lv, level] of [[undefined, 1], [1, 1], [2, 2], [3, 2]]) {
    for (let seed = 1; seed <= 30; seed++) {
      const a = deal(lv && { lv }, { seed })
      ok(a.length === 4 && a.every(i => clip(i.id).level === level) && clip(a[0].id).place !== clip(a[2].id).place, `level ${lv}: two of level ${level}, in two places`)
    }
  }
  eq(deal({ lv: 1 }), deal({ lv: 1 }), 'the same paper for the same round')
  // heard before: only when nothing else is left, the oldest first, with the question that was not asked then
  const seen = Object.fromEntries(of(1).map((id, i) => [id, 20000 + i]))
  const { k101, k124, ...all } = seen
  eq(new Set(deal({ lv: 1, seen: all }).map(i => i.id)), new Set(['k101', 'k124']), 'the two that have not been heard')
  eq(new Set(deal({ lv: 1, seen: all }, { heard: ['k101'] }).map(i => i.id)), new Set(['k124', of(1).find(id => id in all)]), 'not one of today\'s station; the oldest instead')
  const again = deal({ lv: 1, seen })
  eq(again.map(i => i.id), ['k101', 'k101', 'k102', 'k102'], 'all heard: the two heard longest ago')
  eq(again[1].ask, clip('k101').details[1].q_zh, '… and the second question about them')
  eq(deal({ lv: 1 }, { heard: of(1) }), [], 'nothing left: nothing asked')
  // 訂正 shows the line that says so
  const about = c => H.listenItems({ listen: { lv: c.level, seen: Object.fromEntries(of(c.level).filter(id => id !== c.id).map(id => [id, 1])) }, seed: 1, want: 2 })
  for (const c of CLIPS) {
    for (const i of about(c)) {
      const f = H.followFor(i, { given: 'x', right: i.options[i.answer] })
      ok(i.id === c.id && f.reason && f.reason.length <= 26 && c.lines.some(l => l.en === f.evidence.en) && f.evidence.voice, `${c.id} ${i.part}: ${f.reason}`)
    }
  }
  // … also where it is not the first line that says what they talk about
  for (const [id, word] of [['k118', '貴'], ['k204', '坐過頭'], ['k210', 'Kai'], ['k214', '黑']]) {
    const [topic] = about(clip(id))
    ok(!clip(id).lines[0].zh.includes(word) && clip(id).lines[topic.line].zh.includes(word), `${id}: ${topic.options[topic.answer]}, because ${clip(id).lines[topic.line].zh}`)
  }
}

/* ---- a learner with little ---- */
{
  const few = extra => composePaper({ ...ctx, cards: cards.slice(200, 207), reviews: [], skip: new Set(), lessons: [], ...extra }, providers)
  const a = few({ now: NOW })
  ok(a.items.length >= 7 && a.items.filter(i => i.section === 'words').length === 7, `seven words, no lessons: a short paper, not a crash (${a.items.length})`)
  const b = few({ lessons })
  ok(b.items.filter(i => i.section === 'lessons').length > PAPER.lessons, 'few words: more of the lessons')
  const silent = { ...providers, listen: () => [] }
  const c = composePaper({ ...ctx, lessons: [] }, silent)
  eq([c.items.length, c.items.every(i => i.section === 'words')], [PAPER_SIZE, true], 'no lessons, nothing to hear: thirty words')
  eq(composePaper({ ...ctx, cards: [], lessons: [] }, silent).items, [], 'nothing at all: nothing to ask')
  // right once, then any word learned
  const once = W.wordItems({ ...ctx, cards: cards.slice(180, 230), reviews: [], want: 40, seed: 2 })
  ok(once.length === 40 && once.filter(i => cardOf(i.id).lastGrade === 0).length === 10, 'too few right twice: right once, then any')
}
{
  const said = []
  const was = console.error
  console.error = (...a) => said.push(a.join(' '))
  const p = composePaper(ctx, { ...providers, lessons: () => { throw new Error('broken') } })
  console.error = was
  ok(p.items.length === PAPER_SIZE && !p.items.some(i => i.section === 'lessons') && /lessons.*broken/.test(said[0]), 'a part that fails is made up for with words, and is reported')
}

/* ---- while it is written ---- */
{
  let run = newRun(paper, NOW)
  eq([run.n, run.answers, run.spent, run.at], [3, [], 0, NOW], 'begun')
  for (let i = 0; i < 3; i++) run = withAnswer(run, { correct: i > 0, given: 'x', cause: 'meaning' }, i === 2 ? 40 * 60e3 : 9000)
  eq([run.answers.length, run.spent], [3, 18000 + 180_000], 'answers are added; a question left open over lunch counts three minutes')
  const stored = JSON.parse(JSON.stringify(run))
  eq(runOf(stored, 3), stored, 'the paper of this round is gone on with, on whatever day')
  eq([runOf(stored, 4), runOf(null, 3), runOf({ n: 3 }, 3), runOf({ n: 3, items: [], answers: [] }, 3)], [null, null, null, null], 'one of a round that is closed, or not a paper')
  ok(runKey('u1') !== runKey('u2'), 'one per learner')
}

/* ---- marking ---- */
{
  const items = [...paper.items]
  const answers = items.map((it, i) => (i % 5 === 0 ? { correct: false, cause: it.section === 'words' ? 'spelling' : 'lesson', given: 'a', right: 'b' } : { correct: true }))
  const s = scorePaper({ items, answers })
  eq([s.total, s.right, s.pct], [30, 24, 80], 'right answers of thirty')
  eq([s.sections.words, s.sections.lessons, s.sections.listen], [[14, 18], [6, 8], [4, 4]], 'part by part')
  eq(s.causes, { spelling: 4, lesson: 2 }, 'and what went wrong')
  // v7.3: a listening item whose sound could not be played is on neither side of the fraction
  const mute = scorePaper({ items, answers: answers.map((a, i) => (items[i].section === 'listen' ? { void: true, correct: false } : a)) })
  eq([mute.total, mute.right, mute.sections.listen], [26, 20, undefined], 'an item nobody heard is not counted')
  eq([scorePaper({ items, answers: items.map(() => ({ void: true })) }).pct, scorePaper({ items: [], answers: [] }).total], [0, 0], 'nothing that could be asked: 0 of 0, not a crash')
  eq(scorePaper({ items, answers: [] }).pct, 0, 'an item without an answer is not right')

  // 訂正: eight at most, each word or lesson once before any comes twice, in the paper's order
  const wrong = items.map(() => ({ correct: false, cause: 'x' }))
  const fix = missedOf({ items, answers: wrong })
  eq([fix.length, FIX_MAX], [8, 8], 'eight at most')
  ok(fix.every((x, k) => !k || x.i > fix[k - 1].i), 'in the order they were asked')
  const twice = [{ type: 'lesson', id: 'g01' }, { type: 'lesson', id: 'g01' }, { type: 'word', id: 1 }, { type: 'word', id: 2 }]
  eq(missedOf({ items: twice, answers: twice.map(() => ({ correct: false })) }, 3).map(x => x.i), [0, 2, 3], 'two of one lesson: the second only if there is room')
  eq(missedOf({ items: twice, answers: [{ correct: true }, { void: true }, { correct: false }] }).map(x => x.i), [2], 'not the right ones, not the unheard, not the unanswered')
}

/* ---- 訂正: every kind of item has something to show ---- */
{
  const at = k => paper.items.find(i => i.section === k)
  for (const [k, P] of [['words', W], ['lessons', L], ['listen', H]]) {
    const it = at(k)
    const f = P.followFor(it, { given: it.options?.[(it.answer + 1) % 4] || it.q?.item.options?.[(it.q.item.answer + 1) % it.q.item.options.length] || 'abc', right: 'right', cause: 'meaning' })
    ok(f.cause && f.ref && f.src === 'paper' && f.right === 'right' && typeof f.mine === 'string' && typeof f.reason === 'string' && 'q' in f, `${k}: the follow-up has the shape the component takes`)
  }
  eq(W.followFor({ id: 12 }, { given: 'a', right: 'b', cause: 'spelling' }).ref, 'word:12', 'a word names itself')
}

console.log(`paper: ${n} checks ok (${part('words').map(i => i.mode).join(' ')})`)
