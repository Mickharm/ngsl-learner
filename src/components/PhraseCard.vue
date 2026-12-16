<script setup>
import { computed } from 'vue'
import AudioButton from './AudioButton.vue'

/**
 * v7.4 — one everyday saying (影集's 這一集的說法, 每週一歌's 歌裡的日常說法): the words and what they
 * mean, when people say them, the line of the dialogue it was heard in (with the saying marked), and an
 * example of its own. Each English part has its speaker button; a line of the dialogue is said by its
 * speaker's voice.
 */
const props = defineProps({
  phrase: { type: Object, required: true },
  /** the line it came from: { who, en, voice } — none for a song (its words are not ours to show) */
  line: { type: Object, default: null }
})

/** The line in three pieces, the saying (as written there, `form`) in the middle — letter case aside. */
const parts = computed(() => {
  const en = props.line?.en || ''
  const want = String(props.phrase.form || props.phrase.en || '').toLowerCase()
  const at = want ? en.toLowerCase().indexOf(want) : -1
  return at < 0 ? [en, '', ''] : [en.slice(0, at), en.slice(at, at + want.length), en.slice(at + want.length)]
})
</script>

<template>
  <section class="pc card">
    <div class="pc__head">
      <span class="pc__en">{{ phrase.en }}</span>
      <AudioButton :text="phrase.en" voice="normal" size="sm" />
    </div>
    <p class="pc__zh zh">{{ phrase.zh }}</p>
    <p class="pc__use zh">{{ phrase.use_zh }}</p>
    <div v-if="line" class="pc__part">
      <span class="pc__k zh">對白裡</span>
      <div class="pc__row">
        <p class="pc__line"><span class="pc__who" :class="`who--${line.voice}`">{{ line.who }}</span>{{ parts[0] }}<mark class="pc__mark">{{ parts[1] }}</mark>{{ parts[2] }}</p>
        <AudioButton :text="line.en" :voice="line.voice" size="sm" />
      </div>
    </div>
    <div class="pc__part">
      <span class="pc__k zh">例句</span>
      <div class="pc__row">
        <p class="pc__line">{{ phrase.ex }}</p>
        <AudioButton :text="phrase.ex" voice="normal" size="sm" />
      </div>
      <p class="pc__exzh zh">{{ phrase.ex_zh }}</p>
    </div>
  </section>
</template>

<style scoped>
.pc { display: flex; flex-direction: column; gap: 6px; padding: var(--sp-4) var(--sp-4) var(--sp-4) var(--sp-5); }
/* the speaker keeps clear of the corner leaf (v8.0 QA) */
.pc__head { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); padding-right: 14px; }
.pc__en { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; line-height: 1.25; min-width: 0; overflow-wrap: anywhere; }
.pc__zh { font-size: var(--step-0); font-weight: 600; }
.pc__use { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; }
.pc__part { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; padding-top: 10px; border-top: 0.5px solid var(--rule); }
.pc__k { font-size: var(--step--2); font-weight: 600; color: var(--ink-3); }
.pc__row { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--sp-2); }
.pc__line { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.6; min-width: 0; }
.pc__mark { background: linear-gradient(transparent 52%, var(--hl-yellow) 52%); color: inherit; padding: 0 1px; }
.pc__exzh { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }
/* the speaker, as in the script (SeriesView): one colour a person */
.pc__who { display: inline-block; margin-right: 8px; padding: 0 8px; border-radius: 999px; font-family: var(--font-sys); font-size: var(--step--2); font-weight: 700; line-height: 1.7; vertical-align: 1px; }
.who--second { background: var(--pen-wash); color: var(--pen); }
.who--normal { background: var(--jade-wash); color: var(--jade); }
.who--third { background: var(--amber-wash); color: var(--amber); }
.who--fourth { background: var(--hl-pink); color: var(--ink); }
</style>
