/**
 * Shared machinery for the word games: seeded shuffles, distractors, tiles.
 *
 * Distractor quality decides whether a multiple-choice game tests memory or
 * tests elimination. Four rules, each from a failure the old recall round had:
 *
 *  - Never two options with the same Chinese gloss or the same picture: the
 *    question becomes unanswerable, and the learner learns to distrust it.
 *  - English distractors look like the answer (same first letter, similar
 *    length, the word's own confusables), so picking by shape alone fails.
 *  - Meaning distractors share the answer's part of speech when possible, so
 *    "a verb among three nouns" cannot give it away.
 *  - Everything is seeded by word id + attempt, so a re-render never reshuffles
 *    the options under the learner's finger, but the next review differs.
 *
 * v7 adds a fifth, from the complaint "題目是『選擇』，要選 choice 還是 choose？":
 *
 *  - A gloss cannot tell a word from its own family, so a relative of the
 *    answer (`related`) is never among the options of a question about
 *    meaning. Where the sentence decides between relatives is a question of
 *    its own (`familyOptions`, v9).
 */
import { pictureOf } from '../data/pictures.js'

export function rng (seed) {
  let a = (seed >>> 0) || 0x9e3779b9
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle (arr, seed = Date.now()) {
  const out = [...arr]
  const r = rng(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Shuffle for "put these back in order" banks (sentence tiles, story pages,
 * spelling letters). A plain shuffle is not enough: it can return the answer
 * order itself, or keep long runs of it ("my sister" still side by side), and
 * then the task is tapping left to right. So several shuffles are scored and
 * the least readable one wins:
 *
 *   identity ............. never, when any other order exists
 *   kept bigram .......... a pair still adjacent in answer order (3 each)
 *   reversed bigram ...... a pair adjacent backwards, readable right-to-left (1)
 *   full reversal ........ (4), same first / last tile as the answer (2 / 1)
 *
 * Compared by text, so duplicate tokens ("the … the") cannot fool it.
 */
export function scramble (items, seed = Date.now(), textOf = x => x) {
  const n = items.length
  if (n < 2) return [...items]
  const ans = items.map(textOf)
  const fwd = new Set(); const back = new Set()
  for (let i = 0; i < n - 1; i++) { fwd.add(ans[i] + '\u0000' + ans[i + 1]); back.add(ans[i + 1] + '\u0000' + ans[i]) }
  const rev = [...ans].reverse().join('\u0000')
  const score = arr => {
    const t = arr.map(textOf)
    if (t.every((x, i) => x === ans[i])) return 1e6
    let s = 0
    for (let i = 0; i < n - 1; i++) {
      const k = t[i] + '\u0000' + t[i + 1]
      if (fwd.has(k)) s += 3
      else if (back.has(k)) s += 1
    }
    if (n >= 3) {
      if (t.join('\u0000') === rev) s += 4
      if (t[0] === ans[0]) s += 2
      if (t[n - 1] === ans[n - 1]) s += 1
    }
    return s
  }
  let best = null; let bestScore = Infinity
  for (let k = 0; k < 48 && bestScore > 0; k++) {
    const cand = shuffle(items, (seed >>> 0) + k * 7919)
    const sc = score(cand)
    if (sc < bestScore) { best = cand; bestScore = sc }
  }
  // all tiles identical (or a pathological seed): rotate as a last resort
  if (bestScore >= 1e6) best = [...items.slice(1), items[0]]
  return best
}

/** Small string hash for per-item seeds. */
export function hashSeed (str) {
  let h = 2166136261
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) }
  return h >>> 0
}

/** The short Chinese gloss shown on a card: first sense, parentheticals dropped. */
export function glossOf (word) {
  const zh = word?.meanings?.[0]?.zh || ''
  return zh.replace(/[（(][^）)]*[）)]/g, '').split(/[;；，,、/]/)[0].trim() || zh
}

export function posOf (word) {
  return String(word?.meanings?.[0]?.pos || '').replace(/\./g, '').trim()
}

