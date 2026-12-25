/**
 * Word-form families (v7): which words share a stem, and what part of speech
 * each one is.
 *
 * ── Why this exists ────────────────────────────────────────────────────────
 * "題目是『選擇』，我到底要選 choice 還是 choose？" The old recall task showed
 * a Chinese gloss and four English words. A gloss cannot tell a noun from its
 * verb — 選擇 is both — and the distractors were chosen by spelling distance,
 * which is exactly how choice ends up next to choose. The question had two
 * right answers and marked one of them wrong.
 *
 * Two things follow from knowing the families:
 *
 *   1. A prompt that is only a gloss never offers a member of the answer's own
 *      family (lib/game.js asks `related()` here).
 *   2. A prompt that is a SENTENCE offers them on purpose. "I had no _____."
 *      has one right answer, the reason is visible in the sentence, and
 *      telling choice from choose there is the skill TOEIC Part 5 tests in a
 *      third of its items. lib/slot.js supplies the reason.
 *
 * Sources, merged: the hand-written table (data/wordforms.js — irregular
 * pairs included: sell/sale, live/life, strong/strength), the suffix graph
 * built from the list (data/affix.json), and each headword's own inflections.
 *
 * Pure: `makeForms` takes its data, so the Node tests run it as the app does.
 */

export const POS_ZH = Object.freeze({ n: '名詞', v: '動詞', adj: '形容詞', adv: '副詞' })
export const POS_TAG = Object.freeze({ n: 'n.', v: 'v.', adj: 'adj.', adv: 'adv.' })

/** 'n.' / 'noun' / 'adj' / 'adv.' … → n | v | adj | adv | '' */
export function normPos (p) {
  const s = String(p || '').toLowerCase().replace(/[^a-z]/g, '')
  if (!s) return ''
  if (s.startsWith('adv')) return 'adv'
  if (s.startsWith('adj') || s === 'a') return 'adj'
  if (s.startsWith('n')) return 'n'
  if (s.startsWith('v') || s.startsWith('aux') || s.startsWith('modal')) return 'v'
  return ''
}

/** Parse the table: one family per line, `word:pos` separated by spaces. */
export function parseFamilies (raw) {
  const out = []
  for (const line of String(raw || '').split('\n')) {
    const l = line.trim()
    if (!l || l.startsWith('#')) continue
    const members = l.split(/\s+/).map(t => {
      const [w, pos] = t.split(':')
      return { w: String(w || '').toLowerCase(), pos: normPos(pos) }
    }).filter(m => /^[a-z]+$/.test(m.w) && m.pos)
    if (members.length >= 2) out.push(members)
  }
  return out
}

/**
 * @param {object} a
 * @param {string} a.raw     data/wordforms.js
 * @param {Array}  a.base    words.base.json ({ id, h, f })
 * @param {object} [a.affix] data/affix.json ({ links, families })
 */
export function makeForms ({ raw, base, affix = { links: {}, families: {} } }) {
  const idOf = new Map(base.map(w => [w.h.toLowerCase(), w.id]))
  const headOf = new Map(base.map(w => [w.id, w.h.toLowerCase()]))
  const inflOf = new Map(base.map(w => [w.h.toLowerCase(), new Set((w.f || []).map(f => String(f).toLowerCase()))]))

  /** word → its family (array of { w, pos, id }) */
  const famOf = new Map()
  for (const members of parseFamilies(raw)) {
    const fam = members.map(m => ({ ...m, id: idOf.get(m.w) ?? null }))
    for (const m of fam) if (!famOf.has(m.w)) famOf.set(m.w, fam)
  }

  // the suffix graph: add what the table does not already hold
  const stemOf = id => (affix.links[id] ? affix.links[id].base : id)
  const viaAffix = new Map()   // stem id → [{ w, pos, id }]
  for (const [childId, d] of Object.entries(affix.links || {})) {
    const cid = Number(childId)
    const stem = d.base
    if (!headOf.has(cid) || !headOf.has(stem)) continue
    if (!viaAffix.has(stem)) viaAffix.set(stem, [{ w: headOf.get(stem), pos: '', id: stem }])
    viaAffix.get(stem).push({ w: headOf.get(cid), pos: normPos(d.pos), id: cid })
  }

  /** The family of a word, the word itself included. [] when it has none. */
  function familyOf (word) {
    const k = String(word || '').toLowerCase()
    const id = idOf.get(k)
    const stem = id != null ? stemOf(id) : null
    // a word the table does not list joins its stem's family there (hardly → hard's),
    // so the family is the same whichever member it is asked from
    const table = famOf.get(k) || (stem != null ? famOf.get(headOf.get(stem)) : null) || null
    const graph = stem != null ? viaAffix.get(stem) : null
    if (!table && !graph) return []
    const out = []
    const seen = new Set()
    for (const m of [...(table || []), ...(graph || [])]) {
      if (seen.has(m.w)) continue
      // The hand-written table outranks the suffix graph: a word the table
      // puts in ANOTHER family is not this one's relative (the graph reads
      // unlikely as unlike + ly), and where both know a word the table's
      // part of speech is the one that was checked by hand.
      const own = famOf.get(m.w)
      if (own && own !== table && m.w !== k) continue
      const pos = own?.find(x => x.w === m.w)?.pos || m.pos || ''
      seen.add(m.w); out.push({ w: m.w, pos, id: m.id ?? idOf.get(m.w) ?? null })
    }
    return out.length >= 2 ? out : []
  }

  /** Part of speech of a word as its family records it ('' when unknown). */
  function posOf (word) {
    const k = String(word || '').toLowerCase()
    return familyOf(k).find(m => m.w === k)?.pos || ''
  }

  /** Family members other than the word itself; different parts of speech first. */
  function siblings (word) {
    const k = String(word || '').toLowerCase()
    const mine = posOf(k)
    return familyOf(k)
      .filter(m => m.w !== k)
      .sort((a, b) => (a.pos === mine) - (b.pos === mine))
  }

  /**
   * Are two words so close that a Chinese gloss cannot tell them apart?
   * Same family, or one is an inflection of the other.
   */
  function related (a, b) {
    const x = String(a || '').toLowerCase(); const y = String(b || '').toLowerCase()
    if (!x || !y) return false
    if (x === y) return true
    if (inflOf.get(x)?.has(y) || inflOf.get(y)?.has(x)) return true
    // both ways: replace counts place as family, place does not count replace
    return familyOf(x).some(m => m.w === y) || familyOf(y).some(m => m.w === x)
  }

  return { familyOf, posOf, siblings, related, size: famOf.size }
}
