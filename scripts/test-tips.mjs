/**
 * v9.0 — the lines a lesson shows after a mistake: src/data/grammar-tips.js and src/data/essentials-tips.js.
 *
 *   node scripts/test-tips.mjs                both files (the second as soon as it exists)
 *   node scripts/test-tips.mjs essentials     one of them, while writing it
 *
 * A miss shows the tip of the drill's sub-rule and at once asks another drill of the same letter. So every drill
 * needs a letter, every letter a tip that fits its line, and every sub-rule two drills that can be asked there:
 * with only one, the learner would get back the drill just missed.
 *
 * It also reads `alt`, the other right orders of a word-order drill: the game compares with them silently, so a
 * typo there would only show as a learner being told that a right sentence is wrong.
 *
 * Problems are listed all together — one wrong count would otherwise hide the rest of the file.
 */
import { existsSync, readFileSync } from 'node:fs'
import GRAMMAR from '../src/data/grammar.js'
import STUDIO from '../src/data/grammar-studio.js'
import ESSENTIALS from '../src/data/essentials.js'
import RECORDED from '../src/data/recorded.js'
import { hasRecorded, setRecorded } from '../src/lib/audioTts.js'
import { tapFromCorrection } from '../src/lib/grammarGames.js'
import { simplifiedIn } from '../src/lib/hant.js'
import { makeLookup } from '../src/lib/lexicon.js'

const RULE_MAX = 24
const TIP_MAX = 26
const QUICK_MIN = 2
const MORE_MAX = 3

const only = process.argv[2]
const url = f => new URL('../' + f, import.meta.url)
const lookup = makeLookup(JSON.parse(readFileSync(url('src/data/words.base.json'), 'utf8')))
setRecorded(RECORDED)

let n = 0
const problems = []
const ok = (c, m) => { n++; if (!c) problems.push(m) }

