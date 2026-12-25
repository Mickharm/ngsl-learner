/**
 * Why was that wrong — and what is the trick? (v7)
 *
 * "錯誤解釋太缺乏，我根本不知道錯的原因，常錯的就是那幾個，又不知道訣竅。"
 *
 * Until now a wrong answer got the right answer back and, at best, the other
 * word set beside it. That is knowledge of the correct response; what the
 * feedback literature keeps finding is that the *elaborated* kind — why this
 * answer, why not yours — is the one that changes the next attempt (Shute
 * 2008; Van der Kleij, Feskens & Eggen 2015). So every miss is first given a
 * cause, and the cause decides what is shown:
 *
 *   unknown    「不知道」was tapped               → teach it; nothing to correct
 *   family     a relative in another part of speech → the cue in the sentence
 *                                                      + the four-line rule
 *   form       right word, wrong form               → what the sentence needed
 *   lookalike  a word that looks like it            → the two side by side,
 *                                                      the letters that differ
 *   meaning    another word / another meaning       → the two side by side,
 *                                                      each in its own sentence
 *   spelling   nearly spelled                       → which letters, by syllable
 *   recall     could not produce it                 → a hook to hang it on
 *   listening  not caught by ear                    → what it sounded like
 *
 * The cause is also what is logged (error_log.payload.cause), which is what
 * lets the notebook say "most of your misses are parts of speech" and offer
 * the drill for that — instead of a flat list of the same words.
 *
 * v9: what stands on the screen after a miss is one line and one example
 * (lib/followup.js). This is what that line is chosen by (`diagnose`), and the
 * full explanation behind 看完整說明 (`feedbackFor`, components/WordWhy.vue).
 *
 * Pure.
 */
import { lookAlike, editDistance } from './confusion.js'
import { slotReason, FORM_TRICK } from './slot.js'
import { POS_ZH, POS_TAG, normPos } from './forms.js'
import { glossOf } from './game.js'
import { linksOf, posKey, relativeIn } from './tasks.js'
import { posIn } from './kin.js'
import { misspelt, missedRule } from './inflect.js'

export const CAUSES = Object.freeze({
  unknown: { label: '還不熟', tone: 'plain', tip: '還沒進到記憶裡的字，先把它和一個搭配、一個畫面綁在一起，比多看幾次有用。' },
  family: { label: '詞性', tone: 'amber', tip: '意思是對的，詞性不對。看空格前後一個字，就知道要名詞、動詞、形容詞還是副詞。' },
  form: { label: '字形變化', tone: 'amber', tip: '字是對的，句子要的是它的變化形（過去式、複數、第三人稱…）。' },
  lookalike: { label: '長得像', tone: 'rose', tip: '兩個字只差一兩個字母。把不一樣的那一段唸出來，各配一個自己的句子。' },
  meaning: { label: '意思混淆', tone: 'rose', tip: '把這兩個字各放回自己的句子裡看：字是跟著情境記的，不是跟著中文記的。' },
  spelling: { label: '拼字', tone: 'amber', tip: '照音節一段一段拼；錯的通常是固定的那一段。' },
  recall: { label: '想不起來', tone: 'plain', tip: '認得但叫不出來：下次看到它，先遮住自己唸一次、拼一次。' },
  listening: { label: '聽力', tone: 'blue', tip: '看得懂但聽不出來：注意重音在哪一拍，再聽一次慢速。' }
})

const lc = s => String(s || '').toLowerCase()

/**
 * The word that was picked or typed instead, when the dictionary has it — as itself: "arrived" is not arrive mistaken
 * for another, nor is "taped" tape, where tapped was wanted. Only a relative is known by any of its forms (employers,
 * for employees): unless it is a word of its own (economics).
 *
 * @param {object} a.words  { get, find, lookup, forms } of stores/words.js
 */
