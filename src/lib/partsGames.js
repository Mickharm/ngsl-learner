/**
 * The questions of the word-parts units, made from the unit data (src/data/morphology.js). Pure.
 *
 *   meaning  see the pieces, pick what the whole word means. Meaning from form: the skill the unit exists for
 *   part     what one piece means
 *   build    see the meaning, build the word from part tiles (with decoys from the same unit, so the choice is
 *            between real parts)
 *   split    the word as bare letters; tap where it breaks into parts
 *   trap     is that `un` really a prefix? Imposters (uncle, really, table) and as many real examples, so cutting is
 *            not automatic; only in the units that have imposters
 *   pos      for suffixes: which part of speech does it make? The TOEIC Part 5 skill, isolated
 *
 * lib/lesson.js picks among them; the sub-rule is the part itself (`p05:-less`), of a compound the unit has only one.
 */
import { UNITS, UNIT_BY_ID, PARTS, EXAMPLE_BY_WORD, familyOf, parseParts } from '../data/morphology.js'
import { shuffle } from './game.js'

export const POS_ZH = { 'n.': '名詞', 'v.': '動詞', 'adj.': '形容詞', 'adv.': '副詞' }
const WHOLE = 'word'   // the sub-rule of a unit without parts of its own (compounds)

const examplesOf = unit => unit.ex.map(([w, spec, zh, pos]) => ({ w, zh, pos, tiles: parseParts(spec) }))

/** The piece of an example that belongs to the unit — what the item is about. */
function focusTile (unit, ex) {
  const own = new Set(unit.parts)
  return ex.tiles.find(t => own.has(t.ref) || own.has(PARTS[t.ref]?.of)) || null
}
const bare = zh => zh.replace(/（[^）]*）/g, '')
const subOf = (unit, ex) => { const f = focusTile(unit, ex); return f ? familyOf(f.ref) : WHOLE }
/** 「-tion / -sion」 → ['-tion', '-sion']; the letters alone: 「tion」 */
const names = p => p.label.split(' / ')
const letters = name => name.replace(/^-|-$/g, '')
/** The one of its names that this word ends with: decision has -sion, responsible -ible. */
const ending = (p, w) => names(p).find(n => w.endsWith(letters(n))) || names(p)[0]

/**
 * Do two glosses share a meaning? "不" and "不、沒有", "做這件事的人" and
 * "做這件事的人／機器" do: offered side by side, both are right and only one
 * is marked so (v7.0.5 — up to a third of some units' meaning questions).
 * Exported for the tests.
 */
export function meaningsOverlap (a, b) {
  const senses = zh => String(zh || '').split(/[、，,／/；;]|或/).map(x => x.replace(/\s+/g, '').trim()).filter(Boolean)
  const A = senses(a)
  const B = senses(b)
  return A.some(x => B.some(y => x === y || x.includes(y) || y.includes(x)))
}
/**
 * Meanings that are worded differently and yet both true of one word: a writer is 做這件事的人 and …的人, dangerous is
 * 有…性質的 and 充滿…的. Never offered against each other.
 */
const ALIKE = [
  ['un-', 'in-', 'im-', 'il-', 'ir-', 'dis-', 'non-', 'de-'], ['de-', 'sub-', 'under-'],
  ['ad-', 'pro-', 'in-2', 'im-2'], ['con-', 'inter-'], ['multi-', 'inter-', 'trans-', 'over-'],
  ['-er', '-or', '-ist', '-ian', '-ant'], ['-ian', '-ee'],
  ['-tion', '-ment', '-al2', '-ure', '-ance', '-ness', '-ity', '-ship', '-hood'], ['-ness', '-ity', '-ous'], ['-ship', '-al'],
  ['-ful', '-ous', '-al', '-ive', '-y', '-ic', '-ly2'], ['-ic', '-less', '-able'], ['-able', '-ful', '-ous', '-y'], ['-ize', '-ify', '-en'],
  ['~port', '~fer', '~mit'], ['~spect', '~vis', '~scope'], ['~graph', '~scrib']
]
/**
 * The same between the words of a unit: a visitor is a 觀光客 too, useful things are 有幫助的. (And what is imported is
 * input, at the customs as in the dictionary; with `inter` beside `change`, 交換 could be interchange.)
 */
