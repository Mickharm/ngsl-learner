/**
 * 主題對話: the authored scenarios, the two model calls' guard rails, and (v9) the learner's own sentences that come
 * back to be put in order (src/lib/talk.js).
 *
 * What must hold whatever the model returns:
 *  - the hint is a starter, never a full sentence (v4's complete example was
 *    copied verbatim — the reason this phase was rebuilt);
 *  - goals_done always has one value per goal, and stays boolean;
 *  - a "fix" identical to what the learner wrote is not shown as a fix;
 *  - of the report at most three fixes, none that changes nothing; every sentence to put in order can be put in
 *    order, its reason fits one line, and the talk never ends without anything to say.
 *
 *   node scripts/test-talk.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TALK_TOPICS, TALK_BY_ID, TALK_TURNS, TALK_MIN_TURNS, TALK_MAX_CHARS, planTalk, upgradeHistory } from '../src/data/talk-topics.js'
import { fixesFrom, goodOf, rightReplies, toOrder, ordersOf, piecesOf, reasonOf, sentencesOf, inOrder, plain, FIXES } from '../src/lib/talk.js'
import { makeLookup } from '../src/lib/lexicon.js'
import { simplifiedIn } from '../src/lib/hant.js'

let pass = 0
const ok = (c, m) => { assert.ok(c, m); pass++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); pass++ }

/* scenarios */
const ids = new Set()
for (const t of TALK_TOPICS) {
  ok(!ids.has(t.id), `unique id ${t.id}`); ids.add(t.id)
  ok(['travel', 'daily', 'work', 'tech'].includes(t.area), `${t.id} area`)
  ok(t.twists.length === 2 && t.twists.every(x => x.zh && x.en), `${t.id} has two twists`)
  ok(t.goals.length === 3 && t.goals.every(g => g.zh && g.en), `${t.id} has three goals`)
  ok(t.opener.en && t.opener.zh, `${t.id} opener`)
  ok(t.frames.length >= 3 && t.frames.every(f => f.includes('…') && f.split(/\s+/).length <= 6), `${t.id} frames are partial starters`)
  ok(t.script.length === TALK_TURNS, `${t.id} the script answers every reply, and closes with the last`)
  ok(t.samples.length >= t.script.length, `${t.id} one sample per learner reply`)
  ok(t.samples.every(s => s.length <= TALK_MAX_CHARS), `${t.id} samples fit the reply cap`)
  ok(t.partner.name && t.partner.role_en && t.partner.role_zh, `${t.id} partner`)
}
ok(TALK_TOPICS.length >= 30, 'enough scenarios to rotate')

/* rotation: new first, a week-later repeat with a twist, then least recent */
const AREAS = ['travel', 'daily', 'work']
const pick = (o = {}) => planTalk({ day: '2026-11-03', user: 'dai@ngsl.app', areas: AREAS, ...o })
eq(pick().topic.id, pick().topic.id, 'same learner, same day, same topic')
ok(pick({ areas: ['work'] }).topic.area !== 'travel', 'areas filter')
ok(['work', 'tech'].includes(pick({ areas: ['work'] }).topic.area), '職場 brings the tech scenarios in')
ok(pick({ areas: ['news'] }).topic, 'unknown area falls back to all')
ok(pick({ shift: 1 }).topic.id !== pick({ shift: 0 }).topic.id, 'reroll changes the topic')

