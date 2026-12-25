/**
 * v9.0 — the clips of the listening ladder (src/data/clips.js), held to the rules they were written to.
 *
 *   node scripts/test-clips.mjs
 *
 * The rules that matter most are the ones whose breaking does not show on the screen: a word outside the level,
 * a "not said" word that is said in another form, and anything that can be answered without listening. (Whether a
 * guess is easy, only a reader who has not heard the clip can tell: after an edit of the options, try it on one.)
 */
import fs from 'node:fs'
import CLIPS from '../src/data/clips.js'
import SERIES, { CAST } from '../src/data/series.js'
import { makeLookup, wordTokens } from '../src/lib/lexicon.js'
import { simplifiedIn } from '../src/lib/hant.js'
import { VOICE_KEYS } from '../src/lib/audioTts.js'

let pass = 0, fail = 0
const ok = (c, label, detail = '') => { if (c) pass++; else { fail++; console.log(`FAIL ${label}${detail ? '  → ' + detail : ''}`) } }

const read = f => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'))
const base = read('words.base.json')
const seed = read('words.seed.json')
const lookup = makeLookup(base)
const headById = new Map(base.map(w => [w.id, w.h]))

const LEVELS = { 1: { count: 24, lines: 2, words: [3, 7], rank: 1000 }, 2: { count: 24, lines: 4, words: [4, 9], rank: 1500 } }
const PLACES = {
  office: '辦公室裡', cafe: '咖啡店裡', kitchen: '廚房裡', home: '家裡', street: '街上',
  station: '車站裡', airport: '機場裡', hotel: '飯店裡', shop: '店裡', restaurant: '餐廳裡'
}
const WOMEN = ['Emma', 'Lin']
/** Known to everybody: names, days, numbers under twenty. */
const FREE = new Set([...Object.keys(CAST).map(n => n.toLowerCase()), ...`monday tuesday wednesday thursday friday saturday sunday
  one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen`.split(/\s+/)])
