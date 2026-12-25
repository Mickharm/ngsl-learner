/**
 * Vocabulary scheduler v2 — behaviour that the learner would notice if it broke.
 *
 * Every assertion here encodes a promise the UI makes: a word answered only by
 * recognition never vanishes for a month, a wrong answer makes the next task
 * easier and the gap shorter, a converted SM-2 card keeps its due date, and
 * nothing is ever scheduled for "later today".
 */
import assert from 'node:assert/strict'
import {
  scheduleWord, migrateLegacy, ladderOf, isV2, isMasteredV2, retrievabilityV2, worthOf, spellHow, WORTH, CHUNK_CAP_DAYS,
  gradeFromAnswer, modeFor, clozeSentence, easeToDifficulty, LADDER_CAP_DAYS, LAPSE_CAP_DAYS, V2_BASE
} from '../src/lib/wordsrs.js'
import { GRADE, STATE, newCard } from '../src/lib/srs.js'

const DAY = 86400000
const T0 = Date.parse('2026-11-01T09:00:00+08:00')
let n = 0
function ok (c, m) { assert.ok(c, m); n++ }
function eq (a, b, m) { assert.equal(a, b, m); n++ }

/* ---- a new word ---- */
{
  const c0 = newCard(7, T0)
  const c1 = scheduleWord(c0, GRADE.GOOD, T0, { level: 0 })
  ok(isV2(c1), 'graded card is v2')
  eq(ladderOf(c1), 1, 'correct at level 0 climbs to 1')
  ok(c1.dueAt - T0 >= 0.9 * DAY, 'never due later the same day')
  ok(c1.dueAt - T0 <= LADDER_CAP_DAYS[1] * DAY + 1, 'level-1 cap holds')
  eq(c1.state, STATE.REVIEW, 'day-scale only: straight to review')
  eq(c1.reps, 1)
  eq(c1.lapses, 0, 'failing a NEW card is not a lapse')

  const again = scheduleWord(c0, GRADE.AGAIN, T0, { level: 0 })
  eq(ladderOf(again), 0, 'level never below 0')
  ok(again.dueAt - T0 >= 0.9 * DAY && again.dueAt - T0 <= 1.6 * DAY, 'a missed new word comes back tomorrow')
  eq(again.lapses, 0)
}

/* ---- recognition alone cannot earn a long gap ---- */
{
  // Answer correctly forever but never get past the recognition rungs.
  let c = newCard(9, T0)
  let t = T0
  for (let i = 0; i < 12; i++) {
    c = scheduleWord(c, GRADE.GOOD, t, { level: 0 }) // always answered at level 0
    ok(c.dueAt - t <= LADDER_CAP_DAYS[1] * DAY + 1, `recognition-only answer ${i} stays within ${LADDER_CAP_DAYS[1]} days`)
    t = c.dueAt
  }
  ok(!isMasteredV2(c), 'recognition-only word is never "mastered"')
}

/* ---- climbing the ladder unlocks longer gaps ---- */
{
  let c = newCard(11, T0)
  let t = T0
  const gaps = []
  for (let i = 0; i < 8; i++) {
    c = scheduleWord(c, GRADE.GOOD, t)
    gaps.push((c.dueAt - t) / DAY)
    t = c.dueAt
  }
  eq(ladderOf(c), 4, 'eight clean answers reach the top rung')
  ok(gaps.at(-1) > gaps[0] * 4, `gaps grow (${gaps.map(g => g.toFixed(1)).join(', ')})`)
  ok(isMasteredV2(c), 'a word produced in context and lasting 3+ weeks is mastered')

  // then forget it
  const lapsed = scheduleWord(c, GRADE.AGAIN, t)
  eq(ladderOf(lapsed), 3, 'a miss drops one rung, not to the floor')
  eq(lapsed.lapses, c.lapses + 1, 'a miss on a review card is a lapse')
  ok(lapsed.intervalDays < c.intervalDays, 'stability falls after a lapse')
  ok(lapsed.dueAt - t <= LAPSE_CAP_DAYS * DAY + 1, `a lapsed word is rechecked within ${LAPSE_CAP_DAYS} days (got ${((lapsed.dueAt - t) / DAY).toFixed(1)} d)`)
  ok(lapsed.dueAt - t >= 0.9 * DAY, 'but not later today')
}

