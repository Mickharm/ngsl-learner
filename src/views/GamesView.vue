<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useSession } from '@/stores/session'
import { GAMES, readBest, dayNumber } from '@/lib/arcade'
import { useGamePool } from '@/composables/useGamePool'
import PixelIcon from '@/components/ui/PixelIcon.vue'
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * 遊戲中心. Every game is practice on words already met (or, for 零件積木,
 * parts already taught) — none of them touches the review schedule.
 * The day's puzzle comes first and says how it went, because it is the one that changes daily.
 *
 * v9: 大掃除 (views/StockView.vue) has its line under the games while the old
 * pile is not empty. It is not a game: it does move words on.
 */
const router = useRouter()
const auth = useAuth()
const session = useSession()
const { pool, fromMet } = useGamePool(12)
const best = computed(() => readBest(auth.userId))
const puzzle = computed(() => {
  let t = null
  try { t = JSON.parse(localStorage.getItem(`ngsl.wordle.${auth.userId || 'anon'}`) || '{}').today } catch { /* no puzzle played yet */ }
  if (t?.day !== dayNumber()) return '今天的還沒猜'
  return !t.done ? '猜到一半' : t.won ? `今天 ${t.guesses.length} 次猜中` : '今天沒猜到，明天換一個字'
})
const list = computed(() => [...GAMES].sort((a, b) => (b.id === 'wordle') - (a.id === 'wordle')).map(g => {
  const ready = pool.value.length >= g.minWords
  return { ...g, ready, says: !ready ? `學過 ${g.minWords} 個字就能玩` : g.id === 'wordle' ? puzzle.value : best.value[g.id] > 0 ? `最高 ${best.value[g.id]} 分` : '' }
}))
</script>

<template>
  <main class="shell games">
    <header>
      <h1 class="page-title">遊戲</h1>
      <p class="games__lead zh">用學過的字玩，一局一兩分鐘。不影響每天的複習。<template v-if="!fromMet">你學過的字還不多，先混入最常見的字。</template></p>
    </header>

    <ul class="grid">
      <li v-for="g in list" :key="g.id">
        <button class="game" :data-game="g.id" :disabled="!g.ready" @click="router.push(`/games/${g.id}`)">
          <span class="game__art" aria-hidden="true">
            <template v-if="g.id === 'wordle'"><span class="dt dt--hit">b</span><span class="dt">r</span><span class="dt dt--near">e</span><span class="dt">a</span><span class="dt dt--hit">d</span></template>
            <template v-else-if="g.id === 'rain'"><span class="lt lt--piece a1">cat</span><span class="lt lt--piece a2">bus</span><span class="ga-ground" /></template>
            <template v-else-if="g.id === 'bubbles'"><span class="bb b1" /><span class="bb b2" /><span class="bb b3" /></template>
            <template v-else-if="g.id === 'builder'"><span class="lt lt--prefix lt--piece">un</span><span class="lt lt--piece">kind</span><span class="lt lt--suffix lt--piece">ly</span></template>
            <template v-else-if="g.id === 'memory'"><span class="mc" /><span class="mc mc--open">dog</span><span class="mc" /></template>
            <template v-else-if="g.id === 'match'"><span class="lt lt--piece">sun</span><span class="ml" /><span class="lt lt--piece">太陽</span></template>
          </span>
          <span class="game__t">{{ g.title }}</span>
          <span class="game__s zh"><span v-for="c in g.sub.match(/[^，]+，?/g)" :key="c">{{ c }}</span></span>
          <span v-if="g.says" class="game__m zh">{{ g.says }}</span>
        </button>
      </li>
    </ul>

    <button v-if="session.stockPile.length" class="card stock" data-act="stock" @click="router.push('/stock')">
      <PixelIcon name="drawer" :px="2" />
      <span class="stock__b">
        <span class="stock__t zh">大掃除</span>
        <span class="stock__s zh">{{ session.stockPile.length }} 個很久沒複習的字，一次認五個</span>
      </span>
      <UiIcon name="chevR" tight class="stock__a" />
    </button>
  </main>
</template>

<style scoped>
.games { display: flex; flex-direction: column; gap: var(--sp-4); }
.games__lead { font-size: 0.875rem; line-height: 1.6; color: var(--ink-2); }

.grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); }
.game { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: flex-start; padding: 6px 6px 11px; text-align: left; overflow: hidden; transition: transform 0.3s cubic-bezier(0.3, 1.5, 0.5, 1); }
.game:active:not(:disabled) { transform: scale(0.96); }
.game:disabled { opacity: 0.5; }
/* each game's art sits in its own well (concentric: card 16 − 6 = 10) */
.game__art { position: relative; height: 70px; align-self: stretch; display: flex; align-items: center; justify-content: center; gap: 4px; margin-bottom: 8px; overflow: hidden; border-radius: 10px; background: var(--surface-2); }
.game__art .lt { font-size: 0.875rem; min-height: 1.8em; }
.game__t, .game__s, .game__m { padding: 0 8px; }
.game__t { font-weight: 700; font-size: 1.0625rem; line-height: 1.4; }
.game__s { font-size: 0.8125rem; line-height: 1.45; color: var(--ink-2); }
/* a line breaks after a comma, not inside what stands between two */
.game__s span { display: inline-block; }
/* what this learner has done in it, on the last line of the card */
.game__m { margin-top: auto; padding-top: 4px; font-size: 0.8125rem; line-height: 1.45; font-weight: 600; color: var(--jade-ink); }

/* the puzzle: a guess with its letters marked */
.dt { width: 25px; height: 25px; display: grid; place-items: center; border-radius: 6px; background: var(--surface-solid); box-shadow: inset 0 0 0 1px var(--rule-strong); font-family: var(--font-word); font-weight: 700; font-size: 0.9375rem; line-height: 1; color: var(--ink); }
.dt--hit { background: var(--jade-wash); box-shadow: inset 0 0 0 1px var(--jade-edge); }
.dt--near { background: var(--gold-wash); box-shadow: inset 0 0 0 1px var(--gold); }
.a1 { position: absolute; top: 5px; left: 22%; }
.a2 { position: absolute; top: 28px; right: 22%; }
.ga-ground { position: absolute; bottom: 0; left: 0; right: 0; height: 3px; background: var(--line-base); opacity: 0.6; }
.bb { position: absolute; border-radius: 50%; border: 1.5px solid var(--t-suffix-edge); background: color-mix(in srgb, var(--hl-blue) 70%, transparent); }
.b1 { width: 34px; height: 34px; left: 22%; bottom: 7px; }
.b2 { width: 26px; height: 26px; left: 46%; bottom: 32px; }
.b3 { width: 30px; height: 30px; right: 18%; bottom: 12px; }
.mc { width: 32px; height: 42px; border-radius: 7px; display: grid; place-items: center; background: var(--pen); font-weight: 700; font-family: var(--font-word); font-size: 0.8125rem; }
.mc--open { background: var(--surface-solid); color: var(--ink); box-shadow: inset 0 0 0 1px var(--rule-strong); }
.ml { width: 22px; height: 2px; border-radius: 1px; background: var(--pen); }

.stock { width: 100%; min-height: 64px; display: flex; align-items: center; gap: 14px; padding: 10px 18px 10px 14px; text-align: left; }
.stock::after { content: none; }
.stock:active { background: var(--surface-2); }
.stock__b { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.stock__t { font-weight: 700; font-size: 1.0625rem; line-height: 1.4; }
.stock__s { font-size: 0.8125rem; line-height: 1.45; color: var(--ink-2); }
.stock__a { flex-shrink: 0; color: var(--ink-3); }
</style>
