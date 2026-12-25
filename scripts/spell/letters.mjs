/**
 * Which letters make which sound — the letter side of scripts/build-spell.mjs.
 *
 * A word is laid out against the phonemes of its own recording (Kokoro's
 * notation, one character a sound) by the cheapest path through a table of
 * English letter–sound pairs. The table is the whole knowledge here: a pair's
 * number is how odd it is (0 ordinary … 5 only as a last resort).
 */

/** sound → spellings. A=eɪ I=aɪ O=oʊ W=aʊ Y=ɔɪ ʧ=tʃ ʤ=dʒ ɹ=r; vowel + r and syllabic l are joined later (chunks.mjs). */
const TABLE = {
  æ: 'a al:1 au:2 ai:3',
  ɑ: 'o a ea:2 al:1 ow:3 e:4 au:3 oh:3 ou:4',
  A: 'a ai ay ei:1 ey:1 ea:1 eigh:1 aigh:1 e:3 et:4 ae:3 au:4',
  I: 'i y igh ie:1 eigh:1 ye:1 uy:1 ai:2 ei:2 eye:1 is:3 oi:3 ey:3',
  O: 'o oa ow oe:1 ough:1 ou:1 ew:2 oh:1 eau:2 au:3 ol:2 oo:3',
  W: 'ou ow ough:1 au:3',
  Y: 'oi oy uoy:3',
  Yj: 'oy:1',
  i: 'e ee ea y ie:1 ei:1 ey:1 i:1 eo:3 ay:4 ae:3',
  iə: 'ea:2',
  ɪ: 'i y:1 e:1 a:2 ui:1 u:3 ie:2 ai:2 ee:1 o:3 ei:1 ia:2 ea:1 eo:3',
  u: 'oo u ou:1 ew:1 ue:1 ui:1 o:1 oe:2 ough:1 ieu:2 eu:2 ewe:3 wo:4',
  ʊ: 'oo u ou:1 o:3 oul:1 eu:3',
  ʌ: 'u o:1 ou:1 oo:2 oe:2 a:2 au:4',
  ɔ: 'o a:1 aw au ough:1 augh:1 oa:1 al:1 ou:1 oo:1 awe:3 eo:4 owa:3',
  ɛ: 'e ea:1 a:1 ai:1 ay:2 ie:2 u:3 ei:1 eo:3 ae:2 ue:3',
  ɛə: 'eah:2',
  ɜ: 'e i u o:1 ea:1 ou:1 y:2 olo:4 eu:4',
  ə: 'a e i o u ou:1 ai:1 ia:2 io:3 eo:3 y:2 ie:3 oi:3 au:2 ei:2 ea:2 ui:2 oa:3 ough:3 hi:3 ua:3 ue:3 ure:4',
  əw: 'u',
  jəw: 'u',
  wə: 'o:1',
  əɹ: 're:1 r:3 er ar or ir ur our:1 ro:4',
  əl: 'le l:3 el al il ol ul:1 yl:2',
  əm: 'm:2',
  ən: 'n:4 en on an in ain:1 ion:3 eign:2',
  jə: 'u eu:2 ia:3 io:3',
  ju: 'u ew:1 ue:1 eu:1 eau:2 iew:1 ui:3',
  jʊ: 'u eu:1',
  wʌ: 'o:1',
  p: 'p pp ph:4',
  b: 'b bb bu:2 pb:3',
  t: 't tt th:3 pt:2 bt:1 ct:3 tw:3 ed:2 cht:3',
  d: 'd dd ed:2 ld:3',
  k: 'c k ck ch:1 cc:1 q:1 que:1 cu:3 lk:3 kh:2 cq:1 cch:2 x:3',
  ɡ: 'g gg gu:1 gh:1 gue:1 x:4',
  f: 'f ff ph gh:1',
  v: 'v f:2 ph:3 lv:3',
  θ: 'th',
  ð: 'th the:3',
  s: 's ss c sc:1 st:1 ps:2 sw:2 z:3 cs:3 ts:4 sth:4',
  z: 's z zz ss:1 x:2 cz:4 si:4',
  ʃ: 'sh ti ci s:1 ss:1 ssi:1 si:1 ch:1 ce:2 sci:1 sch:2 xi:4 t:3 c:3',
  ʒ: 's:1 si ge:1 g:1 z:1 ti:2',
  ʧ: 'ch tch t:1 ti:1 te:2 ci:1',
  ʤ: 'j g dge ge:1 dg:1 d:1 gg:2 dj:1 gi:1 di:2',
  h: 'h wh:1',
  m: 'm mm mb:1 mn:1 lm:3 gm:2',
  n: 'n nn kn:1 gn:1 pn:2 mn:3 nd:3 dn:3',
  ŋ: 'n ng ngue:1 nd:3',
  l: 'l ll sl:2 ln:4',
  ɹ: 'r rr wr:1 rh:1 re:4 rt:3 rrh:3',
  j: 'y i:1',
  w: 'w wh u',
  hw: 'wh',
  ks: 'x xc:1 cc:1 xh:2',
  ɡz: 'x xh:1',
  kʃ: 'x:1 xi:1',
  ts: 'z:2 zz:1'
}
const SPELLINGS = new Map(Object.entries(TABLE).map(([p, s]) => [p, s.split(' ').map(x => { const [g, c] = x.split(':'); return [g, Number(c || 0)] })]))