/* ---- HARD grows slower than GOOD ---- */
{
  let g = newCard(13, T0); let h = newCard(13, T0)
  g = scheduleWord(g, GRADE.GOOD, T0); h = scheduleWord(h, GRADE.GOOD, T0)
  const t = g.dueAt
  const g2 = scheduleWord(g, GRADE.GOOD, t)
  const h2 = scheduleWord(h, GRADE.HARD, t)
  ok(h2.intervalDays < g2.intervalDays, 'HARD → smaller stability than GOOD')
  ok(h2.ease > g2.ease, 'HARD → higher difficulty than GOOD')
}

/* ---- legacy SM-2 conversion ---- */
{
  const legacy = {
    wordId: 21, state: STATE.REVIEW, ease: 2.2, intervalDays: 16, stepIndex: 0,
    dueAt: T0 + 3 * DAY, reps: 6, lapses: 1, streak: 3, lastGrade: GRADE.GOOD,
    lastReviewedAt: T0 - 13 * DAY, introducedAt: T0 - 40 * DAY
  }
  ok(!isV2(legacy), 'step_index 0 is legacy')
  const m = migrateLegacy(legacy)
  ok(isV2(m), 'migrated card is v2')
  eq(m.dueAt, legacy.dueAt, 'conversion keeps the due date')
  eq(ladderOf(m), 2, '16-day legacy interval starts at level 2')
  eq(m.intervalDays, 8, 'stability = half the SM-2 interval')
  ok(Math.abs(m.ease - easeToDifficulty(2.2)) < 1e-9, 'ease mapped to difficulty')
  eq(m.lapses, 1); eq(m.reps, 6)
  eq(migrateLegacy(m), m, 'migration is idempotent')

  // A legacy learning-step card (mid-session in the old app) converts safely.
  const learning = { ...legacy, state: STATE.LEARNING, intervalDays: 0, stepIndex: 1 }
  const ml = migrateLegacy(learning)
  eq(ml.state, STATE.REVIEW); eq(ladderOf(ml), 0)
  ok(ml.intervalDays >= 0.5, 'learning card gets a floor stability')

  // ease direction: low SM-2 ease is a hard word → high difficulty
  ok(easeToDifficulty(1.3) > easeToDifficulty(2.5) && easeToDifficulty(2.5) > easeToDifficulty(3.0), 'ease ↔ difficulty is monotone decreasing')
  ok(easeToDifficulty(1.3) <= 10 && easeToDifficulty(3.0) >= 1, 'difficulty in [1,10]')

  // grading a legacy card works and yields v2
  const g = scheduleWord(legacy, GRADE.GOOD, T0 + 3 * DAY)
  ok(isV2(g) && ladderOf(g) === 3, 'graded legacy card climbs from its converted level')
}

/* ---- retrievability ---- */
{
  let c = scheduleWord(newCard(31, T0), GRADE.GOOD, T0)
  const r0 = retrievabilityV2(c, T0 + 1000)
  const r1 = retrievabilityV2(c, T0 + 10 * DAY)
  ok(r0 > 0.98, 'just reviewed ≈ 1')
  ok(r1 < r0 && r1 > 0, 'retrievability decays')
  eq(retrievabilityV2(newCard(32, T0), T0), 0, 'a new card has nothing to retrieve')
}

/* ---- grading from measured answers ---- */
eq(gradeFromAnswer({ correct: false }), GRADE.AGAIN)
eq(gradeFromAnswer({ correct: true, elapsedMs: 2000, mode: 'meaning' }), GRADE.GOOD)
eq(gradeFromAnswer({ correct: true, elapsedMs: 20000, mode: 'meaning' }), GRADE.HARD, 'slow recognition is HARD')
eq(gradeFromAnswer({ correct: true, elapsedMs: 20000, mode: 'spell' }), GRADE.GOOD, 'spelling is allowed to take longer')
eq(gradeFromAnswer({ correct: true, hinted: true }), GRADE.HARD, 'a hint caps at HARD')
for (const mode of ['meaning', 'listen', 'recall', 'spell', 'cloze']) {
  ok(gradeFromAnswer({ correct: true, elapsedMs: 0, mode }) !== GRADE.EASY, `games never award EASY (${mode})`)
}

