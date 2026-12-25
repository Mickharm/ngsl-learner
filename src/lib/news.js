/**
 * v9 — 「這次改了什麼」: what is different, told once to somebody who knew the app before (components/NewsCard.vue).
 *
 * Three people open the app one morning and the timetable is gone. The home page says why, once, until 知道了 is
 * tapped; that is kept in the synced settings (`news`: the version whose lines were read), so that it does not come
 * up again on a second device. It can be opened again from 我的.
 *
 * Every line must be true of the app as it is, and none of them is a list of features.
 */
export const NEWS = 9
export const NEWS_LINES = Object.freeze([
  '每天五站，順序隨你，做不完也沒關係。',
  '考卷不看星期幾了，滿 250 分就有一張。',
  '答錯馬上再練一題，拼字一段一段來。',
  '聽力從兩句話開始，故事整篇在同一頁。'
])

/**
 * Is there something to tell this learner? Not to somebody who has only just begun: nothing changed for them. Who
 * knew the app before has cards older than the day v9 was first opened (the anchor of the rounds, lib/round.js).
 *
 * @param {{ seen:number, rounds:Array<{ n:number, day:string }>, cards:Iterable<{ introducedAt:number|null }> }} a
 */
export function newsDue ({ seen, rounds, cards }) {
  if (Number(seen) >= NEWS) return false
  const days = (rounds || []).filter(r => r?.n === 0 && r.day).map(r => r.day).sort()
  if (!days.length) return false
  const start = new Date(`${days[0]}T00:00:00`).getTime()
  for (const c of cards || []) if (c.introducedAt && c.introducedAt < start) return true
  return false
}
