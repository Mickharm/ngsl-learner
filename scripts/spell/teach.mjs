/**
 * The hard chunk of a word and the one line that says why it is spelled so —
 * part of scripts/build-spell.mjs.
 *
 * Lines come from rules, their examples from the list itself. One that is not
 * certain is left out: no line is better than a wrong one. lines.txt holds
 * what a teacher would say better.
 */
import fs from 'node:fs'
import { nameOf, soundOf } from './count.mjs'

export const LIMIT = 26

/** word → { chunk, line }, by hand. */
export function readLines (file = new URL('./lines.txt', import.meta.url)) {
  const out = new Map()
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) { const m = l.match(/^([a-z]+) ([a-z]+) (.+)$/); if (m && l[0] !== '#') out.set(m[1], { chunk: m[2], line: m[3] }) }
  return out
}

/** Endings that are learned as one piece: letters → sounds they may have. */
const PIECES = {
  tion: ['ʃən', 'tʃən'], ssion: ['ʃən'], sion: ['ʒən', 'ʃən'], cian: ['ʃən'], cial: ['ʃəl'], tial: ['ʃəl'], cient: ['ʃənt'], cious: ['ʃəs'],
  ture: ['tʃər'], sure: ['ʒər', 'ʃər'], ous: ['əs'], ance: ['əns'], ence: ['əns'], ant: ['ənt'], ent: ['ənt'], age: ['ɪdʒ'], ate: ['ət', 'ɪt'], ite: ['ɪt', 'ət'],
  ice: ['ɪs'], ace: ['əs'], ise: ['ɪs'], ine: ['ɪn', 'iːn', 'ən'], ive: ['ɪv'], ile: ['əl'], ic: ['ɪk'], ire: ['aɪər'], ure: ['jʊr'], ange: ['eɪndʒ'], aste: ['eɪst'],
  ness: ['nəs'], less: ['ləs'], ful: ['fəl'], ment: ['mənt'], ity: ['əti'], ward: ['wərd'], ome: ['ʌm'], tain: ['tən', 'teɪn']
}
/** Of these the letters and the sound lie far apart: worth a look even where they are frequent. */
const FAR = /(?:[tcs]ion|cian|[ct]ial|[ct]ient|cious|[ts]ure|ous|age|ate|ite|ice|ace|ine|ile|[ae]nce)$/
const EASY = ['ity', 'ness', 'less', 'ful', 'ment', 'ic']
/** Letters that say what everyone expects: nothing to explain. */
const PLAIN = { æ: 'a', e: 'e', ɪ: 'i', ʌ: 'u', ɑː: 'o' }
const FIRST = new Set('bdfhjlmnprtvwz'); const KNOWN = new Set(['y|j', 'sh|ʃ', 'ch|tʃ', 'th|θ', 'th|ð', 'ng|ŋ', 'j|dʒ'])
/** Spellings with a letter nobody hears. */
const MUTE = {
  'kn|n': 'k', 'wr|r': 'w', 'mb|m': 'b', 'gn|n': 'g', 'wh|h': 'w', 'sw|s': 'w', 'bt|t': 'b', 'mn|m': 'n', 'ps|s': 'p', 'pt|t': 'p', 'rh|r': 'h', 'gh|ɡ': 'h', 'gu|ɡ': 'u', 'bu|b': 'u',
  'st|s': 't', 'sc|s': 'c', 'cq|k': 'c', 'al|ɔː': 'l', 'al|æ': 'l', 'al|ɑː': 'l', 'oul|ʊ': 'l', 'ui|ɪ': 'u'
}
/** Beginnings of words made from another one (re·port, un·like); each and reach only rhyme. */
const BEFORE = /^(?:a|ab|ac|ad|af|al|an|ap|ar|as|at|be|com|con|cor|de|dis|em|en|ex|for|il|im|in|inter|mis|ob|of|on|out|over|per|pre|pro|re|sub|sup|sur|sus|trans|un|under|up|with)$/

/** A small number that depends on nothing but the letters: the same examples at every build, but not the same ones everywhere. */
const dice = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973 }

