/**
 * v9 — the listening questions of a paper (lib/paper.js). Pure.
 *
 * Two clips of the listening ladder that the learner has not heard yet, at their level, each with what it is about
 * and then one detail: in this order, because a question about a detail gives the topic away. Level 2 at most:
 * above it are scenes the learner has watched.
 */
import CLIPS from '../data/clips.js'
import { shuffle } from './game.js'
import { VOICE, levelOf, stateOf, soundsOf, sceneOf, sayingOf } from './listenLadder.js'

const LEVEL_MAX = 2
/** The first line of a clip says what it is about; in these it is another one. */
const TOPIC_LINE = { k118: 1, k204: 1, k210: 1, k214: 2 }

/**
 * @param {object} ctx
 * @param {object} ctx.listen     settings.listen
 * @param {string[]} ctx.heard    clips of today's station: it is in the middle of them, or has just asked them
 * @returns {Array<{ type:'listen', id:string, part:'topic'|'detail', clip:object, ask:string, options:string[], answer:number, line:number }>}
 *          id: of the clip · clip: what is played, kept with the paper · line: the one that answers it
 */
export function listenItems ({ listen, heard = [], seed = 1, want }) {
  const { seen } = stateOf(listen)
  const level = Math.min(levelOf(listen), LEVEL_MAX)
  // never heard first, then the one heard longest ago
  const all = shuffle(CLIPS.filter(c => c.level === level && !heard.includes(c.id)), seed).sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0))
  const picks = all.slice(0, 1)
  while (picks.length * 2 < want && picks.length < all.length) {
    const left = all.filter(c => !picks.includes(c))
    const next = left.filter(c => (seen[c.id] ?? 0) === (seen[left[0].id] ?? 0))
    picks.push(next.find(c => picks.every(p => p.place !== c.place)) || left[0])
  }
  return picks.flatMap(c => {
    const { place } = sceneOf(c)
    const clip = { id: c.id, place, lines: c.lines }
    const d = c.details[seen[c.id] != null && c.details[1] ? 1 : 0]
    const item = (part, q, line) => ({ type: 'listen', id: c.id, part, clip, ask: q.q_zh, options: q.options, answer: q.answer, line })
    return [item('topic', c.topic, TOPIC_LINE[c.id] || 0), item('detail', d, d.line)]
  })
}

/** What will be played: asked for while the first page is read. */
export const listenSounds = items => [...new Map(items.filter(q => q.type === 'listen').map(q => [q.id, q.clip])).values()].flatMap(soundsOf)

/** 訂正 (see paperWords.js followFor): the line that says so, shown and played. */
export function followFor (item, { given, right }) {
  const l = item.clip.lines[item.line]
  const said = sayingOf(l)
  return { cause: 'listening', ref: `clip:${item.id}`, src: 'paper', mine: given, right, reason: said.reason, evidence: { en: l.en, zh: said.zh, voice: VOICE[l.who] }, q: null }
}
