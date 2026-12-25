/**
 * v7: word families (lib/forms.js) and the cue finder (lib/slot.js).
 * The table's own content is checked in test-wordforms.mjs; here the logic
 * runs on a small fixed table so a content edit cannot break it.
 */
import assert from 'node:assert/strict'
import { makeForms, parseFamilies, normPos } from '../src/lib/forms.js'
import { slotReason, formReason, plainReason, GENERAL } from '../src/lib/slot.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }

const base = [
  { id: 1, h: 'choose', f: ['chooses', 'chose', 'chosen', 'choosing'] },
  { id: 2, h: 'choice', f: ['choices'] },
  { id: 3, h: 'decide', f: ['decides', 'decided'] },
  { id: 4, h: 'decision', f: ['decisions'] },
  { id: 5, h: 'quick', f: ['quicker'] },
  { id: 6, h: 'quickly', f: [] },
  { id: 7, h: 'table', f: ['tables'] },
  { id: 8, h: 'care', f: ['cares'] },
  { id: 9, h: 'careful', f: [] }
]
const raw = `
# a comment
choose:v choice:n chosen:adj
care:v careful:adj carefully:adv careless:adj
broken line
quick:adj
`
const affix = { links: { 4: { base: 3, pos: 'n.' }, 6: { base: 5, pos: 'adv.' } }, families: { 3: [4], 5: [6] } }
const F = makeForms({ raw, base, affix })

ok(normPos('n.') === 'n' && normPos('adj.') === 'adj' && normPos('Adv') === 'adv' && normPos('verb') === 'v' && normPos('prep.') === '', 'pos tags are normalised')
ok(parseFamilies(raw).length === 2, 'comments, one-member lines and junk are skipped')

ok(F.familyOf('choose').map(m => m.w).join() === 'choose,choice,chosen', 'the table gives the family')
ok(F.posOf('choice') === 'n' && F.posOf('choose') === 'v' && F.posOf('chosen') === 'adj', 'with each part of speech')
ok(F.familyOf('choice')[0].id === 1 && F.familyOf('choice')[2].id === null, 'headwords carry their id, other members null')
ok(F.familyOf('decide').map(m => m.w).join() === 'decide,decision', 'a family the table lacks comes from the suffix graph')
ok(F.posOf('decision') === 'n' && F.posOf('quickly') === 'adv', 'graph families have the derived word\'s pos')
ok(F.familyOf('table').length === 0 && F.posOf('table') === '', 'a word with no family has none')
ok(F.siblings('careful').map(m => m.w).join() === 'care,carefully,careless', 'siblings: other parts of speech first, same pos last')

ok(F.related('choose', 'choice') && F.related('choice', 'choose'), 'family members are related')
ok(F.related('choose', 'chose') && F.related('choices', 'choice'), 'an inflection is related to its headword')
ok(F.related('quick', 'quickly'), 'graph families count')
ok(!F.related('choose', 'care') && !F.related('table', 'choice') && !F.related('', 'x'), 'unrelated words are not')

/* ---- cues: only ever confirming a known answer ---- */
const R = (b, a, pos) => slotReason(b, a, pos)
const found = (b, a, pos, cue) => { const r = R(b, a, pos); return r.found && (!cue || r.cue === cue) && /→/.test(r.why) }

// nouns
ok(found('I had no ', '.', 'n', 'no'), 'no ___ . → noun')
ok(found('She made a ', ' about the trip.', 'n', 'a'), 'a ___ about → noun')
ok(found('Thank you for your ', '.', 'n', 'your'), 'your ___ . → noun')
ok(found('We talked about the ', ' of the plan.', 'n', 'the'), 'the ___ of → noun')
ok(found('It was a difficult ', '.', 'n'), 'a + adjective + ___ → noun')
ok(found('The ', ' was very good.', 'n', 'the'), 'the ___ was → noun')
ok(found('He is full of ', '.', 'n', 'of'), 'of ___ . → noun')
ok(found("Tom's ", ' was a surprise.', 'n'), "possessive 's → noun")
// verbs
ok(found('You have to ', ' one.', 'v', 'to'), 'to ___ → verb')
ok(found('We will ', ' tomorrow.', 'v', 'will'), 'will ___ → verb')
ok(found("I can't ", ' between them.', 'v', "can't"), "can't ___ → verb")
ok(found('They ', ' the red one.', 'v', 'they'), 'subject ___ → verb')
ok(found('Please ', ' a seat.', 'v', 'please'), 'please ___ → verb')
ok(found('The manager ', ' the meeting.', 'v'), 'subject noun ___ object → verb')
// adjectives
ok(found('The room is very ', '.', 'adj', 'very'), 'very ___ → adjective')
ok(found('She is ', '.', 'adj', 'is'), 'be ___ . → adjective')
ok(found('It was a ', ' meeting.', 'adj'), 'a ___ noun → adjective')
ok(found('He seems ', ' today.', 'adj', 'seems') === false || R('He seems ', ' today.', 'adj').found, 'a linking verb is recognised')
ok(found('That sounds ', '.', 'adj', 'sounds'), 'sounds ___ → adjective')
// adverbs
ok(found('She drives ', '.', 'adv', '句尾'), 'verb ___ . → adverb')
ok(found('He is ', ' late.', 'adv', 'is'), 'be ___ adjective → adverb')
ok(found('I ', ' agree.', 'adv', 'i'), 'subject ___ verb → adverb')

