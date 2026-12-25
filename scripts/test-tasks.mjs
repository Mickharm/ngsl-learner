/**
 * v7, v9: every task the vocabulary ladder can ask one word, played from the
 * bundled dictionary — each word, each rung, each wrong answer — to pin the
 * rules the redesign exists for:
 *
 *   · a choice has exactly one right answer, and nothing else on offer could
 *     also be right (no relative of the answer where the meaning decides; no
 *     second option with the answer's meaning; relatives only in 詞性, and
 *     only where the sentence shows the part of speech);
 *   · a sentence task really contains the word, cut exactly at it;
 *   · every wrong answer gets a cause, and the two words side by side or a sentence (never a bare "wrong").
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import ALSO from '../src/data/also-right.js'
import { makeForms } from '../src/lib/forms.js'
import { taskFor, makeFrames, judge, linksOf, clozeVariants, cutColloc, fullGloss, glossHere, posKey } from '../src/lib/tasks.js'
import { diagnose, feedbackFor, spellDiff, letterContrast, summarize, CAUSES } from '../src/lib/explain.js'
import { inflection, spellings, misspelt } from '../src/lib/inflect.js'
import { loadSpell } from '../src/lib/spell.js'
import { slotReason, formReason } from '../src/lib/slot.js'
import { kinGap, posIn } from '../src/lib/kin.js'
import { alike, couldFit } from '../src/lib/alike.js'
import { glossOf } from '../src/lib/game.js'
import { LADDER, scheduleWord, ladderOf, gradeFromAnswer, clozeSentences, LADDER_CAP_DAYS, plainSentences } from '../src/lib/wordsrs.js'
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
const wordOf = h => byHead.get(String(h).toLowerCase()) || null
const wide = t => [...String(t)].filter(c => c > '\u2E7F').length
const zhOf = h => (byHead.get(String(h).toLowerCase()) ? glossOf(byHead.get(String(h).toLowerCase())) : '')
ok(words.length >= 200, `the dictionary is there (${words.length} words)`)
const frames = makeFrames(words)

/* ---------------- every word, every rung ---------------- */
const ASKED = LADDER.flatMap(l => (l.key === 'spell' ? [['spell', 'chunk'], ['spell', 'spell']] : [[l.key]]))
const likes = new Set()
const kinds = {}
let cued = 0; let cueable = 0; let looks = 0; let picks = 0; let posAsked = 0; let inflected = 0
let collocs = 0; let withAlso = 0; let withTwin = 0; let typed = 0; let withSame = 0; let later = 0
const starts = new Set()
/** The meanings a gloss lists, without the endings of adjectives and adverbs. */
const listed = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/).map(g => g.replace(/[.…⋯·・\s]/g, '').replace(/(.)[的地得了]$/, '$1')).filter(Boolean)
/** Whose form is it? (saw: see, and saw) */
const loose = new Set()         // sentences of 字形變化 that take a plural or a past as well
const having = new Map()
for (const w of words) for (const f of new Set([w.headword, ...w.family].map(x => x.toLowerCase()))) having.set(f, [...(having.get(f) || []), w])
// a moving window of the list as the pool, the way a learner's deck is
for (const [i, w] of words.entries()) {
  const pool = words.slice(Math.max(0, i - 120), i + 120)
  for (const [mode, how] of ASKED) {
    for (const turn of [0, 1, 2, 3]) {
      const tag = () => `${w.headword} ${how || mode} turn ${turn}`
      const t = taskFor({ word: w, mode, how, pool, forms, frames, wordOf, seed: w.id * 31 + turn, turn })
      kinds[t.kind] = (kinds[t.kind] || 0) + 1
      ok(t.label && t.headword === w.headword.toLowerCase(), () => `${tag()}: labelled`)
      // what it is said to mean in its sentence is what the translation says, where that is one of the meanings listed (the key to success: 關鍵, not 鑰匙)
      if (['sense', 'pick', 'type', 'form', 'pos', 'dictation'].includes(t.kind)) {
        const all = listed(w.meanings[t.sentence.m]?.zh); const there = all.filter(g => t.sentence.zh.includes(g)); const named = listed(t.fullGloss)[0]
        // … or comes nearest to: no other of them has more of its characters there (the rest of the staff, 其餘員工: not 休息)
        const has = g => Math.max(0, ...[...g].flatMap((_, i) => [...g].map((_, j) => g.slice(i, j + 1)).filter(x => x.length > 1 && t.sentence.zh.includes(x) && /[^的地得了著個些在是有使人物不事一]/.test(x)).map(x => x.length)))
        ok(!all.length || (there.length ? named === there[0] : all.includes(named) && all.every(g => has(g) <= has(named))), () => `${tag()}: ${t.fullGloss} in "${t.sentence.en}" (${t.sentence.zh})`)
        ok(t.kind !== 'sense' || t.options.find(o => o.correct).zh === t.fullGloss, () => `${tag()}: … and that is the right option`)
        if (named !== all[0]) later++
      }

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
            ok(z !== a && !z.includes(a) && !a.includes(z) && !alike(w, ow), () => `${tag()}: no second option with the answer's meaning (${ow.headword} ${z} vs ${a})`)
          }
        } else if (t.kind === 'gloss') {
          for (const o of t.options.filter(x => !x.correct)) ok(!forms.related(w.headword, o.text), () => `${tag()}: a gloss never offers a relative (${o.text})`)
          ok(right.text === w.headword.toLowerCase(), () => `${tag()}: the headword is the answer`)
        } else if (t.kind === 'pick') {
          // told apart by meaning: no relative, nothing the sentence could take as well
          picks++
          ok(t.sentence && right.text === w.headword.toLowerCase() && t.sentence.answer.toLowerCase() === right.text, () => `${tag()}: has its sentence, and the headword as it is written is the answer (${t.sentence?.en})`)
          if (t.options.some(o => o.rel === 'look')) looks++
          for (const o of t.options.filter(x => !x.correct)) {
            const ow = byHead.get(o.text)
            ok(ow && !forms.related(w.headword, o.text) && !couldFit(w, t.sentence, ow, forms.related), () => `${tag()}: ${o.text} does not fit "${t.sentence.en}"`)
          }
        } else {
          // 詞性: the word and relatives of other parts of speech, in a sentence that shows which one it takes
          posAsked++
          ok(t.kind === 'pos' && t.sentence.answer.toLowerCase() === t.headword && right.text === t.headword, () => `${tag()}: the gap takes the word as it is written`)
          const r = slotReason(t.sentence.before, t.sentence.after, t.posKey)
          ok(r.found && r.rule && r.short && wide(r.short) <= 26, () => `${tag()}: the sentence shows why (${r.short})`)
          for (const o of t.options.filter(x => !x.correct)) {
            const pos = forms.posOf(o.text)
            ok(o.rel === 'family' && forms.related(w.headword, o.text) && pos && pos !== t.posKey, () => `${tag()}: ${o.text} is a relative in another part of speech than ${t.posKey}`)
            ok(!(byHead.get(o.text)?.meanings || []).some(m => m.pos.replace('.', '') === t.posKey), () => `${tag()}: the dictionary does not know ${o.text} as ${t.posKey}`)
          }
        }
        // every option, picked: a verdict, a cause, and why
        t.options.forEach((o, k) => {
          const v = judge(t, { optionIndex: k })
          ok(v.correct === !!o.correct, () => `${tag()}: judge agrees with the option`)
          const other = o.id && o.id !== w.id ? pool.find(x => x.id === o.id) : null
          const f = feedbackFor({ task: t, verdict: v, word: w, other, forms, zhOf })
          if (v.correct) ok(f.cause === null, () => `${tag()}: a right pick has no cause`)
          else ok(CAUSES[f.cause] && (f.contrast || f.headline.length > 4), () => `${tag()}: a wrong pick (${o.text ?? o.zh}) is told why — ${f.cause}: ${f.headline}`)
          if (!v.correct && t.kind === 'pos') {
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

      if (mode === 'spell') {
        ok(t.kind === how && !t.cue, () => `${tag()}: built from ${how === 'chunk' ? 'its chunks' : 'its letters'}`)
        // its sentence is not on the screen: what it means is what it was learned as, not that sentence's sense (chicken: 膽小的)
        ok(t.fullGloss === fullGloss(w) && (!t.sentence?.m || plainSentences(w).every(s => s.m)), () => `${tag()}: means ${t.fullGloss}, not ${fullGloss(w)}`)
        const kinds = t.fullGloss.split('；').map(g => w.meanings.find(m => fullGloss({ meanings: [m] }) === g).pos)
        ok(t.glossPos ? kinds.every(p => p === t.glossPos) : kinds[0] !== kinds.at(-1), () => `${tag()}: ${t.glossPos || 'no part of speech'} beside ${t.fullGloss} (${kinds})`)
        const plain = clozeSentences(w).some(s => s.answer.toLowerCase() === t.target)
        ok(!plain || t.sentence.answer.toLowerCase() === t.target, () => `${tag()}: the sentence beside it takes the word that is spelled`)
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
        // so is every other form of it, as it is written: "He sits next to me" is as good English as "He sat"
        for (const f of w.family.map(x => x.toLowerCase())) {
          const v = judge(t, { text: f }); const wrongly = inflection(w.headword, t.target, t.posKey)?.slips.includes(f)
          if (f === t.target || (t.posKey === 'n' && /(ed|ing|er|est)$/.test(f))) continue
          if (t.like.includes(f)) { ok(v.correct && v.variant && !v.hinted, () => `${tag()}: ${f} is another way to write ${t.target}`); likes.add(`${t.target}/${f}`) } else if (wrongly) ok(!v.correct && diagnose({ task: t, verdict: v, word: w, forms }) === 'spelling', () => `${tag()}: ${f} is ${t.target}, misspelled`)
          else ok(v.correct && v.formSlip && v.hinted, () => `${tag()}: ${f} for ${t.target} is a slip of the form`)
        }
        const miss = judge(t, { text: 'zzzz' })
        ok(!miss.correct && CAUSES[diagnose({ task: t, verdict: miss, word: w, forms })], () => `${tag()}: nonsense is wrong, with a cause`)
        // the first letter is printed in the gap; typing only the rest is the same answer
        ok(t.cue === t.target[0], () => `${tag()}: the first letter is given (${t.cue})`)
        if (t.target.length > 1) ok(judge(t, { text: t.target.slice(1) }).correct, () => `${tag()}: the word typed without its printed letter is accepted`)
        ok(judge(t, { text: t.target.slice(2), cue: t.target.slice(0, 2) }).correct, () => `${tag()}: … and without two, when two are printed`)
        // a word that says the same (a gift s＿＿: shop, store) is neither right nor wrong: asked again. Nothing else is
        const said = listed(w.meanings[t.sentence.m]?.zh)
        for (const m of t.alsoOk) {
          const v = judge(t, { text: m })
          if (v.correct) { ok(v.variant || v.given === t.target, () => `${tag()}: ${m}`); continue }      // "round" after the printed a is around
          ok(v.also && !v.correct && !v.hinted && v.given === m, () => `${tag()}: ${m} for ${t.target} is asked again`)
          const means = [...(having.get(m) || []).flatMap(x => x.meanings.slice(0, 2).filter(y => y.pos === w.meanings[t.sentence.m].pos).map(y => y.zh)), linksOf(w, forms).family.find(k => k.w === m)?.zh]
          ok(ALSO[`type|${w.headword}|${t.sentence.en}`]?.includes(m) || means.some(zh => listed(zh).some(g => said.includes(g))), () => `${tag()}: ${m} means what ${t.target} does (${said})`)
        }
        ok(!miss.also && ![t.target, ...t.own].some(f => t.alsoOk.includes(f)), () => `${tag()}: neither nonsense nor the word itself is another one`)
        typed++; if (t.alsoOk.some(m => m[0] === t.cue)) withSame++
      }
      if (t.kind === 'form') {
        ok(judge(t, { text: t.sentence.answer }).correct, () => `${tag()}: the sentence's form is the answer`)
        const v = judge(t, { text: t.from.w })
        starts.add(`${t.from.w} → ${t.headword}`)
        if (t.from.own) {
          inflected++
          ok(t.from.w === t.headword && t.target !== t.headword && formReason(t.sentence.before, t.sentence.after, t.target, t.headword, posIn(w, t.sentence, forms))?.sure, () => `${tag()}: the sentence shows that ${t.target} is needed`)
          ok(!v.correct && diagnose({ task: t, verdict: v, word: w, forms }) === 'form', () => `${tag()}: typing the word back is a miss of its form`)
        } else {
          ok(t.from.pos && t.from.pos !== t.posKey && forms.related(w.headword, t.from.w), () => `${tag()}: starts from a relative in another part of speech`)
          ok(!v.correct && diagnose({ task: t, verdict: v, word: w, forms }) === 'family', () => `${tag()}: typing the relative back is a part-of-speech miss`)
          // "reduce the ＿ of production": costs is as good as cost. Where a word beside the gap decides ("a ＿", "did you ＿") it is not
          const why = formReason(t.sentence.before, t.sentence.after, t.target, t.headword, t.posKey)
          for (const f of w.family.map(x => x.toLowerCase())) {
            const x = judge(t, { text: f })
            if (t.like.includes(f)) { ok(x.correct && x.variant && !x.hinted, () => `${tag()}: ${f} is another way to write ${t.target}`); continue }
            const end = inflection(t.headword, f, t.posKey)?.end
            ok(x.correct === t.own.includes(f) && (!x.correct || (x.formSlip && x.hinted && !why)), () => `${tag()}: ${f} is right only where nothing decides, and as a slip`)
            if (/^(s|es)$/.test(end) && !/^(man|foot|mouse|knife|story)s$/.test(f)) ok(x.correct === (t.posKey === 'n' && !why), () => `${tag()}: ${f} in "${t.sentence.en}" (${why?.short})`)
            if (end === 'ing' || t.posKey.startsWith('ad')) ok(!x.correct, () => `${tag()}: ${f} never`)
            if (x.correct) loose.add(t.sentence.en)
          }
        }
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
      ok(!u.correct && u.unknown && fu.cause === 'unknown' && !fu.headline, () => `${tag()}: 不知道 is a miss, and there is no mistake to explain`)
    }
  }
}
ok(Object.keys(kinds).length >= 10, `the ladder asks in many shapes: ${JSON.stringify(kinds)}`)
ok(withAlso > 0 && withTwin >= 0, `collocation items: ${collocs}; ${withAlso} have another right phrase (answered "right too"), ${withTwin} accept a second word with the same first letter`)
console.log(`  collocation items ${collocs}: ${withAlso} with a "right too" alternative, ${withTwin} accepting a same-letter twin`)
{
  // the printed letter does not tell shop from store: a learner who types the other one knows what is meant
  ok(withSame > typed / 10, `typed sentences ${typed}: in ${withSame} another word has the same letter and meaning`)
  const gap = (h, re) => { for (let turn = 0; turn < 12; turn++) { const t = taskFor({ word: wordOf(h), mode: 'cloze', variant: 'type', forms, frames, wordOf, turn }); if (re.test(t.sentence.en)) return t } }
  const shop = gap('shop', /gift shop/)
  ok(['store', 'stores', 'tore'].every(x => judge(shop, { text: x }).also) && judge(shop, { text: 'hop' }).correct && judge(shop, { text: 'shops' }).formSlip, 'a gift s＿＿: store (or "tore" after the printed s) is asked again, shop is right')
  ok(!judge(gap('shop', /online/), { text: 'store' }).also, 'where shop is a verb, store is wrong')
  // … and the word itself wins: be＿＿ + come is become, though come is a word as well
  ok(judge(gap('become', /./), { text: 'come', cue: 'be' }).correct, 'the letters that are printed come first')
  console.log(`  typed sentences ${typed}: ${withSame} with another word of the same letter and meaning`)
}
// nobody comes from disorder to ordering lunch, nor from unlikely to likely
for (const x of ['disorder → order', 'unlikely → likely', 'unlimited → limit', 'unavoidable → avoid', 'imprison → prison', 'inexperienced → experience']) ok(!starts.has(x), `a 字形變化 question does not start from the opposite (${x})`)
ok(starts.has('decide → decision') || starts.has('decision → decide'), 'it starts from a relative')
{
  const form = (h, re) => { for (let turn = 0; turn < 24; turn++) { const t = taskFor({ word: wordOf(h), mode: 'cloze', variant: 'form', forms, frames, wordOf, turn }); if (re.test(t.sentence.en)) return t } }
  for (const [h, re, slip, wrong] of [
    ['contribution', /generous/, ['contributions'], ['contribute', 'contributed']], ['cost', /reduce the/, ['costs'], ['costing']], ['child', /is playing/, [], ['children']],
    ['own', /three properties/, ['owned'], ['owns', 'owning']], ['think', /leave now/, ['thought'], ['thinks', 'thoughts']], ['send', /Did you/, [], ['sent', 'sends']], ['know', /subway/, [], ['knew', 'known', 'knows']]
  ]) {
    const t = form(h, re)
    ok(t && slip.every(x => { const v = judge(t, { text: x }); return v.correct && v.formSlip && v.hinted }) && wrong.every(x => !judge(t, { text: x }).correct) && !judge(t, { text: h }).hinted, `字形變化 of ${h}: ${slip.join() || 'nothing else'} would do too, ${wrong} would not (${t?.own})`)
  }
  ok(loose.size > 300, `${loose.size} sentences of 字形變化 take another form as well`)
}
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
/* ---------------- answers read to be as right as the one that is asked for (data/also-right.js) ---------------- */
{
  /** The task that asks this word in this sentence or phrase. */
  const asked = (h, variant, en) => {
    for (let turn = 0; turn < 60; turn++) {
      const t = taskFor({ word: wordOf(h), mode: 'cloze', variant, forms, frames, wordOf, turn })
      if (t.kind === variant && (t.colloc || t.sentence).en === en) return t
    }
    return null
  }
  const count = {}
  for (const [key, others] of Object.entries(ALSO)) {
    const [kind, h, en] = key.split('|')
    const t = wordOf(h) && asked(h, kind, en)
    ok(t, `${key}: is asked (a sentence that was changed has to be changed here too)`)
    for (const o of others) {
      const v = judge(t, { text: o })
      ok(o !== t.target && v.given === o && !v.formSlip && !v.variant && (kind === 'type' ? v.also && !v.correct : v.correct && !v.hinted), `${key}: ${o} is ${kind === 'type' ? 'asked again' : 'taken'}`)
      if (kind === 'colloc') ok(o[0] === t.cue, `${key}: ${o} starts with the printed letter`)
      count[kind] = (count[kind] || 0) + 1
    }
  }
  console.log(`  read to be right as well: ${JSON.stringify(count)}`)

  // how many it is about, a phrase seldom says: the other number is the word as well, and its note says which is meant
  const loyal = asked('customer', 'colloc', 'loyal customer')
  const v = judge(loyal, { text: 'customers' })
  ok(v.correct && v.formSlip && v.hinted && !judge(loyal, { text: 'customer' }).hinted && !judge(loyal, { text: 'custom' }).correct, 'loyal c＿＿: customers is a slip of the form, custom is wrong')
}
ok(later > 1000, `a later meaning of the sense is named where the sentence has that one (${later})`)
for (const [h, re, zh] of [
  ['key', /success/, '關鍵'], ['rest', /of the staff/, '其餘的人事物'], ['party', /signed/, '當事方'], ['claim', /insurance/, '索賠'], ['save', /time/, '省下'], ['depress', /button/, '按壓'],
  // nothing of them there but a 幾 or a 雙: then the first
  ['few', /questions/, '很少的'], ['twin', /brother/, '成對的']
]) { const w = wordOf(h); const s = clozeSentences(w).find(s => re.test(s.en)); ok(s && glossHere(w, s) === zh, `${h} in "${s?.en}" (${s?.zh}): ${glossHere(w, s)}`) }
ok(looks / picks > 0.4, `about every second 句中選字 has an option that looks like the answer (${Math.round(looks / picks * 100)}%)`)
ok(cueable > 1000 && cued === cueable, `every part-of-speech miss can point at the cue in the sentence (${cued}/${cueable})`)
console.log(`  詞性 asked ${posAsked} times, 字形變化 from the word itself ${inflected} times`)

/* ---------------- two words with one sentence but for the gap: never beside each other ---------------- */
{
  const letters = t => t.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
  const by = new Map()
  for (const w of words) for (const s of clozeSentences(w)) { const k = `${letters(s.before)}|${letters(s.after)}`; by.set(k, [...(by.get(k) || []), { w, s }]) }
  let pairs = 0
  for (const l of by.values()) for (const a of l) for (const b of l) {
    if (a.w === b.w) continue
    pairs++
    ok(couldFit(a.w, a.s, b.w, forms.related), () => `"${a.s.en}" is a sentence of ${b.w.headword}, too`)
    const pool = [b.w, ...words.slice(0, 60)]; const turn = plainSentences(a.w).findIndex(s => s.en === a.s.en)
    const t = turn < 0 ? null : taskFor({ word: a.w, mode: 'recall', pool, forms, frames, wordOf, turn })
    ok(!t || !t.options.some(o => o.id === b.w.id), () => `${b.w.headword} is offered in "${a.s.en}"`)
  }
  ok(pairs > 50, `one sentence, two words: ${pairs} pairs`)
}

/* ---------------- the top rung takes turns ---------------- */
{
  let withPos = 0; let all = 0
  for (const w of words) {
    const ways = clozeVariants(w, forms, wordOf)
    ok(ways.join() === ['type', 'pos', 'colloc', 'form'].filter(k => ways.includes(k)).join(), `${w.headword}: type, 詞性, 搭配, 字形變化, in this order`)
    ok(!clozeVariants(w, forms).includes('pos'), `${w.headword}: 詞性 needs the dictionary`)
    if (ways.includes('pos')) withPos++
    if (!ways.length) continue
    const asked = Array.from({ length: ways.length * 3 }, (_, turn) => taskFor({ word: w, mode: 'cloze', pool: [], forms, frames, wordOf, seed: 1, turn }))
    asked.forEach((t, i) => ok(t.kind === ways[i % ways.length], `${w.headword}: turn ${i} is ${ways[i % ways.length]}`))
    // typed three times over, a word is typed into each of its sentences
    const typed = new Set(asked.filter(t => t.kind === 'type').map(t => t.sentence.en))
    ok(typed.size === Math.min(3, clozeSentences(w).length), `${w.headword}: each time another sentence`)
    if (typed.size === 3) all++
  }
  ok(withPos > 400 && all > 2500, `詞性 can be asked of ${withPos} words; ${all} are typed into three sentences`)
}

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
    for (let turn = 0; turn < 3; turn++) {
      const p = taskFor({ word: choice, mode: 'recall', pool, forms, seed: 3, turn })
      ok(p.kind === 'pick' && !p.options.some(o => o.text === 'choose'), 'where the meaning decides, choose never stands beside choice')
    }
    // 詞性: both offered, one right, and the reason is in the sentence
    const p = taskFor({ word: choice, mode: 'cloze', variant: 'pos', pool, forms, wordOf, seed: 3, turn: 0 })
    ok(p.kind === 'pos' && p.options.some(o => o.text === 'choose' && o.rel === 'family'), 'as a question of its own, choose is offered against choice on purpose')
    const k = p.options.findIndex(o => o.text === 'choose')
    const f = feedbackFor({ task: p, verdict: judge(p, { optionIndex: k }), word: choice, other: choose, forms, zhOf })
    ok(f.cause === 'family' && /動詞/.test(f.headline) && /名詞/.test(f.headline), `picking it is explained as a part of speech: ${f.headline}`)
    ok(f.why.length > 8, `… with the reason from the sentence: ${p.sentence.en} → ${f.why}`)
    console.log(`  e.g. ${p.sentence.before}_____${p.sentence.after} [${p.options.map(o => o.text).join(' / ')}]\n       ${f.headline} ${f.why}`)
  }
}

