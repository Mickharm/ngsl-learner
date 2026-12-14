/**
 * Pacing: how much is actually being retained, and how many new words today
 * can afford. Pure.
 *
 * Two things the app could not answer before v6.1:
 *
 * 1. "Is it sticking?" The scheduler aims at 90% recall, but the only number
 *    on screen was the day's mixed accuracy — new-word practice and week-old
 *    reviews in one figure. Retention is a property of *reviews*: of the words
 *    that came back after a gap, what share was still there. It is measured
 *    here from the review log, per task, because recognising a word and
 *    spelling it are different memories and the weak one is where the time
 *    should go.
 *
 * 2. "Should I take new words today?" The daily count was a setting, and the
 *    summary screen told the learner in words when to lower it. A learner who
 *    is behind does not read that; they take eight new words on top of a
 *    queue that already does not fit in the day, and the queue is what kills
 *    a vocabulary habit. So the count is governed: a backlog or a retention
 *    slump lowers today's number, with the reason shown, and it comes back by
 *    itself. It is never raised automatically — more load is the learner's
 *    decision.
 *
 * v7.3 — the governor had no way back. "No new words until the backlog is
 * cleared" met three decks in which a placement test had made a thousand
 * cards fall due at once: the backlog was 11 to 56 times the daily cap and
 * grew faster than a day's reviews cleared it, so the count stayed at 0 for
 * five weeks and would have stayed there for good (simulated: 16 weeks, 0 new
 * words). Two changes, both here and in lib/lane.js:
 *   · `dueCount` is now the caller's count of the LEARNING LANE (words being
 *     learned), not of every due card: old cards waiting are not a reason to
 *     stop learning, new ones slipping are;
 *   · a floor — a quarter of the setting, every day, unless recent reviews
 *     are mostly wrong. A governor that can reach zero must not be able to
 *     stay there on its own.
 */

const DAY = 86400000
/** lib/srs.js GRADE: AGAIN 0 · HARD 1 · GOOD 2 · EASY 3 */
const GRADE_HARD = 1

/** A review row counts toward retention unless it was the same-sitting recall
 *  that ends Word Lab ('learn'): that is practice right after study, not a
 *  memory surviving a gap. */
const isRetentionRow = r => r && r.mode !== 'learn' && Number.isFinite(Number(r.grade))

/**
 * @param {Array<{grade:number, mode?:string, reviewed_at:string|number}>} rows
 * @param {{now?:number, days?:number, minSample?:number}} [opt]
 * @returns {{ n:number, retention:number|null, byMode:Record<string,{n:number, right:number, retention:number|null}> }}
 *   retention is null below minSample: a percentage of four answers is noise.
 */
export function measuredRetention (rows, { now = Date.now(), days = 30, minSample = 20 } = {}) {
  const since = now - days * DAY
  let n = 0, right = 0
  const byMode = {}
  for (const r of rows || []) {
    if (!isRetentionRow(r)) continue
    const at = typeof r.reviewed_at === 'number' ? r.reviewed_at : Date.parse(r.reviewed_at)
    if (!Number.isFinite(at) || at < since || at > now + DAY) continue
    const ok = Number(r.grade) >= GRADE_HARD  // HARD / GOOD / EASY: it was recalled; AGAIN (0) was not
    n++; if (ok) right++
    const m = r.mode || 'meaning'
    const b = (byMode[m] ||= { n: 0, right: 0, retention: null })
    b.n++; if (ok) b.right++
  }
  for (const b of Object.values(byMode)) b.retention = b.n >= Math.max(5, Math.floor(minSample / 4)) ? b.right / b.n : null
  return { n, retention: n >= minSample ? right / n : null, byMode }
}

export const PACE = Object.freeze({
  /** due cards beyond the day's review cap, as a multiple of the cap */
  BACKLOG_HALF: 1.0,
  BACKLOG_STOP: 1.5,
  /** 7-day measured retention; the ladder makes every success a harder task
   *  next time, so these sit well under the scheduler's 90% target */
  RETENTION_HALF: 0.65,
  RETENTION_QUARTER: 0.5,
  RETENTION_READY: 0.88,
  MIN_SAMPLE: 20,
  READY_SAMPLE: 40,
  /** v7.3: the least a day gives, as a share of the setting … */
  FLOOR_SHARE: 0.25,
  /** … unless fewer than this share of the last 7 days' reviews were right */
  FLOOR_RETENTION: 0.5
})

/** v7.3: the rules a stored day's pace was decided under; an older one is decided again (stores/session.js). */
export const PACE_VERSION = 2

