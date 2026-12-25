/**
 * After a mistake with a word: one line that says why, and one example question that can be answered from it (v9).
 *
 * "錯誤解釋太長，沒有人會看." The old sheet explained everything; nobody read it, and the same words were missed the
 * next day. So a miss is answered by the least that settles it — one line of 26 Chinese characters at most — and at
 * once by a question in which that line is used. The long explanation is still there, behind 看完整說明.
 *
 *   took A for B            「decline 是下降；reduce 是減少」       another sentence of A or B: which of the two?
 *   did not know it         「例如 operate a machine（操作機器）」    the word in another sentence: which meaning?
 *   heard A as B            「你選的是 quite，念的是 quiet」          one of the two is played: which one?
 *   could not spell it      「順序是 i-g-h」                          build it once from its chunks
 *   … one of its forms      「p 要寫兩次，再加 -ed」                  another form of this kind: which way is it written?
 *   part of speech          「a 後面缺的是名詞；decide 是動詞」       another gap of this kind, two of a family
 *   … of the same one       「hard 是努力地；hardly 是幾乎不」        another sentence of one of the two
 *   form                    「yesterday 是過去，動詞用過去式」        another gap of this kind, two forms of a word
 *   phrase                  「固定說法：make a decision（做決定）」    another phrase of the word, two words
 *
 * Every line is put together from what the dictionary holds (meanings, families, the sentence itself): where nothing
 * clever can be said for certain, 「A 是…；B 是…」. The question is never the sentence just asked, never has two right
 * answers (lib/alike.js, lib/kin.js), and where there is none of the kind that would be best, there is a plainer one:
 * scripts/test-followup.mjs goes through every word.
 *
 * Pure. The caller has loaded the spelling data (lib/spell.js loadSpell) — without it a misspelling is explained by
 * its meaning.
 */
import { clozeSentences, plainSentences } from './wordsrs.js'
import { fullGloss, glossHere, linksOf, cutColloc, relativeIn } from './tasks.js'
import { chipOf } from './stockScreen.js'
import { POS_ZH, normPos } from './forms.js'
import { slotReason, formReason, plainReason } from './slot.js'
import { kinGap, posIn } from './kin.js'
import { alike, couldFit, sameSound, glossesOf, glossesIn, glossesAt } from './alike.js'
import { lookAlike, editDistance } from './confusion.js'
import { spellReason } from './spell.js'
import { inflection, missedRule } from './inflect.js'
import { shuffle, hashSeed, posOf } from './game.js'

/** The longest a reason may be, in Chinese characters and their marks. English inside is not counted: it is narrow. */
export const REASON_MAX = 26
export const wide = s => [...String(s)].filter(c => c > '\u2E7F').length
/** The first of these lines that is short enough; the last is the plainest. */
const short = (...lines) => { const l = lines.filter(Boolean); return l.find(x => wide(x) <= REASON_MAX) || l.at(-1) || '' }

const lc = w => String(w || '').toLowerCase()
const headOf = w => lc(w?.headword)
const firstOf = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim()

/** Its meanings, one gloss each, that of sense `m` first. */
function senses (word, m = 0) {
  const all = (word?.meanings || []).map(x => firstOf(x.zh))
  return [...new Set([all[m], ...all].filter(Boolean))]
}
const senseIn = (word, s) => (s ? glossHere(word, s) : senses(word)[0]) || fullGloss(word)

/** 將A定義為B → 將 A 定義為 B, and without what stands in brackets */
const airy = zh => (String(zh || '').replace(/（[^（）]*）|\([^()]*\)/g, '').trim() || String(zh || '')).replace(/([\u4E00-\u9FFF])(?=[A-Za-z])|([A-Za-z])(?=[\u4E00-\u9FFF])/g, '$& ')

/** The ✓ line has room for so many Chinese characters on the smallest phone; a letter takes about half of one. */
const LINE_MAX = 14
/** 「further　進一步的；更進一步地」 does not fit: then the first of the two meanings. */
const beside = (w, zh) => `${w}　${w.length * 0.53 + 1 + wide(zh) <= LINE_MAX ? zh : zh.split('；')[0]}`

/** 重要的 and 重要 */
const sameZh = (x, y) => glossesIn(x)[0] === glossesIn(y)[0]

