#!/usr/bin/env node
/**
 * v9 — after a mistake with a word (lib/followup.js): every kind of question, every cause, over the whole dictionary.
 *
 *   · one line of reason: never empty, 26 Chinese characters at most, in Taiwan's typesetting, and true — the meanings
 *     and parts of speech it names are the ones the data holds;
 *   · one example question: never the sentence just asked, exactly one right answer, and only what has a recording.
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import HOOKS from '../src/data/hooks.js'
import { makeForms, POS_ZH } from '../src/lib/forms.js'
import { taskFor, judge, makeFrames, clozeVariants, linksOf } from '../src/lib/tasks.js'
import { diagnose, otherWord } from '../src/lib/explain.js'
import { formReason } from '../src/lib/slot.js'
import { kinGap, posIn } from '../src/lib/kin.js'
import { clozeSentences, plainSentences } from '../src/lib/wordsrs.js'
import { loadSpell, spellOf, spellReason } from '../src/lib/spell.js'
import { lookAlike } from '../src/lib/confusion.js'
import { couldFit } from '../src/lib/alike.js'
import { simplifiedIn } from '../src/lib/hant.js'
import { followFor, causeOf, REASON_MAX, wide } from '../src/lib/followup.js'
import { inflection } from '../src/lib/inflect.js'
import { makeLookup } from '../src/lib/lexicon.js'
import { hasRecorded, setHeadwords, setRecorded } from '../src/lib/audioTts.js'
import RECORDED from '../src/data/recorded.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seedData = read('src/data/words.seed.json')
const forms = makeForms({ raw: WORDFORMS, base, affix: read('src/data/affix.json') })
const words = base.map(b => ({ id: b.id, headword: b.h, family: b.f || [], ...seedData[b.id] }))
const byHead = new Map(words.map(w => [w.headword, w]))
const wordOf = h => byHead.get(String(h).toLowerCase()) || null
const byId = new Map(words.map(w => [w.id, w]))
/** As stores/words.js has it. */
const dict = { get: id => byId.get(id) || null, find: wordOf, lookup: makeLookup(base), forms }
const frames = makeFrames(words)
await loadSpell()
setHeadwords(base.map(b => b.h)); setRecorded(RECORDED)

let n = 0
const ok = (cond, name) => { n++; if (!cond) { console.error(`✗ ${typeof name === 'function' ? name() : name}`); process.exit(1) } }
let state = 91
const rand = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296 }
const int = k => Math.floor(rand() * k)

/* ---------------- the rules, written out again ---------------- */
const clean = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '')
const parts = zh => clean(zh).split(/[;；，,、/]/).map(x => x.trim()).filter(Boolean)
const meaningsOf = w => w.meanings.flatMap(m => parts(m.zh))
/** Of a relative outside the dictionary, what the word's own entry says it means. */
const toldOf = (w, rel) => parts(linksOf(w, forms).family.find(k => k.w === rel)?.zh)
const core = x => { const t = x.replace(/[.…⋯\s]/g, ''); return t.length > 1 ? t.replace(/[的地得了]$/, '') : t }
/** Its meaning in this sentence: of those the sense lists, the one that the translation has (the key to success: 關鍵), else any of them. */
const there = (w, s) => { const all = parts(w.meanings[s.m]?.zh); const whole = all.find(g => core(g) && s.zh.includes(core(g))); return whole ? [whole] : all }
const near = (x, y) => core(x).includes(core(y)) || core(y).includes(core(x))
const share = (a, b) => meaningsOf(a).some(x => meaningsOf(b).some(y => near(x, y)))
/** "My ＿ works at a local bank": is it a sentence of this word as well, in any of its forms? */
const lettersOf = t => t.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
const alsoIts = (s, w) => w.examples.some(e => [w.headword, ...w.family].some(f => lettersOf(`${s.before} ${f} ${s.after}`) === lettersOf(e.en)))
/** A sentence of this word (two words may have the same one). */
const own = new Map(words.map(w => [w.id, clozeSentences(w)]))
const sentenceOf = (w, en) => own.get(w.id).find(s => s.en.toLowerCase() === en.toLowerCase())
const phrases = new Map()
for (const w of words) for (const c of w.confusables.filter(c => c.kind === 'colloc')) phrases.set(c.word.toLowerCase(), [...(phrases.get(c.word.toLowerCase()) || []), c.diff])

