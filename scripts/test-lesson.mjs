/**
 * v9 — the lessons: which questions are asked (src/lib/lesson.js), the sub-rule tallies (src/lib/subs.js), and the
 * questions of the four kinds (grammarGames, partsGames, spellingGames).
 *
 *   node scripts/test-lesson.mjs
 *
 * Every question of every unit is prepared and missed in every way it can be: after each miss there must be a
 * reason that fits its line, and an example question with one right option.
 */
import { readFileSync } from 'node:fs'
import GRAMMAR from '../src/data/grammar.js'
import ESSENTIALS, { ESSENTIAL_BY_ID } from '../src/data/essentials.js'
import { UNITS as PARTS } from '../src/data/morphology.js'
import SPELLING from '../src/data/spelling.js'
import SPELLING_INDEX from '../src/data/spelling-index.js'
import VERB_LINES from '../src/data/verb-lines.js'
import RECORDED from '../src/data/recorded.js'
import { hasRecorded, setRecorded, setHeadwords } from '../src/lib/audioTts.js'
import { loadSpell, spellOf } from '../src/lib/spell.js'
import { wholeSentence } from '../src/lib/stem.js'
import { simplifiedIn } from '../src/lib/hant.js'
import { grammarSource, essentialsSource, solved, orderRight, blocksRight, PILES } from '../src/lib/grammarGames.js'
import { partsSource, cutsMatch } from '../src/lib/partsGames.js'
import { spellingSource } from '../src/lib/spellingGames.js'
import { composeLesson, pickOwn, pickEarlier, followFor, keyOf, OWN, EARLIER } from '../src/lib/lesson.js'
import { noteAnswer, noteShown, isWeak, weakSubs, refOf } from '../src/lib/subs.js'

