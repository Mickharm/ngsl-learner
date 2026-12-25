/**
 * What one word is asked, rung by rung. Pure: WordGame renders what this returns, the Node tests play thousands of
 * them. (Words asked several at a time are laid out in lib/reviewSet.js.)
 *
 *   meaning  the word marked in a sentence                 → its meaning
 *   listen   the word by ear, then (on request) a sentence → its meaning
 *   recall   a sentence with the word missing, and 中文     → which word, told apart by meaning
 *   spell    the word by ear and its meaning → build it, from its sound chunks (`chunk`) or its letters (`spell`)
 *   cloze    use it; four ways that take turns:
 *              type    the gap, typed — its first letter is given
 *              pos     the gap, and the word among its family: which part of speech goes here?
 *              colloc  complete the word's phrase (first letter given)
 *              form    given the word or a relative, write the form that fits (a plural or a past too, where nothing decides)
 *
 * "題目是『選擇』，要選 choice 還是 choose？" A meaning cannot tell a word from its own family, so a relative is
 * never among the options of a question about meaning. Which one of the family a sentence takes is a question of
 * its own (`pos`), and is asked only where the sentence shows it (lib/kin.js). Until v9 relatives stood among the
 * options of 句中選字: it came down to a third to a half right on words that had only just been recognised.
 *
 * Why the first letter: a gap with a Chinese gloss has several right answers (＿＿＿ example｜典型範例 is typical and
 * classic) and a learner who types the other one has not made a mistake. Laufer & Goldstein (2004) and Laufer &
 * Nation (1999) test active recall with the first letter(s) printed for exactly this reason: it leaves one word
 * that fits, and the rest of the word is still recalled and spelled. Where two words of the dictionary fit the same
 * collocation with the same letter, both are right; the same collocation with another letter is answered "that is
 * right too — this one starts with t" and costs nothing. In a sentence so does another word that says the same,
 * whatever its letters: one gap in eight has one (a gift s＿＿: shop, store). What the words' meanings do not tell
 * is listed sentence by sentence in data/also-right.js.
 *
 * A word reviewed again gets its NEXT sentence (`turn`), not the same one: knowing a card is not knowing a word.
 */
import { clozeSentences, plainSentences } from './wordsrs.js'
import { meaningOptions, wordOptions, pickOptions, familyOptions, letterTiles, glossOf, hashSeed, shuffle } from './game.js'
import { normPos, POS_TAG } from './forms.js'
import { slotReason, formReason } from './slot.js'
import { kinGap, posIn } from './kin.js'
import ALSO from '../data/also-right.js'
import { alike, couldFit, sameSound, glossesIn, glossesAt, nearness } from './alike.js'
import { spellings, misspelt, otherForms } from './inflect.js'
import { isVariant } from './spell.js'

/**
 * Does the sentence itself contradict the part of speech its sense is listed
 * with? ("There was a long _____ between sentences." for pause, v.) The
 * dictionary's sentences were written by a model and a few use the word in a
 * part of speech the entry does not list. When the words around the gap do
 * not show the stated part of speech and DO show another, the task claims
 * none: no relatives among the options, no "this gap needs a verb".
 */
function posContradicted (s, pk) {
  if (!s || !pk || pk === 'adv') return false
  if (slotReason(s.before, s.after, pk).found) return false
  return ['n', 'v', 'adj'].some(p => p !== pk && slotReason(s.before, s.after, p).found)
}

const glosses = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/).map(g => g.trim()).filter(Boolean)
const firstGloss = zh => glosses(zh)[0] || ''
/**
 * What the word means in this sentence: of 「鑰匙、關鍵」 the one that its translation has (the key to success: 關鍵),
 * else the one that comes nearest to it (save time, 節省時間: 省下, not 儲存), else the first. One sentence in six has
 * another than the first.
 */
export function glossHere (word, s) {
  const all = glosses(word?.meanings?.[s?.m ?? 0]?.zh); const zh = String(s?.zh || '')
  const there = all.find(g => glossesIn(g).some(x => zh.includes(x)))
  return there || all.reduce((best, g) => (nearness(g, zh) > nearness(best, zh) ? g : best), all[0]) || glossOf(word)
}

