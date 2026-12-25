/**
 * v9 — the day. Pure.
 *
 * Until v8 a day was a chain of ten periods, each locked until the one before it was done, on a timetable by
 * weekday. Now it is five stations in a suggested order, and nothing is locked.
 *
 * What a day needs to decide once — how many new words, which words to review, which lesson, what to read — is
 * decided at the day's first look and kept with the day, so that working through the day never changes it: read
 * live, a finished lesson would put the next one on its row, and a reviewed word would make room for another.
 *
 * A day is kept on the device (stores/session.js):
 *
 *   done      { [station]: true }
 *   pace      how many new words (lib/pacing.js) · newIds  which, once the lesson has begun
 *   review    { warm: ids, due: ids }  the day's review: words of the old pile to warm up with, words due
 *   types     { lesson: { type, at, id, title }, read: … }   `at`: the turn it was picked at
 *   turned    { [station]: true }   its turn has moved on today
 *   part      { [station]: { done, total } }   as its screen last reported
 *   kept      { [key]: any }   a screen's own state
 *   seconds, startedAt, seriesId, coach, stockDone, stockBatch   as in v8
 *
 * What must be the same on every device comes from synced data instead: the words reviewed and learned today,
 * the points (lib/round.js) and the turns (settings.turns).
 */
import { inPile } from './inventory.js'
import { reviewedToday } from './wordsrs.js'

/* ---------------- dates ---------------- */

