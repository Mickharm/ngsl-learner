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
 * v9: `short` says the same in one line (26 Chinese characters at most: it is
 * the whole reason a learner sees after a mistake), and `rule` names the rule,
 * so that another sentence can be found that follows it (lib/followup.js).
 * formReason() does for a word's own forms what slotReason() does for its
 * family.
 *
 * Pure. No dictionary: closed word classes only.
 */
import { POS_ZH } from './forms.js'

const set = s => new Set(s.split(/\s+/))

export const DET = set('a an the my your his her its our their this that these those some any no every each another much many few several both all what which whose one two three four five')
export const PREP = set('of in on at for to with from by about between into through after before during without against under over across behind near since until among along around toward towards off out up down')
export const BE = set("am is are was were be been being isn't aren't wasn't weren't i'm you're we're they're he's she's it's that's there's")
export const LINK = set('seem seems seemed look looks looked feel feels felt become becomes became get gets got getting sound sounds sounded stay stays stayed remain remains remained keep keeps kept')
export const DEGREE = set('very so too quite really more most less extremely pretty rather fairly how as')
const MODAL = set("will would can could should must may might shall won't wouldn't can't cannot couldn't shouldn't mustn't don't doesn't didn't do does did not never always usually often just also please let's let")
const SOFT = set('not never always usually often just also')
const SUBJ = set('i you we they he she it who')
const AUX = set("have has had haven't hasn't hadn't will would can could should must may might do does did")
/** what can come right after a noun: these end the noun phrase */
export const AFTER_N = new Set([...PREP, ...BE, ...AUX, ...set('and or but because so when if that which who while although than as')])