/** Up to two senses, the first gloss of each. One sense is not the word. */
function twoSenses (word) {
  const out = []
  for (const m of word?.meanings || []) {
    const zh = firstGloss(m?.zh)
    if (zh && !out.some(x => x.zh === zh)) out.push({ zh, pos: m.pos })
    if (out.length >= 2) break
  }
  return out
}
/** "正確的；右邊" */
export const fullGloss = word => twoSenses(word).map(x => x.zh).join('；')

/**
 * Keep the answer and the first three others — then put the four in an order
 * of their own.
 *
 * v7.3.1: they used to stay in the order the nine candidates had been drawn
 * in, the answer wherever that draw put it among nine — and so in the LAST of
 * the four places two times out of three (counted on the learners' own decks:
 * 10 / 12 / 11 / 67%, in 看句選義, 看字選義 and 聽音選義 alike). A learner who
 * notices never has to read the word.
 *
 * The order is seeded, not random: the same word, seed and turn give the same
 * four in the same places, so nothing moves on a re-render, judge() indexes
 * what was drawn, and the paper's review of misses rebuilds the task it asked.
 *
 * @param {Array} options  candidates, the answer among them
 * @param {number} order   seed of the order
 */
function fourWithAnswer (options, order) {
  const out = []
  for (const o of options) {
    if (o.correct || out.filter(x => !x.correct).length < 3) out.push(o)
  }
  return shuffle(out, order)
}

/** n | v | adj | adv | '' for a word: its first sense, else its family's record. */
export function posKey (word, forms) {
  return normPos(word?.meanings?.[0]?.pos) || forms?.posOf?.(word?.headword) || ''
}

/**
 * The word's links, from what is on the device: the bundled family table
 * plus whatever the AI enrichment added (lib/gemini.js v2 stores collocations
 * and relatives as tagged entries of `confusables`).
 *
 * @param {(headword:string)=>string} [zhOf]  short gloss of another headword
 */
export function linksOf (word, forms, zhOf = () => '') {
  const head = String(word?.headword || '').toLowerCase()
  const colloc = []
  const confusables = []
  const told = new Map()     // relatives as its own entry has them: with a meaning, also of those outside the dictionary
  for (const c of word?.confusables || []) {
    if (!c?.word) continue
    if (c.kind === 'family') {
      const w = String(c.word).toLowerCase()
      const m = String(c.diff || '').match(/^\s*([a-z]+\.?)\s*(.*)$/i)
      if (/^[a-z]+$/.test(w) && !told.has(w)) told.set(w, { pos: normPos(m?.[1]), zh: (m?.[2] || '').trim() })
    } else if (c.kind === 'colloc') {
      colloc.push({ en: String(c.word), zh: String(c.diff || '') })
    } else if (!c.kind || c.kind === 'confusable') {
      confusables.push({ word: String(c.word), diff: String(c.diff || '') })
    }
  }
  const family = []
  const seen = new Set([head])
  for (const m of forms?.familyOf?.(head) || []) {
    if (seen.has(m.w)) continue
    seen.add(m.w); family.push({ w: m.w, pos: m.pos, zh: zhOf(m.w) || told.get(m.w)?.zh || '', id: m.id })
  }
  for (const [w, m] of told) if (!seen.has(w)) family.push({ w, pos: m.pos, zh: m.zh || zhOf(w) || '', id: null })
  return { family, colloc, confusables }
}
/** The relative that this is: by its own name, or a form of it (`other`: the word that has this form). Null: none. */
export function relativeIn (word, forms, text, other = null) {
  const { family } = linksOf(word, forms)
  return [text, other?.headword].map(h => h && family.find(m => m.w === String(h).toLowerCase())).find(Boolean) || null
}

