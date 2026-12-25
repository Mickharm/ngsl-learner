/**
 * v9 — the listening ladder. Pure.
 *
 * Until v8 listening began with sentences of today's words and episodes of twenty lines, and somebody who follows
 * nothing without the text had nowhere to start. Now it starts with two lines, and every clip is taken apart the
 * same way: what is it about, which words were there, one detail, and only then the text (views/ListenView.vue).
 *
 *   level 1   two lines       three clips a day
 *   level 2   four lines      two
 *   level 3   one scene of an episode already watched
 *
 * settings.listen (synced; lib/settingsMerge.js puts the copies of two devices together):
 *
 *   lv     the level
 *   at     when something in here last changed
 *   log    the last twelve results, { c: clip, l: its level, ok: 1 | 0, d: day number, s: 1 when today's station asked it }
 *   run    how many of them have come since the level changed: only those decide about the next change. Without it
 *          the four good ones that led up would lead up again, right after a step down
 *   seen   { [clip]: day number it was last heard }
 */
import { hashSeed, shuffle } from './game.js'

export const TOP = 3
/** n: clips a day · name: what one clip is, in words */
export const LEVELS = Object.freeze({
  1: { n: 3, name: '兩句話' },
  2: { n: 2, name: '四句話' },
  3: { n: 1, name: '影集的一小段' }
})
export const LOG_MAX = 12
/** A clip comes back after this many days at the earliest. */
export const BACK_DAYS = 10

/** The recorded voice of each person: the cast of the series (data/series.js, which is too big to load for this). */
export const VOICE = Object.freeze({ Emma: 'normal', Kai: 'second', Ray: 'third', Lin: 'fourth' })

export const dayNo = key => Math.round(Date.parse(`${key}T00:00:00Z`) / 86400000)
const clamp = lv => Math.min(TOP, Math.max(1, Math.round(Number(lv)) || 1))
export const levelOf = listen => clamp(listen?.lv)

/** The state with every field there, whatever an older copy lacks. */
export function stateOf (listen) {
  const log = Array.isArray(listen?.log) ? listen.log : []
  return { ...listen, lv: levelOf(listen), at: Number(listen?.at) || 0, log, run: Math.min(log.length, Number(listen?.run ?? log.length) || 0), seen: listen?.seen || {} }
}

/* ---------------- a clip ---------------- */

/** Every line with its voice: what is played, and fetched ahead. */
export const soundsOf = clip => (clip?.lines || []).map(l => ({ text: l.en, voice: VOICE[l.who] || 'normal' }))
/** Who speaks, in the order they begin. */
export const peopleOf = clip => [...new Set((clip?.lines || []).map(l => l.who))]
/** 「咖啡店裡，Emma 和 Kai。」 → the place, and what is said beyond the names (「留言的是 Emma」): the people are shown as portraits. */
export function sceneOf (clip) {
  const [place = '', , ...rest] = String(clip?.ctx_zh || '').split(/[，。]/)
  return { place, note: rest.filter(Boolean).join('，') }
}
const sizeOf = clip => (clip.lines || []).reduce((n, l) => n + l.en.split(/\s+/).length, 0)

const esc = w => String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// [1] what is before the word, [2] the word. (No lookbehind: iPhones before iOS 16.4 do not know it.)
const wordRe = words => new RegExp(`(^|[^A-Za-z'’])(${words.map(esc).join('|')})(?![A-Za-z'’])`, 'i')
/** The first line that has the word, or -1: it was not said. */
export const lineWith = (clip, word) => (clip?.lines || []).findIndex(l => wordRe([word]).test(l.en))
/** A line in pieces, the given words apart: [{ t, w: the word as given, or '' }]. */
export function cutLine (en, words) {
  const out = []
  for (let rest = String(en); rest;) {
    const m = words?.length ? rest.match(wordRe(words)) : null
    if (!m) { out.push({ t: rest, w: '' }); break }
    const at = m.index + m[1].length
    if (at) out.push({ t: rest.slice(0, at), w: '' })
    out.push({ t: m[2], w: words.find(w => w.toLowerCase() === m[2].toLowerCase()) })
    rest = rest.slice(at + m[2].length)
  }
  return out
}

/** The words to choose from, said and not said mixed (the data lists the said ones first); the same order after a reload. */
export const chipsOf = (clip, day) => shuffle([...clip.keys, ...clip.decoys], hashSeed(`${clip.id}|${day}`))

/** @returns {{ found: string[], missed: string[], wrong: string[], ok: boolean }} ok: two thirds found, at most one that was not said */
export function markWords (clip, picked) {
  const found = clip.keys.filter(w => picked.includes(w))
  const wrong = clip.decoys.filter(w => picked.includes(w))
  return { found, missed: clip.keys.filter(w => !picked.includes(w)), wrong, ok: found.length * 3 >= clip.keys.length * 2 && wrong.length <= 1 }
}

/** A clip is understood when the detail is right, and what it was about or the words. */
export const isGood = ({ topic, words, detail }) => !!detail && (!!topic || !!words)

/** 26 characters: what every reason line may have. */
const REASON = 26
/** Why it is that answer: who says so, in Chinese. A long line stands under its English instead (`zh`). */
export function sayingOf (line) {
  const whole = `${line.who} 說：${line.zh}`
  return whole.length <= REASON ? { reason: whole, zh: '' } : { reason: `聽 ${line.who} 說的這一句。`, zh: line.zh }
}

/**
 * The scenes of the episodes this learner has watched, as clips of level 3.
 * @param {Array} scenes    data/clips-series.js: a clip without its lines
 * @param {Array} episodes  data/series.js
 * @param {object} watched  session.seriesLog
 */