/**
 * 「decline 是下降」. A meaning that does not read after 是 is quoted: 「or 是否則」 would be read as 是否, and 「at 是在」 as
 * nothing at all. Beside a quoted one the other is quoted as well.
 */
const odd = zh => zh.split('、').some(g => [...g].length < 2 || /^[是否]|…/.test(g))
const is = (w, zh, quoted = odd(zh)) => (quoted ? `${w} 是「${zh}」` : `${w} 是${zh}`)

/** The meanings to name: those that must be there first, then as many as there is room for (`fill`). */
const named = (must, all) => [...new Set([...must, ...all].filter(Boolean))].slice(0, 2)
/** 「decline 是下降、婉拒；reduce 是減少」 — of each word first the meaning it had in the question. */
function apart (a, b, mustA, mustB, full) {
  const A = named(mustA, full ? senses(a) : []); const B = named(mustB, full ? senses(b) : [])
  if (!A.length) A.push(senses(a)[0])
  if (!B.length) B.push(senses(b)[0])
  const line = (x, y) => { const [m, n] = [x.join('、'), y.join('、')]; const q = odd(m) || odd(n); return `${is(headOf(a), m, q)}；${is(headOf(b), n, q)}` }
  return short(line(A, B), line(A, B.slice(0, 1)), line(A.slice(0, 1), B), line(A.slice(0, 1), B.slice(0, 1)))
}
/** 「decline 是下降、婉拒」 */
const alone = (w, must) => short(is(headOf(w), named(must, senses(w)).join('、')), is(headOf(w), named(must, senses(w))[0]))
/**
 * 「例如 operate a machine（操作機器）」: a phrase in which the word means this. For a word that was not known: what it
 * means stands in the ✓ line, and saying it twice helps nobody. '' when none of its phrases shows that meaning.
 */
function inPhrase (word, zh, { forms, seed }) {
  const core = zh.length > 2 ? zh.replace(/[的地]$/, '') : zh
  const c = one(linksOf(word, forms).colloc.filter(c => core && airy(c.zh).includes(core) && !/[.…⋯；;]/.test(c.en + c.zh) && cutColloc(c, word)), seed)
  const line = c && `例如 ${c.en}（${airy(c.zh)}）`
  return line && wide(line) <= REASON_MAX ? line : ''
}

/* ---------------- causes ---------------- */

/** Why a word of a group screen was missed (lib/explain.js diagnose says it for a word asked alone). */
export function causeOf ({ word, other, unknown, ear }) {
  if (unknown || !other) return 'unknown'
  if (ear) return 'listening'
  return lookAlike(word.headword, other.headword) ? 'lookalike' : 'meaning'
}

/* ---------------- questions ---------------- */

const gapped = s => `${s.before}___${s.after}`
const marked = s => `${s.before}\`${s.answer}\`${s.after}`

/** One of a list, by the seed. */
const one = (list, seed) => (list.length ? shuffle(list, seed)[0] : null)

/**
 * Does the translation of a sentence say the word as the dictionary does? That of "What on earth are you doing?"
 * has no 地球 in it: whoever has just read 「earth 是地球」 cannot tell from that. Such a sentence is asked only
 * where there is no other.
 */
const tells = (word, s) => glossesAt(word, s.m ?? 0).some(g => [...g].some(c => String(s.zh || '').includes(c)))
/**
 * Two of a family (employee, employer) could stand in each other's sentences; the Chinese decides where it has the
 * meaning of the one in full, and nothing of the other but what is inside that (可能 in 不可能).
 */
function decides (word, s, not) {
  const has = gs => gs.filter(g => String(s.zh || '').includes(g))
  const mine = has(glossesAt(word, s.m ?? 0)).filter(g => g.length > 1)
  return mine.length > 0 && has(glossesOf(not).all.map(g => g.replace(/(.)[的地]$/, '$1'))).every(g => mine.some(h => h !== g && h.includes(g)))
}