const pad = n => String(n).padStart(2, '0')
/** 'YYYY-MM-DD' where the learner is. */
export function localDay (t = Date.now()) {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
/** The midnight that ends a day. */
export function dayEnd (key) {
  const d = new Date(`${key}T00:00:00`)
  return d.setDate(d.getDate() + 1)
}
const dayNumber = key => Math.round(Date.parse(`${key}T00:00:00Z`) / 86400000)

/* ---------------- the five stations ---------------- */

/*
 * ?phase=1: opened as today's station. The same screens open from 課程 without it, as practice: they tick nothing
 * and hand on to nothing (v7.0.5).
 */
export const STATIONS = Object.freeze([
  { key: 'review', label: '複習', route: '/review' },
  { key: 'learn', label: '新單字', route: '/learn' },
  { key: 'listen', label: '聽力', route: '/listen?phase=1' },
  { key: 'lesson', label: '今日一課' },
  { key: 'read', label: '讀・看・說' }
])

/** What 今日一課 and 讀・看・說 can be, and the screen of each. */
export const TYPES = Object.freeze({
  grammar: { station: 'lesson', label: '文法', route: '/grammar?phase=1' },
  spelling: { station: 'lesson', label: '拼字規律', route: '/spelling?phase=1' },
  essentials: { station: 'lesson', label: '基礎知識', route: '/essentials?phase=1' },
  parts: { station: 'lesson', label: '字首字尾', route: '/parts?phase=1' },
  series: { station: 'read', label: '影集', route: '/series?phase=1' },
  story: { station: 'read', label: '故事', route: '/story?phase=1' },
  talk: { station: 'read', label: '主題對話', route: '/talk?phase=1' }
})

/** They take turns. A turn moves on when its station is finished (settings.turns), never with the calendar. */
export const TURNS = Object.freeze({
  lesson: ['grammar', 'spelling', 'essentials', 'grammar', 'spelling', 'parts'],
  read: ['series', 'story', 'series', 'talk']
})

/** Types whose screen does not exist yet: the rotation passes them over. */
export const NOT_BUILT = []

/** v8's period names that are not a station or a type of v9 (some screens still say them). */
const OLD_NAMES = Object.freeze({ write: 'read', article: 'read' })

/** The station a name belongs to: a station, a type or an old period name. null: not part of the day (games, 大掃除, the paper). */
export function stationOf (key) {
  if (STATIONS.some(s => s.key === key)) return key
  return TYPES[key]?.station || OLD_NAMES[key] || null
}

/**
 * What a rotating station is today: from its turn on, the first type that is built and has something to open.
 *
 * @param {'lesson'|'read'} station
 * @param {number} turn   settings.turns[station]: how many turns were taken so far
 * @param {(type:string) => ({ id?:string, title?:string }|null)} opens   null: nothing to open today
 * @param {string[]} [skip]
 * @returns {{ type:string, at:number, id:string|null, title:string }|null}
 */
export function pickType (station, turn, opens, skip = NOT_BUILT) {
  const cycle = TURNS[station] || []
  const from = Math.max(0, Math.floor(Number(turn) || 0))
  for (let at = from; at < from + cycle.length; at++) {
    const type = cycle[at % cycle.length]
    if (skip.includes(type)) continue
    const what = opens(type)
    if (what) return { type, at, id: what.id || null, title: what.title || '' }
  }
  return null
}

/* ---------------- a day's state ---------------- */

export const DAY_V = 9
export const blankDay = day => ({ v: DAY_V, day, done: {}, startedAt: null, seconds: 0 })

/** The stored day if it is today's (a v8 day is read as a v9 one), else a new one. */
export function readDay (raw, today) {
  if (!raw || raw.day !== today) return blankDay(today)
  const day = raw.v >= DAY_V ? raw : dayFromV8(raw)
  return { ...blankDay(today), ...day, done: { ...day.done } }
}

const V8_LESSONS = [['grammar', 'grammar'], ['essentials', 'essentials'], ['parts', 'parts']]
const V8_READS = [['series', 'series'], ['read', 'story'], ['write', 'talk']]

/**
 * The app updated in the middle of a day: what was done under v8 stays done, and nothing is asked twice. A
 * station done that way does not move its turn (it was not the turn's type), so it is written down as moved.
 */
export function dayFromV8 (raw) {
  const was = raw?.done || {}
  const day = blankDay(raw?.day)
  for (const k of ['startedAt', 'seconds', 'pace', 'newIds', 'coach', 'seriesId', 'stockDone', 'stockBatch']) if (raw?.[k] != null) day[k] = raw[k]
  for (const k of ['review', 'learn', 'listen']) if (was[k]) day.done[k] = true
  for (const [station, names] of [['lesson', V8_LESSONS], ['read', V8_READS]]) {
    const hit = names.find(([k]) => was[k])
    if (!hit) continue
    day.done[station] = true
    day.types = { ...day.types, [station]: { type: hit[1], at: null, id: null, title: '' } }
    day.turned = { ...day.turned, [station]: true }
  }
  // the old pile has been asked today: no warm-up on top of it
  if (was.stock || raw?.stockDone > 0) day.noWarm = true
  return day
}

/**
 * A station is finished: ticked, and its turn moved on — at most once a day, and only by the type the day was
 * given. The turn is counted from where that type was picked, so two devices finishing the same lesson move it
 * by one.
 *
 * @param {object} day
 * @param {string} key      a station, a type or an old period name
 * @param {object} [turns]  settings.turns
 * @returns {{ day:object, turns:object }}  the same objects when nothing changed
 */
export function finishStation (day, key, turns = {}) {
  const station = stationOf(key)
  if (!station) return { day, turns }
  const next = { ...day, done: { ...day.done, [station]: true } }
  const t = day.types?.[station]
  const asGiven = key === station || (key === 'write' ? 'talk' : key) === t?.type
  if (!t || t.at == null || day.turned?.[station] || !asGiven) return { day: next, turns }
  next.turned = { ...day.turned, [station]: true }
  return { day: next, turns: { ...turns, [station]: Math.max(Number(turns?.[station]) || 0, t.at + 1) } }
}

/* ---------------- the day's review ---------------- */

/** About how many words a set has … */
export const SET_WORDS = 12
/** … and how many of the old pile warm it up (two screens of five). */
export const WARM_WORDS = 10
export const setsOf = review => (review?.due?.length || review?.warm?.length ? Math.max(1, Math.round((review.due?.length || 0) / SET_WORDS)) : 0)

/**
 * The day's review, fixed. Nothing due although reviews were given today: the day's share was done on another
 * device, its warm-up too — nothing is left here.
 *
 * @param {object} a
 * @param {number[]} a.due      the words due before midnight, in order (lane.js orderReviews, the day's cap less what was given)
 * @param {number[]} [a.pile]   the old pile, weakest first (inventory.js pileOf)
 * @param {number} [a.given]    reviews given today before this
 * @param {boolean} [a.warm]    false: no warm-up today
 */
export function freezeReview ({ due, pile = [], given = 0, warm = true }) {
  const review = { warm: [], due: [...due] }
  if (warm && (due.length || !(given > 0))) review.warm = pile.slice(0, Math.max(1, Math.round(due.length / SET_WORDS)) * WARM_WORDS)
  return review
}

/**
 * What is left of it now: a word reviewed meanwhile (another device, the paper) or no longer held is not asked;
 * a pile word that has been answered has left the pile.
 *
 * "Due" is by the end of the day, as the list was fixed: a word due at noon is asked at nine in the morning too.
 */
export function reviewTodo (review, { cardOf, now, placed }) {
  const end = dayEnd(localDay(now))
  return {
    warm: (review?.warm || []).filter(id => inPile(cardOf(id), now, placed)),
    due: (review?.due || []).filter(id => { const c = cardOf(id); return !!c && c.dueAt < end && !reviewedToday(c, now) })
  }
}

/** How many sets are behind, by the words reviewed — until the review screen says it itself (setPart). */
export function reviewPart (review, todo) {
  const total = setsOf(review)
  if (!total) return null
  const [all, left] = review.due.length ? [review.due.length, todo.due.length] : [review.warm.length, todo.warm.length]
  return { done: left ? Math.min(total - 1, Math.floor((all - left) / all * total)) : total, total }
}

/* ---------------- the list the home page shows ---------------- */

/**
 * @param {object} day
 * @param {Record<string, { title?:string, minutes?:number, empty?:boolean, done?:boolean, begun?:boolean, part?:object|null }>} facts
 *   what each station has today, from the stores. `done`: finished by what the synced data says (all words reviewed)
 * @returns {Array<{ key, label, type, title, route, minutes, state:'todo'|'part'|'done'|'empty', part }>}
 */
export function buildStations (day, facts) {
  return STATIONS.map(s => {
    const f = facts[s.key] || {}
    const type = day.types?.[s.key]?.type || null
    const part = day.part?.[s.key] || f.part || null
    const state = day.done?.[s.key] || f.done ? 'done' : f.empty ? 'empty' : f.begun || part?.done > 0 ? 'part' : 'todo'
    return {
      key: s.key, label: s.label, type, title: f.title || '',
      route: type ? TYPES[type].route : s.route || '/courses',
      // whole minutes, so that the list adds up to the total shown above it; never 0 for something to do
      minutes: f.minutes > 0 ? Math.max(1, Math.round(f.minutes)) : 0, state, part
    }
  })
}

export const isLeft = s => s.state === 'todo' || s.state === 'part'

/** The first station left after `key`, wrapping round; the station itself comes last. An unknown key starts at the top. */
export function nextAfter (stations, key) {
  const i = stations.findIndex(s => s.key === key)
  return [...stations.slice(i + 1), ...stations.slice(0, i + 1)].find(isLeft) || null
}

/* ---------------- days practised (daily_log rows by day, lib/round.js daysWith) ---------------- */

const num = v => Number(v) || 0
/** Was anything done that day? A minute with a lesson open counts: 大掃除 has no answers in the day's row. */
export const practised = row => !!row && (num(row.total_count) + num(row.grammar_total) + num(row.article_total) > 0 || num(row.seconds) >= 60)

/** 「這個月練了 N 天」 */
export function daysThisMonth (days, today) {
  let n = 0
  for (const [day, row] of days) if (day.slice(0, 7) === today.slice(0, 7) && day <= today && practised(row)) n++
  return n
}

/** Whole days away before today: 0 after a day practised yesterday; null for somebody who has only just begun. */
export function daysAway (days, today) {
  let last = ''
  for (const [day, row] of days) if (day < today && day > last && practised(row)) last = day
  return last ? dayNumber(today) - dayNumber(last) - 1 : null
}
/** Away this long: 「歡迎回來。今天和平常一樣，不用補。」 */
export const WELCOME_AFTER = 3

/* ---------------- what the day leaves behind (/done) ---------------- */

const SPELLED = ['chunk', 'spell', 'cloze']
const right = r => Number(r.grade) > 0
const timeOf = r => (typeof r.reviewed_at === 'number' ? r.reviewed_at : Date.parse(r.reviewed_at))

/** The words missed today, the latest first. @param {Array} reviews  review_log rows */
export function missedToday (reviews, now = Date.now()) {
  const today = localDay(now)
  const rows = (reviews || []).filter(r => !right(r) && localDay(timeOf(r)) === today)
  return [...new Set(rows.sort((a, b) => timeOf(b) - timeOf(a)).map(r => r.word_id))]
}

/**
 * Words spelled right today for the first time. The log goes back 30 days; a word with more than two answers
 * from before that may have been spelled then (the earliest a word is spelled is its third answer), so it is
 * not claimed.
 */
export function firstSpelled (reviews, cardOf, now = Date.now()) {
  const today = localDay(now)
  const by = new Map()
  for (const r of reviews || []) by.set(r.word_id, [...(by.get(r.word_id) || []), r])
  const out = []
  for (const [id, rows] of by) {
    const spelled = rows.filter(r => SPELLED.includes(r.mode) && right(r))
    if (!spelled.length || spelled.some(r => localDay(timeOf(r)) !== today)) continue
    if ((cardOf(id)?.reps || 0) - rows.length <= 2) out.push(id)
  }
  return out
}