/**
 * The day the rules changed — the app updated between two periods. Under the
 * old rules today had no new words, and walking past the empty lesson ticked
 * it off (LearnView marks an empty lesson done). If the pace decided again
 * gives some and none was learned yet, the lesson is open again; otherwise
 * the first day of the repair would be one more day without new words.
 *
 * @param {object|null} was   the stored pace that is being replaced
 * @param {object} now        the pace decided again
 * @param {{ learnedToday:number, learnDone:boolean }} day
 */
export function reopensLesson (was, now, { learnedToday = 0, learnDone = false } = {}) {
  if (!was || was.v === PACE_VERSION) return false          // nothing stored, or the same rules: the day is as it was left
  return !!learnDone && !(learnedToday > 0) && (now?.count || 0) > 0
}

/**
 * Today's new-word count.
 *
 * @param {object} a
 * @param {number} a.newPerDay     the learner's setting
 * @param {number} a.dueCount      due cards of the learning lane (lib/lane.js) — through 7.2, every due card
 * @param {number} a.reviewCap     reviews the day is allowed
 * @param {number|null} a.retention  measured over the last 7 days, or null
 * @param {number} a.sample        reviews that retention is measured on
 * @param {number} [a.dueAll]      every due card — only for the "doing well, take more" note: with a thousand
 *                                 old cards waiting, more new words are not the advice
 * @param {boolean} [a.auto=true]  the governor can be switched off in settings
 * @returns {{ count:number, base:number, reason:'manual'|'ok'|'backlog'|'retention'|'both'|'ready', note:string }}
 */
export function paceToday ({ newPerDay, dueCount = 0, dueAll = dueCount, reviewCap = 60, retention = null, sample = 0, auto = true }) {
  const base = Math.max(0, Math.round(Number(newPerDay) || 0))
  if (!auto || base === 0) return { count: base, base, reason: 'manual', note: '' }

  let count = base
  let backlog = false, slump = false
  const cap = Math.max(1, reviewCap)
  const ratio = dueCount / cap
  if (ratio > PACE.BACKLOG_STOP) { count = 0; backlog = true }
  else if (ratio > PACE.BACKLOG_HALF) { count = Math.min(count, Math.ceil(base / 2)); backlog = true }

  if (retention !== null && sample >= PACE.MIN_SAMPLE) {
    if (retention < PACE.RETENTION_QUARTER) { count = Math.min(count, Math.max(1, Math.ceil(base / 4))); slump = true }
    else if (retention < PACE.RETENTION_HALF) { count = Math.min(count, Math.ceil(base / 2)); slump = true }
  }
  // a backlog can stop new words outright; a slump alone never goes below 1
  if (!backlog && slump) count = Math.max(1, count)
  // v7.3: the floor. Whatever held the count down, a learner who is getting at least half of the recent
  // reviews right (or has too few to say) still meets a few new words every day.
  const known = retention !== null && sample >= PACE.MIN_SAMPLE
  if (!known || retention >= PACE.FLOOR_RETENTION) count = Math.max(count, Math.min(base, Math.ceil(base * PACE.FLOOR_SHARE)))
  // with a setting of 1 there is nothing to halve: say nothing rather than
  // announce a reduction that did not happen
  if (count >= base) { backlog = false; slump = false }

  const pct = retention === null ? '' : `${Math.round(retention * 100)}%`
  if (backlog && slump) {
    return { count, base, reason: 'both', note: `正在學的字有 ${dueCount} 個等著複習，超過一天的量，而且最近複習只答對 ${pct}：今天新字 ${count} 個（原本 ${base}）。` }
  }
  if (backlog) {
    // (a backlog alone never reaches 0 any more: the floor holds unless recent reviews are mostly wrong, and that is 'both')
    return { count, base, reason: 'backlog', note: `正在學的字有 ${dueCount} 個等著複習，超過一天的上限 ${cap} 個：今天新字 ${count} 個（原本 ${base}），先顧好它們。` }
  }
  if (slump) {
    return { count, base, reason: 'retention', note: `最近七天複習只答對 ${pct}：今天新字 ${count} 個（原本 ${base}），把時間留給複習。` }
  }
  if (retention !== null && sample >= PACE.READY_SAMPLE && retention >= PACE.RETENTION_READY && ratio <= 0.5 && Math.max(dueCount, dueAll) / cap <= 0.5) {
    return { count, base, reason: 'ready', note: `最近七天複習答對 ${pct}，複習量也不多：想快一點，可以到設定調高每日新字數。` }
  }
  return { count, base, reason: 'ok', note: '' }
}
