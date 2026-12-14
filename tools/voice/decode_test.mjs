// Do the engines the app runs on decode these files through Web Audio (the way the app plays them)?
//   node decode_test.mjs <playwright index.mjs> <dir of .m4a>
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
const [pw, dir] = process.argv.slice(2)
const { chromium, webkit } = await import(pw)
const files = readdirSync(dir).filter(f => f.endsWith('.m4a'))
const server = createServer((req, res) => {
  const f = decodeURIComponent(req.url.slice(1))
  if (!f) { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><title>t</title>') }
  try { res.setHeader('content-type', 'audio/mp4'); res.end(readFileSync(join(dir, f))) } catch { res.statusCode = 404; res.end() }
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}/`
const WK = process.env.WEBKIT_PATH
for (const [name, type, opts] of [['chromium', chromium, {}], ['webkit', webkit, WK ? { executablePath: WK } : {}]]) {
  let browser
  try { browser = await type.launch(opts) } catch (e) { console.log(name, 'could not start:', String(e).split('\n')[0]); continue }
  const page = await browser.newPage(); await page.goto(base)
  const out = await page.evaluate(async files => {
    const C = window.AudioContext || window.webkitAudioContext; const ctx = new C(); const r = {}
    for (const f of files) {
      try {
        const buf = await (await fetch(f)).arrayBuffer()
        const a = await new Promise((ok, no) => { const p = ctx.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no) })
        const d = a.getChannelData(0); let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
        r[f] = `${a.duration.toFixed(3)}s @${a.sampleRate} peak ${peak.toFixed(2)}`
      } catch (e) { r[f] = 'FAILED ' + e }
    }
    return r
  }, files)
  console.log(name, JSON.stringify(out, null, 1))
  await browser.close()
}
server.close()
