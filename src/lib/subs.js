/**
 * v9 — how the learner stands with every sub-rule of the lessons. Pure; the record lives on the device
 * (IndexedDB `subs:<uid>`, stores/lessons.js).
 *
 *   { 'g07:b': { right, wrong, clean, day, asked, miss } }
 *
 *   right, wrong   answers in all
 *   clean          right answers in a row since the last miss, on later days: straight after a mistake the reason
 *                  is still on the learner's mind, which proves nothing
 *   day            when it was last asked, 'YYYY-MM-DD' …
 *   asked          … and which questions that day: none comes twice in a day, and the next lesson takes others
 *   miss           questions missed and not put right since (the oldest first): they come first
 */
const KEEP = 6

export const refOf = (unit, sub) => `${unit}:${sub}`

/** The record with one more answer in it. */
export function noteAnswer (subs, { ref, key, right, day }) {
  const was = subs?.[ref] || { right: 0, wrong: 0, clean: 0, day: '', asked: [], miss: [] }
  const sameDay = was.day === day
  const missedToday = sameDay && was.wrong > 0 && was.clean === 0
  return {
    ...subs,
    [ref]: {
      right: was.right + (right ? 1 : 0),
      wrong: was.wrong + (right ? 0 : 1),
      clean: !right ? 0 : missedToday ? was.clean : was.clean + 1,
      day,
      asked: [...(sameDay ? was.asked : []).filter(k => k !== key), key],
      miss: [...was.miss.filter(k => k !== key), ...(right ? [] : [key])].slice(-KEEP)
    }
  }
}

/** A question put as the example after a mistake: seen today, but its answer says nothing about the rule. */
export function noteShown (subs, { ref, key, day }) {
  const was = subs?.[ref]
  if (!was) return subs || {}
  return { ...subs, [ref]: { ...was, day, asked: [...(was.day === day ? was.asked : []).filter(k => k !== key), key] } }
}

/** Weak: missed at least once and not answered right twice since. */
export const isWeak = s => !!s && s.wrong > 0 && s.clean < 2

/** The weak sub-rules of these units, the one not asked longest first. @returns {Array<{ unit:string, sub:string, day:string }>} */
export function weakSubs (subs, units) {
  const has = new Set(units)
  return Object.entries(subs || {})
    .map(([ref, s]) => { const at = ref.indexOf(':'); return { unit: ref.slice(0, at), sub: ref.slice(at + 1), day: s.day, weak: isWeak(s) } })
    .filter(s => s.weak && has.has(s.unit))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
}
