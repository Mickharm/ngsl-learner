import { ref } from 'vue'
import { useWords } from '@/stores/words'
import { useSettings } from '@/stores/settings'
import { learnerMessage } from '@/lib/gemini'

/**
 * The card of a word tapped in a story or an episode (components/WordPopover.vue).
 *
 * A word of the list opens its own card: the text's own glosses are for words outside it (checked first, they labelled
 * bag, rain, menu… as not in the list). A name, a number or a day is answered at once (`plain`, lib/reading.js
 * plainOf); in all other cases the word is looked up. Each tap is its own request: an answer that arrives after the
 * card was closed, or after the next word was tapped, is dropped.
 *
 * @param {{ gloss?: Record<string,string>, plain?: (surface:string) => string|null }} text
 */
export function useWordCard ({ gloss = {}, plain = () => null } = {}) {
  const words = useWords()
  const settings = useSettings()
  const word = ref(null)
  const rect = ref(null)
  const loading = ref(false)
  const error = ref('')
  let req = 0

  const said = (headword, zh, more) => ({ headword, meanings: [{ pos: '', zh }], examples: [], adhoc: true, ...more })

  async function open ({ id, surface, context, rect: at }) {
    const mine = ++req
    rect.value = at
    error.value = ''
    loading.value = false
    const zh = plain(surface)
    if (zh) { word.value = said(String(surface).replace(/['’]s$/, ''), zh, { plain: true }); return }
    if (id) {
      word.value = words.get(id)
      if (word.value?.enriched || !settings.hasGeminiKey) return
      loading.value = true
      try { await words.ensureEnriched([id]); if (mine === req) word.value = words.get(id) } catch { /* the card says it is missing */ } finally { if (mine === req) loading.value = false }
      return
    }
    const low = String(surface).toLowerCase()
    const g = Object.entries(gloss).find(([w]) => low.startsWith(w))
    if (g) { word.value = said(g[0], g[1]); return }
    const cached = words.glossOf(surface)
    if (cached) { word.value = cached; return }
    word.value = { headword: surface, meanings: [], examples: [], adhoc: true }
    loading.value = true
    try {
      const e = await words.gloss(surface, context)
      if (mine === req && e) word.value = e
    } catch (e) {
      if (mine === req) error.value = learnerMessage(e, '查不到這個字')
    } finally { if (mine === req) loading.value = false }
  }
  function close () { req++; word.value = null; loading.value = false }

  return { word, rect, loading, error, open, close }
}
