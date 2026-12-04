import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'
import base from '@/data/words.base.json'
import AFFIX from '@/data/affix.json'
import WORDFORMS from '@/data/wordforms.js'
import { idbGet, idbPut, STORE } from '@/lib/idb'
import { lookupWord } from '@/lib/gemini'
import { useSettings } from './settings'
import { makeLookup } from '@/lib/lexicon'
import CHUNKS from '@/data/chunks.json'
import { makeAnatomy } from '@/lib/anatomy'
import { makeForms } from '@/lib/forms'
import { linksOf, makeFrames } from '@/lib/tasks'
import { glossOf as shortGloss } from '@/lib/game'

/**
 * Word data, v7: two bundled layers and nothing to wait for.
 *
 *   words.base.json  rank / headword / band / inflections        (in the main bundle)
 *   words.seed.json  meanings, three sentences, collocations,
 *                    relatives, a usage note, a hook — for all
 *                    2,801 words                                  (its own chunk, loaded at start)
 *
 * Through v6 the second layer was made by Gemini on the learner's phone the
 * first time a word was needed, cached in a shared Supabase table and
 * mirrored in IndexedDB. That meant a wait before every new batch (measured
 * at up to a minute with the model the app had picked), no new words offline,
 * no words at all without an API key, and the same word taught from
 * different sentences on two phones. The list is finite, so it is now
 * generated once (scripts/build-word-seed.mjs), checked
 * (scripts/test-seed.mjs) and shipped. The Supabase table is no longer read
 * or written; nothing is removed from it.
 *
 * Only words OUTSIDE the list — a proper noun in an article — are still
 * looked up live (`gloss`).
 */

