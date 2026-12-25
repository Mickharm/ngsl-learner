/**
 * Letters and sounds → chunks — the middle part of scripts/build-spell.mjs.
 *
 * A word of two or more syllables is cut where breaks.txt says; a word of one
 * syllable is cut into onset · vowel · coda (n·igh·t, cr·i·me), because there
 * the vowel's spelling is nearly always the hard part.
 */
import fs from 'node:fs'
import { layout, soundsOf, isV } from './letters.mjs'

/** Breaks of every word of two or more syllables, written by hand (the first ones came from the print breaks of the app's older chunks.json). */
export function readBreaks (file = new URL('./breaks.txt', import.meta.url)) {
  const out = new Map()
  for (const w of fs.readFileSync(file, 'utf8').split('\n').filter(l => l[0] !== '#').join(' ').split(/\s+/)) if (w) out.set(w.replace(/·/g, ''), w.split('·'))
  return out
}

/** Words the table alone lays out wrongly: letters=sounds. */
const LAYOUT = {
  heart: 'h=h ea=ɑ r=ɹ t=t',
  real: 'r=ɹ ea=iə l=l',
  seal: 's=s ea=iə l=l',
  inquiry: 'i=ɪ n=n q=k u=w i=I r=əɹ y=i',
  governor: 'g=ɡ o=ʌ v=v er=ə n=n or=əɹ',
  hour: 'h= ou=W r=əɹ',
  than: 'th=ð a=ə n=n',
  toward: 't=t o= w= a=ɔ r=ɹ d=d'
}

/** One recorded sound that is two for the reader: law·yer is said "loi-er". [which, into] */
const SPLIT = { lawyer: [1, 'ɔj'] }

const twins = g => /^(.)\1$/.test(g)

/**
 * → { sounds, units, edges } of a word. `heard` = { ph, e, burst, T } as
 * build-spell.py measured it: one phoneme string, n + 1 edges in ms.
 */
export function read (word, heard) {
  let sounds = soundsOf(heard.ph)
  let e = heard.e.slice(); let burst = heard.burst.slice()
  if (sounds.length !== e.length - 1) throw new Error(`${word}: ${sounds.length} sounds, ${e.length} edges`)
  if (SPLIT[word]) {
    const [i, into] = SPLIT[word]
    const [a, b] = into
    sounds = [...sounds.slice(0, i), { p: a, raw: a, st: sounds[i].st }, { p: b, raw: b, st: 0 }, ...sounds.slice(i + 1)]
    e = [...e.slice(0, i + 1), e[i] + (e[i + 1] - e[i]) * 0.6, ...e.slice(i + 1)]
    burst = [...burst.slice(0, i), null, null, ...burst.slice(i + 1)]
  }
  let units
  if (LAYOUT[word]) {
    let at = 0
    units = LAYOUT[word].split(' ').map(x => { const [g, p] = x.split('='); const u = { g, p, from: at, n: [...p].length }; at += u.n; return u })
    if (units.map(u => u.g).join('') !== word || units.map(u => u.p).join('') !== sounds.map(s => s.p).join('')) throw new Error(`${word}: the hand layout does not fit`)
  } else units = layout(word, sounds).units
  for (const u of units) if (/^j?əw$/.test(u.p)) for (const s of sounds.slice(u.from + u.n - 2, u.from + u.n)) s.glide = true
  return { sounds, units, e, burst, T: heard.T }
}

/** Onset · vowel · coda of a one-syllable word, as texts. */
export function oneSyllable (units) {
  let v = units.findIndex(u => isV(u.p))
  let end = v + 1
  if (/^ə?ɹ$/.test(units[end]?.p)) end++                            // b·oar·d, f·ire: the r belongs to the vowel
  if (units.slice(end).every(u => !u.p)) end = units.length         // m·ore, c·are: nothing is heard after the e
  if (units.slice(0, v).every(u => !u.p)) v = 0                     // hour: nothing is heard before the vowel
  return [units.slice(0, v), units.slice(v, end), units.slice(end)].map(us => us.map(u => u.g).join('')).filter(Boolean)
}

