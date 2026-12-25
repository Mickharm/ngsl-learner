/**
 * Is what was typed the sentence that was said? Most "wrong" answers that were
 * right differ only by a contraction, a capital letter or a full stop.
 */

const CONTRACTIONS = [
  ["won't", 'will not'], ["can't", 'cannot'], ["shan't", 'shall not'],
  ["n't", ' not'],
  ["'ll", ' will'], ["'re", ' are'], ["'ve", ' have'], ["'d", ' would'],
  ["'m", ' am'],
  ["it's", 'it is'], ["that's", 'that is'], ["there's", 'there is'],
  ["he's", 'he is'], ["she's", 'she is'], ["what's", 'what is'],
  ["who's", 'who is'], ["let's", 'let us']
]

/** Curly quotes and full-width punctuation reach us from phone keyboards. */
function unifyPunctuation (s) {
  return s
    .replace(/[‘’ʼ＇]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[，]/g, ',')
    .replace(/[．。]/g, '.')
    .replace(/[？]/g, '?')
    .replace(/[！]/g, '!')
}

export function normalizeAnswer (input) {
  let s = unifyPunctuation(String(input || '')).toLowerCase().trim()
  // Expand contractions before punctuation is stripped, or "'ll" disappears.
  for (const [from, to] of CONTRACTIONS) s = s.split(from).join(to)
  return s
    .replace(/[.,!?;:"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Exact match after normalisation. */
export function matchesAnswer (learner, reference) {
  const a = normalizeAnswer(learner)
  const b = normalizeAnswer(reference)
  return !!a && a === b
}