// simulate every other day for 120 days with no repeats taken; nothing repeats
// before the whole pool has been met
let hist = []
const seen = []
for (let d = 0; d < 120; d += 2) {
  const day = new Date(Date.UTC(2026, 10, 1) + d * 864e5).toISOString().slice(0, 10)
  const p = planTalk({ day, user: 'xin@ngsl.app', areas: AREAS, history: hist })
  hist.push({ id: p.topic.id, day, twist: p.twist, well: false, repeat: !!p.repeatOf, of: p.repeatOf?.day })
  seen.push(p)
}
const firsts = seen.filter(p => !p.repeatOf).map(p => p.topic.id)
const poolSize = TALK_TOPICS.filter(t => AREAS.includes(t.area) || t.area === 'tech').length
ok(new Set(firsts.slice(0, poolSize)).size === Math.min(poolSize, firsts.slice(0, poolSize).length), 'no first meeting repeats before the pool is used up')
const repeats = seen.filter(p => p.repeatOf)
ok(repeats.length > 0, `some scenarios come back (${repeats.length} of ${seen.length} days)`)
ok(repeats.every(p => p.twist >= 0 && p.topic.twists[p.twist]), 'a returning scenario brings a twist')
ok(hist.filter(e => e.repeat).every(e => {
  const gap = (Date.parse(e.day) - Date.parse(e.of)) / 864e5
  return gap >= 6 && gap <= 10
}), 'repeats land 6-10 days after the first meeting')
const repeatCount = new Map()
for (const e of hist.filter(x => x.repeat)) repeatCount.set(`${e.id}|${e.of}`, (repeatCount.get(`${e.id}|${e.of}`) || 0) + 1)
ok([...repeatCount.values()].every(n => n === 1), 'each meeting is repeated at most once')
ok(new Set(seen.map(p => p.topic.id + ':' + p.twist)).size >= 40, `variety over four months (${new Set(seen.map(p => p.topic.id + ':' + p.twist)).size} distinct talks)`)

// the repeat is skipped when the learner asks for another scenario
const one = [{ id: 'cafe', day: '2026-10-27', twist: -1, well: false }]
const due = planTalk({ day: '2026-11-03', user: 'u', areas: AREAS, history: one })
ok(due.topic.id === 'cafe' && due.repeatOf?.day === '2026-10-27', 'a scenario met 7 days ago comes back')
ok(planTalk({ day: '2026-11-03', user: 'u', areas: AREAS, history: one, shift: 1 }).repeatOf === null, '換一個情境 skips the repeat')
ok(planTalk({ day: '2026-11-20', user: 'u', areas: AREAS, history: one }).repeatOf === null, 'too late (24 days) is a new scenario instead')
eq(upgradeHistory(['cafe', 'hotel']).map(e => e.id), ['cafe', 'hotel'], 'v5.0 id lists still count as met')
ok(TALK_BY_ID.airport.twists.length === 2, 'twists attached by id')
const back = e => !!planTalk({ day: '2026-11-03', user: 'u', areas: AREAS, history: [{ id: 'cafe', day: '2026-10-27', twist: -1, ...e }] }).repeatOf
eq([{ well: true }, { well: false }, { well: null }, { total: 14 }, { total: 6 }, { total: null }].map(back), [false, true, true, false, true, true], 'one that went well is not repeated; one nobody judged is; scores of v8 still count')

/* model calls, through a stubbed fetch */
let next = null
globalThis.fetch = async () => ({
  ok: true, status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(next) }] }, finishReason: 'STOP' }] })
})
const { talkTurn, talkReport, normalizeTalkTopic } = await import('../src/lib/gemini.js')
const topic = TALK_TOPICS[0]
const call = p => { next = p; return talkTurn({ topic, history: [{ who: 'ai', en: topic.opener.en }], learner: 'I want big latte', turnsLeft: 4, key: 'k', model: 'gemini-x' }) }

let r = await call({ reply_en: 'A large latte? Sure!', reply_zh: '大杯拿鐵？好的！', understood: true, fix: "I'd like a large latte.", note_zh: '點餐用 I\'d like', goals_done: [true], hint_en: 'I would like a muffin and a coffee, please.', end: false })
eq(r.goals_done, [true, false, false], 'goals padded to the goal count')
eq(r.hint_en, '', 'a full-sentence hint is dropped')
ok(r.fix === "I'd like a large latte.", 'a real fix is kept')

