/**
 * 單字庫's search: a word by its English, or by its meaning. Pure.
 *
 * English: any form finds its word (went → go), then what begins with the letters typed, then what has them inside.
 * Chinese: the words that first of all mean exactly that (客戶 → customer), then those that mean it too, then those
 * that have it in a longer meaning (潛在客戶).
 * Within each, the most used word first: the order of the list.
 */
const CJK = /[\u3400-\u9fff]/
/** 憤怒的、生氣的 → 憤怒, 生氣: the meanings one by one, as somebody types them; what stands in brackets is no meaning. */
const plain = s => s.replace(/(.)的$/, '$1')
const sensesIn = zh => zh.replace(/[（(][^）)]*[）)]/g, '').split(/[、，；,;/\s]+/).filter(Boolean).map(plain)

/**
 * @param {string} q  what was typed
 * @param {object} o  base: the list ({ id, h }), most used first; meaningsOf(id): [{ zh }]; lookup(text): the id of a form
 * @returns {number[]} ids
 */
export function searchWords (q, { base, meaningsOf, lookup }, limit = 60) {
  const typed = String(q || '').trim().toLowerCase()
  if (!typed) return []
  const heaps = [[], [], []]
  const zh = CJK.test(typed)
  const form = zh ? null : lookup(typed)
  for (const w of base) {
    const at = zh ? byMeaning(meaningsOf(w.id), typed) : bySpelling(w, typed, form)
    if (at >= 0) heaps[at].push(w.id)
  }
  return heaps.flat().slice(0, limit)
}

function bySpelling (w, typed, form) {
  const h = w.h.toLowerCase()
  return w.id === form ? 0 : h.startsWith(typed) ? 1 : h.includes(typed) ? 2 : -1
}

function byMeaning (meanings, typed) {
  const all = (meanings || []).map(m => m.zh || '')
  const at = all.findIndex(z => sensesIn(z).includes(plain(typed)))
  return at === 0 ? 0 : at > 0 ? 1 : all.some(z => z.includes(typed)) ? 2 : -1
}
