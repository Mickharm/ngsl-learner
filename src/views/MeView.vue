<script setup>
import { computed, ref } from 'vue'
import { useAuth } from '@/stores/auth'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useLessonKinds } from '@/composables/useLessonKinds'
import { wordPower, levelOf, titleOf } from '@/lib/xp'
import { ladderOf } from '@/lib/wordsrs'
import { REACHED } from '@/lib/statsView'
import UiIcon from '@/components/ui/UiIcon.vue'
import PixelFace from '@/components/ui/PixelFace.vue'
import NewsCard from '@/components/NewsCard.vue'
import { PROFILES } from '@/config'

/**
 * 我的: who is learning and how far. The student card (the level lives here only, v9), the learner's words on the
 * five rungs, and the doors to the data, the mistakes and the settings. Nothing on it counts what is still to do.
 */
const auth = useAuth()
const progress = useProgress()
const session = useSession()
const lessons = useLessonKinds()

// v8: the learner's own portrait on the student card
const avatar = computed(() => PROFILES.find(p => p.email === auth.user?.email)?.avatar || 'him')
const power = computed(() => levelOf(wordPower(progress.cards.values())))
const ladder = computed(() => {
  const counts = REACHED.map(() => 0)
  for (const c of progress.cards.values()) if (c.state !== 'new') counts[ladderOf(c)]++
  const max = Math.max(1, ...counts)
  return REACHED.map((label, i) => ({ label, n: counts[i], pct: counts[i] / max * 100 }))
})
const figures = computed(() => [
  { t: '學過的字', n: progress.stats.seen },
  { t: '熟練的字', n: progress.stats.mastered },
  { t: '上過的課', n: lessons.value.reduce((a, k) => a + k.started, 0) }
])

const LINKS = [
  { to: '/stats', title: '學習數據', sub: '考卷、每天的分數、隔幾天還記得多少' },
  { to: '/errors', title: '錯題本', sub: '忘過的字、答錯的題目' },
  { to: '/settings', title: '設定', sub: '每天的新字、發音、帳號' }
]
const news = ref(false)
</script>

<template>
  <main class="shell me">
    <header class="me__card">
      <PixelFace :who="avatar" :size="72" />
      <div class="me__id">
        <span class="me__school zh">英文作業簿　學生證</span>
        <h1 class="page-title me__name">{{ auth.displayName }}</h1>
        <p class="me__title zh">{{ titleOf(power.level) }}，<span class="me__nb">字力 <b class="num">{{ power.xp }}</b></span></p>
      </div>
      <span class="me__lv">Lv.{{ power.level }}</span>
    </header>

    <section class="card ladder">
      <h2 class="sec">你的字練到哪裡</h2>
      <p class="ladder__lead zh">每個字都從認得開始，一步一步練到拼得出。</p>
      <ul class="ladder__rows">
        <li v-for="l in ladder" :key="l.label" class="lr">
          <span class="lr__l zh">{{ l.label }}</span>
          <span class="bar"><span class="bar__fill" :style="{ width: l.pct + '%' }" /></span>
          <span class="lr__n num">{{ l.n }}</span>
        </li>
      </ul>
      <dl class="figs zh">
        <div v-for="f in figures" :key="f.t" class="figs__c"><dt>{{ f.t }}</dt><dd class="num">{{ f.n }}</dd></div>
      </dl>
    </section>

    <ul class="links card">
      <li v-for="l in LINKS" :key="l.to">
        <RouterLink :to="l.to" class="link">
          <span class="link__body"><span class="link__t zh">{{ l.title }}</span><span class="link__s zh">{{ l.sub }}</span></span>
          <UiIcon name="chevR" tight />
        </RouterLink>
      </li>
      <li>
        <button class="link link--quiet" :aria-expanded="news" data-act="news" @click="news = !news">
          <span class="link__q zh">這次改了什麼</span>
          <UiIcon name="chevD" tight :class="{ 'is-up': news }" />
        </button>
        <NewsCard v-if="news" bare class="link__news" />
      </li>
    </ul>
  </main>
</template>

<style scoped>
.me { display: flex; flex-direction: column; gap: var(--sp-4); }
.me__card { position: relative; display: flex; align-items: center; gap: var(--sp-4); padding: 18px 20px; border-radius: var(--radius-xl); }
.me__id { flex: 1; display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.me__school { font-size: 0.75rem; color: var(--ink-2); letter-spacing: 0.1em; }
.me__name { font-size: var(--step-4); overflow-wrap: anywhere; }
.me__title { color: var(--ink-2); font-size: 0.9375rem; line-height: 1.45; }
/* a label and its number never on two lines */
.me__nb { white-space: nowrap; }
/* the level as a small sun */
.me__lv { width: 60px; height: 60px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50%; color: var(--gold-ink); font-family: var(--font-fig); font-weight: 600; font-size: var(--step-0); background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; box-shadow: inset 0 0 0 1px #C0963F, 0 10px 18px -10px rgba(20, 4, 2, 0.6); text-shadow: 0 1px 0 rgba(20, 4, 2, 0.6); }

.ladder { padding: 16px 18px 12px; display: flex; flex-direction: column; }
.ladder__lead { font-size: 0.875rem; color: var(--ink-2); line-height: 1.55; margin-top: 2px; }
.ladder__rows { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
.lr { display: grid; grid-template-columns: 3.4em 1fr 2.8em; gap: 10px; align-items: center; font-size: 0.9375rem; line-height: 1.5; }
.lr__l { font-weight: 600; }
.lr__n { text-align: right; font-weight: 600; }
.figs { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 14px; padding-top: 10px; box-shadow: inset 0 0.5px 0 var(--rule-strong); }
.figs__c { display: flex; flex-direction: column; align-items: center; }
.figs__c + .figs__c { box-shadow: inset 0.5px 0 0 var(--rule); }
.figs dt { font-size: 0.8125rem; line-height: 1.4; color: var(--ink-2); }
.figs dd { font-size: 1.375rem; line-height: 1.3; font-weight: 700; }

.links { display: flex; flex-direction: column; overflow: hidden; }
/* (the leaf is on the cards above; here it would sit on the first row's arrow) */
.links::after { content: none; }
.links li + li { box-shadow: inset 0 0.5px 0 var(--rule); }
.link { width: 100%; min-height: 60px; display: flex; align-items: center; gap: var(--sp-3); padding: 8px 20px; text-align: left; transition: background 0.15s; }
.link:active { background: var(--surface-2); }
.link__body { flex: 1; display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.link__t { font-weight: 700; font-size: 1.0625rem; line-height: 1.35; }
.link__s { font-size: 0.8125rem; line-height: 1.4; color: var(--ink-2); }
.link--quiet { min-height: 48px; }
.link__q { flex: 1; font-size: 0.9375rem; color: var(--ink-2); }
.link .uii { color: var(--ink-3); transition: transform 0.2s; }
.link .is-up { transform: rotate(180deg); }
.link__news { padding: 0 20px 18px; }
</style>
