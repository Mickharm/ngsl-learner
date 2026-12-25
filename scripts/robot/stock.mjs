/**
 * 大掃除: the old pile, five words at a time (views/StockView.vue). v8 opened a class day with it; since v9 the review
 * is warmed up with ten of its words a set, and this is a page of the games tab, for whoever wants the pile gone sooner.
 *
 *   play(ctx)      one batch, after the last day of a run: from the games tab to its result, with a reload and a way
 *                  home in the middle, every way of answering, and the server's rows compared before and after
 *
 * What fails the run here:
 *   · a word that passed and has more than its due date changed; a review_log row, a notebook row, an answer or a
 *     point counted for it; a second answer for the same word that writes anything
 *   · a screen that is not five pile words (fewer on the last) and two more meanings than words, each word's own once
 *     and two of none; two words of a screen sharing a meaning; a meaning below the screen (VIEW=375x667)
 *   · a mark or a dimmed meaning other than the answer calls for; a tap taken while a new word comes up; missed words
 *     not taught; a reload, or leaving and coming back, that shows another screen
 *   · a page that runs on a deck that is not loaded
 */
import { spreadDays } from '../../src/lib/inventory.js'
import { STOCK_MINUTES } from '../../src/lib/minutes.js'
import { DAY, dayOf } from './core.mjs'

export function init (ctx) {
  // the sets: every word ever answered that way; `verdict`: how a word was answered the last time
  ctx.stock = { right: new Set(), slow: new Set(), wrong: new Set(), idk: new Set(), verdict: new Map(), dimWrong: 0, aside: 0, tops: new Set(), doubleTap: 0, earlyNext: 0, earlyScreen: 0, screens: 0, taught: 0, reload: null, home: null, fit: 0 }
}

/** The server's row of a card. */
const cardRow = (ctx, id) => ctx.db.card_progress.find(r => r.word_id === id)
const dayRowOf = ctx => ctx.db.daily_log.find(r => r.day === dayOf(ctx.now())) || {}
const counts = r => `${r.review_count || 0}/${r.new_count || 0}/${r.total_count || 0}/${r.correct_count || 0}`
/** The senses of a meaning as the screen shows it ("得到；獲得" → two). */
const piecesOf = zh => String(zh).split('；').filter(Boolean)

/** The screen of five words and seven meanings, as it stands. */
const readStock = ctx => ctx.page.evaluate(() => {
  const rows = [...document.querySelectorAll('.stk__row')].map(r => {
    const w = r.querySelector('.stk__word')
    return {
      head: w?.textContent.trim() || '', now: r.classList.contains('stk__row--now'),
      mark: r.classList.contains('stk__row--pass') ? 'pass' : r.classList.contains('stk__row--miss') ? 'miss' : r.classList.contains('stk__row--gone') ? 'gone' : '',
      idk: !!r.querySelector('.stk__idk'), oneLine: !!w && w.scrollWidth <= w.clientWidth + 1 && w.getBoundingClientRect().height < 40
    }
  })
  const chips = [...document.querySelectorAll('.stk__chips .opt')].map(c => ({ text: c.textContent.trim(), used: c.classList.contains('opt--mute'), disabled: c.disabled, bottom: c.getBoundingClientRect().bottom, height: c.getBoundingClientRect().height }))
  return {
    rows, chips, header: (document.querySelector('.shead__count')?.textContent || '').replace(/\s/g, ''),
    wide: document.scrollingElement.scrollWidth - innerWidth, vh: innerHeight, sy: Math.round(scrollY),
    top: Math.round(document.querySelector('.stk__chips')?.getBoundingClientRect().top ?? -1), now: Date.now()
  }
})
const sameScreen = (a, b) => a.rows.map(r => r.head).join() === b.rows.map(r => r.head).join() && a.chips.map(c => c.text).join() === b.chips.map(c => c.text).join()
/** Wait until the screen on show is not `t` any more (another screen, the list of misses, or the result). */
const screenGone = (ctx, t) => ctx.page.waitForFunction(heads => {
  if (document.querySelector('.stk__teach, .stk__res')) return true
  const now = [...document.querySelectorAll('.stk__row .stk__word')].map(e => e.textContent.trim()).join()
  return now && now !== heads
}, t.rows.map(r => r.head).join(), { timeout: 4000 }).then(() => true).catch(() => false)