/* ---- v9: what an answer is worth, screen by screen (the whole table, written out) ---- */
{
  const { AGAIN, HARD, GOOD } = GRADE
  const on = rung => ({ ...newCard(1, T0 - 40 * DAY), state: STATE.REVIEW, ease: 5, intervalDays: 40, stepIndex: V2_BASE + rung, reps: 6, streak: 3, lastReviewedAt: T0 - 30 * DAY, introducedAt: T0 - 200 * DAY, dueAt: T0 })
  const right = { correct: true, elapsedMs: 4000 }; const slow = { correct: true, elapsedMs: 60000 }; const helped = { correct: true, hinted: true, elapsedMs: 4000 }
  const wrong = { correct: false, elapsedMs: 4000 }; const idk = { correct: false, unknown: true, elapsedMs: 4000 }
  const table = [
    // screen   rung  answer          mode       grade  → rung  due within
    ['group', 0, right, 'meaning', GOOD, 1, LADDER_CAP_DAYS[1]],
    ['group', 0, slow, 'meaning', GOOD, 1, LADDER_CAP_DAYS[1]],          // no slow grade where several words are on a screen
    ['group', 0, wrong, 'meaning', AGAIN, 0, LAPSE_CAP_DAYS],
    ['group', 0, idk, 'meaning', AGAIN, 0, LAPSE_CAP_DAYS],
    ['group', 1, right, 'listen', GOOD, 2, LADDER_CAP_DAYS[2]],
    ['group', 1, wrong, 'listen', AGAIN, 0, LAPSE_CAP_DAYS],
    ['group', 1, idk, 'listen', AGAIN, 1, LAPSE_CAP_DAYS],
    ['group', 2, right, 'recall', GOOD, 3, LADDER_CAP_DAYS[3]],
    ['group', 2, slow, 'recall', GOOD, 3, LADDER_CAP_DAYS[3]],
    ['group', 2, wrong, 'recall', AGAIN, 1, LAPSE_CAP_DAYS],
    ['group', 2, idk, 'recall', AGAIN, 2, LAPSE_CAP_DAYS],
    ['one', 0, right, 'meaning', GOOD, 1, LADDER_CAP_DAYS[1]],
    ['one', 2, slow, 'recall', HARD, 3, LADDER_CAP_DAYS[3]],
    ['one', 1, wrong, 'listen', AGAIN, 0, LAPSE_CAP_DAYS],
    ['chunk', 3, right, 'chunk', HARD, 3, CHUNK_CAP_DAYS],               // level A: the rung is kept, back in three days
    ['chunk', 3, slow, 'chunk', HARD, 3, CHUNK_CAP_DAYS],
    ['chunk', 3, wrong, 'chunk', AGAIN, 2, LAPSE_CAP_DAYS],
    ['chunk', 3, idk, 'chunk', AGAIN, 3, LAPSE_CAP_DAYS],
    ['spell', 3, right, 'spell', GOOD, 4, LADDER_CAP_DAYS[4]],           // level B: climbs
    ['spell', 3, slow, 'spell', GOOD, 4, LADDER_CAP_DAYS[4]],
    ['spell', 3, wrong, 'spell', AGAIN, 2, LAPSE_CAP_DAYS],
    ['spell', 3, idk, 'spell', AGAIN, 3, LAPSE_CAP_DAYS],
    ['one', 4, right, 'cloze', GOOD, 4, LADDER_CAP_DAYS[4]],
    ['one', 4, slow, 'cloze', HARD, 4, LADDER_CAP_DAYS[4]],
    ['one', 4, helped, 'cloze', HARD, 4, LADDER_CAP_DAYS[4]],
    ['one', 4, wrong, 'cloze', AGAIN, 3, LAPSE_CAP_DAYS],
    ['one', 4, idk, 'cloze', AGAIN, 4, LAPSE_CAP_DAYS],
    // the paper asks below where the word stands: its interval grows, its rung stays; wrong, one rung down
    ['paper', 3, { ...right, mode: 'recall' }, 'recall', GOOD, 3, LADDER_CAP_DAYS[3]],
    ['paper', 3, { ...wrong, mode: 'recall' }, 'recall', AGAIN, 2, LAPSE_CAP_DAYS],
    ['paper', 3, { ...idk, mode: 'recall' }, 'recall', AGAIN, 3, LAPSE_CAP_DAYS],
    ['paper', 4, { ...right, mode: 'cloze' }, 'cloze', GOOD, 4, LADDER_CAP_DAYS[4]]
  ]
  for (const [how, rung, a, mode, grade, to, days] of table) {
    const tag = `${how}, rung ${rung}, ${a.unknown ? '不認得' : a.correct ? (a.hinted ? 'helped' : a.elapsedMs > 9000 ? 'slow' : 'right') : 'wrong'}`
    const card = on(rung)
    const w = worthOf(how, card, a)
    eq(w.grade, grade, `${tag}: the grade`)
    eq(w.opts.mode, mode, `${tag}: what the review log is told`)
    const next = scheduleWord(card, w.grade, T0, w.opts)
    eq(ladderOf(next), to, `${tag}: rung ${rung} → ${to}`)
    ok(next.dueAt - T0 <= days * DAY + 1 && next.dueAt - T0 >= 0.9 * DAY, `${tag}: due within ${days} days, never today (${((next.dueAt - T0) / DAY).toFixed(1)})`)
    ok(a.correct ? next.intervalDays > card.intervalDays : next.intervalDays < card.intervalDays, `${tag}: the memory grows on a right answer and shrinks on a wrong one`)
  }
  // the first review of a new word: level 0 whatever screen it was, no hold
  for (const [a, grade, to] of [[right, GOOD, 1], [wrong, AGAIN, 0], [idk, AGAIN, 0]]) {
    const w = worthOf('learn', newCard(5, T0), a)
    eq([w.grade, w.opts.mode, w.opts.level, w.opts.hold].join(), [grade, 'learn', 0, false].join(), 'a new word built from its chunks')
    const c = scheduleWord(newCard(5, T0), w.grade, T0, w.opts)
    eq(ladderOf(c), to, 'a new word starts on rung 0, right on rung 1')
    ok(c.dueAt - T0 <= LADDER_CAP_DAYS[1] * DAY + 1, '… and is back within four days')
  }
  eq(Object.keys(WORTH).sort().join(), 'chunk,group,learn,one,paper,spell', 'every way a word is asked is in the table above')
  // spelled right from its chunks: back in three days at the latest, however strong the memory
  const strong = scheduleWord({ ...on(3), intervalDays: 300 }, HARD, T0, worthOf('chunk', on(3), right).opts)
  ok(strong.dueAt - T0 <= CHUNK_CAP_DAYS * DAY && ladderOf(strong) === 3, 'three days, on the same rung')
}