const HAN = /[\u4E00-\u9FFF]/
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim()
const strings = x => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []
const gaps = d => (d.q.match(/_____/g) || []).length
const filled = d => d.q.replace('_____', d.options[d.answer])
/** What takes up the line: all but spaces and the English in backticks. */
const size = s => [...s.replace(/`[^`]*`/g, '').replace(/\s/g, '')].length

/**
 * Can this drill be the example question after a mistake — one tap, two or three options? A gap-fill can (its
 * options are cut to three), and so can a correction bigger than one word (which of the two is right?). Word order
 * and sorting cannot, nor can "tap the wrong word": there every word of the sentence is an option.
 */
const quick = d => d.type === 'choice' || (d.type === 'correct' && !tapFromCorrection(d))

/** One line of the sheet or the card: fits, Traditional Chinese, typeset as in Taiwan, its English in backticks. */
function line (s, max, tag) {
  if (typeof s !== 'string' || !HAN.test(s)) return ok(false, `${tag}: a line of Chinese — ${s}`)
  ok(size(s) <= max, `${tag}: at most ${max} characters (${size(s)}) — ${s}`)
  ok(!simplifiedIn(s), `${tag}: Traditional Chinese (${simplifiedIn(s)}) — ${s}`)
  ok((s.match(/`/g) || []).length % 2 === 0 && !/``/.test(s), `${tag}: backticks balanced — ${s}`)
  ok(!(s.match(/`[^`]*`/g) || []).some(c => HAN.test(c)), `${tag}: no Chinese inside backticks, it would not be counted — ${s}`)
  const text = s.replace(/`[^`]*`/g, '\u0001')   // one mark for each piece of English
  ok(!/[A-Za-z]/.test(text), `${tag}: English in backticks — ${s}`)
  ok(!/[,.;:!?()[\]"'~+/]/.test(text), `${tag}: full-width punctuation — ${s}`)
  ok(!/[\u4E00-\u9FFF]\u0001|\u0001[\u4E00-\u9FFF]/.test(text), `${tag}: a space between Chinese and English — ${s}`)
  ok(!/\s[\u3000-\u303F\uFF00-\uFFEF]|[\u3000-\u303F\uFF00-\uFFEF]\s|\s\s|^\s|\s$/.test(text), `${tag}: no space beside a full-width mark — ${s}`)
  ok(!/[。；，、：]$/.test(s), `${tag}: no mark at the end — ${s}`)
}

/** A drill written for these files: the format of grammar-extra-*.js, `why` optional as in the base drills. */
function moreDrill (d, tag) {
  if (d?.type !== 'choice' || typeof d.q !== 'string' || !Array.isArray(d.options)) return ok(false, `${tag}: a choice drill with q and options`)
  ok(gaps(d) === 1, `${tag}: exactly one gap (five underscores) — ${d.q}`)
  ok(d.options.length >= 3 && d.options.length <= 4 && new Set(d.options.map(norm)).size === d.options.length, `${tag}: three or four different options`)
  ok(Number.isInteger(d.answer) && d.answer >= 0 && d.answer < d.options.length, `${tag}: the answer is one of the options`)
  ok(HAN.test(d.zh || '') && !simplifiedIn(d.zh), `${tag}: zh, the Chinese of the whole sentence`)
  ok(HAN.test(d.explain || '') && !simplifiedIn(d.explain), `${tag}: explains the right answer in Chinese`)
  if (d.why) ok(d.why.length === d.options.length && d.why.every((w, i) => i === d.answer ? w === '' : HAN.test(w) && !simplifiedIn(w)), `${tag}: why says for every wrong option what is wrong with it, and nothing for the right one`)
}

/**
 * One tips file against the lessons it belongs to.
 * `least` is how many drills of any kind a sub-rule needs; `examples(unit)` is where its two sentences come from.
 */
function check (name, TIPS, units, { least, examples, studio = () => [] }) {
  const ids = units.map(u => u.id)
  ok(Object.keys(TIPS).join() === ids.join(), `${name}: one entry for each of ${ids[0]}…${ids.at(-1)}, in order — missing: ${ids.filter(i => !TIPS[i]).join(', ') || 'none'}, unknown: ${Object.keys(TIPS).filter(i => !ids.includes(i)).join(', ') || 'none'}`)
  const sum = { rules: 0, drills: 0, more: 0, fewest: Infinity, words: 0, unknown: [], unrecorded: [] }
  for (const u of units) {
    const t = TIPS[u.id]
    if (!t) continue

    ok(Array.isArray(t.rule) && t.rule.length >= 1 && t.rule.length <= 3, `${u.id}: a rule of one to three lines`)
    for (const [i, r] of (t.rule || []).entries()) line(r, RULE_MAX, `${u.id} rule ${i + 1}`)

    const eg = Array.isArray(t.eg) ? t.eg : []
    ok(eg.length === 2 && eg[0][0] !== eg[1][0], `${u.id}: two different examples`)
    for (const [en, zh] of eg) {
      const from = examples(u)
      if (from) ok(from.some(e => e.en === en && e.zh === zh), `${u.id}: example not word for word one of the point's own — ${en} / ${zh}`)
      else {
        ok(/[A-Za-z]/.test(en) && HAN.test(zh), `${u.id}: an example is [English, Chinese] — ${en} / ${zh}`)
        if (!hasRecorded(en)) sum.unrecorded.push(en)
      }
    }

    const letters = Object.keys(t.subs || {})
    ok(letters.length >= 2 && letters.length <= 5 && letters.join('') === 'abcde'.slice(0, letters.length), `${u.id}: two to five sub-rules, lettered from a (${letters.join('')})`)
    for (const k of letters) line(t.subs[k], TIP_MAX, `${u.id} ${k}`)
    ok(new Set(Object.values(t.subs || {})).size === letters.length, `${u.id}: no two sub-rules with the same tip`)
    sum.rules += letters.length

    const more = t.more || []
    ok(more.length <= MORE_MAX, `${u.id}: at most ${MORE_MAX} drills in \`more\` (${more.length})`)
    const seen = new Set([...u.drills, ...(u.extra || [])].map(d => norm(d.type === 'choice' ? filled(d) : d.answer || '')))
    for (const [i, d] of more.entries()) {
      const tag = `${u.id} more ${i + 1}`
      moreDrill(d, tag)
      if (typeof d?.q !== 'string') continue
      const s = norm(filled(d))
      ok(!seen.has(s), `${tag}: not a sentence the lesson already has — ${s}`)
      seen.add(s)
      for (const w of s.split(' ')) { sum.words++; if (!/^\d/.test(w) && !lookup(w)) sum.unknown.push(w) }
    }

    // every drill has its letter, and every letter its drills
    const filed = Object.fromEntries(letters.map(k => [k, []]))
    for (const [field, list] of [['drills', u.drills], ['extra', u.extra || []], ['moreTags', more]]) {
      const tags = t[field] || ''
      ok(tags.length === list.length, `${u.id}: ${field} has one letter per drill (${tags.length} for ${list.length})`)
      for (const [i, k] of [...tags].entries()) {
        ok(filed[k], `${u.id}: ${field} letter ${i + 1}, "${k}", is a sub-rule`)
        if (filed[k] && list[i]) filed[k].push(list[i])
      }
    }
    for (const k of letters) {
      const q = filed[k].filter(quick).length
      ok(filed[k].length >= least, `${u.id} ${k}: at least ${least} drills (${filed[k].length})`)
      ok(q >= QUICK_MIN, `${u.id} ${k}: at least ${QUICK_MIN} drills that can be asked with one tap (${q}) — file another there, merge it, or write one in \`more\``)
      sum.fewest = Math.min(sum.fewest, q)
    }
    sum.drills += u.drills.length + (u.extra || []).length
    sum.more += more.length

    if (t.studio !== undefined) {
      const items = studio(u)
      ok(t.studio.length === items.length, `${u.id}: studio has one letter per item (${t.studio.length} for ${items.length})`)
      ok([...t.studio].every(k => k === '-' || filed[k]), `${u.id}: studio letters are sub-rules, or - (${t.studio})`)
    }
  }
  ok(sum.unknown.length <= sum.words * 0.1, `${name}: at most 10% of the words in \`more\` are outside the list (${sum.unknown.join(', ')})`)
  console.log(`tips ${name}: ${units.length} lessons, ${sum.rules} sub-rules, ${sum.drills} drills sorted and ${sum.more} new ones; the thinnest sub-rule has ${sum.fewest} for the example question` +
    (sum.unrecorded.length ? `; examples still to be recorded: ${sum.unrecorded.join(' | ')}` : ''))
}

/** The other right orders: the same words as `answer`, written like it, and never the answer again. */
function orders (name, units) {
  let drills = 0; let others = 0
  const words = s => norm(s).split(' ').sort().join(' ')
  const mark = s => s.match(/[.?!]?$/)[0]
  for (const u of units) {
    for (const d of [...u.drills, ...(u.extra || [])]) {
      if (d.alt === undefined) continue
      const tag = `${u.id} "${d.answer}"`
      if (d.type !== 'order') { ok(false, `${u.id} "${d.q || tag}": only a word-order drill has \`alt\``); continue }
      if (!Array.isArray(d.alt) || !d.alt.length) { ok(false, `${tag}: \`alt\` is a list of sentences`); continue }
      drills++; others += d.alt.length
      ok(new Set([d.answer, ...d.alt].map(norm)).size === d.alt.length + 1, `${tag}: each order once, and not the answer itself`)
      for (const a of d.alt) {
        ok(words(a) === words(d.answer), `${tag}: made of the same words — ${a}`)
        ok(/^[A-Z]/.test(a) && mark(a) === mark(d.answer), `${tag}: written like the answer (capital, same end) — ${a}`)
      }
    }
  }
  console.log(`orders ${name}: ${drills} word-order drills accept ${others} other orders`)
}

/* ---- grammar ---- */
if (!only || only === 'grammar') {
  const { default: TIPS } = await import('../src/data/grammar-tips.js')
  check('grammar', TIPS, GRAMMAR, { least: 3, examples: u => u.examples, studio: u => STUDIO[u.id]?.items || [] })
  orders('grammar', GRAMMAR)
}

/* ---- essentials: units of 5–7 drills without example sentences of their own ---- */
if (!only || only === 'essentials') {
  if (existsSync(url('src/data/essentials-tips.js'))) {
    const { default: TIPS } = await import('../src/data/essentials-tips.js')
    check('essentials', TIPS, ESSENTIALS, { least: QUICK_MIN, examples: () => null })
  } else console.log('tips essentials: src/data/essentials-tips.js is not there yet')
  orders('essentials', ESSENTIALS)
}

if (problems.length) {
  console.error(`\n${problems.length} of ${n} checks failed:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`tips: ${n} checks ok`)
