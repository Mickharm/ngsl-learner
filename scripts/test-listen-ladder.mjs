/**
 * v9 — the listening ladder (src/lib/listenLadder.js): which clip next, what counts as understood, up and down,
 * and what two devices make of it. With the real clips.
 *
 *   node scripts/test-listen-ladder.mjs
 */
import assert from 'node:assert/strict'
import CLIPS from '../src/data/clips.js'
import SERIES, { CAST } from '../src/data/series.js'
import { mergeListen, mergeSettings, BLANK_LISTEN } from '../src/lib/settingsMerge.js'
import {
  LEVELS, LOG_MAX, BACK_DAYS, VOICE, dayNo, levelOf, stateOf, soundsOf, peopleOf, sceneOf, lineWith, cutLine, chipsOf, markWords, isGood, sayingOf,
  sceneClips, dealClips, roomLeft, sittingDone, withResult, withStep, withHeard
} from '../src/lib/listenLadder.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }
const byId = new Map(CLIPS.map(c => [c.id, c]))
const D = dayNo('2026-12-28')
const of = lv => CLIPS.filter(c => c.level === lv)

/* ---- a clip ---- */
eq(VOICE, Object.fromEntries(Object.entries(CAST).map(([who, p]) => [who, p.voice])), 'the voices are the cast\'s')
eq([dayNo('2026-12-31') + 1, dayNo('2026-03-29') - dayNo('2026-03-28')], [dayNo('2027-01-01'), 1], 'days are counted by the calendar')
for (const c of CLIPS) {
  const { place, note } = sceneOf(c)
  ok(/(裡|上)$/.test(place) && !note, `${c.id}: the place without the people (${place})`)
  ok(peopleOf(c).length === 2 && peopleOf(c).every(p => c.ctx_zh.includes(p)), `${c.id}: the two people it says`)
  ok(soundsOf(c).every((s, i) => s.text === c.lines[i].en && s.voice === CAST[c.lines[i].who].voice), `${c.id}: every line in its speaker's voice`)
  for (const w of c.keys) ok(lineWith(c, w) >= 0, `${c.id}: "${w}" is found in its line`)
  for (const w of c.decoys) ok(lineWith(c, w) < 0, `${c.id}: "${w}" is in none`)
  for (const g of c.gaps) {
    const cut = cutLine(c.lines[g.line].en, [g.word])
    ok(cut.filter(p => p.w).length === 1 && cut.map(p => p.t).join('') === c.lines[g.line].en, `${c.id}: one place for "${g.word}"`)
  }
  for (const d of c.details) { const s = sayingOf(c.lines[d.line]); ok(s.reason && s.reason.length <= 26 && !s.zh, `${c.id}: the reason fits (${s.reason})`) }
}
eq(sceneOf({ ctx_zh: '家裡，Kai 和 Lin，留言的是 Emma。' }), { place: '家裡', note: '留言的是 Emma' }, 'what is not a name stays in words')
eq(sayingOf({ who: 'Emma', zh: '那個時間我這邊是半夜，所以我們改到星期二早上再談，可以嗎？' }), { reason: '聽 Emma 說的這一句。', zh: '那個時間我這邊是半夜，所以我們改到星期二早上再談，可以嗎？' }, 'a long line: its Chinese goes under the English')
eq(cutLine("I'll go. Go now, it's a good go.", ['go']).filter(p => p.w).map(p => p.t), ['go', 'Go', 'go'], 'every time it is said, never inside another word')
eq(cutLine('No words here.', []), [{ t: 'No words here.', w: '' }], 'nothing to mark')

/* ---- the words: mixed, and the same after a reload ---- */
{
  let first = 0
  for (const c of CLIPS) {
    const chips = chipsOf(c, D)
    eq([...chips].sort(), [...c.keys, ...c.decoys].sort(), `${c.id}: all of them, once`)
    eq(chips, chipsOf(c, D), `${c.id}: a reload does not move them`)
    if (chips.slice(0, c.keys.length).every(w => c.keys.includes(w))) first++
  }
  ok(first < 5, `the said ones do not stand first (${first} of ${CLIPS.length}: chance)`)
}