function lineOk (line, tag) {
  ok(line && wide(line) <= REASON_MAX, () => `${tag}: a reason of 1–26 characters (${wide(line)}) — ${line}`)
  ok(!simplifiedIn(line), () => `${tag}: Traditional Chinese — ${line}`)
  ok(!/[\u4E00-\u9FFF][A-Za-z]|[A-Za-z][\u4E00-\u9FFF]/.test(line), () => `${tag}: a space between Chinese and English — ${line}`)
  ok(!/\s[\u3000-\u303F\uFF00-\uFFEF]|[\u3000-\u303F\uFF00-\uFFEF]\s|\s\s|^\s|\s$|undefined|null|NaN|[。；，、：]$/.test(line), () => `${tag}: set properly — "${line}"`)
}

const kinds = {}; const causes = {}; const shown = {}; let withPhrase = 0
/** Does the translation of the sentence have anything of what the word is said to mean there? (that of "What on earth are you doing?" has not) */
const tells = (w, s) => parts(w.meanings[s.m]?.zh).some(g => [...core(g)].some(c => s.zh.includes(c)))
const vague = new Set(); let family = 0
/** Questions with a or an before the gap; those which that alone answers. */
let articles = 0; let away = 0
const vowel = h => (/^[aeiou]/.test(h) && !/^(uni|use|usu|eu|one)/.test(h)) || /^(hour|honest|honor)/.test(h)
const formed = {}
const known = new Set(words.flatMap(w => [w.headword, ...w.family.map(f => f.toLowerCase())]))
/** Everything a follow must be. */
function followOk (m, f, tag) {
  lineOk(f.reason, tag)
  if (f.hook) ok(f.hook === HOOKS[m.word.headword], () => `${tag}: the hook is the word's own`)
  ok(f.right.toLowerCase().includes(String(m.task?.target || m.word.headword).toLowerCase()) && f.ref === `word:${m.word.id}` && f.cause, () => `${tag}: right, ref, cause (${f.right})`)
  ok(!m.unknown || f.mine === '', () => `${tag}: nothing was answered`)
  // the ✓ line is one line on a phone 375 wide: 14.5 Chinese characters, and a letter about half of one
  const [en, zh = ''] = f.right.split('　')
  ok(!zh.includes('；') || en.length * 0.53 + 1 + wide(zh) <= 14, () => `${tag}: the ✓ line is too long (${f.right})`)
  // the meanings it names are the words' (the lines of the spelling data are checked in test-spell.mjs, the hooks in their own)
  const spelled = [spellReason(m.word.headword, f.mine), spellReason(m.word.headword), HOOKS[m.word.headword]].includes(f.reason)
  if (!spelled) for (const [, h, q, zh] of f.reason.matchAll(/([A-Za-z]+) 是(「?)([^；，（」]+)/g)) {
    if (/詞$|過去|單數/.test(zh)) continue
    // 「or 是否則」 is read as 是否, 「at 是在」 as nothing: such a meaning is quoted, and the one beside it as well
    ok(q || (zh.length > 1 && !/^[是否]|…/.test(zh)), () => `${tag}: does not read — ${f.reason}`)
    ok(!f.reason.includes('「') || q, () => `${tag}: one is quoted and the other is not — ${f.reason}`)
    const told = toldOf(m.word, h); const w = wordOf(h) || (!told.length && dict.get(dict.lookup(h)))
    ok(zh.split('、').every(g => (w ? meaningsOf(w) : told).includes(g)), () => `${tag}: ${h} is not ${zh} — ${f.reason}`)
  }
  const not = f.reason.match(/^這裡要的是 ([a-z']+)（(.+)），不是 (.+)$/)
  if (not) ok(not[1] === (m.task?.target || m.word.headword) && meaningsOf(m.word).includes(not[2]) && not[3] === m.given && not[3] !== not[1], () => `${tag}: ${f.reason}`)
  for (const [, h, zh] of f.reason.matchAll(/([A-Za-z]+) 是(名詞|動詞|形容詞|副詞)/g)) {
    if (h === m.task?.target && h !== m.word.headword) { ok(POS_ZH[posIn(m.word, m.s, forms)] === zh, () => `${tag}: ${h} is no ${zh}`); continue }
    ok(POS_ZH[forms.posOf(h)] === zh || meaningsOf(wordOf(h) || m.word).includes(zh) || (wordOf(h)?.meanings || []).some(x => POS_ZH[x.pos.replace('.', '')] === zh), () => `${tag}: ${h} is no ${zh}`)
  }

  const q = f.q
  ok(q, () => `${tag}: there is always an example question`)
  kinds[q.kind] = (kinds[q.kind] || 0) + 1
  causes[`${m.kind}/${f.cause}`] = (causes[`${m.kind}/${f.cause}`] || 0) + 1
  const key = `${m.ear ? 'ear' : m.kind}/${f.cause}/${q.kind}`
  if (!(shown[key]?.length >= 6)) (shown[key] ||= []).push(`${m.word.headword} ← ${f.mine || '—'} | ${f.reason}${f.hook ? ` ⟂ ${f.hook}` : ''} | ${q.kind === 'build' ? `build ${q.word}` : `${q.ask || ''} ${q.stem || `♪${q.say}`} [${q.options.map(o => (o.correct ? '✓' : '') + o.text).join(' / ')}]`}`)
  if (q.kind === 'build') { ok(q.word === m.word.headword && spellOf(q.word), () => `${tag}: the word is built from its chunks`); return }

  const right = q.options.filter(o => o.correct); const wrong = q.options.filter(o => !o.correct)
  ok(right.length === 1 && wrong.length >= 1 && q.options.length <= 3, () => `${tag}: 2–3 options, one right`)
  ok(new Set(q.options.map(o => o.text)).size === q.options.length && q.options.every(o => o.text), () => `${tag}: options differ — ${q.options.map(o => o.text)}`)
  const of = words[words.findIndex(w => w.id === Number(q.ref.slice(5)))]
  ok(of, () => `${tag}: whose question it is`)

  if (q.kind === 'hear') {
    ok(q.say === of.headword && hasRecorded(q.say), () => `${tag}: ${q.say} is recorded`)
    const letters = right[0].text === of.headword
    if (!letters) for (const o of wrong) ok(!meaningsOf(of).some(x => near(x, o.text)), () => `${tag}: ${of.headword} could be ${o.text} too`)
    else ok(wrong.every(o => wordOf(o.text)), () => `${tag}: two words of the dictionary`)
    return
  }
  const gap = q.stem.includes('___'); const mark = q.stem.match(/`([^`]+)`/)
  ok(gap !== !!mark, () => `${tag}: a gap or a marked word — ${q.stem}`)
  // a form that was misspelled: which of two ways to write one of its kind (stopped, stoped)
  const form = f.cause !== 'form' && m.task && m.task.target !== m.word.headword && f.reason === inflection(m.word.headword, m.task.target, posIn(m.word, m.s, forms))?.line(m.given) ? inflection(m.word.headword, m.task.target, posIn(m.word, m.s, forms)) : null
  if (form) {
    formed[form.rule] = (formed[form.rule] || 0) + 1
    ok(gap && wrong.length === 1, () => `${tag}: one gap, two ways to write it`)
    if (q.stem.includes('→')) { ok(form.rule === 'own' && q.stem === `${m.word.headword} → ___` && right[0].text === m.task.target && form.slips.includes(wrong[0].text), () => `${tag}: ${q.stem} [${q.options.map(o => o.text)}]`); return }
    const full = q.stem.replace('___', right[0].text); const s = of.examples.find(e => e.en.toLowerCase() === full.toLowerCase())
    ok(s && q.zh === s.zh && hasRecorded(s.en) && s.en !== m.s?.en, () => `${tag}: another recorded sentence (${full})`)
    if (form.rule === 'own') { ok(right[0].text === m.task.target && form.slips[0] === wrong[0].text, () => `${tag}: the same form again (${q.options.map(o => o.text)})`); return }
    const g = inflection(of.headword, right[0].text, '')
    ok(of !== m.word && g?.rule === form.rule && g.slips.includes(wrong[0].text) && !known.has(wrong[0].text), () => `${tag}: ${q.options.map(o => o.text)} follow the same rule (${form.rule})`)
    if (f.reason.includes('只寫一次')) ok(new RegExp(`(.)\\1${g.end}$`).test(wrong[0].text), () => `${tag}: after "${f.reason}" a letter too many (${wrong[0].text})`)
    return
  }
  if (gap) {
    ok(q.stem.split('___').length === 2 && q.options.every(o => /^[A-Za-z']+$/.test(o.text)), () => `${tag}: one gap, words to fill it`)
    const full = q.stem.replace('___', right[0].text)
    const an = q.stem.match(/\b(an?)\s+["“(]*___/i)
    if (an) {
      articles++
      ok(vowel(right[0].text) === (an[1].toLowerCase() === 'an'), () => `${tag}: ${full}`)
      if (wrong.every(o => vowel(o.text) !== vowel(right[0].text))) away++
    }
    if (q.ask) {
      const zh = (phrases.get(full.toLowerCase()) || []).find(d => q.ask.replace(/ /g, '').includes((clean(d) || d).replace(/[？。！]$/, '').replace(/ /g, '')))
      ok(zh && full !== m.task.colloc?.en, () => `${tag}: another phrase of the dictionary (${full})`)
      for (const o of wrong) { const w = wordOf(o.text); ok(w && !share(w, of) && !(phrases.get(q.stem.replace('___', o.text).toLowerCase()) || []).some(d => near(d, zh)) && !meaningsOf(w).some(g => zh.includes(g)), () => `${tag}: "${q.stem.replace('___', o.text)}" (${zh})`) }
      return
    }
    const hit = { s: sentenceOf(of, full) }
    ok(hit.s && q.zh === hit.s.zh && hasRecorded(hit.s.en), () => `${tag}: a recorded sentence of ${of.headword} (${full})`)
    ok(full.toLowerCase() !== m.s?.en?.toLowerCase() && !(m.seen || []).includes(hit.s.en), () => `${tag}: not the sentence just asked`)
    for (const o of wrong) {
      if (f.cause === 'family' || m.kind === 'pos' || (m.kind === 'form' && !m.task.from.own && !['form', 'meaning'].includes(f.cause))) ok(kinGap(of, hit.s, forms, wordOf)?.kin.some(k => k.w === o.text), () => `${tag}: ${o.text} cannot stand in "${hit.s.en}"`)
      else if (f.cause === 'form' || (m.kind === 'form' && f.cause !== 'meaning')) {
        const r = formReason(hit.s.before, hit.s.after, hit.s.answer, of.headword, posIn(of, hit.s, forms))
        ok(r && forms.related(of.headword, o.text) && o.text !== right[0].text, () => `${tag}: two forms of ${of.headword} (${q.options.map(x => x.text)}) in "${hit.s.en}"`)
      } else {
        const w = wordOf(o.text); const theirs = w ? meaningsOf(w) : toldOf(of, o.text)
        const both = () => `${tag}: "${hit.s.en}" (${hit.s.zh}) could take ${o.text} too`
        ok(!w || !alsoIts(hit.s, w), both)
        if (forms.related(o.text, of.headword)) {
          // two of a family (employer, employee): the Chinese has the meaning of the one, and of the other none but what is inside it (可能, in 不可能)
          const has = parts(of.meanings[hit.s.m].zh).map(core).filter(g => g.length > 1 && hit.s.zh.includes(g))
          ok(theirs.length && has.length && theirs.map(core).filter(g => hit.s.zh.includes(g)).every(g => has.some(h => h !== g && h.includes(g))), both)
          family++
        } else ok(theirs.length && !theirs.some(g => meaningsOf(of).some(h => near(g, h)) || clean(hit.s.zh).includes(g)), both)
        ok(['\u0020', '（', '：'].some(c => f.reason.includes(of.headword + c)), () => `${tag}: the line speaks of ${of.headword} — ${f.reason}`)
        ok(!there(of, hit.s).length || there(of, hit.s).some(z => f.reason.includes(z)), () => `${tag}: the line names its meaning there (${there(of, hit.s)}) — ${f.reason}`)
        if (!tells(of, hit.s)) { vague.add(hit.s.en); ok(!plainSentences(of).some(s => s.answer.toLowerCase() === of.headword && ![m.s?.en, ...(m.seen || [])].includes(s.en) && tells(of, s) && !couldFit(of, s, w, forms.related)), () => `${tag}: a clearer sentence than "${hit.s.en}" (${hit.s.zh})`) }
      }
    }
  } else {
    const full = q.stem.replace(/`/g, '')
    if (full !== of.headword) {
      const hit = { s: sentenceOf(of, full) }
      ok(hit.s && full !== m.s?.en && hasRecorded(full), () => `${tag}: another sentence of ${of.headword} (${full})`)
      const free = clozeSentences(of).filter(s => ![m.s?.en, ...(m.seen || [])].includes(s.en))
      if (!tells(of, hit.s)) { vague.add(full); ok(!free.some(s => s.m === hit.s.m && tells(of, s)), () => `${tag}: a clearer sentence than "${full}" (${hit.s.zh})`) }
      ok(!there(of, hit.s).length || there(of, hit.s).includes(right[0].text), () => `${tag}: its meaning there (${right[0].text})`)
    }
    for (const o of wrong) ok(!meaningsOf(of).some(x => near(x, o.text)), () => `${tag}: ${of.headword} could be ${o.text} too`)
    // the ✓ line has it, and the line under it a phrase in which the word means that; or that line names it
    const phrase = f.reason.match(/^例如 ([^（]+)（(.+)）$/)
    if (phrase) {
      const c = m.word.confusables.find(c => c.kind === 'colloc' && c.word === phrase[1])
      ok((m.unknown || !m.other) && c && clean(c.diff).replace(/ /g, '') === phrase[2].replace(/ /g, '') && f.right.includes(right[0].text) && near(clean(c.diff), right[0].text), () => `${tag}: a phrase that shows what it means there (${f.right}) — ${f.reason}`)
      withPhrase++
    } else if (f.reason === HOOKS[m.word.headword]) ok(!f.hook && f.right.includes(right[0].text), () => `${tag}: its hook, once; the ✓ line has the meaning (${f.right})`)
    else ok(f.reason.includes(right[0].text), () => `${tag}: the line names the meaning asked for (${right[0].text}) — ${f.reason}`)
  }
}

