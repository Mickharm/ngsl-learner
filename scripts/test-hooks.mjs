/**
 * v9.0 — the memory hooks (src/data/hooks.js) and the six stories built on the words missed most (`missed` in
 * src/data/stories.js, their proofs in evidence.js).
 *
 *   node scripts/test-hooks.mjs
 *
 * A hook is one line shown after a mistake: it has to belong to a word of the list, fit the line, and say what
 * the word means. A story has to be readable at its level (the rules of test-stories.mjs), use the words it was
 * written for more than once, and every question has to point at the sentence that proves it.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import HOOKS from '../src/data/hooks.js'
import STORIES, { LEVEL_CAP } from '../src/data/stories.js'
import EVIDENCE from '../src/data/evidence.js'
import { makeLookup, wordTokens } from '../src/lib/lexicon.js'
import { simplifiedIn } from '../src/lib/hant.js'

const at = f => new URL('../' + f, import.meta.url)
const read = f => readFileSync(at(f), 'utf8')
/** Each with the lines that prove its answers and the sentence to find. */
const STORIES_C = STORIES.filter(s => s.missed)
  .map(s => ({ ...s, evidence: EVIDENCE.stories[s.id].quiz.map(e => e.slice(0, 2)), find: EVIDENCE.stories[s.id].find }))
const base = JSON.parse(read('src/data/words.base.json'))
const seed = JSON.parse(read('src/data/words.seed.json'))
const lookup = makeLookup(base)
const byHead = new Map(base.map(w => [w.h, w]))
const headById = new Map(base.map(w => [w.id, w.h]))

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }

/** The words missed most often: what the stories are built on. */
const MISSED = ('extremely certainly trial fairly critical appreciate concept facility contribute fully perhaps examination ' +
  'branch decline emerge purchase extraordinary regardless satisfy procedure ultimately determine several among reach board ' +
  'current recently develop figure event decision forward apply field difference approach accord data complete particularly ' +
  'response financial contain wonder').split(' ')
/** Mixed up with another word, or misspelled. */
const MIXED_UP = ('tonight answer crime journal course crowd foundation recognize counsel necessary purpose propose affect ' +
  'effect quite quiet').split(' ')