export const VOWELS = 'æɑAIOWYiɪuʊʌɔɛɜə'
export const isV = p => [...p].some(c => VOWELS.includes(c))

/** What a silent letter costs. A final e after a consonant is the ordinary case. */
const SILENT = { e: 2, h: 3, t: 4, d: 4, p: 4, b: 4, g: 4, k: 4, l: 4, s: 4, w: 3.5, u: 4, n: 5, c: 4, r: 5, i: 5, o: 4.5, a: 5 }

/**
 * Kokoro's string → its sounds, stress marks handed to the sound they stand
 * before: [{ p, raw, st }]. One entry a character, so entry n is also the n-th
 * edge the sound script measured.
 */
export function soundsOf (raw) {
  const out = []
  let st = 0
  for (const c of raw) {
    if (c === 'ˈ' || c === 'ˌ') { if (!st || c === 'ˈ') st = c === 'ˈ' ? 1 : 2; continue }
    if (c === '.' || c === ' ' || c === ',') break
    out.push({ p: c === 'T' ? 't' : c === 'ᵊ' ? 'ə' : c === 'ᵻ' ? 'ɪ' : c, raw: c, st })
    st = 0
  }
  return out
}

/**
 * The cheapest layout of `word` over `sounds`: [{ g, p, from, n }] — the
 * letters, the sounds they make ('' when silent) and which sounds those are.
 */
export function layout (word, sounds) {
  const n = word.length; const m = sounds.length
  const best = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null))
  best[0][0] = { c: 0 }
  const relax = (i, j, c, at, g, p) => { if (!best[i][j] || c < best[i][j].c - 1e-9) best[i][j] = { c, at, g, p } }
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const b = best[i][j]
      if (!b) continue
      if (i < n) {
        const ch = word[i]
        const c = ch === 'e' && i > 0 && !'aeiou'.includes(word[i - 1]) ? (i === n - 1 ? 0.3 : 1.2) : SILENT[ch] ?? 6
        relax(i + 1, j, b.c + c, [i, j], ch, '')
      }
      for (let len = 1; len <= 3 && j + len <= m; len++) {
        const p = sounds.slice(j, j + len).map(x => x.p).join('')
        // a syllabic l, r, n or m: only where no vowel follows it (be·lieve is not bel·ieve)
        if (/^ə[lɹnm]$/.test(p) && j + len < m && isV(sounds[j + len].p)) continue
        for (const [g, c] of SPELLINGS.get(p) || []) if (word.startsWith(g, i)) relax(i + g.length, j + len, b.c + c * 0.9 + 0.35, [i, j], g, p)
      }
      if (i < n && j < m) relax(i + 1, j + 1, b.c + 9, [i, j], word[i], sounds[j].p)
      if (j < m) relax(i, j + 1, b.c + 9, [i, j], '', sounds[j].p)
    }
  }
  const out = []
  let at = [n, m]
  while (at[0] || at[1]) { const b = best[at[0]][at[1]]; out.push({ g: b.g, p: b.p, from: b.at[1], n: at[1] - b.at[1] }); at = b.at }
  return { units: out.reverse(), cost: best[n][m].c }
}

/* ---------- the dictionary's symbols ---------- */