export function sceneClips (scenes, episodes, watched) {
  return (scenes || []).filter(s => watched?.[s.ep]?.stars >= 1)
    .map(s => ({ ...s, level: 3, lines: (episodes || []).find(e => e.id === s.ep)?.pages?.[s.page]?.lines || [] }))
    .filter(s => s.lines.length)
}

/* ---------------- which clips today ---------------- */

/**
 * The clips of one sitting.
 *
 * First what has not been heard at the learner's level, somewhere else than the last ones. When that runs out before
 * the learner climbs, clips of ten days ago and more come back (with their second question), and between them the
 * easiest of the next level. Something is always found: a station without a clip would hold the day.
 *
 * @param {object} a
 * @param {Array} a.clips     all there are for this learner (with sceneClips)
 * @param {object} a.listen   settings.listen
 * @param {number} a.day      dayNo of today
 * @param {number} [a.lv]     another level than the learner's
 * @param {string[]} [a.skip] not these: promised elsewhere (the open paper, today's station)
 * @param {number} [a.room]   how much of a sitting to fill, 1 the whole
 * @returns {Array<{ id:string, q:number }>}  q: which of its two detail questions
 */
export function dealClips ({ clips, listen, day, lv = levelOf(listen), skip = [], room = 1 }) {
  const { seen, log } = stateOf(listen)
  const taken = new Set(skip)
  const places = log.slice(-3).map(e => clips.find(c => c.id === e.c)?.place).filter(Boolean)
  const costOf = c => 1 / LEVELS[c.level].n
  const at = (l, isSeen) => clips.filter(c => c.level === l && !taken.has(c.id) && (seen[c.id] != null) === isSeen)
  const elsewhere = list => list.find(c => !places.includes(c.place)) || list[0]
  const oldest = list => [...list].sort((a, b) => seen[a.id] - seen[b.id])[0]
  const back = l => oldest(at(l, true).filter(c => day - seen[c.id] >= BACK_DAYS))
  const picks = []
  let left = room
  let turn = day          // which of the two comes first changes from day to day

  const next = () => {
    const own = elsewhere(at(lv, false))
    if (own) return own
    const fits = c => !!c && costOf(c) <= left + 0.2
    const up = at(lv + 1, false).filter(fits).sort((a, b) => sizeOf(a) - sizeOf(b))[0]
    const again = back(lv)
    if (up && again) return turn++ % 2 ? up : again
    if (up || again) return up || again
    // nothing of the level and nothing new above it (an episode has to be watched before its scenes): what is easier,
    // what was harder some time ago, and in the end whatever was heard longest ago
    for (let l = lv - 1; l > 0; l--) { const c = elsewhere(at(l, false)) || back(l); if (c) return c }
    if (fits(back(lv + 1))) return back(lv + 1)
    return oldest(clips.filter(c => c.level <= lv && !taken.has(c.id) && seen[c.id] != null)) || at(lv + 1, false)[0]
  }
  while (left > 0.2) {
    const c = next()
    if (!c) break
    picks.push({ id: c.id, q: seen[c.id] != null && c.details[1] ? 1 : 0 })
    taken.add(c.id)
    places.push(c.place)
    left -= costOf(c)
  }
  return picks
}

/** What is left of a sitting when the level is changed by hand in the middle of it: at least one more, unless it was the last. */
export function roomLeft ({ done, total, lv }) {
  if (done >= total) return 0
  const n = LEVELS[clamp(lv)].n
  return Math.max(1, Math.floor((total - done) / total * n)) / n
}

/** How much of today's station the results hold, 1 the whole. (On another device, then: this one keeps its own clips.) */
export const sittingShare = (listen, day) => Math.min(1, stateOf(listen).log.reduce((a, e) => a + (e.d === day && e.s ? 1 / LEVELS[clamp(e.l)].n : 0), 0))
export const sittingDone = (listen, day) => sittingShare(listen, day) > 0.8

/* ---------------- up and down ---------------- */

/** Which way the results since the last change point: 1, 0 or -1. A harder clip understood counts, one not understood does not; an easier one the other way round. */
function pull ({ lv, log, run }) {
  const now = (run ? log.slice(-run) : []).filter(e => e.l === lv || (e.l > lv ? e.ok : !e.ok))
  if (lv < TOP && now.slice(-5).filter(e => e.ok).length >= 4) return 1
  if (lv > 1 && now.slice(-4).filter(e => !e.ok).length >= 3) return -1
  return 0
}

/** One clip more is behind the learner. @returns the new settings.listen */
export function withResult (listen, { id, level, good, day, now, station = false }) {
  const s = stateOf(listen)
  const next = {
    ...s, at: now, run: Math.min(LOG_MAX, s.run + 1), seen: { ...s.seen, [id]: day },
    log: [...s.log, { c: id, l: level, ok: good ? 1 : 0, d: day, ...(station ? { s: 1 } : {}) }].slice(-LOG_MAX)
  }
  const step = pull(next)
  return step ? { ...next, lv: next.lv + step, run: 0 } : next
}

/** 「太簡單」 / 「太難」 after a clip of this level: one step from there — not a second one, if the results have just made it. */
export function withStep (listen, { level, step, now }) {
  const s = stateOf(listen)
  const lv = step > 0 ? Math.max(s.lv, clamp(level + 1)) : Math.min(s.lv, clamp(level - 1))
  return lv === s.lv ? s : { ...s, lv, at: now, run: 0 }
}

/** Heard somewhere else (the paper): not new any more, and nothing said about the level. */
export const withHeard = (listen, id, day) => { const s = stateOf(listen); return { ...s, seen: { ...s.seen, [id]: day } } }