let n = 0
const problems = []
const ok = (c, m) => { n++; if (!c) problems.push(m) }
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`)

const url = f => new URL('../' + f, import.meta.url)
const words = JSON.parse(readFileSync(url('src/data/words.base.json'), 'utf8'))
const heads = words.map(w => w.h)
const known = new Set(words.flatMap(w => [w.h, ...(w.f || [])]).map(x => x.toLowerCase()))
setRecorded(RECORDED)
setHeadwords(heads)
await loadSpell()

const spelling = spellingSource({ zhOf: w => `(${w})` })
const KINDS = [['grammar', grammarSource, GRAMMAR], ['essentials', essentialsSource, ESSENTIALS], ['parts', partsSource, PARTS], ['spelling', spelling, SPELLING]]
const LONG = ['order', 'blocks', 'sort', 'build', 'split']
/** What takes up the line: all but spaces and the English in backticks. */
const size = s => [...s.replace(/`[^`]*`/g, '').replace(/\s/g, '')].length
const plain = s => s.replace(/[`。]/g, '')
/** For finding words in a line: ' they invited us ' */
const english = s => { const t = String(s).toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim(); return t && ` ${t} ` }

/* ---------- every question, right and wrong ---------- */

const total = {}
const copied = {}
for (const [kind, source, units] of KINDS) {
  for (const u of units) {
    const bank = source.bank(u.id)
    ok(bank.length >= 8, `${u.id}: enough questions (${bank.length})`)
    ok(new Set(bank.map(q => q.key)).size === bank.length, `${u.id}: no key twice`)
    const card = source.card(u.id)
    ok(card.title && card.rule.length >= 1 && card.rule.length <= 3 && (card.eg.length === 2 || card.words.length >= 2), `${u.id}: the card has a rule and examples`)
    for (const [en] of card.eg) ok(/→/.test(en) || hasRecorded(en), `${u.id}: an example of the card is recorded — ${en}`)
    // (fetched ahead: without a recording it would be made by Gemini, and never played)
    for (const t of source.speech(u.id)) ok(hasRecorded(t), `${u.id}: what the lesson may say is recorded — ${t}`)

    for (const q0 of bank) {
      for (const seed of [3, 11]) {
        const q = source.prepare(q0, seed)
        const it = q.item
        const at = keyOf(q)
        eq(JSON.parse(JSON.stringify(q)), q, `${at}: plain JSON, so that a lesson can be left and taken up`)
        if (it.options && q.type !== 'timeline') {
          ok(new Set(it.options).size === it.options.length && it.options.length >= 2 && it.options.length <= 4, `${at}: two to four different options — ${it.options}`)
          ok(it.answer >= 0 && it.answer < it.options.length && it.options.every(Boolean), `${at}: one of them right`)
        }
        if (q.type === 'order') ok(orderRight(it, it.answer.split(' ')) && !orderRight(it, it.tiles) && [...it.tiles].sort().join() === [...it.tokens].sort().join(), `${at}: the tiles build the answer, and do not lie in its order — ${it.tiles}`)
        if (q.type === 'blocks') ok(blocksRight(it, it.blocks), `${at}: its own places are right`)
        if (q.type === 'split') {
          ok(cutsMatch(it, it.cuts), `${at}: its own cuts are right`)
          // every other way that is taken is made of pieces that mean something, and there are few of them
          ok(it.also.length < 6 && it.also.every(a => a.every((c, i) => c > (a[i - 1] || 1) && c < q.about.length) && a.join() !== it.cuts.join()), `${at}: ${JSON.stringify(it.also)}`)
          // (e·vent is cut there)
          ok(!cutsMatch(it, []) && (it.cuts[0] === 1 || (!cutsMatch(it, [1]) && !cutsMatch(it, [...it.cuts, 1]))), `${at}: a cut after the first letter is wrong`)
        }
        if (q.type === 'sort' && kind !== 'spelling') {
          ok(it.items.length >= 4 && it.items.length <= 6 && it.buckets.every(b => it.items.filter(x => x.b === b).length), `${at}: four to six words, none of the piles empty`)
        }
        if (q.type === 'sort' && kind === 'spelling') {
          ok(it.cards.length >= 5 && it.cards.length <= 6 && it.piles.length >= 2 && it.piles.every(p => it.cards.some(c => c.pile === p.id)), `${at}: five or six words, none of the piles empty`)
          ok(new Set(it.cards.map(c => c.say)).size === it.cards.length && it.cards.every(c => heads.includes(c.say) && c.text.includes('＿') && !c.text.includes(c.pile)), `${at}: headwords, each once, their letters taken out`)
        }

        const wrong = it.options ? it.options.map((o, i) => (it.pats ? it.pats[i] : o)).filter((o, i) => i !== it.answer) : ['']
        const cards = q.type !== 'sort' ? [null] : kind === 'spelling' ? it.cards : it.items.map(x => ({ sub: x.sub, say: x.t }))
        for (const c of cards) for (const chose of wrong) {
          const missed = c ? { ...q, sub: c.sub, about: c.say } : q
          const f = followFor(missed, { mine: 'x', right: 'y', chose }, { source, seed })
          total[kind] = (total[kind] || 0) + 1
          ok(f.reason && size(f.reason) <= 26, `${at}: a reason that fits its line (${size(f.reason || '')}) — ${f.reason}`)
          ok(!simplifiedIn(f.reason) && (f.reason.match(/`/g) || []).length % 2 === 0, `${at}: the reason is typeset — ${f.reason}`)
          ok(f.ref === refOf(missed.unit, missed.sub) && f.cause === 'rule', `${at}: filed under its sub-rule`)
          const more = source.note(missed, chose)
          ok(more.lines.length && more.lines.every(l => plain(l) !== plain(f.reason) && (l.match(/`/g) || []).length % 2 === 0), `${at}: 看完整說明 says more than the reason — ${more.lines}`)
          if (!f.q) { ok(false, `${at}: an example question`); continue }
          if (f.q.kind === 'build') { ok(spellOf(f.q.word), `${at}: the word has its chunks — ${f.q.word}`); continue }
          const o = f.q.options
          ok(o.length >= 2 && o.length <= 3 && o.filter(x => x.correct).length === 1 && new Set(o.map(x => x.text)).size === o.length && o.every(x => x.text), `${at}: two or three options, one right — ${o.map(x => x.text)}`)
          ok(f.q.ref && f.q.ref !== at, `${at}: another question than the one missed`)
          ok(!f.q.ask || !/`/.test(f.q.ask), `${at}: the line above it is plain text — ${f.q.ask}`)
          if (f.q.kind === 'hear') ok(heads.includes(f.q.say) && f.q.options.find(x => x.correct).text === f.q.say, `${at}: only the right word is spoken — ${f.q.say}`)
          // (of 'We read 9:08 as "nine oh eight".' only the answer can be read aloud)
          const right = o.find(x => x.correct).text
          // (a yes or a no is one of two; of a verb the same form is asked again)
          if (q.type !== 'trap' && q.unit !== 'e06') {
            const n = copied[kind] ||= [0, 0]; n[1]++
            const line = english(it.type === 'tap' ? it.fix : it.options ? it.options[it.answer] : it.blocks ? it.blocks.map(b => b[0]).join(' ') : it.items ? it.items.find(x => x.t === c?.say)?.b : it.answer || '')
            if (right === String(it.options?.[it.answer]) || o.every(x => !!english(x.text) && line.includes(english(x.text)) === x.correct)) n[0]++
          }
          if (/___/.test(f.q.stem || '')) ok(hasRecorded(wholeSentence(f.q.stem, right)) || hasRecorded(right), `${at}: its sentence is recorded — ${wholeSentence(f.q.stem, right)}`)
        }
      }
    }
  }
}

