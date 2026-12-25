<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useWords } from '@/stores/words'
import { missedToday, firstSpelled } from '@/lib/day'
import { useSceneGround } from '@/lib/chrome'
import Bowl from '@/components/ui/Bowl.vue'
import AudioButton from '@/components/AudioButton.vue'
import WordSheet from '@/components/ui/WordSheet.vue'

/**
 * 今天到這裡 (/done, v9) — the end of the day. The app opens it after the fifth station, and 今天到這裡 does from the
 * home page.
 *
 * One screen, one button: what today came to, seen going into the round's ball, up to three words worth another
 * look, and the way home. Until v8 this was a report card: accuracy by section, a verdict on the learner, the words
 * forgotten most often. Nobody changed anything because of it.
 *
 * What it says is what was true when it opened. Left open past midnight it is still that day's page, date and all
 * (the store has rolled over by then, and would make it 「還沒開始」 with nothing in it).
 */
const progress = useProgress()
const session = useSession()
const words = useWords()

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']
const at = new Date(progress.now)
const late = at.getHours() >= 21 || at.getHours() < 4
const wordsOf = ids => ids.map(id => words.get(id)).filter(w => w?.meanings?.length)
const spelled = wordsOf(firstSpelled(progress.reviews, progress.cardOf, progress.now))
const day = {
  date: `${at.getMonth() + 1} 月 ${at.getDate()} 日　星期${WEEKDAY[at.getDay()]}`,
  some: session.pointsToday > 0 || progress.today.total_count > 0 || session.minutesToday > 0,
  all: session.allDone,
  points: session.pointsToday,
  minutes: session.minutesToday,
  nth: session.monthDays,
  round: { ...session.round },
  spelled: spelled.slice(0, spelled.length > 4 ? 3 : 4),
  spelledAll: spelled.length,
  // (missed first and spelled right later: that one is said above)
  missed: wordsOf(missedToday(progress.reviews, progress.now)).filter(w => !spelled.includes(w)).slice(0, 3)
}
const say = !day.some
  ? { t: '今天還沒開始', m: '想練的時候再來就好。' }
  : day.all
    ? { t: '今天練完了', m: late ? '辛苦了，早點休息。' : '辛苦了，剩下的時間是你的。' }
    : { t: '今天到這裡', m: late ? '這樣就夠了，早點休息。' : '這樣就夠了，想到再回來。' }

/** The ball opens as it stood this morning, and today's points go in. (Never quite empty: tea has to be there to rise.) */
const full = p => Math.min(1, p / day.round.goal)
const level = ref(Math.max(0.002, full(day.round.points - day.points)))
let pour = 0

/** The word whose card is open */
const open = ref(null)

const sky = ref(null)
useSceneGround(sky)

onMounted(() => {
  // once the page has settled
  pour = setTimeout(() => { level.value = full(day.round.points) }, 450)
  if (session.allDone && day.some && !progress.today.completed) progress.setDay({ completed: true })
  progress.flush()
})
onUnmounted(() => clearTimeout(pour))
</script>

<template>
  <main class="shell end" data-screen="done">
    <div class="fill">
      <!-- the scenery shows through here -->
      <div ref="sky" class="sky" aria-hidden="true" />

      <section class="card fin">
        <div class="fin__row">
          <div class="fin__text zh">
            <p class="fin__d">{{ day.date }}</p>
            <h1 class="fin__t">{{ say.t }}</h1>
            <p class="fin__m">{{ say.m }}</p>
          </div>
          <Bowl v-if="day.some" class="fin__ball" :level="level" :size="84">
            <b v-if="day.round.ready" class="ball__full zh">滿</b>
            <template v-else><b class="fig ball__n">{{ day.round.points }}</b><small class="ball__s">/ {{ day.round.goal }}</small></template>
          </Bowl>
        </div>

        <dl v-if="day.some" class="three zh">
          <div class="three__c"><dt>今天的分數</dt><dd><b class="num">+{{ day.points }}</b><small>分</small></dd></div>
          <div class="three__c"><dt>練習時間</dt><dd><small v-if="!day.minutes">不到</small><b class="num">{{ day.minutes || 1 }}</b><small>分鐘</small></dd></div>
          <div class="three__c"><dt>這個月練習</dt><dd><small>第</small><b class="num">{{ day.nth }}</b><small>天</small></dd></div>
        </dl>

        <div v-if="day.spelled.length" class="fin__part">
          <h2 class="fin__k zh">今天第一次拼對</h2>
          <p class="got"><span v-for="w in day.spelled" :key="w.id" class="got__w">{{ w.headword }}</span><span v-if="day.spelledAll > day.spelled.length" class="got__more zh">等 {{ day.spelledAll }} 個字</span></p>
        </div>

        <div v-if="day.missed.length" class="fin__part">
          <h2 class="fin__k zh">再看一眼</h2>
          <ul class="again">
            <li v-for="w in day.missed" :key="w.id" class="again__row">
              <button class="again__btn" @click="open = w">
                <span class="again__en">{{ w.headword }}</span>
                <span class="again__zh zh">{{ w.meanings[0].zh }}</span>
              </button>
              <AudioButton :text="w.headword" size="sm" />
            </li>
          </ul>
        </div>

        <RouterLink to="/" class="btn btn--primary btn--block fin__go zh" data-next>回首頁</RouterLink>
      </section>
    </div>

    <Transition name="fade"><WordSheet v-if="open" :word="open" @close="open = null" /></Transition>
  </main>