/* ---- what counts ---- */
{
  const three = byId.get('k101'); const four = CLIPS.find(c => c.keys.length === 4)
  const [a, b, c] = three.keys; const [x, y] = three.decoys
  eq([markWords(three, [a, b, c]).ok, markWords(three, [a, b]).ok, markWords(three, [a, b, x]).ok, markWords(three, [a]).ok, markWords(three, [a, b, x, y]).ok, markWords(three, []).ok],
    [true, true, true, false, false, false], 'three words: two of them, with one mistake at most')
  eq([markWords(four, four.keys.slice(0, 3)).ok, markWords(four, four.keys.slice(0, 2)).ok], [true, false], 'four words: three')
  eq(markWords(three, [x, b]), { found: [b], missed: [a, c], wrong: [x], ok: false }, 'heard and said, said but missed, heard but not said')
  eq([isGood({ topic: true, words: false, detail: true }), isGood({ topic: false, words: true, detail: true }), isGood({ topic: true, words: true, detail: false }), isGood({ topic: false, words: false, detail: true })],
    [true, true, false, false], 'the detail decides, with the topic or the words')
}

/* ---- up and down ---- */
const play = (listen, results, { level = 1, day = D } = {}) => results.reduce((s, good, i) => withResult(s, { id: `x${s?.log?.length || 0}${i}`, level, good, day, now: 1000 + i }), listen)
{
  eq(levelOf(undefined), 1, 'everybody starts with two lines')
  eq([levelOf(play(null, [1, 1, 1])), levelOf(play(null, [1, 1, 1, 1])), levelOf(play(null, [1, 0, 1, 1, 1])), levelOf(play(null, [1, 0, 1, 0, 1, 1]))], [1, 2, 2, 1], 'up after four good ones of the last five')
  eq(levelOf(play(null, [0, 0, 0, 0, 0, 0])), 1, 'nothing below the first level')
  const two = { ...BLANK_LISTEN, lv: 2 }
  eq([levelOf(play(two, [0, 0], { level: 2 })), levelOf(play(two, [0, 1, 0, 0], { level: 2 })), levelOf(play(two, [0, 1, 0, 1, 0], { level: 2 }))], [2, 1, 2], 'down after three weak ones of the last four')
  eq(levelOf(play({ ...BLANK_LISTEN, lv: 3 }, [1, 1, 1, 1, 1], { level: 3 })), 3, 'nothing above the last')
  // a change starts a new count: what led up does not lead up again
  const up = play(null, [1, 1, 1, 1])
  eq([up.run, up.log.length, up.at], [0, 4, 1003], 'the results stay in the log, the count starts over')
  eq(levelOf(play(up, [1, 1, 1], { level: 2 })), 2, '… three more are not enough')
  const down = play(up, [0, 0, 0], { level: 2 })
  eq([levelOf(down), levelOf(play(down, [1])), levelOf(play(down, [1, 1, 1, 1]))], [1, 1, 2], 'down again, and up only after four new ones')
  // mixed in from the level above, or from below
  eq(levelOf(play(null, [1, 1, 1, 1], { level: 2 })), 2, 'harder clips understood lead up as well')
  eq(levelOf(play(two, [1, 1, 1, 1], { level: 1 })), 2, 'easier ones understood say nothing')
  eq(levelOf(play(play(null, [1, 1, 1]), [0, 0, 0], { level: 2 })), 1, '… nor harder ones not understood')
  const long = play(null, Array(30).fill(0))
  eq([long.log.length, Object.keys(long.seen).length > 12], [LOG_MAX, true], 'the last twelve results; every clip heard')
}

