/**
 * v7.0.5 — the day's sentences (src/lib/dayAudio.js) are the sentences the
 * screens actually play. A plan that lists a different sentence makes it for
 * nothing and the screen still waits; this checks each part against the
 * screen's own way of choosing (restated here from the view, line by line).
 *
 *   node scripts/test-day-audio.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import WORDFORMS from '../src/data/wordforms.js'
import STUDIO from '../src/data/grammar-studio.js'
import GRAMMAR from '../src/data/grammar.js'
import STORIES from '../src/data/stories.js'
import SERIES, { CAST } from '../src/data/series.js'
import { makeForms } from '../src/lib/forms.js'
import { makeFrames, taskFor, linksOf, readOut } from '../src/lib/tasks.js'
import { LADDER } from '../src/lib/wordsrs.js'
import { itemOf } from '../src/lib/reviewSet.js'
import { buildListenRound, sentenceFor, listenChoices } from '../src/lib/listening.js'
import {
  discoverSpeech, reviewSounds, learnSentences, partsWords, grammarSentences, storySentences,
  dayAudioPlan, seriesSentences
} from '../src/lib/dayAudio.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = f => JSON.parse(readFileSync(join(root, f), 'utf8'))
const base = read('src/data/words.base.json')
const seed = read('src/data/words.seed.json')
const affix = read('src/data/affix.json')
const forms = makeForms({ raw: WORDFORMS, base, affix })
const words = base.filter(b => seed[b.id]).map(b => ({ id: b.id, headword: b.h, band: b.b, family: b.f || [], ...seed[b.id], enriched: true }))
const byId = new Map(words.map(w => [w.id, w]))
const wordOf = id => byId.get(id) || null
const frames = makeFrames(words)

let n = 0
const ok = (c, m) => { assert.ok(c, typeof m === 'function' ? m() : m); n++ }
const DAY = 86400000
const now = Date.parse('2026-12-07T09:00:00+08:00')

/* ---- review: the sets of the screen (lib/reviewSet.js), and what each of their screens says ---- */
{
  // cards on every rung, reviewed 0–6 times
  const cards = words.slice(30, 1530).map((w, i) => ({
    wordId: w.id, state: 'review', stepIndex: 100 + (i % LADDER.length), reps: i % 7, lapses: 0, ease: 5,
    intervalDays: 3, dueAt: now - DAY, lastReviewedAt: now - 3 * DAY, introducedAt: now - 30 * DAY, streak: 1, lastGrade: 2
  }))
  const byHead = new Map(words.map(w => [w.headword.toLowerCase(), w]))
  const find = h => byHead.get(h) || null
  const listed = new Set(reviewSounds({ cards, wordOf, find, forms, frames }))
  // MatchGroup says the word, GapGroup the sentence of its row, WordGame the word it asks for and readOut(task)
  let sentences = 0
  for (const c of cards) {
    const it = itemOf(c, wordOf(c.wordId))
    const says = [it.word.headword]
    if (it.kind === 'gap') says.push(it.s.en)
    else if (it.kind !== 'match') says.push(readOut(taskFor({ word: it.word, mode: it.mode, how: it.how || 'spell', pool: words.slice(0, 300), forms, frames, wordOf: find, seed: 99, turn: it.turn })))
    for (const t of says) { ok(listed.has(t.toLowerCase()) || listed.has(t), () => `${it.word.headword} (${it.kind}): "${t}"`); if (/ /.test(t)) sentences++ }
  }
  ok(sentences > cards.length * 0.35, `sentences and phrases are among them: ${sentences} for ${cards.length} words`)
}

/* ---- new words: LearnView's guess, the sentences and phrases of its card ---- */
{
  const ids = words.slice(200, 208).map(w => w.id)
  const list = learnSentences({ ids, wordOf, collocOf: id => linksOf(wordOf(id), forms).colloc.map(c => c.en) })
  // the guess shows examples[0] of each word; the card its examples and, behind 更多, links.colloc
  for (const id of ids) {
    const w = wordOf(id)
    ok(list.includes(w.headword), `${w.headword} itself`)
    for (const ex of w.examples.slice(0, 3)) ok(list.includes(ex.en), `${w.headword}: example "${ex.en}"`)
    for (const c of linksOf(w, forms).colloc) ok(list.includes(c.en), `${w.headword}: phrase "${c.en}"`)
  }
  ok(list.slice(0, ids.length * 2).join() === ids.flatMap(id => [wordOf(id).headword, wordOf(id).examples[0].en]).join(), 'every word and its first sentence come before any second one (the guess is the first thing on screen)')
}

