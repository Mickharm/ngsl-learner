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

