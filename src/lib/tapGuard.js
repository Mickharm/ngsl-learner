/**
 * v7.3 — taps that land on what replaced the thing that was tapped.
 *
 * When an item is passed over (its sound never came), the next item is on the
 * screen at once and the layout under the finger has changed: the second tap
 * of a double tap answered the next item unheard — or landed on the button that
 * leaves the station. After a pass-over, answers and skips are not
 * taken for a moment. One clock for the whole app, because the next item may
 * be drawn by another instance of the component.
 */
let until = 0

export const HOLD_MS = 450

/** Start (or extend) the moment in which taps are not taken. */
export function holdTaps (ms = HOLD_MS, now = Date.now()) {
  until = Math.max(until, now + ms)
  // read by the robot (scripts/robot), which waits for this moment instead of sleeping
  if (typeof window !== 'undefined') window.__tapsHeld = until
}

/** Is a tap arriving now to be ignored? */
export function tapsHeld (now = Date.now()) { return now < until }