/** What a fresh screen must be: words of the pile, each with its one meaning, two meanings of none, all fitting. */
function checkScreen (ctx, t, bad, G) {
  const { stock, isPileRow } = ctx
  const { idOfHead, glossesOf, fullOf } = ctx.dict
  const heads = t.rows.map(r => r.head)
  const ids = heads.map(h => idOfHead.get(h.toLowerCase()))
  const tag = heads.join(',')
  if (!t.rows.length || t.rows.length > 5 || t.chips.length !== t.rows.length + 2) bad.push(`${tag}: ${t.rows.length} words and ${t.chips.length} meanings`)
  if (new Set(t.chips.map(c => c.text)).size !== t.chips.length) bad.push(`${tag}: two meanings are the same — ${t.chips.map(c => c.text).join(' | ')}`)
  ids.forEach((id, k) => {
    // a word still to answer is in the pile by the rule now; one already marked has left it — it must be one answered here
    if (!id || (t.rows[k].mark ? !stock.verdict.has(id) : !isPileRow(cardRow(ctx, id), t.now))) bad.push(`${heads[k]}: not a word of the pile (${id ? JSON.stringify((({ due_at, introduced_at, last_grade, state }) => ({ due_at, introduced_at, last_grade, state }))(cardRow(ctx, id) || {})) : 'no such word'})`)
    else if (t.chips.filter(c => c.text === fullOf(id)).length !== 1) bad.push(`${heads[k]}: its meaning ${fullOf(id)} is not on the screen once — ${t.chips.map(c => c.text).join(' | ')}`)
  })
  // the two that are no word's: no sense of theirs is a sense of a word on the screen
  const own = new Set(ids.map(fullOf))
  const senses = new Set(ids.flatMap(id => glossesOf(id)))
  const spare = t.chips.filter(c => !own.has(c.text))
  if (spare.length !== 2 || spare.some(c => piecesOf(c.text).some(p => senses.has(p)))) bad.push(`${tag}: the meanings that fit none — ${spare.map(c => c.text).join(' | ')}`)
  // no two words of one screen share a meaning
  ids.forEach((a, i) => ids.forEach((b, j) => { if (i < j && a && b && piecesOf(fullOf(a)).some(p => glossesOf(b).includes(p))) bad.push(`${heads[i]} and ${heads[j]} share a meaning on one screen`) }))
  if (t.rows.some(r => !r.oneLine) || t.wide > 1) bad.push(`${tag}: a word does not fit on one line (page ${t.wide}px wider)`)
  // the five words and seven meanings on the screen at once, without scrolling (iPhone SE: VIEW=375x667)
  if (t.sy > 0 || Math.max(...t.chips.map(c => c.bottom)) > t.vh + 0.5) bad.push(`${tag}: the meanings go below the screen (${Math.round(Math.max(...t.chips.map(c => c.bottom)))} of ${t.vh}, scrolled ${t.sy})`)
  else stock.fit++
  if (t.chips.some(c => c.height < 44)) bad.push(`${tag}: a meaning is less than 44 pt tall`)
  if (G && !new RegExp(`^\\d+/${G}$`).test(t.header)) bad.push(`${tag}: the header says ${t.header}, not "n/${G}"`)
  if (t.rows.length === 5) stock.tops.add(`${t.top}/${t.sy}`)
  stock.screens++
}

/**
 * Answer the current word (or, `aside`, another word's own 不認得) one way, and see that the screen does what
 * that answer calls for. `how`: right | slow (right, after six seconds) | wrong | dim (a meaning already
 * matched, tapped for another word) | idk | aside. Returns the word's id.
 */
