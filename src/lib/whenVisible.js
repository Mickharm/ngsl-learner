/**
 * Run `fn` once, the first time `el` is on screen (or about to be).
 *
 * One shared observer for every caller: a list of sixty words has sixty play
 * buttons, and only the ones the learner can see are worth acting on.
 * Returns a function that calls the whole thing off.
 */
let io = null
const todo = new WeakMap()

export function whenVisible (el, fn) {
  if (typeof IntersectionObserver === 'undefined') { fn(); return () => {} }
  if (!io) {
    io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const f = todo.get(e.target)
        todo.delete(e.target)
        io.unobserve(e.target)
        if (f) f()
      }
    }, { rootMargin: '200px' })
  }
  todo.set(el, fn)
  io.observe(el)
  return () => { todo.delete(el); io.unobserve(el) }
}