// (the basics have few drills: on Monday, on my birthday)
for (const [kind, [same, all]] of Object.entries(copied)) ok(same <= all * (kind === 'essentials' ? 0.1 : 0.03), `${kind}: the answer of an example does not stand right above it (${same} of ${all})`)

/* ---------- a lesson ---------- */

const sum = { lessons: 0, visual: 0, couldBeVisual: 0, twins: 0, missed: 0, bare: 0, bareAt: [] }
for (const [kind, source, units] of KINDS) {
  for (const u of units) {
    const bank = source.bank(u.id)
    const subsOf = [...new Set(bank.map(q => q.sub))].filter(s => s !== '*')
    const canSee = bank.some(q => ['picture', 'timeline', 'meaning'].includes(q.type))
    for (let seed = 1; seed <= 12; seed++) {
      const lesson = composeLesson(source, { unit: u.id, units: units.map(x => x.id), subs: {}, seed })
      sum.lessons++
      const at = `${u.id} seed ${seed}`
      ok(lesson.length === OWN && lesson.every(q => q.unit === u.id), `${at}: five questions on the rule, none on units that are not weak`)
      ok(new Set(lesson.map(keyOf)).size === lesson.length, `${at}: none twice`)
      const covered = new Set(lesson.flatMap(q => (q.item.cards ? q.item.cards.map(c => c.sub) : [q.sub])))
      ok(subsOf.filter(s => !covered.has(s)).length <= Math.max(0, subsOf.length - (kind === 'spelling' ? 4 : 5)), `${at}: every sub-rule comes (${[...covered]} of ${subsOf})`)
      // (e12 has gap-fills only, but for its four phrases)
      ok(u.id === 'e12' || !lesson.some((q, i) => i && q.type === lesson[i - 1].type), `${at}: never two of a type in a row (${lesson.map(q => q.type)})`)
      // everything answered wrong: three examples, each another question
      const used = lesson.map(keyOf)
      for (const [i, q] of lesson.slice(0, 3).entries()) {
        const f = followFor(q.item.cards ? { ...q, sub: q.item.cards[0].sub, about: q.item.cards[0].say } : q, { chose: '' }, { source, used, seed: seed + i })
        sum.missed++
        if (!f.q) { sum.bare++; sum.bareAt.push(at) } else used.push(f.q.ref)
      }
      ok(lesson.filter(q => LONG.includes(q.type)).length <= 2, `${at}: at most two long ones (${lesson.map(q => q.type)})`)
      ok(new Set(lesson.map(q => q.about).filter(Boolean)).size === lesson.filter(q => q.about).length, `${at}: a word is asked once (${lesson.map(q => q.about)})`)
      ok(lesson.filter(q => q.unit === 'e12' && q.sub === 'c').length < 2, `${at}: four phrases are asked once`)
      if (canSee) { sum.couldBeVisual++; if (['picture', 'timeline', 'meaning'].includes(lesson[0].type)) sum.visual++ }
      if (seed > 1) sum.twins += JSON.stringify(lesson.map(keyOf)) === JSON.stringify(composeLesson(source, { unit: u.id, subs: {}, seed: seed - 1 }).map(keyOf)) ? 1 : 0
    }
  }
}
ok(sum.visual / sum.couldBeVisual > 0.9, `a lesson opens with something to look at where there is (${sum.visual} of ${sum.couldBeVisual})`)
// (a basic has nine drills: two misses on one of its sub-rules can use them up)
ok(sum.bareAt.filter(at => !at.startsWith('e12')).length <= sum.missed * 0.005, `a mistake finds an example no question of the lesson has used (${sum.bareAt})`)
ok(sum.twins < sum.lessons * 0.02, `another day asks other questions (${sum.twins} of ${sum.lessons} the same)`)
{
  const a = composeLesson(grammarSource, { unit: 'g07', subs: {}, seed: 5 })
  eq(composeLesson(grammarSource, { unit: 'g07', subs: {}, seed: 5 }), a, 'the same seed gives the same lesson')
}

