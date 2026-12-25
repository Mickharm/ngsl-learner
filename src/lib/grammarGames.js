/**
 * The questions of the grammar points and of the basics. Pure.
 *
 * A unit brings six drills of its own, a grammar point fourteen more and the visual items of grammar-studio.js; the
 * tips files file each of them under the sub-rule it tests and add up to three. Here they become questions for
 * lib/lesson.js, drawn by components/grammar/GrammarGame.vue:
 *
 *   choice    fill the gap
 *   judge     which of two sentences is right (a correction bigger than one word; or `either`: in 「Although he is
 *             busy, but he always replies」 either word may go, and 「有一個字錯了」 would refuse one of the two)
 *   tap       tap the wrong word (a correction of one changed or one extra word). Finding the error IS the skill;
 *             retyping the sentence was mostly typing
 *   order     build the sentence
 *   sort      put words into the right pile
 *   picture   something happens: which sentence says so
 *   meaning   a sentence: what does it say
 *   timeline  a sentence: where on the time line is it
 *   blocks    chunks into the coloured places of the sentence
 *
 * An item of the studio filed under `-` tests none of the sub-rules: nothing could be said after a mistake, so it
 * is not asked. (Until v8 there were also rounds that mixed all points, and ✅ / ❌ over example sentences.)
 */
import { GRAMMAR_BY_ID } from '../data/grammar.js'
import { ESSENTIAL_BY_ID } from '../data/essentials.js'
import GRAMMAR_TIPS from '../data/grammar-tips.js'
import ESSENTIAL_TIPS from '../data/essentials-tips.js'
import STUDIO, { TENSES } from '../data/grammar-studio.js'
import VERB_LINES from '../data/verb-lines.js'
import { shuffle, scramble } from './game.js'
import { wholeSentence } from './stem.js'

