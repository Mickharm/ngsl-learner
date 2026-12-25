/**
 * v9 — who is told 「這次改了什麼」, and that its lines stay short (lib/news.js).
 *
 *   node scripts/test-news.mjs
 */
import assert from 'node:assert/strict'
import { NEWS, NEWS_LINES, newsDue } from '../src/lib/news.js'
import { ROUND_GOAL } from '../src/lib/round.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }

const at = s => new Date(`${s}:00`).getTime()
const card = s => ({ introducedAt: s ? at(s) : null })
const anchor = { id: '2027-01-04T000000', n: 0, day: '2027-01-04', p0: 0, carry: 0 }
const paper = { id: '2027-01-09T201500', n: 1, day: '2027-01-09', p0: 40, carry: 0, pct: 80 }
const old = [card('2026-12-20T09:00'), card('2027-01-04T08:00')]

ok(newsDue({ seen: 0, rounds: [anchor], cards: old }), 'words from before the first start of v9: told')
ok(newsDue({ seen: undefined, rounds: [anchor, paper], cards: old }), 'still, if nobody has tapped 知道了 a week later')
ok(!newsDue({ seen: NEWS, rounds: [anchor], cards: old }), 'read: never again')
ok(!newsDue({ seen: 0, rounds: [anchor], cards: [card('2027-01-04T00:00'), card('2027-01-04T21:00'), card('2027-01-12T09:00')] }), 'somebody who began with v9 (the placement test writes its words that day): nothing changed for them')
ok(!newsDue({ seen: 0, rounds: [anchor], cards: [] }) && !newsDue({ seen: 0, rounds: [anchor], cards: [card(null)] }), 'no words yet')
ok(!newsDue({ seen: 0, rounds: [], cards: old }) && !newsDue({ seen: 0, rounds: null, cards: null }), 'before the settings are in: not yet')
ok(newsDue({ seen: 0, rounds: [{ ...anchor, id: '2027-02-01T000000', day: '2027-02-01' }, anchor], cards: old }), 'two anchors: the first day counts')
ok(!newsDue({ seen: 0, rounds: [{ ...anchor, day: '2027-02-01' }, anchor], cards: [card('2027-01-10T09:00')] }), '… so a word met since then is not from before')

ok(NEWS_LINES.length <= 4 && NEWS_LINES.every(l => [...l].length <= 32), 'four short lines at most')
ok(NEWS_LINES.some(l => l.includes(`${ROUND_GOAL} 分`)), 'the goal it names is the goal')

console.log(`news: ${n} checks ok`)
