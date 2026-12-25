import { defineStore } from 'pinia'
import GRAMMAR from '@/data/grammar'
import { useProgress } from './progress'
import { lessonKind } from './lessons'

/**
 * The grammar points (rows, schedule and whose turn it is: stores/lessons.js). A point is only introduced once the
 * learner's vocabulary has reached its band, so grammar never runs ahead of the words needed to practise it.
 */

const BAND_GATE = { B1: 0, B2: 400, B3: 1100 }

export const useGrammar = defineStore('grammar', () => {
  const progress = useProgress()
  const kind = lessonKind(GRAMMAR, 'grammar', { open: g => progress.stats.seen >= (BAND_GATE[g.band] ?? 0) })

  /** From a link: a point done before, or one that is next. */
  const mayOpen = id => !!kind.recOf(id) || id === kind.todayUnit.value?.id || id === kind.nextNew.value?.id

  return { ...kind, mayOpen }
})