/* ---------------- where English takes two of a family, neither is a mistake ---------------- */
{
  // each of these stands in a sentence of the dictionary, with a relative that would be right there too
  const both = [['southern', 'south', 'coast'], ['directly', 'direct', 'flies'], ['really', 'real', ''], ['sick', 'sickness', 'sick day'], ['naturally', 'natural', 'curly'], ['closely', 'close', '']]
  for (const [h, rel, near] of both) {
    const w = wordOf(h); if (!w) continue
    for (const s of clozeSentences(w).filter(s => s.en.includes(near))) {
      ok(!(kinGap(w, s, forms, wordOf)?.kin || []).some(m => m.w === rel), `"${s.before}${rel}${s.after}" is English: ${rel} is not offered against ${h}`)
    }
  }
}

/* ---------------- honesty: 不知道 ---------------- */
{
  const now = Date.UTC(2026, 11, 1)
  let c = scheduleWord(newCard(1, now), GRADE.GOOD, now, { level: 2 })
  ok(ladderOf(c) === 3, 'a confident right answer climbs a rung')
  ok(ladderOf(scheduleWord(c, GRADE.AGAIN, now + 3 * 864e5)) === 2, 'a confident wrong answer costs a rung')
  ok(ladderOf(scheduleWord(c, GRADE.AGAIN, now + 3 * 864e5, { keepRung: true })) === 3, '不知道 keeps the rung')
  ok(ladderOf(scheduleWord(c, GRADE.HARD, now + 3 * 864e5, { hold: true })) === 3, 'a right answer that is held does not climb')
  const miss = scheduleWord(c, GRADE.AGAIN, now + 3 * 864e5, { keepRung: true })
  ok(miss.dueAt - (now + 3 * 864e5) <= 2.01 * 864e5 && miss.lapses === c.lapses + 1, '… and is still a miss for the schedule: back within two days')
  ok(gradeFromAnswer({ correct: true, hinted: true }) === GRADE.HARD && gradeFromAnswer({ correct: true }) === GRADE.GOOD && gradeFromAnswer({ correct: false, hinted: true }) === GRADE.AGAIN, 'an answer with a hint is graded HARD when right')
  ok(LADDER_CAP_DAYS.every((d, i) => i === 0 || d > LADDER_CAP_DAYS[i - 1]) && LADDER_CAP_DAYS[2] <= 8, 'recognition rungs cannot buy a long gap')
}

