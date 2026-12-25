/**
 * The UI glyphs (導覽與功能圖示, v8): 15×15 pixel masks with two inks — the
 * dark ink at full strength, the light ink at 76% — as SVG paths, one unit per
 * art pixel. Drawn in currentColor, so a tab or a button colours them with CSS.
 * Generated from the icon set's masks (ui-mask-01…16); see components/ui/UiIcon.vue.
 */
export const UI = {
  // a Japanese house
  home: { w: 15, h: 15, d: 'M4 2h1v1h-1zM10 2h1v1h-1zM4 3h7v1h-7zM3 4h9v1h-9zM3 5h1v1h-1zM5 5h1v1h-1zM7 5h1v1h-1zM9 5h1v1h-1zM11 5h1v1h-1zM2 6h11v1h-11zM0 7h3v1h-3zM4 7h1v1h-1zM6 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h3v1h-3zM2 8h11v1h-11zM2 9h1v1h-1zM12 9h1v1h-1zM2 10h1v1h-1zM6 10h3v1h-3zM12 10h1v1h-1zM2 11h1v1h-1zM6 11h3v1h-3zM12 11h1v1h-1zM2 12h1v1h-1zM6 12h3v1h-3zM12 12h1v1h-1z', l: 'M4 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM10 5h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1zM7 7h1v1h-1zM9 7h1v1h-1zM11 7h1v1h-1zM3 9h9v1h-9zM3 10h1v1h-1zM5 10h1v1h-1zM9 10h1v1h-1zM11 10h1v1h-1zM3 11h3v1h-3zM9 11h3v1h-3zM3 12h3v1h-3zM9 12h3v1h-3z' },
  // three books on a shelf
  courses: { w: 15, h: 15, d: 'M7 2h2v1h-2zM6 3h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM6 5h3v1h-3zM6 6h3v1h-3zM6 7h3v1h-3zM6 8h3v1h-3zM6 9h3v1h-3zM1 10h13v1h-13zM1 11h13v1h-13z', l: 'M2 2h3v1h-3zM6 2h1v1h-1zM10 2h3v1h-3zM2 3h3v1h-3zM10 3h3v1h-3zM2 4h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1zM2 5h3v1h-3zM10 5h3v1h-3zM2 6h3v1h-3zM10 6h3v1h-3zM2 7h3v1h-3zM10 7h3v1h-3zM2 8h3v1h-3zM10 8h3v1h-3zM2 9h3v1h-3zM10 9h3v1h-3z' },
  // a game controller
  games: { w: 15, h: 15, d: 'M2 3h3v1h-3zM9 3h3v1h-3zM1 4h12v1h-12zM0 5h3v1h-3zM4 5h6v1h-6zM11 5h3v1h-3zM0 6h2v1h-2zM5 6h4v1h-4zM10 6h1v1h-1zM12 6h2v1h-2zM0 7h3v1h-3zM4 7h6v1h-6zM11 7h3v1h-3zM0 8h14v1h-14zM1 9h4v1h-4zM9 9h4v1h-4zM2 10h2v1h-2zM10 10h2v1h-2z' },
  // an open dictionary
  words: { w: 15, h: 15, d: 'M2 2h4v1h-4zM9 2h4v1h-4zM1 3h2v1h-2zM6 3h1v1h-1zM8 3h1v1h-1zM12 3h2v1h-2zM1 4h1v1h-1zM7 4h1v1h-1zM13 4h1v1h-1zM1 5h1v1h-1zM7 5h1v1h-1zM13 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM13 6h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1zM13 7h1v1h-1zM1 8h1v1h-1zM7 8h1v1h-1zM13 8h1v1h-1zM1 9h1v1h-1zM7 9h1v1h-1zM13 9h1v1h-1zM1 10h1v1h-1zM7 10h1v1h-1zM13 10h1v1h-1zM1 11h6v1h-6zM8 11h6v1h-6zM6 12h3v1h-3z', l: 'M3 3h3v1h-3zM9 3h3v1h-3zM2 4h5v1h-5zM8 4h5v1h-5zM2 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM12 5h1v1h-1zM2 6h5v1h-5zM8 6h5v1h-5zM2 7h1v1h-1zM6 7h1v1h-1zM8 7h1v1h-1zM12 7h1v1h-1zM2 8h5v1h-5zM8 8h5v1h-5zM2 9h1v1h-1zM6 9h1v1h-1zM8 9h1v1h-1zM12 9h1v1h-1zM2 10h5v1h-5zM8 10h5v1h-5zM7 11h1v1h-1z' },
  // head and shoulders
  me: { w: 15, h: 15, d: 'M5 2h4v1h-4zM4 3h6v1h-6zM4 4h6v1h-6zM4 5h6v1h-6zM5 6h4v1h-4zM6 7h2v1h-2z', l: 'M3 8h8v1h-8zM3 9h8v1h-8zM2 10h10v1h-10zM2 11h10v1h-10zM2 12h10v1h-10z' },
  // speaker
  speaker: { w: 15, h: 15, d: 'M9 2h2v1h-2zM8 3h3v1h-3zM7 4h4v1h-4zM4 5h7v1h-7zM4 6h7v1h-7zM4 7h7v1h-7zM4 8h7v1h-7zM7 9h4v1h-4zM8 10h3v1h-3zM9 11h2v1h-2z' },
  // speaker with sound waves
  speakerWaves: { w: 15, h: 15, d: 'M5 3h2v1h-2zM4 4h3v1h-3zM1 5h6v1h-6zM1 6h6v1h-6zM1 7h6v1h-6zM1 8h6v1h-6zM4 9h3v1h-3zM5 10h2v1h-2z', l: 'M10 3h2v1h-2zM11 4h2v1h-2zM8 5h2v1h-2zM12 5h1v1h-1zM9 6h1v1h-1zM12 6h1v1h-1zM9 7h1v1h-1zM12 7h1v1h-1zM8 8h2v1h-2zM12 8h1v1h-1zM11 9h2v1h-2zM10 10h1v1h-1z' },
  // headphones
  headphones: { w: 15, h: 15, d: 'M5 2h5v1h-5zM4 3h7v1h-7zM3 4h2v1h-2zM10 4h2v1h-2zM2 5h2v1h-2zM11 5h2v1h-2zM2 6h2v1h-2zM11 6h2v1h-2zM2 7h2v1h-2zM11 7h2v1h-2zM1 8h1v1h-1zM13 8h1v1h-1zM1 9h1v1h-1zM13 9h1v1h-1zM1 10h1v1h-1zM13 10h1v1h-1zM1 11h1v1h-1zM13 11h1v1h-1z', l: 'M2 8h3v1h-3zM10 8h3v1h-3zM2 9h3v1h-3zM10 9h3v1h-3zM2 10h3v1h-3zM10 10h3v1h-3zM2 11h3v1h-3zM10 11h3v1h-3zM2 12h3v1h-3zM10 12h3v1h-3z' },
  // full heart
  heart: { w: 15, h: 15, d: 'M3 2h3v1h-3zM9 2h3v1h-3zM2 3h5v1h-5zM8 3h5v1h-5zM1 4h13v1h-13zM1 5h13v1h-13zM1 6h13v1h-13zM2 7h11v1h-11zM3 8h9v1h-9zM4 9h7v1h-7zM5 10h5v1h-5zM6 11h3v1h-3zM7 12h1v1h-1z' },
  // empty heart
  heartEmpty: { w: 15, h: 15, d: 'M4 2h2v1h-2zM9 2h2v1h-2zM3 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM11 3h1v1h-1zM2 4h2v1h-2zM7 4h1v1h-1zM12 4h1v1h-1zM2 5h1v1h-1zM12 5h1v1h-1zM2 6h2v1h-2zM11 6h2v1h-2zM3 7h1v1h-1zM11 7h1v1h-1zM4 8h1v1h-1zM10 8h1v1h-1zM5 9h1v1h-1zM9 9h1v1h-1zM6 10h1v1h-1zM8 10h1v1h-1zM7 11h1v1h-1z' },
  // tick
  tick: { w: 15, h: 15, d: 'M11 3h2v1h-2zM10 4h3v1h-3zM9 5h3v1h-3zM2 6h2v1h-2zM7 6h4v1h-4zM1 7h4v1h-4zM6 7h4v1h-4zM1 8h7v1h-7zM2 9h5v1h-5zM3 10h3v1h-3zM4 11h1v1h-1z' },
  // speech bubble with a question mark
  ask: { w: 15, h: 15, d: 'M4 2h6v1h-6zM2 3h2v1h-2zM10 3h1v1h-1zM2 4h1v1h-1zM6 4h2v1h-2zM11 4h2v1h-2zM1 5h1v1h-1zM5 5h1v1h-1zM8 5h1v1h-1zM12 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM12 6h1v1h-1zM1 7h1v1h-1zM6 7h1v1h-1zM12 7h1v1h-1zM1 8h1v1h-1zM12 8h1v1h-1zM2 9h1v1h-1zM6 9h1v1h-1zM11 9h1v1h-1zM2 10h1v1h-1zM10 10h2v1h-2zM1 11h1v1h-1zM4 11h7v1h-7zM1 12h3v1h-3z' },
  // raindrop
  drop: { w: 15, h: 15, d: 'M7 1h1v1h-1zM7 2h1v1h-1zM6 3h3v1h-3zM6 4h3v1h-3zM5 5h5v1h-5zM5 6h5v1h-5zM4 7h7v1h-7zM4 8h7v1h-7zM4 9h7v1h-7zM4 10h7v1h-7zM5 11h5v1h-5zM6 12h3v1h-3z' },
  // building blocks
  blocks: { w: 15, h: 15, d: 'M1 7h2v1h-2zM4 7h2v1h-2zM0 8h7v1h-7zM0 9h7v1h-7zM0 10h7v1h-7zM0 11h7v1h-7z', l: 'M4 2h2v1h-2zM8 2h2v1h-2zM3 3h8v1h-8zM3 4h8v1h-8zM3 5h8v1h-8zM3 6h8v1h-8zM8 7h2v1h-2zM11 7h2v1h-2zM7 8h7v1h-7zM7 9h7v1h-7zM7 10h7v1h-7zM7 11h7v1h-7z' },
  // 2×2 grid
  grid: { w: 15, h: 15, d: 'M2 2h5v1h-5zM2 3h5v1h-5zM2 4h5v1h-5zM2 5h5v1h-5zM2 6h5v1h-5zM8 8h5v1h-5zM8 9h5v1h-5zM8 10h5v1h-5zM8 11h5v1h-5zM8 12h5v1h-5z', l: 'M8 2h5v1h-5zM8 3h5v1h-5zM8 4h5v1h-5zM8 5h5v1h-5zM8 6h5v1h-5zM2 8h5v1h-5zM2 9h5v1h-5zM2 10h5v1h-5zM2 11h5v1h-5zM2 12h5v1h-5z' },
  // play button in a circle
  play: { w: 15, h: 15, d: 'M5 1h5v1h-5zM3 2h2v1h-2zM10 2h2v1h-2zM2 3h2v1h-2zM11 3h2v1h-2zM2 4h1v1h-1zM6 4h1v1h-1zM12 4h1v1h-1zM1 5h1v1h-1zM6 5h3v1h-3zM13 5h1v1h-1zM1 6h1v1h-1zM6 6h4v1h-4zM13 6h1v1h-1zM1 7h1v1h-1zM6 7h3v1h-3zM13 7h1v1h-1zM1 8h1v1h-1zM6 8h2v1h-2zM13 8h1v1h-1zM2 9h1v1h-1zM6 9h1v1h-1zM12 9h1v1h-1zM2 10h2v1h-2zM11 10h2v1h-2zM3 11h2v1h-2zM10 11h2v1h-2zM5 12h5v1h-5z' },
}