async function stockAnswer1 (ctx, t, how, bad, probe = false) {
  const { page, stock, rand } = ctx
  const { idOfHead, fullOf } = ctx.dict
  const k = how === 'aside' ? t.rows.map((r, i) => (!r.mark && !r.now ? i : -1)).filter(i => i >= 0).pop() : t.rows.findIndex(r => r.now)
  if (k == null || k < 0) return null
  const head = t.rows[k].head
  const id = idOfHead.get(head.toLowerCase())
  const right = t.chips.findIndex(c => c.text === fullOf(id))
  if (right < 0 && how !== 'aside') how = 'idk'
  if (how === 'dim' && !t.chips.some(c => c.used)) how = 'wrong'
  const nowBefore = t.rows.findIndex(r => r.now)
  let chip = -1
  if (how === 'right' || how === 'slow') {
    if (how === 'slow') await page.waitForTimeout(6100)
    chip = right
    if (probe) {
      // the second tap of a double tap — on the same meaning, and on the 不認得 that moved under the finger —
      // in the very frame the next word becomes the current one: not taken
      const p = await page.evaluate(i => new Promise(resolve => {
        document.querySelectorAll('.stk__chips .opt')[i].click()
        requestAnimationFrame(() => {
          const now = document.querySelector('.stk__row--now')
          if (!now) return resolve({ none: true })
          const h = now.querySelector('.stk__word').textContent.trim()
          document.querySelectorAll('.stk__chips .opt')[i]?.click(); now.querySelector('.stk__idk')?.click()
          setTimeout(() => {
            const r = [...document.querySelectorAll('.stk__row')].find(x => x.querySelector('.stk__word').textContent.trim() === h)
            resolve({ head: h, taken: !r || r.classList.contains('stk__row--pass') || r.classList.contains('stk__row--miss') })
          }, 60)
        })
      }), chip)
      if (!p.none) { stock.doubleTap++; if (p.taken) bad.push(`after ${head}: a tap in the moment ${p.head} became the current word was taken`) }
    } else await page.locator('.stk__chips .opt').nth(chip).click()
  } else if (how === 'wrong' || how === 'dim') {
    const cands = t.chips.map((c, i) => i).filter(i => i !== right && (how === 'dim' ? t.chips[i].used : !t.chips[i].used))
    chip = cands[Math.floor(rand() * cands.length)]
    await page.locator('.stk__chips .opt').nth(chip).click()
  } else {
    await page.locator('.stk__row').nth(k).locator('.stk__idk').click()
  }
  await page.waitForTimeout(60)
  const after = await readStock(ctx)
  if (sameScreen(after, t)) {
    const r = after.rows[k]
    const want = how === 'right' || how === 'slow' ? 'pass' : 'miss'
    if (r.mark !== want) bad.push(`${head}: answered ${how}, and the row shows "${r.mark}"`)
    if (want === 'pass' && !after.chips[chip].used) bad.push(`${head}: right, and its meaning is not dimmed`)
    if ((how === 'wrong' || how === 'dim') && after.chips[chip].used !== t.chips[chip].used) bad.push(`${head}: wrong, and the meaning tapped changed (${t.chips[chip].used} → ${after.chips[chip].used})`)
    if (after.chips.some(c => c.disabled)) bad.push(`${head}: a meaning was disabled — a dimmed one can still be tapped`)
    if (how === 'aside' && after.rows.findIndex(x => x.now) !== nowBefore) bad.push(`${head}: 不認得 on another word moved the current word`)
    if (how !== 'aside') {
      const next = after.rows.findIndex(x => x.now)
      const expect = after.rows.findIndex(x => !x.mark)
      if (next !== expect) bad.push(`${head}: after it, the current word is row ${next}, not the first unanswered (${expect})`)
    }
  }
  if (how === 'dim') stock.dimWrong++
  if (how === 'aside') stock.aside++
  stock[how === 'dim' ? 'wrong' : how === 'aside' ? 'idk' : how].add(id); stock.verdict.set(id, how === 'dim' ? 'wrong' : how === 'aside' ? 'idk' : how)
  // the screen as the answer left it (the last answer of a screen: it gives way in under half a second)
  stock.last = sameScreen(after, t) ? after : null
  // the next word takes no taps for a moment (lib/tapGuard.js): a learner reads it first anyway
  if (!stock.last?.rows.every(r => r.mark)) await page.waitForTimeout(480)
  return id
}

/**
 * Play screens until `n` words are answered (or the result is up). The first sitting's first screen is one of
 * each kind of answer, its second is all right (the next screen comes by itself); the rest as the dice fall.
 * `at.reload` / `at.home`: after that many answers, reload the page / go home, and come back.
 */
