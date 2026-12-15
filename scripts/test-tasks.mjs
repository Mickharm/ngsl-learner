/**
 * v7: every task the vocabulary ladder can ask, played from the bundled
 * dictionary — each word, each rung, each wrong answer — to pin the rules the
 * redesign exists for:
 *
 *   · a choice has exactly one right answer, and nothing else on offer could
 *     also be right (no relative of the answer under a gloss; no second
 *     option with the answer's meaning);
 *   · a sentence task really contains the word, cut exactly at it;
 *   · every wrong answer gets a cause and a headline (never a bare "wrong").
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import { makeForms } from '../src/lib/forms.js'
import { taskFor, makeFrames, judge, linksOf, clozeVariants, cutColloc, fullGloss, posKey } from '../src/lib/tasks.js'
import { diagnose, feedbackFor, spellDiff, letterContrast, summarize, CAUSES } from '../src/lib/explain.js'
import { slotReason } from '../src/lib/slot.js'
import { glossOf } from '../src/lib/game.js'
import { LADDER, scheduleWord, ladderOf, gradeFromAnswer, clozeSentences, LADDER_CAP_DAYS } from '../src/lib/wordsrs.js'
import { GRADE, newCard } from '../src/lib/srs.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
const affix = read('src/data/affix.json')
const forms = makeForms({ raw: WORDFORMS, base, affix })

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }

const words = base.filter(b => seed[b.id]).map(b => ({
  id: b.id, headword: b.h, band: b.b, family: b.f || [], ...seed[b.id], enriched: true
}))
const byHead = new Map(words.map(w => [w.headword.toLowerCase(), w]))
const zhOf = h => (byHead.get(String(h).toLowerCase()) ? glossOf(byHead.get(String(h).toLowerCase())) : '')
ok(words.length >= 200, `the dictionary is there (${words.length} words)`)
const frames = makeFrames(words)

/* ---------------- every word, every rung ---------------- */
const MODES = LADDER.map(l => l.key)
const kinds = {}
let cued = 0; let cueable = 0; let withFamilyOption = 0; let picks = 0
let collocs = 0; let withAlso = 0; let withTwin = 0
// a moving window of the list as the pool, the way a learner's deck is
for (const [i, w] of words.entries()) {
  const pool = words.slice(Math.max(0, i - 120), i + 120)
  for (const mode of MODES) {
    for (const turn of [0, 1, 2]) {
      const tag = () => `${w.headword} ${mode} turn ${turn}`
      const t = taskFor({ word: w, mode, pool, forms, frames, seed: w.id * 31 + turn, turn })
      kinds[t.kind] = (kinds[t.kind] || 0) + 1
      ok(t.label && t.headword === w.headword.toLowerCase(), () => `${tag()}: labelled`)

      if (t.options) {
        ok(t.options.length >= 3 && t.options.length <= 4, () => `${tag()}: 3–4 options (${t.options.length})`)
        ok(t.options.filter(o => o.correct).length === 1, () => `${tag()}: exactly one right option`)
        const texts = t.options.map(o => String(o.text ?? o.zh))
        ok(new Set(texts).size === texts.length, () => `${tag()}: options distinct: ${texts.join(' | ')}`)
        const right = t.options.find(o => o.correct)
        if (t.kind === 'sense' || t.kind === 'word' || t.kind === 'listen') {
          const a = glossOf(w)
          for (const o of t.options.filter(x => !x.correct)) {
            const ow = pool.find(x => x.id === o.id)
            ok(ow && !forms.related(w.headword, ow.headword), () => `${tag()}: no relative among the meanings (${ow?.headword})`)
            const z = glossOf(ow)
            ok(z !== a && !z.includes(a) && !a.includes(z), () => `${tag()}: no second option with the answer's meaning (${ow.headword} ${z} vs ${a})`)
          }
        } else if (t.kind === 'gloss') {
          for (const o of t.options.filter(x => !x.correct)) ok(!forms.related(w.headword, o.text), () => `${tag()}: a gloss never offers a relative (${o.text})`)
          ok(right.text === w.headword.toLowerCase(), () => `${tag()}: the headword is the answer`)
        } else {
          // pick: relatives ARE offered; exactly the headword is right
          picks++
          ok(t.sentence, () => `${tag()}: has its sentence`)
          ok(right.text === w.headword.toLowerCase(), () => `${tag()}: the headword is the answer`)
          if (t.options.some(o => o.rel === 'family')) withFamilyOption++
          for (const o of t.options.filter(x => x.rel === 'family')) ok(t.posKey && forms.related(w.headword, o.text) && forms.posOf(o.text) && forms.posOf(o.text) !== t.posKey, () => `${tag()}: a family option is a relative in a part of speech the sentence does not take (${o.text} vs ${t.posKey})`)
          for (const o of t.options.filter(x => x.rel !== 'family' && !x.correct)) {
            const ow = byHead.get(o.text)
            ok(ow && glossOf(ow) !== glossOf(w), () => `${tag()}: other options mean something else (${o.text})`)
          }
        }
        // every option, picked: a verdict, a cause, a headline
        t.options.forEach((o, k) => {
          const v = judge(t, { optionIndex: k })
          ok(v.correct === !!o.correct, () => `${tag()}: judge agrees with the option`)
          const other = o.id && o.id !== w.id ? pool.find(x => x.id === o.id) : null
          const f = feedbackFor({ task: t, verdict: v, word: w, other, forms, zhOf })
          if (v.correct) ok(f.cause === null, () => `${tag()}: a right pick has no cause`)
          else ok(CAUSES[f.cause] && f.headline.length > 4, () => `${tag()}: a wrong pick (${o.text ?? o.zh}) is told why — ${f.cause}: ${f.headline}`)
          if (!v.correct && t.kind === 'pick' && o.rel === 'family') {
            ok(f.cause === 'family' && f.formTable && f.why, () => `${tag()}: a relative picked → the part-of-speech lesson`)
            cueable++; if (f.cueFound) cued++
          }
        })
      }

      if (t.sentence) {
        const s = t.sentence
        ok(s.before + s.answer + s.after === s.en, () => `${tag()}: the sentence is cut exactly at the word`)
        ok([w.headword.toLowerCase(), ...w.family.map(f => String(f).toLowerCase())].includes(s.answer.toLowerCase()), () => `${tag()}: the gap is a form of the word (${s.answer})`)
      }

      if (t.kind === 'spell') {
        const letters = t.tiles.map(x => x.ch).sort().join('')
        ok(t.target.split('').every(ch => letters.includes(ch)) && t.tiles.length > t.target.length, () => `${tag()}: tiles hold the word plus decoys`)
        ok(t.tiles.map(x => x.ch).join('') !== t.target || t.target.length < 2, () => `${tag()}: tiles are not already in order`)
        ok(judge(t, { text: t.target }).correct && !judge(t, { text: t.target.slice(0, -1) }).correct, () => `${tag()}: spelling is judged`)
      }
      if (t.kind === 'type') {
        ok(judge(t, { text: ` ${t.sentence.answer}. ` }).correct, () => `${tag()}: the sentence's form is accepted`)
        const slip = judge(t, { text: w.headword })
        ok(slip.correct, () => `${tag()}: the bare headword is accepted`)
        if (t.sentence.answer.toLowerCase() !== w.headword.toLowerCase()) ok(slip.formSlip && slip.hinted, () => `${tag()}: … as a form slip, graded as hinted`)
        const miss = judge(t, { text: 'zzzz' })
        ok(!miss.correct && CAUSES[diagnose({ task: t, verdict: miss, word: w, forms })], () => `${tag()}: nonsense is wrong, with a cause`)
        // the first letter is printed in the gap; typing only the rest is the same answer
        ok(t.cue === t.target[0], () => `${tag()}: the first letter is given (${t.cue})`)
        if (t.target.length > 1) ok(judge(t, { text: t.target.slice(1) }).correct, () => `${tag()}: the word typed without its printed letter is accepted`)
        ok(judge(t, { text: t.target.slice(2), cue: t.target.slice(0, 2) }).correct, () => `${tag()}: … and without two, when two are printed`)
      }
      if (t.kind === 'form') {
        ok(t.from && t.from.pos && t.from.pos !== t.posKey && forms.related(w.headword, t.from.w), () => `${tag()}: starts from a relative in another part of speech`)
        ok(judge(t, { text: t.sentence.answer }).correct, () => `${tag()}: the sentence's form is the answer`)
        const v = judge(t, { text: t.from.w })
        ok(!v.correct && diagnose({ task: t, verdict: v, word: w, forms }) === 'family', () => `${tag()}: typing the relative back is a part-of-speech miss`)
      }
      if (t.kind === 'colloc') {
        const c = t.colloc
        ok(c.before + c.answer + c.after === c.en && /[a-z]/i.test(c.before + c.after), () => `${tag()}: the collocation is cut at the word and is more than the word`)
        ok(judge(t, { text: c.answer }).correct, () => `${tag()}: its word is the answer`)
        ok(t.cue === t.target[0] && judge(t, { text: t.target.slice(1) }).correct, () => `${tag()}: the first letter is given, and need not be typed again`)
        // another word of the dictionary that makes the same phrase with the same
        // meaning is never simply wrong: right (same letter) or "right too" (another)
        collocs++
        const mates = frames.mates(c)
        for (const m of mates) {
          const v = judge(t, { text: m })
          ok(m[0] === t.cue ? v.correct : (v.also && !v.correct), () => `${tag()}: "${c.before}${m}${c.after}" (${c.zh}) is ${m[0] === t.cue ? 'accepted' : 'answered "right too"'}`)
        }
        if (t.alsoOk.length) withAlso++
        if (t.accept.length > 1) withTwin++
        ok(!t.alsoOk.includes(t.target) && t.alsoOk.every(m => m[0] !== t.cue), () => `${tag()}: the answer is not its own alternative`)
        ok(!judge(t, { text: 'zzzz' }).also, () => `${tag()}: nonsense is not "right too"`)
      }
      if (t.kind !== 'type' && t.kind !== 'colloc') ok(!t.cue && !t.alsoOk.length, () => `${tag()}: no letter is given away on this rung`)

      // a right answer has its sheet too (the word's links), also on a card that keeps being missed
      const vr = judge(t, t.options ? { optionIndex: t.options.findIndex(o => o.correct) } : { text: t.target })
      ok(vr.correct && !!feedbackFor({ task: t, verdict: vr, word: w, forms, zhOf, card: { lapses: 3, step_index: 102 } }), () => `${tag()}: the right answer is right, and its sheet can be built`)

      // 不知道 is always possible, always a miss, always explained
      const u = judge(t, { unknown: true })
      const fu = feedbackFor({ task: t, verdict: u, word: w, forms, zhOf })
      ok(!u.correct && u.unknown && fu.cause === 'unknown' && fu.headline, () => `${tag()}: 不知道 is explained`)
    }
  }
}
ok(Object.keys(kinds).length >= 8, `the ladder asks in many shapes: ${JSON.stringify(kinds)}`)
ok(withAlso > 0 && withTwin >= 0, `collocation items: ${collocs}; ${withAlso} have another right phrase (answered "right too"), ${withTwin} accept a second word with the same first letter`)
console.log(`  collocation items ${collocs}: ${withAlso} with a "right too" alternative, ${withTwin} accepting a same-letter twin`)
{
  const typical = byHead.get('typical'); const classic = byHead.get('classic')
  if (typical && classic) {
    for (let turn = 0; turn < 6; turn++) {
      const t = taskFor({ word: typical, mode: 'cloze', pool: words.slice(0, 50), forms, frames, variant: 'colloc', turn })
      if (t.kind === 'colloc' && /example/.test(t.colloc.en)) {
        const v = judge(t, { text: 'classic' })
        ok(v.also && !v.correct && judge(t, { text: 'typical' }).correct && judge(t, { text: 'ypical' }).correct, 'typical example: "classic" is right too, "typical" (or "ypical" after the printed t) is the answer')
      }
    }
  }
}
ok(withFamilyOption / picks > 0.25, `a good share of 句中選字 items offer the word's own relatives (${Math.round(withFamilyOption / picks * 100)}%)`)
ok(cueable === 0 || cued / cueable > 0.5, `most part-of-speech misses can point at the cue in the sentence (${cued}/${cueable})`)