/** A unit the break runs through: which side is heard to say it. Doubled letters are said by both (let·ter: let + ter). */
const SIDE = { sl: 'right', dj: 'right', xh: 'left', ck: 'left', st: 'left', xi: 'left' }
function halves (u, at, word) {
  const [l, r] = [u.g.slice(0, at), u.g.slice(at)]
  if (u.g === 'xc') return [{ g: l, from: u.from, n: 2 }, { g: r, from: u.from + 1, n: 1, shared: true }]   // ex·cept: eks + sept
  if (twins(u.g) || u.g === 'cq' || (u.g === 'sc' && u.p === 's' && !/sc(le|k)/.test(word))) return [{ g: l, from: u.from, n: u.n, shared: true, rest: r }, { g: r, from: u.from, n: u.n, shared: true }]
  const side = SIDE[u.g] || (u.g === 'sc' ? 'left' : null)
  if (!side) throw new Error(`${word}: the break cuts ${u.g}=${u.p}`)
  return side === 'left' ? [{ g: l, from: u.from, n: u.n }, { g: r, from: u.from + u.n, n: 0 }] : [{ g: l, from: u.from, n: 0 }, { g: r, from: u.from, n: u.n }]
}

/**
 * The chunks of a word: [{ text, at, units, first, last, vowel }] — `units` are
 * letter–sound pairs, first/last the range of recorded sounds heard in it
 * (last < first: a chunk that is not heard at all), `vowel` the index of its vowel or -1.
 */
export function chunksOf (word, reading, parts) {
  const out = []
  let at = 0; let ui = 0; let rest = null
  for (const text of parts) {
    const end = at + text.length; const units = []
    let p = at
    while (p < end) {
      const u = rest || reading.units[ui++]
      rest = null
      if (p + u.g.length <= end) { units.push(u); p += u.g.length; continue }
      const [l, r] = halves(u, end - p, word)
      units.push(l); rest = r; p = end
    }
    while (reading.units[ui] && !reading.units[ui].g && !rest) units.push(reading.units[ui++])   // a sound without letters (ath-uh-lete)
    const heard = units.filter(u => u.n)
    const first = heard.length ? heard[0].from : 0; const last = heard.length ? Math.max(...heard.map(u => u.from + u.n - 1)) : -1
    let vowel = -1
    for (let i = first; i <= last; i++) if (isV(reading.sounds[i].p) && (vowel < 0 || reading.sounds[i].st === 1)) vowel = i
    out.push({ text, at, units, first, last, vowel })
    at = end
  }
  return out
}

/** Sounds to print otherwise than recorded, because the word's own IPA on the card says so: { word: { sound: symbol } }. */
const SAID = {
  because: { 3: 'ɔː' }, catch: { 1: 'æ' }, governor: { 3: 'ər' }, anxious: { 2: 'kʃ' }, athlete: { 2: '' }, chocolate: { 3: '' },
  certain: { 4: 'ən' }, certainly: { 4: 'ən' }, button: { 3: 'ən' }, threaten: { 4: 'ən' }, frighten: { 4: 'ən' }
}
export const said = (word, prints) => prints.map((p, i) => SAID[word]?.[i] ?? p)
/** And whole chunks: { word: { chunk: ipa } }. */
const CHUNK = { suggestion: { 0: 'səɡ' }, toward: { 0: 'tə', 1: 'wɔːrd' } }
export const ipaOf = (word, chunk, i, prints) => CHUNK[word]?.[i] || prints.slice(chunk.first, chunk.last + 1).join('')

const STOP = 'ptkbdɡʧʤ'
const LEAST = 110      // ms: shorter than this is a click, not a sound
const LEAST_VOWEL = 100  // a clean vowel may be a little shorter than one that brings a neighbour along
/**
 * The first part of a vowel still says which consonant went before: "oar" cut
 * right after the b of "board" is heard as "boar". So a chunk that begins with
 * a vowel begins this many ms into it (found by letting a phoneme recogniser
 * hear every chunk with starts 0–48 ms later).
 */
const INTO = { d: 42, t: 34, b: 34, ʤ: 34, θ: 34 }
const INTO_ELSE = 26

