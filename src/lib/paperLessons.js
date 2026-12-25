/**
 * v9 — the lesson questions of a paper (lib/paper.js). Pure.
 *
 * From the lessons finished in this round, whichever of the four kinds; what is missing, from the weakest of the
 * earlier ones. The questions are the lessons' own (lib/lesson.js), those of one tap.
 */
import { TENSES } from '../data/grammar-studio.js'
import { grammarSource, essentialsSource, optionText } from './grammarGames.js'
import { partsSource } from './partsGames.js'
import { spellingSource } from './spellingGames.js'
import { pickOwn, keyOf, followFor as lessonFollow } from './lesson.js'
import { shuffle, hashSeed } from './game.js'

/** Most questions of one lesson of the round / of an earlier one. */
const PER_NEW = 4
const PER_OLD = 2
const ONE_TAP = new Set(['choice', 'judge', 'tap', 'picture', 'meaning', 'timeline', 'part', 'pos', 'trap', 'hear', 'gap'])

const FIXED = { grammar: grammarSource, essentials: essentialsSource, parts: partsSource }

/**
 * @param {object} ctx
 * @param {Array<{ kind:'grammar'|'essentials'|'parts'|'spelling', id:string, at:number, correct:number, attempts:number }>} ctx.lessons
 *   every lesson done, `at` when it was last finished
 * @param {number} [ctx.since]   when the round began
 * @param {(w:string) => boolean} [ctx.met]   has the learner had this word? Those come first in the spelling questions
 * @param {(w:string) => string} [ctx.zhOf]   what a word means, in short
 * @returns {Array<{ type:'lesson', id:string, kind:string, q:object, also:string[] }>}   `also`: what else of the unit is asked
 */
export function lessonItems ({ lessons = [], since = 0, seed = 1, want, met, zhOf }) {
  const sources = { ...FIXED, spelling: spellingSource({ met, zhOf }) }
  const rate = u => (u.attempts ? u.correct / u.attempts : 1)
  const now = shuffle(lessons.filter(u => u.at >= since), seed)
  const before = shuffle(lessons.filter(u => !(u.at >= since)), seed + 1).sort((a, b) => rate(a) - rate(b))
  const out = []
  // one question of each in turn, so that no lesson fills the part alone
  const deal = (units, per) => {
    const bags = units.map(u => {
      const s = hashSeed(`${seed}|${u.id}`)
      const list = pickOwn((sources[u.kind]?.bank(u.id) || []).filter(q => ONE_TAP.has(q.type)), { seed: s, want: per })
      return { u, list, seed: s, skip: list.map(q => q.about).filter(Boolean) }
    })
    for (let k = 0; k < per; k++) {
      for (const { u, list, seed: s, skip } of bags) {
        if (out.length >= want) return
        if (list[k]) out.push({ type: 'lesson', id: u.id, kind: u.kind, q: sources[u.kind].prepare(list[k], s + k, { skip }), also: list.filter(q => q !== list[k]).map(keyOf) })
      }
    }
  }
  deal(now, PER_NEW)
  deal(before, PER_OLD)
  return out
}

/** The question in a few words, for 訂正. */
export function askOf ({ q }) {
  const it = q.item
  switch (q.type) {
    case 'choice': case 'picture': return it.q
    case 'judge': return '哪一句是對的？'
    case 'tap': return it.tokens.join(' ')
    case 'timeline': return it.s
    case 'meaning': return it.s ? `${it.s}　${it.q}` : it.word
    case 'hear': case 'gap': return ['聽音選拼法', it.zh].filter(Boolean).join('：')
    default: return it.prompt
  }
}

/** What would have been right, for a question that was skipped. */
export function rightOf ({ q }) {
  const it = q.item
  if (q.type === 'tap') return it.answer
  if (it.words) return it.words[it.answer]
  const o = it.options[it.answer]
  return q.type === 'timeline' ? TENSES[o].label : optionText(o)
}

/**
 * 訂正 (see paperWords.js followFor): the reason and one more question on it, as in a lesson. Where the paper has two
 * questions of one sub-rule each has its share of the examples, or both would be followed by the same one.
 */
export function followFor ({ kind, q, also = [] }, { given, right, chose }) {
  const source = FIXED[kind] || spellingSource()
  const follow = used => lessonFollow(q, { mine: given, right, chose }, { source, used: [...also, ...used], seed: hashSeed(keyOf(q)), src: 'paper' })
  const same = source.bank(q.unit).filter(x => x.sub === q.sub).map(keyOf)
  const twins = [keyOf(q), ...also.filter(k => same.includes(k))].sort()
  if (twins.length < 2) return follow([])
  const all = []
  for (let f = follow(all); f.q && !all.includes(f.q.ref); f = follow(all)) all.push(f.q.ref)
  return follow(all.sort().filter((r, i) => i % twins.length !== twins.indexOf(keyOf(q))))
}