/* ---- word parts: every example word of the unit (PartsView's buttons, PartsGame's items) ---- */
{
  const { UNITS } = await import('../src/data/morphology.js')
  for (const u of UNITS) {
    const list = partsWords(u)
    ok(list.length === u.ex.length && u.ex.every(e => list.includes(e[0])), `${u.id}: its ${u.ex.length} example words`)
  }
  ok(partsWords(null).length === 0, 'no unit today, nothing')
}

/* ---- grammar: GrammarView speaks s.replace(/^✗\s*\/, '').replace(/\(.*?\)/g, '') of lines with letters ---- */
{
  let lines = 0
  for (const g of GRAMMAR) {
    const list = grammarSentences(g, STUDIO)
    for (const s of STUDIO[g.id]?.discover?.shown || []) {
      if (!/[a-z]{2}/i.test(s)) continue
      const spoken = s.replace(/^✗\s*/, '').replace(/\(.*?\)/g, '')
      ok(discoverSpeech(s) === spoken && list.includes(spoken), `${g.id}: "${spoken}"`)
      lines++
    }
    for (const ex of g.examples || []) ok(list.includes(ex.en), `${g.id}: example "${ex.en}"`)
  }
  ok(lines > 30, `discovery lines checked: ${lines}`)
  ok(grammarSentences(null, STUDIO).length === 0, 'no point, nothing')
}

/* ---- stories: every line, as read aloud and on its button ---- */
for (const s of STORIES) {
  const list = storySentences(s)
  ok(list.length === s.pages.reduce((k, p) => k + p.lines.length, 0) && list[0] === s.pages[0].lines[0].en, `${s.id}: every line, in order`)
}

/* ---- v7.3: the listening sentence is not always the word's first one ---- */
{
  // which sentence: a function of the round's seed (the date) and the word, among the sentences the item can use
  let moved = 0; let gapOk = 0; let total = 0
  for (const w of words) {
    const all = listenChoices(w); const gap = listenChoices(w, { gap: true })
    if (!all.length) continue
    total++
    const picks = new Set()
    for (let d = 0; d < 30; d++) {
      const seedD = 61201 + d
      const s1 = sentenceFor(w, seedD); const s2 = sentenceFor(w, seedD)
      assert.ok(s1 === s2 && all.includes(s1), `${w.headword}: the same sentence for the same day, and one of its own`)
      const g = sentenceFor(w, seedD, { gap: true })
      if (gap.length) { assert.ok(gap.includes(g) && new RegExp(`\\b${w.headword}\\w*\\b`, 'i').test(g.en), `${w.headword}: the gap sentence holds the word`); gapOk++ } else assert.ok(g === null, `${w.headword}: no sentence to blank`)
      picks.add(s1.en)
    }
    if (picks.size > 1) moved++
    assert.ok(picks.size === Math.min(all.length, 30), `${w.headword}: over a month every usable sentence gets its turn (${picks.size} of ${all.length})`)
  }
  n += 3
  ok(moved / total > 0.99, `the listening sentence changes from day to day for ${moved} of ${total} words`)
  ok(sentenceFor({ id: 5, headword: 'x', examples: [] }, 3) === null && sentenceFor(null, 3) === null, 'a word with no sentence has none')

  // a round over many days: no item offers the same Chinese twice, and the answer is the chosen sentence's own
  const pool = words.slice(0, 900)
  let rounds = 0; let twins = 0; let beyondFirst = 0; let sentenceItems = 0
  for (let d = 0; d < 40; d++) {
    const dayWords = words.slice(d * 20, d * 20 + 30)
    const round = buildListenRound(dayWords, pool, { count: 24, seed: 61201 + d })
    rounds++
    for (const it of round) {
      if (it.type !== 'sentence-zh' && it.type !== 'gap') continue
      sentenceItems++
      const w = byId.get(it.wordId)
      const mine = w.examples.find(e => e.en === it.audio)
      assert.ok(mine, `${w.headword}: the item plays one of the word's own sentences`)
      if (mine !== w.examples[0]) beyondFirst++
      if (new Set(it.options).size !== it.options.length) twins++
      if (it.type === 'sentence-zh') assert.ok(it.options[it.answer] === mine.zh, `${w.headword}: the right option is this sentence's Chinese`)
      if (it.type === 'gap') assert.ok(it.prompt.includes('______') && it.reveal === mine.en && it.zh === mine.zh, `${w.headword}: the gap item shows its own sentence`)
    }
  }
  ok(rounds === 40 && sentenceItems > 300, `${sentenceItems} sentence items over ${rounds} rounds`)
  ok(twins === 0, `no item has two identical options (${twins})`)
  ok(beyondFirst / sentenceItems > 0.5, `${beyondFirst} of ${sentenceItems} sentence items play a sentence other than the word's first`)

  // the two words whose sentences share a translation (found by the plan's second review): never both in one item
  const area = words.find(w => w.headword === 'area'); const zone = words.find(w => w.headword === 'zone')
  if (area && zone && area.examples[1]?.zh === zone.examples[0]?.zh) {
    let clash = 0
    for (let sd = 0; sd < 400; sd++) {
      for (const it of buildListenRound([area, zone, ...words.slice(50, 56)], [area, zone, ...words.slice(50, 80)], { count: 12, seed: sd })) {
        if (it.type === 'sentence-zh' && new Set(it.options).size !== it.options.length) clash++
      }
    }
    ok(clash === 0, 'area and zone (the same Chinese sentence) never give an item two identical options')
  }
}