/* ---- v9: from its chunks, or from its letters? ---- */
{
  const c = { wordId: 7, state: STATE.REVIEW, stepIndex: V2_BASE + 3 }
  const row = (mode, grade, word_id = 7) => ({ word_id, mode, grade })
  eq(spellHow(c, []), 'chunk', 'never spelled: from its chunks')
  eq(spellHow(c, [row('spell', GRADE.AGAIN), row('chunk', GRADE.AGAIN), row('learn', GRADE.GOOD), row('recall', GRADE.GOOD), row('spell', GRADE.GOOD, 8)]), 'chunk', 'wrong, or right at something else, or another word: still from its chunks')
  eq(spellHow(c, [row('chunk', GRADE.HARD)]), 'spell', 'built once from its chunks: now from its letters')
  eq(spellHow(c, [row('spell', GRADE.GOOD)]), 'spell', 'spelled under v8 already')
  eq(spellHow({ ...c, stepIndex: V2_BASE + 4 }, []), 'spell', 'on the top rung it has been spelled')
}

/* ---- v9: 熟練 is the top rung ---- */
{
  const c = rung => ({ state: STATE.REVIEW, intervalDays: 30, stepIndex: V2_BASE + rung })
  eq([0, 1, 2, 3, 4].map(r => isMasteredV2(c(r))).join(), 'false,false,false,false,true', 'three weeks and the top rung; not on the spelling rung, which it reaches by being recognised')
  ok(!isMasteredV2({ ...c(4), intervalDays: 20.9 }) && isMasteredV2({ ...c(4), intervalDays: 21 }), 'three weeks')
  ok(!isMasteredV2({ state: STATE.REVIEW, intervalDays: 100, stepIndex: 0 }), 'an old card that lasted long was never spelled')
}

