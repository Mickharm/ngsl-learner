/**
 * v9 — 主題對話: what a conversation leaves to do. Pure.
 *
 * Nobody reads a report. So the learner's own sentences come back as questions, three at most: what was said, why it
 * is said differently, and the better sentence to put in order. (Not to choose between the two: one's own sentence is
 * easily told from the teacher's.)
 *
 * Where the better sentence comes from: the report on the whole talk; the notes made on each reply, when that cannot
 * be had; without a key, the written answers of the situation.
 *
 * A question: { said, better, why, tiles, first, orders } — `tiles` mixed, `orders` what is taken as right, `first`
 * the tile that lies in its place from the start (-1: none): a longer sentence can mostly begin in two ways, 「When you
 * called, I was reading」 as well as 「I was reading when you called」, and nobody can list them for what a model writes.
 */
import { shuffle } from './game.js'

export const FIXES = 3
/** More pieces than this do not fit above the thumb, and take longer than a light minute. */
const TILES = 7
/** From this many on the first one is given: four are left to put in order. */
const GIVEN = 5
/** A reason is one line (as in every lesson): characters that are neither spaces nor English. */
const REASON = 26

export const plain = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim()
const wordsOf = s => plain(s).split(' ').filter(Boolean)
const hasChinese = s => /[\u3400-\u9fff]/.test(s)

export function sentencesOf (text) {
  return String(text || '').replace(/\b(Mr|Mrs|Ms|Dr)\./g, '$1').replace(/([.!?])\s+(?=[^\s.!?])/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean)
}

/** Which words of `b` stand in `a` as well, in the same order: true or false for each. */
export function keptOf (a, b) {
  const len = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  const out = b.map(() => false)
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { out[j] = true; i++; j++ } else if (len[i + 1][j] >= len[i][j + 1]) i++; else j++
  }
  return out
}
const shared = (a, b) => { const x = wordsOf(b); return x.length ? keptOf(wordsOf(a), x).filter(Boolean).length / x.length : 0 }
const nearest = (list, to) => list.map(s => [shared(s, to), s]).sort((a, b) => b[0] - a[0])[0]?.[1] || ''

/** Words that belong to the one after them: 「to the station」 is not cut after `to`. */
const LEADS = new Set('a an the my your his her our their this that these those to in on at for of with from by about and or some any no two three'.split(' '))
/** Said first or last, it is right both ways: please, last week, on Friday, in the morning, after work. */
const DAYS = '(mon|tues|wednes|thurs|fri|satur|sun)days?'
const PART = '(morning|afternoon|evening|night)s?'
const ENDS = new RegExp(`^(${[
  'please|yesterday|today|tomorrow|tonight|now|then|usually|sometimes|if possible',
  `(yesterday|tomorrow) ${PART}`,
  `(last|next|this|every) (week|month|year|day|time|weekend|${PART}|${DAYS})`,
  `(on|by) (${DAYS}( ${PART})?|weekends?|weekdays?|the weekend)`,
  'in the (morning|afternoon|evening)',
  "at (night|noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[0-9]{1,2})( (o'clock|a m|p m|am|pm))?",
  '(before|after) (work|school|class|breakfast|lunch|dinner)',
  '(a|one|two|three|four|five|[0-9]+|a few) (minute|hour|day|week|month|year)s? ago'
].join('|')})$`)
/** What else may change places: 「I went with my family to the beach」. */
const PLACE = /^(.+) (to (?:the|a|an|my|our) \w+) (with (?:the|a|an|my|our|his|her) \w+)$/
/** And where nothing but the sense says so. */
const TWINS = { 'it is a system that reads meters with a camera': 'it is a system with a camera that reads meters' }

