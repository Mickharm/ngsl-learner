/**
 * v8: where things are on the sprite sheets (final/chars/chars.json,
 * final/deer/deer.json) — kept apart from the drawing so a test can check
 * them against the pictures (scripts/test-art.mjs).
 */
/**
 * The sprite sheets' frames (final/chars/chars.json): where each frame is on
 * its sheet, and the point between the feet that stands on the ground.
 */
const F = (x, y, w, h, fx, fy) => ({ x, y, w, h, fx, fy })
export const FRAMES = {
  him: { front: F(0, 1, 23, 46, 12, 45), side: F(25, 0, 23, 47, 12, 46), back: F(50, 0, 23, 47, 11, 46), joy: F(75, 1, 28, 46, 14, 45), sit: F(105, 0, 24, 47, 20, 46), read: F(131, 1, 23, 46, 11, 45), walk1: F(156, 1, 24, 46, 11, 45), walk2: F(182, 1, 23, 46, 11, 45), walk3: F(207, 1, 23, 46, 12, 45), walk4: F(232, 1, 23, 46, 11, 45) },
  her: { front: F(0, 0, 24, 46, 12, 45), side: F(26, 0, 23, 46, 11, 45), back: F(51, 0, 23, 46, 11, 45), joy: F(76, 0, 30, 46, 15, 45), sit: F(108, 0, 24, 46, 19, 45), read: F(134, 0, 24, 46, 13, 45), walk1: F(160, 0, 24, 46, 12, 45), walk2: F(186, 0, 24, 46, 12, 45), walk3: F(212, 0, 25, 46, 13, 45), walk4: F(239, 0, 23, 46, 9, 45) },
  cat: { sitFront: F(0, 1, 19, 28, 9, 27), sitSide: F(21, 0, 21, 29, 10, 28), sleep: F(44, 10, 29, 19, 12, 18), standSide: F(75, 2, 37, 27, 22, 26), standTailUp: F(114, 1, 33, 28, 14, 27), paw: F(149, 2, 18, 27, 9, 26), walk1: F(169, 5, 46, 24, 25, 23), walk2: F(217, 5, 42, 24, 19, 23), walk3: F(261, 5, 43, 24, 22, 23), walk4: F(306, 4, 41, 25, 20, 24) }
}
// whole pictures used as one sprite, with their foot point (deer.json; the bubbles' tail is low left)
export const WHOLE = { stag: [13, 37], doe: [13, 32], doeDown: [13, 22], doeGraze: [18, 23] }
export const BUBBLE_OF = { book: '01', abc: '02', heart: '03', note: '04', zzz: '05', sweat: '06', bang: '06', anger: '07', matcha: '08', dango: '09', star: '10' }

