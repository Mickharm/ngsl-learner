/**
 * What a word is asked, rung by rung (v7). Pure: the component renders what
 * this returns, the Node tests play thousands of them.
 *
 * ── The complaints this answers ────────────────────────────────────────────
 *
 * "四選一容易用猜的，或憑印象選。" Three of the five rungs are still a choice —
 * recognising a word by eye, by ear and among its relatives are real things
 * to be able to do — but:
 *
 *   · every choice has a fifth answer, 「不知道」, which costs less than a
 *     wrong guess (lib/wordsrs.js `keepRung`), so there is no reason to gamble;
 *   · the screen says what a pass is worth: the first three rungs are 認得,
 *     and a word counts as learned only from the rung where it is produced;
 *   · the word's first test, minutes after it is met, is already a spelling,
 *     and a miss on any rung ends the sitting with the word spelled once.
 *
 * "選項的意思太像，要有情境。" No rung shows a bare word or a bare gloss any
 * more when the word has a sentence:
 *
 *   meaning  the word marked IN a sentence                → its meaning
 *   listen   the word by ear, then (on request) the sentence → its meaning
 *   recall   the sentence with the word missing + 中文     → which word; its
 *            own family is among the options, and the sentence decides
 *   spell    the same gap                                   → build the word
 *   cloze    the same gap, typed — its first letter is given; or
 *            given a relative, change it to fit; or
 *            complete the word's collocation (first letter given)
 *
 * Why the first letter: a gap with a Chinese gloss has several right answers
 * (＿＿＿ example｜典型範例 is typical and classic; "Please ＿＿＿ a number"
 * is choose, pick and select) and a learner who types the other one has not
 * made a mistake. Laufer & Goldstein (2004) and Laufer & Nation (1999) test
 * active recall with the first letter(s) printed for exactly this reason: it
 * leaves one word that fits, and the rest of the word is still recalled and
 * spelled. Where two words of the dictionary fit the same collocation with
 * the same letter, both are right; the same collocation with another letter
 * is answered "that is right too — this one starts with t" and costs nothing.
 *
 * A word reviewed again gets its NEXT sentence (`turn`), not the same one:
 * knowing a card is not knowing a word.
 */
import { clozeSentences } from './wordsrs.js'
import { meaningOptions, wordOptions, pickOptions, letterTiles, glossOf, posOf, hashSeed, shuffle } from './game.js'
import { normPos, POS_TAG } from './forms.js'
import { slotReason } from './slot.js'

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

/** First gloss of up to two senses: "正確的；右邊". One sense is not the word. */
export function fullGloss (word) {
  const out = []
  for (const m of word?.meanings || []) {
    const zh = String(m?.zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim()
    if (zh && !out.includes(zh)) out.push(zh)
    if (out.length >= 2) break
  }
  return out.join('；')
}

const firstGloss = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim()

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
  const family = []
  const seen = new Set([head])
  for (const m of forms?.familyOf?.(head) || []) {
    if (seen.has(m.w)) continue
    seen.add(m.w); family.push({ w: m.w, pos: m.pos, zh: zhOf(m.w) || '', id: m.id })
  }
  const colloc = []
  const confusables = []
  for (const c of word?.confusables || []) {
    if (!c?.word) continue
    if (c.kind === 'family') {
      const w = String(c.word).toLowerCase()
      if (seen.has(w) || !/^[a-z]+$/.test(w)) continue
      const m = String(c.diff || '').match(/^\s*([a-z]+\.?)\s*(.*)$/i)
      seen.add(w); family.push({ w, pos: normPos(m?.[1]), zh: (m?.[2] || '').trim() || zhOf(w) || '', id: null })
    } else if (c.kind === 'colloc') {
      colloc.push({ en: String(c.word), zh: String(c.diff || '') })
    } else if (!c.kind || c.kind === 'confusable') {
      confusables.push({ word: String(c.word), diff: String(c.diff || '') })
    }
  }
  return { family, colloc, confusables }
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
 * (make / earn ＿ money｜賺錢).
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
  return { mates, size: by.size }
}