/* ---------- what was missed comes first, and weak ones from earlier ---------- */

{
  const miss = (subs, q, day) => noteAnswer(subs, { ref: refOf(q.unit, q.sub), key: q.key, right: false, day })
  const hit = (subs, q, day) => noteAnswer(subs, { ref: refOf(q.unit, q.sub), key: q.key, right: true, day })

  // a question missed the last time is asked again, and the ones that were right are not
  let kept = 0; let again = 0
  for (let seed = 1; seed <= 20; seed++) {
    const first = pickOwn(grammarSource.bank('g05'), { seed })
    let subs = {}
    first.forEach((q, i) => { subs = i === 2 ? miss(subs, q, '2026-12-01') : hit(subs, q, '2026-12-01') })
    const next = pickOwn(grammarSource.bank('g05'), { subs, seed: seed + 100 })
    if (next.some(q => q.key === first[2].key)) kept++
    again += next.filter(q => first.some((f, i) => i !== 2 && f.key === q.key)).length
  }
  ok(kept >= 18, `a missed question comes back in the next lesson on the unit (${kept} of 20)`)
  ok(again <= 6, `one that was right does not, while there are others (${again} of 80)`)

  // earlier units
  const units = ['g01', 'g02', 'g03', 'g04', 'g05']
  let subs = {}
  for (const id of ['g01', 'g02', 'g03', 'g04']) for (const q of pickOwn(grammarSource.bank(id), { seed: 4, want: 2 })) subs = miss(subs, q, `2026-12-0${id[2]}`)
  const lesson = composeLesson(grammarSource, { unit: 'g05', units, subs, seed: 9 })
  eq(lesson.length, OWN + EARLIER, 'nine questions at most')
  eq(lesson.slice(OWN).map(q => q.unit).sort(), ['g01', 'g01', 'g02', 'g02'], 'the ones not asked longest')
  ok(!lesson.slice(OWN).some(q => LONG.includes(q.type)), 'and only short ones')
  ok(!lesson.some((q, i) => i && q.type === lesson[i - 1].type) || new Set(lesson.slice(OWN).map(q => q.type)).size < 2, 'no two of a type in a row there either, if it can be helped')
  eq(pickEarlier(grammarSource, { units: ['g09'], subs, seed: 1 }), [], 'only from units that were done')
  eq(composeLesson(grammarSource, { unit: 'g01', units, subs, seed: 9 }).slice(OWN).some(q => q.unit === 'g01'), false, 'the unit itself is not an earlier one')

  // the example is none of the lesson's questions, nor one of today's
  const q = lesson[0]
  const used = lesson.map(keyOf)
  for (let i = 0; i < 30; i++) {
    const f = followFor(q, { chose: '' }, { source: grammarSource, subs, used, seed: i })
    ok(!f.q || !used.includes(f.q.ref), 'the example is not a question of this lesson')
  }
  eq(followFor(q, {}, { source: grammarSource, ask: false }).q, null, 'after three examples a mistake shows its reason only')
}

/* ---------- the tallies ---------- */