</template>

<style scoped>
/* the strip at the bottom that belongs to the characters (PixelScene .px__dock) */
main.shell.end { --strip: calc(161px + env(safe-area-inset-bottom)); padding-top: env(safe-area-inset-top); padding-bottom: calc(var(--strip) + 8px); }
/* the scenery and the card fill the screen down to that strip: the button is always in view, and nothing scrolls */
.fill { display: flex; flex-direction: column; min-height: calc(100dvh - env(safe-area-inset-top) - var(--strip) - 8px); }
.sky { flex: 1 0 40px; max-height: 318px; }

.fin { display: flex; flex-direction: column; gap: 14px; padding: 14px 18px 16px; }
.fin__row { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); }
.fin__text { min-width: 0; padding-left: 2px; }
.fin__d { font-size: 0.8125rem; font-weight: 600; line-height: 1.4; color: var(--ink-2); }
.fin__t { font-size: 1.75rem; font-weight: 800; letter-spacing: -0.015em; line-height: 1.2; }
.fin__m { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.45; margin-top: 2px; }
.ball__n { display: block; font-size: 1.375rem; line-height: 1; }
.ball__s { display: block; margin-top: 4px; font-family: var(--font-fig); font-size: 0.75rem; line-height: 1; font-weight: 600; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.ball__full { font-size: 1.75rem; line-height: 1; font-weight: 800; }

/* three numbers side by side */
.three { display: grid; grid-template-columns: repeat(3, 1fr); }
.three__c { display: flex; flex-direction: column; align-items: center; gap: 1px; min-width: 0; }
.three__c + .three__c { box-shadow: inset 0.5px 0 0 var(--rule-strong); }
.three dt { font-size: 0.8125rem; line-height: 1.4; color: var(--ink-2); }
.three dd { display: flex; align-items: baseline; gap: 3px; }
.three b { font-size: 1.5rem; line-height: 1.2; font-weight: 700; }
.three small { font-size: 0.8125rem; color: var(--ink-2); }

.fin__part { display: flex; flex-direction: column; gap: 2px; }
.fin__k { font-size: 0.8125rem; font-weight: 600; line-height: 1.4; color: var(--ink-2); padding-left: 2px; }
.got { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 14px; padding-left: 2px; }
.got__w { font-family: var(--font-word); font-size: 1.0625rem; line-height: 1.5; font-weight: 700; color: var(--jade); }
.got__more { font-size: 0.8125rem; color: var(--ink-2); }

/* a word, its meaning, its sound; the row opens its card */
.again__row { display: flex; align-items: center; gap: var(--sp-2); }
.again__row + .again__row { box-shadow: inset 0 0.5px 0 var(--rule); }
.again__btn { flex: 1; min-width: 0; min-height: 44px; display: flex; align-items: baseline; gap: 12px; padding: 0 2px; text-align: left; }
.again__btn:active { opacity: 0.6; }
.again__en { font-family: var(--font-word); font-size: 1.0625rem; line-height: 44px; font-weight: 700; }
.again__zh { flex: 1; min-width: 0; font-size: 0.9375rem; color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* a short screen: the same page, a little closer together */
@media (max-height: 700px) {
  .fin { gap: 9px; padding: 10px 18px 13px; }
  .fin__go { --h: 48px; min-height: 48px; }
  .three b { font-size: 1.3rem; }
  .got__w { line-height: 1.35; }
}
</style>