/* ---------------- every word, missed in every way ---------------- */
const swap = (h, i) => h.slice(0, i) + h[i + 1] + h[i] + h.slice(i + 2)
const typo = h => { const c = spellOf(h); const i = c ? c.tricky : 0; const r = int(4); return r === 0 && h.length > 3 ? swap(h, 1 + int(h.length - 2)) : r === 1 && h.length > 4 ? h.slice(0, 2) + h.slice(3) : c.chunks.map((x, k) => (k === i ? x.wrong[int(x.wrong.length)] : x.text)).join('') }
let asked = 0
for (const [i, word] of words.entries()) {
  const deck = words.slice(Math.max(0, i - 90), i + 90)
  const ctx = { forms, wordOf, pool: deck, all: words, frames, hooks: HOOKS, seed: i * 7919 + 3 }
  const go = (m, tag) => { asked++; followOk(m, followFor(m, ctx), `${word.headword}, ${tag}`) }
  const others = deck.filter(w => w !== word && !share(w, word) && !forms.related(w.headword, word.headword) && ![...word.meanings.map(x => x.zh).join('')].some(c => /[\u4E00-\u9FFF]/.test(c) && w.meanings.some(x => x.zh.includes(c))))
  const look = words.find(w => w !== word && lookAlike(w.headword, word.headword) && !share(w, word) && !forms.related(w.headword, word.headword))
  const other = others[int(others.length)]

  // several words on a screen
  for (const [o, ear] of [[other, false], [other, true], [look, false], [look, true]]) {
    if (!o) continue
    const m = { word, kind: 'match', ear, other: o, given: 'x' }
    ok(causeOf(m) === (ear ? 'listening' : lookAlike(o.headword, word.headword) ? 'lookalike' : 'meaning'), `${word.headword}: its cause`)
    go(m, `match${ear ? ' by ear' : ''}, taken for ${o.headword}`)
  }
  go({ word, kind: 'match', unknown: true }, 'match, not known')
  go({ word, kind: 'match', ear: true, unknown: true }, 'match by ear, not known')
  for (const s of plainSentences(word).slice(0, 3)) {
    go({ word, kind: 'gap', s, unknown: true, seen: [s.en] }, 'gap, not known')
    if (other && !s.zh.includes(meaningsOf(other)[0])) go({ word, kind: 'gap', s, other, given: other.headword, seen: [s.en, plainSentences(other)[0]?.en] }, `gap, ${other.headword} put in`)
  }

  // one word on a screen: every task there is, answered wrong in every way there is
  const ask = (mode, how, variant = '') => {
    const turn = int(6)
    const task = taskFor({ word, mode, how, pool: deck, forms, frames, wordOf, seed: i + 5, turn, variant })
    const miss = (a, tag) => {
      const v = judge(task, a)
      if (v.correct || v.also) return
      const o = otherWord({ task, verdict: v, word, words: dict })
      go({ word, kind: task.kind, task, cause: diagnose({ task, verdict: v, word, other: o, forms }), unknown: v.unknown, given: v.given, other: o, s: task.sentence }, `${task.kind}, ${tag}`)
    }
    miss({ unknown: true }, 'not known')
    if (task.options) task.options.forEach((o, k) => miss({ optionIndex: k }, `picked ${o.text ?? o.zh}`))
    else {
      const t = typo(word.headword)
      miss({ text: t }, `typed ${t}`)
      miss({ text: 'zz' }, 'typed zz')
      if (other) miss({ text: other.headword }, `typed ${other.headword}`)
      if (task.from) miss({ text: task.from.w }, `typed ${task.from.w} back`)
      // a relative in another part of speech; one in the same (hardly for hard), and that in one of its forms
      const like = linksOf(word, forms).family.filter(k => k.pos === task.posKey)
      for (const t of [forms.siblings(word.headword)[0]?.w, like[int(like.length)]?.w, wordOf(like[0]?.w)?.family[0]]) if (t) miss({ text: t }, `typed ${t}`)
      const f = word.family[int(word.family.length)]
      if (f) miss({ text: f }, `typed ${f}`)
    }
  }
  // (what is chosen or written alone: every third word, or all of them with --all)
  if (i % 3 && !process.argv.includes('--all')) continue
  ask('meaning'); ask('listen'); ask('recall'); ask('spell', 'chunk'); ask('spell', 'spell'); ask('dictation')
  for (const v of clozeVariants(word, forms, wordOf)) ask('cloze', 'spell', v)
}
ok(['pick', 'hear', 'build'].every(k => kinds[k] > 2000), `all kinds of questions are asked: ${JSON.stringify(kinds)}`)
ok(articles > 1000 && away < articles / 50, `a or an before the gap does not give the answer away (${away} of ${articles}: no other sentence)`)
for (const c of ['unknown', 'family', 'form', 'lookalike', 'meaning', 'spelling', 'recall', 'listening']) ok(Object.keys(causes).some(k => k.endsWith('/' + c)), `${c} comes up`)

