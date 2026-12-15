/**
 * v7.2.0 — the recorded speech and the app's texts are held together: every
 * text the app can speak (scripts/speech-texts.mjs) has its file, the index
 * (src/data/recorded.js) lists exactly the files there are, and a file looks
 * like the audio the phones decode. Whether it *sounds* right is checked when
 * it is made (tools/voice/), not here.
 *
 * v7.4: four voices (the series' four people). A clip's name has its voice in
 * it (clipId), so the index needs nothing new: the ids of all four are listed
 * alike, and a text missing in one voice is missing whatever the others have.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { speechTexts } from './speech-texts.mjs'
import { clipId, VOICE_KEYS } from '../src/lib/audioTts.js'
import index from '../src/data/recorded.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let n = 0
const ok = (cond, msg) => { assert.ok(cond, msg); n++ }

const bin = Buffer.from(index, 'base64')
ok(bin.length % 6 === 0 && bin.length > 0, 'the index is whole ids')
const ids = []
for (let i = 0; i < bin.length; i += 6) ids.push(bin.subarray(i, i + 6).toString('hex'))
ok(ids.every((x, i) => i === 0 || ids[i - 1] < x), 'the index is sorted and has no id twice')
const listed = new Set(ids)

const texts = await speechTexts()
ok(texts.every(e => VOICE_KEYS.includes(e.voice)), `every text is in one of the four voices (${[...new Set(texts.map(e => e.voice))].join(', ')})`)
ok(texts.every(e => !e.word || e.voice === 'normal'), 'only the first voice stands a headword\'s file in for a text')
const sentences = texts.filter(e => !e.word)
const want = new Map(sentences.map(e => [clipId(e.voice, e.text), e]))
ok(want.size === sentences.length, 'no two texts share a clip name')
const unrecorded = [...want].filter(([id]) => !listed.has(id)).map(([, e]) => e)
const perVoice = VOICE_KEYS.map(v => `${v} ${unrecorded.filter(e => e.voice === v).length}`).join(', ')
ok(unrecorded.length === 0, `every text the app can speak is recorded — ${unrecorded.length} are not (${perVoice}; record them: tools/voice/README.md), e.g. ${unrecorded.slice(0, 5).map(e => `${e.voice}: ${e.text}`).join(' | ')}`)
const stale = ids.filter(id => !want.has(id))
ok(stale.length === 0, `the index lists nothing the app no longer says (${stale.length} stale)`)

const dir = join(root, 'public/audio/s')
const onDisk = new Set()
for (const d of readdirSync(dir)) {
  ok(/^[0-9a-f]{2}$/.test(d), `public/audio/s/${d} is a two-character folder`)
  for (const f of readdirSync(join(dir, d))) {
    assert.ok(f.startsWith(d) && /^[0-9a-f]{12}\.m4a$/.test(f), `public/audio/s/${d}/${f} is named after its id`)
    onDisk.add(f.slice(0, 12))
  }
}
ok(onDisk.size === listed.size && ids.every(id => onDisk.has(id)), `the files and the index agree (${onDisk.size} files, ${listed.size} listed)`)

// a sample of files: an MP4 audio file with its sound in it, small as a spoken sentence is
let bytes = 0
const sample = ids.filter((_, i) => i % 97 === 0)
for (const id of sample) {
  const f = join(dir, id.slice(0, 2), `${id}.m4a`)
  const b = readFileSync(f)
  bytes += b.length
  assert.ok(b.subarray(4, 8).toString('latin1') === 'ftyp' && b.includes(Buffer.from('mdat')) && b.includes(Buffer.from('mp4a')), `${id}.m4a is an AAC file`)
  assert.ok(b.length > 1500 && b.length < 80000, `${id}.m4a has a sentence's size (${b.length} bytes)`)
}
n += sample.length
ok(existsSync(join(root, 'public/audio/w2')) && statSync(join(root, 'public/audio/w2')).isDirectory(), 'the word files are there (checked one by one in test-audio-tts)')

console.log(`recorded: ${n} checks passed (${listed.size} sentences and phrases, sample avg ${(bytes / sample.length / 1024).toFixed(1)} KB)`)