const isFree = w => FREE.has(w.toLowerCase().replace(/'s$/, ''))
const isName = w => w.replace(/'s$/, '') in CAST

/** The same word, in any form the list knows: buy = bought, many = more. */
const same = (a, b) => a.toLowerCase() === b.toLowerCase() || (!!lookup(a) && lookup(a) === lookup(b))
const tooRare = (w, cap) => !isFree(w) && (lookup(w) || Infinity) > cap

const CJK = /[㐀-鿿]/
/** What is wrong with a piece of Chinese, or ''. */
function zhFault (t) {
  if (/^[A-Z][a-z]+$/.test(t)) return '' // a name by itself
  if (!CJK.test(t)) return 'no Chinese'
  if (simplifiedIn(t)) return `simplified: ${simplifiedIn(t)}`
  if (/[,.;:!?()"'“”‘’]/.test(t)) return 'half-width punctuation'
  if (/\d/.test(t)) return 'a digit'
  if (/[A-Za-z][㐀-鿿]|[㐀-鿿][A-Za-z]/.test(t)) return 'no space between Chinese and a name'
  return ''
}
/** Neighbouring pairs of characters, and Latin words: what two Chinese texts can have in common. */
const pieces = t => [...(t.match(/[A-Za-z]+/g) || []), ...t.split(/[^㐀-鿿]+/).flatMap(r => [...r].slice(1).map((ch, i) => r[i] + ch))]
const shared = (a, b) => { const p = new Set(pieces(a)); return pieces(b).filter(x => p.has(x)).join(' ') }

/* ---- how close two words sound ----
 * Edit distance over the list's own phonemes, corrected for what a listener goes by: beats, the stressed vowel, a
 * rhyme, the same beginning. 0 = the same, about 1 = nothing in common. Rough, but in the right order:
 * copy/coffee 0.15, winter/window 0.22, food/full 0.37, food/water 0.73. */
const CLOSE = 0.34
const FAR = 0.38
/** Forms the list only has the headword of. */
const SAID_AS = {
  left: 'lɛft', seen: 'sin', forgot: 'fərˈgɑt', ate: 'eɪt', thought: 'θɔt', broken: 'ˈbroʊkən', broke: 'broʊk', made: 'meɪd', less: 'lɛs',
  kept: 'kɛpt', took: 'tʊk', bought: 'bɔt', children: 'ˈtʃɪldrən', saw: 'sɔ', sent: 'sɛnt', told: 'toʊld', got: 'gɑt', better: 'ˈbɛtər',
  heard: 'hərd', found: 'faʊnd', lost: 'lɔst', said: 'sɛd', says: 'sɛz', went: 'wɛnt', gave: 'geɪv', came: 'keɪm', knew: 'nu', felt: 'fɛlt',
  paid: 'peɪd', ran: 'ræn', wrote: 'roʊt', slept: 'slɛpt', met: 'mɛt', feet: 'fit', mine: 'maɪn', yours: 'jʊrz',
  two: 'tu', three: 'θri', four: 'fɔr', five: 'faɪv', six: 'sɪks', seven: 'ˈsɛvən', eight: 'eɪt', nine: 'naɪn', ten: 'tɛn', eleven: 'ɪˈlɛvən',
  twelve: 'twɛlv', fifteen: 'fɪfˈtin', sunday: 'ˈsʌndeɪ', monday: 'ˈmʌndeɪ', friday: 'ˈfraɪdeɪ', saturday: 'ˈsætərdeɪ'
}
/** Little words nobody leans on: a word that was not said cannot be mistaken for them. */
const WEAK = new Set(`a an the i you he she it we they me him her us them my your his our their this that these those is am are was were be been
  do did does don't didn't have has had can can't will won't would should could must may might to of in on at for from by with and or but so if
  then than as not no yes please there here it's i'm i'll i'd they're that's let's there's what's we're you're he's she's it'll isn't what which
  who why how when where up out off some any just too very well into about`.split(/\s+/))
const VOWELS = ['aɪ', 'aʊ', 'eɪ', 'oʊ', 'ɔɪ', 'i', 'ɪ', 'ɛ', 'æ', 'ɑ', 'ɔ', 'ʌ', 'ə', 'ʊ', 'u', 'ɜ']
const isV = x => VOWELS.includes(x)
const NEAR = {}
for (const [d, pairs] of [
  [0.05, 'ɑ ɔ'],
  [0.2, 'i ɪ,ɪ ɛ,ɛ æ,ɛ eɪ,ʌ ə,ʌ ɑ,ɔ oʊ,ʊ u,ə ɪ,ə ɛ,ɜ ə'],
  [0.3, 'p b,t d,k g,f v,s z,ʃ ʒ,tʃ dʒ,θ ð,θ f,θ s,ð z,ð v,s ʃ,z ʒ,ʃ tʃ,ʒ dʒ,m n,n ŋ,l r,ð d,θ t,v b,v w'],
  [0.35, 'æ ʌ,æ ɑ,ʌ ʊ,ʊ oʊ,ʊ ə,u oʊ,aɪ ɑ,aʊ ɑ,aɪ eɪ,aʊ oʊ,æ eɪ,æ aʊ,i eɪ,ɪ eɪ,ʌ ɔ,ʌ oʊ,ʌ aʊ,ɑ oʊ,aʊ ɔ,ʌ ɛ,ɔɪ ɔ,ɔɪ aɪ'],
  [0.55, 'p t,t k,p k,b d,d g,b g,n l,n d,t tʃ,d dʒ,s tʃ,z dʒ,f p,s t,m b,f h,w r,m ŋ,h k']
]) for (const p of pairs.split(',')) { const [a, b] = p.split(' '); NEAR[a + b] = NEAR[b + a] = d }
const split = ipa => {
  const s = ipa.replace(/[^\p{L}]/gu, '').replace(/[ˈˌː]/g, '').replace(/ɡ/g, 'g').replace(/[ɚɝ]/g, 'ər').replace(/ɾ/g, 't').replace(/e(?!ɪ)/g, 'ɛ')
    .replace(/a(?![ɪʊ])/g, 'ɑ').replace(/o(?!ʊ)/g, 'ɔ').replace(/ɒ/g, 'ɑ').replace(/ɹ/g, 'r')
  return s.match(/aɪ|aʊ|eɪ|oʊ|ɔɪ|tʃ|dʒ|./gu) || []
}
/** Its phonemes and where the stress falls, or null: not in the list, or an irregular form missing above. */
function soundOf (word) {
  const w = word.toLowerCase()
  const id = lookup(w); const h = headById.get(id)
  const ipa = SAID_AS[w] || (id && seed[id]?.ipa)
  if (!ipa) return null
  const p = split(ipa)
  if (!SAID_AS[w] && h !== w) {
    const end = ['ing', 'ed', 'd', 'es', 's', 'er'].find(e => [h, h.replace(/e$/, ''), h + h.at(-1), h.replace(/y$/, 'i')].some(x => x + e === w))
    const z = p.at(-1)
    if (!end) return null
    if (end === 'ing') p.push('ɪ', 'ŋ')
    else if (end === 'er') p.push('ə', 'r')
    else if (end.endsWith('d')) p.push(...(/^[td]$/.test(z) ? ['ɪ', 'd'] : [/^(p|k|f|s|ʃ|θ|tʃ)$/.test(z) ? 't' : 'd']))
    else p.push(...(/^(s|z|ʃ|tʃ|dʒ)$/.test(z) ? ['ɪ', 'z'] : [/^(p|t|k|f|θ)$/.test(z) ? 's' : 'z']))
  }
  const mark = ipa.indexOf('ˈ')
  const from = mark < 0 ? 0 : split(ipa.slice(0, mark)).length
  return { p, at: p.findIndex((x, i) => i >= from && isV(x)) }
}
const change = (a, b) => a === b ? 0 : NEAR[a + b] ?? (isV(a) && isV(b) ? 0.55 : isV(a) !== isV(b) ? 1.2 : 0.9)
const drop = x => x === 'r' || x === 'ə' ? 0.45 : isV(x) ? 0.7 : 0.6
function apart (x, y) {
  const a = x.p; const b = y.p
  let row = [0]; for (const s of b) row.push(row.at(-1) + drop(s))
  for (const r of a) {
    const next = [row[0] + drop(r)]
    b.forEach((s, j) => next.push(Math.min(row[j] + change(r, s), row[j + 1] + drop(r), next[j] + drop(s))))
    row = next
  }
  const beats = p => p.filter(isV).length
  const rhyme = s => s.p.slice(s.at).join('')
  let d = row.at(-1) / Math.max(a.length, b.length) + 0.08 * Math.min(2, Math.abs(beats(a) - beats(b)))
  if (change(a[x.at], b[y.at]) > 0.2) d += 0.12
  const alike = (rhyme(x) === rhyme(y) && !isV(rhyme(x))) || (a.length > 3 && b.length > 3 && a.slice(0, 3).join() === b.slice(0, 3).join())
  return alike ? Math.min(d, 0.25) : d
}
{
  const d = (a, b) => apart(soundOf(a), soundOf(b))
  ok(['copy coffee', 'winter window', 'fish finish', 'rain train', 'trying crying', 'shop stop', 'cold told'].every(p => d(...p.split(' ')) <= CLOSE), 'the sound measure knows words that are close')
  ok(['water food', 'right left', 'bed door', 'money card', 'hospital doctor', 'night sleep'].every(p => d(...p.split(' ')) >= FAR), 'the sound measure knows words that are not')
}

/* ---- every clip ---- */
const seriesLines = new Set(SERIES.flatMap(s => s.pages.flatMap(p => p.lines.map(l => l.en.toLowerCase()))))
const seenLines = new Map(); const seenTopics = new Map()
const noSound = new Set()
const FIELDS = 'id level place ctx_zh lines topic keys decoys details gaps'
/** What has to be there before anything else can be asked of a clip; '' when all of it is. */
function missing (c) {
  const choice = q => !!q?.q_zh && q.options?.length === 3 && q.options.every(o => typeof o === 'string' && o) && [0, 1, 2].includes(q.answer)
  if (!LEVELS[c.level]) return 'a level, 1 or 2'
  if (!PLACES[c.place]) return `a known place (${c.place})`
  if (!c.lines?.length || !c.lines.every(l => l.who && l.en && l.zh)) return 'lines with who, en and zh'
  if (!choice(c.topic)) return 'a topic with three options and an answer 0, 1 or 2'
  if (c.details?.length !== 2 || !c.details.every(choice)) return 'two details, each with three options and an answer 0, 1 or 2'
  if (![c.keys, c.decoys, c.gaps].every(Array.isArray)) return 'keys, decoys and gaps'
  return c.gaps.every(g => g.word && c.lines[g.line] && g.wrong?.length === 2) ? '' : 'blanks with a line, a word and two wrong ones'
}
const whole = CLIPS.filter(c => { const m = missing(c); ok(!m, `${c.id}: it has ${m}`); return !m })
const okChoice = (q, tag, max) => {
  ok(new Set(q.options).size === 3, `${tag}: three different options`)
  ok(q.options.every(o => o.length <= max), `${tag}: options of at most ${max} characters`, q.options.filter(o => o.length > max).join(' '))
  for (const t of [q.q_zh, ...q.options]) ok(!zhFault(t), `${tag}: its Chinese`, `${t} (${zhFault(t)})`)
  ok(q.q_zh.endsWith('？'), `${tag}: the question ends with ？`, q.q_zh)
}

for (const c of whole) {
  const L = LEVELS[c.level]
  ok(Object.keys(c).join(' ') === FIELDS, `${c.id}: its fields, in order`, Object.keys(c).join(' '))

  // who, where, how much
  ok(c.lines.length === L.lines, `${c.id}: ${L.lines} lines`, String(c.lines.length))
  const who = [...new Set(c.lines.map(l => l.who))]
  ok(who.length === 2 && who.every(w => CAST[w]), `${c.id}: two people of the cast`, who.join(', '))
  ok(new Set(who.map(w => CAST[w]?.voice)).size === 2 && who.every(w => VOICE_KEYS.includes(CAST[w]?.voice)), `${c.id}: two different recorded voices`)
  ok(c.ctx_zh === `${PLACES[c.place]}，${who[0]} 和 ${who[1]}。`, `${c.id}: ctx_zh is the place and the people, nothing else`, c.ctx_zh)

  // the lines
  c.lines.forEach((l, i) => {
    const tag = `${c.id} line ${i}`
    const n = wordTokens(l.en).length
    ok(n >= L.words[0] && n <= L.words[1], `${tag}: ${L.words[0]}–${L.words[1]} words`, `${n}: ${l.en}`)
    ok(/^[A-Z][A-Za-z ,.!?'"-]*[.!?]$/.test(l.en), `${tag}: plain letters and straight quotes, ends with . ! or ?`, l.en)
    ok(!zhFault(l.zh) && /[。！？]$/.test(l.zh), `${tag}: its Chinese`, `${l.zh} (${zhFault(l.zh) || 'no full stop'})`)
    const you = WOMEN.includes(who.find(w => w !== l.who)) ? '你' : '妳'
    ok(!l.zh.includes(you), `${tag}: 妳 to a woman, 你 to a man`, l.zh)
    const rare = wordTokens(l.en).filter(w => tooRare(w, L.rank))
    ok(!rare.length, `${tag}: every word within rank ${L.rank}`, rare.map(w => `${w} ${lookup(w) || 'not in the list'}`).join(', '))
    const k = l.en.toLowerCase()
    ok(!seenLines.has(k) && !seriesLines.has(k), `${tag}: a line of its own`, `${l.en} (also ${seenLines.get(k) || 'in the series'})`); seenLines.set(k, c.id)
  })
  const said = c.lines.flatMap(l => wordTokens(l.en))
  const isSaid = w => said.some(s => same(s, w))

  // the topic
  okChoice(c.topic, `${c.id} topic`, 8)
  ok(c.topic.q_zh === `${who.every(w => WOMEN.includes(w)) ? '她' : '他'}們在講什麼？`, `${c.id}: the topic question`, c.topic.q_zh)
  const topic = c.topic.options[c.topic.answer]
  ok(!shared(c.ctx_zh, topic), `${c.id}: ctx_zh has nothing of the right topic in it`, `${topic}: ${shared(c.ctx_zh, topic)}`)
  ok(!seenTopics.has(topic), `${c.id}: a topic of its own`, `${topic} is also ${seenTopics.get(topic)}`); seenTopics.set(topic, c.id)

  // the words
  ok(c.keys.length >= 3 && c.keys.length <= 4 && c.decoys.length === 3, `${c.id}: 3–4 words said, 3 not`)
  ok(new Set([...c.keys, ...c.decoys]).size === c.keys.length + c.decoys.length && [...c.keys, ...c.decoys].every(w => /^[a-z]+$/.test(w)), `${c.id}: single words in small letters, none twice (a capital would show which was said)`)
  for (const k of c.keys) ok(said.some(s => s.toLowerCase() === k), `${c.id}: "${k}" is said, in this form`)
  const opening = said.slice(0, isName(said[0]) ? 1 : 2).map(w => w.toLowerCase())
  ok(!c.keys.some(k => opening.includes(k)), `${c.id}: no key word at the very start, where nobody is listening yet`, opening.join(' '))
  for (const d of c.decoys) {
    ok(!isSaid(d), `${c.id}: "${d}" is not said in any form`)
    ok(!tooRare(d, L.rank), `${c.id}: "${d}" is within rank ${L.rank}`, String(lookup(d)))
  }
  // … and how they sound
  const leaned = [...new Set(said.map(w => w.toLowerCase()))].filter(w => !WEAK.has(w) && (w in SAID_AS || !isFree(w)))
  for (const w of [...leaned, ...c.decoys]) if (!soundOf(w)) noSound.add(w)
  const near = c.decoys.map(d => leaned.filter(w => soundOf(w) && soundOf(d)).map(w => ({ d, w, x: apart(soundOf(d), soundOf(w)) })).sort((a, b) => a.x - b.x)[0])
  const show = near.map(n => n && `${n.d}/${n.w} ${n.x.toFixed(2)}`).join(', ')
  if (c.level === 1) ok(near.every(n => !n || n.x >= FAR), `${c.id}: no unsaid word sounds like a said one`, show)
  else {
    ok(near[0]?.x <= CLOSE && near.slice(1).every(n => !n || n.x >= FAR), `${c.id}: the first unsaid word sounds like a said one, the others do not`, show)
    ok(!c.keys.includes(near[0]?.w), `${c.id}: the pair that sounds alike is not both on the screen`, show)
  }

  // the two questions
  c.details.forEach((q, i) => {
    const tag = `${c.id} detail ${i + 1}`
    okChoice(q, tag, 10)
    ok(Number.isInteger(q.line) && c.lines[q.line], `${tag}: its line`, String(q.line))
    const other = c.details[1 - i]; const right = q.options[q.answer]
    const seen = [c.ctx_zh, topic, other.q_zh, ...other.options].find(t => t.includes(right) || right.includes(t))
    ok(!seen, `${tag}: its answer is nowhere else on the screen`, `${right}: ${seen}`)
  })
  ok(c.details[0].q_zh !== c.details[1].q_zh, `${c.id}: two different questions`)

  // the blanks
  if (c.level === 1) { ok(!c.gaps.length, `${c.id}: no blanks at level 1`); continue }
  ok(c.gaps.length === 2 && c.gaps[0].line !== c.gaps[1].line, `${c.id}: two blanks, in two lines`)
  for (const g of c.gaps) {
    const tag = `${c.id} blank "${g.word}"`
    const here = wordTokens(c.lines[g.line].en)
    ok(here.filter(w => w === g.word).length === 1 && here[0] !== g.word, `${tag}: once in its line, and not its first word`)
    ok(said.filter(w => same(w, g.word)).length === 1, `${tag}: in no other form elsewhere in the clip`)
    ok(!c.keys.includes(g.word.toLowerCase()), `${tag}: not shown before among the words`)
    ok(g.wrong[0] !== g.wrong[1], `${tag}: two different wrong words`)
    for (const w of g.wrong) {
      ok(!isSaid(w) && !c.decoys.includes(w), `${tag}: "${w}" is neither said nor shown before`)
      ok(!tooRare(w, L.rank), `${tag}: "${w}" is within rank ${L.rank}`, String(lookup(w)))
    }
  }
}

/* ---- all of them ---- */
const ids = Object.entries(LEVELS).flatMap(([lv, L]) => Array.from({ length: L.count }, (_, i) => `k${lv}${String(i + 1).padStart(2, '0')}`))
ok(CLIPS.map(c => c.id).join() === ids.join(), 'k101–k124 and k201–k224, in order', CLIPS.map(c => c.id).filter((x, i) => x !== ids[i]).join(' '))
ok(CLIPS.every(c => c.id?.[1] === String(c.level)), 'the level is in the id')
for (const lv of [1, 2]) {
  const here = whole.filter(c => c.level === lv)
  ok(Object.keys(PLACES).every(p => here.some(c => c.place === p)), `level ${lv}: every place is used`)
  for (const [what, at] of [['topic', c => c.topic.answer], ['first question', c => c.details[0].answer], ['second question', c => c.details[1].answer]]) {
    const row = here.map(at)
    const n = [0, 1, 2].map(p => row.filter(x => x === p).length)
    ok(Math.max(...n) - Math.min(...n) <= 1, `level ${lv}, ${what}: right answers evenly in the three places`, n.join('/'))
    ok(!row.some((x, i) => i > 2 && x === row[i - 1] && x === row[i - 2] && x === row[i - 3]), `level ${lv}, ${what}: never the same place four times running`, row.join(''))
  }
}
// A topic that is only ever wrong, or only ever right, can be told without listening
for (const c of whole) {
  const there = whole.filter(x => x.place === c.place && x !== c)
  const wrong = c.topic.options.filter((_, i) => i !== c.topic.answer)
  ok(wrong.every(o => there.some(x => x.topic.options[x.topic.answer] === o)), `${c.id}: its wrong topics are right ones of other clips in the same place`, wrong.join(' '))
  const right = c.topic.options[c.topic.answer]
  const used = there.filter(x => x.topic.options.includes(right)).length
  ok(used === 2, `${c.id}: its topic is a wrong one in two other clips`, `${right}: ${used}`)
}

const n = lv => CLIPS.filter(c => c.level === lv).length
console.log(`clips: ${pass} passed, ${fail} failed (${n(1)} of two lines, ${n(2)} of four; ${Object.keys(PLACES).length} places` +
  `${noSound.size ? `; no pronunciation for ${[...noSound].join(', ')}: add it to SAID_AS` : ''})`)
process.exit(fail ? 1 : 0)