const NEAR = [
  ['manager', 'director'], ['visitor', 'tourist'], ['action', 'movement'], ['useful', 'helpful'], ['reliable', 'responsible'],
  ['unable', 'impossible', 'unlikely'], ['unusual', 'irregular'], ['unclear', 'unknown'], ['mistake', 'misunderstand'],
  ['import', 'input'], ['exchange', 'international', 'interaction'], ['transport', 'transfer'], ['respect', 'revise'], ['instruct', 'instruction', 'describe']
]
const together = (list, a, b) => list.some(g => g.includes(a) && g.includes(b))
export const alike = (a, b) => a !== b && (together(ALIKE, a, b) || together(NEAR, a, b))

/** Distractors that do not mean the answer, nor each other. */
function distinctFrom (answer, pool, n) {
  const out = []
  for (const zh of pool) {
    if (out.length >= n) break
    if (meaningsOverlap(zh, answer) || out.some(o => meaningsOverlap(o, zh))) continue
    out.push(zh)
  }
  return out
}

/* ---------------- where a word comes apart ---------------- */

/** Further than their unit cuts them, beside those whose one half is an example itself: careful·ly, inter·national. */
const FURTHER = {
  unlikely: 'un·like·ly', biweekly: 'bi·week·ly', leadership: 'lead·er·ship', misunderstand: 'mis·under·stand',
  information: 'in·form·ation', protection: 'pro·tect·ion', expensive: 'ex·pens·ive'
}
const IONS = ['ion', 'tion', 'sion', 'ation']
const places = pieces => { let at = 0; return pieces.slice(0, -1).map(p => (at += p.length)) }
/**
 * Every way to cut a word that is right, the unit's own first: all the way as well (care·ful·ly), and the ending of
 * action where the card says it begins (ac·tion) as where the word it is made of ends (act·ion).
 */
function cutsOf (ex) {
  const own = ex.tiles.map(t => t.text)
  const deep = FURTHER[ex.w]?.split('·') || ex.tiles.flatMap(t => (t.kind === 'base' && t.text === t.ref && EXAMPLE_BY_WORD.get(t.ref)?.tiles.map(x => x.text)) || [t.text])
  const all = [places(own)]
  for (const pieces of [own, deep]) {
    const at = places(pieces)
    const ends = IONS.includes(pieces.at(-1)) ? IONS.filter(e => ex.w.endsWith(e)).map(e => ex.w.length - e.length) : [at.at(-1)]
    for (const end of ends) if (end > (at.at(-2) || 1)) all.push([...at.slice(0, -1), end])
  }
  return all.filter((a, i) => all.findIndex(b => b.join() === a.join()) === i)
}

/* ---------------- one item of each type ---------------- */

const IS_PART = '是，它是零件'
const NOT_PART = '不是，整個字一起記'
/** careless = care + less → 粗心的 */
const made = ex => `${ex.w} = ${ex.tiles.filter(t => t.kind !== 'link').map(t => t.text).join(' + ')} → ${ex.zh}`
/** The options mixed, `answer` the place of the right one. */
const withOptions = (item, right, others, seed) => { const options = shuffle([right, ...others], seed); return { ...item, options, answer: options.indexOf(right) } }

/** careful beside careless: there the part decides, and not the half that is known. */
const siblings = (a, b) => a.tiles.some(t => t.kind === 'base' && b.tiles.some(x => x.ref === t.ref))

