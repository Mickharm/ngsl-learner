/**
 * Wrong spellings a learner might really write — part of scripts/build-spell.mjs.
 *
 * Three sources: another spelling of the same sound (igh → ie, tion → sion),
 * neighbours in the wrong order (oar → ora), and, where a chunk has little to
 * get wrong, a sound that is easily confused (l and r, th and s).
 */
import fs from 'node:fs'
import { nameOf, kind, soundOf } from './count.mjs'

/** word|chunk → wrong spellings to offer first, by hand. */
export function readWrongs (file = new URL('./wrongs.txt', import.meta.url)) {
  const out = new Map()
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) { const [h, c, ...w] = l.split(' '); if (/^[a-z]+$/.test(h) && w.length) out.set(h + '|' + c, w) }
  return out
}

/** Endings that sound alike: the sound → its spellings, the likeliest first. */
const ENDS = {
  ʃən: 'tion sion ssion cian', ʒən: 'sion tion ssion', tʃən: 'tion tian chen', əns: 'ence ance ense', ns: 'nce nse', ənt: 'ent ant', ʃəl: 'cial tial shal', ʃənt: 'cient tient tiant', əs: 'ous us ess', dʒəs: 'gious geous jous',
  tʃər: 'ture cher tur', ʒər: 'sure ture sher', ʃər: 'ssure sher sure', ɪdʒ: 'age ige idge', ət: 'ate it et', ɪt: 'it ite et', ɪs: 'ice iss is ise', ɪn: 'in ine en', iːn: 'ine een ean', ɪv: 'ive if eve', ɪk: 'ic ick ik',
  əl: 'al le el il', ər: 'er or ar', ən: 'en on an in', fəl: 'ful full fle', mənt: 'ment mant', aɪər: 'ire ier iar', aɪz: 'ize ise yze', ɔːr: 'or ore our oar', ʌm: 'ome um', li: 'ly ley li', kəl: 'cal cle kel', bəl: 'ble bal bel', təl: 'tle tal tel', səl: 'sel cel sle'
}
/** What Chinese speakers mix up when a sound itself is unclear. */
const NEAR = {
  l: 'r n w', r: 'l w', n: 'm ng', m: 'n b w', ŋ: 'n', θ: 's t f', ð: 'd z', v: 'b f', b: 'd p v', p: 'b ph', d: 't b', t: 'd th', k: 'g', ɡ: 'k', s: 'th z', z: 's ts', ʃ: 'ch s', tʃ: 'sh', dʒ: 'ch g', f: 'v th', w: 'v u', h: 'wh gh f', j: 'i j',
  kw: 'cw kw gw', ks: 'cs ks', ɡz: 'gs cs',
  iː: 'i', ɪ: 'e ee', e: 'a i', æ: 'e u', ʌ: 'a o', ɑː: 'a u', ɔː: 'o u', ʊ: 'o', uː: 'u ou', eɪ: 'ei e', aɪ: 'ai ie', oʊ: 'ou aw', aʊ: 'ao', ɔɪ: 'oe', juː: 'yu ew eu', ju: 'yu eu o', jʊ: 'yu eu o', jə: 'yu eu o', u: 'o w oo', ə: 'a e i o u', i: 'e i',
  ər: 'er or ar', əl: 'le el al', ən: 'en on an', ɑːr: 'er', ɔːr: 'ar', ɜːr: 'ar', er: 'ear ir', ɪr: 'ir', ʊr: 'or', aɪər: 'iar'
}

/** Never on a screen, as a chunk or as the word it makes. */
const RUDE = new Set('ass arse shit shat crap fuk fuck fuc cunt cum cock dick tit tits piss pis poo wank slut slag whore hoe hor fag nig nigg homo rape sex sexe anal anus porn boob bum butt damn dam dyke gook jap chink negro nazi puss pussy pus prick pube puke turd twat vag wop spic coon'.split(' '))
/** Fine as a headword or a chunk of one, not as a wrong option. */
export const rude = s => RUDE.has(s)

const VOWEL = /[aeiouy]/; const HEAD = /^[^aeiouy]*/; const TAIL = /[^aeiouy]*e?$/

export class Wrongs {
  constructor (words, counts, lexicon, variants = new Map()) {
    this.variants = variants
    this.counts = counts; this.lexicon = lexicon; this.hand = readWrongs(); this.pairs = new Set()
    this.tri = new Map()
    for (const w of words) { const s = `^${w.h}$`; for (let i = 0; i + 2 < s.length; i++) { const t = s.slice(i, i + 3); this.tri.set(t, (this.tri.get(t) || 0) + 1) } }
    // which letter stands behind a long spelling (igh before t, l or nothing: never wighs)
    for (const w of words) for (const x of w.segs.flat()) this.pairs.add(nameOf(x) + '>' + (w.h[x.at + x.g.length] || '#'))
    // the consonants a chunk can begin and end with (tr, nth; never cn or nte)
    this.edges = new Set(words.flatMap(w => { const v = w.chunks.findIndex(c => c.vowel >= 0); return w.chunks.flatMap((c, i) => [!w.one || i <= v ? HEAD.exec(c.text)[0] + '-' : '', !w.one || i >= v ? '-' + TAIL.exec(c.text)[0] : '']) }))
  }

