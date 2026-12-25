/**
 * Every unit test (v9): each scripts/test-*.mjs in a process of its own, several at a time. A new file is found
 * by itself. Prints the failures with their output, and one line at the end.
 *
 *   node scripts/test-all.mjs             all of them (npm test)
 *   node scripts/test-all.mjs day round   only the files with one of these words in the name
 */
import { readdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const AT_ONCE = 6
/** A test that hangs must not hold the release. */
const LIMIT_MS = 300_000
/** Not unit tests: what they need is not here (on CI there is no browser and nothing is built yet). */
const LEFT_OUT = {
  'test-unheard.mjs': 'a browser and a built dist/ (npm run test:unheard)'
}

const only = process.argv.slice(2)
const files = readdirSync(HERE).filter(f => /^test-.+\.mjs$/.test(f) && f !== 'test-all.mjs' && !(f in LEFT_OUT))
  .filter(f => !only.length || only.some(o => f.includes(o))).sort()
if (!files.length) { console.error(`no test named like: ${only.join(', ')}`); process.exit(1) }

function run (file) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [join(HERE, file)], { cwd: join(HERE, '..'), stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', d => { out += d })
    child.stderr.on('data', d => { out += d })
    const timer = setTimeout(() => { out += `\n(stopped after ${LIMIT_MS / 1000} s)`; child.kill('SIGKILL') }, LIMIT_MS)
    child.on('error', e => { clearTimeout(timer); resolve({ file, ok: false, out: String(e) }) })
    child.on('close', code => { clearTimeout(timer); resolve({ file, ok: code === 0, out }) })
  })
}

const t0 = Date.now()
const waiting = [...files]
const failed = []
await Promise.all(Array.from({ length: Math.min(AT_ONCE, files.length) }, async () => {
  while (waiting.length) {
    const r = await run(waiting.shift())
    if (r.ok) continue
    failed.push(r.file)
    console.log(`FAIL ${r.file}\n${r.out.trim().split('\n').slice(-60).map(l => '     ' + l).join('\n')}\n`)
  }
}))

const secs = ((Date.now() - t0) / 1000).toFixed(1)
console.log(failed.length
  ? `tests: ${failed.length} of ${files.length} files FAILED (${secs} s): ${failed.sort().join(', ')}`
  : `tests: ${files.length} files ok (${secs} s)`)
process.exit(failed.length ? 1 : 0)