/* ---------------- how a form is written (lib/inflect.js) ---------------- */
{
  await loadSpell()
  const line = (h, f, given, pos = 'v') => inflection(h, f, pos)?.line(given)
  for (const [h, f, given, said, pos] of [
    ['stop', 'stopped', 'stoped', 'p 要寫兩次，再加 -ed'], ['refer', 'referred', 'refered', 'r 要寫兩次，再加 -ed'], ['get', 'getting', 'geting', 't 要寫兩次，再加 -ing'],
    ['invite', 'invited', 'inviteed', '字尾有 e 了，只加 -d'], ['date', 'dating', 'dateing', '去掉字尾的 e，再加 -ing'], ['die', 'dying', 'dieing', 'ie 改成 y，再加 -ing'],
    ['supply', 'supplies', 'supplys', 'y 改成 i，再加 -es'], ['occupy', 'occupied', 'occupyed', 'y 改成 i，再加 -ed'], ['wish', 'wishes', 'wishs', '字尾是 sh，要加 -es'], ['potato', 'potatoes', 'potatos', 'potato 要加 -es', 'n'],
    ['leaf', 'leaves', 'leafs', 'f 改成 v，再加 -es', 'n'], ['wife', 'wives', 'wifes', 'fe 改成 ve，再加 -s', 'n'], ['offer', 'offered', 'offerred', 'r 只寫一次，直接加 -ed'], ['develop', 'developed', 'developd', 'develop 直接加 -ed'],
    ['say', 'says', 'saies', 'a 後面的 y 不變，直接加 -s'], ['enjoy', 'enjoyed', 'enjoied', 'o 後面的 y 不變，直接加 -ed'], ['study', 'studying', 'studing', 'y 不變，直接加 -ing'], ['month', 'months', 'monthes', 'month 直接加 -s', 'n'], ['begin', 'began', 'begined', '不規則變化：begin → began'], ['foot', 'feet', 'foots', '不規則變化：foot → feet', 'n']
  ]) {
    ok(line(h, f, given, pos) === said, `${given} for ${f}: ${line(h, f, given, pos)}`)
    if (given !== 'developd') ok(misspelt(h, f, given, pos), `${given} is ${f}, misspelled`)
  }
  ok(!inflection('stop', 'stop') && !misspelt('begin', 'began', 'begun') && !misspelt('begin', 'began', 'begins') && !misspelt('die', 'died', 'did'), 'another form is no misspelling')
  const other = (h, f) => spellings(wordOf(h), f).join()
  ok(other('cancel', 'canceled') === 'cancelled' && other('color', 'color') === 'colour' && other('realize', 'realized') === 'realised' && other('refer', 'referred') === '' && other('fill', 'filled') === '', 'cancelled, colour, realised are English; refered is not')
  // where a word is typed, its other spelling is right — also the ones no list of forms has
  const typed = (h, text, mode = 'cloze', variant = 'type') => { for (let turn = 0; turn < 12; turn++) { const t = taskFor({ word: wordOf(h), mode, forms, turn, variant, pool: [] }); if (t.target === h) return judge(t, { text }) } }
  for (const [h, text] of [['color', 'colour'], ['color', 'olour'], ['theater', 'theatre'], ['inquiry', 'enquiry'], ['mom', 'mum']]) { const v = typed(h, text); ok(!v || (v.correct && v.variant && !v.hinted), `${text} for ${h}: ${JSON.stringify(v)}`) }
  // a misspelling is no form of the word, though the list the words come from had it among them
  for (const [h, text] of [['advertisement', 'advertisment'], ['focus', 'focuss'], ['prefer', 'prefered'], ['refer', 'refering'], ['suffer', 'sufferred'], ['transfer', 'transfering'], ['reveal', 'revealled'], ['fulfill', 'fulfiled'], ['traffic', 'traffick'], ['story', 'storys']]) { const v = typed(h, text); ok(v && !v.correct && !v.also && !wordOf(h).family.includes(text), `${text} is not ${h}: ${JSON.stringify(v)}`) }
  ok(likes.size >= 10, `other spellings came up as answers: ${[...likes].slice(0, 6)}`)
}