async function stockRun (ctx, n, bad, { first = false, G = 0, K = 0, at = {} } = {}) {
  const { page, stock, shot, vis, tap, chance, quiet } = ctx
  const { seed, idOfHead } = ctx.dict
  const mine = { right: 0, slow: 0, miss: 0, ids: [] }
  let screenNo = 0
  while (mine.ids.length < n) {
    if (await vis('.stk__res')) break
    let t = await readStock(ctx)
    if (!t.rows.length) break
    checkScreen(ctx, t, bad, G)
    const plan = first && screenNo === 0 ? { 0: 'right', 1: 'wrong', 2: 'slow', 3: 'dim', 4: 'aside' } : null
    if (plan) await shot('stock-screen')
    // the first screen: 不認得 on the last word before anything else
    if (plan && t.rows.length === 5) { const id = await stockAnswer1(ctx, t, 'aside', bad); if (id) { mine.ids.push(id); mine.miss++ }; t = await readStock(ctx) }
    // the fourth: a learner who has read all five answers them in a run, a tap every 0.12 s — each one counts
    if (first && screenNo === 3 && !stock.fast && t.rows.length === 5 && t.rows.every(r => !r.mark) && mine.ids.length + 5 <= n) await fastScreen(ctx, t, bad, mine)
    while (mine.ids.length < n) {
      t = await readStock(ctx)
      const k = t.rows.findIndex(r => r.now)
      if (k < 0) break
      // a reload / leaving and coming back, in the middle of a screen: the same screen, as it was left
      for (const what of ['reload', 'home']) {
        if (at[what] !== mine.ids.length || stock[`did_${what}`]) continue
        stock[`did_${what}`] = true
        // (the answers' writes are let go first — sent 0.9 s after the last answer: WebKit reports a request cut
        // off by a reload as a page error, and what is checked here is the screen, not the outbox)
        if (what === 'reload') { await page.waitForTimeout(1400); await quiet(); await page.reload(); await page.waitForTimeout(300) } else { await tap('.shead__exit'); await page.waitForTimeout(400); await tap('[data-act="stock"]') }
        await page.locator('.stk__intro .stk__title').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
        const intro = (await page.locator('.stk__intro').first().innerText().catch(() => '')).replace(/\s+/g, '')
        await tap('.stk__intro ~ .btn--primary'); await page.waitForTimeout(500)
        const back = await readStock(ctx)
        const same = sameScreen(back, t) && back.rows.map(r => r.mark).join() === t.rows.map(r => r.mark).join() && back.chips.map(c => c.used).join() === t.chips.map(c => c.used).join() && back.header === t.header
        stock[what] = { same, intro: intro.includes(`這一批${K - mine.ids.length}個`) }
        if (!same) bad.push(`after a ${what}: another screen — ${t.rows.map(r => r.head + r.mark).join(',')} [${t.chips.map(c => c.text + (c.used ? '*' : '')).join('|')}] ${t.header} → ${back.rows.map(r => r.head + r.mark).join(',')} [${back.chips.map(c => c.text + (c.used ? '*' : '')).join('|')}] ${back.header}`)
        t = back
      }
      const how = plan ? plan[k] : first && screenNo === 1 ? 'right' : !ctx.wantsRight() ? (chance(0.5) ? 'idk' : chance(0.3) ? 'dim' : 'wrong') : 'right'
      const id = await stockAnswer1(ctx, t, how, bad, (plan && k === 0) || (!first && screenNo === 0 && k === 0 && how === 'right'))
      if (id == null) break
      mine.ids.push(id)
      if (how === 'right') mine.right++; else if (how === 'slow') mine.slow++; else mine.miss++
      if (plan && k === 1) await shot('stock-run')
    }
    const done = stock.last
    if (mine.ids.length >= n && !done?.rows.every(r => r.mark)) break
    if (!done?.rows.every(r => r.mark)) { bad.push(`a screen was left before every word on it was answered: ${JSON.stringify(done?.rows)}`); break }
    // the screen is done: its misses are taught, or the next screen comes by itself
    const misses = done.rows.filter(r => r.mark === 'miss').map(r => r.head)
    if (misses.length) {
      const early = stock.earlyNext === 0
      if (early) {
        // 下一組 comes up where the meanings were: tapped in the frame it appears, it must not move on
        const pressed = await page.evaluate(() => new Promise(resolve => {
          const t0 = performance.now()
          const step = () => {
            const b = document.querySelector('.stk__next .btn')
            if (b) { b.click(); return setTimeout(() => resolve({ held: !!document.querySelector('.stk__teach') }), 60) }
            if (performance.now() - t0 > 4000) return resolve({ none: true })
            requestAnimationFrame(step)
          }
          step()
        }))
        stock.earlyNext++
        if (!pressed.held) bad.push(`下一組 was taken in the moment it appeared (${JSON.stringify(pressed)})`)
      } else await page.locator('.stk__teach').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
      const list = await page.evaluate(() => [...document.querySelectorAll('.stk__reveal')].map(e => ({ head: e.querySelector('.stk__hw')?.textContent.trim() || '', text: e.innerText })))
      if (list.map(x => x.head).join() !== misses.join()) bad.push(`the list after the screen is ${list.map(x => x.head).join(',')}, the misses were ${misses.join(',')}`)
      for (const x of list) {
        const id = idOfHead.get(x.head.toLowerCase())
        if (!x.text.includes(String(seed[id]?.meanings?.[0]?.zh || '')) || !x.text.includes(seed[id]?.examples?.[0]?.en || '')) bad.push(`${x.head}: the list does not teach its meaning and a sentence — ${x.text.slice(0, 80)}`)
      }
      stock.taught += list.length
      if (first) await shot('stock-teach')
      await page.waitForTimeout(470)
      await tap('.stk__next .btn')
      await page.waitForTimeout(80)
    } else if (stock.earlyScreen === 0) {
      // the next screen comes by itself: a tap in the frame it appears is not taken
      const p = await page.evaluate(heads => new Promise(resolve => {
        const t0 = performance.now()
        const step = () => {
          if (document.querySelector('.stk__res')) return resolve({ result: true })
          const now = [...document.querySelectorAll('.stk__row .stk__word')].map(e => e.textContent.trim()).join()
          if (now && now !== heads) {
            document.querySelectorAll('.stk__chips .opt')[0]?.click(); document.querySelector('.stk__idk')?.click()
            return setTimeout(() => resolve({ taken: !!document.querySelector('.stk__row--pass, .stk__row--miss') }), 60)
          }
          if (performance.now() - t0 > 4000) return resolve({ stuck: true })
          requestAnimationFrame(step)
        }
        step()
      }), done.rows.map(r => r.head).join())
      if (!p.result) { stock.earlyScreen++; if (p.taken || p.stuck) bad.push(`a tap in the moment the next screen came up was taken (${JSON.stringify(p)})`) }
    } else if (!(await screenGone(ctx, done))) bad.push(`${done.rows.map(r => r.head).join(',')}: all right, and the next screen did not come by itself`)
    await page.waitForTimeout(480)
    screenNo++
  }
  return mine
}

/**
 * Five meanings tapped 0.12 s apart, inside the page (nothing of this script between them): the five words'
 * own, but a spare one for the third. Each word must get the answer meant for it — none lost, none landing on
 * the next word.
 */
