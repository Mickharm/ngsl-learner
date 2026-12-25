<script setup>
import { computed } from 'vue'
import { useWords } from '@/stores/words'

/**
 * Renders running English text with every word turned into a tap target.
 *
 * The glossary used to live in a strip below the article, which meant reading
 * a sentence, losing your place, scrolling down, scrolling back. Tapping the
 * word itself keeps the eye where the meaning is needed.
 *
 * Every alphabetic token is tappable, including words that resolve to no NGSL
 * id. Only offering the words already in the list inverted the point of the
 * feature: the words a beginner cannot read are precisely the ones off the
 * list, and those were the ones that did nothing when tapped. Unresolved words
 * emit with `id: null` and the sentence they sit in, so the caller can look
 * them up on demand.
 */

const props = defineProps({
  text: { type: String, required: true },
  /** Only these ids get highlighted as "today's words"; others stay tappable but plain. */
  highlightIds: { type: Array, default: () => [] },
  /**
   * v7.4: words a graded text glosses (above its level, pre-taught), lower case; a token that starts with
   * one is marked as having a meaning to tap for — the same prefix rule the gloss lookup uses (mute → muted).
   */
  glossWords: { type: Array, default: () => [] },
  /** v9: part of a paragraph of the page's own: it runs on in its line, in its type */
  inline: { type: Boolean, default: false }
})
const emit = defineEmits(['word'])

const words = useWords()
const highlight = computed(() => new Set(props.highlightIds))

/**
 * Split into word / non-word runs so punctuation and spacing survive exactly.
 * Apostrophes and hyphens stay inside a token ("don't", "well-known").
 */
const tokens = computed(() => {
  const out = []
  const re = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g
  let last = 0
  let m
  while ((m = re.exec(props.text)) !== null) {
    if (m.index > last) out.push({ t: props.text.slice(last, m.index), w: false })
    const id = words.lookup(m[0])
    const low = m[0].toLowerCase()
    out.push({ t: m[0], w: true, id, at: m.index, gloss: props.glossWords.some(g => low.startsWith(g)) })
    last = m.index + m[0].length
  }
  if (last < props.text.length) out.push({ t: props.text.slice(last), w: false })
  return out
})

/**
 * v8.0 QA: the tokens grouped between spaces — a word and the punctuation touching it ("did", "not," and
 * '," she') are one unbreakable group, so a line never starts with a comma or a closing quote. The spaces
 * between groups are where lines may break.
 */
const groups = computed(() => {
  const out = []
  let cur = null
  const close = () => { if (cur) out.push(cur); cur = null }
  const add = tok => { if (!cur) cur = { parts: [] }; cur.parts.push(tok) }
  for (const tok of tokens.value) {
    if (tok.w) { add(tok); continue }
    for (const piece of tok.t.split(/(\s+)/)) {
      if (!piece) continue
      if (/^\s+$/.test(piece)) { close(); out.push({ space: piece }) } else add({ t: piece, w: false })
    }
  }
  close()
  return out
})

/** The sentence a token sits in — context for glossing an unlisted word. */
function sentenceAt (index) {
  const text = props.text
  let start = 0
  for (let i = index; i > 0; i--) {
    if (/[.!?]/.test(text[i - 1]) && /\s/.test(text[i] || ' ')) { start = i; break }
  }
  let end = text.length
  for (let i = index; i < text.length; i++) {
    if (/[.!?]/.test(text[i])) { end = i + 1; break }
  }
  return text.slice(start, end).trim()
}

function tap (tok, ev) {
  const r = ev.currentTarget.getBoundingClientRect()
  emit('word', {
    id: tok.id || null,
    surface: tok.t,
    context: tok.id ? '' : sentenceAt(tok.at),
    rect: { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
  })
}
</script>

<template>
  <component :is="inline ? 'span' : 'p'" class="tt" :class="{ 'tt--in': inline }">
    <template v-for="(g, k) in groups" :key="k">
      <template v-if="g.space">{{ g.space }}</template>
      <span v-else class="tt__g">
        <template v-for="(tok, i) in g.parts" :key="i">
          <button
            v-if="tok.w"
            class="tt__w"
            :class="{ 'tt__w--today': highlight.has(tok.id), 'tt__w--gloss': tok.gloss && !highlight.has(tok.id) }"
            type="button"
            @click="tap(tok, $event)"
          >{{ tok.t }}</button>
          <template v-else>{{ tok.t }}</template>
        </template>
      </span>
    </template>
  </component>
</template>

<style scoped>
.tt {
  font-family: var(--font-word);
  font-size: var(--step-1);
  line-height: 1.9;
  letter-spacing: 0.002em;
}
.tt--in { font: inherit; letter-spacing: inherit; }

/* Every word is tappable, but only today's words are marked. Underlining all
   of them turned the article into a page of dotted lines and made the prose
   hard to read — the hint line above already says taps work everywhere. */
.tt__w {
  font: inherit;
  color: inherit;
  padding: 0;
  border-radius: 3px;
  transition: background 0.12s;
}
.tt__w:active { background: var(--jade-wash); }
/* a word and the punctuation touching it break as one */
.tt__g { white-space: nowrap; }

.tt__w--today {
  color: var(--jade);
  font-weight: 600;
  /* drawn inside the word's box (a border made its line taller — v8.0 QA) */
  box-shadow: inset 0 -2px 0 var(--jade-edge);
}
/* a glossed word: quieter than a word being learned — it is there to be understood, not learned */
.tt__w--gloss {
  text-decoration: underline dotted 1.5px var(--ink-3);
  text-underline-offset: 4px;
}
</style>
