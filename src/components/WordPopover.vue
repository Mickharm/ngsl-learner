<script setup>
import { computed } from 'vue'
import { curly } from '@/lib/reading'
import AudioButton from './AudioButton.vue'
import PopFrame from '@/components/ui/PopFrame.vue'

/** The little card that appears when a word in a text is tapped (components/ui/PopFrame.vue places it). */
defineEmits(['close'])
const props = defineProps({
  word: { type: Object, default: null },
  rect: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  /** Why a lookup produced nothing, in Traditional Chinese. */
  error: { type: String, default: '' }
})

// only real look-alikes (the dictionary also keeps collocations and relatives there) — v7.0.5
const confusing = computed(() => (props.word?.confusables || []).filter(c => c?.word && (!c.kind || c.kind === 'confusable')))
</script>

<template>
  <PopFrame :open="!!word" :rect="rect" :head="word?.headword" @close="$emit('close')">
    <p v-if="word.ipa" class="pop__ipa num">{{ word.ipa }}</p>

    <!-- A word that is not an NGSL headword is glossed on demand and is
         deliberately not a study card; say so, so the learner does not
         expect it in tomorrow's review. -->
    <p v-if="word.adhoc && (word.base || word.formZh)" class="pop__form zh">
      <template v-if="word.base">原形 <strong>{{ word.base }}</strong></template>
      <template v-if="word.base && word.formZh"> · </template>
      <template v-if="word.formZh">{{ word.formZh }}</template>
    </p>

    <p v-if="loading" class="pop__wait zh">正在查這個字…</p>
    <p v-else-if="error" class="pop__err zh">{{ error }}</p>

    <template v-else>
      <ul v-if="word.meanings?.length" class="pop__means">
        <li v-for="(m, i) in word.meanings" :key="i" class="pop__mean">
          <span v-if="m.pos" class="pop__pos">{{ m.pos }}</span>
          <span class="zh">{{ m.zh }}</span>
        </li>
      </ul>
      <p v-else class="pop__wait zh">這個字還沒有翻譯資料</p>

      <div v-if="word.examples?.length" class="pop__ex">
        <div class="pop__exrow">
          <p class="pop__exen">{{ curly(word.examples[0].en) }}</p>
          <AudioButton :text="word.examples[0].en" size="sm" />
        </div>
        <p class="pop__exzh zh">{{ word.examples[0].zh }}</p>
      </div>

      <p v-if="word.adhoc && !word.plain" class="pop__note zh">不在 2801 字表裡，不會進入複習。</p>

      <p v-if="confusing.length" class="pop__conf zh">
        易混：<strong>{{ confusing[0].word }}</strong> — {{ confusing[0].diff }}
      </p>
    </template>
  </PopFrame>
</template>

<style scoped>
.pop__ipa { font-size: var(--step--1); color: var(--ink-2); margin-top: -6px; }
.pop__wait { font-size: var(--step--1); color: var(--ink-3); }
.pop__err {
  font-size: var(--step--1); color: var(--rose); line-height: 1.6;
  background: var(--rose-wash); border-radius: var(--radius-sm); padding: var(--sp-2);
}
.pop__form { font-size: var(--step--1); color: var(--ink-2); margin-top: -2px; }
.pop__form strong { font-family: var(--font-word); color: var(--ink); }
.pop__note { font-size: var(--step--2); color: var(--ink-3); line-height: 1.6; }

.pop__means { display: flex; flex-direction: column; gap: 4px; }
.pop__mean { display: flex; align-items: baseline; gap: var(--sp-2); font-size: var(--step-0); line-height: 1.5; }
.pop__pos {
  font-family: var(--font-mono); font-size: var(--step--2); color: var(--jade);
  background: var(--jade-wash); padding: 0 6px; border-radius: 4px; flex-shrink: 0;
}

.pop__ex {
  background: var(--surface-2);
  border-radius: var(--radius-sm);
  padding: var(--sp-2) var(--sp-3);
  display: flex; flex-direction: column; gap: 2px;
}
.pop__exrow { display: flex; align-items: flex-start; gap: var(--sp-2); }
.pop__exen { flex: 1; font-family: var(--font-word); font-size: var(--step--1); line-height: 1.5; }
.pop__exzh { font-size: var(--step--2); color: var(--ink-2); }

.pop__conf {
  font-size: var(--step--2); color: var(--amber);
  background: var(--amber-wash); border-radius: var(--radius-sm);
  padding: var(--sp-2) var(--sp-3); line-height: 1.6;
}
.pop__conf strong { font-family: var(--font-word); }
</style>