/* ---------------- the complaint itself: 選擇 → choice or choose? ---------------- */
{
  const choice = byHead.get('choice'); const choose = byHead.get('choose')
  if (choice && choose) {
    const pool = words.slice(0, 700)
    ok(forms.related('choice', 'choose'), 'choice and choose are known to be relatives')
    for (let s = 1; s <= 40; s++) {
      // under a gloss alone (a word with no usable sentence): never both
      const bare = { ...choice, examples: [] }
      const g = taskFor({ word: bare, mode: 'recall', pool, forms, seed: s })
      ok(g.kind === 'gloss' && !g.options.some(o => o.text === 'choose'), '「選擇」alone never offers choose next to choice')
      const m = taskFor({ word: choose, mode: 'meaning', pool, forms, seed: s })
      ok(!m.options.some(o => o.id === choice.id), 'choose\'s meanings never include choice\'s')
    }
    // in a sentence: both offered, one right, and the reason is in the sentence
    const p = taskFor({ word: choice, mode: 'recall', pool, forms, seed: 3, turn: 0 })
    ok(p.kind === 'pick' && p.options.some(o => o.text === 'choose' && o.rel === 'family'), 'in a sentence, choose is offered against choice on purpose')
    const k = p.options.findIndex(o => o.text === 'choose')
    const f = feedbackFor({ task: p, verdict: judge(p, { optionIndex: k }), word: choice, other: choose, forms, zhOf })
    ok(f.cause === 'family' && /動詞/.test(f.headline) && /名詞/.test(f.headline), `picking it is explained as a part of speech: ${f.headline}`)
    ok(f.why.length > 8, `… with the reason from the sentence: ${p.sentence.en} → ${f.why}`)
    console.log(`  e.g. ${p.sentence.before}_____${p.sentence.after} [${p.options.map(o => o.text).join(' / ')}]\n       ${f.headline} ${f.why}`)
  }
}

