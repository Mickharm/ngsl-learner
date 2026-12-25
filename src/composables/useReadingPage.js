import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useSettings } from '@/stores/settings'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { useReadAloud } from './useReadAloud'
import { useFollow } from './useFollow'
import { useWordCard } from './useWordCard'
import { useHold } from './useHold'
import { useSitting } from './useSitting'

/**
 * A text that is read, and then asked about, on the same page (v9, spec section 6): what the story and the episode
 * have in common.
 *
 * One thing sounds at a time. The page follows what is read aloud until the reader scrolls; a word, an answer or the
 * dock ends it. After each answer the sentence that proves it is marked in the text and scrolled to; missed, it is
 * read aloud as well. For the last question of a story (`find`) the sentences themselves are the answers.
 *
 * In the page's markup `text` is the ref of the element the text is in (v-bind="touch"), each sentence has its place
 * in data-at, and `dock` is the ref of the QuestionDock.
 *
 * @param {{
 *   src: 'story'|'series', lines: {at:string, en:string, voice?:string}[], questions: object[], picks?: any[], at?: string,
 *   gloss?: object, plain?: (surface:string) => string|null, whole?: string,
 *   onChange?: () => void, onAnswer?: (right:boolean) => void, onNext?: (question:object) => void, onEnd: () => void
 * }} o  `whole`: what a sentence stands in and is shown with (a bubble, to its edge). `picks`, `at`: the answers and the place a reload found. `onChange`: one of them is another now, keep them
 */
