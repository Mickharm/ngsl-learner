/**
 * What part of speech does a gap in a sentence call for — and how can the
 * learner tell? (v7)
 *
 * "錯了也不知道為什麼、不知道訣竅." For word-form questions there IS a trick,
 * and it is the same four lines every TOEIC Part 5 book opens with: look at
 * the word right before the gap and the word right after it.
 *
 *     a / the / my / of …  ＿＿            → 名詞
 *     to / will / can / don't  ＿＿        → 動詞原形
 *     be / very / a ＿＿ + 名詞            → 形容詞
 *     動詞 … ＿＿ 。 / be ＿＿ + 形容詞     → 副詞
 *
 * This module finds which of those cues the sentence actually contains.
 *
 * It is deliberately one-sided: `slotReason(before, after, pos)` is asked
 * "the answer is a noun — what in this sentence shows it?", never "what
 * should go here?". Guessing a part of speech from two neighbouring words is
 * wrong often enough to teach nonsense ("a _____ trip": adjective? or the
 * noun in business trip?); confirming a known answer against the cues is
 * safe, and when no cue is found it says so with the general rule instead of
 * inventing one.
 *
 * Pure. No dictionary: closed word classes only.
 */
import { POS_ZH } from './forms.js'

const set = s => new Set(s.split(/\s+/))

const DET = set('a an the my your his her its our their this that these those some any no every each another much many few several both all what which whose one two three four five')
const PREP = set('of in on at for to with from by about between into through after before during without against under over across behind near since until among along around toward towards off out up down')
const BE = set("am is are was were be been being isn't aren't wasn't weren't i'm you're we're they're he's she's it's that's there's")
const LINK = set('seem seems seemed look looks looked feel feels felt become becomes became get gets got getting sound sounds sounded stay stays stayed remain remains remained keep keeps kept')
const DEGREE = set('very so too quite really more most less extremely pretty rather fairly how as')
const MODAL = set("will would can could should must may might shall won't wouldn't can't cannot couldn't shouldn't mustn't don't doesn't didn't do does did not never always usually often just also please let's let")
const SUBJ = set('i you we they he she it who')
const AUX = set("have has had haven't hasn't hadn't will would can could should must may might do does did")
/** what can come right after a noun: these end the noun phrase */
const AFTER_N = new Set([...PREP, ...BE, ...AUX, ...set('and or but because so when if that which who while although than as')])