/** Levenshtein, small and bounded — headwords are short. */
export function editDistance (a, b) {
  a = String(a); b = String(b)
  if (a === b) return 0
  const m = a.length; const n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

/**
 * Four meaning options (the answer plus three), each { id, zh, pic, correct }.
 * `pool` is a list of enriched words to draw from.
 */
export function meaningOptions (word, pool, seed = 1, n = 4, { related = () => false } = {}) {
  const answer = glossOf(word)
  const ansPic = pictureOf(word.headword)
  const pos = posOf(word)
  const usedZh = new Set([answer])
  const usedPic = new Set(ansPic ? [ansPic] : [])
  // a relative's gloss is the answer's gloss in another part of speech
  const cands = shuffle(pool.filter(w => w.id !== word.id && glossOf(w) && !related(word.headword, w.headword)), seed)
  // same part of speech first, then anything
  cands.sort((a, b) => (posOf(b) === pos) - (posOf(a) === pos))
  const picks = []
  for (const c of cands) {
    if (picks.length >= n - 1) break
    const zh = glossOf(c)
    const pic = pictureOf(c.headword)
    if (usedZh.has(zh) || (pic && usedPic.has(pic))) continue
    // A gloss that contains the answer (or vice versa) is a near-synonym — unfair.
    if (zh.includes(answer) || answer.includes(zh)) continue
    usedZh.add(zh); if (pic) usedPic.add(pic)
    picks.push({ id: c.id, zh, pic, correct: false })
  }
  return shuffle([{ id: word.id, zh: answer, pic: ansPic, correct: true }, ...picks], seed * 7 + 3)
}

/**
 * Four English options for a picture/meaning prompt, { id, text, correct }.
 * Look-alikes first: the word's own confusables, then pool words that share a
 * first letter and are within two edits or close in length.
 */
export function wordOptions (word, pool, seed = 1, n = 4, { related = () => false, skip = () => false } = {}) {
  const head = word.headword
  const answerZh = glossOf(word)
  const used = new Set([head.toLowerCase()])
  const out = []
  // the prompt is a gloss: nothing that the gloss also fits may be offered
  const sameGloss = zh => !!zh && (zh === answerZh || zh.includes(answerZh) || answerZh.includes(zh))
  const push = (text, id = null) => {
    const k = String(text).toLowerCase()
    if (!text || used.has(k) || out.length >= n - 1 || related(head, k) || skip(k)) return
    used.add(k); out.push({ id, text, correct: false })
  }
  for (const c of word.confusables || []) {
    // look-alikes only: a listed synonym or relative shares the gloss (v7)
    if (c?.kind && c.kind !== 'confusable') continue
    if (c?.word && /^[a-z']+$/i.test(c.word) && editDistance(c.word.toLowerCase(), head.toLowerCase()) <= 3) push(c.word)
  }
  const scored = pool
    .filter(w => w.id !== word.id && !sameGloss(glossOf(w)))
    .map(w => {
      const h = w.headword
      let s = editDistance(h, head)
      if (h[0] === head[0]) s -= 1.5
      s += Math.abs(h.length - head.length) * 0.4
      return { w, s }
    })
    .sort((a, b) => a.s - b.s)
  const near = scored.slice(0, 12)
  for (const { w } of shuffle(near, seed)) push(w.headword, w.id)
  for (const { w } of scored.slice(12)) push(w.headword, w.id)
  return shuffle([{ id: word.id, text: head, correct: true }, ...out], seed * 11 + 5)
}

/**
 * Options for a sentence with the word missing, told apart by meaning:
 * [{ id, text, correct, rel }]. One of them looks like the answer when the
 * deck has such a word (`look`: quite / quiet), the others are of its part of
 * speech (`other`). Every option is a base form; the sentence shows the real
 * form once it is answered.
 *
 * @param {object} word
 * @param {Array}  pool  enriched words that cannot stand in the gap (lib/alike.js couldFit)
 */
export function pickOptions (word, pool, seed = 1, n = 4) {
  const head = String(word.headword).toLowerCase()
  const pos = posOf(word)
  const used = new Set([head])
  const out = []
  const push = (w, rel) => {
    const k = String(w.headword).toLowerCase()
    if (!k || used.has(k) || out.length >= n - 1) return
    used.add(k); out.push({ id: w.id, text: k, correct: false, rel })
  }
  const looks = pool.map(w => {
    const h = String(w.headword).toLowerCase()
    let sc = editDistance(h, head)
    if (h[0] === head[0]) sc -= 1.5
    sc += Math.abs(h.length - head.length) * 0.4
    return { w, sc }
  }).sort((a, b) => a.sc - b.sc)
  const near = looks.filter(x => x.sc <= Math.max(2.5, head.length * 0.45)).slice(0, 5)
  if (near.length) push(shuffle(near, seed + 7)[0].w, 'look')
  for (const w of shuffle(pool.filter(w => posOf(w) === pos), seed + 11)) push(w, 'other')
  for (const { w } of looks) push(w, 'other')
  return shuffle([{ id: word.id, text: head, correct: true, rel: 'answer' }, ...out], seed * 13 + 5)
}

/**
 * v9 — options for the same gap, told apart by part of speech: the word and
 * up to `n - 1` of its relatives (decide / decision / decisive).
 *
 * @param {Array<{ w:string, pos:string, id:number|null }>} kin  relatives the gap does not take (lib/tasks.js kinFor)
 */
export function familyOptions (word, kin, seed = 1, n = 4) {
  // relatives the learner can look up first
  const some = shuffle(kin, seed + 3).sort((a, b) => (b.id != null) - (a.id != null)).slice(0, n - 1)
  return shuffle([
    { id: word.id, text: String(word.headword).toLowerCase(), correct: true, rel: 'answer' },
    ...some.map(m => ({ id: m.id ?? null, text: m.w, correct: false, rel: 'family' }))
  ], seed * 13 + 5)
}

const DECOYS = 'etaoinsrhlcdmup'

/**
 * Letter tiles for spelling: the word's letters plus two decoys that are not
 * in the word, shuffled. Each tile carries an index so duplicate letters are
 * distinct tiles.
 */
export function letterTiles (headword, seed = 1, decoys = 2) {
  const letters = String(headword).toLowerCase().split('')
  const extra = []
  const r = rng(seed)
  for (let i = 0; i < 40 && extra.length < decoys; i++) {
    const ch = DECOYS[Math.floor(r() * DECOYS.length)]
    if (!letters.includes(ch) && !extra.includes(ch)) extra.push(ch)
  }
  return scramble([...letters, ...extra].map((ch, i) => ({ ch, key: `${ch}${i}` })), seed + 17, t => t.ch)
}

/**
 * Pairs for the matching game: up to n words with a gloss, no two with the same
 * gloss or the same picture (then the two mean nearly the same thing).
 */
export function matchPairs (words, seed = 1, n = 5) {
  const usedL = new Set()
  const out = []
  for (const w of shuffle(words, seed)) {
    if (out.length >= n) break
    const pic = pictureOf(w.headword)
    const zh = glossOf(w)
    if (!zh) continue
    const key = `${pic}|${zh}`
    if (usedL.has(pic) || usedL.has(zh) || usedL.has(key)) continue
    if (pic) usedL.add(pic)
    usedL.add(zh)
    out.push({ id: w.id, left: { zh }, right: w.headword })
  }
  return out
}
