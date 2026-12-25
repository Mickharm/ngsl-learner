<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { useWords } from '@/stores/words'
import DataGate from '@/components/DataGate.vue'
import SessionHeader from '@/components/SessionHeader.vue'

/** One arcade game, by id. Each game is its own chunk. None begins before the words are there: its clock would run. */
const route = useRoute()
const words = useWords()
const GAMES = {
  rain: defineAsyncComponent(() => import('@/components/arcade/RainGame.vue')),
  bubbles: defineAsyncComponent(() => import('@/components/arcade/BubbleGame.vue')),
  wordle: defineAsyncComponent(() => import('@/components/arcade/WordleGame.vue')),
  builder: defineAsyncComponent(() => import('@/components/arcade/BuilderGame.vue')),
  memory: defineAsyncComponent(() => import('@/components/arcade/MemoryGame.vue')),
  match: defineAsyncComponent(() => import('@/components/arcade/MatchRush.vue'))
}
const game = computed(() => GAMES[route.params.id] || null)
</script>

<template>
  <main v-if="!game" class="shell"><p class="zh">找不到這個遊戲。</p><RouterLink to="/games" class="btn btn--ghost zh">回遊戲</RouterLink></main>
  <div v-else-if="!words.enriched.size"><SessionHeader title="遊戲" exit-to="/games" /><DataGate /></div>
  <component :is="game" v-else :key="route.params.id" />
</template>
