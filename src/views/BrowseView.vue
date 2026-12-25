<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { formatDue } from '@/lib/srs'
import { kindOf, reachedOf, WORD_KINDS } from '@/lib/statsView'
import { searchWords } from '@/lib/wordSearch'
import { whenVisible } from '@/lib/whenVisible'
import AudioButton from '@/components/AudioButton.vue'
import DataGate from '@/components/DataGate.vue'
import WordSheet from '@/components/ui/WordSheet.vue'

/**
 * 單字庫: to look a word up, by its English or by its meaning, and to see how far each one has come.
 *
 * v9: one row of four instead of two filters at once (B1–B3 and four states), and the four are the heaps of 學習數據
 * under the same names. The list is in the order in which new words are learned, so 還沒學 begins with the next ones.
 * While something is typed there is only the field and what was found.
 */
const words = useWords()
const progress = useProgress()

const query = ref('')
const kind = ref('all')
const sheet = ref(null)
const field = ref(null)

const heaps = computed(() => {
  const out = { all: [], can: [], know: [], left: [] }
  for (const w of words.allBase) { out.all.push(w.id); out[kindOf(progress.cards.get(w.id))].push(w.id) }
  return out
})
const tabs = computed(() => [{ key: 'all', label: '全部' }, ...WORD_KINDS].map(k => ({ ...k, n: heaps.value[k.key].length })))

const typed = computed(() => query.value.trim())
const ids = computed(() => typed.value
  ? searchWords(typed.value, { base: words.allBase, meaningsOf: id => words.enriched.get(id)?.meanings, lookup: words.lookup })
  : heaps.value[kind.value])

/* the list grows by itself before its end is reached */
const STEP = 60
const shown = ref(STEP)
watch([typed, kind], () => { shown.value = STEP })
const end = ref(null)
let off = null
watch([end, shown], () => { off?.(); off = end.value ? whenVisible(end.value, () => { shown.value += STEP }) : null }, { flush: 'post' })
onBeforeUnmount(() => off?.())

const rows = computed(() => ids.value.slice(0, shown.value).map(id => {
  const word = words.get(id); const card = progress.cards.get(id)
  // (found by a meaning that is not its first: that one is shown)
  const m = word.meanings.find(x => typed.value && x.zh.includes(typed.value)) || word.meanings[0]
  return { id, word, zh: m?.zh || '', met: kindOf(card) !== 'left', reached: reachedOf(card), due: card ? formatDue(card.dueAt) : '' }
}))

const NONE = {
  can: ['還沒有拼得出的字', '複習時一路答對，就會到這裡。'],
  know: ['還沒有在練的字', '今天的新單字學完，就會出現在這裡。'],
  left: ['全部都學過了', '接下來把它們練到拼得出。']
}
</script>

<template>
  <!-- (a first start may get here before the words) -->
  <DataGate v-if="!words.enriched.size" />
  <main v-else class="shell lib">
    <header>
      <h1 class="page-title zh">單字庫</h1>
      <p class="small zh">最常用的 <span class="num">{{ words.allBase.length }}</span> 個英文字，越前面越常用。</p>
    </header>

    <!-- (a form: Return puts the keyboard away, but not the Return that ends a Chinese character being composed) -->
    <form role="search" @submit.prevent="field.blur()">
      <input
        ref="field" v-model="query" class="input" type="search" aria-label="找單字" placeholder="找單字，英文、中文都可以"
        autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"
      >
    </form>

    <div v-if="!typed" class="tabs" role="tablist" aria-label="單字庫的分頁">
      <button v-for="t in tabs" :key="t.key" class="tabs__b zh" role="tab" :aria-selected="kind === t.key" :data-tab="t.key" @click="kind = t.key">
        {{ t.label }}<span class="tabs__n num">{{ t.n }}</span>
      </button>
    </div>

    <section v-if="rows.length" class="card list">
      <ul>
        <li v-for="r in rows" :key="r.id" class="row">
          <button class="wrow" @click="sheet = r.word">
            <span class="wrow__w"><b>{{ r.word.headword }}</b><span class="zh">{{ r.zh }}</span></span>
            <span v-if="r.met" class="wrow__s zh"><span>{{ r.reached }}</span><span>{{ r.due }}</span></span>
          </button>
          <AudioButton :text="r.word.headword" size="sm" />
        </li>
      </ul>
      <button v-if="shown < ids.length" ref="end" class="quiet zh" @click="shown += STEP">再往下看</button>
    </section>

    <div v-else-if="typed" class="none"><p class="none__t zh">找不到「{{ typed }}」</p><p class="small zh">這裡只有最常用的 {{ words.allBase.length }} 個字。</p></div>
    <div v-else class="none"><p class="none__t zh">{{ NONE[kind][0] }}</p><p class="small zh">{{ NONE[kind][1] }}</p></div>

    <WordSheet v-if="sheet" :word="sheet" @close="sheet = null" />
  </main>
</template>

<style scoped>
.lib { display: flex; flex-direction: column; gap: var(--sp-3); }
.small { font-size: 0.875rem; line-height: 1.6; color: var(--ink-2); }

/* (on paper: it lies over the scene, and the temple ran through the words) */
.tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; padding: 3px; background: linear-gradient(var(--surface-2), var(--surface-2)), #FCF5E7; border-radius: var(--radius); }
.tabs__b { min-height: 48px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; border-radius: 9px; font-size: 0.875rem; font-weight: 600; line-height: 1.25; color: var(--ink-2); transition: background 0.15s, color 0.15s; }
.tabs__b[aria-selected="true"] { background: var(--surface-solid); color: var(--ink); box-shadow: var(--shadow-1); }
.tabs__n { font-size: 0.75rem; font-weight: 500; color: var(--ink-2); }

/* one paper, one hairline a row (the rows of 錯題本) */
.list { padding: 4px 18px; }
.list::after { content: none; }
.list li + li, .quiet { box-shadow: inset 0 0.5px 0 var(--rule); }
.row { display: flex; align-items: center; gap: var(--sp-2); }
.wrow { flex: 1; min-width: 0; min-height: 58px; display: flex; align-items: center; gap: var(--sp-3); padding: 6px 0; text-align: left; }
.wrow__w { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.wrow__w b { font-family: var(--font-word); font-size: 1.0625rem; font-weight: 600; line-height: 1.35; }
.wrow__w span { font-size: 0.875rem; line-height: 1.45; color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* how far it has come, level with the word; when it comes back, level with its meaning */
.wrow__s { display: flex; flex-direction: column; align-items: flex-end; font-size: 0.8125rem; line-height: 1.6; color: var(--ink-2); white-space: nowrap; }
.wrow__s span:first-child { font-weight: 600; }
.quiet { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; font-size: 0.9375rem; font-weight: 600; color: var(--pen); }

.none { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 56px var(--sp-4); text-align: center; }
.none__t { font-size: 1.125rem; font-weight: 700; overflow-wrap: anywhere; }
</style>