/* ---------------- honesty: 不知道 / 用猜的 ---------------- */
{
  const now = Date.UTC(2026, 11, 1)
  let c = scheduleWord(newCard(1, now), GRADE.GOOD, now, { level: 2 })
  ok(ladderOf(c) === 3, 'a confident right answer climbs a rung')
  ok(ladderOf(scheduleWord(c, GRADE.AGAIN, now + 3 * 864e5)) === 2, 'a confident wrong answer costs a rung')
  ok(ladderOf(scheduleWord(c, GRADE.AGAIN, now + 3 * 864e5, { keepRung: true })) === 3, '不知道 (or a marked guess that misses) keeps the rung')
  ok(ladderOf(scheduleWord(c, GRADE.HARD, now + 3 * 864e5, { hold: true })) === 3, 'a guess that lands does not climb')
  const miss = scheduleWord(c, GRADE.AGAIN, now + 3 * 864e5, { keepRung: true })
  ok(miss.dueAt - (now + 3 * 864e5) <= 2.01 * 864e5 && miss.lapses === c.lapses + 1, '… and is still a miss for the schedule: back within two days')
  ok(gradeFromAnswer({ correct: true, guessed: true }) === GRADE.HARD && gradeFromAnswer({ correct: true }) === GRADE.GOOD && gradeFromAnswer({ correct: false, guessed: true }) === GRADE.AGAIN, 'a guess is graded HARD when right')
  ok(LADDER_CAP_DAYS.every((d, i) => i === 0 || d > LADDER_CAP_DAYS[i - 1]) && LADDER_CAP_DAYS[2] <= 8, 'recognition rungs cannot buy a long gap')
}