r = await call({ reply_en: 'Sure.', reply_zh: '好。', understood: true, fix: 'I want big latte.', note_zh: '', goals_done: [1, 0, 0, 1], hint_en: 'A medium', end: false })
eq(r.fix, '', 'a fix identical to the learner text is not a fix')
eq(r.goals_done, [true, false, false], 'goals truncated and boolean')
eq(r.hint_en, 'A medium …', 'a short starter gains the ellipsis')

r = await call({ reply_en: 'Bye!', reply_zh: '再見！', understood: false, fix: '', note_zh: '', goals_done: 'nope', hint_en: '', end: true })
eq(r.goals_done, [false, false, false], 'malformed goals become all false')
ok(r.end === true && r.understood === false, 'flags pass through')

next = {
  good: { quote: 'A medium, please.', why_zh: '有禮貌' },
  fixes: [{ said: 'I want big latte', better: "I'd like a large latte.", why_zh: '點餐用 I\'d like' }, { said: 'Thanks.', better: 'thanks', why_zh: '一樣' }, { said: 'a', better: '' }, { said: 'I go', better: 'I went.', why_zh: '過去' }, { said: 'He go', better: 'He goes.', why_zh: 's' }, { said: 'She go', better: 'She goes.', why_zh: 's' }],
  next: { en: 'Could I get it to go?', zh: '可以外帶嗎？' }
}
const rep = await talkReport({ topic, history: [], key: 'k', model: 'gemini-x' })
eq(rep.fixes.map(f => f.better), ["I'd like a large latte.", 'I went.', 'He goes.'], 'three fixes at most, none that changes nothing')
eq([rep.good.why_zh, rep.next.en], ['有禮貌', 'Could I get it to go?'], 'what was good, and one more thing to say')
next = { fixes: null }
eq(await talkReport({ topic, history: [], key: 'k', model: 'gemini-x' }), { good: null, fixes: [], next: null }, 'a report with nothing in it is still a report')

/* question starters survive; full sentences do not */
r = await call({ reply_en: 'Sure.', reply_zh: '好。', understood: true, fix: '', note_zh: '', goals_done: [true, true, false], hint_en: 'Do you have …?', end: false })
eq(r.hint_en, 'Do you have …?', 'a question starter with an ellipsis is kept')
r = await call({ reply_en: 'Sure.', reply_zh: '好。', understood: true, fix: '', note_zh: '', goals_done: [true, true, false], hint_en: 'Do you have any muffins?', end: false })
eq(r.hint_en, '', 'a full question is dropped')

/* 自己出題 */
const built = normalizeTalkTopic({
  title: '藥妝店', scene_zh: '你在藥妝店找防曬乳。', partner_name: 'Yuki Tanaka', partner_role_en: 'shop staff', partner_role_zh: '店員',
  goals: [{ zh: '問防曬乳在哪', en: 'ask where sunscreen is' }, { zh: '問有沒有小瓶', en: 'ask for a small one' }, { zh: '問能不能免稅', en: 'ask about tax-free' }],
  opener_en: 'Hello! Can I help you?', opener_zh: '你好！需要幫忙嗎？', frames: ['Where is …?', 'Do you have a smaller one?', 'Can I …?']
}, '藥妝店')
ok(built.custom && built.goals.length === 3 && built.partner.name === 'Yuki', 'a custom scenario is shaped like an authored one')
eq(built.frames, ['Where is …?', 'Can I …?'], 'custom frames that are full sentences are dropped')
assert.throws(() => normalizeTalkTopic({ goals: [{ zh: 'a', en: 'b' }], opener_en: 'Hi', partner_name: 'A' }), /沒有產生成功/); pass++

/* ---------- v9: the sentences that come back ---------- */

