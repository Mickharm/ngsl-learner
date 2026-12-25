<script setup>
import { onMounted } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'

/**
 * What a lesson opens with (v9, spec section 5): the rule in three lines, two
 * sentences that show it, and the way to the questions. The old teaching
 * pages are behind 更多說明. It is one glance, not a page to work through.
 */
defineProps({
  title: { type: String, required: true },
  /** what kind of lesson: 文法, 拼字規律 … */
  tag: { type: String, default: '' },
  /** up to three lines; `English` in backticks */
  rule: { type: Array, default: () => [] },
  /** [[en, zh], …], recorded; `decide → decision` is no sentence and gets no speaker */
  eg: { type: Array, default: () => [] },
  button: { type: String, default: '開始練習' },
  /** false: there is nothing more to read */
  more: { type: Boolean, default: true }
})
const emit = defineEmits(['start', 'more'])

const cut = (t, at) => t.replace(at, '$&\n').split('\n').filter(Boolean)
/** Cut after ，；：。, so that a line breaks between clauses and not inside a word (as in AnswerSheet); no line starts with a slash. */
const clauses = t => cut(String(t || '').replace(/ (?=[→（/])/g, '\u00A0'), /[，；：。？！]+[」』）]*/g)
/** The same for a rule line; in every clause pieces between 、 → （, and those in runs: English (in backticks) or not. */
const pieces = line => clauses(line).map(c => cut(c, /、|(?=[→（])/g)
  .map(p => p.split(/`([^`]+)`/).map((t, i) => ({ t, en: i % 2 === 1 })).filter(r => r.t)))
/** An English run in words: none is broken at its hyphen. */
const words = t => t.split(/(\s+)/)

const ears = []   // the speakers, by their example (one may have none)

// it comes up where the last screen's button was: the second tap of a double tap must not start it unread
onMounted(() => holdTaps())
const go = what => { if (!tapsHeld()) emit(what) }
</script>

<template>
  <section class="rule">
    <article class="rule__card card">
      <span v-if="tag" class="chip chip--violet zh rule__tag">{{ tag }}</span>
      <h2 class="rule__t"><span v-for="(c, i) in clauses(title)" :key="i" class="rule__p">{{ c }}</span></h2>

      <ol v-if="rule.length" class="rule__lines">
        <li v-for="(l, i) in rule" :key="i" class="rule__line zh">
          <span v-for="(c, m) in pieces(l)" :key="m" class="rule__p"><span v-for="(p, n) in c" :key="n" class="rule__p"><template v-for="(r, k) in p" :key="k"><b v-if="r.en" class="rule__en"><template v-for="(w, j) in words(r.t)" :key="j"><span v-if="w.trim()" class="rule__w">{{ w }}</span><template v-else>{{ w }}</template></template></b><template v-else>{{ r.t }}</template></template></span></span>
        </li>
      </ol>

      <slot />

      <div v-if="eg.length" class="rule__eg">
        <div v-for="([en, zh], i) in eg" :key="i" class="rule__ex">
          <p class="rule__exen">{{ en }}</p>
          <span v-if="!en.includes('→')" class="rule__say" @click="ears[i]?.play()"><AudioButton :ref="b => { ears[i] = b }" :text="en" size="sm" /></span>
          <p class="rule__exzh zh"><span v-for="(c, j) in clauses(zh)" :key="j" class="rule__p">{{ c }}</span></p>
        </div>
      </div>
    </article>

    <button class="btn btn--primary btn--block zh rule__go" data-next @click="go('start')">{{ button }}</button>
    <button v-if="more" class="btn btn--quiet btn--sm zh rule__more" data-act="more" @click="go('more')">更多說明</button>
  </section>
</template>

<style scoped>
.rule { display: flex; flex-direction: column; gap: var(--sp-4); }
.rule__card { padding: var(--sp-4) var(--sp-4) 14px; display: flex; flex-direction: column; }
.rule__tag { align-self: flex-start; margin-bottom: 6px; }
.rule__t { font-family: var(--font-word); font-size: var(--step-2); font-weight: 800; line-height: 1.25; padding-right: 20px; text-wrap: balance; }

.rule__lines { list-style: none; margin-top: 10px; display: flex; flex-direction: column; }
.rule__line { font-family: var(--font-word); font-size: var(--step-0); font-weight: 500; line-height: 1.55; padding: 8px 0; text-wrap: pretty; }
.rule__line + .rule__line { border-top: 1px solid var(--rule); }
.rule__en { font-weight: 700; color: var(--pen); }
.rule__w { white-space: nowrap; }
.rule__p { display: inline-block; max-width: 100%; }

.rule__eg { margin-top: 10px; padding: 4px 12px; border-radius: var(--r-inset); background: var(--surface-2); }
.rule__ex { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0 var(--sp-2); padding: 8px 0; }
.rule__ex + .rule__ex { border-top: 1px solid var(--rule); }
.rule__exen { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.45; }
.rule__exzh { grid-column: 1; font-size: var(--step--1); line-height: 1.5; color: var(--ink-2); text-wrap: balance; }
/* a small speaker with a 44 pt target, level with both lines */
.rule__say { grid-row: 1 / span 2; grid-column: 2; display: grid; place-items: center; width: 44px; height: 44px; margin-right: -7px; cursor: pointer; }
/* always in view, however long the card is and however much Safari's bars take */
.rule__go { position: sticky; bottom: calc(env(safe-area-inset-bottom) + 12px); z-index: 1; }
.rule__more { align-self: center; --h: 44px; min-height: 44px; margin-top: -6px; }
</style>