/* ---- v7.4: the day's episode — its lines in their speakers' voices first, then what the later stages play ---- */
{
  for (const ep of SERIES) {
    const { first, later } = seriesSentences(ep, CAST)
    const lines = ep.pages.flatMap(p => p.lines)
    // SeriesView plays line by line, in order, `speak(l.en, { voice: CAST[l.who].voice })`
    ok(first.length === lines.length && first.every((it, i) => it.text === lines[i].en && it.voice === CAST[lines[i].who].voice), `${ep.id}: every line, in order, in its speaker's voice`)
    ok(new Set(first.map(it => it.voice)).size >= 2, `${ep.id}: more than one voice`)
    const want = [...ep.phrases.flatMap(p => [p.en, p.ex]), ...ep.replies.flatMap(r => [r.q, r.right[0], ...r.wrong.map(w => w[0])])]
    ok(later.length === want.length && later.every((it, i) => it.text === want[i]), `${ep.id}: then the sayings, their examples and the reply items`)
    ok(later.every(it => it.voice === (ep.replies.some(r => [r.right[0], ...r.wrong.map(w => w[0])].includes(it.text)) && !ep.phrases.some(p => p.en === it.text || p.ex === it.text) && !ep.replies.some(r => r.q === it.text) ? 'second' : 'normal')), `${ep.id}: the responses in the second voice, the rest in the first`)
  }
  const read = { key: 'read', type: 'series', state: 'todo' }
  const day = dayAudioPlan({ stations: [{ key: 'review', state: 'part' }, read, { key: 'listen', state: 'todo' }], parts: { review: () => ['Word.'], series: () => seriesSentences(SERIES[0], CAST), story: () => ['Story.'], listen: () => ['Listen.'] } })
  ok(day[0] === 'Word.' && day[1]?.voice && day.indexOf('Listen.') === 1 + SERIES[0].pages.flatMap(p => p.lines).length && !day.includes('Story.'), 'in the day: the episode\'s lines in their place (the station\'s type decides), its extras after every station\'s first needs')
  ok(dayAudioPlan({ stations: [read], parts: { series: () => ['Same.', { text: 'Same.', voice: 'third' }, { text: 'Same.', voice: 'third' }] } }).length === 2, 'the same words in another voice are another clip; in the same voice, one')
}

/* ---- the day: the stations' order, done and empty ones left out, each clip once ---- */
{
  const parts = { review: () => ['A.', 'B.'], learn: () => ['C.', 'A.'], listen: () => ['D.', { text: 'E.', pitch: 1.12 }, { text: 'E.', pitch: 1.12 }], grammar: () => { throw new Error('broken') } }
  const at = (key, state = 'todo', type = null) => ({ key, state, type })
  const day = dayAudioPlan({ stations: [at('review'), at('learn'), at('lesson', 'todo', 'grammar'), at('listen')], parts })
  ok(JSON.stringify(day) === JSON.stringify(['A.', 'B.', 'C.', 'D.', { text: 'E.', pitch: 1.12 }]), `in the day's order, each once, a broken part skipped: ${JSON.stringify(day)}`)
  // a station's extras wait until every station's first needs are listed
  const tiered = dayAudioPlan({
    stations: [at('learn'), at('read', 'todo', 'story')],
    parts: { learn: () => ({ first: ['W1 first.', 'W2 first.'], later: ['W1 second.', 'W1 phrase'] }), story: () => ['Story line one.'] }
  })
  ok(JSON.stringify(tiered) === JSON.stringify(['W1 first.', 'W2 first.', 'Story line one.', 'W1 second.', 'W1 phrase']), `extras come after every station's first needs: ${JSON.stringify(tiered)}`)
  const later = dayAudioPlan({ stations: [at('review', 'done'), at('learn', 'empty'), at('listen', 'part')], parts })
  ok(JSON.stringify(later) === JSON.stringify(['D.', { text: 'E.', pitch: 1.12 }]), 'a station done (or without anything today) is not planned; one half done is')
}

console.log(`day-audio: ${n} checks ok`)