/* ---------------- the right word and the right form, written wrongly ---------------- */
{
  let missed = 0; let ruled = 0
  for (const [i, word] of words.entries()) {
    const seen = new Set()
    for (let turn = 0; turn < 12; turn++) {
      const task = taskFor({ word, mode: 'cloze', variant: 'type', forms, wordOf, turn, pool: [] })
      if (task.kind !== 'type' || task.target === word.headword || seen.has(task.sentence.en)) continue
      seen.add(task.sentence.en)
      const form = inflection(word.headword, task.target, posIn(word, task.sentence, forms))
      const t = task.target
      for (const given of new Set([...form.slips, `${t.slice(0, -1)}`, `${t}e`, swap(t, 1 + int(Math.max(1, t.length - 2)))])) {
        const verdict = judge(task, { text: given })
        if (verdict.correct) continue
        const other = wordOf(given); const cause = diagnose({ task, verdict, word, other, forms })
        const m = { word, kind: 'type', task, cause, given: verdict.given, other: other === word ? null : other, s: task.sentence }
        const f = followFor(m, { forms, wordOf, pool: words.slice(0, 300), all: words, frames, hooks: HOOKS, seed: i * 31 + turn })
        followOk(m, f, `${word.headword}, ${given} typed for ${t}`)
        missed++
        // written by the wrong rule: the rule is what it is told
        if (form.slips.includes(verdict.given)) { ruled++; ok(f.reason === form.line(given) && f.q.kind === 'pick', () => `${given} for ${t}: ${f.reason}`) }
      }
    }
  }
  ok(ruled > 500 && ['double', 'e', 'drop', 'y', 'es', 'plain', 'own'].every(r => formed[r]), `forms: ${missed} misspelled, ${ruled} by the wrong rule — ${JSON.stringify(formed)}`)
  console.log(`  forms: ${missed} misspelled, ${ruled} by the wrong rule; examples by rule ${JSON.stringify(formed)}`)
}

