/**
 * A word as sound chunks (v9): which letters write which sound, where each is
 * heard in the word's recording, which one is hard and why, and how it is
 * likely to be misspelled.
 *
 * The learners can say words they cannot spell. What they miss is how a sound
 * is written, so a word is shown, heard, built and corrected in pieces that
 * are sounds: syllables (to · night), and in a word of one syllable the
 * letters before the vowel, the vowel, and the rest (n · igh · t).
 *
 * The data is 60 KB and no first screen needs it: `loadSpell()` fetches it once,
 * as a chunk of its own (src/data/spell-data.js, written by
 * scripts/build-spell.mjs). Until then, and for a word that is not in it,
 * spellOf and chunkTexts are null, the lists empty and the reason '': the
 * caller shows the word whole.
 *
 * Pure: no sound and no DOM. speakPart() in lib/tts.js plays a chunk.
 */
import { shuffle, hashSeed } from './game.js'

let data = null       // { pieces, rows: Map(headword → row number), …the columns, split into lines }
let loading = null
const done = new Map()   // headword → what spellOf answers

/** Fetch the data, once. Rejects when it cannot be loaded; the next call tries again. */
export function loadSpell () {
  loading ??= import('../data/spell-data.js').then(read).catch(err => { loading = null; throw err })
  return loading
}

/* ---------- the data file (written by encode() in scripts/build-spell.mjs) ---------- */

const UNIT = 200           // units in a second: a place is kept in steps of 5 ms
const LAP = 40             // two chunks may share a stretch (the t of let · ter), so a start is kept as "this much before the end of the last, plus 40"
const ONE = 80             // numbers below this are one character, the others two
const VOWEL = /[aeiouæɑɔəɜɪʊʌ]/
/** Is the chunk heard by itself? A lone n or t is heard together with its vowel. */
const sounds = c => VOWEL.test(c.ipa)

function read ({ DIGITS, PIECES, WORDS, PLACES, HEADS, WHYS, VARIANTS }) {
  const digit = new Map([...DIGITS].map((c, i) => [c, i]))
  const lines = s => s.split('\n')
  const pairs = VARIANTS.split(' ')
  data = {
    digit,
    pieces: lines(PIECES).map(l => { const [text, ipa, wrong] = l.split(' '); return { text, ipa, wrong: wrong.split(',') } }),
    words: lines(WORDS), places: lines(PLACES), whys: lines(WHYS), heads: lines(HEADS),
    variants: new Map(pairs.map((x, i) => [x, pairs[i + 1]]).filter((x, i) => i % 2 === 0)),
    rows: new Map()
  }
  data.words.forEach((row, i) => data.rows.set(piecesOf(row).map(p => p.text).join(''), i))
}
const id = (s, i) => data.digit.get(s[i]) * data.digit.size + data.digit.get(s[i + 1])
const piecesOf = row => { const out = []; for (let i = 1; i < row.length; i += 2) out.push(data.pieces[id(row, i)]); return out }
function numbers (s) {
  const out = []
  for (let i = 0; i < s.length; i++) { const v = data.digit.get(s[i]); out.push(v < ONE ? v : ONE + (v - ONE) * data.digit.size + data.digit.get(s[++i])) }
  return out
}

/** Where each chunk lies in the recording, [from, to] in units of 5 ms. */
function placesOf (pieces, list) {
  const out = pieces.map(() => null)
  const own = pieces.map((p, i) => i).filter(i => sounds(pieces[i]))
  let k = 0; let end = 0
  own.forEach((i, j) => {
    const from = !i ? 0 : j ? end - (list[k++] - LAP) : list[k++]
    end = from + list[k++]
    out[i] = [from, end]
  })
  const [first, last] = [own[0], own.at(-1)]
  const all = last === pieces.length - 1 ? end : end + list[k++]
  // A consonant by itself cannot be said: n is heard as "nigh", t as "ight" (from the vowel on, or a little later).
  // "nigh" stops up to 40 ms early, before the tongue goes up for the t.
  const [from, to] = out[first]
  const nigh = first === pieces.length - 1 ? to : to - Math.min(8, Math.round((to - from) / 5))
  return out.map((p, i) => p || (i < first ? [0, nigh] : [out[last][0] + (list[k] || 0), all]))
}

