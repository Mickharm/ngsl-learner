/**
 * How predictable is a spelling from its sound? Counted over the word list
 * itself — part of scripts/build-spell.mjs.
 *
 * A chunk is read as segments: a consonant, or a vowel with the r behind it.
 * A silent letter belongs to the segment before it (or after, if it comes
 * first), a doubled letter to the first of the two chunks it stands in.
 */
import { isV } from './letters.mjs'

/** Consonants that are written as they sound. */
const PLAIN = /^[bdfhjlmnprtvwz]$/
const LONG = ['eɪ', 'aɪ', 'oʊ', 'iː', 'uː', 'juː']

/** → the chunk's segments [{ g, s, mute, vowel, stress, first, last, magic, double, at }]; `g` are its letters in this chunk. */
export function segmentsOf (word, chunks, i, reading, prints) {
  const c = chunks[i]; const out = []
  let hold = ''; let at = c.at
  c.units.forEach((u, k) => {
    const s = prints.slice(u.from, u.from + u.n).join('')
    const codes = reading.sounds.slice(u.from, u.from + u.n)
    if (!u.n || !s) {
      if (out.length) { out.at(-1).g += u.g; out.at(-1).mute += u.g } else hold += u.g
    } else if (u.g === 'u' && s === 'w' && out.at(-1)?.g.endsWith('q')) {
      out.at(-1).g += 'u'; out.at(-1).s += 'w'                          // qu is one spelling
    } else if (out.length && /^r$/.test(s) && out.at(-1).vowel && !/r$/.test(out.at(-1).s)) {
      const v = out.at(-1)
      v.g += u.g; v.s += s; v.double = !!u.shared && k === c.units.length - 1; v.rest = u.rest
    } else {
      const v = codes.some(x => isV(x.p))
      const e = !v && u.g.length > 1 && u.g.endsWith('e') && k === c.units.length - 1 ? 'e' : ''      // lar·ge, man·age·ment: the e is silent
      out.push({ g: hold + u.g, s, mute: hold + e, vowel: v, stress: codes.some(x => x.st === 1), at: at - hold.length, double: !!u.shared && k === c.units.length - 1, rest: u.rest, echo: !!u.shared && k === 0 })
      hold = ''
    }
    at += u.g.length
  })
  if (hold && !out.length) out.push({ g: hold, s: '', mute: hold, vowel: false, stress: false, at: c.at })
  out.forEach((x, k) => { x.front = 'eiy'.includes(word[x.at + x.g.length] || '#') ? 'e' : ''; x.first = i === 0 && k === 0; x.last = i === chunks.length - 1 && k === out.length - 1; x.onset = !x.vowel && out.slice(k).some(y => y.vowel) })
  return out
}

/** Marks a long vowel that is long because of the silent e behind it (cr·i·me, pro·vide, wide·ly) in a word's segments. */
export function markMagic (segs, one) {
  for (const part of one ? [segs.flat()] : segs) {
    const last = part.at(-1); const v = part.findLast(x => x.vowel)
    if (!v || !last || last.vowel || !last.mute.endsWith('e')) continue
    last.closed = true
    if (/^[aeiouy]$/.test(v.g) && LONG.includes(v.s) && part.indexOf(v) >= part.length - 3) { v.magic = true; last.magicTail = true }
  }
}

/** The sound of the last letters `g` of chunk i of a word, or null when they are not whole segments. */
export function soundOf (w, i, g) {
  if (!w.chunks[i].text.endsWith(g)) return null
  let left = g.length; let s = ''
  for (const x of [...w.segs[i]].reverse()) { if (!left) break; if (x.g.length > left) return null; left -= x.g.length; s = x.s + s }
  return left ? null : s
}

/** The name a spelling is counted under: i_e for the vowel of "crime", tt for the first t of let·ter. */
export const nameOf = x => x.magic ? x.g + '_e' : x.double ? x.g + x.rest : x.magicTail ? x.g.slice(0, -1) : x.g
const placeOf = x => x.vowel ? (x.stress ? 'S' : 'U') + (x.last ? 'z' : 'm') : x.onset ? (x.first ? '#on' : 'on') + x.front : x.last || x.closed ? 'z' : 'co'

export class Counts {
  constructor () { this.any = new Map(); this.here = new Map(); this.next = new Map(); this.chunk = new Map() }
  static bump (m, k, g, w) { if (!m.has(k)) m.set(k, new Map()); const x = m.get(k); if (!x.has(g)) x.set(g, []); x.get(g).push(w) }
  add (word, chunks, ipas, segs) {
    const flat = segs.flat()
    flat.forEach((x, i) => {
      if (x.echo || !x.s) return
      const g = nameOf(x)
      Counts.bump(this.any, x.s, g, word); Counts.bump(this.here, x.s + placeOf(x), g, word)
      Counts.bump(this.next, x.s + '>' + kind(word[x.at + x.g.length] || '#'), g, word)
      Counts.bump(this.next, x.s + '<' + (x.at ? kind(word[x.at - 1]) : '#'), g, word)
    })
    chunks.forEach((c, i) => Counts.bump(this.chunk, ipas[i], c.text, word))
  }

  /** P(spelling | sound), looked at in this place of a word first. */
  p (x, g = nameOf(x)) {
    const size = m => m ? [...m.values()].reduce((n, a) => n + a.length, 0) : 0
    const any = this.any.get(x.s); const here = this.here.get(x.s + placeOf(x))
    const wide = ((any?.get(g)?.length || 0) + 0.2) / (size(any) + 0.2 * ((any?.size || 0) + 1))
    return ((here?.get(g)?.length || 0) + 2 * wide) / (size(here) + 2)
  }

  /** Bits of surprise in one segment, and in a whole chunk (a chunk met often as a whole — tion, ment — is no surprise). */
  bits (x) { return x.echo || !x.s ? 0 : -Math.log2(this.p(x)) * (!x.vowel && PLAIN.test(x.g) ? 0.3 : 1) }
  chunkBits (text, ipa, segs) {
    const parts = segs.reduce((n, x) => n + this.bits(x), 0)
    const all = this.chunk.get(ipa); const others = [...all.values()].reduce((n, a) => n + a.length, 0) - 1
    return others < 5 ? parts : Math.min(parts, -Math.log2((all.get(text).length - 1 + 0.5) / (others + 1)))
  }
}
export const kind = ch => ch === '#' ? '#' : 'eiy'.includes(ch) ? 'e' : 'aou'.includes(ch) ? 'a' : ch === 'r' ? 'r' : ch === 'l' ? 'l' : 'c'
