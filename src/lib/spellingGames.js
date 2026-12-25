/**
 * The questions of the spelling patterns (v9), made from src/data/spelling.js. Pure.
 *
 * For learners who can say a word and not write it: every question is heard, and what is asked is which letters
 * write the sound.
 *
 *   hear    the word is played and not shown: which letters write its /aɪ/
 *   gap     n＿t: which letters go in. Where the letters do not stand together (t-i-m-e), the whole word is
 *           chosen: time, tiem, tyme
 *   build   the word from its sound chunks (components/games/ChunkBuild.vue)
 *   sort    five or six words by how the sound is written
 *
 * sp07 (letters written twice) has only 兩個 as its answer: asked "one or two?", nobody would have to listen. So its
 * words are chosen whole, among them one with another letter doubled, and its piles take in words with one.
 *
 * Only the right word is ever spoken: a wrong spelling may be an English word that sounds different (prise, gust).
 */
import UNITS, { respell } from '../data/spelling.js'
import { shuffle } from './game.js'

const BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]))
/** i_e: the letters stand around a consonant */
const isSplit = pat => pat[1] === '_'
/** As it is shown: i＿e */
export const patText = pat => pat.replace('_', '＿')

const TWICE = 'sp07'
/** Its words with the wrong letter doubled, or another way to write the sound. None for happy, allow and still: those are built and sorted. */
const ELSE = {
  little: 'litlle', matter: 'materr', letter: 'leterr', summer: 'sumerr', middle: 'midlle',
  support: 'suporrt', appear: 'apearr', account: 'ackount', arrive: 'arivve', suppose: 'suposse', assume: 'asumme',
  small: 'smale', less: 'lese', class: 'clase', pass: 'pase', staff: 'stafe',
  possible: 'posibble', necessary: 'neccesary', message: 'mesagge', lesson: 'lesonn', professor: 'proffesor'
}
/** The words of its `odd`: the letter that is not doubled, the sub-rule that says it would be. (buss is a word, too.) */
const ONE = { copy: { pat: 'p', sub: 'a' }, very: { pat: 'r', sub: 'a' }, around: { pat: 'r', sub: 'b' }, bus: { pat: 's', sub: 'c', no: true } }
const lone = (unit, w) => (unit.id === TWICE && ONE[w]) || null

/** A word with one of its spellings; `*` is the one of ELSE. */
const written = (x, to) => (to === '*' ? ELSE[x.w] : respell(x.w, x.pat, to))
/** The wrong spellings to offer for a word, the most tempting first. */
const wrongOf = (unit, x) => [...unit.vs[x.pat].filter(to => !x.not?.includes(to) && ![x.w, ''].includes(respell(x.w, x.pat, to))), ...(unit.id === TWICE && ELSE[x.w] ? ['*'] : [])]
/** A word around its gap: ['n', 't'], ['t', 'm', ''] */
function around (w, pat) {
  if (!isSplit(pat)) { const at = w.indexOf(pat); return [w.slice(0, at), w.slice(at + pat.length)] }
  const at = w.search(new RegExp(`${pat[0]}[^aeiou]+e`))
  const end = w.indexOf('e', at + 1)
  return [w.slice(0, at), w.slice(at + 1, end), w.slice(end + 1)]
}
const soundsOf = (unit, pat) => (unit.sounds?.[pat] || unit.sound).split(', ')

/**
 * Asked only with the word around the gap: "which letters write its /s/" has two answers in `since`, and what is
 * written for a weak vowel (sp05) cannot be heard at all. (scripts/test-lesson.mjs holds the list against the IPA.)
 */
const IN_PLACE = { sp05: 'all', sp09: ['since', 'service', 'process', 'exercise'], sp13: ['writer'], sp16: ['judge'], sp19: ['character', 'technical', 'chemical'] }
const typesOf = (unit, x) => {
  const only = IN_PLACE[unit.id]
  if (unit.id === TWICE) return ELSE[x.w] ? ['gap', 'build'] : ['build']
  if (!wrongOf(unit, x).length) return ['build']
  return only === 'all' || only?.includes(x.w) ? ['gap', 'build'] : ['hear', 'gap', 'build']
}
/** Silent letters: a pile for each spelling would be a pile for each word. */
const sortable = unit => unit.id !== 'sp13'