/** Small letters only, as headwords are written. */
const plain = s => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '')

/**
 * The chunks of a headword, or null.
 *
 * `from` and `to` are seconds in the recording as decodeAudioData returns it
 * (the same in Chromium and WebKit), for speakPart(). A chunk without a vowel
 * is heard together with the vowel next to it. `wrong`: two to four wrong
 * spellings, the likeliest first. `tricky`: the chunk that is hardest to spell
 * from its sound; `why`: one line about it, '' when there is nothing to say
 * (see spellReason). `stress`: the chunk with the main stress. Frozen.
 *
 * @returns {{ chunks: { text: string, ipa: string, from: number, to: number, wrong: string[] }[], tricky: number, stress: number, why: string } | null}
 */
export function spellOf (headword) {
  const h = plain(headword)
  if (!data?.rows.has(h)) return null
  if (!done.has(h)) {
    const n = data.rows.get(h); const row = data.words[n]; const why = data.whys[n]
    const pieces = piecesOf(row); const places = placesOf(pieces, numbers(data.places[n]))
    const flags = data.digit.get(row[0]); const like = why.slice(2)
    done.set(h, Object.freeze({
      chunks: Object.freeze(pieces.map((p, i) => Object.freeze({ ...p, from: places[i][0] / UNIT, to: places[i][1] / UNIT }))),
      tricky: flags >> 3,
      stress: flags & 7,
      why: data.heads[id(why, 0)] + (like ? `，${like.replace(/ /g, '、')} 也是` : '')
    }))
  }
  return done.get(h)
}

/** Only the letters: ['to', 'night'], or null. */
export function chunkTexts (headword) { return spellOf(headword)?.chunks.map(c => c.text) || null }

/**
 * When each chunk begins while the whole word is played, in seconds — to light
 * them one after the other. (`from` will not do: the t of "night" is played
 * from its vowel on.)
 */
export function chunkStarts (headword) {
  const cs = spellOf(headword)?.chunks || []
  return cs.map((c, i) => (!i ? 0 : sounds(c) ? c.from : cs[i - 1].to))
}

/** Is `typed` the same word in its other accepted spelling (grey, colour)? */
export function isVariant (headword, typed) { return !!data && !!typed && data.variants.get(plain(headword)) === plain(typed) }

/* ---------- questions ---------- */

/** Wrong spellings to use this time: the likeliest one always, then the others in this seed's order. */
const wrongs = (c, seed) => [c.wrong[0], ...shuffle(c.wrong.slice(1, 4), seed)]

/**
 * Can the word be read off, left to right? Infinity if it can, otherwise how
 * many neighbours stand in the right order. `row` has for each tile the chunk
 * it is meant for, right or wrong alike: if only the right ones were looked at
 * the layout would tell (in "to · night" a tile behind "to" would always be a
 * wrong one).
 */
function readable (row, parts) {
  let at = 0
  for (const x of row) if (x === parts[at]) at++
  return at >= parts.length ? Infinity : row.filter((x, k) => parts.some((p, i) => i && p === x && parts[i - 1] === row[k - 1])).length
}

/** Is this two or more of the chunks side by side (an · xi · e · ty: xie)? As a decoy the word could be laid with it. */
function spans (parts, text) {
  return parts.some((_, i) => { let run = ''; for (let j = i; j < parts.length && run.length < text.length; j++) { run += parts[j]; if (j > i && run === text) return true } return false })
}
/**
 * The tiles to build a word from: its chunks and `decoys` wrong ones — wrong
 * spellings of the tricky chunk first, then of the others.
 * @returns {{ text: string, key: string }[]}
 */