/* ---------------- spelling feedback ---------------- */
{
  const d = spellDiff('receive', 'recieve')
  ok(d.map(x => x.ch).join('') === 'receive' && d.filter(x => !x.ok).length <= 2 && d.filter(x => x.ok).length >= 5, `receive / recieve: ${d.map(x => (x.ok ? x.ch : x.ch.toUpperCase())).join('')}`)
  ok(spellDiff('available', 'avalable').filter(x => !x.ok).length === 1, 'one missing letter is one mark')
  ok(spellDiff('quiet', '').every(x => !x.ok), 'nothing typed: every letter is to learn')
  const [a, b] = letterContrast('quite', 'quiet')
  ok(a.some(x => x.diff) && b.some(x => x.diff) && a.filter(x => !x.diff).length >= 3, 'look-alikes show where they differ')
}

/* ---------------- the cue finder on real sentences ---------------- */
{
  let found = 0; let total = 0
  for (const w of words) {
    const pk = posKey(w, forms)
    if (!pk) continue
    for (const s of clozeSentences(w).slice(0, 1)) {
      // only sentences that use the first sense: the part of speech is known for those
      const ex = w.examples.find(e => e.en === s.en)
      if (ex?.m) continue
      total++
      if (slotReason(s.before, s.after, pk).found) found++
    }
  }
  ok(found / total > 0.5, `a cue is found for the right answer in most sentences (${found}/${total} = ${Math.round(found / total * 100)}%)`)
}