/**
 * The cards of `sort` carry the sub-rule and the question of their word (`sub`, `key`): each has its own tally.
 *
 * @param {{ met?:(w:string) => boolean, zhOf?:(w:string) => string }} learner
 *   `met`: the word has been learned (those come first) · `zhOf`: its meaning, a short one
 */
export function spellingSource ({ met = () => true, zhOf = () => '' } = {}) {
  const metFirst = (a, b) => !met(a.w) - !met(b.w)

  /** On the card: a word for each of the first three sub-rules. */
  const cardWords = unit => Object.keys(unit.subs).slice(0, 3).map(sub => unit.words.filter(x => x.sub === sub).sort(metFirst)[0])

  function bank (id) {
    const unit = BY_ID[id]
    if (!unit) return []
    const shown = cardWords(unit)
    const q = (type, key, sub, more) => ({ kind: 'spelling', unit: id, key, sub, type, ...more, item: null })
    const out = unit.words.flatMap(x => typesOf(unit, x).map(type => q(type, `${type}:${x.w}`, x.sub, { about: x.w, ...(shown.includes(x) ? { late: true } : {}), ...(met(x.w) ? {} : { far: true }) })))
    // (its words belong to several sub-rules: the tally is kept word by word, see SortPiles.vue)
    return sortable(unit) ? [...out, q('sort', 'sort', '*')] : out
  }

  /** Two or three piles with two words at least to choose from; five or six words, not the same number in each pile. */
  function sortItem (unit, seed, skip) {
    const mix = shuffle(unit.words, seed)
    const free = [...mix.filter(x => !skip.includes(x.w)).sort(metFirst), ...mix.filter(x => skip.includes(x.w))]
    if (unit.id === TWICE) return twoOrOne(unit, seed, free)
    const pats = shuffle(unit.pats.filter(p => free.filter(x => x.pat === p).length > 1), seed + 1).slice(0, 3)
    const words = pats.map(p => free.find(x => x.pat === p))
    for (const x of free) if (words.length < Math.max(5, pats.length * 2) && pats.includes(x.pat) && !words.includes(x) && words.filter(y => y.pat === x.pat).length < 3) words.push(x)
    return {
      type: 'sort', prompt: '聽一聽，分成幾堆', piles: unit.pats.filter(p => pats.includes(p)).map(p => ({ id: p, label: patText(p) })),
      cards: shuffle(words, seed + 2).map(x => ({ text: around(x.w, x.pat).join('＿'), whole: x.w, say: x.w, zh: zhOf(x.w), pile: x.pat, sub: x.sub, key: `${typesOf(unit, x)[0]}:${x.w}` }))
    }
  }

  /** Three words with two letters, of three sub-rules, and two with one. */
  function twoOrOne (unit, seed, free) {
    const two = free.filter((x, i) => free.findIndex(y => y.sub === x.sub) === i).slice(0, 3).map(x => ({ ...x, pile: 'two', key: `${typesOf(unit, x)[0]}:${x.w}` }))
    const one = shuffle(Object.keys(ONE), seed + 1).slice(0, 2).map(w => ({ w, ...ONE[w], pile: 'one', key: `sort:${w}` }))
    return {
      type: 'sort', prompt: '空格裡寫一個字母，還是兩個？', piles: [{ id: 'one', label: '一個' }, { id: 'two', label: '兩個' }],
      cards: shuffle([...two, ...one], seed + 2).map(x => ({ text: around(x.w, x.pat).join('＿'), whole: x.w, say: x.w, zh: zhOf(x.w), pile: x.pile, sub: x.sub, key: x.key }))
    }
  }

  function prepare (q, seed, { skip = [] } = {}) {
    const unit = BY_ID[q.unit]
    if (q.type === 'sort') return { ...q, item: sortItem(unit, seed, skip) }
    const x = unit.words.find(x => x.w === q.about)
    const item = { type: q.type, word: x.w, zh: zhOf(x.w), pat: x.pat, sounds: soundsOf(unit, x.pat) }
    if (q.type === 'build') return { ...q, item: { ...item, seed: seed % 9973 } }
    const pats = shuffle([x.pat, ...wrongOf(unit, x).slice(0, 2)], seed)
    const whole = q.type === 'gap' && (isSplit(x.pat) || unit.id === TWICE)
    const words = pats.map(p => written(x, p))
    return { ...q, item: { ...item, ...(q.type === 'gap' && !whole ? { frame: around(x.w, x.pat) } : {}), pats, options: whole ? words : pats.map(patText), words, answer: pats.indexOf(x.pat) } }
  }

  /** `sub`, `about`: of the word that went to the wrong pile. */
  function tip (q) {
    const unit = BY_ID[q.unit]
    return lone(unit, q.about) ? unit.odd.find(o => o.w === q.about).note : unit.subs[q.sub]
  }

  /** Another word of the same sub-rule, heard and picked, the same wrong spelling among the options if it can be; a word built wrong is built once more. */
  function example (q, { chose }, { seen, seed }) {
    if (q.type === 'build') return { kind: 'build', word: q.about, ref: `${q.unit}:${q.key}` }
    const unit = BY_ID[q.unit]
    const hear = (w, wrong) => ({ kind: 'hear', ref: `${q.unit}:hear:${w}`, say: w, options: [{ text: w, correct: true }, ...wrong.map(text => ({ text, correct: false }))] })
    const asked = w => ['hear', 'gap', 'build'].some(t => seen.has(`${q.unit}:${t}:${w}`)) || q.item?.cards?.some(c => c.say === w)
    if (lone(unit, q.about)) {
      const w = shuffle(Object.keys(ONE).filter(w => !ONE[w].no && w !== q.about && !asked(w)), seed)[0]
      return w ? hear(w, [respell(w, ONE[w].pat, ONE[w].pat.repeat(2))]) : null
    }
    // a word that the reason line names (`posi-tion`) would only be read off: those come when there is no other
    const named = x => new RegExp(`\\b${x.w}\\b`).test(unit.subs[q.sub].replace(/-/g, ''))
    const one = shuffle(unit.words.filter(x => x.sub === q.sub && x.w !== q.about && !asked(x.w) && wrongOf(unit, x).length > 1), seed).sort((a, b) => named(a) - named(b) || metFirst(a, b))[0]
    if (!one) return null
    const list = wrongOf(unit, one)
    return hear(one.w, [...new Set([...list.filter(p => p === chose), ...list])].slice(0, 2).map(p => written(one, p)))
  }

  const card = id => {
    const unit = BY_ID[id]
    return { title: unit.title, rule: unit.rule, eg: [], words: cardWords(unit).map(x => ({ w: x.w, pat: x.pat, parts: around(x.w, x.pat), zh: zhOf(x.w) })) }
  }

  const speech = id => [...BY_ID[id].words.map(x => x.w), ...(id === TWICE ? Object.keys(ONE) : [])]
  const proof = q => ({ en: q.about, zh: zhOf(q.about) })
  const note = q => ({ word: q.about || '', lines: BY_ID[q.unit].rule })

  return { bank, prepare, tip, example, proof, note, card, speech }
}

/** All of a pattern, for 更多說明: its words by spelling, and the well-known words that go against it. */
export function spellingPage (id) {
  const unit = BY_ID[id]
  return { ...unit, groups: unit.pats.map(pat => ({ pat, label: patText(pat), sounds: soundsOf(unit, pat), words: unit.words.filter(x => x.pat === pat).map(x => x.w) })).filter(g => g.words.length) }
}