{
  const a = (subs, key, right, day) => noteAnswer(subs, { ref: 'g07:b', key, right, day })
  let s = a({}, 'd1', true, '2026-12-01')
  ok(!isWeak(s['g07:b']), 'never missed: not weak')
  s = a(s, 'd2', false, '2026-12-01')
  ok(isWeak(s['g07:b']), 'missed: weak')
  s = a(s, 'd3', true, '2026-12-01')
  s = a(s, 'd4', true, '2026-12-01')
  ok(isWeak(s['g07:b']), 'right straight after the reason was read proves nothing')
  eq(s['g07:b'].asked, ['d1', 'd2', 'd3', 'd4'], 'what was asked today')
  s = a(s, 'd3', true, '2026-12-05')
  ok(isWeak(s['g07:b']), 'right once on a later day: still weak')
  eq(s['g07:b'].asked, ['d3'], 'a new day starts a new list')
  s = a(s, 'd5', true, '2026-12-05')
  ok(!isWeak(s['g07:b']), 'right twice since: it holds')
  eq([s['g07:b'].right, s['g07:b'].wrong], [5, 1], 'all answers are counted')
  eq(s['g07:b'].miss, ['d2'], 'the missed question itself was not put right')
  s = a(s, 'd2', true, '2026-12-09')
  eq(s['g07:b'].miss, [], 'now it was')
  eq(noteShown(s, { ref: 'g07:b', key: 'x3', day: '2026-12-09' })['g07:b'].asked, ['d2', 'x3'], 'an example shown counts as asked, not as an answer')
  eq(weakSubs({ 'g01:a': { wrong: 1, clean: 0, day: '2026-12-03' }, 'g02:b': { wrong: 2, clean: 1, day: '2026-12-01' }, 'g03:a': { wrong: 1, clean: 2, day: '2026-11-01' }, 'e01:a': { wrong: 1, clean: 0, day: '2026-10-01' } }, ['g01', 'g02', 'g03']).map(w => w.unit), ['g02', 'g01'], 'weak ones of these units, longest ago first')
}

// words of a pile with a sub-rule of their own: still in the data under that name
for (const [ref, subs] of Object.entries(PILES)) {
  const [unit, key] = ref.split(':')
  const q = essentialsSource.bank(unit).find(x => x.key === key)
  for (const [w, sub] of Object.entries(subs)) ok(q?.item.items.some(x => x.t === w) && sub !== q.sub, `${ref}: "${w}" is one of the words`)
}

/* ---------- irregular verbs (e06), and the spelling units ---------- */

{
  const books = JSON.parse(readFileSync(url('src/data/words.seed.json'), 'utf8'))
  const said = new Set(JSON.stringify(books).match(/"(?:[^"\\]|\\.)*"/g).map(s => JSON.parse(s)))
  for (const [form, base, q, zh] of VERB_LINES) {
    const v = essentialsSource.bank('e06').find(x => x.key === `v${form}-${base}`)
    const s = solved({ ...v.item })
    ok(said.has(s) && hasRecorded(s), `e06 ${base}: a sentence of the dictionary, recorded — ${s}`)
    ok(/_____/.test(q) && zh && !simplifiedIn(zh), `e06 ${base}: with its gap and its Chinese`)
  }
  // the verb itself is the reason, and the same verb the example
  const v = essentialsSource.prepare(essentialsSource.bank('e06').find(q => q.key === 'v3-send') || essentialsSource.bank('e06').find(q => q.key.startsWith('v3-')), 1)
  const f = followFor(v, { chose: v.item.options.find((o, i) => i !== v.item.answer) }, { source: essentialsSource })
  ok(/^`\w+` → `\w+` → `\w+`/.test(f.reason), `e06: a mistake shows the verb's three forms — ${f.reason}`)
  ok(ESSENTIAL_BY_ID.e06.table.rows.length > 20, 'e06: the table is there')
}
eq(SPELLING_INDEX, SPELLING.map(u => ({ id: u.id, title: u.title })), 'spelling-index.js names the units of spelling.js')
for (const u of SPELLING) {
  for (const x of u.words) {
    // "which letters write its /s/" must have one answer
    const ipa = spellOf(x.w).chunks.map(c => c.ipa).join('')
    const sounds = (u.sounds?.[x.pat] || u.sound).split(', ')
    // (di·rec·tor: the first is /ə/ and then /r/)
    const times = sounds.reduce((a, s) => a + ipa.split(s).length - 1, 0) - (x.w === 'director' ? 1 : 0)
    ok(times === 1 || !spelling.bank(u.id).some(q => q.key === `hear:${x.w}`), `${u.id} ${x.w}: /${sounds}/ ${times} times in /${ipa}/, asked without the word around it`)
  }
  // what the learner has met comes first
  const met = new Set(u.words.filter((x, i) => i % 2).map(x => x.w))
  const mine = spellingSource({ met: w => met.has(w) })
  let far = 0; let all = 0
  for (let seed = 1; seed <= 10; seed++) for (const q of composeLesson(mine, { unit: u.id, seed })) if (q.about) { all++; if (!met.has(q.about)) far++ }
  ok(far / all < 0.3, `${u.id}: words the learner has met (${all - far} of ${all})`)
}