/* ---- task selection falls back on missing data ---- */
{
  const word = {
    headword: 'arrive', family: ['arrives', 'arrived', 'arriving'],
    meanings: [{ pos: 'v.', zh: '抵達' }],
    examples: [{ en: 'The train arrived ten minutes late.', zh: '火車晚了十分鐘到。' }]
  }
  const at = lvl => ({ ...newCard(1, T0), state: STATE.REVIEW, intervalDays: 3, stepIndex: V2_BASE + lvl })
  eq(modeFor(at(0), word), 'meaning'); eq(modeFor(at(1), word), 'listen'); eq(modeFor(at(2), word), 'recall')
  eq(modeFor(at(3), word), 'spell'); eq(modeFor(at(4), word), 'cloze')
  const noEx = { ...word, examples: [] }
  eq(modeFor(at(4), noEx), 'spell', 'no example sentence → spell instead of cloze')
  eq(modeFor(at(2), { ...word, meanings: [] }), null, 'no meaning → cannot be played')
  const cz = clozeSentence(word)
  eq(cz.answer, 'arrived', 'cloze finds the inflected form')
  eq(cz.before + cz.answer + cz.after, word.examples[0].en, 'cloze pieces rejoin')
  eq(clozeSentence({ ...word, examples: [{ en: 'We got there late.', zh: '' }] }), null, 'no form present → no cloze')
  eq(modeFor(at(3), { ...word, headword: "o'clock" }), 'recall', 'non-letter headword is not spelled with tiles')
}

/* ---- a 120-day simulation: workload stays bounded, retention near target ---- */
{
  // A learner who recalls with the probability FSRS predicts, 10 new words a day.
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cards = new Map()
  let maxDue = 0
  let correct = 0; let total = 0
  for (let day = 0; day < 120; day++) {
    const now = T0 + day * DAY
    let due = 0
    for (const [id, c] of cards) {
      if (c.dueAt > now) continue
      due++
      const p = retrievabilityV2(c, now)
      const hit = rand() < p
      total++; if (hit) correct++
      cards.set(id, scheduleWord(c, hit ? GRADE.GOOD : GRADE.AGAIN, now))
    }
    maxDue = Math.max(maxDue, due)
    for (let k = 0; k < 10; k++) {
      const id = day * 10 + k
      cards.set(id, scheduleWord(newCard(id, now), rand() < 0.8 ? GRADE.GOOD : GRADE.AGAIN, now, { level: 0 }))
    }
  }
  const acc = correct / total
  ok(acc > 0.8 && acc < 0.97, `simulated review accuracy near target (got ${(acc * 100).toFixed(1)}%)`)
  ok(maxDue < 160, `daily review load stays bounded at 10 new/day (peak ${maxDue})`)
  const mastered = [...cards.values()].filter(isMasteredV2).length
  ok(mastered > 300, `words reach mastery over 4 months (got ${mastered}/1200)`)
  console.log(`  sim: accuracy ${(acc * 100).toFixed(1)}%, peak daily reviews ${maxDue}, mastered ${mastered}/1200`)
}

console.log(`wordsrs: ${n} checks ok`)
