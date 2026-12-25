/**
 * v9 — a sentence with gaps, and what an option puts into them. Pure.
 *
 * Shared by components/ui/FollowUp.vue, which shows the sentence and reads it aloud, and scripts/speech-texts.mjs,
 * which lists it for the recordings: a clip is named after its text, so both have to build the very same one.
 *
 *   `___`           a gap; "at / on" fills two of them
 *   `backticks`     the word the question is about
 */

/** The stem in pieces: { t } text · { gap: 0… } · { mark } */
export function stemPieces (stem) {
  let n = 0
  return String(stem || '').split(/(_{2,}|＿+|`[^`]+`)/).filter(Boolean)
    .map(t => (/^[_＿]+$/.test(t) ? { gap: n++ } : t[0] === '`' ? { mark: t.slice(1, -1) } : { t }))
}

/** A full stop that ends a short form, not a sentence: "at 9 a.m. on weekdays". */
const ABBR = /(?:\b[ap]\.m|\b(?:Mr|Mrs|Ms|Dr|St|No))\.\s+["“‘(]*$/

/** What an option puts into gap `i`; a gap that opens a sentence takes a capital. */
export function fillGap (pieces, text, i) {
  const gaps = pieces.filter(p => p.gap != null).length
  const two = String(text).split(/\s*\/\s*/)
  let t = gaps > 1 && two.length === gaps ? two[i] : i ? '' : String(text)
  const at = pieces.findIndex(p => p.gap === i)
  // "12:00 p.m." at the end of a sentence: one full stop, not two
  if (t.endsWith('.') && pieces[at + 1]?.t?.startsWith('.')) t = t.slice(0, -1)
  const before = pieces.slice(0, at).map(p => p.t || p.mark || '').join('')
  const opens = /(^|[.!?]["”’)]?\s+)["“‘(]*$/.test(before) && !ABBR.test(before)
  return opens ? t.charAt(0).toUpperCase() + t.slice(1) : t
}

/** The whole sentence with the option in it. */
export function wholeSentence (stem, text) {
  const pieces = stemPieces(stem)
  return pieces.map(p => (p.gap != null ? fillGap(pieces, text, p.gap) : p.mark || p.t)).join('')
}
