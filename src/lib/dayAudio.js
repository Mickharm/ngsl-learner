/**
 * v7.0.5 — the day's sentences, in the order the day will play them.
 *
 * On iOS 27 every sentence is made by Gemini TTS (lib/audioTts.js): 2.7–5.4 s
 * each, ten a minute per model. Through 7.0.4 a sentence was asked for when
 * its speaker button came on screen (and, from 7.0.1, only the first thirty
 * of those a day) — so the sentence on an answer sheet, asked for the moment
 * the sheet appeared, was still being made when it was tapped, and after the
 * thirtieth request of the day nothing was made ahead at all. "句子的語音播放
 * 現在都需要等一下" (2026-12-07).
 *
 * The day's timetable is known when it starts: which words are due and which
 * sentence each will be asked with, the new words and their examples, the
 * grammar point, the story, the listening round. This lists them, phase by
 * phase in the order of the day, and session.warmDayAudio hands the list to
 * the prefetcher's lowest lane, which makes them at a steady pace from the
 * first period on and keeps them on the device (Cache Storage). By the time a
 * screen needs a sentence it has usually been ready for minutes.
 *
 * Pure: the session store gathers the inputs; scripts/test-day-audio.mjs
 * checks that what is listed is exactly what the screens play.
 */
import { taskFor } from './tasks.js'
import { modeFor } from './wordsrs.js'
import { buildListenRound, listenChoices } from './listening.js'
import { selectPart2, layoutPart2, lineOf } from './part2.js'
import { episodeAudio } from './series.js'

/** What GrammarView speaks for one line of a discovery set ("✗ He go (wrong)" → "He go"). */
export function discoverSpeech (s) {
  return /[a-z]{2}/i.test(s) ? String(s).replace(/^✗\s*/, '').replace(/\(.*?\)/g, '') : ''
}

/**
 * The sentence each due word will be asked with — ReviewView fixes mode, seed
 * and turn the same way — which is also the sentence on its answer sheet.
 */
export function reviewSentences ({ cards, wordOf, forms, frames }) {
  const out = []
  for (const card of cards || []) {
    const word = wordOf(card.wordId)
    if (!word?.meanings?.length) continue
    const turn = card.reps || 0
    const mode = modeFor(card, word) || 'meaning'
    try {
      const t = taskFor({ word, mode, pool: [], forms, frames, seed: card.wordId * 31 + turn, turn })
      if (t.sentence?.en) out.push(t.sentence.en)
    } catch { /* a word the task cannot be built for is asked as a plain choice: nothing to say */ }
  }
  return out
}

/**
 * A new word's screen: the first sentence of every word (the guess, and the
 * one the recall spells), then the other sentences and the phrases — those
 * are `later`: the day plan makes them after every other period's first
 * needs (they are tapped less, and there are many).
 */
export function learnTiers ({ ids, wordOf, collocOf = () => [] }) {
  const first = []
  const later = []
  for (const id of ids || []) {
    const w = wordOf(id)
    if (!w) continue
    const ex = (w.examples || []).slice(0, 3).map(e => e?.en).filter(Boolean)
    if (ex[0]) first.push(ex[0])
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
 * The listening round and the 應答聽力 items exactly as ListenView builds them
 * (same inputs, same seed). Part 2 lines are `{ text, pitch }`: the second
 * speaker has another voice, and so another clip.
 */
export function listenSentences ({ dayWords, pool, count, part2, part2Count, part2Log = {}, known, lookup, seed }) {
  const round = count && dayWords?.length >= 2 ? buildListenRound(dayWords, pool, { count, seed }) : []
  const picked = part2?.length && part2Count
    ? selectPart2(part2, { log: part2Log, known, lookup, n: part2Count, seed })
    : []
  const laid = picked.map((it, i) => layoutPart2(it, seed + i * 13 + (part2Log[it.id]?.right || 0) + (part2Log[it.id]?.wrong || 0)))
  return [
    ...round.map(it => it.audio),
    ...laid.flatMap(it => ['q', ...it.options.map((_, i) => i)].map(which => lineOf(it, which)))
  ].filter(Boolean)
}

/**
 * v7.3 — everything the listening round MAY play for these words: each word
 * and every sentence of it a round can use. The round itself depends on a
 * shuffle of the day's words, and a card falling due at noon reshuffles which
 * word carries which kind of item; these are recorded files, a few kilobytes
 * each, so the whole set is fetched and the shuffle stops mattering.
 */
export function listenWarm ({ dayWords }) {
  const out = []
  for (const w of dayWords || []) {
    if (w?.headword) out.push(w.headword)
    for (const e of listenChoices(w)) out.push(e.en)
  }
  return out
}

/** The weekend paper: the sentences its dictation items play, in the paper's order. */
export function examSentences ({ paper, wordOf, forms, frames }) {
  const out = []
  for (const s of paper?.sections || []) {
    for (const it of s.items || []) {
      if (it.type !== 'word' || it.mode !== 'dictation') continue
      const word = wordOf(it.wordId)
      if (!word?.meanings?.length) continue
      try {
        const t = taskFor({ word, mode: 'dictation', pool: [], forms, frames, seed: it.seed, turn: it.turn })
        if (t.kind === 'dictation' && t.sentence?.en) out.push(t.sentence.en)
      } catch { /* nothing to say */ }
    }
  }
  return out
}

/**
 * The whole day: `parts` maps a phase key to a function listing its sentences
 * — a list, or `{ first, later }`. Every period's list (or `first`) in the
 * order of the day, then every `later`; phases already done (or not on
 * today's timetable) are left out; each clip once.
 *
 * @param {{ phases: Array<{key:string, done?:boolean, empty?:boolean}>, parts: Record<string, () => Array|{first:Array, later:Array}> }} a
 */
export function dayAudioPlan ({ phases, parts }) {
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
  for (const p of phases || []) {
    if (p.done || p.empty || !parts[p.key]) continue
    let got = []
    try { got = parts[p.key]() || [] } catch { got = [] }
    if (Array.isArray(got)) add(got)
    else { add(got.first); later.push(got.later) }
  }
  for (const l of later) add(l)
  return out
}