const base = JSON.parse(readFileSync(new URL('../src/data/words.base.json', import.meta.url), 'utf8'))
const lookup = makeLookup(base)
const headOf = new Map(base.map(w => [w.id, w.h]))
const nameOf = w => headOf.get(lookup(w)) || ''
const size = t => [...t.replace(/`[^`]*`/g, '').replace(/\s/g, '')].length
/** Whatever it was made from: it can be put in order, and does not lie in order. */
function whole (q, at) {
  ok(q.tiles.length >= 3 && q.tiles.length <= 7, `${at}: three to seven pieces (${q.tiles.join(' / ')})`)
  const words = t => plain(t).split(' ').sort()
  eq(words(q.tiles.join(' ')), words(q.better), `${at}: every word of it, no other`)
  ok(!inOrder(q, q.tiles) && q.orders[0] === plain(q.better), `${at}: mixed, and the better sentence is right`)
  ok(q.first === (q.tiles.length < 5 ? -1 : q.first) && (q.first < 0 ? q.tiles.length < 5 : plain(q.better).startsWith(plain(q.tiles[q.first]))), `${at}: the first piece of a longer one is given (${q.tiles[q.first]})`)
  ok(q.why && size(q.why) <= 26 && (q.why.match(/`/g) || []).length % 2 === 0 && !simplifiedIn(q.why), `${at}: a reason that fits its line — ${q.why}`)
}

for (const t of TALK_TOPICS) {
  const asks = [t.opener, ...t.script].map(l => l.en)
  const written = t.samples.map((better, i) => ({ ask: asks[i], better }))
  const f = fixesFrom({ replies: [0, 1, 2, 3].map(() => ({ en: 'I think so' })), written }, { seed: 3, nameOf })
  ok(f.length === FIXES, `${t.id}: without a key three of the written answers can be put in order (${f.length})`)
  f.forEach((q, i) => whole(q, `${t.id} ${i}`))
  // somebody who says just that has nothing to put in order
  eq(fixesFrom({ replies: t.samples.slice(0, 4).map(en => ({ en })), written }, { nameOf }), [], `${t.id}: the written answers themselves need no second look`)
}

const said = ['I want big latte', 'Yes. Yesterday I go to the office with my friend and we have lunch there', 'How long time it take', 'I am 上班 on friday']
const report = {
  fixes: [
    { said: 'I want a big latte', better: "I'd like a large latte.", why_zh: '點餐用 I\'d like，比 I want 客氣' },
    { said: 'Yesterday I go to the office with my friend and we have lunch there', better: 'Yesterday I went to the office with my friend and we had lunch there.', why_zh: 'yesterday 是過去的事，所以動詞 go 要改成過去式 went，後面的 have 也要一起改成過去式 had 才對' },
    { said: 'I am 上班 on friday', better: 'I work on Friday.', why_zh: '' }
  ]
}
const replies = said.map(en => ({ en, understood: true }))
const list = fixesFrom({ replies, report }, { seed: 2, nameOf })
list.forEach((q, i) => whole(q, `report ${i}`))
eq(list.map(q => q.said), [said[0], 'Yesterday I go to the office with my friend and we have lunch there', said[3]], 'what was said stands there as it was said, not as the report quotes it')
ok(list[0].tiles.includes("I'd") && !list[0].tiles.some(t => /[.!?]$/.test(t)), 'I stays a capital, the full stop gives nothing away')
ok(list[1].tiles.includes('went') && list[1].tiles.includes('had') && list[1].tiles.some(t => t === 'to the office'), `what was changed stays in the hand, what was right goes together (${list[1].tiles.join(' / ')})`)
ok(list[1].tiles.some(t => t.startsWith('yesterday')) && list[2].tiles.includes('Friday'), 'the first word gives itself away no more, a name keeps its capital')
eq(list[1].why, '`yesterday` 是過去的事，所以動詞 `go` 要改成過去式 `went`', 'of a long reason as many clauses as fit')
ok(size(list[2].why) > 5, 'no reason given: a line all the same')
eq(rightReplies({ replies, report }), 1, 'a reply the report does not name was right')
eq(rightReplies({ replies: [{ en: 'Hi', fix: '' }, { en: 'I go', fix: 'I went' }, { en: '???', understood: false }] }), 1, 'without a report, by the notes')
eq(rightReplies({ replies: replies.map((r, i) => ({ ...r, fix: i === 2 ? 'How long does it take?' : '' })), report }), 0, 'a report names three: the fourth has a note')

