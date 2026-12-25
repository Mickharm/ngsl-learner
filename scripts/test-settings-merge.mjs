/**
 * v9 — two copies of a learner's settings into one (lib/settingsMerge.js): the rounds, the turns and the listening
 * level survive a save that failed, a second device and a tab still running v8; nothing else is lost.
 *
 *   node scripts/test-settings-merge.mjs
 */
import assert from 'node:assert/strict'
import { mergeSettings, mergeTurns, mergeListen, same, BLANK_LISTEN } from '../src/lib/settingsMerge.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }

const round = (id, pct = 80) => ({ id: `2027-01-${id}T200000`, n: Number(id), day: `2027-01-${id}`, p0: 50, carry: 0, pct })
const listen = (lv, at, seen = {}, log = []) => ({ lv, at, log, seen })
const server = {
  geminiKey: 'key-1', newPerDay: 6, reviewCap: 40, theme: 'light', wipedAt: 0, exams: [{ week: '2026-12-14', pct: 46 }],
  rounds: [round('02')], turns: { lesson: 5, read: 2 }, listen: listen(1, 100, { k101: 20 })
}

/* ---- a device that has nothing new ---- */
{
  const { value, ahead } = mergeSettings(server, structuredClone(server))
  eq(value, server, 'two equal copies')
  ok(!ahead, 'nothing to send')
  const other = mergeSettings(server, { ...structuredClone(server), reviewCap: 20, theme: 'dark' })
  eq([other.value.reviewCap, other.value.theme, other.ahead], [40, 'light', false], 'an ordinary setting: the server\'s, as before')
  // jsonb gives its keys back in another order
  const shuffled = JSON.parse(JSON.stringify(server, Object.keys(server).reverse().concat(['week', 'pct', 'id', 'n', 'day', 'p0', 'carry', 'lesson', 'read', 'lv', 'at', 'log', 'seen', 'k101'])))
  ok(!mergeSettings(shuffled, server).ahead, 'the order of the keys is no difference')
}

/* ---- a paper, a clip and a lesson finished offline ---- */
{
  const local = { ...structuredClone(server), rounds: [round('02'), round('03')], turns: { lesson: 6, read: 2 }, listen: listen(2, 300, { k101: 25, k102: 26 }) }
  const { value, ahead } = mergeSettings(server, local)
  eq(value.rounds.map(r => r.id), ['2027-01-02T200000', '2027-01-03T200000'], 'the paper is kept')
  eq(value.turns, { lesson: 6, read: 2 }, 'the turn too')
  eq([value.listen.lv, value.listen.seen], [2, { k101: 25, k102: 26 }], 'and the level, with the clips heard')
  ok(ahead, 'and the server has to be told')
  ok(!mergeSettings(value, local).ahead, 'once told, no more')
  // the tablet, which was ahead in other things at the same time
  const tablet = { ...structuredClone(server), turns: { lesson: 5, read: 4 }, listen: listen(1, 200, { k101: 20, k103: 27 }) }
  const both = mergeSettings(value, tablet).value
  eq([both.turns, both.listen.lv, Object.keys(both.listen.seen)], [{ lesson: 6, read: 4 }, 2, ['k101', 'k103', 'k102']], 'two devices: the larger turn, the later level, every clip heard by either')
}

/* ---- a tab still running v8 saves a setting afterwards ---- */
{
  // it writes its whole old copy: no rounds, no turns, no listening
  const { rounds, turns, listen: l, wipedAt, ...v8 } = server
  const { value, ahead } = mergeSettings({ ...v8, theme: 'dark' }, server)
  eq([value.rounds, value.turns, value.listen], [rounds, turns, l], 'nothing goes back')
  ok(value.theme === 'dark' && ahead, 'its own change is taken, and what it dropped is sent again')
}

