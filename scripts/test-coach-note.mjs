/**
 * v7.5 — 本期觀察: which note is shown, what a read of coach_notes means for
 * the day, and that reading it can never throw or hang.
 *
 *   node scripts/test-coach-note.mjs
 *
 * (The card itself — shown, hidden, read once a day, no console errors with
 * the table missing — is played in a real browser by scripts/play.mjs.)
 */
import assert from 'node:assert/strict'
import { NOTE_COLUMNS, newestNote, tableMissing, readOutcome, readCoachNote, paragraphs, notePreview, periodLabel } from '../src/lib/coachNote.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++ }

const UID = '11111111-2222-3333-4444-555555555555'
const row = (o = {}) => ({ id: 1, period: '2026-12-15', title: '這兩週', body: '第一段。\n\n第二段。', visible: true, ...o })

/* ---------------- which note ---------------- */
{
  const rows = [
    row({ id: 1, period: '2026-11-18', title: '上一期' }),
    row({ id: 7, period: '2026-12-29', title: '還沒公開', visible: false }),
    row({ id: 3, period: '2026-12-15', title: '這一期' }),
    row({ id: 4, period: '2026-12-01', title: '中間那期' })
  ]
  eq(newestNote(rows)?.title, '這一期', 'the newest period that is visible, wherever it is in the list')
  eq(newestNote(rows.slice(0, 1))?.title, '上一期', 'one visible note: that one')
  eq(newestNote([row({ id: 2, title: 'a' }), row({ id: 5, title: 'b' }), row({ id: 3, title: 'c' })])?.title, 'b', 'the same period twice: the latest written')
  eq(newestNote(row({ title: '單獨一列' }))?.title, '單獨一列', 'a single row (not a list) is read too')
  ok(newestNote([]) === null && newestNote(null) === null && newestNote(undefined) === null, 'nothing to read: no note')
  ok(newestNote([row({ visible: false })]) === null, 'a hidden note is never shown')
  ok(newestNote([row({ title: '   ' }), row({ body: '\n \n' }), row({ title: null }), row({ body: undefined }), 'text', 42]) === null, 'a row with no title or no text is not a note')
  const n1 = newestNote([row({ title: '  標題  ', body: '\r\n第一行\r\n第二行\r\n\r\n第二段  \r\n', period: '2026-12-15T00:00:00+00:00' })])
  eq(n1, { id: 1, period: '2026-12-15', title: '標題', body: '第一行\n第二行\n\n第二段' }, 'title and text trimmed, Windows line breaks made plain, the period a date')
  ok(!('visible' in n1) && !('focus' in newestNote([row({ focus: { words: [12] } })])), 'only what is shown is kept')
  ok(!NOTE_COLUMNS.includes('focus') && /\bperiod\b/.test(NOTE_COLUMNS) && /\btitle\b/.test(NOTE_COLUMNS) && /\bbody\b/.test(NOTE_COLUMNS), 'the read asks for what is shown, not focus (nothing uses it yet)')
}

/* ---------------- what a read means for the day ---------------- */
{
  const missing42 = { data: null, error: { code: '42P01', details: null, hint: null, message: 'relation "public.coach_notes" does not exist' }, status: 404 }
  const missing205 = { data: null, error: { code: 'PGRST205', details: null, hint: "Perhaps you meant the table 'public.articles'", message: "Could not find the table 'public.coach_notes' in the schema cache" }, status: 404 }

  const found = readOutcome({ data: [row()], error: null, status: 200 })
  ok(found.keep && found.note?.title === '這兩週', 'a note: shown, and kept for the day')
  const none = readOutcome({ data: [], error: null, status: 200 })
  ok(none.keep && none.note === null && !none.missing, 'no note: nothing shown, and that is the answer for the day')
  const empty404 = readOutcome({ data: null, error: null, status: 204 })   // what supabase-js makes of a 404 with no body
  ok(empty404.keep && empty404.note === null, 'an empty 404 (no error from supabase-js): no note')

  for (const [res, what] of [[missing42, '404 with Postgres 42P01 (relation does not exist)'], [missing205, '404 with PostgREST PGRST205 (not in the schema cache)'],
    [{ ...missing42, status: 0 }, '42P01 without a status'], [{ error: { message: 'relation "public.coach_notes" does not exist' }, status: 400 }, 'the message alone'],
    [{ error: { message: '' }, status: 404 }, 'a bare 404']]) {
    const r = readOutcome(res)
    ok(r.keep && r.note === null && r.missing === true, `table missing — ${what}: no card, no error, not asked again today`)
    ok(tableMissing(res.error, res.status), `tableMissing: ${what}`)
  }

  for (const [res, what] of [
    [{ data: null, error: { message: 'TypeError: Failed to fetch', details: 'TypeError: Failed to fetch', hint: '', code: '' }, status: 0 }, 'offline / no network'],
    [{ data: null, error: { message: 'AbortError: signal is aborted without reason', code: '' }, status: 0 }, 'given up (timeout)'],
    [{ data: null, error: { message: 'upstream connect error' }, status: 503 }, 'the server unavailable'],
    [{ data: null, error: { message: 'internal error', code: 'XX000' }, status: 500 }, 'a server error'],
    [{ data: null, error: { code: 'PGRST301', message: 'JWT expired' }, status: 401 }, 'an expired sign-in'],
    [{ data: null, error: { code: '42501', message: 'permission denied for table coach_notes' }, status: 403 }, 'permission denied'],
    [null, 'no answer at all'], [undefined, 'undefined']
  ]) {
    const r = readOutcome(res)
    ok(!r.keep && r.note === null, `${what}: nothing shown, nothing kept — the next look asks again`)
    if (res) ok(!tableMissing(res.error, res.status), `${what} is not "the table is missing"`)
  }
  ok(!tableMissing(null, 404), 'no error is never "missing"')
}

