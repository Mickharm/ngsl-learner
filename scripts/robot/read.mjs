/**
 * Reading: a story, an episode of the series (影集), the song of the week.
 *
 *   playStory(ctx, day)     the day's story: its text, read aloud, a word, then its questions
 *   playSeries(ctx, day)    the day's episode: the conversation as it is played, a saying, then its questions
 *   storyAgain, seriesAgain(ctx, tag)   the same day after that: opened again, and one from the shelf or the list
 *   playSong(ctx, tag)      the song of the week, from the home screen's card
 *
 * For the day loop (README.md, "a station's module"): init, moves, players, screens, morning, evening, finish.
 * A question on the page has a name (data-ref: s03:2, s03:find, d03:1, d03:r1); what is right, and which sentence
 * proves it, is looked up under that name in src/data (stories.js, series.js, evidence.js).
 *
 * What fails the run here: a text that is not all there, or not in order; an answer marked otherwise than the file
 * has it; a proof that is not the sentence of evidence.js, or is hidden by the dock; a reply's line that can be read
 * before it is answered; a line of an episode not in its speaker's voice; a reload that loses an answer or a bubble;
 * a second new episode the same day; a text read for practice that ticks or scores anything; the song of the week
 * loading anything from YouTube.
 */
import STORIES from '../../src/data/stories.js'
import SERIES, { CAST } from '../../src/data/series.js'
import EVIDENCE from '../../src/data/evidence.js'
import { speakersOf, starsFor } from '../../src/lib/series.js'
import { REREAD_MIN } from '../../src/lib/storyPlan.js'
import { USER_ID } from './core.mjs'

export function init (ctx) {
  // what was read: { tag, id, right, total } each; the lines heard, and in which voices
  ctx.texts = { stories: [], episodes: [], proofs: 0, heard: 0, voices: new Set(), again: new Set() }
}