export const useWords = defineStore('words', () => {
  const settings = useSettings()

  /** id -> seed record. A Map so the callers written for v6 keep working. */
  const enriched = shallowRef(new Map())
  const hydrating = ref(false)
  // kept for the screens that showed enrichment progress; always idle now
  const enriching = ref(false)
  const enrichProgress = ref({ done: 0, total: 0 })

  const baseById = new Map(base.map(w => [w.id, w]))

  /**
   * Resolve a word as it appears in running text ("waited", "went",
   * "children") to its headword id, or null. Shared with the Node tests so the
   * story coverage check uses exactly this logic.
   */
  const lookup = makeLookup(base)

  const { anatomy: anatomyOf } = makeAnatomy({ base, affix: AFFIX, chunks: CHUNKS })

  /** Word families with their parts of speech (lib/forms.js). */
  const forms = makeForms({ raw: WORDFORMS, base, affix: AFFIX })

  /**
   * How a word is built, with a meaning for every base piece: the bundled
   * table first, then the gloss of that base if it is an NGSL word.
   */
  function anatomy (headword) {
    return anatomyOf(headword, w => {
      const id = lookup(w)
      const e = id ? get(id) : null
      return e?.enriched ? shortGloss(e) : ''
    })
  }

  /** Syllables of a headword, when the chunk table has them: ['re', 'quire']. */
  function chunksOf (headword) {
    const c = CHUNKS[String(headword || '').toLowerCase()]
    return c?.c?.length > 1 ? c.c : null
  }

  const total = base.length
  const enrichedCount = computed(() => enriched.value.size)

  function baseOf (id) {
    return baseById.get(id) || null
  }

  /** Merged view of a word: base fields always present, the rest once the seed is in. */
  function get (id) {
    const b = baseById.get(id)
    if (!b) return null
    const e = enriched.value.get(id)
    return {
      id: b.id,
      headword: b.h,
      band: b.b,
      family: b.f || [],
      ipa: e?.ipa || '',
      meanings: e?.meanings || [],
      examples: e?.examples || [],
      confusables: e?.confusables || [],
      mnemonic: e?.mnemonic || '',
      usage: e?.usage || '',
      enriched: !!e
    }
  }

  function getMany (ids) {
    return ids.map(get).filter(Boolean)
  }

  /** Short gloss of a headword (for a relative, a look-alike): '' when unknown. */
  function zhOf (headword) {
    const id = lookup(headword)
    const w = id ? get(id) : null
    return w && w.headword.toLowerCase() === String(headword).toLowerCase() ? shortGloss(w) : ''
  }

  /** A word's links: relatives with their part of speech, collocations, look-alikes. */
  function links (id) {
    const w = get(id)
    return w ? linksOf(w, forms, zhOf) : { family: [], colloc: [], confusables: [] }
  }

  /**
   * Every collocation of the dictionary by its frame and meaning: which other
   * words make the same phrase (lib/tasks.js makeFrames). Built on first use,
   * once the dictionary is in.
   */
  const frames = computed(() => (enriched.value.size ? makeFrames(base.map(b => get(b.id))) : null))

  function range (from, to) {
    return base.filter(w => w.id >= from && w.id <= to).map(w => get(w.id))
  }

  function search (q, limit = 30) {
    const needle = q.trim().toLowerCase()
    if (!needle) return []
    const out = []
    for (const w of base) {
      if (w.h.toLowerCase().startsWith(needle)) {
        out.push(get(w.id))
        if (out.length >= limit) break
      }
    }
    if (out.length < limit) {
      for (const w of base) {
        if (out.length >= limit) break
        if (!w.h.toLowerCase().startsWith(needle) && w.h.toLowerCase().includes(needle)) out.push(get(w.id))
      }
    }
    return out
  }

  /** Load the dictionary chunk. Safe to call again; resolves when it is in. */
  let loading = null
  function hydrate () {
    if (enriched.value.size) return Promise.resolve()
    if (loading) return loading
    hydrating.value = true
    loading = import('@/data/words.seed.json')
      .then(m => {
        const seed = m.default || m
        const next = new Map()
        for (const b of base) { const e = seed[b.id]; if (e) next.set(b.id, e) }
        enriched.value = next
      })
      .catch(() => { loading = null })   // a chunk that failed to load is retried on the next call
      .finally(() => { hydrating.value = false })
    return loading
  }

  function missing (ids) {
    return ids.filter(id => !enriched.value.has(id) && baseById.has(id))
  }

  /** v6 name, v7 meaning: make sure the dictionary is loaded. Nothing is generated. */
  async function ensureEnriched () {
    await hydrate()
    return 0
  }

  /* ---------------- word formation ---------------- *
   *
   * The derivational graph built by scripts/build-affix.mjs: which word a word
   * was built from, and which words are built on it. `family` in the base data
   * is an inflection list (achieve/achieves/achieved) and says nothing about
   * achievement, which is the link that carries the Part 5 marks.
   */
  function derivation (id) {
    const d = AFFIX.links[id]
    if (!d) return null
    const b = baseById.get(d.base)
    if (!b) return null
    return { baseId: d.base, base: b.h, affix: d.affix, kind: d.kind, pos: d.pos, zh: d.zh }
  }

  /** Words built on this one, as { id, headword, affix, pos }. */
  function derivedFrom (id) {
    return (AFFIX.families[id] || []).map(childId => {
      const c = baseById.get(childId)
      const d = AFFIX.links[childId]
      return c && d ? { id: childId, headword: c.h, affix: d.affix, pos: d.pos } : null
    }).filter(Boolean)
  }

  /** Everything sharing a stem with this word, the word itself included. */
  function wordFamily (id) {
    const d = AFFIX.links[id]
    const rootId = d ? d.base : id
    const root = baseById.get(rootId)
    if (!root) return []
    return [
      { id: rootId, headword: root.h, affix: '', pos: '', root: true },
      ...derivedFrom(rootId)
    ]
  }

  /* ---------------- ad-hoc glossary ---------------- *
   *
   * Words an article uses that are not NGSL headwords — proper nouns, forms no
   * rule resolves, anything past rank 2801. They are not study cards and never
   * enter the SRS; they exist so that tapping any word in the text produces an
   * answer instead of nothing. Cached in IndexedDB by surface form, because
   * the same handful recur across articles.
   */
  const glosses = ref(new Map())

  function glossOf (surface) {
    return glosses.value.get(String(surface).toLowerCase()) || null
  }

  async function gloss (surface, context = '') {
    const k = String(surface || '').toLowerCase().trim()
    if (!k) return null
    if (glosses.value.has(k)) return glosses.value.get(k)

    const cacheKey = `gloss:${k}`
    const cached = await idbGet(STORE.META, cacheKey)
    if (cached?.meanings?.length) {
      glosses.value = new Map(glosses.value).set(k, cached)
      return cached
    }

    const key = settings.state.geminiKey?.trim()
    if (!key) {
      const err = new Error('這個字不在 NGSL 2801 字表內，需要 Gemini API Key 才能即時查詢。')
      err.code = 'NO_KEY'
      throw err
    }

    const raw = await lookupWord(surface, {
      context,
      key,
      model: settings.state.geminiModel
    })

    const entry = {
      headword: raw?.headword || surface,
      base: raw?.base || '',
      formZh: raw?.form_zh || '',
      ipa: raw?.ipa || '',
      meanings: Array.isArray(raw?.meanings) ? raw.meanings.slice(0, 2) : [],
      examples: Array.isArray(raw?.examples) ? raw.examples.slice(0, 1) : [],
      confusables: [],
      adhoc: true,
      enriched: true
    }
    glosses.value = new Map(glosses.value).set(k, entry)
    idbPut(STORE.META, entry, cacheKey)
    return entry
  }

  const bandCounts = computed(() => {
    const acc = {}
    for (const w of base) acc[w.b] = (acc[w.b] || 0) + 1
    return acc
  })

  return {
    total, enriched, enrichedCount, hydrating, enriching, enrichProgress, bandCounts,
    get, getMany, range, search, baseOf, lookup, hydrate, ensureEnriched, missing, allBase: base,
    glosses, gloss, glossOf, derivation, derivedFrom, wordFamily, anatomy,
    forms, frames, links, zhOf, chunksOf
  }
})