/** A vowel, or an n that is a syllable by itself (cer·tain, but·ton; not the ne of "line"). */
const carries = (c, sounds) => c.vowel >= 0 || (c.last >= c.first && 'nl'.includes(sounds[c.last].p) && /[aeiou][nl]/.test(c.text))

/**
 * Where each chunk begins and ends in the clip, in ms. An edge between two
 * sounds is a point; what must not be heard is the neighbour, so a cut keeps
 * clear of it, and a chunk that starts with a stop starts inside the closure,
 * where the clip is silent anyway.
 */
export function cutsOf (reading, chunks) {
  const { sounds, e, burst, T } = reading
  const S = i => sounds[i]?.p
  const stop = i => STOP.includes(S(i))
  const end = sounds.length - 1
  // the end of sound i and the start of sound i, each heard whole
  const endOf = i => {
    if (i >= end) return T
    if (stop(i)) return Math.max(e[i + 1], (burst[i] ?? 0) + 12) + 4
    if (!isV(S(i)) || isV(S(i + 1))) return e[i + 1] + 4
    return e[i + 1] - ('θð'.includes(S(i + 1)) ? 12 : 5)                   // a vowel stops before the hiss of what follows
  }
  const startOf = i => {
    if (i <= 0) return 0
    if (stop(i)) return Math.max(e[i], Math.min((burst[i] ?? e[i] + 40) - 40, e[i] + 60))
    if (stop(i - 1)) return Math.max(e[i], (burst[i - 1] ?? 0) + 10)       // past the burst
    return isV(S(i)) ? e[i] + 2 : e[i] - 3
  }
  /** How much later it may start to be rid of the sound before it; at most a third of its own length. */
  const into = i => {
    if (i <= 0 || stop(i)) return 0
    let most = 0
    if (isV(S(i))) most = isV(S(i - 1)) ? 0 : INTO[S(i - 1)] ?? INTO_ELSE
    else if (stop(i - 1)) most = 16
    else if ('lɹ'.includes(S(i)) && isV(S(i - 1))) most = 12
    const own = e[S(i + 1) === 'ɹ' && isV(S(i)) ? i + 2 : i + 1] - startOf(i)
    return Math.max(0, Math.min(most, own / 3))
  }
  const cut = (first, last) => {
    let from = startOf(first); let to = endOf(last)
    from += Math.max(0, Math.min(into(first), to - from - (first === last && isV(S(first)) ? LEAST_VOWEL : LEAST)))
    if (to - from < LEAST_VOWEL && single) { const more = LEAST - (to - from); from = Math.max(0, from - more / 4); to = Math.min(T, to + more * 3 / 4) }     // h·e·lp: mostly from the l
    // a weak vowel (fam·i·ly: 20 ms) is too short to be heard: first the consonant before it, then a little of what follows
    if (to - from < LEAST_VOWEL && first > 0) from = Math.max(to - LEAST, stop(first - 1) ? Math.max(e[first - 1], burst[first - 1] - 15) : e[first - 1])
    if (to - from < LEAST_VOWEL) to = Math.min(T, from + LEAST)
    if (to - from < LEAST_VOWEL) from = Math.max(0, to - LEAST)
    return { from, to }
  }
  const single = chunks.filter(c => carries(c, sounds)).length === 1
  const own = chunks.map(c => carries(c, sounds) ? cut(c.first, c.last) : null)
  const heard = chunks.map((c, i) => i).filter(i => own[i])
  return chunks.map((c, i) => {
    if (own[i]) return own[i]
    const near = heard.reduce((a, b) => Math.abs(b - i) < Math.abs(a - i) ? b : a); const v = chunks[near]     // n·igh·t: n is heard as "nigh", t as "ight"
    if (c.last < c.first) return own[near]
    return near > i ? { from: startOf(c.first), to: carrierEnd(own[near], v.last === end) } : cut(v.first, c.last)
  })
}

/** "nigh" for the n of "night" stops before the tongue goes up for the t. The same sum as in src/lib/spell.js. */
export const carrierEnd = (v, open) => v.to - (open ? 0 : Math.min(40, (v.to - v.from) / 5))