  /** Can English begin and end a chunk like this? What the right spelling has is fine too. */
  fits (text, right) { return [[HEAD, '', '-'], [TAIL, '-', '']].every(([re, a, b]) => { const x = re.exec(text)[0]; return x === re.exec(right)[0] || this.edges.has(a + x + b) }) }

  /** Sounds of a spelling in the dictionaries, without stress. */
  say (w) { return (this.lexicon[w] || []).map(p => p.replace(/[ˈˌːˑ]/g, '').replace(/ᵊ/g, 'ə').replace(/ᵻ/g, 'ɪ').replace(/T/g, 't')) }

  /** A real word that sounds the same (son for sun), or the same word spelled the other way (grey, colour). */
  same (word, whole) { const a = this.say(word); return whole === word || whole === this.variants.get(word) || this.say(whole).some(p => a.includes(p)) }

  /** How usual the letters look: the rarest three in a row, 0 = never seen in the list. */
  looks (whole) { const s = `^${whole}$`; let least = Infinity; for (let i = 0; i + 2 < s.length; i++) least = Math.min(least, this.tri.get(s.slice(i, i + 3)) || 0); return least }

  /** The chunk's text when segment k is spelled g2, or null where that cannot be written. */
  write (segs, k, g2, lastChunk, one) {
    const x = segs[k]; const texts = segs.map(y => y.g); const tail = segs.at(-1)
    if (x.echo) return null
    if (/^[eiy]/.test(g2) && !/^[eiy]/.test(x.g) && /c$/.test(segs[k - 1]?.g) && /k$/.test(segs[k - 1].s)) return null      // cate → ceit: no longer a k
    if (x.double) {                                                    // let·ter → le·ter
      if (g2 !== nameOf(x).slice(0, -1)) return null
      texts[k] = x.g.slice(0, -1); return texts.join('')
    }
    if (x.magic && g2.endsWith('_e')) { texts[k] = g2[0]; return texts.join('') }
    if (g2.endsWith('_e')) {
      if (one || !lastChunk || k !== segs.length - 2 || tail.mute || tail.g.length > 1) return null
      texts[k] = g2[0]; return texts.join('') + 'e'
    }
    texts[k] = g2
    if (x.magic && !one) texts[segs.length - 1] = tail.g.replace(/e$/, '')
    if (x.magicTail) texts[k] = g2 + 'e'
    if (!x.vowel && !lastChunk && !one && /.e$/.test(texts[k]) && !/e$/.test(x.g)) return null       // dice·cover
    return texts.join('')
  }

