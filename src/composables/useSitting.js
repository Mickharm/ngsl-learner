import { ref, computed } from 'vue'
import { useProgress } from '@/stores/progress'
import { tapsHeld } from '@/lib/tapGuard'
import { isRight, rightOf, picksOf } from '@/lib/reading'

/**
 * The questions of a reading page, one sitting of them (v9): which one is asked, what was answered. One try each.
 *
 * @param {object[]} questions  lib/reading.js storyQuestions / episodeQuestions
 * @param {{ src: 'story'|'series', kept?: any[], onChange?: () => void }} o  `kept`: the answers a reload found
 */
export function useSitting (questions, { src, kept, onChange = () => {} }) {
  const progress = useProgress()
  const picks = ref(picksOf(kept, questions))
  /** the one on the screen: the next one, or the last one with its answer on show */
  const k = ref(Math.min(picks.value.length, questions.length - 1))

  const q = computed(() => questions[k.value])
  const pick = computed(() => picks.value[k.value])
  const answered = computed(() => pick.value !== undefined)
  const right = computed(() => answered.value && isRight(q.value, pick.value))
  const last = computed(() => k.value === questions.length - 1)
  const score = computed(() => rightOf(questions, picks.value))

  /** @returns {boolean} was it taken (not a second tap, not one meant for what stood there before) */
  function answer (p) {
    if (answered.value || tapsHeld()) return false
    picks.value = [...picks.value, p]
    // what was missed, for the next update of the texts. `ok` is left out: nothing is asked after it, the line that says so is shown
    if (!right.value) {
      const o = q.value.options?.[p]
      progress.logDetail('follow', `${src}:${q.value.ref}`, { k: q.value.kind, src, chose: o ? o.text : p })
    }
    onChange()
    return true
  }
  /** @returns {boolean} there is a next one, and it is on the screen */
  function next () {
    if (!answered.value || last.value) return false
    k.value++
    return true
  }
  return { questions, picks, k, q, pick, answered, right, last, score, answer, next }
}
