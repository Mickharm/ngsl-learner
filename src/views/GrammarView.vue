<script setup>
import { useRoute } from 'vue-router'
import { useGrammar } from '@/stores/grammar'
import { grammarSource } from '@/lib/grammarGames'
import LessonScreen from '@/components/lesson/LessonScreen.vue'
import TeachGrammar from '@/components/lesson/TeachGrammar.vue'
import GrammarGame from '@/components/grammar/GrammarGame.vue'

/** 文法 (components/lesson/LessonScreen.vue). ?phase=1: today's lesson · ?point=g05: a point done before, or the next. */
const route = useRoute()
const grammar = useGrammar()
</script>

<template>
  <LessonScreen :key="route.fullPath" type="grammar" param="point" :store="grammar" :source="grammarSource" :game="GrammarGame">
    <template #more="{ unit }"><TeachGrammar :unit="unit" /></template>
  </LessonScreen>
</template>
