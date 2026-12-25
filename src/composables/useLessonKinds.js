import { computed } from 'vue'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useGrammar } from '@/stores/grammar'
import { useSpelling } from '@/stores/spelling'
import { useEssentials } from '@/stores/essentials'
import { useParts } from '@/stores/parts'
import { UNITS } from '@/data/morphology'
import { isMastered } from '@/lib/srs'

/**
 * The four kinds of 今日一課 by name (v9), in the order the day takes them. For the pages that list them: 課本目錄,
 * 我的, 錯題本.
 *
 *   path, ask   a unit is opened by `${path}?${ask}=${id}`
 *   inOrder     only what has been opened before, and the next one: a grammar point builds on those before it, and
 *               waits for enough words (stores/grammar.js). The units of the other three stand on their own.
 *   error       the kind its open mistakes are kept under (stores/progress.js); grammar keeps questions, not units
 */
export const LESSONS = Object.freeze([
  { type: 'grammar', title: '文法', path: '/grammar', ask: 'point', inOrder: true },
  { type: 'spelling', title: '拼字規律', path: '/spelling', ask: 'unit', error: 'spelling' },
  { type: 'essentials', title: '基礎知識', path: '/essentials', ask: 'unit', error: 'essential' },
  { type: 'parts', title: '字首字尾', path: '/parts', ask: 'unit', error: 'parts' }
])
export const lessonTo = (kind, id) => `${kind.path}?${kind.ask}=${id}`

/**
 * Every kind with its units: { …kind, started, total, units: [{ id, title, n, state, to }], next }
 *
 *   state   today   the day's lesson, to do or done (`done`)
 *           next    never opened, and the next one of its kind
 *           known   opened before; `strong` when it is mastered
 *           later   its turn has not come
 *   to      '' when it cannot be opened yet
 */
export function useLessonKinds () {
  const progress = useProgress()
  const session = useSession()
  const stores = { grammar: useGrammar(), spelling: useSpelling(), essentials: useEssentials(), parts: useParts() }

  return computed(() => LESSONS.map(kind => {
    const store = stores[kind.type]
    const today = session.lesson?.type === kind.type ? session.lesson.id : null
    const done = session.isDone('lesson')
    const nextId = store.nextNew?.id
    const units = (store.all || UNITS).map((u, i) => {
      const rec = store.recOf(u.id)
      const state = u.id === today ? 'today' : rec ? 'known' : u.id === nextId ? 'next' : 'later'
      return {
        id: u.id, title: u.title, n: i + 1, state, strong: !!rec && isMastered(rec), due: !!rec && rec.dueAt <= progress.now,
        done: state === 'today' && done,
        // (today's opens as today's: learned from here, it must not be asked for again on the home page)
        to: state === 'later' && kind.inOrder ? '' : state === 'today' && !done ? `${kind.path}?phase=1` : lessonTo(kind, u.id)
      }
    })
    return { ...kind, started: store.stats.started, total: store.stats.total, units, next: units.find(u => u.state === 'today' && !u.done) || units.find(u => u.state === 'next') || null }
  }))
}
