/**
 * The marks of a paper, and the weekly papers of v7 and v8 (settings.exams). Pure.
 *
 * Since v9 a paper comes with a round, not with the week (lib/round.js, lib/paper.js). The old rows stay in 統計
 * as they were written; nothing adds to them any more.
 */

/**
 * The weekly results of two copies of the settings, one row per week (v7.0.5).
 * A paper finished while its upload failed lives only in this device's copy;
 * the server's copy must not drop it.
 */
export function mergeExams (server = [], local = []) {
  const byWeek = new Map()
  for (const e of server || []) if (e?.week) byWeek.set(e.week, e)
  for (const e of local || []) if (e?.week && !byWeek.has(e.week)) byWeek.set(e.week, e)
  return [...byWeek.values()].sort((a, b) => (a.week < b.week ? -1 : 1)).slice(-60)
}

/** Four marks. Under 60 it is 閱, what a teacher stamps on a paper that has been read: 再 (again) was a verdict, and the paper is no test to be passed (v9). */
export const GRADES = Object.freeze([
  { min: 90, key: 'A', seal: '優' },
  { min: 75, key: 'B', seal: '良' },
  { min: 60, key: 'C', seal: '可' },
  { min: 0, key: 'D', seal: '閱' }
])
export const gradeOf = pct => GRADES.find(g => pct >= g.min) || GRADES[GRADES.length - 1]

/**
 * The colour of a grade's seal, the same on every screen (v8.0 QA): a paper that has been marked gets the
 * teacher's red, whatever the grade. The black (ink) seal is for a paper not yet taken (試).
 * (A seal under 40 pt is the small red ring in any case — components/ui/Seal.vue.)
 */
export const GRADE_SEAL_TONE = 'red'

/**
 * v9 — what a paper says, in one sentence: what stayed. The words lead; a paper without any counts its questions.
 * @param {Record<string,[number,number]>} sections  lib/paper.js scorePaper()
 */
export function keptLine (sections = {}) {
  const [right, total] = sections.words || [0, 0]
  if (!total) {
    const all = Object.values(sections)
    return `${all.reduce((a, s) => a + s[1], 0)} 題裡答對 ${all.reduce((a, s) => a + s[0], 0)} 題`
  }
  if (right === total) return `${total} 個字都記住了`
  return right ? `${total} 個字裡記住 ${right} 個` : `這 ${total} 個字會再回來`
}

/** One question of thirty: three or four marks. */
const NEAR = 4
/** The mark beside the last one's — only when that is good news, or none. A mark that fell is not pointed at. */
export function comparison (pct, last) {
  if (last == null) return ''
  const more = pct - last
  return more > 0 ? `比上一次多 ${more} 分` : more === 0 ? '和上一次一樣' : more >= -NEAR ? '和上一次差不多' : ''
}
