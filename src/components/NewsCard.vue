<script setup>
import { NEWS_LINES } from '@/lib/news'

/**
 * 「這次改了什麼」 (v9, lib/news.js): the few things that are different now. On the home page it is a paper card with
 * one button, 知道了; it stands in the page like any other card and holds nothing up, the lesson under it can be
 * opened at once. In 我的 it is opened by a row that says the same words: only the lines (`bare`).
 */
defineProps({ button: { type: Boolean, default: false }, bare: { type: Boolean, default: false } })
defineEmits(['done'])
</script>

<template>
  <section class="news" aria-label="這次改了什麼">
    <h2 v-if="!bare" class="news__t zh">這次改了什麼</h2>
    <ul class="news__l" :class="{ 'news__l--bare': bare }">
      <li v-for="l in NEWS_LINES" :key="l" class="zh">{{ l }}</li>
    </ul>
    <button v-if="button" class="btn btn--ghost news__ok zh" data-act="news-done" @click="$emit('done')">知道了</button>
  </section>
</template>

<style scoped>
.news__t { font-size: 1.2rem; font-weight: 800; line-height: 1.3; }
.news__l { display: flex; flex-direction: column; gap: 5px; margin-top: 6px; }
.news__l--bare { margin-top: 0; }
.news__l li { position: relative; padding-left: 15px; font-size: 0.9375rem; line-height: 1.5; }
/* a grain of gold before each line, as the leaf in the card's corner */
.news__l li::before { content: ''; position: absolute; left: 1px; top: 0.62em; width: 5px; height: 5px; border-radius: 50%; background: var(--gold); }
.news__ok { --h: 44px; width: 100%; margin-top: 12px; font-size: 1rem; }
</style>