const notes = fixesFrom({ replies: [{ en: 'How long time it take', fix: 'How long does it take?', note: '' }, { en: 'Good', fix: '' }, { en: 'Thanks', fix: 'Thank you.', note: 'x' }] }, { nameOf })
eq(notes.map(q => q.better), ['How long does it take?'], 'no report: the notes on the replies; two words are nothing to put in order')
eq(toOrder({ said: 'x', better: 'I want 三明治 now please', why: 'x' }), null, 'nor is a sentence that is half Chinese')
const please = toOrder({ said: 'give me bill', better: 'Can I have the bill, please?', why: '客氣一點' }, { nameOf })
ok(inOrder(please, 'please can I have the bill,'.split(' ')) && inOrder(please, 'can I have the bill, please'.split(' ')) && !inOrder(please, 'I can have the bill, please'.split(' ')), 'please is right at either end')
// what says when may stand first or last: the learner's sentence is right, whichever they were shown
for (const [better, ...others] of [
  ["I'm free on Monday afternoon.", "On Monday afternoon I'm free"], ["I'm free on Friday.", "On Friday I'm free"],
  ['I usually go hiking on weekends.', 'On weekends I usually go hiking', 'Usually I go hiking on weekends'],
  ['Usually I cook at home.', 'I usually cook at home'], ['By Friday, if possible.', 'If possible, by Friday'],
  ['I went to the beach with my family.', 'I went with my family to the beach'],
  ['It is a system that reads meters with a camera.', 'It is a system with a camera that reads meters'],
  ['I drink coffee in the morning.', 'In the morning I drink coffee'], ['I have a meeting at three.', 'At three I have a meeting'],
  ['I will call you after work.', 'After work I will call you'], ['I went to the museum last Saturday.', 'Last Saturday I went to the museum'],
  ['I bought it two days ago.', 'Two days ago I bought it'], ['Last week we moved to a new office.', 'We moved to a new office last week']
]) {
  const q = toOrder({ said: 'I no know', better, why: '小地方' }, { seed: 5, nameOf })
  whole(q, better)
  for (const o of [better, ...others]) ok(inOrder(q, o.split(' ')), `${o}: as right as 「${better}」`)
  ok(!inOrder(q, better.split(' ').reverse()), `${better}: not backwards`)
}
eq([ordersOf('What do you do at the bank?').length, ordersOf('I want to go with you.').length, ordersOf('He is on the bus.').length], [1, 1, 1], 'nothing else is moved about')
eq(piecesOf('We met last night.', 'We meet last night', nameOf), ['we', 'met', 'last night'], 'last night is one piece')
eq(piecesOf('How about 2 p.m.?', '', nameOf), ['how', 'about', '2', 'p.m.'], 'p.m. keeps its point')
eq(sentencesOf('Hi, Mr. Chen. How are you? Fine!'), ['Hi, Mr Chen.', 'How are you?', 'Fine!'], 'sentences')
eq([reasonOf('好', 'z'), reasonOf('great', 'z'), reasonOf('用 `any` 才對。', 'z')], ['好', 'z', '用 `any` 才對'], 'a reason is Chinese, its English set apart')

eq(goodOf({ replies, report: { good: { quote: 'i want BIG latte', why_zh: '說得清楚' }, fixes: [] } }), { quote: 'i want BIG latte', text: '說得清楚' }, 'what was good, with what was said')
eq(goodOf({ replies, report: { good: { quote: 'A coffee, please', why_zh: '有禮貌' }, fixes: [] } }).quote, '', '… but not what nobody said')
ok(goodOf({ replies }).text && goodOf({ replies, goals: 3, met: 0 }).text && /3.*2/.test(goodOf({ replies, goals: 3, met: 2 }).text), 'and without a report there is still something to say')

console.log(`talk: ${pass} checks passed · ${TALK_TOPICS.length} scenarios`)