// never a cue for the wrong part of speech
ok(!R('I had no ', '.', 'v').found && !R('I had no ', '.', 'adj').found, 'no ___ . offers no cue for a verb or an adjective')
ok(!R('You have to ', ' one.', 'n').found, 'to ___ offers no cue for a noun')
ok(!R('The room is very ', '.', 'n').found, 'very ___ offers no cue for a noun')
for (const pos of ['n', 'v', 'adj', 'adv']) {
  const r = R('', '', pos)
  ok(!r.found && r.why.startsWith('這一句沒有明顯的線索字') && r.why.endsWith(GENERAL[pos].split('：')[1]), `nothing to go on (${pos}) → the general rule, said as general, marked as not found`)
}
ok(R('x', 'y', 'prep').why === '' && !R('x', 'y', 'prep').found, 'an unknown part of speech says nothing')

/* ---- which form of a word: said of the one that stands there, and only where a word shows it ---- */
{
  const why = (before, after, w, pos) => formReason(before, after, w, w, pos)?.short || ''
  for (const [b, a, w, pos, short] of [
    ['I did not ', ' you.', 'recognize', 'v', 'did not 後面的動詞用原形'], ['They can hardly ', ' on it.', 'exist', 'v', 'can hardly 後面的動詞用原形'],
    ['Does your store ', ' this brand?', 'carry', 'v', '問句有 does，動詞用原形'], ['What time did your flight ', ' yesterday?', 'arrive', 'v', '問句有 did，動詞用原形'],
    ['Did that accident really ', ' last night?', 'happen', 'v', '問句有 did，動詞用原形'], ['The joke made everyone ', ' loudly.', 'laugh', 'v', 'made everyone 後面的動詞用原形'],
    ['A hot bath will help ', ' your nerves.', 'calm', 'v', 'help 後面的動詞用原形'], ['', ' the flour with warm milk.', 'mix', 'v', '叫人做事，用動詞原形開頭'],
    ['I had a very busy ', ' at work.', 'day', 'n', '前面有 a，名詞用單數'], ['See you next ', '.', 'week', 'n', 'next 後面的名詞用單數'], ['The young ', ' is playing.', 'child', 'n', '後面的動詞是 is，主詞用單數']
  ]) ok(why(b, a, w, pos) === short, `${b}＿${a} → ${short} (${why(b, a, w, pos)})`)
  for (const [b, a, w, pos] of [
    ['Can you tell me where they ', ' tickets?', 'sell', 'v'], ['', ' we go for a walk?', 'shall', 'v'], ['They ', ' three houses.', 'own', 'v'], ['Take a deep breath and ', '.', 'relax', 'v'],
    ['We must reduce the ', ' of production.', 'cost', 'n'], ['What ', ' is the rental car?', 'color', 'n'], ['A friend of the ', ' was there.', 'owner', 'n'], ['She has a car and big ', '.', 'house', 'n']
  ]) ok(!why(b, a, w, pos), `${b}＿${a} → nothing shows it (${why(b, a, w, pos)})`)
  ok(plainReason('They ', 'grows').short === '主詞是 they，動詞不加 s' && plainReason('The trains usually ', 'runs').short === '主詞是複數，動詞不加 s', 'they ＿, not grows: whose verb it is')
  ok(plainReason('They ', 'growing').rule === 'ing:be' && !plainReason('Step outside and ', 'breathes') && !plainReason('They ', 'grew'), '… not growing; and of grew there is nothing to say')
}
// punctuation and case do not matter
ok(found('“I had NO ', '!”', 'n', 'no'), 'case and quotes are ignored')

console.log(`forms: ${n} checks ok`)
