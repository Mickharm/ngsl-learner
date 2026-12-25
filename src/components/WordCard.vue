<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import SoundChunks from '@/components/SoundChunks.vue'
import WordAnatomy from '@/components/WordAnatomy.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import { useSettings } from '@/stores/settings'
import { useWords } from '@/stores/words'
import { shownForms } from '@/lib/lexicon'
import { loadNote, saveNote } from '@/lib/notes'
import { keepAffix } from '@/lib/format'

/**
 * A word's card (v9), the same where a word is met for the first time and where it is looked up: how it sounds, in
 * chunks, what it means, two sentences.
 *
 * What else is known about it — its parts, its family, its phrases, the mistake made with it, look-alikes, the
 * learner's own line — is behind 更多: on a first meeting it was more than anybody read. Looked up (`revealed`), the
 * card is open.
 */
const props = defineProps({
  word: { type: Object, required: true },
  revealed: { type: Boolean, default: false }
})
const settings = useSettings()
const words = useWords()

const open = ref(props.revealed)
const POS_SHORT = { n: '名', v: '動', adj: '形', adv: '副' }

/** All of them, or two: one for each of its first two meanings, where it has two. */
const examples = computed(() => {
  const all = (props.word.examples || []).filter(x => x?.en)
  if (open.value) return all
  const first = all[0]
  return [first, all.find(x => x !== first && (x.m || 0) !== (first?.m || 0) && (x.m || 0) < 2) || all[1]].filter(Boolean)
})
const links = computed(() => words.links(props.word.id))
const family = computed(() => links.value.family.slice(0, 4))
const parts = computed(() => !!words.anatomy(props.word.headword))
const forms = computed(() => shownForms(props.word.headword, props.word.family).slice(0, 6))
/** What is behind 更多, by name. */
const more = computed(() => [
  parts.value && '拆解', family.value.length && '同家族', links.value.colloc.length && '搭配', props.word.usage && '用法',
  links.value.confusables.length && '別搞混', props.word.mnemonic && '記法'
].filter(Boolean).slice(0, 4).join('、'))

const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/**
 * The word marked in a sentence: every word of it that IS this word, the headword or one of its forms, as the
 * dictionary's lookup resolves it. It used to mark whatever began with the headword: "be" lit up "better" (v8.0 QA).
 */