/** Chinese characters and full-width marks: all that takes up the line; the English inside is not counted. */
const wide = s => [...String(s)].filter(c => c > '\u2E7F').length
const HAN = /[\u4E00-\u9FFF]/
/** Taiwan's typesetting: full-width marks, and one space between Chinese and English but none beside a mark. */
function typeset (s, tag) {
  ok(HAN.test(s) && !simplifiedIn(s), () => `${tag}: Traditional Chinese (${simplifiedIn(s) || 'no Chinese'}) — ${s}`)
  ok(!/[,.;:!?()[\]"'~]/.test(s.replace(/[A-Za-z][A-Za-z'-]*/g, '')), () => `${tag}: full-width punctuation — ${s}`)
  ok(!/[\u4E00-\u9FFF][A-Za-z]|[A-Za-z][\u4E00-\u9FFF]/.test(s), () => `${tag}: a space between Chinese and English — ${s}`)
  ok(!/\s[\u3000-\u303F\uFF00-\uFFEF]|[\u3000-\u303F\uFF00-\uFFEF]\s|\s\s|^\s|\s$/.test(s), () => `${tag}: no space beside a full-width mark — ${s}`)
}

/* ---- hooks ---- */
{
  // a key written twice in an object is silently the last one: read the file for that
  const keys = [...read('src/data/hooks.js').matchAll(/^\s+(?:'([^']+)'|([A-Za-z]+)):\s*['"]/gm)].map(m => m[1] || m[2])
  ok(keys.length === new Set(keys).size, () => `no word twice in the file (${keys.filter((k, i) => keys.indexOf(k) !== i)})`)
  ok(keys.length === Object.keys(HOOKS).length, `every line of the file was read (${keys.length} of ${Object.keys(HOOKS).length})`)
  for (const w of [...MISSED, ...MIXED_UP]) ok(HOOKS[w], `${w} has a hook`)

  const texts = new Map()
  for (const [w, hook] of Object.entries(HOOKS)) {
    const b = byHead.get(w)
    ok(b && seed[b.id], `"${w}" is a headword of the dictionary`)
    ok(wide(hook) <= 24, () => `${w}: at most 24 characters (${wide(hook)}) — ${hook}`)
    typeset(hook, w)
    ok(!/[。；，、：]$/.test(hook), () => `${w}: no mark at the end — ${hook}`)
    ok(!texts.has(hook), () => `${w} and ${texts.get(hook)} have the same hook`)
    texts.set(hook, w)
    // two characters in a row of one of its meanings: a hook put under the wrong word has none
    const said = seed[b.id].meanings.flatMap(m => (m.zh.match(/[\u4E00-\u9FFF]+/g) || []).flatMap(r => [...r].slice(1).map((c, i) => r[i] + c)))
    ok(said.some(x => hook.includes(x)), () => `${w}: says what the word means (${seed[b.id].meanings.map(m => m.zh).join('；')}) — ${hook}`)
  }
}

/* ---- stories: the rules of test-stories.mjs, and what v9 adds ---- */
const BASIC = new Set(('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen ' +
  'eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand monday tuesday wednesday thursday ' +
  'friday saturday sunday january february march april may june july august september october november december mr ms mrs ok the').split(' '))
const missedId = new Map(MISSED.map(w => [lookup(w), w]))
const others = STORIES.filter(s => !STORIES_C.some(c => c.id === s.id))
const place = [0, 0, 0]
const covered = new Set()
const summary = []

ok(STORIES_C.length === 6 && new Set(STORIES_C.map(s => s.id)).size === 6, 'six stories, six ids')
for (const s of STORIES_C) {
  const lines = s.pages.flatMap(p => p.lines)
  const lineAt = at => (Array.isArray(at) && at.length === 2 && s.pages[at[0]]?.lines[at[1]]) || null
  const cap = LEVEL_CAP[s.level]
  ok(/^s\d\d$/.test(s.id) && cap && s.title && s.title_zh, `${s.id}: id, level, titles`)
  ok(!others.some(o => o.title === s.title || o.title_zh === s.title_zh), `${s.id}: its title is not another story's`)
  ok(s.pages.length >= 4, `${s.id}: at least 4 blocks`)
  ok(lines.length >= 14 && lines.length <= 18, `${s.id}: 14 to 18 sentences (${lines.length})`)
  for (const l of lines) {
    ok(/^["A-Z]/.test(l.en) && /[.?!]"?$/.test(l.en) && l.en.split('"').length % 2 === 1, () => `${s.id}: a whole sentence — ${l.en}`)
    ok(/^[A-Za-z ,.?!'"-]+$/.test(l.en), () => `${s.id}: nothing a voice cannot read — ${l.en}`)
    ok(wordTokens(l.en).length <= 16, () => `${s.id}: at most 16 words a line — ${l.en}`)
    typeset(l.zh, s.id)
  }

  // level: 98% of the words known, the questions wholly so
  const names = new Set(s.names.map(x => x.toLowerCase()))
  const gloss = Object.keys(s.gloss).map(x => x.toLowerCase())
  const known = t => {
    const k = t.toLowerCase()
    if (names.has(k.replace(/'s$/, '')) || BASIC.has(k) || BASIC.has(k.replace(/s$/, '')) || gloss.some(g => k.startsWith(g))) return true
    const id = lookup(k)
    return !!id && id <= cap
  }
  const tokens = lines.flatMap(l => wordTokens(l.en))
  const counted = tokens.filter(t => !names.has(t.toLowerCase().replace(/'s$/, '')))
  const hard = counted.filter(t => !known(t))
  const coverage = 1 - hard.length / counted.length
  ok(coverage >= 0.98, `${s.id}: coverage ${(coverage * 100).toFixed(1)}% — above the level: ${hard.join(', ')}`)
  for (const x of s.names) ok(tokens.some(t => t.replace(/'s$/, '') === x), `${s.id}: the name ${x} is used`)
  for (const g of gloss) {
    ok(!lookup(g) || lookup(g) > cap, `${s.id}: "${g}" is within the level, no need to gloss it`)
    ok(tokens.some(t => t.toLowerCase().startsWith(g)), `${s.id}: "${g}" is used`)
  }

  // the words it was written for: 6–8 of them, four said twice
  const uses = {}
  for (const l of lines) for (const id of new Set(wordTokens(l.en).map(lookup))) if (missedId.has(id)) uses[missedId.get(id)] = (uses[missedId.get(id)] || 0) + 1
  const used = Object.keys(uses)
  used.forEach(w => covered.add(w))
  ok(used.length >= 6 && used.length <= 8, `${s.id}: 6 to 8 of the missed words (${used.length}: ${used.join(', ')})`)
  ok(used.filter(w => uses[w] > 1).length >= 4, `${s.id}: at least 4 of them in two sentences (${JSON.stringify(uses)})`)
  ok(s.words.length === 5 && new Set(s.words).size === 5 && s.words.every(w => uses[w]), `${s.id}: its five words are among them (${s.words})`)

  // questions: one right place each, the proving line there, and a fourth sentence to find
  ok(s.quiz.length === 3 && s.evidence.length === 3, `${s.id}: three questions, three proofs`)
  s.quiz.forEach((q, i) => {
    ok(q.q.endsWith('?') && q.q_zh.endsWith('？') && q.options.length === 3 && new Set(q.options).size === 3 && q.options[q.answer], `${s.id}: question ${i + 1} is complete`)
    const above = wordTokens([q.q, ...q.options].join(' ')).filter(t => !known(t))
    ok(!above.length, `${s.id}: question ${i + 1} is within the level (${above})`)
    const len = q.options.map(o => wordTokens(o).length)
    ok(Math.max(...len) - Math.min(...len) <= 3, `${s.id}: question ${i + 1}, no option stands out by its length (${len})`)
    typeset(q.q_zh, s.id); typeset(q.explain_zh, s.id)
    ok(wide(q.explain_zh) <= 26, () => `${s.id}: the reason fits one line (${wide(q.explain_zh)}) — ${q.explain_zh}`)
    ok(lineAt(s.evidence[i]), `${s.id}: question ${i + 1} is proved by a line that exists (${s.evidence[i]})`)
    place[q.answer]++
  })
  ok(new Set(s.quiz.map(q => q.answer)).size === 3, `${s.id}: its right answers are in three different places`)
  ok(new Set(s.evidence.map(String)).size === 3, `${s.id}: three different lines prove them`)
  ok(lineAt(s.find.at) && !s.evidence.some(e => String(e) === String(s.find.at)), `${s.id}: the sentence to find exists and is not a proof (${s.find.at})`)
  ok(wide(s.find.zh) <= 20, `${s.id}: the statement to find is at most 20 characters (${wide(s.find.zh)})`)
  typeset(s.find.zh, s.id)
  summary.push(`  ${s.id} L${s.level} ${s.title.padEnd(32)} ${lines.length} lines, ${tokens.length} words, coverage ${(coverage * 100).toFixed(1)}% · ${used.map(w => w + (uses[w] > 1 ? '×' + uses[w] : '')).join(' ')}`)
}
ok(place.every(k => k === 6), `right answers evenly in the three places (${place.join('/')})`)
ok(covered.size >= 36, `the six stories use at least 36 of the ${MISSED.length} words (${covered.size})`)
ok(STORIES_C.filter(s => s.level === 1).length === 2 && STORIES_C.filter(s => s.level === 2).length === 3, 'two stories at level 1, three at level 2, one at level 3')

console.log(summary.join('\n'))
console.log(`hooks: ${Object.keys(HOOKS).length} words, longest ${Math.max(...Object.values(HOOKS).map(wide))} characters; stories: ${covered.size} of ${MISSED.length} words, not ${MISSED.filter(w => !covered.has(w)).map(w => headById.get(lookup(w))).join(', ')} — ${n} checks ok`)