/** a or an before the gap, and only one of the two can follow it (There is a ＿: link or it): no question. By its sound, else its letters. */
const vowelFirst = w => (w.ipa ? /^[aeiouæɑɒɔəɚɛɜɝɪʊʌ]/.test(bare(w)) : /^[aeiou]/.test(headOf(w)))
const givenAway = (before, a, b) => /\ban?\s+["“‘(]*$/i.test(before) && vowelFirst(a) !== vowelFirst(b)

/**
 * Another sentence of one of two words, the gap to be filled with one of them. (`about`: which meaning of which word
 * it is — the line above has to name it.)
 */
function whichWord (a, b, { seen, seed, related }) {
  const own = (w, not) => plainSentences(w)
    .filter(s => lc(s.answer) === headOf(w) && !seen.has(s.en) && (related(w.headword, not.headword) ? decides(w, s, not) : !couldFit(w, s, not, related)))
    .map(s => ({ w, s }))
  const all = [own(a, b), own(b, a)]
  const clear = x => tells(x.w, x.s); const fair = x => !givenAway(x.s.before, a, b)
  const both = [x => clear(x) && fair(x), clear, fair].map(of => all.map(l => l.filter(of))).find(two => two.some(l => l.length)) || all
  // as often the word that was picked as the word that was asked: "always the other one" must not win
  const hit = one(both[seed % 2], seed) || one(both[1 - (seed % 2)], seed)
  if (!hit) return null
  return {
    about: { w: hit.w, zh: senseIn(hit.w, hit.s) },
    q: { kind: 'pick', stem: gapped(hit.s), zh: hit.s.zh, ref: `word:${hit.w.id}`, options: [a, b].map(w => ({ text: headOf(w), correct: w === hit.w })) }
  }
}

/** Words whose meanings can stand beside this one's as wrong answers. */
function wrongMeanings (word, k, { pool, all, seed, related, s = null, but = [], ear = false }) {
  const out = []
  const mix = hashSeed(`${word.id}|${seed}`)
  for (const list of [pool, all]) {
    const deck = shuffle(list.filter(w => w && w.id !== word.id), mix)
    for (const same of [true, false]) {
      for (const w of deck) {
        if (out.length >= k) return out
        const zh = senses(w)[0]
        if (!zh || (posOf(w) === posOf(word)) !== same || related(word.headword, w.headword) || (ear && sameSound(word, w))) continue
        if ([word, ...but, ...out].some(x => alike(x, w)) || String(s?.zh || '').includes(zh)) continue
        out.push(w)
      }
    }
  }
  return out
}

/**
 * The word in another sentence: which meaning has it there? Out of two when it was taken for another word, out of
 * three when it was not known. (`first`: rather a sentence where it means this)
 *
 * @returns {{ about, q }|null}
 */
function whichMeaning (word, other, ctx, first = '') {
  const said = senses(word).slice(0, 2)
  const free = clozeSentences(word).filter(s => !ctx.seen.has(s.en))
  const asked = free.filter(s => senseIn(word, s) === first); const named = free.filter(s => said.includes(senses(word, s.m)[0]))
  const clear = s => tells(word, s)
  const s = [asked.filter(clear), named.filter(clear), asked, named, free].map(l => one(l, ctx.seed)).find(Boolean) || null
  const use = other && !alike(word, other) && !String(s?.zh || '').includes(senses(other)[0]) ? [other] : []
  const rest = wrongMeanings(word, (other ? 1 : 2) - use.length, { ...ctx, s, but: use })
  if (!use.length && !rest.length) return null
  return {
    about: { w: word, zh: senseIn(word, s) },
    q: {
      kind: 'pick', stem: s ? marked(s) : `\`${headOf(word)}\``, ...(s ? { zh: s.zh } : { ask: '是什麼意思？' }), ref: `word:${word.id}`,
      options: [{ text: senseIn(word, s), correct: true }, ...[...use, ...rest].map(w => ({ text: senses(w)[0], correct: false }))]
    }
  }
}

/** One of two words is played: which one? In letters where they sound (or mean) nearly the same, else by meaning: that is what failed. */
function whichHeard (word, other, ctx) {
  if (other) {
    const said = ctx.seed % 2 ? word : other
    const letters = soundAlike(word, other) || alike(word, other)
    return {
      kind: 'hear', say: headOf(said), ref: `word:${said.id}`,
      options: [word, other].map(w => ({ text: letters ? headOf(w) : senses(w)[0], correct: w === said }))
    }
  }
  const rest = wrongMeanings(word, 2, { ...ctx, ear: true })
  if (!rest.length) return null
  return {
    kind: 'hear', say: headOf(word), ref: `word:${word.id}`,
    options: [{ text: senses(word)[0], correct: true }, ...rest.map(w => ({ text: senses(w)[0], correct: false }))]
  }
}
const bare = w => String(w?.ipa || '').replace(/[/ˈˌ.ː\s]/g, '')
/** Would the ear take one for the other? */
const soundAlike = (a, b) => {
  const x = bare(a); const y = bare(b)
  return lookAlike(a.headword, b.headword) || (!!x && !!y && editDistance(x, y) <= Math.max(1, Math.floor(Math.max(x.length, y.length) / 3)))
}

/** Words to look for an example in: the learner's own first, then the frequent ones (an id is a rank), then all. */
const near = ({ pool, all, seed }) => [...shuffle(pool, seed), ...shuffle(all.filter(w => w.id <= 1200), seed), ...shuffle(all, seed)]

/** Another sentence that asks for the same part of speech, with two of a family. */
function whichKin (rule, pos, givenPos, word, other, ctx) {
  const { forms, wordOf, seen, seed } = ctx
  const from = w => shuffle(plainSentences(w), seed).filter(s => !seen.has(s.en)).map(s => ({ w, s, g: kinGap(w, s, forms, wordOf) })).filter(x => x.g && x.g.pos === pos && (!rule || x.g.reason.rule === rule))
  const pickOf = x => x.g.kin.find(m => m.pos === givenPos) || (givenPos ? null : x.g.kin[0])
  const make = x => {
    const wrong = pickOf(x)
    return wrong && !givenAway(x.s.before, x.w, wordOf(wrong.w) || { headword: wrong.w }) && {
      kind: 'pick', stem: gapped(x.s), zh: x.s.zh, ref: `word:${x.w.id}`,
      options: [{ text: headOf(x.w), correct: true }, { text: wrong.w, correct: false }]
    }
  }
  // the word itself, the relative that was taken for it, then any family: the rule is what was missed
  for (const w of [word, other].filter(Boolean)) for (const x of from(w)) { const q = make(x); if (q) return q }
  for (const w of near(ctx)) for (const x of from(w)) { const q = make(x); if (q) return q }
  return givenPos ? whichKin(rule, pos, '', word, other, ctx) : rule ? whichKin('', pos, givenPos, word, other, ctx) : null
}

/** What a word would be wrong as, where the sentence asks for one of its forms: its plain form, or an inflected one. */
function wrongForm (w, s) {
  const head = headOf(w)
  if (lc(s.answer) !== head) return head
  return (w.family || []).map(lc).find(f => f !== head && !f.endsWith('ing') && !f.endsWith("'s")) || ''
}
/** Another sentence that asks for the same form, with two forms of its word. */
function whichForm (rule, word, ctx) {
  const { forms, seen, seed } = ctx
  if (!rule) return null
  for (const w of [word, ...near(ctx)]) {
    for (const s of shuffle(clozeSentences(w), seed)) {
      if (seen.has(s.en)) continue
      const r = formReason(s.before, s.after, s.answer, w.headword, posIn(w, s, forms))
      const wrong = r?.rule === rule && wrongForm(w, s)
      if (!wrong || wrong === lc(s.answer)) continue
      return { kind: 'pick', stem: gapped(s), zh: s.zh, ref: `word:${w.id}`, options: [{ text: lc(s.answer), correct: true }, { text: wrong, correct: false }] }
    }
  }
  return null
}
/** The rule a form follows, when its own sentence shows none ('' for truer and truest: there is no other sentence for those). */
function ruleOf (word, target, pos) {
  if (!['v', 'n'].includes(pos)) return ''
  if (lc(target) === headOf(word)) return pos === 'n' ? 'one' : 'base'
  if (pos === 'n') return 'many'
  if (/ing$/.test(target)) return 'ing:be'
  return /s$/.test(target) ? 'third' : 'past'
}

/** Another phrase of the word, with the word that was taken for it (or any other). */
function whichPhrase (word, other, asked, ctx) {
  const cuts = linksOf(word, ctx.forms).colloc.map(c => cutColloc(c, word)).filter(c => c && c.zh && lc(c.answer) === headOf(word) && c.en !== asked?.en)
  const cut = one(cuts.filter(c => !other || !givenAway(c.before, word, other)), ctx.seed) || one(cuts, ctx.seed)
  if (!cut) return null
  const mates = new Set(ctx.frames?.mates(cut) || [])
  const ok = w => w && headOf(w) !== headOf(word) && !mates.has(headOf(w)) && !couldFit(word, { before: cut.before, after: cut.after, zh: cut.zh }, w, ctx.related)
  const fair = w => ok(w) && !givenAway(cut.before, word, w)
  const wrong = fair(other) ? other
    : shuffle(ctx.pool.length > 20 ? ctx.pool : ctx.all, ctx.seed).find(w => posOf(w) === posOf(word) && fair(w)) || (ok(other) && other)
  if (!wrong) return null
  return {
    kind: 'pick', ask: `「${airy(cut.zh).replace(/[？。！]$/, '')}」怎麼說？`, stem: gapped(cut), ref: `word:${word.id}`,
    options: [{ text: headOf(word), correct: true }, { text: headOf(wrong), correct: false }]
  }
}

/* ---------------- one miss ---------------- */

/** What was written, without the ending the sentence asked for: recieved → recieve, suplies → suply. */
function stemOf (head, target, given, pos) {
  const base = inflection(head, target, pos)?.base
  const tail = base ? target.slice(base.length) : ''
  return tail && given.endsWith(tail) ? given.slice(0, -tail.length) + head.slice(base.length) : given
}

/** Is it a form of any word? "taped" for tapped is another word, "cancelled" for canceled the same one. */
let known = null; let knownOf = null
function isWord (x, all) {
  if (knownOf !== all) { knownOf = all; known = new Set(all.flatMap(w => [headOf(w), ...(w.family || []).map(lc)])) }
  return known.has(x)
}

/**
 * Another form that is written by the same rule, in its sentence, beside what it is not (stopped, stoped). Of a form
 * that follows no rule, another sentence in which it stands.
 */
function whichWriting (form, word, target, given, ctx) {
  const { seen, seed, all, forms } = ctx
  const ask = (s, w, right, wrong) => ({ kind: 'pick', stem: gapped(s), zh: s.zh, ref: `word:${w.id}`, options: [{ text: right, correct: true }, { text: wrong, correct: false }] })
  if (form.rule === 'own') {
    const at = new RegExp(`\\b${target}\\b`, 'i')
    const others = all.flatMap(w => (w.examples || []).filter(e => e?.en && !seen.has(e.en) && at.test(e.en)).map(e => ({ w, e })))
    const x = one(others, seed)
    if (!x) return { kind: 'pick', ask: '哪一個才對？', stem: `${headOf(word)} → ___`, ref: `word:${word.id}`, options: [{ text: target, correct: true }, { text: form.slips[0], correct: false }] }
    const i = x.e.en.search(at)
    return ask({ before: x.e.en.slice(0, i), after: x.e.en.slice(i + target.length), zh: x.e.zh }, x.w, target, form.slips[0])
  }
  // a letter too many (offerred): another word in which it is often doubled — that is before -ed or -ing, not before -s
  const twice = form.rule === 'plain' && given.startsWith(form.base + form.base.at(-1))
  const like = [f => f.tempting && (twice && form.end === 's' ? f.end !== 's' : f.end === form.end), f => f.tempting && !(twice && f.end === 's'), () => true]
  const words = near(ctx).filter(w => w.id !== word.id)
  for (const fits of like) {
    for (const w of words) {
      for (const s of shuffle(clozeSentences(w), seed)) {
        const right = lc(s.answer)
        const f = right !== headOf(w) && !seen.has(s.en) && inflection(headOf(w), right, posIn(w, s, forms))
        if (!f || f.rule !== form.rule || !fits(f)) continue
        const wrong = f.slips.find(x => !isWord(x, all))
        if (wrong) return ask(s, w, right, wrong)
      }
    }
  }
  return null
}

/**
 * @param {object} m  the miss
 * @param {object} m.word
 * @param {string} m.kind     'match' | 'gap' on a screen of several words, else the task's (lib/tasks.js)
 * @param {boolean} [m.ear]   match: the word was heard, not read
 * @param {string} [m.cause]  lib/explain.js diagnose(), for a word asked alone
 * @param {boolean} [m.unknown]
 * @param {string} [m.given]  what was picked or typed, as it was shown
 * @param {string[]} [m.pieces]  … and the chunk tiles it was laid from
 * @param {object} [m.other]  the word that was picked or typed, when the dictionary has it
 * @param {object} [m.s]      the sentence it was asked in
 * @param {object} [m.task]   lib/tasks.js
 * @param {string[]} [m.seen] sentences on the same screen
 * @param {object} ctx
 * @param {object} ctx.forms                    lib/forms.js
 * @param {(headword:string) => object|null} ctx.wordOf
 * @param {Array} ctx.pool                      the learner's words
 * @param {Array} ctx.all                       the dictionary
 * @param {object} [ctx.frames]                 lib/tasks.js makeFrames
 * @param {Object<string,string>} [ctx.hooks]   data/hooks.js
 * @param {number} ctx.seed                     from the clock
 * @param {string} [ctx.src]                    where it happened: review | learn | paper | notebook
 * @returns {{ cause, ref, src, mine, right, reason, hook, q }}  components/ui/FollowUp.vue
 */
export function followFor (m, { forms, wordOf = () => null, pool = [], all = pool, frames = null, hooks = {}, seed = 1, src = 'review' }) {
  const { word, task = null, unknown = false } = m
  const cause = m.cause || causeOf(m)
  const head = headOf(word)
  const s = m.s || task?.sentence || null
  const given = String(m.given || '')
  // a relative that was written, with the right part of speech and another meaning: outside the dictionary its meaning is
  // in the word's own entry (journalism, for journalist)
  const kin = cause === 'meaning' && ['type', 'form'].includes(m.kind) ? relativeIn(word, forms, given, m.other) : null
  const other = m.other && m.other.id !== word.id ? m.other
    : kin?.zh ? { id: 0, headword: kin.w, meanings: [{ zh: kin.zh, pos: kin.pos }], examples: [], family: [] } : null
  const related = forms?.related || (() => false)
  // recording, for a record: no form of the noun, and no question of one or many
  const target = lc(task?.target || head)
  const pos = s ? posIn(word, s, forms) : ''
  const noNoun = cause === 'form' && pos === 'n' && target === head && /(ing|ed)$/.test(lc(given))
  const ctx = {
    forms, wordOf, pool, all, frames, related,
    seed: hashSeed(`${word.id}|${seed}`), seen: new Set([s?.en, ...(m.seen || [])].filter(Boolean))
  }
  // a word that was to be spelled or written, not chosen
  const built = m.kind === 'chunk' || m.kind === 'spell'
  const made = built || ['type', 'form', 'colloc', 'dictation'].includes(m.kind)
  const spelling = built || cause === 'spelling' || (made && cause === 'recall' && m.kind !== 'colloc')
  const heard = m.ear || m.kind === 'listen' || m.kind === 'dictation'
  // what it means, as the question said it: whoever spells it by ear has not seen the sentence
  const meant = senseIn(word, built ? null : s)
  const out = {
    cause, ref: `word:${word.id}`, src,
    mine: unknown ? '' : given.slice(0, 40),
    right: beside(target, s && m.kind !== 'match' && !built ? meant : chipOf(word)),
    reason: '', q: null
  }
  const build = { kind: 'build', word: head, ...(m.pieces && { was: m.pieces }) }
  /** For a word that says the same: its meaning would explain nothing. */
  const not = `這裡要的是 ${target}（${meant}），不是 ${lc(given)}`
  const written = made && !unknown ? [head, target, lc(given), task?.posKey || pos] : null

  if (spelling && !(unknown && m.kind === 'dictation')) {
    // it is spelled: which part went wrong — or another word was written
    const other2 = other && cause !== 'spelling' ? other : null
    // the word is right and its ending is not, or the form follows no rule at all: then it is this that has to be known
    const rule = !other2 && written && missedRule(...written)
    out.reason = other2 ? (sameZh(meant, senses(other2)[0]) ? not : short(`${is(lc(given), senses(other2)[0])}，這裡是 ${head}（${meant}）`, apart(word, other2, [meant], [])))
      : rule ? rule.line(given)
        : spellReason(head, cause === 'spelling' && written ? m.pieces || stemOf(...written) : '') || alone(word, [meant])
    out.q = (rule && whichWriting(rule, word, target, lc(given), ctx)) || build
  } else if (m.kind === 'colloc') {
    const c = task.colloc
    out.right = c.en
    out.reason = short(`固定說法：${c.en}（${airy(c.zh)}）`, `固定說法：${c.en}`)
    out.q = whichPhrase(word, other, c, ctx) || build
  } else if ((cause === 'form' && !noNoun) || (m.kind === 'form' && unknown && task.from?.own)) {
    const r = s && (formReason(s.before, s.after, target, head, pos) || (pos === 'v' && target === head && plainReason(s.before, lc(given))))
    out.reason = (r && r.short) || (given && lc(given) !== target ? `這句要用 ${target}，不是 ${lc(given)}` : `這句要用 ${target}`)
    out.q = whichForm((r && r.rule) || ruleOf(word, target, pos), word, ctx) || build
  } else if (cause === 'family' || m.kind === 'pos' || (m.kind === 'form' && !kin && !noNoun)) {
    const r = s && pos ? slotReason(s.before, s.after, pos) : { found: false, rule: '' }
    const gp = unknown ? '' : normPos(forms?.posOf?.(given)) || normPos(other?.meanings?.[0]?.pos)
    const need = POS_ZH[pos]; const has = gp !== pos && POS_ZH[gp]
    out.reason = short(
      r.found && has && `${r.short}；${lc(given)} 是${has}`,
      r.found && r.short,
      need && has && `${is(target, need)}；${is(lc(given), has)}`,
      need && `這裡要用${need} ${target}`,
      alone(word, [meant]))
    out.q = (pos && whichKin(r.rule, pos, has ? gp : '', word, other, ctx)) || build
  } else if (heard) {
    const zh = m.kind === 'dictation' ? [meant] : [senses(word)[0]]
    if (unknown || !other) {
      out.reason = short(`念的是 ${head}（${named(zh, senses(word)).join('、')}）`, `念的是 ${head}（${zh[0]}）`)
      out.q = whichHeard(word, null, ctx) || build
    } else {
      out.reason = soundAlike(word, other)
        ? short(`你選的是 ${headOf(other)}，念的是 ${head}（${zh[0]}）`, `你選的是 ${headOf(other)}，念的是 ${head}`)
        : short(`念的是 ${head}（${zh[0]}），不是 ${headOf(other)}（${senses(other)[0]}）`, `念的是 ${head}，不是 ${headOf(other)}`)
      if (m.kind === 'dictation') out.reason = out.reason.replace('你選的是', '你寫的是')
      out.q = (!sameSound(word, other) && whichHeard(word, other, ctx)) || build
    }
  } else {
    // not known, or taken for another. The line names the meanings it had, and has in the example …
    const two = !unknown && other
    const ask = (two && whichWord(word, other, ctx)) || whichMeaning(word, two ? other : null, ctx, two ? '' : meant)
    // (mistaking for mistake: the line is about these two, and a sentence with another meaning would not be)
    const x = !two && (kin || noNoun) && ask?.about.zh !== meant ? null : ask
    const need = w => [w === word && s ? meant : '', x?.about.w === w ? x.about.zh : '']
    const same = !x || x.about.zh === meant
    out.reason = two
      ? (same && sameZh(meant, senses(other)[0]) ? not : apart(word, other, need(word), need(other), m.kind === 'match'))
      : ((kin || noNoun) && same && not) ||
        // … but where the ✓ line has done that already: how to remember it, or a phrase
        (same && out.right.includes(meant) && (hooks[head] || inPhrase(word, meant, ctx))) || alone(word, need(word))
    out.q = x?.q || build
  }

  if (!['family', 'form'].includes(cause) && !['pos', 'form', 'colloc'].includes(m.kind) && hooks[head] && hooks[head] !== out.reason) out.hook = hooks[head]
  return out
}