function marked (sentence) {
  const head = props.word.headword.toLowerCase()
  return String(sentence).split(/([A-Za-z]+(?:['’][A-Za-z]+)?)/)
    .map((t, i) => (i % 2 === 0 ? esc(t) : t.toLowerCase() === head || words.lookup(t) === props.word.id ? `<mark>${t}</mark>` : t)).join('')
}

/* the learner's own line */
const note = ref('')
const kept = () => saveNote(props.word.id, note.value)
onMounted(async () => { note.value = await loadNote(props.word.id) })
onBeforeUnmount(() => { if (open.value) kept() })

const sound = ref(null)
const autoplay = () => { if (settings.state.autoPlayAudio) sound.value?.playWord() }
onMounted(autoplay)
watch(() => props.word.id, async id => { note.value = await loadNote(id); autoplay() })
</script>

<template>
  <article class="wcard">
    <header class="wc__top">
      <SoundChunks ref="sound" :word="word.headword" size="lg" why />
      <p v-if="word.ipa" class="wc__ipa">{{ word.ipa }}</p>
      <ul class="wc__means">
        <li v-for="(m, i) in word.meanings" :key="i"><span class="wc__pos">{{ m.pos }}</span><span class="zh">{{ m.zh }}</span></li>
      </ul>
    </header>

    <ul v-if="examples.length" class="wc__exs">
      <li v-for="ex in examples" :key="ex.en" class="wc__ex">
        <p class="wc__en" v-html="marked(ex.en)" />
        <AudioButton :text="ex.en" size="sm" />
        <p class="wc__zh zh">{{ ex.zh }}</p>
      </li>
    </ul>

    <button v-if="!open && more" class="wc__more zh" data-act="more" @click="open = true">更多：{{ more }}<UiIcon name="chevD" tight /></button>

    <div v-if="open" class="wc__web">
      <section v-if="parts">
        <h3 class="wc__k zh">拆開來看</h3>
        <WordAnatomy :word="word.headword" size="md" />
      </section>
      <section v-if="forms.length">
        <h3 class="wc__k zh">它的變化</h3>
        <p class="wc__forms"><span v-for="f in forms" :key="f">{{ f }}</span></p>
      </section>
      <section v-if="family.length">
        <h3 class="wc__k zh">同一家族</h3>
        <p class="wc__fam"><span v-for="f in family" :key="f.w"><b>{{ f.w }}</b><i v-if="f.pos" class="zh">{{ POS_SHORT[f.pos] }}</i><em v-if="f.zh" class="zh">{{ f.zh }}</em></span></p>
      </section>
      <section v-if="links.colloc.length">
        <h3 class="wc__k zh">常跟誰一起出現</h3>
        <p v-for="c in links.colloc" :key="c.en" class="wc__col"><b v-html="marked(c.en)" /><span class="zh">{{ c.zh }}</span><AudioButton :text="c.en" size="sm" /></p>
      </section>
      <section v-if="word.usage">
        <h3 class="wc__k zh">最常用錯的地方</h3>
        <p class="wc__p zh">{{ keepAffix(word.usage) }}</p>
      </section>
      <section v-if="links.confusables.length">
        <h3 class="wc__k zh">別跟它搞混</h3>
        <p v-for="c in links.confusables" :key="c.word" class="wc__p zh"><b class="wc__w">{{ c.word }}</b>　{{ c.diff }}</p>
      </section>
      <section v-if="word.mnemonic">
        <h3 class="wc__k zh">記法（參考）</h3>
        <p class="wc__p zh">{{ word.mnemonic }}</p>
      </section>
      <section>
        <label class="wc__k zh" :for="`note${word.id}`">我的句子</label>
        <textarea :id="`note${word.id}`" v-model="note" class="input wc__note" rows="2" placeholder="跟自己有關的最好記，中英混寫也可以" autocapitalize="off" spellcheck="false" @change="kept" />
      </section>
    </div>
  </article>
</template>

<style scoped>
.wcard { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-5) var(--sp-4) var(--sp-3); }

.wc__top { display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); }
.wc__ipa { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.4; color: var(--ink-2); }
.wc__means { list-style: none; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.wc__means li { display: flex; align-items: baseline; gap: 8px; font-size: var(--step-1); font-weight: 700; line-height: 1.45; }
.wc__pos { font-family: var(--font-word); font-size: var(--step--1); font-weight: 500; color: var(--ink-3); }

.wc__exs { list-style: none; display: flex; flex-direction: column; gap: var(--sp-2); padding-top: var(--sp-3); border-top: 0.5px solid var(--rule); }
.wc__ex { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0 var(--sp-2); }
.wc__en { font-family: var(--font-word); font-size: 1.125rem; line-height: 1.45; text-wrap: pretty; }
.wc__en :deep(mark) { background: var(--sun-wash); color: inherit; padding: 0 3px; border-radius: 5px; font-weight: 700; box-shadow: inset 0 -2px 0 var(--sun); }
.wc__zh { grid-column: 1; font-size: var(--step--1); line-height: 1.5; color: var(--ink-2); }

.wc__more { align-self: center; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 var(--sp-3); font-size: var(--step--1); font-weight: 600; color: var(--pen); }

.wc__web { display: flex; flex-direction: column; gap: var(--sp-4); padding: var(--sp-3) 0 var(--sp-2); border-top: 0.5px solid var(--rule); animation: rise 0.2s ease-out; }
.wc__web section { display: flex; flex-direction: column; gap: 4px; }
.wc__k { font-size: var(--step--1); font-weight: 700; line-height: 1.5; color: var(--ink-2); }
.wc__p { font-size: var(--step-0); line-height: 1.6; }
.wc__w, .wc__forms, .wc__fam b, .wc__col b { font-family: var(--font-word); }
.wc__forms { display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: var(--step-0); }
.wc__fam { display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: var(--step-0); }
.wc__fam span { display: inline-flex; align-items: baseline; gap: 5px; }
.wc__fam i, .wc__fam em { font-style: normal; font-size: var(--step--1); color: var(--ink-2); }
.wc__fam i { font-weight: 700; color: var(--pen); }
.wc__col { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 0 10px; min-height: 44px; font-size: var(--step-0); }
.wc__col span { font-size: var(--step--1); color: var(--ink-2); }
.wc__col :deep(mark) { background: none; color: var(--pen); }
.wc__note { font-size: var(--step-0); resize: none; }
</style>