  /** Every candidate for chunk i with a score: [{ text, score, how: 'same' | 'swap' | 'near' }]. */
  candidates (w, i) {
    const { counts } = this; const segs = w.segs[i]; const right = w.chunks[i].text; const out = new Map()
    const before = w.chunks.slice(0, i).map(c => c.text).join(''); const after = w.chunks.slice(i + 1).map(c => c.text).join('')
    const put = (text, score, how) => {
      if (!text || text === right || !/^[a-z]+$/.test(text) || text.length > right.length + 3) return
      if (VOWEL.test(right) ? !this.fits(text, right) : /[^e]e$/.test(text) && !this.edges.has('-' + text)) return
      const whole = before + text + after
      if (w.chunks.some(c => c.text === text) || rude(text) || rude(whole) || this.same(w.h, whole)) return
      if (/^([^eo])\1/.test(whole) || /(.)\1\1/.test(whole) || text === 'the' || (/([aiuhjkvwxy])\1/.test(whole) && !/([aiuhjkvwxy])\1/.test(w.h))) return
      if (!/([^aeiou])\1[^aeiouylr]/.test(w.h) && /([^aeiou])\1[^aeiouylr]/.test(whole)) return              // friennd
      if (!out.has(text) || out.get(text).score < score) out.set(text, { text, score, how })
    }
    // the same sound, spelled as the list spells it elsewhere, in a place where that is possible
    segs.forEach((x, k) => {
      const own = nameOf(x)
      if (x.echo || !x.s) return
      const all = new Set(counts.any.get(x.s).keys()); const start = x.at
      const base = Math.log2(counts.p(x))
      for (const g2 of all) {
        if (g2 === own || (x.magicTail && g2.endsWith('e'))) continue
        const text = this.write(segs, k, g2, i === w.chunks.length - 1, w.one)
        if (!text) continue
        const whole = before + text + after; const magic = g2.endsWith('_e')
        const nextAt = magic ? start + 1 : start + g2.length
        if (g2.length > 2 && !magic && !this.pairs.has(g2 + '>' + (whole[nextAt] || '#'))) continue
        const seen = (side, ch) => (counts.next.get(x.s + side + (ch ? kind(ch) : '#'))?.get(g2)?.length || 0)
        if (!x.double && !x.magicTail && (!seen('>', whole[nextAt]) || !seen('<', whole[start - 1]))) continue
        const p = counts.p(x, g2)
        put(text, Math.log2(p) - 0.35 * base - (x.onset && !VOWEL.test(x.g) ? 0.8 : 0) + (this.looks(whole) ? 0 : -1.5), 'same')
      }
      if (x.magicTail && w.one) put(x.g.replace(/e$/, ''), -1.2, 'same')
      if (!x.vowel && x.mute === 'e' && !x.magicTail) put(right.replace(/e$/, ''), -2.2, 'same')
    })
    // an ending as a whole: tion for sion, ance for ence; and what is left without the c nobody hears (ex·cept: exept)
    for (const [sound, list] of Object.entries(ENDS)) for (const [r, g] of list.split(' ').entries()) {
      if (soundOf(w, i, g) !== sound) continue
      for (const [k, g2] of list.split(' ').entries()) if (k !== r && (i === w.chunks.length - 1 || !/e$/.test(g2) || /e$/.test(g))) put(right.slice(0, right.length - g.length) + g2, -0.2 - k * 0.4, 'same')
    }
    if (segs[0]?.echo && w.h[segs[0].at - 1] === 'x') put(right.slice(1), -1, 'same')
    // igh: nit, niet
    for (const x of segs) if (x.g === 'igh') { const t = g2 => right.slice(0, x.at - w.chunks[i].at) + g2 + right.slice(x.at - w.chunks[i].at + 3); put(t('i'), -0.8, 'same'); put(t('ie'), -1.8, 'same'); put(t('ihg'), -1, 'swap') }
    // two neighbours changed places
    for (let k = 0; k + 1 < right.length; k++) {
      const [a, b] = [right[k], right[k + 1]]
      if (a === b) continue
      const text = right.slice(0, k) + b + a + right.slice(k + 2); const whole = before + text + after; const at = before.length + k
      const x = segs.find(x => at >= x.at && at < x.at + x.g.length); const y = segs.find(x => at + 1 >= x.at && at + 1 < x.at + x.g.length)
      const inside = x && x === y; const vowels = VOWEL.test(a) + VOWEL.test(b); const looks = this.looks(whole)
      if (at === 0 && vowels < 2) continue                              // nobody gets the first letter of a word wrong
      if (!vowels) {                                                    // two consonants: only round a letter nobody hears (ni·g·ht, an·sw·er, ju·dg·e)
        if (!/gh|ht|sw|gn|mb|bt|dg/.test(a + b) || (inside && x.first)) continue
      } else if (!looks && !(inside && x.vowel) && vowels < 2) continue // one vowel: it must still look like English
      let score = -2.4 + (inside && x.vowel ? 0.8 : 0) + Math.min(1, Math.log2(1 + looks) / 4)
      score -= 0.25 * Math.log2(Math.min(x ? counts.p(x) : 1, y ? counts.p(y) : 1))
      if (inside && x.g.length > 2 && at === x.at) score -= 1.4            // igh → ihg rather than gih
      if (!vowels && !inside) score -= 0.4
      if (vowels === 1) score += (a + b).includes('r') ? 0.4 : /[lwy]/.test(a + b) ? 0 : -4                // er → re often, en → ne hardly
      put(text, score, 'swap')
    }
    // the sound itself is easily taken for another
    segs.forEach((x, k) => {
      const cluster = !VOWEL.test(w.h[x.at - 1] || 'a')                                                       // the l of fl, the r of cr: only for each other
      for (const [r, g2] of (NEAR[x.s] || '').split(' ').filter(Boolean).entries()) {
        if (g2 === x.g || x.double || x.echo || (x.s === 's' && !VOWEL.test(w.h[x.at + x.g.length] || 'a')) || (x.g + g2 === 'eee' && right !== 'e')) continue
        const text = this.write(segs, k, g2, i === w.chunks.length - 1, w.one)
        if (text) put(text, -5.5 - r * 0.4 - (cluster && r && 'lr'.includes(x.s) ? 2 : 0) - (x.first && x.onset ? 0.6 : 0) + (this.looks(before + text + after) ? 0.5 : 0), 'near')
      }
    })
    // still short of two (wr of "write": "rite" is a word): a letter left out
    if (out.size < 2) for (const x of segs) if (x.g.length > 1) for (let k = 0; k < x.g.length; k++) { const at = x.at - w.chunks[i].at + k; put(right.slice(0, at) + right.slice(at + 1), -6, 'near') }
    return [...out.values()].sort((a, b) => b.score - a.score || (a.text < b.text ? -1 : 1))
  }

  /** The best two to four: what is known to be a mistake, then a same sound, a swap, and whatever is best. */
  of (w, i, most = 4) {
    const all = this.candidates(w, i); const pick = [...this.hand.get(w.h + '|' + w.chunks[i].text) || []]
    const take = x => { if (x && !pick.includes(x.text)) pick.push(x.text) }
    if (!pick.length) {
      const [a, b] = [all.find(x => x.how === 'same' && x.score > -7), all.find(x => x.how === 'swap' && x.score > -3.8)]
      for (const x of [a, b].filter(Boolean).sort((a, b) => b.score - a.score)) take(x)
    }
    for (const x of all) if (pick.length < most && (pick.length < 2 || x.score > -6.2)) take(x)
    return pick
  }
}
