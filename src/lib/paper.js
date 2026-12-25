/**
 * v9 — the paper at the end of a round. Pure.
 *
 * Through v8 a paper came every week and asked one rung ABOVE what had been learned; the marks fell from paper to
 * paper. Now it opens when enough has been practised (lib/round.js) and asks what the learner has shown they can
 * do, so that it says what stayed.
 *
 * This file puts the parts together, keeps the state of a paper being written and marks it. It knows nothing of
 * the questions: three providers make them, each with a component that shows and records its own items —
 *
 *   words     lib/paperWords.js     wordItems(ctx)      components/paper/PaperWord.vue
 *   lessons   lib/paperLessons.js   lessonItems(ctx)    components/paper/PaperLesson.vue
 *   listen    lib/paperListen.js    listenItems(ctx)    components/paper/PaperListen.vue
 *
 * — returning [{ type, id, … }], at most ctx.want of them, in the order they are to be asked. A component gets
 * `item` and emits answer({ correct, given, cause, ask, right, void }): `ask` and `right` are what 訂正 shows (the
 * question in a few words, may be empty; the right answer); `void` (v7.3) is a listening item whose sound could not
 * be played — it is on neither side of the fraction. For 訂正 each provider also has followFor(item, answer) → the
 * `follow` of components/ui/FollowUp.vue.
 */
import { hashSeed } from './game.js'
import { scoped } from './userScope.js'

export const PAPER_SIZE = 30
export const PAPER = Object.freeze({ words: 18, lessons: 8, listen: 4 })
export const SECTION_TITLE = Object.freeze({ words: '單字', lessons: '上過的課', listen: '聽力' })

/**
 * @param {object} ctx        what the providers need (session.paperContext); of these the paper itself uses
 * @param {number} ctx.n      the round
 * @param {string} ctx.from   the row the round is counted from: with n, the seed — the same paper for the same round
 * @param {Record<'words'|'lessons'|'listen', (ctx:object) => object[]>} providers
 * @returns {{ n:number, seed:number, items:Array<object & { section:string }> }}
 */
export function composePaper (ctx, providers) {
  const seed = hashSeed(`${ctx.from || ''}|${ctx.n}`)
  const ask = (section, want) => {
    if (want <= 0) return []
    let got = []
    // a part that fails must not take the paper with it — and must be seen in the tests
    try { got = providers[section]?.({ ...ctx, seed, want }) || [] } catch (e) { console.error(`paper: ${section}`, e) }
    return got.slice(0, want).map(it => ({ ...it, section }))
  }
  const listen = ask('listen', PAPER.listen)
  let lessons = ask('lessons', PAPER.lessons)
  // what the other two are short of is made up with words; and with lessons, for somebody who has few words
  const words = ask('words', PAPER_SIZE - listen.length - lessons.length)
  const short = PAPER_SIZE - listen.length - lessons.length - words.length
  if (short > 0 && lessons.length === PAPER.lessons) lessons = ask('lessons', PAPER.lessons + short)
  return { n: ctx.n, seed, items: [...words, ...lessons, ...listen] }
}

/* ---------------- a paper being written ---------------- */

/** One unfinished paper per learner on this device. It belongs to its round, not to a day: it keeps. */
export const runKey = uid => scoped('ngsl.paper', uid)

/** The paper itself is kept, not composed again: every answer changes the cards it was drawn from. */
export const newRun = (paper, now = Date.now()) => ({ ...paper, at: now, answers: [], spent: 0 })

/** The stored run, if it is this round's (the round may have been closed with a paper on another device). */
export const runOf = (raw, n) => (raw?.n === n && Array.isArray(raw.items) && raw.items.length > 0 && Array.isArray(raw.answers) ? raw : null)

/** Longer than this on one item is not time spent on the paper. */
const ITEM_MAX_MS = 180_000
export const withAnswer = (run, answer, ms = 0) => ({
  ...run, answers: [...run.answers, answer], spent: (run.spent || 0) + Math.min(ITEM_MAX_MS, Math.max(0, ms || 0))
})

/* ---------------- marking ---------------- */

/** @returns {{ pct:number, right:number, total:number, sections:Record<string,[number,number]>, causes:Record<string,number> }} */
export function scorePaper ({ items, answers }) {
  const sections = {}
  const causes = {}
  let right = 0; let total = 0
  items.forEach((it, i) => {
    const a = answers[i]
    if (a?.void) return
    const s = (sections[it.section] ||= [0, 0])
    s[1]++; total++
    if (a?.correct) { s[0]++; right++ } else if (a?.cause) causes[a.cause] = (causes[a.cause] || 0) + 1
  })
  return { pct: total ? Math.round(right / total * 100) : 0, right, total, sections, causes }
}

/** The mistakes to go through after the result: one per word or unit first, `max` at most. */
export const FIX_MAX = 8
export function missedOf ({ items, answers }, max = FIX_MAX) {
  const missed = items.map((item, i) => ({ item, answer: answers[i], i })).filter(x => x.answer && !x.answer.correct && !x.answer.void)
  const seen = new Set()
  const again = []
  const first = missed.filter(x => { const k = `${x.item.type}:${x.item.id}`; if (seen.has(k)) { again.push(x); return false } seen.add(k); return true })
  return [...first, ...again].slice(0, max).sort((a, b) => a.i - b.i)
}