/* ---------------- the content ---------------- */
const linesOf = t => t.pages.flatMap((p, k) => p.lines.map((l, i) => ({ ...l, at: `${k}:${i}` })))
/** Marks and spaces aside: the page has printed ones, and one quotation where the file has two of one speaker. */
const bare = s => String(s).replace(/[\s"\u201c\u201d「」]/g, '').replace(/\u2019/g, "'")
const same = (a, b) => bare(a) === bare(b)
const places = e => [e.slice(0, 2), e.slice(2, 4)].filter(x => x.length === 2).map(x => x.join(':'))
/** What the files say about a question: { q, options, right, at }, `at` the places of the sentences that prove it. */
function meant (ref) {
  const [id, what] = ref.split(':')
  const story = STORIES.find(s => s.id === id); const ep = SERIES.find(e => e.id === id)
  if (what === 'find') return { q: EVIDENCE.stories[id].find.zh, at: places(EVIDENCE.stories[id].find.at) }
  if (what[0] === 'r') { const r = ep.replies[what[1] - 1]; return { q: r.q, right: r.right[0], options: [r.right, ...r.wrong].map(o => o[0]), at: [] } }
  const d = (story || ep).quiz[what - 1]
  return { q: d.q, right: d.options[d.answer], options: d.options, at: places((story ? EVIDENCE.stories[id].quiz : EVIDENCE.series[id])[what - 1]) }
}

/* ---------------- the page ---------------- */
const look = ctx => ctx.page.evaluate(() => {
  const root = [...document.querySelectorAll('[data-screen]')].at(-1)
  const q = [...document.querySelectorAll('[data-q]')].at(-1)
  const text = []
  for (const e of document.querySelectorAll('[data-at]')) {
    const last = text.at(-1)
    if (last?.at === e.dataset.at) last.en += ' ' + e.textContent
    else text.push({ at: e.dataset.at, en: e.textContent, who: e.closest('.b')?.querySelector('.b__name')?.textContent.trim() || '' })
  }
  return {
    step: root?.dataset.step || '', id: root?.dataset.story || root?.dataset.episode || '', text,
    now: document.querySelector('.s--now')?.dataset.at || '', picked: [...document.querySelectorAll('.s--pick')].map(e => e.dataset.at),
    open: document.querySelector('[data-act="dock"]')?.getAttribute('aria-expanded') === 'true',
    q: q && { kind: q.dataset.q, ref: q.dataset.ref, state: q.dataset.state, text: q.innerText, options: [...q.querySelectorAll('[data-opt]')].map(o => ({ i: o.dataset.opt, text: o.innerText.trim(), mark: /--right/.test(o.className) ? 'right' : /--wrong/.test(o.className) ? 'wrong' : '' })) }
  }
})
/** The sentences marked as the proof, once the page has come to rest: { at, seen }, `seen`: neither header nor dock is on them. */
async function proofs (ctx) {
  const now = () => ctx.page.evaluate(() => {
    const from = document.querySelector('.shead')?.getBoundingClientRect().bottom || 0
    const to = document.querySelector('.qd')?.getBoundingClientRect().top ?? innerHeight
    const by = {}
    for (const e of document.querySelectorAll('[data-evidence]')) { const r = e.getBoundingClientRect(); const b = by[e.dataset.at] ||= [Infinity, -Infinity]; b[0] = Math.min(b[0], r.top); b[1] = Math.max(b[1], r.bottom) }
    return Object.entries(by).map(([at, [top, bottom]]) => ({ at, seen: top >= from - 1 && (bottom <= to + 1 || bottom - top > to - from), y: `${Math.round(top)}–${Math.round(bottom)} of ${Math.round(from)}–${Math.round(to)}` }))
  })
  // (at rest: the dock grows to its new height and the page scrolls after it — two looks alike)
  let list = await now(); let before
  for (let k = 0; k < 20 && (JSON.stringify(list) !== before || !list[0]?.seen); k++) { before = JSON.stringify(list); await ctx.page.waitForTimeout(140); list = await now() }
  return list
}
/** Until the page has stopped scrolling. */
async function still (ctx) {
  let y = -1
  for (let k = 0; k < 16; k++) { const now = await ctx.page.evaluate(() => Math.round(scrollY)); if (now === y) return; y = now; await ctx.page.waitForTimeout(140) }
}
/** A sentence, brought under the header by hand, and tapped on its first word. */
async function touchSentence (ctx, at) {
  await ctx.page.evaluate(at => { const e = document.querySelector(`[data-at="${at}"]`); scrollTo(0, scrollY + e.getBoundingClientRect().top - 130) }, at)
  await ctx.page.waitForTimeout(80)
  await ctx.page.locator(`[data-at="${at}"] .tt__w`).first().click({ timeout: 2000 }).catch(() => {})
  await ctx.page.waitForTimeout(80)
}
async function openDock (ctx) {
  await ctx.held()
  if (!(await look(ctx)).open) { await ctx.tap('[data-act="dock"]'); await ctx.page.waitForTimeout(420) }   // (it slides up)
}

/* ---------------- the questions ---------------- */
/** The one in the dock is answered, right or wrong as the run wants it, and its mark and its proof are compared. */
async function answer (ctx, tag) {
  const { page, check, texts } = ctx
  const { q, text } = await look(ctx); const { ref, kind } = q; const m = meant(ref)
  const right = ctx.wantsRight()
  if (kind !== 'find') {
    check(`${tag}: ${ref} is asked as the file has it${kind === 'reply' ? ', heard and not shown' : ''}`, [...q.options.map(o => bare(o.text))].sort().join() === [...m.options.map(bare)].sort().join() && bare(q.text).includes(bare(m.q)) === (kind !== 'reply'), `${q.text.replace(/\s+/g, ' ').slice(0, 160)}`)
    const wrong = q.options.filter(o => !same(o.text, m.right))
    await ctx.held()
    await page.locator(`[data-ref="${ref}"] [data-opt="${(right ? q.options.find(o => same(o.text, m.right)) : wrong[Math.floor(ctx.rand() * wrong.length)])?.i}"]`).click({ timeout: 3000 }).catch(() => {})
  } else {
    const others = text.map(x => x.at).filter(at => !m.at.includes(at))
    const at = right ? m.at[0] : others[Math.floor(ctx.rand() * others.length)]
    await ctx.held(); await touchSentence(ctx, at)
    const picked = (await look(ctx)).picked
    check(`${tag}: ${ref}: a tap on a sentence chooses it, and opens no card`, picked.length > 0 && picked.every(x => x === at) && !(await ctx.vis('.pop')), `${at} tapped, ${picked.join() || 'none'} chosen`)
    await ctx.held(); await ctx.tap('[data-act="check"]')
  }
  await page.locator(`[data-ref="${ref}"][data-state="done"]`).waitFor({ timeout: 3000 }).catch(() => {})
  const a = await look(ctx)
  const marks = kind === 'find'
    ? /就是這一句/.test(a.q.text) === right
    : a.q.options.every(o => o.mark === (same(o.text, m.right) ? 'right' : 'wrong')) && a.q.options.length === (right ? 1 : 2)
  check(`${tag}: ${ref}, answered ${right ? 'right' : 'wrong'}, is marked as the file says`, a.q.state === 'done' && marks, JSON.stringify([a.q.state, a.q.options]))
  if (m.at.length) {
    const list = await proofs(ctx)
    check(`${tag}: ${ref}: the sentence that proves it is marked in the text, and nothing hides it`, list.map(x => x.at).sort().join() === [...m.at].sort().join() && !!list[0]?.seen, `${JSON.stringify(list)}, meant ${m.at.join()}`)
    texts.proofs++
  } else if (!right) {
    check(`${tag}: ${ref}: a missed reply says why, in one line, and what everything means`, await page.locator('.qd [data-reason]').count() === 1 && bare(a.q.text).includes(bare(m.q)), a.q.text.replace(/\s+/g, ' ').slice(0, 200))
  }
  return right
}

/**
 * All of them, from the one the dock is at. → { right, total } of the whole sitting, or null when some had been
 * answered before the player came (the thumb, or an earlier visit).
 */
async function answers (ctx, tag, refs) {
  const { page, check, shot } = ctx
  const got = new Map(); const before = (await ctx.state()).today
  for (let turn = 0; turn < 20; turn++) {
    await openDock(ctx)
    const { q, step } = await look(ctx)
    if (step === 'result' || !q) break
    if (turn < 5 && q.state === 'ask') await shot(`${tag.split(' ').at(-1)}-${q.kind}-ask`)
    if (q.state === 'ask') got.set(q.ref, await answer(ctx, tag))
    if (turn < 5) { if (ctx.opt.shots) await page.waitForTimeout(500); await shot(`${tag.split(' ').at(-1)}-${q.kind}-${got.get(q.ref) ? 'right' : 'wrong'}`) }   // (the dock moves to its new height)
    const last = q.ref === refs.at(-1)
    await ctx.held(); await ctx.tap('[data-next]')
    if (last) {
      await page.locator('[data-step="result"]').waitFor({ timeout: 3000 }).catch(() => {})
      if (got.size < refs.length) return null
      const right = [...got.values()].filter(Boolean).length; const { today } = await ctx.state()
      return { right, total: refs.length, points: (today.article_correct || 0) - (before.article_correct || 0), asked: (today.article_total || 0) - (before.article_total || 0) }
    }
    await page.waitForTimeout(150)
    const next = refs[refs.indexOf(q.ref) + 1]
    check(`${tag}: after ${q.ref} comes ${next}`, (await look(ctx)).q?.ref === next, (await look(ctx)).q?.ref)
    if (await ctx.between()) { await page.locator('[data-q]').first().waitFor({ state: 'attached', timeout: 5000 }).catch(() => {}); const at = await look(ctx); check(`${tag}: come back to in the middle, it goes on with ${next}, the dock open`, at.open && at.q?.ref === next && at.q.state === 'ask', JSON.stringify([at.step, at.open, at.q?.ref, at.q?.state])) }
  }
  return null
}

/** What the page says at its end: { stars, said } */
const resultOf = ctx => ctx.page.evaluate(() => ({ stars: ((document.querySelector('[data-step="result"] .stars__t')?.textContent || '').match(/★/g) || []).length, said: (document.querySelector('.re')?.innerText || '').replace(/\s+/g, ' ') }))
async function atTheEnd (ctx, tag, got, title) {
  const { check, shot } = ctx
  await ctx.page.waitForTimeout(300); await still(ctx); await shot(`${tag.split(' ').at(-1)}-result`)
  if (!got) return null
  const r = await resultOf(ctx)
  check(`${tag}: ${got.right} of ${got.total} right: said so, with its stars, and the day gets them once`, r.stars === starsFor(got.right, got.total) && r.said.replace(/\s/g, '').includes(`答對${got.right}/${got.total}`.replace('/', '／')) && got.points === got.right && got.asked === got.total, `${JSON.stringify(r)}, points +${got.points}/${got.asked} (${title})`)
  return r
}

/* ---------------- a story ---------------- */
export async function playStory (ctx, { tag } = { tag: ctx.dayLabel }) {
  const { page, check, shot, texts } = ctx
  if (await ctx.routeNow() !== '/story') await ctx.openStation('read')
  await page.locator('[data-story]').first().waitFor({ timeout: 6000 }).catch(() => {})
  tag = `${tag} story`
  let p = await look(ctx); const story = STORIES.find(s => s.id === p.id)
  const row = (await ctx.state()).stations.find(s => s.key === 'read')
  check(`${tag}: the story the day names is opened`, !!story && row.title.includes(story.title_zh), `"${row.title}", opened ${p.id}`)
  if (!story) return
  const lines = linesOf(story)
  check(`${tag}: ${story.id} is on the page from its first sentence to its last`, p.text.map(x => x.at).join() === lines.map(l => l.at).join() && p.text.every((x, k) => same(x.en, lines[k].en)), p.text.filter((x, k) => !same(x.en, lines[k]?.en || '')).slice(0, 2).map(x => `${x.at} ${x.en}`).join(' | '))
  await shot('story')
  if (!texts.stories.length && p.step === 'read') await tryStory(ctx, tag, story)
  if (await ctx.between()) await page.locator('[data-story]').first().waitFor({ timeout: 5000 }).catch(() => {})
  const got = await answers(ctx, tag, [1, 2, 3, 'find'].map(x => `${story.id}:${x}`))
  await atTheEnd(ctx, tag, got, story.title)
  const kept = await page.evaluate(id => { try { return JSON.parse(localStorage.getItem(`ngsl.stories.${id}`) || '{}') } catch { return {} } }, USER_ID)
  if (got) check(`${tag}: its stars are kept`, kept[story.id] >= starsFor(got.right, got.total), JSON.stringify(kept))
  texts.stories.push({ tag, id: story.id, at: ctx.now(), ...got })
}

/** What can be done with a text, tried once a run: ▶, a paragraph's Chinese, a word. */
async function tryStory (ctx, tag, story) {
  const { page, check, shot } = ctx; const lines = linesOf(story)
  await page.evaluate(() => scrollTo(0, 0)); await ctx.held(); await ctx.tap('[data-act="play"]')
  const lit = at => page.waitForFunction(at => document.querySelector('.s--now')?.dataset.at === at, at, { timeout: 15000 }).then(() => true).catch(() => false)
  const first = await lit(lines[0].at) && await lit(lines[1].at) && await lit(lines[2].at)
  await shot('story-aloud')
  const heard = (await ctx.heard(12)).filter(h => !h.word).map(h => h.text)
  await ctx.held(); await ctx.tap('[data-act="play"]'); await page.waitForTimeout(400)
  const n = await page.evaluate(() => (window.__ttsTrace || []).length); await page.waitForTimeout(700)
  check(`${tag}: ▶ reads it aloud from the first sentence on and marks each; ▶ again and it is quiet`, first && lines.slice(0, 2).every(l => heard.some(t => l.en.startsWith(t))) && n === await page.evaluate(() => (window.__ttsTrace || []).length) && !(await look(ctx)).now, JSON.stringify(heard))
  await ctx.tap('[data-act="zh"]'); await page.waitForTimeout(150)
  const zh = await ctx.textOf('.blk__zh')
  check(`${tag}: 中 shows the Chinese of that paragraph`, same(zh, story.pages[0].lines.map(l => l.zh).join('')), zh)
  await ctx.tap('[data-act="zh"]')
  await touchSentence(ctx, lines[2].at)
  const card = await page.evaluate(at => { const p = document.querySelector('.pop')?.getBoundingClientRect(); const w = document.querySelector(`[data-at="${at}"] .tt__w`).getBoundingClientRect(); return p && { over: p.top < w.bottom && p.bottom > w.top, text: document.querySelector('.pop').innerText.replace(/\s+/g, ' ') } }, lines[2].at)
  await page.waitForTimeout(250); await shot('story-word')
  check(`${tag}: a word says what it means, beside its line and not on it`, !!card && !card.over && /[\u4e00-\u9fff]/.test(card.text) && !/沒有翻譯|查不到/.test(card.text), JSON.stringify(card))
  await page.evaluate(() => scrollBy(0, 60)); await page.waitForTimeout(400)
  check(`${tag}: scrolling closes it`, !(await ctx.vis('.pop')))
}

/* ---------------- an episode ---------------- */
const newest = ctx => ctx.page.evaluate(() => {
  const b = [...document.querySelectorAll('.b')]; const r = b.at(-1)?.getBoundingClientRect()
  const from = document.querySelector('.shead')?.getBoundingClientRect().bottom || 0; const to = document.querySelector('.qd')?.getBoundingClientRect().top ?? innerHeight
  const seen = !!r && r.top >= from - 1 && r.bottom <= to + 1
  return { n: b.length, seen, ...(r && !seen ? { box: [r.top, r.bottom].map(Math.round), free: [from, to].map(Math.round) } : {}) }
})
const bubbles = (ctx, n, ms = 30000) => ctx.page.waitForFunction(n => document.querySelectorAll('.b').length >= n, n, { timeout: ms }).then(() => true).catch(() => false)

/**
 * One day's episode. The run's first is played to its end — paused, gone on with, left alone — the later ones are
 * read (直接看對白) after a few bubbles.
 */
export async function playSeries (ctx, { tag } = { tag: ctx.dayLabel }) {
  const { page, check, shot, texts } = ctx
  if (await ctx.routeNow() !== '/series') await ctx.openStation('read')
  await page.locator('[data-episode]').first().waitFor({ timeout: 6000 }).catch(() => {})
  tag = `${tag} series`
  const s0 = await ctx.state(); let p = await look(ctx); const ep = SERIES.find(e => e.id === p.id)
  const want = s0.seriesToday || SERIES.find(e => !(s0.seriesLog[e.id]?.stars >= 1))?.id
  check(`${tag}: the next episode in order is opened (${want})`, !!ep && ep.id === want && s0.stations.find(s => s.key === 'read').title.includes(ep.title_zh), `${p.id}; the row says "${s0.stations.find(s => s.key === 'read').title}"`)
  if (!ep) return
  const lines = linesOf(ep); const first = !texts.episodes.length
  if (p.step === 'cover') {
    const cast = await page.locator('.cast .who').allTextContents()
    check(`${tag}: the cover names who is in it`, cast.map(t => t.trim()).join() === speakersOf(ep).join(), cast.join())
    await shot('series-cover')
    await ctx.held(); await ctx.tap('[data-act="start"]')
    await bubbles(ctx, 3)
    p = await newest(ctx); await page.waitForTimeout(350)
    check(`${tag}: the bubbles come one by one, the newest where it can be read`, p.n >= 3 && p.n < lines.length && (await newest(ctx)).seen, JSON.stringify([p, await newest(ctx)]))
    await shot('series-playing')
    if (first) {
      await ctx.held(); await ctx.tap('[data-act="play"]'); await page.waitForTimeout(500)
      const n = (await newest(ctx)).n; await page.waitForTimeout(1500)
      check(`${tag}: paused, no other bubble comes`, (await newest(ctx)).n === n, `${n} → ${(await newest(ctx)).n}`)
    }
  }
  const had = (await newest(ctx)).n
  if (await ctx.between()) {
    await page.locator('[data-episode]').first().waitFor({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300)
    const now = await newest(ctx)
    check(`${tag}: come back to in the middle, the bubbles are there (${had}), and it waits`, now.n >= had && (had === lines.length || now.seen) && !(await ctx.vis('.pb--on')), JSON.stringify(now))
  }
  if (first && (await newest(ctx)).n < lines.length) {
    await ctx.held(); await ctx.tap('[data-act="play"]')
    check(`${tag}: ▶ plays it on to its last line`, await bubbles(ctx, lines.length, 90000), `${(await newest(ctx)).n} of ${lines.length}`)
    await page.locator('.says').waitFor({ timeout: 15000 }).catch(() => {})
    const heard = (await ctx.heard(80)).filter(h => !h.word && /^#\/series/.test(h.at))
    const inVoice = lines.filter(l => heard.some(h => l.en.startsWith(h.text) && h.voice === CAST[l.who].voice))
    // (a reload in the middle forgets what was heard before it)
    check(`${tag}: each line in its speaker's voice`, heard.length > 3 && heard.every(h => lines.some(l => l.en.startsWith(h.text) && h.voice === CAST[l.who].voice)), JSON.stringify(heard.slice(0, 4)))
    texts.heard += inVoice.length; for (const h of heard) texts.voices.add(h.voice)
  } else await ctx.held().then(() => ctx.tap('[data-act="show-all"]'))
  await page.waitForTimeout(200)
  p = await look(ctx)
  check(`${tag}: ${ep.id} is on the page, line by line, each with its speaker`, p.text.map(x => x.at).join() === lines.map(l => l.at).join() && p.text.every((x, k) => same(x.en, lines[k].en) && x.who === lines[k].who), p.text.filter((x, k) => !same(x.en, lines[k]?.en || '')).slice(0, 2).map(x => `${x.at} ${x.en}`).join(' | '))
  const says = await page.evaluate(() => [...document.querySelectorAll('[data-at] [data-saying]')].map(e => e.textContent.trim()))
  check(`${tag}: each saying is underlined where it is said, and listed at the end`, says.map(s => bare(s).toLowerCase()).sort().join() === ep.phrases.map(x => bare(x.form || x.en).toLowerCase()).sort().join() && await page.locator('.says__p').count() === ep.phrases.length, says.join(' | '))
  if (first && !(await look(ctx)).open) {
    await page.evaluate(() => { const e = document.querySelector('[data-at] [data-saying]'); scrollTo(0, scrollY + e.getBoundingClientRect().top - 200) }); await page.waitForTimeout(100)
    const said = (await page.locator('[data-at] [data-saying]').first().textContent()).trim(); const ph = ep.phrases.find(x => same((x.form || x.en).toLowerCase(), said.toLowerCase()))
    await ctx.held(); await ctx.tap('[data-at] [data-saying]'); await page.waitForTimeout(350)
    const note = await ctx.textOf('.pop')
    check(`${tag}: a tap on a saying opens its note`, !!ph && bare(note).includes(bare(ph.zh)) && bare(note).includes(bare(ph.ex)), note)
    await shot('series-note')
    await page.keyboard.press('Escape'); await page.waitForTimeout(250)
  }
  const got = await answers(ctx, tag, [1, 2, 3, 'r1', 'r2'].map(x => `${ep.id}:${x}`))
  const r = await atTheEnd(ctx, tag, got, ep.title)
  const s1 = await ctx.state(); const next = SERIES[SERIES.indexOf(ep) + 1]
  if (got) {
    check(`${tag}: its stars are kept, and today's episode stays today's`, s1.seriesLog[ep.id]?.stars === starsFor(got.right, got.total) && s1.seriesToday === ep.id && s1.seriesNext === (next?.id || null), JSON.stringify([s1.seriesLog[ep.id], s1.seriesToday, s1.seriesNext]))
    check(`${tag}: the next one is named, and opens tomorrow`, next ? bare(r.said).includes(bare(next.title)) && r.said.includes('明天開放') : r.said.includes('下一批'), r.said)
  }
  texts.episodes.push({ tag, id: ep.id, ...got })
}
export const players = { series: playSeries, story: playStory }
export const screens = { '/series': ctx => playSeries(ctx), '/story': ctx => playStory(ctx) }

/** For the thumb: a sentence to find. (Its options are all over the text, and most of them under the dock.) */
async function anySentence (ctx) {
  const { q, text, picked } = await look(ctx).catch(() => ({}))
  if (q?.kind !== 'find' || q.state !== 'ask' || picked.length) return null
  await touchSentence(ctx, text[Math.floor(ctx.rand() * text.length)].at)
  return 'find: a sentence'
}
export const moves = [anySentence]

/* ---------------- the same day, after that ---------------- */
const standing = s => JSON.stringify([s.stations.map(x => [x.key, x.state]), s.turns, s.points, s.today.article_total, s.seriesToday])

/** The story: opened again it is practice; one from the shelf ticks nothing either. */
export async function storyAgain (ctx, tag) {
  const { page, check, shot, URL0 } = ctx
  const s0 = await ctx.state(); const id = ctx.texts.stories.at(-1).id
  await page.goto(URL0 + '#/story'); await page.waitForTimeout(500); await shot('story-shelf')
  const shelf = await page.evaluate(() => [...document.querySelectorAll('.book[data-story]')].map(b => ({ id: b.dataset.story, stars: (b.innerText.match(/★/g) || []).length || (b.textContent.match(/★/g) || []).length })))
  check(`${tag}: 故事屋 has every story, with the stars of the one read today`, shelf.map(x => x.id).sort().join() === STORIES.map(s => s.id).sort().join() && shelf.find(x => x.id === id).stars > 0 && shelf.filter(x => x.stars).length === new Set(ctx.texts.stories.map(x => x.id)).size, JSON.stringify(shelf.filter(x => x.stars)))
  const other = STORIES.find(s => s.id !== id)
  await page.locator(`.book[data-story="${other.id}"]`).click(); await page.locator(`[data-screen][data-story="${other.id}"]`).waitFor({ timeout: 4000 }).catch(() => {})
  const got = await answers(ctx, `${tag} shelf`, [1, 2, 3, 'find'].map(x => `${other.id}:${x}`))
  await ctx.held(); await ctx.tap('[data-act="leave"]'); await page.waitForTimeout(400)
  check(`${tag}: ${other.id}, read from the shelf, ends there; nothing is ticked, no points`, !!got && await page.evaluate(() => location.hash) === '#/story' && standing(await ctx.state()) === standing(s0), `${JSON.stringify(got)} ${standing(s0)} → ${standing(await ctx.state())}`)
  await page.goto(URL0 + '#/'); await page.waitForTimeout(400)
}

/** The episode: opened again it is today's, not the next one; the list holds that back until tomorrow; one watched again ticks nothing. */
export async function seriesAgain (ctx, tag) {
  const { page, check, shot, tap, URL0 } = ctx
  const s0 = await ctx.state(); const seen = ctx.texts.episodes.length
  await page.goto(URL0 + '#/series?phase=1'); await page.waitForTimeout(500)
  check(`${tag}: opened again it is today's episode, not the next`, (await look(ctx)).id === s0.seriesToday, `${(await look(ctx)).id}, today ${s0.seriesToday}, next ${s0.seriesNext}`)
  const list = async () => {
    await page.goto(URL0 + '#/courses'); await page.waitForTimeout(500)
    if (!(await ctx.vis('.point--ep'))) await tap('[data-course="series"] .toc__row') || await tap('.toc__more:has-text("集")')
    await page.waitForTimeout(250)
    return page.evaluate(() => [...document.querySelectorAll('.point--ep')].map(b => ({ t: (b.innerText + ' ' + b.textContent).replace(/\s+/g, ' '), off: b.disabled })))
  }
  const rows = await list()
  check(`${tag}: 課程 lists the episodes: those watched with their stars, the next one 明天開放, the rest waiting`, rows.length > seen && rows.every((r, k) => (k < seen ? !r.off && /★/.test(r.t) : k === seen ? r.off && /明天開放/.test(r.t) : r.off)), rows.slice(0, seen + 2).map(r => `${r.t}${r.off ? ' (shut)' : ''}`).join(' | '))
  await shot('courses-series')
  if (s0.seriesNext) {
    await page.goto(URL0 + `#/series?ep=${s0.seriesNext}`); await page.waitForTimeout(500)
    check(`${tag}: … nor does its address open it`, await ctx.routeNow() === '/courses', await ctx.routeNow())
    await list()
  }
  await page.locator('.point--ep:not([disabled])').first().click().catch(() => {}); await page.waitForTimeout(500)
  const id = (await look(ctx)).id
  await ctx.held(); await tap('[data-act="show-all"]'); await page.waitForTimeout(200)
  const got = await answers(ctx, `${tag} again`, [1, 2, 3, 'r1', 'r2'].map(x => `${id}:${x}`))
  await ctx.held(); await tap('[data-act="leave"]'); await page.waitForTimeout(400)
  check(`${tag}: ${id}, watched again, leads back to the list; nothing is ticked, no points, the next one is the same`, !!got && await ctx.routeNow() === '/courses' && standing(await ctx.state()) === standing(s0) && (await ctx.state()).seriesNext === s0.seriesNext, `${JSON.stringify(got)} ${standing(s0)} → ${standing(await ctx.state())}`)
  await page.goto(URL0 + '#/'); await page.waitForTimeout(400)
}

/** The song of the week, from the home screen's card: a plain link, nothing from YouTube, the questions. */
export async function playSong (ctx, tag) {
  const { page, check, shot, vis, tap, textOf, routeNow, URL0 } = ctx
  const home = 'a[href$="#/song"]'
  await page.locator(home).first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(150)
  const card = (await textOf(home)).replace(/\s+/g, ' ')
  await tap(home); await page.waitForTimeout(500)
  const link = await page.evaluate(() => { const a = document.querySelector('.sg a.btn'); return a ? { href: a.href, target: a.target, rel: a.rel, text: a.innerText.trim() } : null })
  check(`${tag}: 本週一歌 on the home screen opens the song; its link is a plain new-tab link to the official video`, card.startsWith('本週一歌') && (await routeNow()) === '/song' && !!link && /^https:\/\/www\.youtube\.com\/watch\?v=/.test(link.href) && link.target === '_blank' && /noopener/.test(link.rel) && /noreferrer/.test(link.rel) && link.text.includes('到 YouTube 看官方影片'), `${card} · ${JSON.stringify(link)}`)
  check(`${tag}: the song page embeds nothing`, (await page.locator('iframe, video, embed, object').count()) === 0)
  await shot('song')
  if (await vis('.lyr')) {
    check(`${tag}: a public-domain song has its words, each with a speaker button, said (not sung)`, (await page.locator('.lyr .lyr__l').count()) > 2 && (await page.locator('.lyr .audio').count()) === (await page.locator('.lyr .lyr__l').count()) && (await page.locator('main').innerText()).includes('這裡是唸的，不是唱的'))
    await page.locator('.lyr').first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(150)
    await shot('song-lyrics')
  }
  for (let k = 0; k < 3; k++) {
    await page.locator('.sq').nth(k).locator('.qopt').first().click().catch(() => {})
    await page.waitForTimeout(80)
  }
  await page.locator('.sq__done').first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(150)
  const doneText = await textOf('.sq__done')
  const kept = await page.evaluate(id => { try { return JSON.parse(localStorage.getItem(`ngsl.songs.${id}`) || '{}') } catch { return {} } }, USER_ID)
  check(`${tag}: the three questions are answered and kept on this device`, /答對 \d\/3/.test(doneText) && Object.values(kept).some(v => typeof v.quiz === 'number'), `${doneText} · ${JSON.stringify(kept)}`)
  await shot('song-quiz')
  await page.goto(URL0 + '#/'); await page.waitForTimeout(400)
}

/* ---------------- the day loop's hooks ---------------- */
/** The home screen names what is read today. */
export async function morning (ctx, { tag, s }) {
  const today = s.stations.find(x => x.key === 'read')
  if (!['story', 'series'].includes(today?.type) || today.state === 'empty') return
  // (a story's title comes with the stories, a moment after the page)
  await ctx.page.waitForFunction(() => /[\u4e00-\u9fff]{3}/.test(document.querySelector('[data-station="read"]')?.innerText || ''), null, { timeout: 4000 }).catch(() => {})
  const { id, title } = (await ctx.state()).types.read; const row = await ctx.textOf('[data-station="read"]')
  const text = [...STORIES, ...SERIES].find(x => x.id === id)
  ctx.check(`${tag}: the home screen names today's ${today.type}`, !!text && row.includes(text.title_zh), `"${row}", ${id} "${title}"`)
}

/** Once a run for each: the day's text opened again, one read for practice; the song. */
export async function evening (ctx, { tag }) {
  const { texts } = ctx; const { stations } = await ctx.state(); const read = stations.find(x => x.key === 'read')
  if (read.state !== 'done' || !['story', 'series'].includes(read.type) || texts.again.has(read.type)) return
  if (!(read.type === 'story' ? texts.stories : texts.episodes).some(x => x.tag.startsWith(tag))) return   // (played by the thumb)
  texts.again.add(read.type)
  if (await ctx.routeNow() !== '/') await ctx.goHome()
  if (read.type === 'story') return storyAgain(ctx, tag)
  await seriesAgain(ctx, tag); await playSong(ctx, tag)
}

/** The run's totals. */
export function finish (ctx) {
  const { texts, check } = ctx; const { stories, episodes } = texts
  if (episodes.length) check('影集: the episodes came in order, one a day', episodes.every((d, k) => d.id === SERIES[k].id) && new Set(episodes.map(d => d.tag)).size === episodes.length, episodes.map(d => `${d.tag} ${d.id}`).join(', '))
  // (the plan brings one back only when it was read with fewer than three stars, five days or more before: storyPlan.js)
  const back = stories.filter((d, k) => stories.slice(0, k).some(b => b.id === d.id && !(starsFor(b.right, b.total) < 3 && Math.round((d.at - b.at) / 86400000) >= REREAD_MIN)))
  if (stories.length > 1) check('故事: another one each time, or one that went badly a week ago', !back.length, stories.map(d => `${d.tag} ${d.id} ${d.right}/${d.total}`).join(', '))
  const said = l => l.map(d => `${d.id} ${d.total ? `${d.right}/${d.total}` : '—'}`).join(' ') || '—'
  console.log(`  reading: stories ${said(stories)} · episodes ${said(episodes)} · ${texts.proofs} proofs looked at · ${texts.heard} lines heard in ${[...texts.voices].join('/') || 'no'} voices`)
}
