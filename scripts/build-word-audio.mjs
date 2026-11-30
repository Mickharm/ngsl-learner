/**
 * Pre-recorded headword audio (v6.2.0) — macOS only.
 *
 * iOS 27 Safari's Web Speech synthesis fires start/end but produces no sound
 * (reproduced on a page that loads none of the app). Web Audio still plays,
 * so on those devices every headword is played from a file instead.
 *
 *   node scripts/build-word-audio.mjs [--voice Samantha] [--force]
 *
 * Writes public/audio/words/<headword>.m4a (AAC 32 kbps mono, ~7 KB each).
 * Uses the Mac's own `say` + `afconvert`; resumable, skips existing files.
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const run = promisify(execFile)
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public/audio/words')
const args = process.argv.slice(2)
const voice = args.includes('--voice') ? args[args.indexOf('--voice') + 1] : 'Samantha'
const force = args.includes('--force')
const JOBS = 8

const words = JSON.parse(await readFile(join(root, 'src/data/words.base.json'), 'utf8')).map(w => w.h)
await mkdir(out, { recursive: true })
const tmp = join(tmpdir(), `ngsl-audio-${process.pid}`)
await mkdir(tmp, { recursive: true })

const exists = p => stat(p).then(() => true, () => false)
let done = 0, made = 0
async function one (h) {
  if (!/^[a-z]+$/.test(h)) throw new Error(`unexpected headword ${h}`)
  const dest = join(out, `${h}.m4a`)
  if (!force && await exists(dest)) { done++; return }
  const aiff = join(tmp, `${h}.aiff`)
  await run('say', ['-v', voice, '-o', aiff, h])
  await run('afconvert', ['-f', 'm4af', '-d', 'aac@22050', '-b', '32000', '-c', '1', aiff, dest])
  await rm(aiff)
  made++; done++
  if (done % 200 === 0) console.log(`${done}/${words.length}`)
}

const queue = [...words]
await Promise.all(Array.from({ length: JOBS }, async () => {
  while (queue.length) await one(queue.shift())
}))
await rm(tmp, { recursive: true, force: true })
console.log(`word audio: ${words.length} words, ${made} recorded (${voice})`)