export function chunkTiles (headword, { seed = 1, decoys = 2 } = {}) {
  const s = spellOf(headword)
  if (!s) return []
  const mix = hashSeed(`${headword}|${seed}`); const parts = chunkTexts(headword)
  const tiles = parts.map((text, at) => ({ text, at }))
  for (const at of [s.tricky, ...parts.keys()]) {
    for (const text of wrongs(s.chunks[at], mix + at)) if (tiles.length < parts.length + decoys && !tiles.some(t => t.text === text) && !spans(parts, text)) tiles.push({ text, at })
  }
  let best = shuffle(tiles, mix)
  if (parts.length > 1) {
    best.sort((a, b) => b.at - a.at)                                  // back to front, should no shuffle do
    let least = Infinity
    for (let k = 0; k < 40 && least > 0; k++) {
      const list = shuffle(tiles, mix + k * 7919); const score = readable(list.map(t => parts[t.at]), parts)
      if (score < least) { best = list; least = score }
    }
  }
  return best.map((t, k) => ({ text: t.text, key: `${k}-${t.text}` }))
}

/* ---------- an answer, chunk by chunk ---------- */

/** Edits between two short strings; two neighbours that changed places are one. */
function edits (a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/** Which letters of `typed` stand for which chunk: the fewest edits, and as many whole chunks as possible (foun · d · tion). */
function share (s, typed) {
  const n = typed.length; const back = []
  let cost = Array(n + 1).fill(Infinity); cost[0] = 0
  s.chunks.forEach((c, i) => {
    const next = Array(n + 1).fill(Infinity); const from = Array(n + 1).fill(0)
    for (let j = 0; j <= n; j++) {
      for (let k = 0; k <= j; k++) {
        if (cost[k] === Infinity) continue
        const part = typed.slice(k, j)
        // of two equal ways, the one in which a sound is written as it often is by mistake (low · ca · tion, not
        // lo · wca · tion), then the one in which the hard chunk is the wrong one
        const v = cost[k] + (part === c.text ? 0 : 0.6 + edits(c.text, part) - (c.wrong.includes(part) ? 0.02 : 0) + (i === s.tricky ? 0 : 0.01))
        if (v < next[j]) { next[j] = v; from[j] = k }
      }
    }
    cost = next; back.push(from)
  })
  const parts = []
  for (let i = s.chunks.length - 1, j = n; i >= 0; i--) { const k = back[i][j]; parts.unshift(typed.slice(k, j)); j = k }
  return parts
}

/** The word's own chunks, all of them, in another order: night · to. Null when it is not that. */
function moved (left, typed) {
  if (!left.length) return typed ? null : []
  for (const [i, c] of left.entries()) {
    const rest = typed.startsWith(c) && moved(left.filter((x, k) => k !== i), typed.slice(c.length))
    if (rest) return [c, ...rest]
  }
  return null
}

/**
 * What was written for each chunk, and whether it is right. With as many
 * letters as the word has, letter for letter: that is how they stood in the
 * slots (cr · m · ie). `typed` may also be the tiles of the slots, as a list.
 * @returns {{ text: string, typed: string, ok: boolean }[]}
 */
export function checkChunks (headword, typed) {
  const s = spellOf(headword)
  if (!s) return []
  let parts
  if (Array.isArray(typed)) parts = typed.map(plain)
  else {
    const t = plain(typed).slice(0, 40); let at = 0
    parts = moved(chunkTexts(headword), t) || (t.length === plain(headword).length ? s.chunks.map(c => t.slice(at, at += c.text.length)) : share(s, t))
  }
  const right = isVariant(headword, parts.join(''))
  return s.chunks.map((c, i) => ({ text: c.text, typed: parts[i] || '', ok: right || parts[i] === c.text }))
}

const say = c => `${c.text} 念 /${c.ipa}/`
const sorted = s => [...s].sort().join('')

/** The letters are all there, but some changed places: which order is right. Null when that is not what happened. */
function orderLine (s, word, typed) {
  if (typed === word || sorted(typed) !== sorted(word)) return null
  if (s.chunks.length < 4 && moved(chunkTexts(word), typed)) return `順序是 ${chunkTexts(word).join('-')}`
  let a = 0; let b = word.length - 1
  while (word[a] === typed[a]) a++
  while (word[b] === typed[b]) b--
  if (b - a > 4) return null                                         // the same letters by chance
  let at = 0; const hit = []
  for (const c of s.chunks) { if (at <= b && at + c.text.length > a) hit.push({ text: c.text, at }); at += c.text.length }
  const many = s.chunks.filter(sounds).length > 1
  if (many && hit.length > 1) return hit.length < 4 ? `順序是 ${hit.map(c => c.text).join('-')}` : null     // over a syllable break: jour-nal
  // two letters say little: three, from the chunk if it has them (g-h-t, o-a-r), else from the syllable (i-m-e)
  const grow = (lo, hi) => { while (b - a < 2 && b < hi) b++; while (b - a < 2 && a > lo) a-- }
  if (hit.length < 2) grow(hit[0].at, hit[0].at + hit[0].text.length - 1)
  if (!many) grow(0, word.length - 1)
  return `順序是 ${[...word.slice(a, b + 1)].join('-')}`
}

/** One of two equal letters left out, or one written twice: which one, and how often it is written. */
function doubleLine (word, typed) {
  const without = (w, i) => w.slice(0, i) + w.slice(i + 1)
  for (let i = 1; i < word.length; i++) if (word[i] === word[i - 1] && without(word, i) === typed) return `${word[i]} 要寫兩次`
  for (let i = 1; i < typed.length; i++) if (typed[i] === typed[i - 1] && without(typed, i) === word) return `${typed[i]} 只寫一次`
  return null
}

/** The e at the end that nobody hears: written where there is none (soone), or left out (peopl). */
const lastE = (word, typed) => (typed === word + 'e' ? '字尾沒有 e' : word === typed + 'e' ? '字尾還有一個 e' : null)

/** One letter: left out, too many, or another in its place. */
function letterLine (word, typed) {
  let a = 0
  while (a < word.length && word[a] === typed[a]) a++
  const [w, t] = [word.slice(a), typed.slice(a)]
  return w.slice(1) === t ? `少了一個 ${w[0]}` : w === t.slice(1) ? `多了一個 ${t[0]}` : w.slice(1) === t.slice(1) ? `是 ${w[0]}，不是 ${t[0]}` : null
}

/**
 * One line of reason for this mistake, 26 characters at most and never empty:
 * the two words when it was the one that sounds like it, the right order when
 * letters changed places, how often a letter is written, an e at the end, the
 * line about the tricky chunk, or simply how the missed chunk sounds — unless
 * it sounds as it is written (f 念 /f/ explains nothing): then the letter.
 * `typed` may be the tiles of the slots, as in checkChunks.
 */
export function spellReason (headword, typed = '') {
  const s = spellOf(headword)
  if (!s) return ''
  const word = plain(headword); const t = plain([].concat(typed).join(''))
  const usual = s.why || say(s.chunks[s.tricky])
  // 「site 是地點，sight 是視力」: for whoever wrote sight. (siete has an e too many)
  const twin = s.why.match(/，([a-z]+) 是/)?.[1]
  if (!t || t === word || t === twin || isVariant(word, t)) return usual
  const order = orderLine(s, word, t)
  if (order) return order
  const twice = doubleLine(word, t)
  if (twice) return /兩|一個/.test(s.why) ? s.why : twice
  const tail = lastE(word, t)
  if (tail) return /字尾.*e/.test(s.why) ? s.why : tail
  const missed = checkChunks(word, Array.isArray(typed) ? typed : t).map(c => !c.ok)
  const at = missed[s.tricky] ? s.tricky : missed.indexOf(true)
  if (at < 0 || (at === s.tricky && s.why)) return (twin && letterLine(word, t)) || usual
  const { text, ipa } = s.chunks[at]
  return (text.replace(/(.)\1/, '$1') === ipa && letterLine(word, t)) || say(s.chunks[at])
}