// the letters written twice (sp07): "two" must not be the answer every time
{
  const unit = SPELLING.find(u => u.id === 'sp07')
  const bank = spelling.bank('sp07')
  ok(!bank.some(q => q.type === 'hear') && bank.some(q => q.type === 'sort'), 'sp07: one or two is asked in the piles, not of a sound')
  for (const q0 of bank.filter(q => q.type === 'gap')) {
    const { options, answer, word } = spelling.prepare(q0, 5).item
    const wrong = options.filter((o, i) => i !== answer)
    ok(options[answer] === word && options.length === 3, `sp07 ${word}: chosen whole, of three — ${options}`)
    ok(wrong.some(o => o.length >= word.length), `sp07 ${word}: the right one is not the longest — ${options}`)
    ok(wrong.every(o => !known.has(o)), `sp07 ${word}: no wrong one is a word — ${wrong}`)
  }
  for (let seed = 1; seed <= 40; seed++) {
    const q = spelling.prepare(bank.find(q => q.type === 'sort'), seed)
    const { cards, piles } = q.item
    ok(piles.map(p => p.label).join() === '一個,兩個' && [2, 3].every((n, i) => cards.filter(c => c.pile === piles[i].id).length === n), `sp07: two words with one letter, three with two — ${cards.map(c => c.say)}`)
    for (const c of cards) {
      const [a, b] = c.text.split('＿')
      const letters = c.say.slice(a.length, c.say.length - b.length)
      ok(c.pile === 'one' ? letters.length === 1 && unit.odd.some(o => o.w === c.say && o.note.includes(`一個 \`${letters}\``)) : letters.length === 2 && letters[0] === letters[1], `sp07 ${c.text}: ${letters} is on its pile (${c.pile})`)
      const f = followFor({ ...q, sub: c.sub, about: c.say }, { chose: '' }, { source: spelling, seed })
      ok(c.pile !== 'one' || (f.reason === unit.odd.find(o => o.w === c.say).note && f.q.options.find(o => o.correct).text.length < f.q.options.find(o => !o.correct).text.length), `sp07 ${c.say}: its own reason, and another word with one letter — ${f.reason} ${f.q.say}`)
      ok(!cards.some(x => x.say === f.q.say) && f.q.options.every(o => o.correct || !known.has(o.text)), `sp07 ${c.say}: the example is not one of the piles — ${f.q.say}`)
    }
  }
}
// what the reason line names (`posi-tion`) is not asked right under it, unless its sub-rule is nothing but that list
for (const u of SPELLING) {
  for (const q0 of spelling.bank(u.id).filter(q => q.type === 'gap')) {
    const f = followFor(spelling.prepare(q0, 9), { chose: '' }, { source: spelling, seed: 9 })
    const named = w => new RegExp(`\\b${w}\\b`).test(f.reason.replace(/-/g, ''))
    const free = u.words.filter(x => x.sub === q0.sub && x.w !== q0.about && !named(x.w) && !['happy', 'allow', 'still'].includes(x.w))
    ok(!named(f.q.say) || !free.length, `${q0.unit}:${q0.key}: the answer stands in the reason — ${f.reason} ${f.q.say} (${free.map(x => x.w)})`)
  }
}

if (problems.length) {
  console.log(problems.slice(0, 60).map(p => '  ✗ ' + p).join('\n'))
  console.log(`lesson: ${problems.length} problems in ${n} checks`)
  process.exit(1)
}
console.log(`lesson: ${sum.lessons} lessons, ${Object.entries(total).map(([k, v]) => `${v} mistakes in ${k}`).join(', ')}, ${n} checks ok`)
