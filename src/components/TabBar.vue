<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useProgress } from '@/stores/progress'
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * v3 navigation, by what the learner wants to do rather than by data type:
 * today's route, the courses, play, look a word up, and themselves.
 * Mistakes, stats and settings live under 我的.
 */
const route = useRoute()
const progress = useProgress()

const tabs = computed(() => [
  { to: '/', label: '今天', icon: 'home', match: ['/'] },
  { to: '/courses', label: '課程', icon: 'courses', match: ['/courses'] },
  { to: '/games', label: '遊戲', icon: 'games', match: ['/games'] },
  { to: '/browse', label: '單字', icon: 'words', match: ['/browse'] },
  { to: '/me', label: '我的', icon: 'me', match: ['/me', '/errors', '/stats', '/settings', '/travel'], badge: progress.mistakeCount }
])

const isActive = t => t.to === '/' ? route.path === '/' : t.match.some(m => route.path.startsWith(m))
</script>

<template>
  <nav class="tabbar" aria-label="主選單">
    <RouterLink v-for="t in tabs" :key="t.to" :to="t.to" class="tab" :class="{ 'tab--on': isActive(t) }" :aria-current="isActive(t) ? 'page' : null">
      <span class="tab__icon" aria-hidden="true">
        <UiIcon :name="t.icon" />
      </span>
      <span class="tab__label">{{ t.label }}</span>
      <span v-if="t.badge" class="tab__badge num">{{ t.badge > 99 ? '99+' : t.badge }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* A floating glass capsule; the selected tab sits in a lens of white glass.
   The two learners and the cat stand on its top edge (PixelScene.vue). */
.tabbar {
  position: fixed; z-index: 200;
  left: max(14px, calc(50% - 290px)); right: max(14px, calc(50% - 290px));
  bottom: calc(env(safe-area-inset-bottom) + 12px);
  display: grid; grid-template-columns: repeat(5, 1fr);
  padding: 5px;
  border-radius: 999px;
  background: var(--glass);
  -webkit-backdrop-filter: blur(22px) saturate(110%); backdrop-filter: blur(22px) saturate(110%);
  box-shadow: var(--glass-rim), 0 14px 28px -14px rgba(58, 46, 38, 0.45), 0 3px 6px -2px rgba(58, 46, 38, 0.1);
}
.tab {
  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
  min-height: 54px; padding: 4px 2px; border-radius: 999px; color: var(--ink-3);
  transition: color 0.2s, background 0.25s, box-shadow 0.25s, transform 0.45s var(--spring);
}
.tab:active { transform: scale(0.92); }
.tab__icon { width: 26px; height: 24px; display: grid; place-items: center; }
.tab--on {
  color: var(--ink);
  background: url('@/assets/art/objects/washi-center.webp') 0 0 / 96px 96px, #FCF5E7;
  box-shadow: inset 0 0 0 0.75px rgba(192, 150, 63, 0.75), inset 0 1.5px 0 0 rgba(255, 255, 255, 0.8), 0 6px 14px -8px rgba(58, 46, 38, 0.45);
}
.tab__label { font-size: 10.5px; font-weight: 700; font-family: var(--font-zh); letter-spacing: 0.02em; }
.tab__badge { position: absolute; top: 3px; left: 50%; margin-left: 7px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--red-fill); color: #fff; font-size: 10px; font-weight: 700; display: grid; place-items: center; line-height: 1; box-shadow: 0 0 0 2px var(--glass-solid); }
</style>