/* ---------------- a deck of one lesson, on the first day ---------------- */
for (const w of words.slice(0, 40)) {
  const f = followFor({ word: w, kind: 'match', unknown: true }, { forms, wordOf, pool: [w], all: words, seed: 4 })
  followOk({ word: w, kind: 'match', unknown: true }, f, `${w.headword}, the only word known`)
}

/* ---------------- the learners' own mistakes ---------------- */
{
  const at = (h, kind, given, x = {}) => followFor({ word: wordOf(h), kind, given, other: wordOf(given), cause: x.cause || 'spelling', task: { target: h, sentence: null, ...x.task } }, { forms, wordOf, pool: words.slice(0, 300), all: words, hooks: HOOKS, seed: 5 })
  const t = at('tonight', 'spell', 'tonigth')
  ok(/g-h-t|igh/.test(t.reason) && t.q.kind === 'build' && t.q.word === 'tonight' && t.mine === 'tonigth', `tonigth → ${t.reason}`)
  ok(at('answer', 'spell', 'anwser').reason.length > 3 && at('crime', 'chunk', 'crmie').q.kind === 'build', 'anwser, crmie: a line, and the word is built')
  const tiles = followFor({ word: wordOf('location'), kind: 'chunk', given: 'lowcation', pieces: ['low', 'ca', 'tion'], cause: 'spelling', task: { target: 'location', sentence: null } }, { forms, wordOf, pool: words.slice(0, 300), all: words, hooks: HOOKS, seed: 3 })
  ok(/^lo 念/.test(tiles.reason) && tiles.q.kind === 'build' && tiles.q.was.join('·') === 'low·ca·tion' && tiles.mine === 'lowcation', `low · ca · tion: the line and the look know which tile it was (${tiles.reason})`)
  console.log(`  tonigth → ${t.reason}；anwser → ${at('answer', 'spell', 'anwser').reason}；foundtion → ${at('foundation', 'spell', 'foundtion').reason}`)
}