/** Which variants of the top rung this word can be asked. `type` first. */
export function clozeVariants (word, forms) {
  const out = []
  const sentences = clozeSentences(word)
  if (sentences.length) out.push('type')
  const mine = posKey(word, forms)
  if (sentences.length && (forms?.siblings?.(word.headword) || []).some(m => m.pos && m.pos !== mine)) out.push('form')
  if (linksOf(word, forms).colloc.some(c => cutColloc(c, word))) out.push('colloc')
  return out
}

const KIND_LABEL = Object.freeze({
  sense: '看句選義', word: '看字選義', listen: '聽音選義', pick: '句中選字', gloss: '看中文選字',
  spell: '拼出來', type: '打出來', form: '換個詞性', colloc: '搭配詞', dictation: '聽寫'
})

/**
 * Build one task.
 *
 * @param {object} a
 * @param {object} a.word   merged word ({ id, headword, meanings, examples, family, confusables })
 * @param {string} a.mode   rung key: meaning | listen | recall | spell | cloze
 * @param {Array}  a.pool   enriched words for distractors
 * @param {object} a.forms  lib/forms.js instance
 * @param {object} [a.frames] makeFrames(): other words that complete the same collocation
 * @param {number} [a.seed]
 * @param {number} [a.turn] how many times the word has been reviewed: rotates sentences and variants
 * @param {string} [a.variant] force a top-rung variant (tests, drills)
 */