/* ---- by hand ---- */
{
  const one = play(null, [1])
  eq([withStep(one, { level: 1, step: 1, now: 9 }).lv, withStep(one, { level: 1, step: -1, now: 9 }).lv], [2, 1], '太簡單 and 太難 act at once')
  eq(withStep(one, { level: 1, step: 1, now: 9 }).run, 0, '… and start a new count')
  const up = play(null, [1, 1, 1, 1])
  eq(withStep(up, { level: 1, step: 1, now: 9 }).lv, 2, '太簡單 after the clip that led up: one step, not two')
  eq(withStep({ ...up, lv: 1 }, { level: 2, step: -1, now: 9 }).lv, 1, 'a harder clip mixed in was too hard: the level stays')
  eq([[0, 3, 2], [1, 3, 2], [2, 3, 2], [1, 2, 1], [1, 2, 3], [3, 3, 2]].map(([done, total, lv]) => roomLeft({ done, total, lv }) * LEVELS[lv].n), [2, 1, 1, 1, 1, 0], 'what is left of the day at the new level: at least one more, none after the last')
}

/* ---- which clips ---- */
{
  const first = dealClips({ clips: CLIPS, listen: BLANK_LISTEN, day: D })
  eq([first.length, first.every(p => byId.get(p.id).level === 1 && p.q === 0), new Set(first.map(p => byId.get(p.id).place)).size], [3, true, 3], 'the first day: three clips of two lines, in three places')
  eq(dealClips({ clips: CLIPS, listen: BLANK_LISTEN, day: D }), first, 'asked twice, the same')
  eq([2, 3].map(lv => dealClips({ clips: CLIPS, listen: { lv }, day: D }).length), [2, 2], 'level two: two; level three without an episode watched: two of level two')
  ok(!dealClips({ clips: CLIPS, listen: BLANK_LISTEN, day: D, skip: [first[0].id] }).some(p => p.id === first[0].id), 'a clip of the open paper is left out')
  eq(dealClips({ clips: CLIPS, listen: BLANK_LISTEN, day: D, room: 0.3 }).length, 1, 'one more, for somebody who wants to go on')

  // somebody who stays at a level for two months: never the same clip twice within ten days, never an empty day
  for (const lv of [1, 2]) {
    let s = { ...BLANK_LISTEN, lv }
    let harder = 0; let back = 0; let near = 0; let all = 0
    const last = {}
    for (let d = 0; d < 60; d++) {
      const picks = dealClips({ clips: CLIPS, listen: s, day: D + d })
      const size = picks.reduce((a, p) => a + 1 / LEVELS[byId.get(p.id).level].n, 0)
      ok(picks.length && size > 0.8 && size < 1.2, `level ${lv}, day ${d}: a whole sitting (${size.toFixed(2)})`)
      if (new Set(picks.map(p => byId.get(p.id).place)).size < picks.length) near++
      for (const p of picks) {
        const c = byId.get(p.id)
        all++
        eq(p.q, last[c.id] == null ? 0 : 1, `${c.id}: a new clip asks its first question, one that comes back its second`)
        if (last[c.id] != null) { back++; ok(D + d - last[c.id] >= BACK_DAYS, `${c.id} comes back after ${D + d - last[c.id]} days`) }
        if (c.level > lv) harder++
        last[c.id] = D + d
        // half of them weak: the level stays
        s = { ...withResult(s, { id: c.id, level: c.level, good: all % 2, day: D + d, now: D + d }), lv }
      }
    }
    ok(near < 12, `level ${lv}: the clips of a day are in different places (${near} days of 60 are not)`)
    ok(back > 20 && (lv === 2 || harder >= 24), `level ${lv}: ${all} clips in 60 days, ${back} of them again, ${harder} of the next level`)
  }

  // 24 clips of level one last eight days; then the easiest of level two come in
  let s = { ...BLANK_LISTEN }
  for (const c of of(1)) s = withHeard(s, c.id, D - 3)
  const mixed = dealClips({ clips: CLIPS, listen: s, day: D }).map(p => byId.get(p.id))
  const words = c => c.lines.flatMap(l => l.en.split(' ')).length
  ok(mixed.every(c => c.level === 2) && mixed.length === 2 && of(2).every(c => mixed.includes(c) || words(c) >= words(mixed[0])), 'the level is used up and nothing is old enough: the two shortest of the next')
  // everything heard yesterday
  for (const c of of(2)) s = withHeard(s, c.id, D - 1)
  s = withHeard(s, 'k105', D - 5)
  eq(dealClips({ clips: CLIPS, listen: s, day: D })[0], { id: 'k105', q: 1 }, 'all of them heard, none long ago: the oldest, rather than nothing')
}