/**
 * The small glyphs the icon set has no picture for (arrows, close, send, an
 * outside link, a warning), drawn here pixel by pixel on the same 15×15 grid
 * and with the same two-pixel strokes, so they sit with the set.
 * '#' dark ink, '+' light ink.
 */
const runsOf = (rows, ch) => {
  let d = ''
  rows.forEach((r, y) => { let x = 0; while (x < r.length) { if (r[x] !== ch) { x++; continue } let e = x; while (e < r.length && r[e] === ch) e++; d += `M${x} ${y}h${e - x}v1h${x - e}z`; x = e } })
  return d
}
const drawn = (rows) => ({ w: 15, h: 15, d: runsOf(rows, '#'), l: runsOf(rows, '+') || undefined })
Object.assign(UI, {
  chevR: drawn(['', '', '', '     ##', '      ##', '       ##', '        ##', '         ##', '        ##', '       ##', '      ##', '     ##']),
  chevL: drawn(['', '', '', '         ##', '        ##', '       ##', '      ##', '     ##', '      ##', '       ##', '        ##', '         ##']),
  chevD: drawn(['', '', '', '', '', '  ##       ##', '   ##     ##', '    ##   ##', '     ## ##', '      ###', '       #']),
  close: drawn(['', '', '', '   ##     ##', '    ##   ##', '     ## ##', '      ###', '      ###', '     ## ##', '    ##   ##', '   ##     ##']),
  send: drawn(['', '', '       #', '      ###', '     #####', '    ## # ##', '   ##  #  ##', '      ##', '      ##', '      ##', '      ##', '      ##', '      ##']),
  external: drawn(['', '', '        #####', '          ###', '         ## #', '  ####  ##  #', '  #    ##', '  #   ##', '  #  ##', '  #', '  #      #', '  #      #', '  ########']),
  bang: drawn(['', '', '     #####', '    #  #  #', '   #   #   #', '   #   #   #', '   #   #   #', '   #       #', '   #   #   #', '    #     #', '     #####']),
  dot: drawn(['', '', '', '', '', '', '      ###', '      ###', '      ###']),
  // reading aloud: go on, and pause (the set's `play` has a circle of its own, for a button that is not round)
  go: drawn(['', '', '', '    ##', '    ####', '    ######', '    ########', '    #########', '    ########', '    ######', '    ####', '    ##']),
  pause: drawn(['', '', '', '   ###   ###', '   ###   ###', '   ###   ###', '   ###   ###', '   ###   ###', '   ###   ###', '   ###   ###', '   ###   ###', '   ###   ###'])
})
