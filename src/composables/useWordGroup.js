import { ref, shallowRef, computed, onUnmounted } from 'vue'
import { holdTaps, tapsHeld, HOLD_MS } from '@/lib/tapGuard'
import { sfx, buzz } from '@/lib/sfx'

/** A finished screen stays this long: its last mark is drawn (PenMark), and seen. */
const END_MS = 800
/** The same choice tapped again this soon is the second tap of a double tap. */
const SAME_MS = 450
/** After a word was answered by its own button, the buttons wait: another one stands under the finger now. */
const NEXT_MS = 250

/**
 * Several words on one screen (v9; components/games/MatchGroup.vue, GapGroup.vue): whose turn it is, what has been
 * answered, and what the misses get once all are.
 *
 * Within a screen the choices stay where they are, so a quick run of taps is a learner answering one word after
 * another: each is taken. Any word that is not answered may be tapped to have its turn first.
 *
 * With every word answered, each miss gets its line and its example question, one sheet after another, as long as
 * the set has any left (`follows`). Those beyond that are only shown with what is right, and 繼續 is tapped; the
 * others go on by themselves.
 *
 * @param {number[]} ids      the words, in the order they stand in
 * @param {object} o
 * @param {boolean} [o.practice]  not graded: a wrong choice may be put right
 * @param {number} [o.follows]    example questions left for this screen
 * @param {(m:object) => object} o.missOf   { id, unknown, given, other: its id } → { follow, about } (MissSheet.vue)
 * @param {(a:object) => void} o.onAnswer   a word's first answer: { id, correct, unknown, given, other, void, elapsedMs }
 * @param {(ids:number[]) => void} o.onDone     everything said and seen; the words that had an example question
 */
export function useWordGroup (ids, { practice = false, follows = 0, missOf, onAnswer, onDone }) {
  const got = ref({})            // id → 'right' | 'wrong' | 'void'
  const turn = ref(ids[0])       // the word asked now
  const slips = ref({})          // practice: id → how often it was wrong
  const flash = ref(null)        // the choice that was wrong, for a moment
  const sheets = shallowRef([])
  const at = ref(-1)             // the sheet that is up
  const told = ref(false)        // the misses are on show, 繼續 waits
  const misses = []
  let since = Date.now()
  let last = { key: null, at: 0 }
  const from = since + HOLD_MS   // the screen came up under the finger
  let gone = false
  const timers = new Set()
  const wait = ms => new Promise(resolve => { const t = setTimeout(() => { timers.delete(t); resolve() }, ms); timers.add(t) })

  const open = computed(() => ids.filter(id => !got.value[id]))
  const current = computed(() => (open.value.length ? turn.value : null))
  const ended = computed(() => !open.value.length)
  const sheet = computed(() => sheets.value[at.value] || null)
  holdTaps()

  /** This word first, please. */
  function choose (id) {
    if (tapsHeld() || got.value[id]) return false
    turn.value = id
    return true
  }

  /** May this choice be taken? Not in the first moment of the screen, nor twice at once. */
  function takes (key) {
    const now = Date.now()
    if (ended.value || now < from || (key === last.key && now - last.at < SAME_MS)) return false
    last = { key, at: now }
    return true
  }

  /**
   * A word is answered. In practice only being right answers it.
   * @param {object} v  { correct, unknown, given, other, void, key: the choice tapped }
   * @param {Promise} [heard]  what is read out now: a finished screen waits for it
   */
  function settle (id, v, heard) {
    const ms = Date.now() - since
    since = Date.now()
    if (v.key != null && !v.correct && !v.void) { flash.value = v.key; wait(SAME_MS).then(() => { if (flash.value === v.key) flash.value = null }) }
    if (!v.void) sfx(v.correct ? 'good' : v.unknown || practice ? 'soft' : 'bad')
    if (!v.correct && !v.unknown && !v.void && !practice) buzz(40)
    if (practice && !v.correct && !v.void) { slips.value = { ...slips.value, [id]: (slips.value[id] || 0) + (v.unknown ? 2 : 1) }; return }
    got.value = { ...got.value, [id]: v.void ? 'void' : v.correct ? 'right' : 'wrong' }
    if (v.key == null) holdTaps(NEXT_MS)
    // the next one down, from the top again after the last
    const k = ids.indexOf(id)
    turn.value = [...ids.slice(k + 1), ...ids.slice(0, k)].find(x => !got.value[x]) ?? null
    if (!v.correct && !v.void) misses.push({ id, ...v })
    onAnswer({ id, correct: !!v.correct, unknown: !!v.unknown, given: v.given || '', other: v.other || null, void: !!v.void, elapsedMs: ms })
    if (ended.value) finish(heard)
  }

  async function finish (heard) {
    await Promise.all([wait(END_MS), heard])
    if (gone) return
    sheets.value = misses.slice(0, follows).map(missOf)
    nextSheet()
  }
  function nextSheet () {
    at.value++
    if (at.value < sheets.value.length) return
    if (misses.length > sheets.value.length && !told.value) { told.value = true; holdTaps(); return }
    leave()
  }
  function leave () {
    if (gone) return
    gone = true
    holdTaps()
    onDone(misses.slice(0, sheets.value.length).map(m => m.id))
  }

  onUnmounted(() => { gone = true; timers.forEach(clearTimeout) })
  return { got, current, ended, slips, flash, sheet, told, choose, takes, settle, nextSheet, leave }
}