const MAKE = {
  meaning (unit, ex, seed) {
    const near = e => (siblings(e, ex) ? 0 : 1)
    const others = distinctFrom(ex.zh, shuffle(examplesOf(unit).filter(e => e.w !== ex.w && !alike(e.w, ex.w)), seed).sort((a, b) => near(a) - near(b)).map(e => e.zh), 3)
    return withOptions({ prompt: '這些零件拼起來是什麼意思？', tiles: ex.tiles, explain: made(ex) }, ex.zh, others, seed + 1)
  },
  part (unit, ex, seed) {
    const f = focusTile(unit, ex)
    const p = PARTS[f.ref]
    const pool = [...new Set(Object.keys(PARTS).filter(id => PARTS[id].kind === p.kind && !alike(id, f.ref)).map(id => bare(PARTS[id].zh)))]
    return withOptions({
      prompt: `${ex.w}（${bare(ex.zh)}）裡的「${f.text}」是什麼意思？`, tiles: ex.tiles, focus: f.ref, explain: made(ex), more: p.more ? ticked(p.more) : ''
    }, bare(p.zh), distinctFrom(p.zh, shuffle(pool, seed), 3), seed + 1)
  },
  build (unit, ex, seed) { return builderItem(ex, examplesOf(unit), seed) },
  split (unit, ex) {
    const [cuts, ...also] = cutsOf(ex)
    return { prompt: `把 ${ex.w}（${bare(ex.zh)}）切成零件`, tiles: ex.tiles, cuts, also, explain: made(ex) }
  },
  trap (unit, ex, seed) {
    const f = focusTile(unit, ex) || ex.tiles[0]
    return withOptions({ prompt: `${ex.w} 裡的「${f.text}」是可以拆開的零件嗎？`, tiles: ex.tiles, explain: made(ex) }, IS_PART, [NOT_PART], seed)
  },
  pos (unit, ex) {
    const p = PARTS[ex.tiles.at(-1).ref]
    const options = Object.values(POS_ZH)
    return {
      prompt: `${ex.w} 結尾是 ${ending(p, ex.w)}，它是什麼詞性？`, tiles: ex.tiles, focus: ex.tiles.at(-1).ref, options, answer: options.indexOf(POS_ZH[ex.pos]),
      explain: `${p.label} 會把字變成${POS_ZH[p.pos]}：${ex.w}（${ex.zh}）`
    }
  }
}
/** un- is 不、沒有, but in these it turns something back; and what `ex` does in exchange nobody can see. */
const ODD = new Set(['unlock', 'unpack', 'exchange'])
const canBe = {
  meaning: () => true,
  part: (unit, ex) => !!focusTile(unit, ex) && !ODD.has(ex.w),
  build: () => true,
  split: (unit, ex) => !ex.tiles.some(t => t.kind === 'link'),
  trap: () => true,
  // (a musical is 音樂劇, a noun; an assistant manager is 副理, and there it is an adjective)
  pos: (unit, ex) => { const f = focusTile(unit, ex); return !!f && f === ex.tiles.at(-1) && PARTS[f.ref].kind === 'suffix' && !!POS_ZH[ex.pos] && !['musical', 'assistant'].includes(ex.w) }
}

/** friend + ly does come apart, its word card shows it so. What friendly catches is that it is no adverb: that is asked. */
const NO_ADVERB = 'friendly'

/** A word that only looks as if it had the part; beside it one that has. */
function imposter (unit, [w, why], seed) {
  const looks = n => (n.endsWith('-') ? w.startsWith(letters(n)) : w.endsWith(letters(n)))
  const id = unit.parts.find(id => names(PARTS[id]).some(looks))
  const name = id && names(PARTS[id]).find(looks)
  const piece = id ? letters(name) : w.slice(0, Math.ceil(w.length / 2))
  const real = examplesOf(unit).find(e => !id || e.tiles.some(t => t.ref === id))
  const it = { tiles: null, piece, why: ticked(why), explain: `${id ? `真的 \`${name}\` 是「${bare(PARTS[id].zh)}」` : '兩個字黏在一起的'}，像 \`${real.w}\`（${bare(real.zh)}）` }
  if (w !== NO_ADVERB) return withOptions({ ...it, prompt: `${w} 裡的「${piece}」是可以拆開的零件嗎？` }, NOT_PART, [IS_PART], seed)
  const options = Object.values(POS_ZH)
  return { ...it, prompt: `${w} 結尾是 ${name}，它是什麼詞性？`, options, answer: options.indexOf('形容詞'), explain: '接在形容詞後面的 `-ly` 才是副詞，像 `clearly`（清楚地）' }
}
const imposterSub = (unit, w) => familyOf(unit.parts.find(id => names(PARTS[id]).some(n => (PARTS[id].kind === 'prefix' ? w.startsWith(letters(n)) : w.endsWith(letters(n))))) || unit.parts[0] || WHOLE)

/**
 * A build item from any course example, with decoys from `pool` (other
 * examples). The arcade's 零件積木 uses this across every unit the learner
 * has opened.
 */