/** The seed IPA in the same one-character notation: [{ p, st, long }]. */
export function seedSounds (ipa) {
  let s = ipa.replace(/^\/|\/$/g, '').split(/[,;]/)[0].replace(/[.\s‿()\u0300-\u036f]/g, '')
  for (const [a, b] of [['eɪ', 'A'], ['aɪ', 'I'], ['oʊ', 'O'], ['əʊ', 'O'], ['aʊ', 'W'], ['ɔɪ', 'Y'], ['tʃ', 'ʧ'], ['dʒ', 'ʤ'], ['ɝ', 'ɜr'], ['ɚ', 'ər'], ['r', 'ɹ'], ['g', 'ɡ'], ['e', 'ɛ'], ['ɒ', 'ɑ'], ['a', 'ɑ']]) s = s.split(a).join(b)
  const out = []; let st = 0
  for (const c of s) {
    if (c === 'ː') { if (out.length) out.at(-1).long = true; continue }
    if (c === 'ˈ' || c === 'ˌ') { st = c === 'ˈ' ? 1 : 2; continue }
    const v = isV(c)
    out.push({ p: c, st: v ? st : 0 })
    if (v) st = 0
  }
  return out
}

const WEAK = 'əɪiʊuɛæʌɑO'
const apart = (a, b) => a === b ? 0
  : 'ɑɔ'.includes(a) && 'ɑɔ'.includes(b) ? 0.15
    : 'əʌɜ'.includes(a) && 'əʌɜ'.includes(b) ? 0.1
      : WEAK.includes(a) && WEAK.includes(b) ? 0.5
        : isV(a) && isV(b) ? 1 : isV(a) !== isV(b) ? 3 : 1.2

/** The recording's sounds beside the dictionary's: for each sound of the recording, the dictionary's or null. */
export function beside (rec, dict) {
  const n = rec.length; const m = dict.length
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity)); const back = new Map()
  d[0][0] = 0
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const go = (a, b, c) => { if (d[i][j] + c < d[a][b]) { d[a][b] = d[i][j] + c; back.set(a * 100 + b, [i, j]) } }
      if (i < n && j < m) go(i + 1, j + 1, apart(rec[i].p, dict[j].p) + ((rec[i].st === 1) !== (dict[j].st === 1) ? 0.4 : 0))
      if (i < n) go(i + 1, j, rec[i].p === 'ə' ? 0.6 : 1.3)
      if (j < m) go(i, j + 1, dict[j].p === 'ə' ? 0.6 : 1.3)
    }
  }
  const out = new Array(n).fill(null)
  let at = [n, m]
  while (at[0] || at[1]) { const p = back.get(at[0] * 100 + at[1]); if (at[0] > p[0] && at[1] > p[1]) out[p[0]] = dict[p[1]]; at = p }
  return out
}

const PRINT = { A: 'eɪ', I: 'aɪ', O: 'oʊ', W: 'aʊ', Y: 'ɔɪ', ɛ: 'e', ɹ: 'r', ʤ: 'dʒ', ʧ: 'tʃ', ɑ: 'ɑː', ɔ: 'ɔː', ɜ: 'ɜː' }

/**
 * How each sound is printed: the recording's sound in the dictionary's most
 * common style (iː, ɔːr, ər, tʃ). Where the two differ only the way American
 * speakers do — a weak vowel written ɪ or ə, carry with ær or er, attention
 * with ʃ or tʃ — the dictionary's symbol is kept, because the word's own IPA
 * stands beside the chunk on the card.
 */
export function printed (rec, dict) {
  const other = beside(rec, dict)
  const many = rec.filter(x => isV(x.p)).length > 1
  return rec.map((x, i) => {
    const d = other[i]; const before = rec[i - 1]?.p; const after = rec[i + 1]?.p
    let p = x.p
    if (x.glide) return p === 'w' ? '' : 'u'                                 // ac·tu·al: Kokoro says əw
    if (p === 'j' && before === 'Y') return ''                               // em·ploy·er
    if (p === 'h' && after === 'w') return ''                                // some·where
    if (p === 'ə' && before === 'i' && rec[i - 1].st && !d) return ''        // real, seal
    if (d && d.p !== p) {
      const weak = !x.st && !d.st && ('əɪʌɛ'.includes(p) && 'əɪʌɛ'.includes(d.p) || ['iɪ', 'ɪi', 'ʊu'].includes(p + d.p))
      const merry = p === 'ɛ' && d.p === 'æ' && after === 'ɹ'
      const nch = p === 'ʧ' && d.p === 'ʃ' && before === 'n'
      if (weak || merry || nch) p = d.p
      else if (p === 'ə' && !x.st && before !== 'j' && d.p === 'i') p = 'ɪ'   // e·lect
      else if (p === 'ə' && !x.st && d.p === 'u' && (before === 'j' || after !== 'l')) p = 'u'   // reg·u·late
    }
    if (p === 'i') return x.st || !many || (d?.p === 'i' && d.long) ? 'iː' : 'i'
    if (p === 'u') return x.st || !many || (d?.p === 'u' ? d.long : !after) ? 'uː' : 'u'
    return PRINT[p] || p
  })
}
