<script setup>
import { useRoute } from 'vue-router'
import { useParts } from '@/stores/parts'
import { partsSource } from '@/lib/partsGames'
import LessonScreen from '@/components/lesson/LessonScreen.vue'
import TeachParts from '@/components/lesson/TeachParts.vue'
import WordParts from '@/components/lesson/WordParts.vue'
import PartsGame from '@/components/parts/PartsGame.vue'

/** 字首字尾 (components/lesson/LessonScreen.vue). ?phase=1: today's lesson · ?unit=p03: that unit, as practice. */
const route = useRoute()
const parts = useParts()
</script>

<template>
  <LessonScreen :key="route.fullPath" type="parts" :store="parts" :source="partsSource" :game="PartsGame">
    <template #words="{ card }">
      <div class="pv">
        <div v-for="x in card.words" :key="x.w" class="pv__row">
          <WordParts class="pv__tiles" :tiles="x.tiles" />
          <span class="pv__zh zh">{{ x.zh }}</span>
        </div>
      </div>
    </template>
    <template #more="{ unit }"><TeachParts :unit="unit" /></template>
  </LessonScreen>
</template>

<style scoped>
.pv { display: flex; flex-direction: column; margin-top: 10px; padding: 4px 12px; border-radius: var(--r-inset); background: var(--surface-2); }
.pv__row { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); min-height: 48px; }
.pv__row + .pv__row { border-top: 1px solid var(--rule); }
.pv__tiles { font-size: var(--step-1); }
.pv__tiles :deep(.lt) { padding: 0.12em 0.16em; }
.pv__zh { font-size: var(--step--1); line-height: 1.45; text-align: right; color: var(--ink-2); text-wrap: balance; }
</style>