export function builderItem (ex, pool, seed = 1) {
  const answer = ex.tiles.map(t => t.text)
  const kinds = Object.fromEntries(ex.tiles.map(t => [t.text, t.kind]))
  // Decoys: pieces of other examples in the unit that are not in this word, nor in one that means nearly the same.
  const near = new Set(pool.filter(e => alike(e.w, ex.w)).flatMap(e => e.tiles.map(t => t.text)))
  const decoyPool = shuffle(pool.filter(e => e.w !== ex.w).flatMap(e => e.tiles).filter(t => t.kind !== 'link' && !answer.includes(t.text) && !near.has(t.text)), seed)
  const decoys = []
  for (const t of decoyPool) {
    if (decoys.length >= Math.max(2, 5 - answer.length)) break
    if (decoys.some(d => d.text === t.text)) continue
    decoys.push(t)
    kinds[t.text] = t.kind
  }
  return {
    word: ex.w, zh: ex.zh, tiles: ex.tiles, answer, kinds,
    bank: shuffle([...new Set([...answer, ...decoys.map(d => d.text)])], seed + 1),
    prompt: `用零件拼出「${ex.zh}」`,
    explain: made(ex)
  }
}

/** Is the word cut in a place where it comes apart, and in every one? */
export function cutsMatch (item, cuts) {
  const mine = [...new Set(cuts)].sort((x, y) => x - y).join()
  return [item.cuts, ...(item.also || [])].some(a => a.join() === mine)
}

/* ---------------- the lesson's source (lib/lesson.js) ---------------- */

/** The words on the rule card: the first of each part, two of them. */
export function cardWords (unit) {
  const exs = examplesOf(unit)
  const first = exs.filter((ex, i) => exs.findIndex(e => subOf(unit, e) === subOf(unit, ex)) === i)
  return [...first, ...exs.filter(e => !first.includes(e))].slice(0, 2)
}

const banks = new Map()
function bank (id) {
  const unit = UNIT_BY_ID[id]
  if (!unit) return []
  if (!banks.has(id)) {
    const exs = examplesOf(unit)
    const shown = new Set(cardWords(unit).map(e => e.w))
    const q = (type, w, sub) => ({ kind: 'parts', unit: id, key: `${type}:${w}`, sub, type, about: w, ...(shown.has(w) ? { late: true } : {}), item: null })
    const fakes = (unit.traps || []).map(([w]) => q(w === NO_ADVERB ? 'pos' : 'trap', w, imposterSub(unit, w)))
    // one real word of the same part beside each imposter: with all of them the answer was 是 nine times out of ten
    const real = []
    for (const f of fakes) if (f.type === 'trap') { const ex = exs.find(e => subOf(unit, e) === f.sub && !shown.has(e.w) && !real.includes(e.w)); if (ex) real.push(ex.w) }
    banks.set(id, [
      ...exs.flatMap(ex => Object.keys(MAKE).filter(t => canBe[t](unit, ex) && (t !== 'trap' || real.includes(ex.w))).map(t => q(t, ex.w, subOf(unit, ex)))),
      ...fakes
    ])
  }
  return banks.get(id)
}

function prepare (q, seed) {
  const unit = UNIT_BY_ID[q.unit]
  const ex = examplesOf(unit).find(e => e.w === q.about)
  const item = ex ? MAKE[q.type](unit, ex, seed) : imposter(unit, unit.traps.find(t => t[0] === q.about), seed)
  return { ...q, item: { type: q.type, word: q.about, zh: ex?.zh || '', ...item } }
}

/** English in backticks, for the lines whose English is set in the word font. */
const ticked = s => String(s).replace(/。$/, '').replace(/[-A-Za-z][-A-Za-z +]*[-A-Za-z]|[A-Za-z]/g, '`$&`')