/** Cut a collocation at the word (any of its forms): "make a choice" → make a ＿. */
export function cutColloc (colloc, word) {
  const forms = new Set([String(word.headword).toLowerCase(), ...(word.family || []).map(f => String(f).toLowerCase())])
  const m = [...String(colloc.en).matchAll(/[A-Za-z']+/g)].find(t => forms.has(t[0].toLowerCase()))
  if (!m) return null
  const before = colloc.en.slice(0, m.index); const after = colloc.en.slice(m.index + m[0].length)
  // the word alone is not a collocation
  if (!/[a-z]/i.test(before + after)) return null
  return { before, answer: m[0], after, zh: colloc.zh, en: colloc.en }
}

const squish = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase()
const frameKey = cut => `${squish(cut.before)}＿${squish(cut.after)}`
/** A collocation's gloss without its punctuation: 對……感到滿意 = 對…感到滿意 */
const zhKey = zh => String(zh || '').replace(/[\s.…⋯．。，,、；;:：（）()／/~～—\-「」『』]/g, '')

/**
 * Every collocation of the dictionary by its frame and meaning, so a task can
 * know which OTHER words complete the same phrase with the same meaning
 * (make / earn ＿ money｜賺錢) — and every word by its meanings, so it can know
 * which others say the same in a sentence (shop / store｜商店).
 *
 * @param {Array} words  merged words (the whole dictionary, not a deck)
 */
export function makeFrames (words) {
  const by = new Map()
  for (const w of words || []) {
    for (const c of linksOf(w).colloc) {
      const cut = cutColloc(c, w); if (!cut) continue
      const k = `${frameKey(cut)}|${zhKey(cut.zh)}`
      if (!by.has(k)) by.set(k, new Set())
      by.get(k).add(cut.answer.toLowerCase())
    }
  }
  /** Other answers to this cut, lower-cased. */
  const mates = cut => [...(by.get(`${frameKey(cut)}|${zhKey(cut.zh)}`) || [])].filter(a => a !== String(cut.answer).toLowerCase())

  // (a word is known by its first two senses: nobody writes "mouth" and means a door)
  const said = new Map()
  for (const w of words || []) {
    (w.meanings || []).slice(0, 2).forEach((sense, i) => { for (const g of glossesAt(w, i)) said.set(g, [...(said.get(g) || []), { w, tag: tagOf(sense) }]) })
  }
  /** Other words with a meaning of this sense and its part of speech, in all their forms, lower-cased. */
  const sames = (word, m) => [...new Set(glossesAt(word, m).flatMap(g => said.get(g) || [])
    .filter(x => x.w.id !== word.id && x.tag === tagOf(word.meanings[m]))
    .flatMap(x => [x.w.headword, ...(x.w.family || [])]).map(t => String(t).toLowerCase()))]
  return { mates, sames, size: by.size }
}
const tagOf = sense => normPos(sense?.pos) || String(sense?.pos || '')

/** disorder for order, unlikely for likely */
const opposite = (rel, head) => { const bare = rel.replace(/^(un|in|im|il|ir|dis|mis|non)/, ''); return bare !== rel && bare.startsWith(head.slice(0, 3)) }

/**
 * What a 字形變化 question starts from in this sentence: the word itself where the sentence shows which of its forms
 * it needs ("arrive" → The train ＿ an hour ago), else a relative ("decide" → We need a ＿). Null: not to be asked.
 */
function formStart (word, s, forms) {
  const head = String(word.headword).toLowerCase()
  const pos = posIn(word, s, forms)
  if (s.answer.toLowerCase() !== head) {
    return formReason(s.before, s.after, s.answer, head, pos)?.sure ? { w: head, pos, id: word.id, own: true } : null
  }
  if (!pos || posContradicted(s, pos)) return null
  // not a relative that is itself a form of the word (disappointed → disappointed), nor its opposite: from disorder
  // nobody comes to ordering lunch (the other way round, fortune → unfortunately, the sentence shows it)
  const own = new Set([head, ...(word.family || []).map(f => String(f).toLowerCase())])
  const kin = (forms?.siblings?.(head) || []).filter(m => m.pos && m.pos !== pos && !own.has(m.w) && !opposite(m.w, head))
  // a relative the learner can look up, when there is one
  return kin.find(m => m.id != null) || kin[0] || null
}

/**
 * The ways the top rung can ask this word, in the order they take turns, each with what it can use.
 *
 * @param {(headword:string) => object|null} [wordOf]  the dictionary; without it 詞性 is not asked
 * @returns {Array<{ key:'type'|'pos'|'colloc'|'form', with:Array }>}
 */
function waysToUse (word, forms, wordOf = null) {
  const sentences = clozeSentences(word)
  return [
    { key: 'type', with: sentences },
    // out of two, a coin would be right every other time, and what is right here may not come back for months
    { key: 'pos', with: wordOf ? sentences.filter(s => kinGap(word, s, forms, wordOf)?.kin.length > 1) : [] },
    { key: 'colloc', with: linksOf(word, forms).colloc.map(c => cutColloc(c, word)).filter(Boolean) },
    { key: 'form', with: sentences.filter(s => formStart(word, s, forms)) }
  ].filter(w => w.with.length)
}
export const clozeVariants = (word, forms, wordOf) => waysToUse(word, forms, wordOf).map(w => w.key)

const KIND_LABEL = Object.freeze({
  sense: '看句選義', word: '看字選義', listen: '聽音選義', pick: '句中選字', gloss: '看中文選字',
  chunk: '用音塊拼出來', spell: '拼出來', type: '打出來', pos: '選詞性', form: '字形變化', colloc: '搭配詞', dictation: '聽寫'
})

const at = (list, i) => (list.length ? list[((i % list.length) + list.length) % list.length] : null)

/**
 * Build one task.
 *
 * @param {object} a
 * @param {object} a.word   merged word ({ id, headword, meanings, examples, family, confusables })
 * @param {string} a.mode   rung key: meaning | listen | recall | spell | cloze
 * @param {string} [a.how]  on the spelling rung: 'chunk' (from its sound chunks) or 'spell' (from its letters)
 * @param {Array}  a.pool   enriched words for distractors
 * @param {object} a.forms  lib/forms.js instance
 * @param {object} [a.frames] makeFrames(): other words that complete the same collocation
 * @param {(headword:string) => object|null} [a.wordOf]  the dictionary, for 詞性
 * @param {number} [a.seed]
 * @param {number} [a.turn] how many times the word has been reviewed: rotates sentences and variants
 * @param {string} [a.variant] force a top-rung variant (tests, drills)
 */
export function taskFor ({ word, mode, how = 'spell', pool = [], forms = null, frames = null, wordOf = null, seed = 1, turn = 0, variant = '' }) {
  const head = String(word.headword).toLowerCase()
  const related = forms ? forms.related : () => false

  const about = s => {
    // the sentence may use the word's second sense (a live concert): what it
    // means and what part of speech it is are that sense's, not the first's
    const sense = (s && word.meanings?.[s.m]) || word.meanings?.[0] || null
    const pk0 = posIn(word, s, forms)
    const posUnsure = posContradicted(s, pk0)
    const pk = posUnsure ? '' : pk0
    const tag = POS_TAG[pk] || String(sense?.pos || '')
    return {
      mode, wordId: word.id, headword: head,
      gloss: s ? glossHere(word, s) : glossOf(word), fullGloss: s ? glossHere(word, s) : fullGloss(word),
      pos: tag, posKey: pk, posUnsure,
      // beside fullGloss: none where that is a verb and a noun (改變；零錢)
      glossPos: !s && new Set(twoSenses(word).map(x => x.pos)).size > 1 ? '' : tag,
      sentence: s, options: null, target: head, accept: [head], tiles: null, from: null, colloc: null,
      cue: '', alsoOk: []
    }
  }
  const more = (kind, s) => ALSO[`${kind}|${head}|${s.en}`] || []
  const done = (kind, base, extra = {}) => ({ ...base, kind, label: KIND_LABEL[kind], ...extra })
  /** What is to be written, and its other accepted spellings. */
  const written = answer => { const target = answer.toLowerCase(); return { target, accept: [target], like: spellings(word, target) } }

  // With no sentence every option shows up to two senses (so the right one
  // is not the long one). With a sentence, the right option is the sense the
  // sentence uses, and no distractor may be another meaning of the same word.
  const meanings = (s, apart) => {
    const mine = (word.meanings || []).flatMap(m => glosses(m.zh))
    const clash = zh => mine.some(g => g === zh || g.includes(zh) || zh.includes(g))
    const deck = pool.filter(apart)
    const drawn = meaningOptions(word, deck, seed, 9, { related })
    // where the four go: fixed by the word, the seed and the turn (hashed, so neighbouring seeds do not give neighbouring orders)
    const order = hashSeed(`${word.id}:${seed}:${turn}:${s ? 1 : 0}`)
    if (s) {
      const right = glossHere(word, s)
      return fourWithAnswer(drawn.filter(o => o.correct || !clash(o.zh)), order).map(o => (o.correct ? { ...o, zh: right } : o))
    }
    // two senses are shown for every option, so NEITHER sense of a
    // distractor may be one of the answer's ("得到；到達" next to "得到；獲得"
    // would be two right answers)
    const shown = drawn.map(o => {
      const w = o.correct ? word : deck.find(x => x.id === o.id)
      return { ...o, zh: (w && fullGloss(w)) || o.zh }
    })
    return fourWithAnswer(shown.filter(o => o.correct || !o.zh.split('；').some(clash)), order)
  }

  // Not a rung: the weekend paper's partial dictation. The sentence is heard
  // whole and shown with one word missing; that word is typed. Catching a
  // known word in running speech is what listening scores track most closely
  // (Matthews & Cheng 2015).
  if (mode === 'dictation') {
    const s = at(clozeSentences(word), turn)
    if (s) return done('dictation', about(s), written(s.answer))
    mode = 'listen'   // no sentence to dictate: ask it by ear instead
  }

  if (mode === 'meaning') {
    const s = at(clozeSentences(word), turn)
    return done(s ? 'sense' : 'word', about(s), { options: meanings(s, w => !alike(w, word)) })
  }
  if (mode === 'listen') {
    const s = at(clozeSentences(word), turn)
    return done('listen', about(s), {
      options: meanings(null, w => !alike(w, word) && !sameSound(w, word)),
      gloss: glossOf(word), fullGloss: fullGloss(word), pos: POS_TAG[posKey(word, forms)] || String(word.meanings?.[0]?.pos || '')
    })
  }

  if (mode === 'recall') {
    const s = at(plainSentences(word), turn)
    if (s) return done('pick', about(s), { options: pickOptions(word, pool.filter(w => w.id !== word.id && !couldFit(word, s, w, related)), seed) })
    return done('gloss', about(null), { options: wordOptions(word, pool.filter(w => !alike(w, word)), seed, 4, { related }).map(o => ({ ...o, text: String(o.text).toLowerCase() })) })
  }

  if (mode === 'spell') return spelled(how === 'chunk' ? 'chunk' : 'spell')
  // Heard, and spelled. The sentence is not on the screen, only in the explanation: beside the sound stands what the
  // word was learned as. (It was the sense of the sentence whose turn it was: chicken, 「膽小的」.)
  function spelled (kind) {
    const all = plainSentences(word); const plain = all.filter(s => !s.m)
    return done(kind, { ...about(null), mode: 'spell', sentence: at(plain.length ? plain : all, turn) }, kind === 'spell' ? { tiles: letterTiles(head, seed, head.length <= 4 ? 3 : 2) } : {})
  }

  // the top rung
  const ways = waysToUse(word, forms, wordOf)
  if (!ways.length) return spelled('spell')
  const forced = ways.findIndex(w => w.key === variant)
  const v = forced >= 0 ? forced : ((turn % ways.length) + ways.length) % ways.length
  // each way goes through its sentences: the next one every time its turn comes round
  const it = at(ways[v].with, Math.floor(turn / ways.length) + v)

  if (ways[v].key === 'colloc') {
    const t = about(null)
    const target = it.answer.toLowerCase()
    const mates = frames ? frames.mates(it) : []
    // the first letter is printed: a word it cannot tell from the answer is as
    // right as the answer; one it can is "right too, but not this one"
    return done('colloc', t, {
      colloc: it, ...written(it.answer), cue: target[0],
      accept: [target, ...mates.filter(m => m[0] === target[0]), ...more('colloc', it)],
      // loyal c＿＿: 忠實顧客 may be one or many
      own: t.posKey === 'n' ? ownForms(word, 'n') : [],
      alsoOk: mates.filter(m => m[0] !== target[0])
    })
  }
  if (ways[v].key === 'pos') {
    const gap = kinGap(word, it, forms, wordOf)
    return done('pos', about(it), { options: familyOptions(word, gap.kin, hashSeed(`${word.id}:${seed}:${turn}`)) })
  }
  if (ways[v].key === 'form') {
    const t = about(it); const from = formStart(word, it, forms)
    // "reduce the ＿ of production": the noun is what was asked for, and costs is as good as cost
    const open = !from.own && !formReason(it.before, it.after, it.answer, head, t.posKey)
    return done('form', t, { from, ...written(it.answer), accept: [it.answer.toLowerCase(), ...more('form', it)], own: open ? otherForms(word, t.posKey) : [] })
  }
  // type: the sentence's own form is the answer; another form of the word shows the word was known and the grammar
  // was not (graded as hinted) — and often it would do as well: "He sits next to me", under 他坐我旁邊
  const t = about(it)
  const own = ownForms(word, t.posKey); const say = glossesAt(word, it.m)
  const same = [
    ...(frames ? frames.sames(word, it.m) : []),
    ...linksOf(word, forms).family.filter(m => m.id == null && m.pos === t.posKey && glossesIn(m.zh).some(g => say.includes(g))).map(m => m.w)
  ]
  return done('type', t, { ...written(it.answer), cue: it.answer[0].toLowerCase(), own, alsoOk: [...same, ...more('type', it)].filter(w => w !== it.answer.toLowerCase() && !own.includes(w)) })
}

/** The word in all its forms; a noun only as one or many (footed is no feet). */
const ownForms = (word, pos) => {
  const head = String(word.headword).toLowerCase()
  return [head, ...(word.family || []).map(f => String(f).toLowerCase()).filter(f => pos !== 'n' || f.endsWith('s') || !/(ed|ing|er|est)$/.test(f))]
}

/** What is read out when a task has been answered: the sentence that is whole now, the phrase, or the word. */
export const readOut = t => (['pick', 'pos', 'type', 'form'].includes(t.kind) ? t.sentence.en : t.kind === 'colloc' ? t.colloc.en : t.headword)

/**
 * Judge an answer to a task. Pure.
 *
 * @param {object} task
 * @param {{ text?:string, optionIndex?:number, unknown?:boolean, hinted?:boolean }} a
 * @returns {{ correct:boolean, unknown:boolean, hinted:boolean, given:string, givenId:number|null, rel:string, formSlip:boolean }}
 *   formSlip: the right word in another form (arrive for arrived; in a phrase, customers for customer) — correct,
 *             graded as hinted. In 字形變化 only a form that the sentence takes as well.
 *   variant:  right, in its other accepted spelling.
 *   also:     another word that is right as well, only not the one that is asked. Not `correct`: the caller says so and asks again.
 */
export function judge (task, a = {}) {
  const norm = t => String(t || '').toLowerCase().replace(/[^a-z']/g, '')
  if (a.unknown) return { correct: false, unknown: true, hinted: false, given: '', givenId: null, rel: '', formSlip: false }
  if (task.options) {
    const o = task.options[a.optionIndex]
    return { correct: !!o?.correct, unknown: false, hinted: false, given: o ? String(o.text ?? o.zh ?? '') : '', givenId: o?.id ?? null, rel: o?.rel || '', formSlip: false }
  }
  const accept = task.accept.map(norm)
  const raw = norm(a.text)
  // its other accepted spelling is the word as well: colour, cancelled, cheque
  const like = t => !accept.includes(t) && ((task.like || []).includes(t) || isVariant(task.target, t))
  const fits = t => accept.includes(t) || like(t)
  // the letters printed in the gap may be typed again or left out: both are the word
  const cue = norm(a.cue ?? task.cue)
  const either = [raw, cue + raw]
  const given = either.find(fits) || either.find(t => (task.own || []).includes(t)) || either.find(t => (task.alsoOk || []).includes(t)) || raw
  const right = fits(given)
  const slip = !right && ((task.own || []).includes(given) || (task.kind === 'type' && isVariant(task.headword, given))) && !misspelt(task.headword, task.target, given, task.posKey)
  // another word that makes the same collocation, or says the same: not this answer, not a mistake
  const also = !right && !slip && (task.alsoOk || []).includes(given)
  return { correct: right || slip, unknown: false, hinted: !!a.hinted || slip, given, givenId: null, rel: '', formSlip: slip, also, variant: like(given) }
}