/* ---------------- spelling feedback ---------------- */
{
  const d = spellDiff('receive', 'recieve')
  ok(d.map(x => x.ch).join('') === 'receive' && d.filter(x => !x.ok).length <= 2 && d.filter(x => x.ok).length >= 5, `receive / recieve: ${d.map(x => (x.ok ? x.ch : x.ch.toUpperCase())).join('')}`)
  ok(spellDiff('available', 'avalable').filter(x => !x.ok).length === 1, 'one missing letter is one mark')
  ok(spellDiff('quiet', '').every(x => !x.ok), 'nothing typed: every letter is to learn')
  // … and the line above them says what is wrong with it: a letter too many is no wrong order
  const why = (h, given, target = h) => feedbackFor({ task: { kind: target === h ? 'spell' : 'type', target, headword: h }, verdict: { correct: false, given }, word: wordOf(h), forms, zhOf })
  const said = (h, given) => why(h, given).headline
  ok(said('tonight', 'tonigth') === '字母都有，順序不對：' && said('be', 'bea') === '多了 1 個字母，正確的是：' && said('crime', 'criai') === '差 2 個字母，紅色的地方：', `${said('tonight', 'tonigth')} ${said('be', 'bea')} ${said('crime', 'criai')}`)
  ok(said('begin', 'beeginn') === '多了 2 個字母，正確的是：' && said('begin', 'begaan') === '紅色的地方不一樣：' && !!why('begin', 'begaan').tip, `a number only where it is one: ${said('begin', 'beeginn')} ${said('begin', 'begaan')}`)
  // the ending: it is the rule that helps, not saying the word piece by piece; and begined is no began with letters changed
  const [stop, begin] = [why('stop', 'stoped', 'stopped'), why('begin', 'begined', 'began')]
  ok(stop.headline === '差 1 個字母，紅色的地方：' && !stop.tip && !!why('receive', 'recieved', 'received').tip, `stoped: ${stop.headline}`)
  ok(begin.cause === 'spelling' && !begin.headline && !begin.spell && !begin.tip, `begined: ${begin.headline}`)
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

console.log(`tasks: ${words.length} words × ${ASKED.length} ways × 4 turns — ${n} checks ok\n  kinds: ${JSON.stringify(kinds)}`)
