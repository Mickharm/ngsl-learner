/**
 * v9 — the reading pages: a story, an episode, each on one page that scrolls. Pure: how the text is set, what is
 * asked about it and in which order, where each answer stands. The pages own the playing, the scrolling and the
 * storage.
 *
 * A sentence is known by its place, `page:line`, both counted from 0 as evidence.js counts them (`at`).
 */
import { shuffle } from './game.js'
import { layoutPart2 } from './part2.js'
import { linesOf, sourceLine, replyItem, answerSlot, withAnswerAt } from './series.js'
import PLAIN from '../data/plain-words.js'

/* ---------------- setting the text ---------------- */

/**
 * The marks of a printed page. For the eye only: what is spoken is the text as it was recorded (a clip is found by
 * its text), so the straight marks stay in the data. The length does not change.
 */
export const curly = s => String(s)
  .replace(/(^|[\s(\u2014-])"/g, '$1\u201c')
  .replace(/"/g, '\u201d')
  .replace(/'/g, '\u2019')

/**
 * The paragraphs of one block (a page of the data): each a list of { at, en, zh }, a sentence or the part of it that
 * belongs here (`cut`). Inside a paragraph one person speaks, so where a quotation ends and the next one begins at
 * once, it is one quotation: neither mark is printed.
 */
export function paragraphsOf (lines, page = 0) {
  const paras = []
  ;(lines || []).forEach((l, i) => {
    const at = `${page}:${i}`
    const en = l.cut ? l.en.indexOf(l.cut[0]) : l.en.length
    const zh = l.cut ? l.zh.indexOf(l.cut[1]) : l.zh.length
    if (!paras.length || l.br) paras.push([])
    paras.at(-1).push({ at, en: l.en.slice(0, en).trim(), zh: l.zh.slice(0, zh) })
    if (l.cut) paras.push([{ at, en: l.en.slice(en), zh: l.zh.slice(zh) }])
  })
  for (const p of paras) {
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1]; const b = p[i]
      if (a.en.endsWith('"') && b.en.startsWith('"')) { a.en = a.en.slice(0, -1); b.en = b.en.slice(1) }
      if (a.zh.endsWith('」') && b.zh.startsWith('「')) { a.zh = a.zh.slice(0, -1); b.zh = b.zh.slice(1) }
    }
    for (const s of p) s.en = curly(s.en)
  }
  return paras
}

/** A text's sentences in the order they are read aloud: { at, en, after }, `after` the pause that follows, in ms. */
export function playlist (text, { gap = 160, pageGap = 480, voice } = {}) {
  const all = linesOf(text)
  return all.map((l, k) => ({
    at: `${l.page}:${l.i}`,
    en: l.en,
    ...(voice ? { voice: voice(l.who) } : {}),
    after: all[k + 1] && all[k + 1].page !== l.page ? pageGap : gap
  }))
}

/** How long a line that made no sound stands before the next one: as long as it takes to read it. */
export const readingMs = en => Math.min(6000, Math.max(1400, String(en).split(/\s+/).length * 330))

/**
 * What a tapped word means when it is nothing to learn: a number, a day, a place (data/plain-words.js), a name of
 * the text (`names`; `who` says whose it is, else 名字: some are dogs). null: it is a word, look it up. Letters count:
 * Grace is a person where the text has one of that name, grace is not.
 */
export function plainOf (surface, names = [], who = () => '名字') {
  const w = String(surface).replace(/['\u2019]s$/, '')
  const low = w.toLowerCase()
  const said = PLAIN[w] || PLAIN[low] || PLAIN[low.replace(/s$/, '')]
  return said || (names.includes(w) ? who(w) : null)
}

/* ---------------- the sayings of an episode, where they are said ---------------- */

/** { 'page:line': [{ k, from, to }] }: `k` the saying, from–to its place in the line; the first line that has it. */
export function sayingsAt (ep) {
  const out = {}
  ;(ep?.phrases || []).forEach((p, k) => {
    const l = sourceLine(ep, p)
    if (!l) return
    const from = l.en.toLowerCase().indexOf(String(p.form || p.en).toLowerCase())
    const list = out[`${l.page}:${l.i}`] ||= []
    list.push({ k, from, to: from + String(p.form || p.en).length })
    list.sort((a, b) => a.from - b.from)
  })
  return out
}

/** A line in pieces: { text, k }, `k` the saying a piece is, or -1. */
export function piecesOf (text, sayings = []) {
  const out = []
  let at = 0
  for (const s of sayings) {
    if (s.from < at) continue
    if (s.from > at) out.push({ text: text.slice(at, s.from), k: -1 })
    out.push({ text: text.slice(s.from, s.to), k: s.k })
    at = s.to
  }
  if (at < text.length) out.push({ text: text.slice(at), k: -1 })
  return out
}

/* ---------------- the questions ---------------- */

/** An entry of evidence.js — [page, line] or [page, line, page2, line2] — as places. */
export const placesOf = e => (Array.isArray(e) ? [e.slice(0, 2), e.slice(2, 4)].filter(x => x.length === 2).map(x => x.join(':')) : [])

/**
 * The options as they are shown: the right one stands in each of the three places once in three questions
 * (series.js answerSlot), the others are shuffled.
 */
function placed (q, seed, k) {
  return withAnswerAt(shuffle(q.options.map((_, i) => i), seed * 13 + k * 7 + 5), q.answer, answerSlot(seed, k))
    .map(i => ({ text: curly(q.options[i]), right: i === q.answer }))
}

/**
 * Three questions, then the sentence to find.
 *
 * `ref` names the question for the log and for the robot: s03:1 … s03:3 and s03:find, d03:1 … d03:3, d03:r1, d03:r2.
 * @param {number} turn  how often the story was finished before: read again days later, the options stand elsewhere
 */
export function storyQuestions (story, evidence, turn = 0) {
  const seed = Number(story.id.slice(1)) + turn * 41
  const quiz = story.quiz.map((q, k) => ({
    kind: 'quiz', ref: `${story.id}:${k + 1}`, q: curly(q.q), zh: q.q_zh, options: placed(q, seed, k), at: placesOf(evidence?.quiz?.[k])
  }))
  const find = evidence?.find
  return find ? [...quiz, { kind: 'find', ref: `${story.id}:find`, zh: find.zh, at: placesOf(find.at) }] : quiz
}

/**
 * Three questions about the episode, then two replies: a line is heard, which of three answers it. The replies are
 * numbered across the series and taken three at a time, so that the places of the right ones balance over all.
 */
export function episodeQuestions (ep, evidence) {
  const quiz = ep.quiz.map((q, k) => ({
    kind: 'quiz', ref: `${ep.id}:${k + 1}`, q: curly(q.q), zh: q.q_zh, options: placed(q, ep.ep, k), at: placesOf(evidence?.[k])
  }))
  const replies = ep.replies.map((_, k) => {
    const l = layoutPart2(replyItem(ep, k), ep.ep * 31 + quiz.length + k)
    const n = (ep.ep - 1) * 2 + k
    const options = withAnswerAt(l.options.map((_, i) => i), l.answer, answerSlot(1000 + Math.floor(n / 3), n % 3))
      .map(i => l.options[i]).map(o => ({ text: curly(o.en), say: o.en, zh: o.zh, why: o.why, right: o.correct }))
    return { kind: 'reply', ref: `${ep.id}:r${k + 1}`, q: curly(l.q), say: l.q, zh: l.zh, options, at: [] }
  })
  return [...quiz, ...replies]
}

/** Was that right? `pick`: the place of the option chosen, or (find) the place of the sentence. */
export const isRight = (q, pick) => (q.kind === 'find' ? q.at.includes(pick) : !!q.options[pick]?.right)
export const rightOf = (questions, picks) => picks.filter((p, k) => questions[k] && isRight(questions[k], p)).length

/** The answers of a sitting, as they were kept: as many as fit the questions there are now. */
export function picksOf (raw, questions) {
  const out = []
  for (const p of Array.isArray(raw) ? raw : []) {
    const q = questions[out.length]
    if (!q || !(q.kind === 'find' ? /^\d+:\d+$/.test(p) : Number.isInteger(p) && !!q.options[p])) break
    out.push(p)
  }
  return out
}