export function otherWord ({ task, verdict: v, word, words }) {
  if (v.correct || v.unknown || (!task.options && misspelt(task.headword, task.target, v.given, task.posKey))) return null
  // (a Chinese option without a word behind it)
  if (!v.givenId && !/^[a-z']+$/i.test(v.given)) return null
  const ofRelative = () => {
    const w = !relativeIn(word, words.forms, v.given) && words.get(words.lookup(v.given))
    return w && w.family.some(f => lc(f) === lc(v.given)) && words.forms.related(word.headword, w.headword) ? w : null
  }
  const w = v.givenId ? words.get(v.givenId) : words.find(v.given) || ofRelative()
  return w && w.id !== word.id && w.meanings.length ? w : null
}

/**
 * Give a miss its cause.
 *
 * @param {object} a
 * @param {object} a.task     lib/tasks.js task
 * @param {object} a.verdict  lib/tasks.js judge() result
 * @param {object} a.word
 * @param {object} [a.other]  the word that was picked or typed, when the app holds it
 * @param {object} [a.forms]
 * @returns {string|null} a CAUSES key, or null for a clean right answer
 */
export function diagnose ({ task, verdict, word, other = null, forms = null }) {
  if (verdict.correct) return verdict.formSlip ? 'form' : null
  if (verdict.unknown) return 'unknown'
  const head = lc(word.headword)
  const given = lc(verdict.given)

  if (task.kind === 'listen') return 'listening'
  if (task.kind === 'sense' || task.kind === 'word') return 'meaning'

  if (task.kind === 'pick' || task.kind === 'gloss' || task.kind === 'pos') {
    if (verdict.rel === 'family' || forms?.related?.(head, given)) return 'family'
    if (lookAlike(head, given)) return 'lookalike'
    return 'meaning'
  }

  // produced answers: chunk, spell, type, form, colloc, dictation
  if (!given) return task.kind === 'dictation' ? 'listening' : 'recall'
  const target = lc(task.target)
  if (task.kind === 'dictation') {
    const dd = editDistance(given, target)
    return dd <= 2 || dd <= Math.floor(target.length * 0.34) ? 'spelling' : 'listening'
  }
  // the right form, written by the wrong rule: refered, begined, taped for tapped
  if (misspelt(head, target, given, task.posKey)) return 'spelling'
  const d = editDistance(given, target)
  const slip = d <= 2 || d <= Math.floor(target.length * 0.34)
  // heard and spelled: whatever came out, it is the spelling (or nothing did)
  if (task.kind !== 'spell' && task.kind !== 'chunk') {
    // one of the word's own forms (thought for thinking), or a relative
    if (given !== target && (given === head || (word.family || []).some(f => lc(f) === given))) return 'form'
    // … a relative with the part of speech that is wanted (hardly for hard) is wrong in its meaning, not in that
    const kin = given !== target && relativeIn(word, forms, given, other)
    if (kin) return kin.pos && kin.pos === (task.posKey || posIn(word, task.sentence, forms)) ? 'meaning' : 'family'
    if (given !== target && forms?.related?.(head, given)) return 'form'
  }
  if (slip) return 'spelling'
  // "conclood" is no word: it only looks like one because it was meant to be conclude
  if (lookAlike(target, given)) return other ? 'lookalike' : 'spelling'
  return 'recall'
}

/**
 * The right spelling with the learner's attempt laid against it:
 * [{ ch, ok }] over the letters of `target`. A letter is ok when it is part
 * of the longest run of letters the attempt got in order.
 */
export function spellDiff (target, given) {
  const a = lc(target).split(''); const b = lc(given).split('')
  const m = a.length; const n = b.length
  const L = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out = []
  let i = 0; let j = 0
  while (i < m) {
    if (j < n && a[i] === b[j]) { out.push({ ch: a[i], ok: true }); i++; j++ } else if (j < n && L[i][j + 1] >= L[i + 1][j]) j++
    else { out.push({ ch: a[i], ok: false }); i++ }
  }
  return out
}

/** Where two look-alikes differ: each word as [{ ch, diff }]. */
export function letterContrast (w1, w2) {
  const d1 = spellDiff(w1, w2).map(x => ({ ch: x.ch, diff: !x.ok }))
  const d2 = spellDiff(w2, w1).map(x => ({ ch: x.ch, diff: !x.ok }))
  return [d1, d2]
}

const side = (w, forms) => w && ({
  headword: lc(w.headword),
  pos: POS_TAG[posKey(w, forms)] || String(w.meanings?.[0]?.pos || ''),
  zh: glossOf(w),
  ex: w.examples?.[0] || null
})

/**
 * Everything the full explanation shows for one answer.
 *
 * @param {object} a
 * @param {object} a.task
 * @param {object} a.verdict
 * @param {object} a.word
 * @param {object} [a.other]   the word that was picked or typed, when it is a word the app holds
 * @param {object} [a.forms]
 * @param {object} [a.card]    the card AFTER grading (for the miss count)
 * @param {(headword:string)=>string} [a.zhOf]
 * @returns {{
 *   cause:string|null, label:string, tone:string, headline:string,
 *   why:string, cueFound:boolean, formTable:Array|null,
 *   contrast:null|{ mine:object, right:object, letters:Array|null },
 *   spell:null|Array<{ch:string, ok:boolean}>,
 *   tip:string, hook:string, colloc:Array, misses:number, leech:boolean
 * }}
 */
export function feedbackFor ({ task, verdict, word, other = null, forms = null, card = null, zhOf = () => '' }) {
  const cause = diagnose({ task, verdict, word, other, forms })
  const C = cause ? CAUSES[cause] : null
  const head = lc(word.headword)
  const links = linksOf(word, forms, zhOf)
  // a sentence that contradicts its listed part of speech is explained without one
  const pk = task.posUnsure ? '' : (task.posKey || posKey(word, forms))
  const s = task.sentence
  const out = {
    cause, label: C?.label || '', tone: C?.tone || 'jade', headline: '', why: '', cueFound: false, formTable: null,
    contrast: null, spell: null, tip: C?.tip || '',
    hook: String(word.mnemonic || ''), colloc: links.colloc.slice(0, 3),
    misses: card?.lapses || 0, leech: (card?.lapses || 0) >= LEECH_AT
  }
  if (!cause) return out

  const given = lc(verdict.given)
  // (a relative outside the dictionary: by what the word's own entry says of it)
  const kin = !other && links.family.find(m => m.w === given && m.zh)
  const mine = side(other, forms) || (kin ? { headword: kin.w, pos: POS_TAG[kin.pos] || '', zh: kin.zh, ex: null } : null)
  // the right word as THIS task asked it: the sense its sentence uses, in that sentence
  const right = { ...side(word, forms), pos: task.pos || side(word, forms).pos, zh: task.gloss || glossOf(word), ex: s ? { en: s.en, zh: s.zh } : (word.examples?.[0] || null) }

  // (not known: there is nothing to put right, only the word to look at)
  if (cause === 'family') {
    const gp = forms?.posOf?.(given) || (other ? posKey(other, forms) : '')
    out.headline = gp && pk && gp !== pk
      ? `${given} 是${POS_ZH[gp]}，這一格要的是${POS_ZH[pk]} ${task.target}。`
      : `${given} 和 ${task.target} 是同一家的字，但這一格只能放 ${task.target}。`
    if (s && pk) {
      const r = slotReason(s.before, s.after, pk)
      out.why = r.why; out.cueFound = r.found
    }
    out.formTable = FORM_TRICK
    if (mine) out.contrast = { mine, right, letters: null }
  } else if (cause === 'form') {
    out.headline = `${given} 是 ${head} 的另一個形，這句要的是 ${task.target}。`
  } else if (cause === 'lookalike') {
    out.headline = `${given} 和 ${head} 長得很像，意思完全不同。`
    out.contrast = { mine: mine || { headword: given, pos: '', zh: zhOf(given) || '', ex: null }, right, letters: letterContrast(given, head) }
  } else if (cause === 'meaning') {
    // (the two side by side say it, and so does the line above them)
    if (mine) out.contrast = { mine, right, letters: null }
    else out.headline = ['sense', 'word', 'listen'].includes(task.kind) ? `${head} 不是「${verdict.given}」。` : `這裡要的是 ${head}（${right.zh}）。`
  } else if (cause === 'spelling') {
    const target = lc(task.target)
    const rule = missedRule(head, target, given, task.posKey)
    if (rule) out.tip = ''       // not how the word sounds, but the rule in the line above
    if (rule?.rule === 'own' && rule.slips.includes(given)) return out     // begined and began: letter by letter says nothing
    out.spell = spellDiff(target, given)
    const bad = out.spell.filter(x => !x.ok).length
    const over = given.length - (target.length - bad)      // letters that belong nowhere
    const sorted = t => [...t].sort().join('')
    out.headline = sorted(given) === sorted(target) ? '字母都有，順序不對：'
      : !bad ? `多了 ${over} 個字母，正確的是：` : over > bad ? '紅色的地方不一樣：' : `差 ${bad} 個字母，紅色的地方：`
  } else if (cause === 'listening') {
    // v8.0 QA: 「你聽成了」 only when the two sound alike; otherwise it was the meaning that was picked
    out.headline = !mine ? '這個字用聽的還抓不到。'
      : lookAlike(mine.headword, head) ? `你聽成了 ${mine.headword}（${mine.zh}）。`
        : `你選的是 ${mine.headword} 的意思（${mine.zh}）；聽到的是 ${head}。`
    if (mine) out.contrast = { mine, right, letters: lookAlike(mine.headword, head) ? letterContrast(mine.headword, head) : null }
  }
  return out
}

/** A word missed this many times is a leech: reviews alone are not fixing it. */
export const LEECH_AT = 3

/** n | v | adj | adv of a POS tag as stored ('n.' → 'n'), for callers outside lib/. */
export { normPos }

/**
 * What the notebook's 診斷 tab shows: the learner's misses of the last
 * `days`, by cause, with the words behind each.
 *
 * @param {Array<{kind:string, ref_id:string, payload?:object, created_at:string}>} errors  open AND resolved rows
 * @returns {{ total:number, causes:Array<{ key, label, tip, n, share, wordIds:number[] }> }}
 */
export function summarize (errors, { now = Date.now(), days = 30 } = {}) {
  const since = now - days * 86400000
  const by = new Map()
  let total = 0
  for (const e of errors || []) {
    if (e.kind !== 'word' && e.kind !== 'listen') continue
    const at = Date.parse(e.created_at)
    if (!Number.isFinite(at) || at < since) continue
    const key = e.kind === 'listen' ? 'listening' : (CAUSES[e.payload?.cause] ? e.payload.cause : legacyCause(e.payload))
    if (!key) continue
    const b = by.get(key) || { key, n: 0, ids: new Map() }
    b.n++; total++
    const id = Number(e.ref_id)
    if (Number.isFinite(id)) b.ids.set(id, (b.ids.get(id) || 0) + 1)
    by.set(key, b)
  }
  const causes = [...by.values()]
    .map(b => ({
      key: b.key, label: CAUSES[b.key].label, tip: CAUSES[b.key].tip, n: b.n, share: total ? b.n / total : 0,
      wordIds: [...b.ids.entries()].sort((x, y) => y[1] - x[1]).map(x => x[0])
    }))
    .sort((a, b) => b.n - a.n)
  return { total, causes }
}

/** Rows without a cause (logged before v7) carry only the task: the best that can be said of them. */
function legacyCause (payload) {
  const m = payload?.mode
  if (m === 'listen') return 'listening'
  if (m === 'spell' || m === 'chunk') return 'spelling'
  if (m === 'cloze') return 'recall'
  if (m === 'meaning' || m === 'recall' || m === 'learn' || m === 'card') return 'meaning'
  return null
}