/* ---------------- the notebook's summary ---------------- */
{
  const now = Date.UTC(2026, 11, 4)
  const at = d => new Date(now - d * 864e5).toISOString()
  const rows = [
    { kind: 'word', ref_id: '10', payload: { cause: 'family' }, created_at: at(1) },
    { kind: 'word', ref_id: '10', payload: { cause: 'family' }, created_at: at(2) },
    { kind: 'word', ref_id: '11', payload: { cause: 'family' }, created_at: at(3) },
    { kind: 'word', ref_id: '12', payload: { cause: 'spelling' }, created_at: at(1) },
    { kind: 'word', ref_id: '13', payload: { mode: 'spell' }, created_at: at(5) },          // logged by v6
    { kind: 'listen', ref_id: '14', payload: {}, created_at: at(1) },
    { kind: 'word', ref_id: '15', payload: { cause: 'meaning' }, created_at: at(60) },      // too old
    { kind: 'grammar', ref_id: 'g01', payload: {}, created_at: at(1) }                      // not a word
  ]
  const r = summarize(rows, { now })
  ok(r.total === 6 && r.causes[0].key === 'family' && r.causes[0].n === 3, 'misses are counted by cause, most frequent first')
  ok(r.causes[0].wordIds.join() === '10,11', '… with the words behind each, the repeat offender first')
  ok(r.causes.find(c => c.key === 'spelling').n === 2 && r.causes.find(c => c.key === 'listening').n === 1, 'v6 rows and listening misses are placed too')
  ok(Math.abs(r.causes.reduce((a, c) => a + c.share, 0) - 1) < 1e-9, 'shares add up')
}

/* ---------------- v7.3.1: where the right meaning sits among the four ---------------- */
{
  // Until 7.3.1 the answer of 看句選義, 看字選義 and 聽音選義 was in the last place two times out of three (the
  // four kept the order nine candidates were drawn in). Over the whole dictionary, each place a quarter.
  const SEEDS = { 'the word id (盤點)': w => [w.id, 0], 'id × 31 + reps (the review)': w => [w.id * 31 + 2, 2], 'the paper': w => [70531 + w.id * 7 + 3, 1] }
  const ASK = {
    '看句選義': w => (clozeSentences(w).length ? { word: w, mode: 'meaning', kind: 'sense' } : null),
    '看字選義': w => ({ word: { ...w, examples: [] }, mode: 'meaning', kind: 'word' }),
    '聽音選義': w => ({ word: w, mode: 'listen', kind: 'listen' })
  }
  for (const [how, seedOf] of Object.entries(SEEDS)) {
    for (const [name, ask] of Object.entries(ASK)) {
      const at = [0, 0, 0, 0]; let four = 0
      for (const [i, w] of words.entries()) {
        const a = ask(w); if (!a) continue
        const pool = words.slice(Math.max(0, i - 120), i + 120)
        const [sd, turn] = seedOf(w)
        const t = taskFor({ word: a.word, mode: a.mode, pool, forms, frames, seed: sd, turn })
        if (t.kind !== a.kind || t.options.length !== 4) continue
        four++; at[t.options.findIndex(o => o.correct)]++
        if (i % 97 === 0) {
          // the same word, seed and turn: the same four in the same places (a re-render, the paper's review of misses)
          const again = taskFor({ word: a.word, mode: a.mode, pool, forms, frames, seed: sd, turn })
          ok(again.options.map(o => o.id).join() === t.options.map(o => o.id).join(), () => `${w.headword} ${name}: drawn twice, the four are in the same places`)
          // the order is its own: the four are the ones the draw gave, whatever place they are in
          const other = taskFor({ word: a.word, mode: a.mode, pool, forms, frames, seed: sd, turn: turn + 1 })
          ok([...other.options.map(o => o.id)].sort().join() === [...t.options.map(o => o.id)].sort().join() || a.kind === 'sense', () => `${w.headword} ${name}: another turn asks the same four (only their places and, in a sentence, the sentence change)`)
        }
      }
      const share = at.map(k => k / four)
      ok(four > 2000, () => `${name}, seeded by ${how}: nearly every word has four options (${four})`)
      ok(share.every(x => x >= 0.2 && x <= 0.3), () => `${name}, seeded by ${how}: the right meaning is in each of the four places 20–30% of the time — ${share.map(x => (x * 100).toFixed(1) + '%').join(' / ')}`)
    }
  }
  {
    // … and judge() still reads the option that was tapped
    const w = byHead.get('choose') || words[200]
    const t = taskFor({ word: { ...w, examples: [] }, mode: 'meaning', pool: words.slice(0, 300), forms, frames, seed: w.id })
    t.options.forEach((o, k) => ok(judge(t, { optionIndex: k }).correct === !!o.correct, `${w.headword}: option ${k} is judged as what it is`))
  }
}

console.log(`tasks: ${words.length} words × ${MODES.length} rungs × 3 turns — ${n} checks ok\n  kinds: ${JSON.stringify(kinds)}`)