/* ---------------- the read: what it asks, and that it cannot throw or hang ---------------- */
/** A stand-in for the supabase-js query chain: records the calls and answers `answer` (or hangs until aborted). */
function fakeClient (answer, { hang = false, throwOn = '' } = {}) {
  const calls = []
  let signal = null
  const q = {
    select (c) { calls.push(['select', c]); return q },
    eq (k, v) { calls.push(['eq', k, v]); return q },
    order (k, o) { calls.push(['order', k, o?.ascending]); return q },
    limit (x) { calls.push(['limit', x]); if (throwOn === 'limit') throw new Error('builder broke'); return q },
    abortSignal (s) { signal = s; calls.push(['abortSignal']); return q },
    then (res, rej) {
      // like postgrest-js: an aborted request comes back as an error answer, not a rejection
      const p = hang
        ? new Promise(resolve => signal?.addEventListener('abort', () => resolve({ data: null, error: { message: 'AbortError: signal is aborted without reason', code: '' }, status: 0 })))
        : answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)
      return p.then(res, rej)
    }
  }
  return { calls, get signal () { return signal }, from (t) { calls.push(['from', t]); if (throwOn === 'from') throw new Error('no client'); return q } }
}

{
  const c = fakeClient({ data: [row({ title: '這一期' })], error: null, status: 200 })
  const r = await readCoachNote(c, UID)
  ok(r.keep && r.note?.title === '這一期', 'online: the newest note comes back')
  eq(c.calls, [
    ['from', 'coach_notes'], ['select', NOTE_COLUMNS], ['eq', 'user_id', UID], ['eq', 'visible', true],
    ['order', 'period', false], ['order', 'id', false], ['limit', 1], ['abortSignal']
  ], 'it asks for this learner\'s visible notes, newest period first, one row, with a way to give up')

  const off = fakeClient({ data: [row()], error: null, status: 200 })
  const r2 = await readCoachNote(off, UID, { online: false })
  ok(!r2.keep && r2.note === null && off.calls.length === 0, 'offline: nothing is asked, nothing kept, no card')
  const nobody = fakeClient({ data: [row()], error: null, status: 200 })
  ok(!(await readCoachNote(nobody, null)).keep && nobody.calls.length === 0, 'nobody signed in: nothing is asked')
  ok(!(await readCoachNote(null, UID)).keep, 'no client: nothing is asked')

  const gone = await readCoachNote(fakeClient({ data: null, error: { code: '42P01', message: 'relation "public.coach_notes" does not exist' }, status: 404 }), UID)
  ok(gone.keep && gone.note === null && gone.missing, 'the table not there yet: an answer for the day, with no note')

  for (const [client, what] of [[fakeClient(null, { throwOn: 'from' }), 'the client throws'], [fakeClient(null, { throwOn: 'limit' }), 'the query builder throws'], [fakeClient(new Error('rejected')), 'the request rejects']]) {
    let r3; let threw = false
    try { r3 = await readCoachNote(client, UID) } catch { threw = true }
    ok(!threw && !r3.keep && r3.note === null, `${what}: no exception, no card, asked again next time`)
  }

  const slow = fakeClient(null, { hang: true })
  const t0 = Date.now()
  const r4 = await readCoachNote(slow, UID, { timeoutMs: 40 })
  ok(!r4.keep && slow.signal?.aborted && Date.now() - t0 < 2000, 'a network that never answers is given up on, and that is not an answer')
}

/* ---------------- how it is shown ---------------- */
{
  eq(paragraphs('第一段第一行\n第一段第二行\n\n\n第二段\r\n\r\n  第三段  '), ['第一段第一行\n第一段第二行', '第二段', '第三段'], 'paragraphs: a blank line between two; a single line break stays inside its paragraph')
  eq(paragraphs('一段而已'), ['一段而已'], 'one paragraph')
  eq(paragraphs(''), [], 'no text, no paragraphs')
  eq(paragraphs(null), [], 'null, no paragraphs')
  eq(notePreview('第一段。\n\n第二段。\n\n第三段。'), '第一段。\n第二段。\n第三段。', 'the card: the paragraphs one under another, no empty lines between (it keeps three lines)')
  eq(periodLabel('2026-12-15'), '12 月 15 日', 'the period as the home screen writes a date')
  eq(periodLabel('2027-01-05'), '1 月 5 日', 'no leading zeros')
  ok(periodLabel('') === '' && periodLabel(null) === '' && periodLabel('soon') === '', 'no date: nothing written')
}

console.log(`coach-note: ${n} checks ok`)