const words = s => (String(s).toLowerCase().replace(/[’]/g, "'").match(/[a-z]+(?:'[a-z]+)?|[.,!?;:]/g) || [])

/**
 * @param {string} before  the sentence up to the gap
 * @param {string} after   the sentence after the gap
 * @param {'n'|'v'|'adj'|'adv'} pos  the part of speech of the RIGHT answer
 * @returns {{ pos, cue: string, why: string, found: boolean }}
 *   `found` false → no cue was recognised; `why` is then the general rule.
 */
export function slotReason (before, after, pos) {
  const b = words(before).filter(t => !/^[.,!?;:]$/.test(t))
  const a = words(after)
  // lower-cased for matching; "i" is shown as "I"
  const p1 = b.at(-1) || ''
  const p2 = b.at(-2) || ''
  const show = t => (t === 'i' ? 'I' : t.startsWith("i'") ? 'I' + t.slice(1) : t)
  const n1 = a[0] || ''
  const ends = !n1 || /^[.,!?;:]$/.test(n1)
  const name = POS_ZH[pos] || ''
  const hit = (cue, why) => ({ pos, cue, why, found: true })

  if (pos === 'n') {
    if (DET.has(p1) && (ends || AFTER_N.has(n1))) return hit(p1, `空格前面是 ${p1}，後面沒有別的名詞可以接 → 這裡要放名詞。`)
    if (p1.endsWith("'s") && !BE.has(p1)) return hit(p1, `空格前面是所有格 ${p1} → 後面要接名詞。`)
    if (PREP.has(p1) && p1 !== 'to' && (ends || AFTER_N.has(n1))) return hit(p1, `空格前面是介系詞 ${p1} → 介系詞後面接名詞。`)
    if (DET.has(p2) && (ends || AFTER_N.has(n1))) return hit(`${p2} ${p1}`, `${p2} ${p1} ＿＿：前面有 ${p2}，${p1} 後面還缺一個字 → 名詞。`)
    if (!b.length && (BE.has(n1) || AUX.has(n1))) return hit(n1, `空格在句首、後面是動詞 ${n1} → 這是主詞，要用名詞。`)
    if (AFTER_N.has(n1) && (BE.has(n1) || AUX.has(n1))) return hit(n1, `空格後面緊接動詞 ${n1} → 空格是主詞的一部分，要用名詞。`)
  }

  if (pos === 'v') {
    if (p1 === 'to') return hit('to', '空格前面是 to → 後面接動詞原形。')
    if (MODAL.has(p1)) return hit(p1, `空格前面是 ${p1} → 後面接動詞原形。`)
    if (SUBJ.has(p1)) return hit(p1, `空格前面是主詞 ${show(p1)}，句子還沒有動詞 → 這裡要放動詞。`)
    if (!b.length && DET.has(n1)) return hit(n1, `句子用空格開頭、後面是 ${n1} + 名詞 → 這是祈使句，用動詞原形。`)
    if (b.length && !BE.has(p1) && !DET.has(p1) && !PREP.has(p1) && (DET.has(n1) || SUBJ.has(n1) || n1 === 'me' || n1 === 'him' || n1 === 'her' || n1 === 'us' || n1 === 'them')) {
      return hit(n1, `空格後面是受詞（${n1}…），前面是主詞 → 中間缺的是動詞。`)
    }
  }

  if (pos === 'adj') {
    if (DEGREE.has(p1)) return hit(p1, `空格前面是程度副詞 ${p1} → 後面接形容詞。`)
    if (BE.has(p1) && (ends || AFTER_N.has(n1))) return hit(p1, `空格前面是 be 動詞 ${p1}，在說明主詞的狀態 → 用形容詞。`)
    if (LINK.has(p1)) return hit(p1, `${p1} 是連綴動詞（像 be 一樣）→ 後面接形容詞。`)
    if (DET.has(p1) && !ends && !AFTER_N.has(n1)) return hit(`${p1} … ${n1}`, `${p1} ＿＿ ${n1}：空格夾在 ${p1} 和名詞 ${n1} 中間 → 修飾名詞，用形容詞。`)
    if (!ends && !AFTER_N.has(n1) && !DET.has(n1) && (PREP.has(p1) || !b.length)) return hit(n1, `空格後面緊接名詞 ${n1} → 修飾名詞，用形容詞。`)
  }

  if (pos === 'adv') {
    if (ends && b.length) return hit('句尾', '空格在句尾，句子的主詞、動詞都齊了 → 多出來的是修飾動詞的副詞（多半是 -ly）。')
    if (BE.has(p1) || AUX.has(p1)) return hit(p1, `空格夾在 ${p1} 和後面的字中間，是在修飾後面的字 → 用副詞。`)
    if (SUBJ.has(p1)) return hit(p1, `主詞 ${show(p1)} 和動詞中間多出一格 → 修飾動詞，用副詞。`)
    if (!b.length && n1 === ',') return hit('句首', '空格在句首、後面有逗號 → 修飾整句話的副詞。')
    if (!ends) return hit(n1, `空格是在修飾後面的 ${n1}（不是名詞）→ 用副詞。`)
  }

  return { pos, cue: '', found: false, why: noCue(pos) }
}

/**
 * v8.0 QA: with no cue the general rule is said AS general — it used to read as if it described this gap
 * ("be 動詞、very 後面…" under a sentence with neither).
 */
function noCue (pos) {
  const name = POS_ZH[pos] || ''
  if (!GENERAL[pos]) return name ? `這個位置需要${name}。` : ''
  return `這一句沒有明顯的線索字，要靠意思判斷：這一格要${name}。一般來說，${GENERAL[pos].split('：')[1]}`
}

/** The four-line rule, for when no cue is found — and for the tip card. */
export const GENERAL = Object.freeze({
  n: '這個位置要名詞：名詞常跟在 a／the／my 或介系詞後面，或是當主詞。',
  v: '這個位置要動詞：to／will／can／don\'t 後面接原形，主詞後面接動詞。',
  adj: '這個位置要形容詞：be 動詞、very 後面，或是夾在 a／the 和名詞中間。',
  adv: '這個位置要副詞：修飾動詞或形容詞，多半是 -ly，常在句尾或夾在助動詞後面。'
})

/** The trick itself, shown on the tip card of every word-form miss. */
export const FORM_TRICK = Object.freeze([
  ['a / the / my / of ＿', '名詞'],
  ['to / will / can / don\'t ＿', '動詞原形'],
  ['be / very ＿　　a ＿ + 名詞', '形容詞'],
  ['動詞 … ＿。　be ＿ + 形容詞', '副詞 (-ly)']
])
