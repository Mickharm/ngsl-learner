/**
 * A word among its own family, in a sentence (v9): which relatives certainly do not fit this gap?
 *
 * "We need a ＿." takes decision, not decide; the words around the gap say so. That is a good question — and an
 * unfair one where English lets two of a family stand in the same place: on the southern coast and on the south
 * coast, to fly directly and to fly direct, a real and a really nice room, for the poor. So a relative is offered
 * only where the sentence shows the part of speech it needs (lib/slot.js) and nothing on record says that the
 * relative can be that as well. When in doubt it is left out: a gap with no relative left is simply not asked.
 *
 * Pure. Used by the 詞性 question of the top rung (lib/tasks.js) and by the example after a mistake of this kind
 * (lib/followup.js); scripts/test-tasks.mjs asks it of every sentence in the dictionary.
 */
import { slotReason, tokens, DET, PREP, BE, LINK, AFTER_N } from './slot.js'
import { normPos } from './forms.js'

const list = s => s.split(' ')
/** Words that are used in a part of speech which neither the family table nor the dictionary's meanings list. */
const ALSO = {
  n: new Set(list('advisory alcoholic basic circular classified comic comparative conditional cooperative creative daily deep defensive ' +
    'dependent drunk editorial electric facial hopeful high ill independent international known medical musical national natural offensive ' +
    'personal possessive practical professional quarterly revolutionary social spiritual tense unknown ' +
    'attack buy construct divide express fail hold initiate know listen read recruit serve shoot sit treat give tend')),
  v: new Set(list('action awake content exam gift image motion package photo proof question reference shot sight title trial weight')),
  adj: new Set(list('base kindly deadly daily friendly lively lonely lovely key fun')),
  adv: new Set(list('bad clear close closed direct easy fair firm free full great heavy high last late light loud low near part quick real rough ' +
    'right second slow strong sure wide wrong deep hard first different ' +
    // "She left the room angry": what somebody is, not how it is done
    'angry calm drunk happy hopeful hopeless homeless lonely nervous sad safe silent quiet unhappy'))
}
/** Only these are followed by an adjective and never by a noun ("more success", "as president"). */
const VERY = new Set(list('very so too quite extremely fairly how'))

/** The part of speech a sentence uses its word in ('' when the dictionary does not say). */
export function posIn (word, s, forms) {
  return normPos(word.meanings?.[s?.m ?? 0]?.pos) || (s?.m ? '' : forms?.posOf?.(word.headword) || '')
}

/**
 * @param {object} word
 * @param {object} s       a sentence cut at the word (wordsrs.js clozeSentences)
 * @param {object} forms   lib/forms.js
 * @param {(headword:string) => object|null} wordOf  the dictionary, by headword
 * @returns {{ pos:string, reason:object, kin:Array<{ w:string, pos:string, id:number|null }> }|null}
 *   null: not a sentence to ask this of. `reason`: slotReason()
 */
export function kinGap (word, s, forms, wordOf) {
  const head = String(word.headword).toLowerCase()
  // the options are written as in the dictionary: the gap must take the word as it is there
  if (!s || !forms || s.answer.toLowerCase() !== head) return null
  const pos = posIn(word, s, forms)
  if (!pos) return null
  const reason = slotReason(s.before, s.after, pos)
  if (!reason.found) return null

  const p1 = tokens(s.before).at(-1) || ''
  const n1 = tokens(s.after)[0] || ''
  const ends = !n1 || /^[.,!?;:]$/.test(n1)
  const senses = h => (wordOf(h)?.meanings || []).map(m => normPos(m.pos))
  const nextIsNoun = !ends && senses(n1).every(p => p === 'n') && senses(n1).length > 0

  const own = new Set([head, ...(word.family || []).map(f => String(f).toLowerCase())])
  const fits = m => {
    if (pos === 'adj' && m.pos === 'n') {
      // "south coast", "the government offices": a noun may stand before a noun; "to feel guilt"
      return VERY.has(p1) || ((BE.has(p1) || (LINK.has(p1) && !/^fe(el|lt)/.test(p1))) && (ends || AFTER_N.has(n1)) && !/\b(it|this|that|it's|that's)\b/i.test(s.before))
    }
    // "a permanently full-time job"
    if (pos === 'adj' && m.pos === 'adv') return ends || AFTER_N.has(n1) || nextIsNoun
    // "the poor", "the unknown"; "the growing of rice"
    if (pos === 'n' && m.pos === 'adj') return p1 !== 'the' && !m.w.endsWith('ing')
    // "a fair large room"; "it tastes nice"; "she has natural curly hair"
    if (pos === 'adv' && m.pos === 'adj') return !DET.has(p1) && !LINK.has(p1) && !PREP.has(p1) && !(/^ha(ve|s|d)$/.test(p1) && !/(ed|en|own)$/.test(n1))
    return true
  }
  const kin = (forms.siblings(head) || []).filter(m => m.pos && m.pos !== pos && !own.has(m.w) && !ALSO[pos].has(m.w) && !senses(m.w).includes(pos) && fits(m))
  return kin.length ? { pos, reason, kin } : null
}