/* ---- level three: scenes of episodes that were watched ---- */
{
  const { default: SCENES } = await import('../src/data/clips-series.js').catch(() => ({ default: [
    { id: 'd01p2', ep: 'd01', page: 1, ctx_zh: '家裡，Kai 和太太 Lin。', topic: {}, keys: [], decoys: [], details: [{}, {}], gaps: [] },
    { id: 'd02p2', ep: 'd02', page: 1, ctx_zh: '線上會議室裡，Kai 和 Emma。', topic: {}, keys: [], decoys: [], details: [{}, {}], gaps: [] }
  ] }))
  const some = sceneClips(SCENES, SERIES, { d01: { stars: 2 }, d02: { opens: 3, stars: 0 } })
  ok(some.length && some.every(c => c.ep === 'd01' && c.level === 3), 'only of what was watched to the end')
  eq(some[0].lines, SERIES.find(e => e.id === 'd01').pages[some[0].page].lines, 'the lines are the page\'s')
  eq(sceneClips(undefined, SERIES, { d01: { stars: 3 } }), [], 'without the file there are none')
  const picks = dealClips({ clips: [...CLIPS, ...some], listen: { lv: 3 }, day: D })
  eq(picks, [{ id: some[0].id, q: 0 }], 'one a day')
}

/* ---- the station, done on another device ---- */
{
  const day = (list, d = D) => list.reduce((s, [level, station]) => withResult(s, { id: `y${s?.log?.length || 0}`, level, good: true, day: d, now: 5, station }), null)
  eq([[1, 1], [1, 1], [1, 1]].map((_, i, all) => sittingDone(day(all.slice(0, i + 1)), D)), [false, false, true], 'three clips of level one')
  eq([sittingDone(day([[2, 1], [2, 1]]), D), sittingDone(day([[3, 1]]), D), sittingDone(day([[1, 1], [2, 1]]), D)], [true, true, true], 'two of level two, one scene, or a change in between')
  eq([sittingDone(day([[1, 0], [1, 0], [1, 0]]), D), sittingDone(day([[1, 1], [1, 1], [1, 1]], D - 1), D), sittingDone(undefined, D)], [false, false, false], 'practice does not count, nor does yesterday')
}

/* ---- two devices ---- */
{
  const both = play(null, [1, 0, 1])
  const phone = withResult(both, { id: 'k110', level: 1, good: true, day: D, now: 5000 })
  const tablet = withHeard(both, 'k111', D)
  const { value } = mergeSettings({ listen: tablet, rounds: [] }, { listen: phone }, [])
  eq([value.listen.log.length, value.listen.run, value.listen.seen.k110, value.listen.seen.k111], [4, 4, D, D], 'the later copy, its count with it, and what was heard on either')
  eq(mergeListen({ lv: 1, at: 0, log: [], seen: {} }, stateOf(phone)).lv, phone.lv, 'an old tab\'s blank copy moves nothing back')
  eq(stateOf({ lv: '2', log: null, seen: null }), { lv: 2, at: 0, log: [], run: 0, seen: {} }, 'a copy that lacks something is made whole')
  eq(stateOf({ lv: 2, at: 3, log: [{ c: 'k101', l: 2, ok: 1, d: 1 }], seen: {} }).run, 1, 'a log without a count: all of it counts')
}

console.log(`listen-ladder: ${n} assertions passed`)