async function fastScreen (ctx, t, bad, mine) {
  const { page, stock } = ctx
  const { idOfHead, fullOf } = ctx.dict
  const ids = t.rows.map(r => idOfHead.get(r.head.toLowerCase()))
  const rights = ids.map(id => t.chips.findIndex(c => c.text === fullOf(id)))
  const spare = t.chips.findIndex((c, i) => !rights.includes(i))
  if (rights.some(r => r < 0) || spare < 0) return
  const seq = rights.map((r, k) => (k === 2 ? spare : r))
  const marks = await page.evaluate(order => new Promise(resolve => {
    let k = 0
    const step = () => {
      document.querySelectorAll('.stk__chips .opt')[order[k]].click()
      if (++k < order.length) return setTimeout(step, 120)
      setTimeout(() => resolve([...document.querySelectorAll('.stk__row')].map(r => (r.classList.contains('stk__row--pass') ? 'pass' : r.classList.contains('stk__row--miss') ? 'miss' : ''))), 100)
    }
    step()
  }), seq)
  const want = seq.map((c, k) => (c === rights[k] ? 'pass' : 'miss'))
  stock.fast = { marks: marks.join(), want: want.join() }
  if (marks.join() !== want.join()) bad.push(`five answers 0.12 s apart: the rows show ${marks.join(',')}, meant ${want.join(',')}`)
  ids.forEach((id, k) => {
    mine.ids.push(id)
    if (want[k] === 'pass') { stock.right.add(id); stock.verdict.set(id, 'right'); mine.right++ } else { stock.wrong.add(id); stock.verdict.set(id, 'wrong'); mine.miss++ }
  })
  stock.last = { rows: t.rows.map((r, k) => ({ ...r, now: false, mark: marks[k] || 'miss' })), chips: t.chips }
}

/** What the result screen says, as numbers: [清了, 認得, 不認得]. */
const stockResult = ctx => ctx.page.evaluate(() => [document.querySelector('.stk__res .stk__title .num'), ...document.querySelectorAll('.stk__cells .sum__cell b')].map(e => Number(e?.textContent)))

/** The pile's cards as the app holds them (an old-format row is held converted), and the server's rows, before a batch. */
async function stockBefore (ctx) {
  const { page, db, PILE, pileNow } = ctx
  const ids = [...new Set([...PILE, ...pileNow(await page.evaluate(() => Date.now()))])]
  const mem = await page.evaluate(ids => {
    const g = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('progress')
    return Object.fromEntries(ids.map(id => [id, g.cardOf(id) ? { ...g.cardOf(id) } : null]))
  }, ids)
  return {
    mem, reviews: db.review_log.length, day: { ...dayRowOf(ctx) }, wordRows: db.error_log.filter(e => e.kind === 'word').length, rows: db.error_log.length,
    cards: new Map(db.card_progress.filter(r => ids.includes(r.word_id)).map(r => [r.word_id, { ...r }]))
  }
}

