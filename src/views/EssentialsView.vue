<script setup>
import { useRoute } from 'vue-router'
import { useEssentials } from '@/stores/essentials'
import { essentialsSource } from '@/lib/grammarGames'
import LessonScreen from '@/components/lesson/LessonScreen.vue'
import TeachEssential from '@/components/lesson/TeachEssential.vue'
import GrammarGame from '@/components/grammar/GrammarGame.vue'

/** 基礎知識 (components/lesson/LessonScreen.vue). ?phase=1: today's lesson · ?unit=e05: that unit, as practice. */
const route = useRoute()
const essentials = useEssentials()
</script>

<template>
  <LessonScreen :key="route.fullPath" type="essentials" :store="essentials" :source="essentialsSource" :game="GrammarGame">
    <template #more="{ unit }"><TeachEssential :unit="unit" /></template>
  </LessonScreen>
</template>
