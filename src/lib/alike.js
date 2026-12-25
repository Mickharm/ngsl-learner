/**
 * Could this one also be right? (v9)
 *
 * On a screen of five words, or of four sentences and a bank, one more right answer is a mistake of the app that
 * is marked as the learner's. So nothing is put beside a word that could be taken for its answer — and the rule is
 * strict: a word shut out for nothing costs nothing, the deck has hundreds.
 *
 *   alike      two words whose meanings a learner cannot be asked to tell apart by one short gloss:
 *              the same meaning (job / work), one inside the other (big / huge), or a character in common
 *              (choose 選擇 / select 挑選)
 *   couldFit   a word that might stand in this gap: alike, a relative, a meaning that the sentence's own Chinese
 *              names, one small word for another (at / near / by), or one that has this very sentence for its own
 *   sameSound  two words the ear cannot tell apart (right / write)
 *
 * The other way round, `means` says what IS right for a word, and there the rule is narrow: a whole meaning.
 *
 * Pure. scripts/test-review-set.mjs looks for a second right answer in thousands of screens, with these rules
 * written out once more.
 */
import { clozeSentences } from './wordsrs.js'

/** Chinese that says nothing about the meaning: 快的 / 快速的 share 快, not 的. */
const EMPTY = /[的地得了著個些在是有使人物不事一性化度為被把給於與和及或之其等可能會要到上下中]/g
const bare = zh => String(zh || '').replace(/[（(][^）)]*[）)]/g, '').replace(/[.…⋯⋯·・\s]/g, '')

const seen = new WeakMap()
/** Every meaning of a word, one gloss each: 「任務、工作」 is two. `keys`: the characters that carry the meaning. */
export function glossesOf (word) {
  if (!word || typeof word !== 'object') return { all: [], keys: new Set() }
  if (!seen.has(word)) {
    const all = [...new Set((word.meanings || []).flatMap(m => bare(m?.zh).split(/[;；，,、/]/)).map(g => g.trim()).filter(Boolean))]
    seen.set(word, { all, keys: new Set(all.flatMap(g => [...g.replace(EMPTY, '')])) })
  }
  return seen.get(word)
}

/** Without what an adjective or an adverb ends in. */
const stem = g => (g.length > 1 ? g.replace(/[的地得了]$/, '') : g)
const inside = (x, y) => { const a = stem(x); const b = stem(y); return a === b || a.includes(b) || b.includes(a) }

/** The meanings a gloss lists, bare: 「商店、店鋪」 is 商店 and 店鋪. */
export const glossesIn = zh => [...new Set(bare(zh).split(/[;；，,、/]/).map(g => stem(g.trim())).filter(Boolean))]
/** … those of one sense of a word. */
export const glossesAt = (word, m = 0) => glossesIn(word?.meanings?.[m]?.zh)

/**
 * How near a gloss comes to the translation of a sentence that does not have it whole: the longest run of characters
 * the two share (接電話 in 接一下電話: 2). A single one counts only in a short gloss — 雙人單床 is no 雙胞胎 — and when
 * it means something by itself.
 */
export function nearness (gloss, zh) {
  const g = stem(bare(gloss)); let most = 0
  for (let i = 0; i < g.length; i++) {
    for (let j = i + most + 1; j <= g.length && zh.includes(g.slice(i, j)); j++) {
      if (g.slice(i, j).replace(j - i > 1 ? /[的地得了著個些在是有使人物不事一]/g : EMPTY, '')) most = j - i
    }
  }
  return most > 1 || g.length < 4 ? most : 0
}

/** Is one of these meanings (a chip: 「雖然；不過」) a meaning of the word as well? */
export const means = (word, chip) => bare(chip).split('；').some(g => glossesOf(word).all.some(h => stem(g) === stem(h)))

/** Two words not to be told apart by their meanings alone. */
export function alike (a, b) {
  const x = glossesOf(a); const y = glossesOf(b)
  if (x.all.some(g => y.all.some(h => inside(g, h)))) return true
  for (const c of x.keys) if (y.keys.has(c)) return true
  return false
}

/** Small words: the sentence, not the meaning, decides between them, and often it allows two. */
const SMALL = new Set((
  'a an the this that these those some any no every each all both either neither another other such what which whose who whom ' +
  'i you he she it we they one someone anyone everyone everybody somebody nobody something anything everything nothing ' +
  'at in on to of for from by with without within about over under above below near between among through during before after ' +
  'since until till against around behind beside beyond into onto off out up down across along toward towards upon per via like as than ' +
  'and or but so if when while because although though unless whether where why how however therefore thus then ' +
  'be do have will would can could shall should may might must not there here'
).split(' '))
export const isSmall = h => SMALL.has(String(h || '').toLowerCase())

/**
 * What the ear gets. The dictionary writes one sound in two ways (/wɛr/, /wer/; /ɚ/, /ər/), and a weak vowel before the
 * stress is hardly heard: affect / effect, addition / edition.
 */
const VOWEL = 'aeiouɑæɛɪɔʊʌəɚ'
const WEAK = new RegExp(`^/?[ɪɛei](?=[^${VOWEL}]*ˈ)`)
const sound = w => String(w?.ipa || '').replace(WEAK, 'ə').replace(/[/ˈˌ.ː\s]/g, '').replace(/ɛ/g, 'e').replace(/ɚ/g, 'ər')
/** Homophones: sea / see, right / write. */
export const sameSound = (a, b) => !!sound(a) && sound(a) === sound(b)

const letters = t => String(t || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()
const frameOf = s => `${letters(s?.before)}|${letters(s?.after)}`
const frames = new WeakMap()
/** A word's own sentences with the word taken out, by their letters. */
function framesOf (word) {
  if (!frames.has(word)) frames.set(word, new Set(clozeSentences(word).map(frameOf)))
  return frames.get(word)
}

/**
 * Might `other` stand in the gap of this sentence of `word`?
 *
 * @param {object} word    whose sentence it is
 * @param {object} s       the sentence cut at the word (wordsrs.js clozeSentences)
 * @param {object} other
 * @param {(a:string, b:string) => boolean} [related]  forms.related
 */
export function couldFit (word, s, other, related = () => false) {
  if (!other || other.id === word.id || related(word.headword, other.headword)) return true
  if (isSmall(word.headword) && isSmall(other.headword)) return true
  if (alike(word, other)) return true
  // the Chinese beside the sentence names it: 「我收到一封信」 — get, and receive too
  const zh = bare(s?.zh)
  if (glossesOf(other).all.some(g => zh.includes(stem(g)))) return true
  // it stands in the sentence already
  if (new RegExp(`\\b${other.headword}\\b`, 'i').test(`${s?.before || ''} ${s?.after || ''}`)) return true
  // "My ＿ works at a local bank" is a sentence of mother, and one of wife: whoever knows both has two right ones
  return framesOf(other).has(frameOf(s))
}
