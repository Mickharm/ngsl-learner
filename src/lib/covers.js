/**
 * v8: the covers of the stories (s01…) and the series' episodes (d01…), by
 * id — painted pixel scenes, 450 px square (v8.0: shown up to 144 pt, 3 device px each). An id without a
 * picture (an episode added before its cover is) has none: the page shows its
 * emoji instead.
 */
const FILES = import.meta.glob('@/assets/art/covers/*.webp', { eager: true, import: 'default' })
const BY_ID = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [/([a-z]\d+)\.webp$/.exec(path)[1], url]))
export const coverOf = (id) => BY_ID[id] || null

/** The series' four people, as small pixel portraits (final/cast), by name. */
const FACES = import.meta.glob('@/assets/art/cast/*-face.png', { eager: true, import: 'default' })
const FACE_BY = Object.fromEntries(Object.entries(FACES).map(([path, url]) => [/(\w+)-face\.png$/.exec(path)[1], url]))
export const faceOf = (name) => FACE_BY[String(name).toLowerCase()] || null
