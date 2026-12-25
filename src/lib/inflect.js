/**
 * How a word's forms are written (v9). Pure.
 *
 * What is typed on the top rung is the form its sentence needs, and there the right word in the right form is often
 * written by the wrong rule: stoped, studyed, begined. Such a miss is answered by that rule ("p 要寫兩次，再加 -ed"),
 * not by how the word sounds (lib/followup.js).
 */
const lc = s => String(s || '').toLowerCase()

/** One vowel letter and one consonant at the end: the last is doubled, or the learner thinks it is (stop, begin, offer). */
const SHORT_END = /(^|[^aeiou])[aeiou][bdfgklmnprstvz]$/

/** The rule by which `form` comes from `head`: [name, ending, the letters of head that stay]. */
function ruleOf (head, form) {
  const last = head.at(-1); const cut = n => head.slice(0, -n)
  for (const end of ['ed', 'ing', 'er', 'est']) if (!/[aeiouwxy]$/.test(head) && form === head + last + end) return ['double', end, head]
  if (last === 'e') {
    for (const end of ['d', 'r', 'st']) if (form === head + end) return ['e', end, cut(1)]
    if (head.endsWith('ie') && form === cut(2) + 'ying') return ['ie', 'ing', cut(2)]
    if (form === cut(1) + 'ing') return ['drop', 'ing', cut(1)]
  }
  if (/[^aeiou]y$/.test(head)) for (const end of ['ed', 'es', 'er', 'est']) if (form === cut(1) + 'i' + end) return ['y', end, cut(1)]
  if (/fe?$/.test(head) && form === head.replace(/fe?$/, 'ves')) return ['f', 'es', head.replace(/fe?$/, '')]
  if (form === head + 'es') return ['es', 'es', head]
  for (const end of ['ed', 'ing', 's', 'er', 'est']) if (form === head + end) return [/[aeiou]y$/.test(head) || (last === 'y' && end === 'ing') ? 'stay' : 'plain', end, head]
  return ['own', '', '']
}

/** The past or plural this word would have by rule: begined, foots. */
function regular (head, noun) {
  if (noun) return [head + 's']
  if (head.endsWith('e')) return [head + 'd']
  return SHORT_END.test(head) ? [head + head.at(-1) + 'ed', head + 'ed'] : [head + 'ed']
}

/**
 * @param {string} pos  of the word in its sentence: only a form of its own (feet, began) is looked at by it
 * @returns {{ rule:string, end:string, base:string, line:(given:string) => string, slips:string[], tempting:boolean }|null}
 *   `line`: how it is written, for whoever wrote `given` · `slips`: what is written instead, the likeliest first ·
 *   `base`: the letters of the word that stay as they are · `tempting`: the first slip is a likely one. Null: it is
 *   the word itself.
 */
export function inflection (head, form, pos = '') {
  const h = lc(head); const f = lc(form)
  if (!h || !f || h === f) return null
  const [rule, end, base] = ruleOf(h, f)
  const last = h.at(-1)
  const line = {
    double: () => `${last} 要寫兩次，再加 -${end}`,
    e: () => `字尾有 e 了，只加 -${end}`,
    ie: () => 'ie 改成 y，再加 -ing',
    drop: () => '去掉字尾的 e，再加 -ing',
    y: () => `y 改成 i，再加 -${end}`,
    f: () => (last === 'f' ? 'f 改成 v，再加 -es' : 'fe 改成 ve，再加 -s'),
    es: () => { const s = h.match(/(?:ch|sh|[sxz])$/)?.[0]; return s ? `字尾是 ${s}，要加 -es` : `${h} 要加 -es` },
    stay: () => (end === 'ing' ? 'y 不變，直接加 -ing' : `${h.at(-2)} 後面的 y 不變，直接加 -${end}`),
    plain: given => (given.startsWith(h + last) ? `${last} 只寫一次，直接加 -${end}` : `${h} 直接加 -${end}`),
    own: () => `不規則變化：${h} → ${f}`
  }[rule]
  const slips = {
    double: () => [h + end],
    e: () => (/[aeiou]e$/.test(h) ? [h + 'e' + end] : [h + 'e' + end, base + end]),
    ie: () => [h + end],
    drop: () => [h + end],
    y: () => [h + (end === 'es' ? 's' : end)],
    f: () => [h + 's'],
    es: () => [h + 's'],
    stay: () => [h.slice(0, -1) + ({ s: 'ies', ing: 'ing' }[end] || 'i' + end)],
    plain: () => (end === 's' ? [h + 'es'] : SHORT_END.test(h) ? [h + last + end] : [h + (end === 'ed' ? 'd' : last + end)]),
    own: () => regular(h, pos === 'n')
  }[rule]().filter(s => s !== f)
  // (nobody writes askked: worth a question are offered and months)
  const tempting = rule !== 'plain' || (end === 's' ? h.endsWith('th') : SHORT_END.test(h))
  return { rule, end, base, line: given => line(lc(given)), slips, tempting }
}

/** The right word and the right form, written by the wrong rule? */
export const misspelt = (head, form, given, pos = '') => !!inflection(head, form, pos)?.slips.includes(lc(given))

/** The rule to be told to whoever wrote `given`; null when it is the word itself that is wrong (recieved), not its ending. */
export function missedRule (head, form, given, pos = '') {
  const f = inflection(head, form, pos)
  return f && (f.rule === 'own' || lc(given).startsWith(f.base) || f.slips.includes(lc(given))) ? f : null
}

/**
 * The forms that stand in many a sentence as well as the word itself: the plural of a noun (reduce the cost, the costs),
 * the past of a verb (They own three shops, owned). Not what the word's list has besides: known, longer, parting.
 */
export function otherForms (word, pos) {
  const h = lc(word.headword); const all = (word.family || []).map(lc).filter(f => f !== h)
  if (pos === 'n') {
    const many = all.filter(f => /s$/.test(ruleOf(h, f)[1]) || /(children|men|feet|teeth|mice|criteria|phenomena|[aey]ses)$/.test(f))
    // (mans and foots are verbs)
    const real = many.some(f => ['own', 'y', 'f'].includes(ruleOf(h, f)[0])) ? many.filter(f => f !== h + 's') : many
    return [...new Set(real.flatMap(f => [f, ...spellings(word, f)]))]
  }
  if (pos !== 'v') return []
  const past = all.filter(f => !/(s|ing|er|est|n|rne|na|ta)$/.test(f) || /^(ran|began|spun)$/.test(f)); const other = spellings(word, h)
  const own = past.filter(f => ruleOf(h, f)[0] === 'own' && !other.includes(f))
  // of its own the first: sang, not sung (known and given have gone by their n)
  return [...past.filter(f => !own.includes(f) && !other.includes(f)), ...own.slice(0, 1)]
}

/** A word as Americans write it. (Only to compare forms of one word: "practise" is left as it is.) */
const american = w => w.replace(/our/g, 'or').replace(/ll/g, 'l').replace(/tre(?=s?$)/, 'ter').replace(/([iy])s(?=(?:e|ed|es|er|ers|ing|ations?)$)/, '$1z')
  .replace(/ogue/, 'og').replace(/mme(?=s?$)/, 'm').replace(/grey/, 'gray').replace(/ence(?=s?$)/, 'ense')

/** The other accepted spelling of a form, by the word's own list: cancelled for canceled, organised, theatres. */
export function spellings (word, form) {
  const f = lc(form)
  return [...new Set([word?.headword, ...(word?.family || [])].map(lc))].filter(x => x && x !== f && american(x) === american(f))
}