/** Words and marks, in small letters. */
export const tokens = s => (String(s).toLowerCase().replace(/[’]/g, "'").match(/[a-z]+(?:'[a-z]+)?|[.,!?;:]/g) || [])

/**
 * @param {string} before  the sentence up to the gap
 * @param {string} after   the sentence after the gap
 * @param {'n'|'v'|'adj'|'adv'} pos  the part of speech of the RIGHT answer
 * @returns {{ pos, cue:string, why:string, short:string, rule:string, found:boolean }}
 *   `found` false → no cue was recognised; `why` is then the general rule, `short` and `rule` are ''.
 */
export function slotReason (before, after, pos) {
  const b = tokens(before).filter(t => !/^[.,!?;:]$/.test(t))
  const a = tokens(after)
  const p1 = b.at(-1) || ''
  const p2 = b.at(-2) || ''
  const n1 = a[0] || ''
  const ends = !n1 || /^[.,!?;:]$/.test(n1)
  const hit = (rule, cue, why, short) => ({ pos, cue, why, short, rule, found: true })

  if (pos === 'n') {
    if (DET.has(p1) && (ends || AFTER_N.has(n1))) return hit('n:det', p1, `空格前面是 ${p1}，後面沒有別的名詞可以接 → 這裡要放名詞。`, `${p1} 後面缺的是名詞`)
    if (p1.endsWith("'s") && !BE.has(p1)) return hit('n:det', p1, `空格前面是所有格 ${p1} → 後面要接名詞。`, '所有格後面接名詞')
    if (PREP.has(p1) && p1 !== 'to' && (ends || AFTER_N.has(n1))) return hit('n:prep', p1, `空格前面是介系詞 ${p1} → 介系詞後面接名詞。`, `介系詞 ${p1} 後面接名詞`)
    if (DET.has(p2) && (ends || AFTER_N.has(n1))) return hit('n:det', `${p2} ${p1}`, `${p2} ${p1} ＿＿：前面有 ${p2}，${p1} 後面還缺一個字 → 名詞。`, `${p2} ${p1} 後面還缺一個名詞`)
    if (!b.length && (BE.has(n1) || AUX.has(n1))) return hit('n:subj', n1, `空格在句首、後面是動詞 ${n1} → 這是主詞，要用名詞。`, `${n1} 前面要有主詞，用名詞`)
    if (AFTER_N.has(n1) && (BE.has(n1) || AUX.has(n1))) return hit('n:subj', n1, `空格後面緊接動詞 ${n1} → 空格是主詞的一部分，要用名詞。`, `${n1} 前面要有主詞，用名詞`)
  }

  if (pos === 'v') {
    if (p1 === 'to') return hit('v:base', 'to', '空格前面是 to → 後面接動詞原形。', 'to 後面接動詞')
    // "I usually ＿", "will also ＿": the word before the adverb is what asks for a verb
    const soft = SOFT.has(p1)
    if (MODAL.has(p1)) return hit('v:base', p1, `空格前面是 ${p1} → 後面接動詞原形。`, soft && SUBJ.has(p2) ? `主詞 ${show(p2)} 後面缺的是動詞` : soft && MODAL.has(p2) ? `${p2} ${p1} 後面接動詞` : soft ? '主詞後面缺的是動詞' : `${p1} 後面接動詞`)
    if (SUBJ.has(p1)) return hit('v:subj', p1, `空格前面是主詞 ${show(p1)}，句子還沒有動詞 → 這裡要放動詞。`, `主詞 ${show(p1)} 後面缺的是動詞`)
    if (!b.length && DET.has(n1)) return hit('v:order', n1, `句子用空格開頭、後面是 ${n1} + 名詞 → 這是祈使句，用動詞原形。`, '叫人做事，用動詞開頭')
    if (b.length && !BE.has(p1) && !DET.has(p1) && !PREP.has(p1) && (DET.has(n1) || SUBJ.has(n1) || n1 === 'me' || n1 === 'him' || n1 === 'her' || n1 === 'us' || n1 === 'them')) {
      return hit('v:subj', n1, `空格後面是受詞（${n1}…），前面是主詞 → 中間缺的是動詞。`, '主詞和受詞中間缺的是動詞')
    }
  }

  if (pos === 'adj') {
    if (DEGREE.has(p1)) return hit('adj:degree', p1, `空格前面是程度副詞 ${p1} → 後面接形容詞。`, `${p1} 後面接形容詞`)
    if (BE.has(p1) && (ends || AFTER_N.has(n1))) return hit('adj:be', p1, `空格前面是 be 動詞 ${p1}，在說明主詞的狀態 → 用形容詞。`, `${show(p1)} 後面說明主詞怎麼樣，用形容詞`)
    if (LINK.has(p1)) return hit('adj:be', p1, `${p1} 是連綴動詞（像 be 一樣）→ 後面接形容詞。`, `${p1} 和 be 動詞一樣，後面接形容詞`)
    if (DET.has(p1) && !ends && !AFTER_N.has(n1)) return hit('adj:noun', `${p1} … ${n1}`, `${p1} ＿＿ ${n1}：空格夾在 ${p1} 和名詞 ${n1} 中間 → 修飾名詞，用形容詞。`, `${p1} 和後面的名詞中間，放形容詞`)
    if (!ends && !AFTER_N.has(n1) && !DET.has(n1) && (PREP.has(p1) || !b.length)) return hit('adj:noun', n1, `空格後面緊接名詞 ${n1} → 修飾名詞，用形容詞。`, '說明後面的名詞，用形容詞')
  }

  if (pos === 'adv') {
    if (ends && b.length) return hit('adv:end', '句尾', '空格在句尾，句子的主詞、動詞都齊了 → 多出來的是修飾動詞的副詞（多半是 -ly）。', '說明動作怎麼做，用副詞')
    if (BE.has(p1) || AUX.has(p1)) return hit('adv:mid', p1, `空格夾在 ${p1} 和後面的字中間，是在修飾後面的字 → 用副詞。`, EXTRA)
    if (SUBJ.has(p1)) return hit('adv:mid', p1, `主詞 ${show(p1)} 和動詞中間多出一格 → 修飾動詞，用副詞。`, EXTRA)
    if (!b.length && n1 === ',') return hit('adv:first', '句首', '空格在句首、後面有逗號 → 修飾整句話的副詞。', '句首加逗號，說明整句話，用副詞')
    if (!ends) return hit('adv:mid', n1, `空格是在修飾後面的 ${n1}（不是名詞）→ 用副詞。`, EXTRA)
  }

  return { pos, cue: '', found: false, why: noCue(pos), short: '', rule: '' }
}

/** Lower-cased for matching; "i" is shown as "I". */
const show = t => (t === 'i' ? 'I' : t.startsWith("i'") ? 'I' + t.slice(1) : t)
/** What an adverb is, in one test the learner can do: leave it out. */
const EXTRA = '拿掉它句子還是完整的，用副詞'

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

const HAVE = set("have has had haven't hasn't hadn't i've you've we've they've")
const MANY = set('two three four five six seven eight nine ten twelve fifteen twenty thirty forty fifty sixty eighty ninety hundred thousand million many several few these those both')
const ONE = set('a an one this that every each another')
const PLAIN = set("to will would can could should must may might won't wouldn't can't cannot couldn't shouldn't mustn't don't doesn't didn't do does did please let's")
const PAST = /\b(yesterday|ago|last (?:night|week|month|year|weekend|summer|winter|spring|fall|time|\w+day))\b/i
/** Plural without an s. */
const PEOPLE = set('people children men women police mice feet teeth')
/** Between have or be and its verb: "has already arrived". */
const BETWEEN = set('already just never ever also always often still not now really recently finally only being')
/** … and between will or did and its verb: "can hardly believe", "will quickly learn" */
const softly = t => BETWEEN.has(t) || /^(usually|sometimes)$|ly$/.test(t)
const ASKS = set('do does did can could will would may might should must shall')
const WHOM = set('me you him her it us them everyone someone people')
const SINGLE = set("is was has does isn't wasn't hasn't doesn't")
/** Where another clause begins: "Can you tell me where they ＿" is not asked with can. */
const CLAUSE = set('and or but that who which what where when why how if because while to')
const QUESTION = /\?["”’]?\s*$/
/** "What time did your flight ＿?" — the did of a question whose verb the gap is, or ''. */
function asksWith (b, after) {
  const i = b.findIndex(t => ASKS.has(t))
  if (i < 0 || !QUESTION.test(after)) return ''
  const who = b.slice(i + 1).filter((t, k, all) => !(k && k === all.length - 1 && softly(t)))
  const fits = SUBJ.has(who[0]) ? who.length === 1 : who.length > 0 && who.length < 5 && !who.some((t, k) => (CLAUSE.has(t) && (k || t !== 'that')) || SUBJ.has(t) || BE.has(t))
  return fits ? b[i] : ''
}

/**
 * The right word, in another of its forms: what in this sentence asks for the one it has? (v9)
 *
 * As one-sided as slotReason: asked about the known answer only, and null when no word shows it.
 *
 * @param {string} answer  the form in the sentence
 * @param {string} head    the headword
 * @param {string} pos     n | v | adj | adv
 * @returns {{ rule:string, cue:string, short:string, sure:boolean }|null}
 *   `sure`: no other form of the word would do here ("She ＿ here" takes works and worked)
 */
export function formReason (before, after, answer, head, pos) {
  const b = tokens(before).filter(t => !/^[.,!?;:]$/.test(t))
  const a = tokens(after)
  const w = String(answer).toLowerCase()
  const same = w === String(head).toLowerCase()
  const p1 = b.at(-1) || ''
  const p2 = b.at(-2) || ''
  const n1 = a[0] || ''
  const hit = (rule, cue, short, sure = true) => ({ rule, cue, short, sure })

  if (pos === 'v') {
    if (same) {
      if (PLAIN.has(p1) || /^help(s|ed)?$/.test(p1)) return hit('base', p1, `${p1} 後面的動詞用原形`)
      const two = `${p2} ${p1}`
      if ((softly(p1) && PLAIN.has(p2)) || (WHOM.has(p1) && /^(let|makes?|made|help(s|ed)?)$/.test(p2))) return hit('base', two, `${two} 後面的動詞用原形`)
      const did = asksWith(b, after)
      if (did) return hit('base', did, `問句有 ${did}，動詞用原形`)
      return b.length || QUESTION.test(after) ? null : hit('base', '', '叫人做事，用動詞原形開頭')
    }
    const near = BETWEEN.has(p1) ? p2 : p1
    if (w.endsWith('ing')) {
      if (BE.has(near)) return hit('ing:be', near, `${near} 加上 -ing，表示正在進行`)
      if (PREP.has(p1) && p1 !== 'to') return hit('ing:prep', p1, `介系詞 ${p1} 後面的動詞用 -ing`)
      return null
    }
    if (HAVE.has(near)) return hit('done', near, `${near} 後面用過去分詞`)
    if (BE.has(near)) return hit('passive', near, `${near} 後面用過去分詞，是被動`)
    const past = `${before} ${after}`.match(PAST)
    if (past && !w.endsWith('s') && !DET.has(p1)) return hit('past', past[1], `${past[1]} 是過去，動詞用過去式`)
    if (w.endsWith('s')) {
      const who = p1.endsWith('ly') ? p2 : p1
      if (who === 'he' || who === 'she' || who === 'it') return hit('third', who, `主詞是 ${who}，動詞要加 s`, false)
      if (b.length <= 4 && who && !PEOPLE.has(who) && !who.endsWith('s') && (b.length === 1 || DET.has(b[0])) && !b.some(t => PREP.has(t) || t === 'and')) return hit('third', who, `主詞 ${who} 是單數，動詞要加 s`, false)
    }
    return null
  }
  if (pos === 'n') {
    if (same) {
      if (ONE.has(p1) || p1 === 'per' || (/^(next|last)$/.test(p1) && !DET.has(p2))) return hit('one', p1, `${p1} 後面的名詞用單數`)
      // "a very busy ＿": nothing between the a and the gap with which its noun would be over
      const i = Math.max(...['a', 'an', 'every', 'each', 'another'].map(t => b.lastIndexOf(t)))
      const between = b.slice(i + 1)
      if (i >= 0 && between.length < 4 && !between.some(t => AFTER_N.has(t) || DET.has(t) || SUBJ.has(t))) return hit('one', b[i], `前面有 ${b[i]}，名詞用單數`)
      if (SINGLE.has(n1) && !b.some(t => AFTER_N.has(t) || /^(what|which|whose|how)$/.test(t))) return hit('one', n1, `後面的動詞是 ${n1}，主詞用單數`)
      return null
    }
    if (!w.endsWith('s')) return null
    if (MANY.has(p1)) return hit('many', p1, `${p1} 後面的名詞用複數`)
    if (MANY.has(p2) && !PREP.has(p1)) return hit('many', p2, `前面有 ${p2}，名詞用複數`)
    if (n1 === 'are' || n1 === 'were' || n1 === 'have') return hit('many', n1, `後面的動詞是 ${n1}，主詞用複數`)
    return null
  }
  if (pos === 'adj' && !same && a.includes('than')) return hit('than', 'than', '後面有 than，用比較級')
  return null
}

/**
 * "They ＿ vegetables": no word asks for the plain form (grew would do as well), but it is neither grows nor growing.
 * Why not? Of a sentence with the plain form of a verb, for which formReason() has found nothing; null when it cannot
 * be said.
 */
export function plainReason (before, given) {
  if (/ing$/.test(given)) return { rule: 'ing:be', short: '前面沒有 be 動詞，不能只用 -ing' }
  const b = tokens(before).filter(t => !/^[.,!?;:]$/.test(t))
  while (b.length > 1 && softly(b.at(-1))) b.pop()
  const who = b.at(-1)
  if (!/s$/.test(given) || !who || PREP.has(who) || CLAUSE.has(who) || BE.has(who)) return null
  return { rule: 'third', short: /^(i|you|we|they)$/.test(who) ? `主詞是 ${show(who)}，動詞不加 s` : '主詞是複數，動詞不加 s' }
}
