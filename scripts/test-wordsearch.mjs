/** 單字庫's search (src/lib/wordSearch.js), over the real list and its real meanings. */
import { readFileSync } from 'node:fs'
import { searchWords } from '../src/lib/wordSearch.js'
import { makeLookup } from '../src/lib/lexicon.js'

const read = f => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'))
const base = read('words.base.json'); const seed = read('words.seed.json')
const o = { base, meaningsOf: id => seed[id]?.meanings, lookup: makeLookup(base) }
const heads = q => searchWords(q, o).map(id => base.find(w => w.id === id).h)

let fails = 0; let n = 0
const eq = (a, b, msg) => { n++; const x = JSON.stringify(a); const y = JSON.stringify(b); if (x !== y) { fails++; console.log(`FAIL ${msg}: ${x} — expected ${y}`) } }

eq([heads(''), heads('   ')], [[], []], 'nothing typed')
eq(heads('went')[0], 'go', 'a form finds its word')
eq([heads('Bought')[0], heads(' children ')[0]], ['buy', 'child'], 'capitals and spaces do not matter')
eq(heads('a')[0], 'a', 'the word itself before the ones that begin with it')
const sign = heads('sign'); const inside = sign.findIndex(h => !h.startsWith('sign'))
eq([sign[0], inside > 1, sign.slice(inside).some(h => h.startsWith('sign'))], ['sign', true, false], 'then what begins with it, then what has it inside')
eq(heads('zzz'), [], 'not in the list')
eq(heads('客戶'), ['customer', 'prospect'], 'by its meaning: exactly that one first, 潛在客戶 after it')
eq([heads('生氣').slice(0, 2), heads('生氣的')[0]], [['angry', 'upset'], 'angry'], '生氣 finds 生氣的')
eq(heads('生氣').indexOf('cross') > heads('生氣').indexOf('mad'), true, 'a word that means it first before one that means it third')
eq(heads('主持').includes('chair'), true, 'what stands in brackets is not in the way')
eq(searchWords('的', o).length, 60, 'no more than a screenful or two')
const con = searchWords('con', o).filter(id => base.find(w => w.id === id).h.startsWith('con'))
eq(con, [...con].sort((a, b) => a - b), 'the most used first')

console.log(`${n - fails} ok, ${fails} failed`)
process.exit(fails ? 1 : 0)