/** The sentence, and the other orders of its words that are as right. */
export function ordersOf (sentence) {
  const s = plain(sentence); const w = s.split(' ')
  const out = new Set([s])
  const also = list => out.add(list.join(' '))
  for (let n = 1; n <= 4 && n < w.length; n++) {
    if (ENDS.test(w.slice(-n).join(' '))) also([...w.slice(-n), ...w.slice(0, -n)])
    if (ENDS.test(w.slice(0, n).join(' '))) also([...w.slice(n), ...w.slice(0, n)])
  }
  // 「I usually cook at home」, 「Usually I cook at home」
  if (/^(i|we|you|they|he|she) (usually|sometimes|often) /.test(s)) also([w[1], w[0], ...w.slice(2)])
  if (/^(usually|sometimes|often) (i|we|you|they|he|she) /.test(s)) also([w[1], w[0], ...w.slice(2)])
  const m = s.match(PLACE)
  if (m) also([m[1], m[3], m[2]])
  if (TWINS[s]) out.add(TWINS[s])
  return [...out]
}

/**
 * Its first word as it stands within a sentence. `nameOf`: how the dictionary writes a word (Friday, English); one it
 * does not have may be a name, and stays as it is. (Don't, it's and the like are no names.)
 */
function lowerFirst (w, nameOf) {
  if (/^I(['’]|[^A-Za-z]|$)/.test(w)) return w
  const short = /^[A-Za-z]+['’](t|re|ve|ll|d)\b/i.test(w)
  const own = short ? 'x' : nameOf(w.replace(/['’].*$/, '').replace(/[^A-Za-z]/g, '').toLowerCase())
  // (`my` is filed under I)
  return own === 'I' || (own && !/^[A-Z]/.test(own)) ? w[0].toLowerCase() + w.slice(1) : w
}

/**
 * The pieces, in order. Single words while they fit; else neighbours are put together, first what was right in the
 * learner's own sentence, so that what was changed stays in the hand.
 */
export function piecesOf (better, said = '', nameOf = () => '') {
  const open = String(better).trim().replace(/[!?]+$/, '')
  const words = (/\b[ap]\.m\.$/i.test(open) ? open : open.replace(/\.+$/, '')).split(/\s+/)
  words[0] = lowerFirst(words[0], nameOf)
  const kept = keptOf(wordsOf(said), words.map(plain))
  let out = words.map((t, i) => ({ t, kept: kept[i], n: 1 }))
  const join = i => { const [a, b] = [out[i], out[i + 1]]; out = [...out.slice(0, i), { t: `${a.t} ${b.t}`, kept: a.kept && b.kept, n: a.n + b.n }, ...out.slice(i + 2)] }
  // 「last night」 is one piece; of 「on Friday」 the `on` has a place to find
  const one = s => ENDS.test(s) && /^(last|next|this|every|yesterday|tomorrow) /.test(s)
  for (const at of [out.length - 2, 0]) if (out.length > 3 && one(plain(`${out[at].t} ${out[at + 1].t}`))) join(at)
  while (out.length > TILES) {
    let best = 0; let least = Infinity
    for (let i = 0; i + 1 < out.length; i++) {
      const [a, b] = [out[i], out[i + 1]]
      const c = (a.n + b.n) * 10 + (a.kept && b.kept ? 0 : 25) + (LEADS.has(plain(a.t).split(' ').at(-1)) ? 0 : 12) + (/[,;:]$/.test(a.t) ? 40 : 0) + (LEADS.has(plain(b.t).split(' ').at(-1)) ? 8 : 0)
      if (c < least) { least = c; best = i }
    }
    join(best)
  }
  return out.map(p => p.t)
}

/** 「點餐用 I'd like，比較客氣」: English in backticks, and only as many clauses as go on the line. */
export function reasonOf (text, instead) {
  const t = String(text || '').replace(/[*「」“”"]/g, '').trim()
  const set = /`/.test(t) ? t : t.replace(/-?[A-Za-z][A-Za-z'’-]*(?:[ ,]+[A-Za-z][A-Za-z'’-]*)*/g, '`$&`')
  const size = s => [...s.replace(/`[^`]*`/g, '').replace(/\s/g, '')].length
  let out = ''
  for (const c of set.match(/[^，。；！？]+[，。；！？]*/g) || []) { if (size((out + c).replace(/[，。；]$/, '')) > REASON) break; out += c }
  out = out.replace(/[，。；]$/, '')
  return out && hasChinese(out) && (out.match(/`/g) || []).length % 2 === 0 ? out : instead
}

/**
 * What was said and how it is better → a question, or null: nothing to put in order.
 * Of several sentences the one that was changed is asked, the longest of those.
 */
export function toOrder ({ said, better, why }, { seed = 1, nameOf } = {}) {
  if (hasChinese(better) || /…|\.\.\.$/.test(better)) return null
  const mine = sentencesOf(said)
  const changed = sentencesOf(better).filter(s => !mine.some(m => plain(m) === plain(s))).sort((a, b) => wordsOf(b).length - wordsOf(a).length)[0]
  if (!changed) return null
  const own = mine.length > 1 ? nearest(mine, changed) || said : said
  const pieces = piecesOf(changed, own, nameOf)
  if (pieces.length < 3) return null
  const orders = ordersOf(pieces.join(' '))
  // not as they lie already
  let tiles = pieces
  for (let k = 0; k < 6 && orders.includes(plain(tiles.join(' '))); k++) tiles = shuffle(pieces, seed + k)
  if (orders.includes(plain(tiles.join(' ')))) return null
  return { said: own, better: changed, why, tiles, first: pieces.length < GIVEN ? -1 : tiles.indexOf(pieces[0]), orders }
}
export const inOrder = (q, got) => q.orders.includes(plain(got.join(' ')))

const UNTOLD = '跟你說的比一比，看差在哪裡'
/** Of what the partner said: the question, or the last thing. */
const asked = line => { const all = sentencesOf(line); return all.filter(s => s.endsWith('?')).at(-1) || all.at(-1) || '' }

/**
 * The sentences worth another look.
 *
 * @param {object} a
 * @param {{ en:string, fix?:string, note?:string }[]} a.replies   what the learner said, with the notes made on each
 * @param {{ fixes:{ said, better, why_zh }[] }} [a.report]
 * @param {{ ask:string, better:string }[]} [a.written]   without a key: what was asked and how it could be answered, reply by reply
 */
export function fixesFrom ({ replies, report = null, written = null }, { seed = 1, nameOf } = {}) {
  const said = replies.map(r => r.en)
  const list = written
    ? written.slice(0, said.length).map((w, i) => ({ said: said[i], better: w.better, why: `對方說 \`${asked(w.ask).replace(/\.$/, '')}\` 時，可以這樣回` }))
    : report
      // (what a model says the learner said is not always what was said)
      ? report.fixes.map(f => ({ said: said.find(s => plain(s).includes(plain(f.said))) || nearest(said, f.said) || f.said, better: f.better, why: reasonOf(f.why_zh, UNTOLD) }))
      : replies.filter(r => r.fix).map(r => ({ said: r.en, better: r.fix, why: reasonOf(r.note, UNTOLD) }))
  const out = list.map((f, i) => toOrder(f, { seed: seed + i * 7, nameOf })).filter(Boolean)
  // the written answers all have one: the three that say most
  if (written && out.length > FIXES) { const least = [...out].sort((a, b) => a.tiles.length - b.tiles.length)[0]; out.splice(out.indexOf(least), out.length - FIXES) }
  return out.slice(0, FIXES)
}

/** How many replies were right as they were said. (A report names three at most: with as many, the notes speak for the others.) */
export function rightReplies ({ replies, report = null }) {
  const named = report ? report.fixes.map(f => nearest(replies.map(r => r.en), f.said)) : []
  return replies.filter(r => r.understood !== false && !named.includes(r.en) && !(r.fix && (!report || named.length >= FIXES))).length
}

/** What was good, in one line: { quote, text }. `met`: how many of the goals were reached, null when nobody has counted. */
export function goodOf ({ replies, report = null, goals = 0, met = null }) {
  const g = report?.good
  if (g?.why_zh) {
    const said = plain(g.quote)
    return { quote: said && replies.some(r => plain(r.en).includes(said)) ? String(g.quote).trim() : '', text: g.why_zh }
  }
  if (met) return { quote: '', text: `${goals} 件事做到了 ${met} 件` }
  return { quote: '', text: `說了 ${replies.length} 句，一共 ${replies.reduce((n, r) => n + wordsOf(r.en).length, 0)} 個英文字` }
}