/* ---- never lose a field ---- */
{
  eq(mergeSettings({ newPerDay: 6 }, { geminiKey: 'key-1', newPerDay: 9 }).value.geminiKey, 'key-1', 'a key the server\'s copy does not have is kept')
  ok(mergeSettings({ newPerDay: 6 }, { geminiKey: 'key-1' }).ahead, '… and sent')
  eq(mergeSettings(server, {}).value, server, 'an empty copy on this device: the server\'s')
  eq(mergeSettings(server, null).value.geminiKey, 'key-1', 'none at all')
  const first = mergeSettings(null, { geminiKey: '', newPerDay: 6, rounds: [round('02')] })
  ok(first.ahead && first.value.newPerDay === 6 && first.value.rounds.length === 1, 'no row on the server yet: this device\'s copy is the first')
  // changed here, the save failed
  const mine = { ...structuredClone(server), geminiKey: 'key-2', reviewCap: 60 }
  const kept = mergeSettings(server, mine, new Set(['geminiKey']))
  eq([kept.value.geminiKey, kept.value.reviewCap, kept.ahead], ['key-2', 40, true], 'what was changed here and not saved yet stays; the rest is the server\'s')
  eq(mergeSettings(server, { ...mine, geminiKey: '' }, ['geminiKey']).value.geminiKey, '', 'also when it was emptied on purpose')
  eq(mergeSettings(server, { newPerDay: 9 }, ['geminiKey']).value.geminiKey, 'key-1', 'a key named but not there changes nothing')
  eq(mergeSettings(server, { ...structuredClone(server), exams: [{ week: '2026-12-07', pct: 57 }] }).value.exams.map(e => e.week), ['2026-12-07', '2026-12-14'], 'the old weekly papers are kept too')
}

/* ---- 「這次改了什麼」: read on one device is read ---- */
{
  const read = { ...structuredClone(server), news: 9 }
  eq([mergeSettings(server, read).value.news, mergeSettings(server, read).ahead], [9, true], 'read here, and the save failed or a tab of v8 wrote over it: it stays read, and the server is told')
  eq([mergeSettings(read, { ...structuredClone(server), news: 0 }).value.news, mergeSettings(read, server).ahead], [9, false], 'read on the other device')
  eq(mergeSettings(read, { ...structuredClone(server), news: 0 }, ['news']).value.news, 9, 'never back')
  ok(!('news' in mergeSettings(server, structuredClone(server)).value), 'nobody has read anything: no key is made up')
}

/* ---- the progress was cleared ---- */
{
  const wiped = { ...server, wipedAt: 900, rounds: [], exams: [], turns: { lesson: 0, read: 0 }, listen: { ...BLANK_LISTEN } }
  const old = structuredClone(server)
  const here = mergeSettings(server, wiped, ['wipedAt', 'rounds', 'exams', 'turns', 'listen'])
  eq([here.value.rounds, here.value.exams, here.value.turns, here.value.listen, here.value.wipedAt], [[], [], { lesson: 0, read: 0 }, BLANK_LISTEN, 900], 'cleared here, not saved yet: the old papers do not come back')
  const there = mergeSettings(wiped, old)
  eq([there.value.rounds, there.value.exams, there.value.turns, there.value.listen.lv, there.ahead], [[], [], { lesson: 0, read: 0 }, 1, false], 'cleared on the other device: neither')
  eq(there.value.geminiKey, 'key-1', 'the key and the other settings stay')
  const after = mergeSettings({ ...wiped, rounds: [round('05')] }, { ...wiped, rounds: [round('06')] })
  eq(after.value.rounds.length, 2, 'from then on they merge as ever')
}

/* ---- the parts ---- */
eq([mergeTurns(null, { lesson: 2 }), mergeTurns({ lesson: '3' }, { lesson: 2, read: 1 }), mergeTurns()], [{ lesson: 2 }, { lesson: 3, read: 1 }, {}], 'turns: the larger')
eq(mergeListen(null, null), { ...BLANK_LISTEN }, 'listening: nobody has begun')
eq([mergeListen(listen(2, 5), null).lv, mergeListen(null, listen(3, 5)).lv, mergeListen(listen(2, 5), listen(3, 5)).lv], [2, 3, 2], 'one side only; at the same moment, the server\'s')
eq(mergeListen(listen(1, 5, { a: 3 }), listen(2, 9)).seen, { a: 3 }, 'clips heard are never forgotten')
ok(same({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 }) && !same({ a: 1 }, { a: 1, b: undefined === 0 }) && !same([1], { 0: 1 }) && !same([1, 2], [2, 1]) && !same(null, {}), 'the same value')

console.log(`settings-merge: ${n} checks ok`)