export class Teach {
  constructor (words, counts) {
    this.counts = counts; this.words = words; this.lines = readLines()
    this.rank = new Map(words.map((w, i) => [w.h, i])); this.pieces = new Map(); this.units = new Map()
    const put = (m, k, w, tail) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).some(x => x.h === w)) m.get(k).push({ h: w, tail }) }
    for (const w of words) {
      w.chunks.forEach((c, i) => {
        for (const g of Object.keys(PIECES)) { const s = soundOf(w, i, g); if (s && PIECES[g].includes(s)) put(this.pieces, g + '|' + s, w.h, w.h.endsWith(g) ? '$' : '') }
        for (const x of w.segs[i]) if (!x.echo) put(this.units, `${x.magicTail ? x.g : nameOf(x)}|${x.s}`, w.h, this.restOf(w, i, x))
      })
    }
  }

  /** What stands behind segment x: to the end of a one-syllable word, else to the end of its chunk. */
  restOf (w, i, x) { const at = x.at + x.g.length; return w.one ? w.h.slice(at) + '$' : w.chunks[i].text.slice(at - w.chunks[i].at) + (i === w.chunks.length - 1 ? '$' : '') }

  /** The longest well-known ending of chunk i: [letters, sound], or null. */
  pieceOf (w, i) {
    for (const g of Object.keys(PIECES).sort((a, b) => b.length - a.length)) { const s = soundOf(w, i, g); if (s && PIECES[g].includes(s) && this.pieces.get(g + '|' + s).length > 1) return [g, s] }
    return null
  }

  /** → { tricky, why }: the least predictable chunk, or one nearly as hard about which something can be said. */
  of (w) {
    const hand = this.lines.get(w.h)
    if (hand) {
      const i = w.chunks.findIndex(c => c.text === hand.chunk)
      if (i < 0) throw new Error(`lines.txt: ${w.h} has no chunk ${hand.chunk} (${w.chunks.map(c => c.text).join('·')})`)
      return { tricky: i, why: hand.line }
    }
    const last = w.chunks.length - 1
    if (w.h.endsWith('lly') && w.chunks[last].text === 'ly' && this.rank.has(w.h.slice(0, -2)) && w.h.length < 14) return { tricky: last - 1, why: `${w.h.slice(0, -2)}＋ly，有兩個 l` }
    if (w.h.endsWith('ically') && this.rank.has(w.h.slice(0, -4)) && w.h.length < 15) return { tricky: last - 1, why: `${w.h.slice(0, -4)}＋ally，不是 ly` }
    const bits = w.chunks.map((c, i) => this.counts.chunkBits(c.text, w.ipas[i], w.segs[i]) + (w.one && w.segs[i].some(x => x.vowel) ? 1.5 : 0) + (!w.one && FAR.test(c.text) && this.pieceOf(w, i) ? 0.8 : 0))
    const order = bits.map((b, i) => i).sort((a, b) => bits[b] - bits[a])
    for (const i of order) { if (bits[order[0]] - bits[i] > (w.one ? 2 : 4)) break; const why = this.why(w, i); if (why) return { tricky: i, why } }
    return { tricky: w.one ? w.segs.findIndex(s => s.some(x => x.vowel)) : order[0], why: '' }
  }

  /** The same word, or one made from the other (some, someone); not many and any, nor reach and each. */
  kin (a, b) {
    if (a === b) return true
    const [s, l] = a.length < b.length ? [a, b] : [b, a]
    if (l.startsWith(s.slice(0, 4)) && s.length > 2) return true
    if (s.length > 4 && l.includes(s)) return true
    return l.endsWith(s) && (this.rank.has(l.slice(0, -s.length)) || BEFORE.test(l.slice(0, -s.length)))
  }

  /** Well-known words with the same letters for the same sound, best first: common, short, same ending. */
  others (list, w, tail) {
    return list.filter(x => !this.kin(x.h, w.h) && x.h.length <= 9 && x.h !== 'a' && x.h !== 'i')
      .map(x => ({ h: x.h, cost: this.rank.get(x.h) / 700 + Math.max(0, x.h.length - 5) * 0.35 - (tail && x.tail === tail ? 2.4 : 0) + dice(w.h + x.h) * 0.8 })).sort((a, b) => a.cost - b.cost).map(x => x.h)
  }

  /** 「igh 念 /aɪ/，light、right 也是」, with two examples if they fit. */
  family (g, s, list, w, tail) { return this.like(`${g} 念 /${s}/`, this.others(list, w, tail).slice(0, 12)) }

  /** The head of a line, and up to two of the names behind it. */
  like (head, names) {
    const line = n => `${head}，${n.join('、')} 也是`; const fits = n => [...line(n)].length <= LIMIT
    for (const a of names.slice(0, 3)) for (const b of names) if (a !== b && !this.kin(a, b) && names.indexOf(b) > names.indexOf(a) && fits([a, b])) return line([a, b])
    const one = names.find(a => fits([a]))
    return one ? line([one]) : head
  }

  why (w, i) {
    const segs = w.segs[i]; const piece = this.pieceOf(w, i); const end = w.chunks[i].at + w.chunks[i].text.length
    // from the hardest letters on: the first that has something to be said about it
    for (const x of segs.filter(x => !x.echo && x.s).sort((a, b) => this.counts.bits(b) - this.counts.bits(a))) {
      if (piece && !EASY.includes(piece[0]) && x.at >= end - piece[0].length) return this.family(...piece, this.pieces.get(piece.join('|')), w, w.h.endsWith(piece[0]) ? '$' : '')
      const line = this.lineFor(w, i, x)
      if (line) return line
    }
    return ''
  }

  lineFor (w, i, x) {
    const segs = w.segs[i]; const name = nameOf(x); const g = x.magicTail ? x.g : name; const end = x.at + x.g.length
    const next = x.magicTail || /^(ce|ge)$/.test(x.g) ? 'e' : w.h[end] || ''; const lastOne = end === w.h.length
    const list = this.units.get(`${g}|${x.s}`) || []; const names = () => this.others(list, w, this.restOf(w, i, x))
    const weak = y => y.vowel && !y.stress && /^[aeiouy]$/.test(y.g) && /^[əɪ]$/.test(y.s)
    const twice = y => y && y.double && /(.)\1$/.test(nameOf(y))
    if (twice(x)) { const v = segs[segs.indexOf(x) - 1]; return v && weak(v) ? `/${v.s}/ 寫 ${v.g}，${x.g} 要寫兩次` : `${name.at(-1)} 要寫兩次，只念一次` }
    if (weak(x)) { const y = segs[segs.indexOf(x) + 1]; return twice(y) ? `/${x.s}/ 寫 ${x.g}，${y.g} 要寫兩次` : x.s === 'ɪ' && x.g === 'i' ? '' : `/${x.s}/ 在這裡寫 ${x.g}` }
    if (lastOne && /^([lsfdzgtnr])\1$/.test(x.g)) return this.like(`字尾寫兩個 ${x.g[0]}`, names().filter(n => n.endsWith(x.g)))
    if (x.magic) return `${w.h.endsWith('e') && (w.one || i === w.chunks.length - 1) ? '字尾 ' : ''}e 不發音，前面的 ${x.g} 念 /${x.s}/`
    if (x.s.endsWith('v') && x.g.endsWith('ve') && lastOne && !segs.some(y => y.magic)) return '英文字很少以 v 結尾，所以加 e'
    const mute = MUTE[`${g}|${x.s}`]
    if (mute) { const head = `${g} 念 /${x.s}/，${mute} 不發音`; const n = names().find(n => [...`${head}，${n} 也是`].length <= LIMIT); return n ? `${head}，${n} 也是` : head }
    if (x.magicTail && !/^(ce|se|ge|ze)$/.test(x.g)) return ''
    if (name === 'c' && x.s === 's') return `c 在 ${next} 前面念 /s/`
    if (name === 'g' && x.s === 'dʒ' && next && 'eiy'.includes(next)) return `g 在 ${next} 前面念 /dʒ/`
    if ((name === 't' || name === 'd') && next === 'u' && !x.vowel && x.s.length > 1) return `${name} 在 u 前面念 /${x.s}/`
    if (KNOWN.has(`${g}|${x.s}`) || (x.vowel ? PLAIN[x.s] === x.g : x.g.length === 1 && (FIRST.has(x.g) && x.s.length === 1 && x.s !== 'v' || x.s === x.g || 'kzɡŋ'.includes(x.s)))) return ''
    return this.like(`${g} 念 /${x.s}/`, names().slice(0, 12))
  }
}
