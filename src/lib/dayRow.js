/**
 * daily_log rows (v7.0.5) — see stores/progress.js "Today's row".
 */
/**
 * A day's row with counts added (`adds`) and fields set (`sets`) on a device
 * that had not read it yet: counts are added to the server's, a number set is
 * the larger of the two (seconds studied, article score), a flag is on if it
 * is on in either. Pure; exported for scripts/test-day-row.mjs.
 */
export function mergeDayRow (server, { adds = {}, sets = {} } = {}, day, blank = d => ({ day: d })) {
  const out = { ...blank(day), ...(server || {}), day }
  for (const [k, v] of Object.entries(adds || {})) out[k] = (Number(out[k]) || 0) + (Number(v) || 0)
  for (const [k, v] of Object.entries(sets || {})) {
    if (typeof v === 'number') out[k] = Math.max(Number(out[k]) || 0, v)
    else if (typeof v === 'boolean') out[k] = !!out[k] || v
    else out[k] = v
  }
  return out
}

/** What a day counts: these only grow, and every device adds its own. */
const COUNTS = ['new_count', 'review_count', 'correct_count', 'total_count', 'grammar_correct', 'grammar_total', 'article_correct', 'article_total', 'seconds']
const num = v => Number(v) || 0
const sameCounts = (a, b) => COUNTS.every(k => num(a?.[k]) === num(b?.[k]))

/**
 * v9 — the server's row, and never less of any count than this device has seen there (`seen`). Counts only grow: a row
 * that has less was written over, by a tab of v8 still open somewhere (it writes the day whole, with its own counts,
 * every ten seconds) or by two devices in the same second. No row at all is another matter: the progress was reset.
 */
export function floorRow (server, seen) {
  if (!server || !seen) return server
  const out = { ...server }
  for (const k of COUNTS) if (num(seen[k]) > num(out[k])) out[k] = num(seen[k])
  return out
}
/** Does the server have less than it had? */
export const isBehind = (server, seen) => !!server && !!seen && COUNTS.some(k => num(server[k]) < num(seen[k]))

/**
 * v9 — one day on two devices.
 *
 * The row is written whole, and through v8 the last to write won: what the other device had added in the meantime
 * was gone. The points of a round are counted from these rows, so that is practice lost. Now the row is read first,
 * and what this device added since it last saw it (`base`) goes on top of what is there.
 *
 * `sent`: rows this device has written without hearing that they arrived. When the server's row is one of them, it
 * had — adding again would count it twice. (Not every row that waits in its queue: with ten answers waiting, one of
 * those rows is easily the same as what the other device has written, and that one's answers were taken for its own.)
 *
 * @param {object|null} server          the row as it is now
 * @param {object} a
 * @param {object} a.mine               the row as this device has it, its unsent answers included
 * @param {object|null} [a.base]        the server's row as this device last saw it; not known (queued by v8): the larger of each count
 * @param {object[]} [a.sent]
 */
export function rebaseDayRow (server, { mine, base = null, sent = [] }, day, blank = d => ({ day: d })) {
  const known = [base, ...sent].some(r => r && sameCounts(r, { ...blank(day), ...(server || {}) }))
  const theirs = { ...blank(day), ...(floorRow(server, base) || {}), day }
  const out = { ...theirs }
  for (const [k, v] of Object.entries(mine)) if (typeof v === 'boolean') out[k] = !!theirs[k] || v
  for (const k of COUNTS) {
    if (mine[k] == null) continue
    out[k] = known ? num(mine[k])
      : base ? num(theirs[k]) + Math.max(0, num(mine[k]) - num(base[k]))
        : Math.max(num(theirs[k]), num(mine[k]))
  }
  return out
}