export function useReadingPage ({ src, lines, questions, picks, at = '', gloss, plain, whole = '', onChange, onAnswer, onNext, onEnd }) {
  const settings = useSettings()
  const text = ref(null)
  const dock = ref(null)
  const open = ref(!!picks?.length)
  /** the questions are over: the result stands on the page */
  const over = ref(false)

  const free = () => dock.value?.free() || { from: 84, to: window.innerHeight - 14 }
  const aloud = useReadAloud()
  const { away, follow, back, leave } = useFollow(free)
  const card = useWordCard({ gloss, plain })
  const ask = useSitting(questions, { src, kept: picks, onChange })

  /** The box of these sentences on the screen (one can stand in two paragraphs); null: they are not there. */
  function boxOf (places) {
    let top = Infinity; let bottom = -Infinity
    for (const el of text.value?.querySelectorAll('[data-at]') || []) {
      if (!places.includes(el.dataset.at)) continue
      const r = ((whole && el.closest(whole)) || el).getBoundingClientRect()
      top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom)
    }
    return bottom < top ? null : { top, bottom, height: bottom - top }
  }
  /** … as something to scroll to. Two sentences too far apart for one screen: the first. */
  const boxed = places => ({
    getBoundingClientRect () {
      const b = boxOf(places); const { from, to } = free()
      return b && b.height > to - from ? boxOf(places.slice(0, 1)) : b
    }
  })
  async function show (places, o) {
    await nextTick()
    if (boxOf(places)) return dock.value?.reveal(boxed(places), o)
  }

  /* ---------------- where the reader was ---------------- */

  /** The first sentence on the screen; '': the page is at its top. */
  let place = at
  const where = () => place
  let rest = null
  function onScroll () {
    clearTimeout(rest)
    rest = setTimeout(() => {
      if (over.value) return
      const { from } = free()
      const now = window.scrollY < 80 ? '' : lines.find(l => boxOf([l.at])?.top >= from - 8)?.at || place
      if (now !== place) { place = now; onChange?.() }
    }, 400)
  }
  function toPlace () {
    const b = place && boxOf([place])
    if (b) window.scrollTo(0, window.scrollY + b.top - free().from)
  }
  onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
  onBeforeUnmount(() => { clearTimeout(rest); window.removeEventListener('scroll', onScroll) })

  /* ---------------- reading aloud ---------------- */

  let stopped = ''        // the sentence at which the reading was stopped
  function halt () {
    if (aloud.going.value === 'all') stopped = aloud.now.value
    aloud.stop()
  }
  /** Reads `list` from `from` on, and the page follows. The first line starts inside the tap. */
  function play (list, { from = 0, as = 'all', place, onLine } = {}) {
    halt(); card.close()
    return aloud.read(list, {
      from, as,
      onLine (l, i) {
        onLine?.(l, i)
        nextTick(() => { if (aloud.now.value === l.at) follow(boxed([l.at]), place) })
      }
    })
  }
  watch(aloud.going, on => { if (!on) leave() })
  /** One sentence, where it stands. */
  function say (place) {
    halt(); card.close()
    aloud.read(lines.filter(l => l.at === place), { as: 'one' })
  }
  /**
   * Where the reading starts: at the sentence it was stopped at, if that is still on the screen; from the top when the
   * end of the text is in view; otherwise at the first sentence on the screen.
   */
  function startAt () {
    const { from, to } = free()
    const seen = lines.map(l => { const b = boxOf([l.at]); return !!b && b.top >= from - 8 && b.bottom <= to + 8 })
    const was = lines.findIndex(l => l.at === stopped)
    if (was >= 0 && seen[was]) return was
    return seen.at(-1) ? 0 : Math.max(0, seen.indexOf(true))
  }

  /**
   * For a button that plays, shows or goes on: once pressed it does something else, or another one is under the finger,
   * and the second tap of a double tap is not meant for that.
   */
  const once = fn => (...a) => { if (tapsHeld()) return; holdTaps(); return fn(...a) }

  /* ---------------- touching the text ---------------- */

  /** the sentences are the answers now */
  const finding = computed(() => !over.value && ask.q.value.kind === 'find' && !ask.answered.value)
  /** find: the sentence that is selected */
  const chosen = ref('')
  function onWord (w) {
    if (tapsHeld()) return
    halt()
    card.open(w)
  }
  const hold = useHold(el => el.closest('[data-at]')?.dataset.at, say)
  const touch = {
    ...hold,
    onClickCapture (e) {
      hold.onClickCapture(e)
      const s = !e.defaultPrevented && finding.value && e.target.closest('[data-at]')
      if (!s) return
      e.stopPropagation()
      chosen.value = s.dataset.at
      if (!open.value) { open.value = true; show([chosen.value]) }
    }
  }

  /* ---------------- the questions ---------------- */

  const proof = computed(() => (ask.answered.value && !over.value ? ask.q.value.at : []))
  function pick (p) {
    if (!ask.answer(p)) return
    onAnswer?.(ask.right.value)
    holdTaps()            // 下一題 may be where the finger was
    halt(); card.close()
    const places = ask.q.value.at
    if (!places.length) return
    if (!ask.right.value && settings.state.autoPlayAudio) aloud.read(lines.filter(l => places.includes(l.at)), { as: 'proof' })
    show(places)
  }
  function next () {
    if (tapsHeld() || !ask.answered.value) return
    halt(); card.close()
    chosen.value = ''
    if (ask.next()) onNext?.(ask.q.value)
    else { holdTaps(); over.value = true; onEnd() }
  }
  // the question is what is looked at now
  watch(open, on => { if (on) { halt(); card.close() } })

  /** A sentence's marks: it is being read, it proves the answer, it is selected, it was the wrong one. */
  const marks = at => ({
    's--now': aloud.now.value === at,
    's--proof': proof.value.includes(at),
    's--pick': chosen.value === at && finding.value,
    's--miss': ask.q.value.kind === 'find' && proof.value.length > 0 && !ask.right.value && ask.pick.value === at
  })

  return { text, dock, open, over, away, back, aloud, card, ask, touch, finding, chosen, proof, marks, pick, next, once, play, say, halt, startAt, show, where, toPlace, onWord, free, boxOf }
}
