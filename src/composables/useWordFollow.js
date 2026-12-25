import { computed, shallowRef } from 'vue'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { followFor } from '@/lib/followup'
import { loadSpell } from '@/lib/spell'

/** The learner's own words are taken from this many cards, the latest. */
const DECK = 500
/** With fewer words than this (somebody who has just begun), the frequent ones of the dictionary join them. */
const ENOUGH = 12

let hooks = null
const hooked = shallowRef({})
const spells = shallowRef(false)

/**
 * What a screen that asks for words needs beside the words themselves: the deck its wrong answers are taken from,
 * and what a miss is answered with (lib/followup.js).
 *
 * The spelling data and the hooks are fetched as the screen opens. Until they are here — or without a connection —
 * a misspelling is explained by its meaning, and there is no second line.
 *
 * @param {string} src  where it happened, for the log: review | learn | paper | notebook
 */
export function useWordFollow (src) {
  const words = useWords()
  const progress = useProgress()
  loadSpell().then(() => { spells.value = true }).catch(() => {})
  hooks ??= import('@/data/hooks').then(m => { hooked.value = m.default }).catch(() => { hooks = null })

  // (words.all: its objects stay the same, and what lib/stockScreen.js remembers about a word stays with it)
  const pool = computed(() => {
    const mine = new Set([...progress.cards.keys()].slice(-DECK))
    const known = w => w.meanings.length > 0
    const out = words.all.filter(w => mine.has(w.id) && known(w))
    return out.length >= ENOUGH ? out : [...out, ...words.all.filter(w => !mine.has(w.id) && known(w)).slice(0, 200)]
  })

  /** @param {object} m  the miss, as lib/followup.js takes it */
  const followOf = m => followFor(m, {
    forms: words.forms, wordOf: words.find, pool: pool.value, all: words.all, frames: words.frames,
    hooks: hooked.value, seed: Date.now() % 1e9, src
  })

  /** `spells`: the spelling data is here */
  return { pool, followOf, spells }
}