/** The rows the stock-taking wrote, against the rows as they were (`was`) — and what it must not have written. */
async function stockRows (ctx, tag, ids, was, pileAtStart, cap) {
  const { page, db, stock, check, PILE } = ctx
  const { headOf } = ctx.dict
  await page.waitForTimeout(1400)   // the queue is sent 0.9 s after the last answer
  const now = await page.evaluate(() => Date.now())
  const bad = []
  // What an answer may never touch is compared with the server's row as it was. The rest — the rung, the
  // memory strength — with the card as the app held it: a row of the old format is written back converted.
  const KEPT = ['reps', 'lapses', 'streak', 'last_grade', 'last_reviewed_at', 'introduced_at']
  const near = (x, y) => Math.abs(Number(x) - Number(y)) < 1e-6
  const far = spreadDays(pileAtStart, cap)
  let old = 0
  for (const id of ids) {
    const a = was.cards.get(id); const m = was.mem[id]; const b = cardRow(ctx, id); const head = headOf.get(id)
    if (!a || !m || !b) { bad.push(`${head}: no row to compare`); continue }
    if (a.step_index < 100) old++
    const ahead = (Date.parse(b.due_at) - now) / DAY
    const inBook = db.error_log.slice(was.rows).filter(e => e.kind === 'word' && String(e.ref_id) === String(id))
    // this sitting's detail row (an earlier sitting may have one for the same word)
    const note = db.error_log.slice(was.rows).filter(e => e.kind === 'stock' && String(e.ref_id) === String(id))
    const v = stock.verdict.get(id)
    const p = note[0]?.payload || {}
    const asHeld = b.state === m.state && near(b.ease, m.ease) && near(b.interval_days, m.intervalDays)
    if (v === 'right' || v === 'slow') {
      // v7.4.1: no "slow" on the screen of five — a right answer after six seconds is a pass like any other
      const slow = v === 'slow'
      const diff = KEPT.filter(k => String(a[k]) !== String(b[k]))
      if (diff.length) bad.push(`${head}: passed, and ${diff.map(k => `${k} ${a[k]} → ${b[k]}`).join(', ')}`)
      if (!asHeld || b.step_index !== m.stepIndex) bad.push(`${head}: passed, and its memory is not the card's as the app held it — rung ${m.stepIndex} → ${b.step_index}, strength ${m.intervalDays} → ${b.interval_days}, difficulty ${m.ease} → ${b.ease}`)
      // a pass waits as long again as the word has lasted since its last real review (30–365 days, ±15%;
      // inventory.js stockDue); a card with no last review falls back to the first rule (30 + a window)
      const lasted = a.last_reviewed_at ? (now - Date.parse(a.last_reviewed_at)) / DAY : null
      const span = lasted === null ? [29.99, 30 + far] : [Math.min(365, Math.max(30, lasted)) * 0.85 - 0.05, Math.min(365, Math.max(30, lasted)) * 1.15 + 0.05]
      if (!(ahead > span[0] && ahead <= span[1])) bad.push(`${head}: ${slow ? 'right after six seconds' : 'passed'}, due in ${ahead.toFixed(1)} days (lasted ${lasted === null ? '—' : lasted.toFixed(1)})`)
      if (note.length !== 1 || p.v !== 'pass' || !note[0].resolved_at || 'given' in p || 'unknown' in p) bad.push(`${head}: its detail row is ${JSON.stringify(note.map(e => e.payload))}`)
    } else {
      const idk = v === 'idk'
      // 不認得 keeps the rung; a wrong pick costs one (never under the lowest)
      const rung = idk ? m.stepIndex : Math.max(100, m.stepIndex - 1)
      if (b.last_grade !== 0 || b.reps !== a.reps + 1 || b.step_index !== rung || !(ahead > 0.8 && ahead <= 2.01)) bad.push(`${head}: missed (${idk ? '不認得' : 'wrong'}), and the card is grade ${b.last_grade}, reps ${a.reps} → ${b.reps}, rung ${m.stepIndex} → ${b.step_index}, due in ${ahead.toFixed(1)} days`)
      // what was answered is in the detail row (born resolved), and nowhere else
      if (note.length !== 1 || p.v !== 'miss' || !note[0].resolved_at || (idk ? p.unknown !== 1 || 'given' in p : !p.given || !p.other || 'unknown' in p)) bad.push(`${head}: its detail row is ${JSON.stringify(note.map(e => e.payload))}`)
    }
    if (inBook.length) bad.push(`${head}: has a row in the notebook (${JSON.stringify(inBook.map(e => e.payload))})`)
  }
  check(`${tag}: 大掃除 moves only the due date of a word that passed (30 days or more; a slow right answer too: no "slow" on a screen of five) — old-format cards too; a miss is scheduled as a miss and its answer kept in a detail row`, bad.length === 0, bad.slice(0, 6).join(' ‖ '))
  // (while there are any left: the pile's order puts the old-format cards first, so a first day of sixty can take
  // all fifty, and with no paper days between — FROM=4 — the second day's batch has none)
  const oldLeft = [...was.cards.values()].filter(r => r.step_index < 100).length
  if (ids.filter(id => PILE.includes(id)).length > 20 && oldLeft > 3) check(`${tag}: … and cards of the old format were among them`, old > 3, `${old} of ${ids.length} (${oldLeft} old-format rows were waiting)`)
  check(`${tag}: 大掃除 writes no review_log row and no open mistake`, db.review_log.length === was.reviews && db.error_log.filter(e => e.kind === 'word').length === was.wordRows, `review_log ${was.reviews} → ${db.review_log.length}, word rows ${was.wordRows} → ${db.error_log.filter(e => e.kind === 'word').length}`)
  // v9: it is not a part of the day, and gives no points
  const d1 = dayRowOf(ctx)
  check(`${tag}: 大掃除 counts no review, no answer and no point`, counts(d1) === counts(was.day), `review/new/total/correct ${counts(was.day)} → ${counts(d1)}`)
}

/** The store itself refuses what the screen would never ask: a word answered already, an answer without the pile's size. */
async function stockTwice (ctx, tag, doneIds, openId) {
  const r = await ctx.page.evaluate(([done, open]) => {
    const g = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('progress')
    const snap = () => JSON.stringify([done.map(id => g.cardOf(id)), open ? g.cardOf(open) : null, g.today.total_count, g.today.correct_count])
    const before = snap()
    const o = { pileSize: 50, reviewCap: 24 }
    const calls = []
    for (const id of done) calls.push(g.stockAnswer(id, 'pass', o), g.stockAnswer(id, 'slow', o), g.stockAnswer(id, 'miss', { ...o, unknown: true }))
    calls.push(g.stockAnswer(987654, 'pass', o))
    // a word still in the pile, with a verdict that is not one (a pass here would be legitimate: it is not probed)
    if (open) calls.push(g.stockAnswer(open, 'shrug', o), g.stockAnswer(open, '', o))
    return { calls: calls.length, nulls: calls.filter(x => x === null).length, same: before === snap() }
  }, [doneIds, openId || 0])
  ctx.check(`${tag}: a second answer for a word, an answer for no card, or an answer that is not a verdict, writes nothing`, r.same && r.nulls === r.calls && r.calls >= 4, JSON.stringify(r))
}

