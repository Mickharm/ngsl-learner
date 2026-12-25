/**
 * v7.0.5 — the day's sentences, in the order the day will play them. (What the listening station plays:
 * lib/listenClips.js listenAhead.)
 *
 * On iOS 27 every sentence is made by Gemini TTS (lib/audioTts.js): 2.7–5.4 s
 * each, ten a minute per model. Through 7.0.4 a sentence was asked for when
 * its speaker button came on screen (and, from 7.0.1, only the first thirty
 * of those a day) — so the sentence on an answer sheet, asked for the moment
 * the sheet appeared, was still being made when it was tapped, and after the
 * thirtieth request of the day nothing was made ahead at all. "句子的語音播放
 * 現在都需要等一下" (2026-12-07).
 *
 * What a day will play is known when it starts: which words are due and which
 * sentence each will be asked with, the new words and their examples, the
 * listening, the lesson, the text. This lists them, station by station in the
 * suggested order, and session.warmDayAudio hands the list to the prefetcher's
 * lowest lane, which makes them at a steady pace from the first station on and
 * keeps them on the device (Cache Storage). By the time a screen needs a
 * sentence it has usually been ready for minutes. (v7.3: most of them are
 * recorded files by now; fetched ahead, the day also plays without a
 * connection.)
 *
 * Pure: the session store gathers the inputs; scripts/test-day-audio.mjs
 * checks that what is listed is exactly what the screens play.
 */
import { taskFor, readOut } from './tasks.js'
import { modeFor } from './wordsrs.js'
import { episodeAudio } from './series.js'

/** What GrammarView speaks for one line of a discovery set ("✗ He go (wrong)" → "He go"). */
export function discoverSpeech (s) {
  return /[a-z]{2}/i.test(s) ? String(s).replace(/^✗\s*/, '').replace(/\(.*?\)/g, '') : ''
}

/**
 * What the review says for each due word: the word, and the sentence or phrase that is read out once it has been
 * answered. Which one that is hangs on the card alone (lib/tasks.js `turn`), not on the set it is dealt to.
 *
 * @param {(headword:string) => object|null} a.find  the dictionary by headword
 */
export function reviewSounds ({ cards, wordOf, find, forms, frames }) {
  const out = []
  for (const card of cards || []) {
    const word = wordOf(card.wordId)
    const mode = word && modeFor(card, word)
    if (!mode) continue
    const t = taskFor({ word, mode, pool: [], forms, frames, wordOf: find, turn: card.reps || 0 })
    out.push(...new Set([t.headword, readOut(t)]))
  }
  return out
}

/**
 * A new word's screen: every word and its first sentence (the guess), then the other sentences and the phrases — those
 * are `later`: the day plan makes them after every other station's first
 * needs (they are tapped less, and there are many).
 */
export function learnTiers ({ ids, wordOf, collocOf = () => [] }) {
  const first = []
  const later = []
  for (const id of ids || []) {
    const w = wordOf(id)
    if (!w) continue
    const ex = (w.examples || []).slice(0, 3).map(e => e?.en).filter(Boolean)
    first.push(w.headword, ...ex.slice(0, 1))
    later.push(...ex.slice(1), ...collocOf(id))
  }
  return { first, later }
}
export function learnSentences (a) {
  const { first, later } = learnTiers(a)
  return [...first, ...later]
}

/**
 * The word-parts unit: its example words (PartsView's buttons, PartsGame's
 * items). Most are NGSL headwords with recorded files (skipped by the
 * prefetcher); the rest — classroom, birthday, password — are made by Gemini
 * like a sentence, and used to be made only when tapped.
 */
export function partsWords (unit) {
  return (unit?.ex || []).map(e => e?.[0]).filter(Boolean)
}

/** The grammar point: the discovery lines, then the examples. */
export function grammarSentences (point, studio) {
  if (!point) return []
  const shown = (studio?.[point.id]?.discover?.shown || []).map(discoverSpeech).filter(Boolean)
  return [...shown, ...(point.examples || []).map(e => e?.en).filter(Boolean)]
}

/** Every line of the story, page by page (read aloud and on each line's button). */
export function storySentences (story) {
  return (story?.pages || []).flatMap(p => (p.lines || []).map(l => l?.en)).filter(Boolean)
}

/**
 * v7.4 — the day's episode of the series: its lines first, each in its speaker's voice (the listening stage
 * plays them in a row, so they are what must not wait); the sayings and the reply items after the rest of
 * the day's first needs. `{ text, voice }` items: each voice is a clip of its own.
 */
export function seriesSentences (episode, cast) {
  const { lines, rest } = episodeAudio(episode, cast)
  return { first: lines, later: rest }
}

/**
 * The whole day: `parts` maps a station — or, where it takes turns, today's
 * type — to a function listing its sentences: a list, or `{ first, later }`.
 * Every station's list (or `first`) in the suggested order, then every
 * `later`; stations done or without anything today are left out; each clip
 * once.
 *
 * @param {{ stations: Array<{key:string, type?:string|null, state:string}>, parts: Record<string, () => Array|{first:Array, later:Array}> }} a
 */
export function dayAudioPlan ({ stations, parts }) {
  const out = []
  const seen = new Set()
  const add = list => {
    for (const it of list || []) {
      const k = typeof it === 'string' ? it : `${it.text}|${it.voice || it.pitch || 1}`
      if (seen.has(k)) continue
      seen.add(k)
      out.push(it)
    }
  }
  const later = []
  for (const s of stations || []) {
    const list = parts[s.type] || parts[s.key]
    if (!list || s.state === 'done' || s.state === 'empty') continue
    let got = []
    try { got = list() || [] } catch { got = [] }
    if (Array.isArray(got)) add(got)
    else { add(got.first); later.push(got.later) }
  }
  for (const l of later) add(l)
  return out
}