/** 「`-tion`、`-sion` 是名詞字尾：把動作變成名詞」 */
function partLine (id) {
  const p = PARTS[id]
  const what = p.kind === 'suffix' ? `${POS_ZH[p.pos]}字尾` : p.kind === 'prefix' ? '字首' : '字根'
  return `${names(p).map(n => `\`${n}\``).join('、')} 是${what}：${bare(p.zh)}`
}

function tip (q) {
  if (q.item?.why) return q.item.why
  if (q.sub !== WHOLE) return partLine(q.sub)
  const ex = examplesOf(UNIT_BY_ID[q.unit]).find(e => e.w === q.about)
  return `${ex.tiles.map(t => `\`${t.text}\``).join('＋')}：兩個短字黏在一起`
}

/** These only make a noun or an adjective of a word: whether that is understood shows in the word class, not in what the word means. */
const CLASS_ONLY = new Set(['-tion', '-ment', '-ness', '-ity', '-ance', '-ous', '-y', '-al', '-ive', '-ic'])
/** Endings that leave no doubt about the class of their word. */
const CLEAR = { 名詞: ['-ness', '-ment', '-tion'], 動詞: ['-ize', '-ify', '-en'], 形容詞: ['-ful', '-less', '-ous'], 副詞: ['-ly'] }
const wordsOf = cls => UNITS.flatMap(u => examplesOf(u).filter(ex => CLEAR[cls].includes(subOf(u, ex))).map(ex => ex.w))

/**
 * The same part in another word, and not asked so that the line right above it is the answer: what a part means is
 * tried on a whole word. Where the unit has no other word, the same one asked another way.
 */
function example (q, { chose }, { seen, seed }) {
  const unit = UNIT_BY_ID[q.unit]
  const exs = examplesOf(unit)
  const fake = o => !exs.some(e => e.w === o.about)
  const list = shuffle(bank(q.unit).filter(o => o.sub === q.sub && !seen.has(`${o.unit}:${o.key}`) && !ODD.has(o.about) && (q.type === 'trap' || !fake(o))), seed)
  const order = q.type === 'trap' ? ['trap'] : q.type === 'pos' || (q.type === 'part' && CLASS_ONLY.has(q.sub)) ? ['pos'] : []
  // a word of another question of today has been seen with its meaning; after a trap a real part comes as often as another trap
  const told = new Set([...seen].filter(k => k.startsWith(`${q.unit}:`)).map(k => k.split(':').at(-1)))
  const cost = o => (o.about === q.about ? 4 : told.has(o.about) ? 2 : 0) + (q.type === 'trap' && fake(o) !== (seed % 2 === 1) ? 1 : 0)
  const one = [...order, 'meaning', 'part'].flatMap(t => list.filter(o => o.type === t)).sort((a, b) => cost(a) - cost(b))[0]
  if (!one) return null
  const it = prepare(one, seed).item
  const right = it.options[it.answer]
  const ex = exs.find(e => e.w === one.about)
  const ref = `${one.unit}:${one.key}`
  if (one.type === 'pos' && right === q.item?.options[q.item.answer]) {
    // the class is the one above: which of these words has it? (one of the class that was picked is among them)
    const classes = shuffle(Object.keys(CLEAR).filter(c => c !== right), seed).sort((a, b) => (b === chose) - (a === chose)).slice(0, 2)
    const others = classes.map((c, i) => shuffle(wordsOf(c).filter(w => !told.has(w)), seed + i)[0])
    return { kind: 'pick', ref, ask: `哪一個是${right}？`, options: [ex.w, ...others].map((text, i) => ({ text, correct: !i })) }
  }
  const rank = o => (o === chose ? 0 : one.type === 'meaning' && exs.some(e => e.zh === o && siblings(e, ex)) ? 1 : 2)
  const others = it.options.filter(o => o !== right).sort((a, b) => rank(a) - rank(b)).slice(0, 2)
  const f = it.focus && it.tiles.find(t => t.ref === it.focus)
  const ask = { meaning: '這個字是什麼意思？', part: `這裡的 ${f?.text} 是什麼意思？`, pos: `結尾是 ${f && ending(PARTS[f.ref], it.word)}，是什麼詞性？`, trap: `這裡的 ${it.piece || focusTile(unit, { tiles: it.tiles || [] })?.text || it.tiles?.[0].text} 是零件嗎？` }[one.type]
  return { kind: 'pick', ref, stem: `\`${it.word}\`${one.type === 'meaning' || !it.zh ? '' : `　${bare(it.zh)}`}`, ask, options: [right, ...others].map(text => ({ text, correct: text === right })) }
}

function card (id) {
  const unit = UNIT_BY_ID[id]
  // the hook in its sentences, then the first note on spelling
  const lines = [...unit.hook.split('。').filter(Boolean), ...(unit.rules || [])].slice(0, 3)
  return { title: unit.title, rule: lines.map(ticked), eg: [], words: cardWords(unit) }
}

const speech = id => examplesOf(UNIT_BY_ID[id]).map(e => e.w)
const proof = q => ({ en: q.item.word, zh: q.item.zh })
const note = q => ({ lines: [q.item.explain, q.item.more].filter(Boolean) })

export const partsSource = { bank, prepare, tip, example, proof, note, card, speech }