const word = t => String(t).toLowerCase().replace(/[^a-z0-9']/g, '')
const tok = s => String(s).split(/\s+/).filter(Boolean)
/** Two sentences are the same whatever their capitals and full stops. */
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim()

/** Classify a correction drill. Returns a tap item, or null when the edit is bigger. */
export function tapFromCorrection (d) {
  const a = tok(d.wrong)
  const b = tok(d.answer)
  if (a.length === b.length) {
    const diff = a.map((t, i) => (word(t) !== word(b[i]) ? i : -1)).filter(i => i >= 0)
    if (diff.length !== 1) return null
    return { type: 'tap', tokens: a, wrongIndex: diff[0], fix: b[diff[0]].replace(/[.,!?]$/, ''), answer: d.answer, explain: d.explain }
  }
  if (a.length === b.length + 1) {
    for (let i = 0; i < a.length; i++) {
      const rest = [...a.slice(0, i), ...a.slice(i + 1)]
      if (rest.map(word).join(' ') === b.map(word).join(' ')) return { type: 'tap', tokens: a, wrongIndex: i, fix: '', answer: d.answer, explain: d.explain }
    }
  }
  return null
}

function drill (d) {
  if (d.type !== 'correct') return d
  const tap = tapFromCorrection(d)
  if (tap && !d.either) return tap
  return { type: 'judge', options: [d.wrong, d.answer], answer: 1, explain: d.explain, ...(tap ? { tap } : {}) }
}
/** The one word a correction is about, whichever way it is asked. */
const tapOf = it => (it.type === 'tap' ? it : it.tap || null)

/** The basics have their two examples on the card from their own drills: those give the answer away. (test-lesson.mjs) */
const late = (tips, d) => tips.eg.some(([en]) => norm(en) === norm(d.type === 'choice' ? wholeSentence(d.q, d.options[d.answer]) : d.answer || ''))

function bankOf (kind, unit, tips) {
  const out = []
  const add = (list, letters, mark) => (list || []).forEach((d, i) => {
    const sub = letters?.[i]
    if (!sub || sub === '-') return
    const item = drill(d)
    out.push({ kind, unit: unit.id, key: `${mark}${i}`, sub, type: item.type, ...(late(tips, d) ? { late: true } : {}), item })
  })
  add(unit.drills, tips.drills, 'd')
  add(unit.extra, tips.extra, 'x')
  add(tips.more, tips.moreTags, 'm')
  if (kind === 'grammar') add(STUDIO[unit.id]?.items, tips.studio, 's')
  if (unit.id === 'e06') out.push(...verbBank())
  return out
}

/** The tiles of a word-order drill in the order of the sentence; most drills list them mixed already. */
function inOrder (tokens, answer) {
  const rest = [...tokens]
  const out = []
  let s = norm(answer) + ' '
  while (rest.length) {
    const next = rest.filter(t => s.startsWith(norm(t) + ' ')).sort((a, b) => b.length - a.length)[0]
    if (!next) return tokens
    s = s.slice(norm(next).length + 1)
    out.push(rest.splice(rest.indexOf(next), 1)[0])
  }
  return out
}

/** Words in the piles of a drill that another sub-rule explains: 「幾點用 `at`，哪一天用 `on`」 says nothing about the evening. */
export const PILES = {
  'e01:d0': { night: 'c', 'the evening': 'c' },
  'e07:d3': { "it's": 'b', "she's": 'b' },
  'e10:d3': { Taipei: 'c' },
  'e13:d4': { reasonable: 'b', effective: 'b', dangerous: 'b', clearly: 'b', quietly: 'b' }
}

/** Options mixed, tiles laid out: from here on the question is only drawn. */
export function prepare (q, seed) {
  const it = { ...q.item }
  if (it.type === 'timeline') {
    it.options = [it.answer, ...shuffle(Object.keys(TENSES).filter(k => k !== it.answer), seed).slice(0, 3)]
    it.answer = 0
  }
  if (it.options) {
    const order = shuffle(it.options.map((_, i) => i), seed)
    it.options = order.map(i => it.options[i])
    if (it.why) it.why = order.map(i => it.why[i])
    it.answer = order.indexOf(it.answer)
  }
  if (it.type === 'order') it.tiles = scramble(inOrder(it.tokens, it.answer), seed)
  if (it.type === 'blocks') it.tiles = scramble(it.blocks, seed, b => b[0])
  // six are enough to see the rule; two at least of every pile
  if (it.type === 'sort') {
    const all = shuffle(it.items, seed)
    const first = it.buckets.flatMap(b => all.filter(x => x.b === b).slice(0, 2))
    it.items = shuffle([...first, ...all.filter(x => !first.includes(x))].slice(0, 6), seed + 1).map(x => ({ ...x, sub: PILES[`${q.unit}:${q.key}`]?.[x.t] || q.sub }))
  }
  return { ...q, item: it }
}

/* ---------------- what is right ---------------- */

const NONE = '—'   // "no word here": no article, no preposition
export const optionText = o => (o === NONE ? '—（不加字）' : o)

/** The sentence with the right option in it. */
export function solved (it) {
  if (it.type === 'choice') {
    const a = it.options[it.answer]
    if (!/_____/.test(it.q)) return a
    if (a !== NONE) return wholeSentence(it.q, a)
    const s = it.q.replace(/\s*_____\s*/, m => (/^\s.*\s$/s.test(m) ? ' ' : '')).trim()
    return s.charAt(0).toUpperCase() + s.slice(1)
  }
  if (it.type === 'order' || it.type === 'tap') return it.answer
  if (it.type === 'blocks') return it.blocks.map(b => b[0]).join(' ')
  if (it.type === 'timeline' || it.type === 'meaning') return it.s
  if (it.type === 'judge' || it.type === 'picture') return it.options[it.answer]
  return ''
}
/** A word-order drill has every other right order in `alt`; in the places of `blocks` two chunks of one role may change. */
export const orderRight = (it, words) => [it.answer, ...(it.alt || [])].some(a => norm(a) === norm(words.join(' ')))
export const blocksRight = (it, placed) => placed.every((b, i) => b[1] === it.blocks[i][1])

/* ---------------- irregular verbs ---------------- */

/** The table of e06: base → its three forms. be, have and do stand in too many sentences as helpers. */
const VERBS = ESSENTIAL_BY_ID.e06.table.rows.filter(r => !['be', 'have', 'do'].includes(r[0]))
  .map(([a, b, c]) => [[a], ...[b, c].map(f => f.replace(/\s*\/\w+\/$/, '').split(' / '))])
const DOUBLES = new Set(['get', 'put', 'cut', 'sit', 'run', 'begin'])
const regular = a => a + (DOUBLES.has(a) ? a.at(-1) : '') + (a.endsWith('e') ? 'd' : 'ed')
const verbOf = w => VERBS.find(v => v.flat().includes(w) || regular(v[0][0]) === w) || null
const lastWord = s => String(s).toLowerCase().trim().split(/\s+/).at(-1)
const shownForms = v => v.map(f => `\`${f.at(-1)}\``).join(' → ')

const HELPERS = { 3: /^(has|have|had|is|are|am|was|were|be|been|being)$|('ve|'s|haven't|hasn't|hadn't|wasn't|weren't)$/, 1: /^(did|does|do|to|can|could|will|would|should|must|didn't|don't|doesn't)$/ }
const BETWEEN = /^(already|just|never|ever|not|also|often|widely|recently|always|finally|i|you|he|she|it|we|they)$/
const PAST_CUE = /\b(yesterday|last (?:night|week|month|year|monday)|(?:two|three|a few) \w+ ago)\b/i

/** Which of the three forms the gap wants, and the word that says so. */
function wanted (before, sentence, right, v) {
  const words = before.toLowerCase().replace(/[.,?!"]/g, '').split(/\s+/).filter(Boolean)
  while (words.length && BETWEEN.test(words.at(-1))) words.pop()
  const helper = words.at(-1) || ''
  for (const n of [3, 1]) if (HELPERS[n].test(helper) && v[n - 1].includes(right)) return { n, cue: helper }
  const n = [2, 1, 3].find(k => v[k - 1].includes(right))
  return { n, cue: n === 2 ? sentence.match(PAST_CUE)?.[0] || '' : '' }
}
const NTH = { 1: '第一個', 2: '第二個', 3: '第三個' }

/**
 * The verb itself, instead of "use the third form" to somebody who does not know it:
 * 「`send` → `sent` → `sent`，`has` 後面要第三個」. In e06 always; elsewhere only when the mistake was the form and
 * nothing else (`went` for `gone`, `buyed` for `bought`). '' when it is about something else.
 */
function verbLine (q, chose) {
  const it = q.item
  const tap = tapOf(it)
  if (!tap && it.type !== 'choice') return ''
  const right = tap ? word(tap.fix) : String(it.options[it.answer])
  const v = verbOf(lastWord(right))
  if (!v) return ''
  if (q.unit !== 'e06') {
    const mine = tap ? word(tap.tokens[tap.wrongIndex]) : String(chose || '')
    const head = s => s.toLowerCase().split(/\s+/).slice(0, -1).join(' ')
    const form = w => v[1].includes(w) || v[2].includes(w) || w === regular(v[0][0])
    if (verbOf(lastWord(mine)) !== v || head(mine) !== head(right) || !form(lastWord(mine)) || !form(lastWord(right))) return ''
  }
  const before = tap ? tap.tokens.slice(0, tap.wrongIndex).join(' ') : it.q.split('_____')[0] + right.split(' ').slice(0, -1).join(' ')
  const { n, cue } = wanted(before, tap ? tap.answer : it.q, lastWord(right), v)
  const why = cue ? (n === 2 ? `有 \`${cue}\`，要` : `\`${cue}\` 後面要`) : n === 2 ? '過去的事要' : '這裡要'
  return `${shownForms(v)}，${why}${NTH[n]}`
}

/** The verb's own sentences (data/verb-lines.js) as gap-fills: its other forms, and the one it would have if it were regular. */
function verbBank () {
  return VERB_LINES.map(([n, base, q, zh]) => {
    const v = VERBS.find(x => x[0][0] === base)
    const right = v[n - 1].at(-1)
    // (`seed` is a word of its own)
    const made = [...[2, 3, 1].filter(k => k !== n && !(k === 1 && n === 2)).map(k => v[k - 1].at(-1)), ...(base === 'see' ? [] : [regular(base)]), base, `${base.replace(/e$/, '')}${DOUBLES.has(base) ? base.at(-1) : ''}ing`]
    const options = [right, ...[...new Set(made)].filter(o => o !== right).slice(0, 2)]
    const [, past, done, means] = ESSENTIAL_BY_ID.e06.table.rows.find(r => r[0] === base)
    const explain = `「${means}」：原形 \`${base}\`，過去式 \`${past}\`，過去分詞 \`${done}\``
    return { kind: 'essentials', unit: 'e06', key: `v${n}-${base}`, sub: { 3: 'a', 2: 'b', 1: 'c' }[n], type: 'choice', item: { type: 'choice', q, options, answer: 0, zh, explain } }
  })
}
const verbIn = q => (q.unit === 'e06' ? verbOf(tapOf(q.item) ? word(tapOf(q.item).fix) : lastWord(q.item.options[q.item.answer])) : null)

/* ---------------- after a mistake ---------------- */

/**
 * Another question of the same sub-rule, small enough for the sheet: the right option, the one that was picked if
 * it is offered there too, and one more. A drill whose answer is "no word" is not asked there: an empty place
 * cannot be set into the sentence.
 */
function exampleOf (bank, q, { chose }, { seen, seed }, tip) {
  const fits = o => o.sub === q.sub && !seen.has(`${o.unit}:${o.key}`) && (o.type === 'judge' || (o.type === 'choice' && o.item.options[o.item.answer] !== NONE))
  const v = verbIn(q)
  const gap = o => (o.type === 'choice' ? 0 : 1)
  const picked = o => (o.type === 'choice' && chose && o.item.options.includes(chose) ? 0 : 1)
  const same = o => (v && verbIn(o) === v ? 0 : 1)
  // what stands above it would be copied: the right answer in green (a word, a pile or a whole sentence), and what the
  // reason line names (「`will not` 要寫成 `won't`」). Another one, if there is one
  const { type, fix, answer, options, blocks, items } = q.item
  const green = { tap: fix, order: answer, blocks: blocks?.map(x => x[0]).join(' '), timeline: '', sort: items?.find(x => x.t === q.about)?.b || '' }[type] ?? options[answer]
  const named = [...tip.matchAll(/`([^`]+)`/g)].map(m => norm(m[1]))
  const above = o => {
    const [right, ...rest] = [o.item.options[o.item.answer], ...o.item.options.filter((_, i) => i !== o.item.answer)].map(norm)
    const only = has => (has(right) && !rest.some(has) ? 1 : 0)
    return only(x => !!x && ` ${norm(green)} `.includes(` ${x} `)) + only(x => named.includes(x))
  }
  const one = shuffle(bank.filter(fits), seed).sort((a, b) => same(a) - same(b) || gap(a) - gap(b) || above(a) - above(b) || picked(a) - picked(b))[0]
  if (!one) return null
  const it = one.item
  const right = it.options[it.answer]
  const ref = `${one.unit}:${one.key}`
  if (one.type === 'judge') return { kind: 'pick', ref, ask: '哪一句是對的？', options: it.options.map(text => ({ text, correct: text === right })) }
  const others = it.options.filter(o => o !== right && o !== NONE)
  const kept = [...new Set([...others.filter(o => o === chose), ...others])].slice(0, 2)
  return { kind: 'pick', ref, stem: it.q, zh: it.zh || '', options: [right, ...kept].map(text => ({ text, correct: text === right })) }
}

function source (kind, units, tips) {
  const banks = new Map()
  const bank = id => {
    if (!banks.has(id)) banks.set(id, units[id] && tips[id] ? bankOf(kind, units[id], tips[id]) : [])
    return banks.get(id)
  }
  const tip = (q, a = {}) => verbLine(q, a.chose) || tips[q.unit].subs[q.sub]
  return {
    bank, prepare, tip,
    card: id => ({ title: units[id].title, rule: tips[id].rule, eg: tips[id].eg }),
    example: (q, a, o) => exampleOf(bank(q.unit), q, a, o, tip(q, a)),
    proof: q => { const en = solved(q.item); return en ? { en, zh: q.item.zh || (q.type === 'picture' ? q.item.q : '') } : null },
    note: (q, chose) => {
      const it = q.item
      const why = it.why?.[it.options.map(String).indexOf(chose)]
      // (a sentence that was to be found or built stands on the sheet already; word orders and piles come without an explanation)
      const own = it.type === 'choice' && /_____/.test(it.q)
      return { ...(own ? { en: solved(it), zh: it.zh || '' } : {}), why: why ? { option: optionText(chose), text: why } : null, lines: it.explain ? [it.explain] : tips[q.unit].rule.filter(l => l !== tips[q.unit].subs[q.sub]) }
    },
    // the card's two, and the whole sentence of every gap-fill (an example question ends with it) that is recorded: all
    // but 'We read 9:08 as "nine oh eight".'
    speech: id => [...new Set([
      ...tips[id].eg.map(e => e[0]).filter(en => !en.includes('→')),
      ...bank(id).filter(q => q.type === 'choice' && /_____/.test(q.item.q) && !/\bread\b.*"/.test(q.item.q)).map(q => solved(q.item))
    ])]
  }
}
export const grammarSource = source('grammar', GRAMMAR_BY_ID, GRAMMAR_TIPS)
export const essentialsSource = source('essentials', ESSENTIAL_BY_ID, ESSENTIAL_TIPS)