/**
 * The period, as the learner meets it. On the first day with a pile: opened by a reload while the cards are
 * still on their way; left half-way and come back to; one more batch begun and left. On later days: straight
 * through, and 下一節.

/** Empty this device's copy of the cards (IndexedDB), as on a phone that has never held them. */
const clearCardMirror = ctx => ctx.page.evaluate(() => new Promise(resolve => {
  const req = indexedDB.open('ngsl-learner')
  req.onerror = () => resolve(false)
  req.onsuccess = () => {
    const idb = req.result; const t = idb.transaction('cards', 'readwrite'); t.objectStore('cards').clear()
    t.oncomplete = () => { idb.close(); resolve(true) }; t.onerror = () => { idb.close(); resolve(false) }
  }
}))
const introText = async ctx => (await ctx.page.locator('.stk__intro').first().innerText().catch(() => '')).replace(/\s+/g, '')
const doneNow = async ctx => (await ctx.state()).stations.filter(x => x.state === 'done').map(x => x.key).join()

/** One batch, the way a learner meets it: from the games tab. */
export async function play (ctx) {
  const { opt, page, stock, check, shot, vis, tap, routeNow, pileNow, URL0 } = ctx
  const tag = ctx.dayLabel; const bad = []
  // (loaded anew: a page looked at before this one may still be asking Gemini again, and it would be put down to this one)
  await page.goto(URL0 + '#/games'); await page.reload(); await page.waitForTimeout(500); await ctx.quiet(5000)
  const s0 = await ctx.state(); const ticked = await doneNow(ctx)
  const want = pileNow(await page.evaluate(() => Date.now()))
  check(`${tag}: the pile is every card overdue by more than a fortnight and not being learned — no more, no fewer`, [...s0.pile].sort().join() === [...want].sort().join(), `pile ${s0.pile.length}, by the rule ${want.length}`)
  if (!s0.pile.length) {
    check(`${tag}: with no pile there is no 大掃除 on the games tab, and its address leads back`, !(await vis('[data-act="stock"]')), 'offered')
    await page.goto(URL0 + '#/stock'); await page.waitForTimeout(500)
    check(`${tag}: … and its address leads back there`, (await routeNow()) === '/games', await routeNow())
    return
  }
  check(`${tag}: the games tab says how many wait`, new RegExp(`(^|\\D)${s0.pile.length}個`).test((await ctx.textOf('[data-act="stock"]')).replace(/\s/g, '')), await ctx.textOf('[data-act="stock"]'))
  await tap('[data-act="stock"]'); await page.waitForTimeout(450)

  // The second lock: opened by a reload while the cards are still on their way, on a phone that has no copy of them.
  // An empty store is not an empty pile (v7.0.5).
  await page.waitForTimeout(1300); await ctx.quiet(5000)
  await clearCardMirror(ctx)
  ctx.slowCards = 2500
  const again = page.reload().catch(() => {})
  await page.waitForTimeout(1500)
  const early = await page.evaluate(() => ({ route: location.hash, intro: !!document.querySelector('.stk__intro .stk__title'), run: !!document.querySelector('.stk__row') })).catch(e => ({ error: String(e) }))
  await again
  await page.locator('.stk__intro .stk__title').first().waitFor({ state: 'visible', timeout: 12000 }).catch(() => {})
  ctx.slowCards = 0
  await ctx.booted(); await page.waitForTimeout(200)
  check(`${tag}: 大掃除 opened by a reload waits for the cards, and does not take an empty store for an empty pile`, !early.intro && !early.run && (await routeNow()) === '/stock' && (await vis('.stk__intro .stk__title')), `${JSON.stringify(early)} → ${await routeNow()}`)

  const was = await stockBefore(ctx)
  const intro = await introText(ctx)
  const K = Number(intro.match(/這一批(\d+)個/)?.[1]) || 0; const G = Math.ceil(K / 5)
  check(`${tag}: 大掃除 says how many are waiting, how many now and about how long — and promises neither "tomorrow" nor an end`, K > 0 && K <= s0.pile.length && intro.includes(`有${s0.pile.length}個`) && intro.includes(`大約${Math.max(1, Math.round(K * STOCK_MINUTES))}分鐘`) && /不認得的.*複習/.test(intro) && !/明天|四個月|今天/.test(intro), intro)
  await shot('stock-intro')
  // 開始 sits right over the meanings: a second tap 0.38 s later (a slow double tap) lands on one of them.
  // Both taps are made inside the page, so this script's own slowness is not between them.
  const slowTap = await page.evaluate(() => new Promise(resolve => {
    document.querySelector('.stk__intro ~ .btn--primary').click()
    setTimeout(() => {
      const o = document.querySelectorAll('.stk__chips .opt')
      o[2]?.click(); document.querySelector('.stk__idk')?.click()
      setTimeout(() => resolve({ shown: o.length, taken: !!document.querySelector('.stk__row--pass, .stk__row--miss') }), 60)
    }, 380)
  }))
  check(`${tag}: a slow second tap on 開始 does not answer the first word`, slowTap.shown === Math.min(5, K) + 2 && !slowTap.taken, JSON.stringify(slowTap))
  await page.waitForTimeout(100)

  // twelve words and a reload, twenty-two and home and back (the fourth screen is answered in one run): the same
  // screen, the answers where they were (stockRun)
  const long = K > 24
  const mine = await stockRun(ctx, K, bad, { first: true, G, K, at: long ? { reload: 12, home: 22 } : {} })
  if (long) check(`${tag}: a reload, or leaving and coming back, shows the same screen as it was left, and offers the rest`, stock.reload?.same && stock.reload?.intro && stock.home?.same && stock.home?.intro, JSON.stringify([stock.reload, stock.home]))
  await page.locator('.stk__res').first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
  await page.waitForTimeout(500)
  await shot('stock-result')
  const s2 = await ctx.state(); const said = await stockResult(ctx)
  check(`${tag}: 大掃除 ends on its result, with the counts of the whole batch (answers before a reload or leaving too)`, (await vis('.stk__res')) && said.join() === [mine.right + mine.slow + mine.miss, mine.right + mine.slow, mine.miss].join(), `screen ${said.join('/')}, played ${mine.right}+${mine.slow} slow/${mine.miss}`)
  check(`${tag}: every screen of 大掃除 was five pile words (fewer on the last) and two more meanings than words, each word's own once and two of none, all on the screen; a right answer ticked its word and dimmed its meaning, a wrong one marked the word red and left the meaning; the missed words were taught after the screen`, bad.length === 0, bad.slice(0, 5).join(' ‖ '))
  check(`${tag}: its words are out of the pile, and no station is ticked for them`, mine.ids.length === K && s2.pile.length === s0.pile.length - K && await doneNow(ctx) === ticked, `answered ${mine.ids.length}/${K}, pile ${s0.pile.length} → ${s2.pile.length}, done ${ticked} → ${await doneNow(ctx)}`)
  // one that passed and one that was missed, asked of the store again; and a word still in the pile, asked badly
  await stockTwice(ctx, tag, [mine.ids.find(id => stock.verdict.get(id) === 'right'), mine.ids.find(id => ['wrong', 'idk'].includes(stock.verdict.get(id)))].filter(Boolean), s2.pile[0])
  await stockRows(ctx, tag, mine.ids, was, s0.pile.length, s0.cap)
  const more = await vis('[data-act="again"]')
  check(`${tag}: 再來一批 is offered while there is a pile, and only then`, more === s2.pile.length > 0, `pile ${s2.pile.length}, button ${more}`)
  const note = (await page.locator('.stk__note').first().innerText().catch(() => '')).replace(/\s+/g, '')
  check(`${tag}: the result says what is true — the missed words went back to the review, how many still wait`, (mine.miss ? /不認得的.*複習.*幾天內/.test(note) : !note.includes('不認得')) && (s2.pile.length ? note.includes(`還有${s2.pile.length}個`) : /都.+了/.test(note)) && !/上課日|明天/.test(note), note)

  if (K > 20) {
    check('大掃除: every way of answering was played — right, right after six seconds (a pass), a wrong meaning, a matched (dimmed) meaning for another word, 不認得, and 不認得 on a word that was not the current one', stock.right.size > 5 && stock.slow.size > 0 && stock.wrong.size > 0 && stock.idk.size > 0 && stock.dimWrong > 0 && stock.aside > 0, `right ${stock.right.size}, slow ${stock.slow.size}, wrong ${stock.wrong.size} (dimmed ${stock.dimWrong}), 不認得 ${stock.idk.size} (another row ${stock.aside})`)
    check('大掃除: five answers tapped 0.12 s apart each went to its own word (none lost, none on the next word)', !stock.fast || stock.fast.marks === stock.fast.want, JSON.stringify(stock.fast))
    check('大掃除: a tap in the moment the current word changes, or 下一組 appears, is not taken', stock.doubleTap > 0 && stock.earlyNext > 0, `double taps ${stock.doubleTap}, early 下一組 ${stock.earlyNext}, early new screen ${stock.earlyScreen}`)
  }
  check('大掃除: the seven meanings are in the same place on every screen of five', stock.tops.size <= 1, [...stock.tops].join(' | '))
  check(`大掃除: the words and their meanings fit the screen (${opt.view.join('×')}) without scrolling, on every screen`, stock.screens > 0 && stock.fit === stock.screens, `${stock.fit} of ${stock.screens}`)
  await tap('.stk__res ~ .btn--primary'); await page.waitForTimeout(400)
  check(`${tag}: 回遊戲 leads back to the games tab`, (await routeNow()) === '/games', await routeNow())
}