/* ---------------- a relative, or a word that says nearly the same ---------------- */
{
  const typed = (h, re, given, variant = 'type') => {
    const word = wordOf(h)
    for (let turn = 0; turn < 12; turn++) {
      const task = taskFor({ word, mode: 'cloze', variant, forms, frames, wordOf, turn, pool: [] })
      if (task.kind !== variant || !re.test(task.sentence.en)) continue
      const verdict = judge(task, { text: given }); const other = otherWord({ task, verdict, word, words: dict }); const cause = diagnose({ task, verdict, word, other, forms })
      const m = { word, kind: variant, task, cause, given: verdict.given, other, s: task.sentence }
      const f = followFor(m, { forms, wordOf, pool: words.slice(0, 300), all: words, frames, hooks: HOOKS, seed: 11 })
      followOk(m, f, `${h}, ${given} typed`)
      return f
    }
  }
  for (const [h, re, given, cause, said] of [
    // the part of speech is right and the meaning is not: it is the two meanings that are named …
    ['hard', /study/, 'hardly', 'meaning', /^hard 是努力地.*；hardly 是幾乎不$/], ['possible', /change seats/, 'impossible', 'meaning', /^possible 是可能的；impossible 是不可能的$/],
    ['employee', /badge/, 'employers', 'meaning', /^employee 是員工；employer 是雇主$/], ['gene', /./, 'genetics', 'meaning', /^gene 是基因；genetics 是遺傳學$/],
    // … or what is wanted, where nobody has said what the other one means, or the two mean nearly the same
    ['economy', /local/, 'economics', 'meaning', /^這裡要的是 economy（經濟），不是 economics$/], ['park', /dinner/, 'parking', 'form', /^這裡要的是 park（公園），不是 parking$/],
    ['shop', /gift/, 'store', 'recall', /^這裡要的是 shop（商店），不是 store$/], ['shop', /online/, 'store', 'recall', /^store 是商店，這裡是 shop（買東西）$/],
    // the other part of speech: that, as ever
    ['hard', /test/, 'hardly', 'family', /副詞/], ['store', /luggage/, 'storage', 'family', /^can 後面接動詞；storage 是名詞$/]
  ]) { const f = typed(h, re, given); ok(f && f.cause === cause && said.test(f.reason), `${given} for ${h}: ${f?.cause} — ${f?.reason}`) }
  // the right word in a form that cannot stand there
  for (const [h, re, given, said, q] of [
    ['own', /three properties/, 'owns', /^主詞是 they，動詞不加 s$/, 'pick'], ['run', /The trains/, 'runs', /^主詞是複數，動詞不加 s$/, 'pick'], ['own', /three properties/, 'owning', /^前面沒有 be 動詞，不能只用 -ing$/, 'pick'],
    ['send', /Did you/, 'sent', /^問句有 did，動詞用原形$/, 'pick'], ['child', /is playing/, 'children', /^後面的動詞是 is，主詞用單數$/, 'pick'],
    ['mistake', /careless/, 'mistaking', /^這裡要的是 mistake（錯誤），不是 mistaking$/, 'build']
  ]) { const f = typed(h, re, given, 'form'); ok(f?.cause === 'form' && said.test(f.reason) && f.q.kind === q, `${given} for ${h}: ${f?.cause} — ${f?.reason} (${f?.q.kind})`) }
}
ok(family > 150, `two of a family are told apart in a sentence whose translation names the one (${family} questions)`)

if (process.argv.includes('--show')) for (const [k, l] of Object.entries(shown).sort()) console.log(`\n${k}\n  ${l.join('\n  ')}`)
ok(vague.size < 160, `an example whose translation does not show the word is asked only where there is no other (${vague.size} sentences)`)
ok(withPhrase > 2000, `a word that was not known is shown in a phrase wherever there is one (${withPhrase})`)
console.log(`followup: ${asked} mistakes — ${n} checks ok\n  questions: ${JSON.stringify(kinds)}, ${withPhrase} lines with a phrase, ${vague.size} sentences whose translation does not show the word`)