export function taskFor ({ word, mode, pool = [], forms = null, frames = null, seed = 1, turn = 0, variant = '' }) {
  const head = String(word.headword).toLowerCase()
  const sentences = clozeSentences(word)
  const s = sentences.length ? sentences[((turn % sentences.length) + sentences.length) % sentences.length] : null
  // the sentence may use the word's second sense (a live concert): what it
  // means and what part of speech it is are that sense's, not the first's
  const sense = (s && word.meanings?.[s.m]) || word.meanings?.[0] || null
  const pk0 = normPos(sense?.pos) || (s?.m ? '' : forms?.posOf?.(head) || '')
  const posUnsure = posContradicted(s, pk0)
  const pk = posUnsure ? '' : pk0
  const related = forms ? forms.related : () => false
  const senseGloss = firstGloss(sense?.zh) || glossOf(word)
  // v8.0 QA: the hint under a spell / type sentence is the sense's whole gloss ("一個、某一", not "一個")
  const senseWhole = String(sense?.zh || '').replace(/[（(][^）)]*[）)]/g, '').replace(/^[;；，,、/\s]+|[;；，,、/\s]+$/g, '').trim() || senseGloss
  const base = {
    mode, wordId: word.id, headword: head,
    gloss: s ? senseGloss : glossOf(word), fullGloss: s ? senseGloss : fullGloss(word),
    hintGloss: s ? senseWhole : fullGloss(word),
    pos: POS_TAG[pk] || String(sense?.pos || ''), posKey: pk, posUnsure,
    sentence: s, options: null, target: head, accept: [head], tiles: null, from: null, colloc: null,
    cue: '', alsoOk: []
  }
  const done = (kind, extra = {}) => ({ ...base, kind, label: KIND_LABEL[kind], ...extra })
  // With no sentence every option shows up to two senses (so the right one
  // is not the long one). With a sentence, the right option is the sense the
  // sentence uses, and no distractor may be another meaning of the same word.
  const meanings = inSentence => {
    const mine = (word.meanings || []).map(m => firstGloss(m.zh)).filter(Boolean)
    const clash = zh => mine.some(g => g === zh || g.includes(zh) || zh.includes(g))
    const drawn = meaningOptions(word, pool, seed, 9, { related })
    // where the four go: fixed by the word, the seed and the turn (hashed, so neighbouring seeds do not give neighbouring orders)
    const order = hashSeed(`${word.id}:${seed}:${turn}:${inSentence ? 1 : 0}`)
    if (inSentence) {
      return fourWithAnswer(drawn.filter(o => o.correct || !clash(o.zh)), order).map(o => (o.correct ? { ...o, zh: senseGloss } : o))
    }
    // two senses are shown for every option, so NEITHER sense of a
    // distractor may be one of the answer's ("得到；到達" next to "得到；獲得"
    // would be two right answers)
    const shown = drawn.map(o => {
      const w = o.correct ? word : pool.find(x => x.id === o.id)
      return { ...o, zh: (w && fullGloss(w)) || o.zh }
    })
    return fourWithAnswer(shown.filter(o => o.correct || !o.zh.split('；').some(clash)), order)
  }

  // Not a rung: the weekend paper's partial dictation. The sentence is heard
  // whole and shown with one word missing; that word is typed. Catching a
  // known word in running speech is what listening scores track most closely
  // (Matthews & Cheng 2015).
  if (mode === 'dictation') {
    if (s) return done('dictation', { target: s.answer.toLowerCase(), accept: [s.answer.toLowerCase()] })
    mode = 'listen'; base.mode = 'listen'   // no sentence to dictate: ask it by ear instead
  }

  if (mode === 'meaning') return done(s ? 'sense' : 'word', { options: meanings(!!s) })
  if (mode === 'listen') return done('listen', { sentence: s, options: meanings(false), gloss: glossOf(word), fullGloss: fullGloss(word), pos: POS_TAG[posKey(word, forms)] || String(word.meanings?.[0]?.pos || '') })

  if (mode === 'recall') {
    if (s) return done('pick', { options: pickOptions(word, pool, seed, 4, forms, pk) })
    return done('gloss', { options: wordOptions(word, pool, seed, 4, { related }).map(o => ({ ...o, text: String(o.text).toLowerCase() })) })
  }

  if (mode === 'spell') {
    return done('spell', { tiles: letterTiles(head, seed, head.length <= 4 ? 3 : 2) })
  }

  // the top rung
  const variants = clozeVariants(word, forms)
  let v = variants.includes(variant) ? variant : variants[((turn % Math.max(1, variants.length)) + variants.length) % Math.max(1, variants.length)]
  if (!v) return done('spell', { mode: 'spell', tiles: letterTiles(head, seed, 2) })

  if (v === 'colloc') {
    const cuts = linksOf(word, forms).colloc.map(c => cutColloc(c, word)).filter(Boolean)
    const c = cuts[(hashSeed(head) + turn) % cuts.length]
    const target = c.answer.toLowerCase()
    const mates = frames ? frames.mates(c) : []
    // the first letter is printed: a word it cannot tell from the answer is as
    // right as the answer; one it can is "right too, but not this one"
    return done('colloc', {
      colloc: c, sentence: null, target, cue: target[0],
      accept: [target, ...mates.filter(m => m[0] === target[0])],
      alsoOk: mates.filter(m => m[0] !== target[0])
    })
  }
  if (v === 'form') {
    // not a relative that is itself a form of the word (disappointed → disappointed)
    const own = new Set([head, s.answer.toLowerCase(), ...(word.family || []).map(f => String(f).toLowerCase())])
    const sibs = pk ? (forms.siblings(head) || []).filter(m => m.pos && m.pos !== pk && !own.has(m.w)) : []
    // a relative the learner can look up, when there is one
    const from = sibs.find(m => m.id != null) || sibs[0]
    if (from) return done('form', { from, target: s.answer.toLowerCase(), accept: [s.answer.toLowerCase()] })
    v = 'type'   // this sentence uses a sense whose part of speech has no relative to start from
  }
  // type: the sentence's own form is the answer; the bare headword shows the
  // word was known and the grammar was not (graded as hinted)
  return done('type', { target: s.answer.toLowerCase(), accept: [s.answer.toLowerCase()], cue: s.answer[0].toLowerCase() })
}

/**
 * Judge an answer to a task. Pure.
 *
 * @param {object} task
 * @param {{ text?:string, optionIndex?:number, unknown?:boolean, hinted?:boolean }} a
 * @returns {{ correct:boolean, unknown:boolean, hinted:boolean, given:string, givenId:number|null, rel:string, formSlip:boolean }}
 *   formSlip: the right word in the wrong form (arrive for arrived) — correct, graded as hinted.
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
  // the letters printed in the gap may be typed again or left out: both are the word
  const cue = norm(a.cue ?? task.cue)
  const given = !accept.includes(raw) && cue && accept.includes(cue + raw) ? cue + raw : raw
  const right = accept.includes(given)
  const slip = !right && (task.kind === 'type') && given === norm(task.headword)
  // another word that makes the same collocation: not this answer, not a mistake
  const also = !right && !slip && (task.alsoOk || []).includes(given)
  return { correct: right || slip, unknown: false, hinted: !!a.hinted || slip, given, givenId: null, rel: '', formSlip: slip, also }
}
