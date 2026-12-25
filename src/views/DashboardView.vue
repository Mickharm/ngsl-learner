<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import { scoped } from '@/lib/userScope'
import { songOfWeek } from '@/lib/series'
import { PAPER_MINUTES } from '@/lib/minutes'
import { notePreview, periodLabel } from '@/lib/coachNote'
import { useSceneGround } from '@/lib/chrome'
import { NEWS, newsDue } from '@/lib/news'
import PixelIcon from '@/components/ui/PixelIcon.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import Bowl from '@/components/ui/Bowl.vue'
import NewsCard from '@/components/NewsCard.vue'
import SONGS from '@/data/songs'

/**
 * 今天 — the first screen: where the round stands, what comes next, how long that takes.
 *
 * One screen without scrolling (v9): the scenery, the card with the only black button, the five stations under it.
 * The scenery takes what the other two leave free, so there are no words on it: the date is the card's first line,
 * and that this is 今天 the tab says. The ball of matcha is the round (lib/round.js): it fills with points, and when
 * it is full the card offers the paper, which waits as long as the learner likes. The card says one thing in large
 * letters and one line under it, in every state; what comes next is on the button, once. The minutes are each
 * station's own: nobody who opens the app late in the evening is shown a sum of twenty.
 *
 * Nothing here says what was not done: no streak, no row of days, no red (the owner: 沒有壓力).
 */
const auth = useAuth()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const router = useRouter()

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']
// on the store's clock, so a dashboard left open overnight shows today's date
const clock = computed(() => new Date(progress.now))
const dateLine = computed(() => `${clock.value.getMonth() + 1} 月 ${clock.value.getDate()} 日　星期${WEEKDAY[clock.value.getDay()]}`)
const late = computed(() => clock.value.getHours() >= 21 || clock.value.getHours() < 4)

// (dayKnown: the server has been asked — an empty deck may also be a device that could not read it, stores/session.js markBooted)
const needsPlacement = computed(() =>
  progress.loaded && progress.dayKnown && progress.stats.seen === 0 && !localStorage.getItem(scoped('ngsl.placed', auth.userId))
)
const needsKey = computed(() => progress.loaded && !settings.hasGeminiKey)

/**
 * v7.0.5: the day is only a day once the learner's data is in. Before that
 * the review looked empty, 新單字 showed as the station on now, and a quick
 * tap on 開始 opened it — with words picked from an empty deck.
 */
const ready = computed(() => session.ready)
const next = computed(() => session.nextStation)
const round = computed(() => session.round)
/** The card offers the paper: the round is full and it was not put off — or one has been begun. */
const offerPaper = computed(() => (round.value.ready && !round.value.later) || !!round.value.open)
/** Some of the paper has been written. (Opened and left before the first answer, it is a paper that is ready.) */
const written = computed(() => round.value.open?.done || 0)
const paperMinutes = computed(() => Math.max(1, Math.round(PAPER_MINUTES * (1 - written.value / (round.value.open?.total || 1)))))
/** Nothing left today, and nothing waiting: the scenery stands open to its full height again. */
const rest = computed(() => ready.value && session.allDone && !offerPaper.value)

/**
 * 「這次改了什麼」, once, to those who knew the app before v9 (lib/news.js). Only when the server's settings have
 * been read: it may have been read on another device. While it is there the card does not greet as well.
 */
const news = computed(() => ready.value && settings.synced && newsDue({ seen: settings.state.news, rounds: settings.state.rounds, cards: progress.cards.values() }))
const newsRead = () => settings.set({ news: NEWS })

/** The card's words: large, and one line under it. */
const card = computed(() => {
  const r = round.value
  if (session.noData) return { t: '連不上網路', m: ['這台裝置上還沒有你的進度，要連線才看得到。'] }
  if (!ready.value) return { t: '準備中', m: ['正在載入你的進度，一下子就好。'] }
  if (written.value) return { t: `寫到第 ${written.value} 題`, m: ['考卷幫你留著，接著寫就好。'] }
  if (offerPaper.value) return { t: '考卷準備好了', m: [`第 ${r.n} 輪練過的，`, '看看留住多少。'] }
  if (session.allDone) return { t: '今天練完了', m: [`今天 +${session.pointsToday} 分${r.ready ? '' : '，'}`, r.ready ? '' : `再 ${r.left} 分就滿了`] }
  if (session.welcomeBack && !session.pointsToday && !news.value) return { t: '歡迎回來。', m: ['今天和平常一樣，不用補。'] }
  // the first round says what the number is; from the second on it is known
  if (r.n === 1 && !r.ready) return { t: '第 1 輪', m: ['答對一題 1 分，', `滿 ${r.goal} 分有一張考卷`] }
  if (r.ready) return { t: `第 ${r.n} 輪`, m: ['這一輪滿了'] }
  // the day of a paper: that was enough (the stations stay open)
  if (r.last?.day === progress.dayKey) return { t: `第 ${r.n} 輪`, m: ['今天這樣就夠了，', '想練再練'] }
  if (late.value && !session.completedCount) return { t: `第 ${r.n} 輪`, m: ['晚了，挑一站做就好'] }
  return { t: `第 ${r.n} 輪`, m: [`再 ${r.left} 分就滿了`] }
})

/** 「文法　冠詞：a / an / the / 不加」 in two parts: where both do not fit on the line, the kind steps back and the title stays whole. */
const namesOf = s => {
  if (s.state === 'empty') return ['今天沒有']
  const cut = s.title.indexOf('　')
  return cut < 0 ? [s.title] : [s.title.slice(0, cut), s.title.slice(cut + 1)]
}
/** A station can be opened whenever it has something: also a lesson done, once more. Not words that are all answered. */
const opens = s => ready.value && s.state !== 'empty' && !(s.state === 'done' && ['review', 'learn'].includes(s.key))
function go (s) { if (s && opens(s)) router.push(s.route) }
function openPaper () { if (ready.value) router.push('/exam') }
/** Mistakes of today's paper that have not been gone through yet: one quiet line, today only. */
const toFix = computed(() => (session.paperDone?.done.row.day === progress.dayKey ? session.paperDone.left : 0))
const reload = () => location.reload()
function moreReview () { if (ready.value && session.addReview()) router.push('/review') }

// v8: the lesson icon set, by meaning (components/ui/PixelIcon.vue)
const ICON = { review: 'cards', learn: 'sprout', listen: 'headphones', grammar: 'brush', spelling: 'notebook', essentials: 'book', parts: 'puzzle', series: 'tv', story: 'picturebook', talk: 'talk' }

/** v7.4: the song of the week (views/SongView.vue). */
const song = computed(() => songOfWeek(SONGS, progress.dayKey || todayKey()))

/**
 * v7.5: 本期觀察 — the coach's note for the period: its title and first lines, the whole of it one tap
 * away (views/CoachView.vue). Read once a day and kept with the day (session.loadCoachNote): a look at
 * this screen asks only while today has not been read, and so does coming back online. No note, no
 * table yet, offline: no card, and never an error.
 */
const coach = computed(() => session.coachNote)
const coachPreview = computed(() => notePreview(coach.value?.body))
const lookForNote = () => { session.loadCoachNote() }
watch(() => [auth.userId, progress.dayKey], lookForNote, { immediate: true })

// the scenery stands on the first card's edge, wherever that is
const sky = ref(null)
useSceneGround(sky)

onMounted(() => {
  session.rollIfNewDay()
  window.addEventListener('online', lookForNote)
})
// a learner with an empty deck and no placement yet: decided once the deck has
// loaded (on mount it usually has not, and the check never ran again)
watch(needsPlacement, v => { if (v) router.replace('/setup') }, { immediate: true })
onUnmounted(() => window.removeEventListener('online', lookForNote))
</script>

<template>
  <main class="shell home" data-screen="home">
    <!-- ============ what is seen without scrolling ============ -->
    <div class="first" :class="{ 'first--rest': rest, 'first--news': news }">
      <!-- the scenery shows through here; no words on it -->
      <h1 ref="sky" class="sky"><span class="sky__t">今天</span></h1>

      <NewsCard v-if="news" class="card first__news" button @done="newsRead" />

      <!-- ============ the round, and one button ============ -->
      <section class="now" :class="{ 'now--done': rest }" :data-round="round.n" :data-points="round.points">
        <div class="now__row">
          <!-- (inline blocks: read out, and by the robot, the greeting is one sentence after the other) -->
          <div class="now__text zh">
            <p class="now__d">{{ dateLine }}</p>
            <h2 class="now__t">{{ card.t }}</h2><p class="now__m"><span v-for="(m, i) in card.m" :key="i">{{ m }}</span></p>
          </div>
          <Bowl :level="ready ? Math.min(1, round.points / round.goal) : 0" :size="84">
            <b v-if="ready && round.ready" class="bowl__full zh">滿</b>
            <template v-else-if="ready"><b class="fig bowl__n">{{ round.points }}</b><small class="bowl__s">/ {{ round.goal }}</small></template>
          </Bowl>
        </div>

        <button v-if="session.noData" class="btn btn--primary btn--block zh" @click="reload">再試一次</button>
        <button v-else-if="!ready" class="btn btn--primary btn--block now__go zh" disabled><span>載入中…</span></button>
        <template v-else-if="offerPaper">
          <button class="btn btn--primary btn--block now__go zh" data-act="exam" @click="openPaper">
            <span>{{ written ? '接著寫' : '開始考試' }}</span><span class="now__min">約 {{ paperMinutes }} 分鐘</span>
          </button>
          <button v-if="!round.open" class="now__quiet zh" data-act="exam-later" @click="session.putOffPaper()">今天先照常練習</button>
        </template>
        <button v-else-if="session.allDone && session.reviewMore.length" class="now__quiet zh" data-act="again" @click="moreReview">再複習一組</button>
        <button v-else-if="!session.allDone" class="btn btn--primary btn--block now__go zh" data-act="start" @click="go(next)">
          <span>{{ next.state === 'part' ? '繼續' : '開始' }}：{{ next.label }}</span><span class="now__min">約 {{ next.minutes }} 分鐘</span>
        </button>
        <button v-if="ready && !offerPaper && round.ready" class="now__quiet zh" data-act="exam" @click="openPaper">考卷隨時可以寫</button>
        <button v-else-if="ready && !offerPaper && toFix" class="now__quiet zh" data-act="fix" @click="openPaper">訂正還有 {{ toFix }} 題</button>
      </section>

      <!-- ============ the five stations, in any order ============ -->
      <section class="quest" aria-label="今天的五站">
        <ol class="steps">
          <li
            v-for="s in session.stations" :key="s.key" class="step"
            :class="{ 'step--done': s.state === 'done', 'step--current': ready && s.key === next?.key, 'step--empty': s.state === 'empty' }"
            :data-station="s.key" :data-state="s.state" :data-type="s.type"
          >
            <button class="step__btn" :disabled="!opens(s)" @click="go(s)">
              <span class="step__n" aria-hidden="true"><PixelIcon :name="ICON[s.type || s.key]" /></span>
              <span class="step__body">
                <span class="step__label zh">{{ s.label }}</span>
                <span class="step__meta zh"><span v-for="(t, i) in namesOf(s)" :key="i" class="step__what">{{ t }}</span></span>
              </span>
              <span class="step__end">
                <span v-if="s.state === 'done'" class="step__circle" role="img" aria-label="完成" />
                <span v-else-if="s.state === 'part' && s.part" class="step__min zh"><span class="num">{{ s.part.done }}/{{ s.part.total }}</span>{{ s.key === 'review' ? ' 組' : '' }}</span>
                <span v-else-if="s.state !== 'empty'" class="step__min zh"><span class="num">{{ s.minutes }}</span> 分鐘</span>
              </span>
            </button>
          </li>
        </ol>
        <button v-if="ready && session.pointsToday" class="quest__end zh" data-act="finish-day" @click="router.push('/done')">{{ session.allDone ? '今天練了什麼' : '今天到這裡' }}</button>
      </section>
    </div>

    <!-- v7.5: 本期觀察, the coach's note for the period (no note, no table yet, offline: no card) -->
    <section v-if="coach" class="coach" aria-label="本期觀察">
      <RouterLink to="/coach" class="coach__card card">
        <span class="coach__k zh">本期觀察<span class="coach__date">{{ periodLabel(coach.period) }}</span></span>
        <span class="coach__t zh">{{ coach.title }}</span>
        <span class="coach__p zh">{{ coachPreview }}</span>
        <span class="coach__more zh">看全部</span>
      </RouterLink>
    </section>

    <!-- something to look forward to, not something to do -->
    <section class="play" aria-label="想多玩一點">
      <RouterLink v-if="song" to="/song" class="more songcard zh">
        <PixelIcon name="radio" />
        <span class="more__body"><span class="more__k">本週一歌</span><span class="more__t">{{ song.title }}</span></span>
      </RouterLink>
      <RouterLink to="/games" class="more zh">
        <PixelIcon name="kendama" />
        <span class="more__body"><span class="more__k">遊戲</span><span class="more__t more__t--zh">一局一兩分鐘</span></span>
      </RouterLink>
    </section>

    <p v-if="ready && session.monthDays" class="month zh">這個月練了 <span class="num">{{ session.monthDays }}</span> 天</p>
    <!-- nothing of the day needs it (主題對話 has its written lines): said once, at the end, not above the day -->
    <RouterLink v-if="needsKey" to="/settings" class="nudge zh">問老師和今日閱讀要先設定 Gemini 金鑰<UiIcon name="chevR" tight /></RouterLink>
  </main>
</template>

<style scoped>
/* the strip at the bottom that belongs to the characters and the tab bar (PixelScene .px__dock) */
.home {
  --strip: calc(161px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; gap: var(--sp-5); padding-top: env(safe-area-inset-top);
}
/* scenery, card and stations fill the screen down to that strip */
.first { display: flex; flex-direction: column; gap: 10px; min-height: calc(100dvh - env(safe-area-inset-top) - var(--strip) - 8px); }
/* what the card and the stations leave free — never less than the temple, the pagoda and the deer need,
   never more than the picture has */
.sky { flex: 1 0 126px; max-height: 318px; margin-bottom: -10px; }
/* a short screen (375×667): the five rows come first, all of them above the characters. The scenery gives its room */
@media (max-height: 700px) { .sky { flex-basis: 84px; } }
.sky__t { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.first--news .sky { flex-basis: 104px; }
/* the day is done: the whole picture */
.first--rest .sky { flex-basis: calc(318px + clamp(-60px, (100dvh - 844px) / 2, 0px)); }

.first__news { padding: 14px 18px 14px; }
/* a short screen, with the news above the round's card: that card leaves out the line the news says anyway, and
   its button stands in the open, not half in the characters' fog */
@media (max-height: 700px) {
  .first--news .sky { flex-basis: 92px; }
  .first--news .now__m { display: none; }
  .first__news { padding: 11px 18px 12px; }
}

/* ---- the round ---- */
.now { display: flex; flex-direction: column; gap: 8px; padding: 12px 18px 16px; border-radius: var(--radius-xl); }
.now__row { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); }
.now__text { min-width: 0; padding-left: 2px; }
.now__d { font-size: 0.8125rem; font-weight: 600; line-height: 1.4; color: var(--ink-2); }
.now__t { display: inline-block; width: 100%; font-size: 1.75rem; font-weight: 800; letter-spacing: -0.015em; line-height: 1.2; }
.now__m { display: inline-block; width: 100%; font-size: 0.9375rem; color: var(--ink-2); line-height: 1.45; margin-top: 2px; }
/* a line breaks between its clauses, not inside one */
.now__m span { display: inline-block; }
.now .btn { --h: 52px; font-size: 1.1875rem; }
.now__go { justify-content: space-between; padding: 0 22px 0 26px; }
.now__min { font-size: var(--step--1); font-weight: 500; opacity: 0.8; }
.now__quiet { align-self: center; min-height: 44px; margin: -2px 0 -10px; padding: 0 var(--sp-5); font-size: 0.9375rem; font-weight: 600; color: var(--pen); }
.bowl__n { display: block; font-size: 1.375rem; line-height: 1; }
.bowl__s { display: block; margin-top: 4px; font-family: var(--font-fig); font-size: 0.75rem; line-height: 1; font-weight: 600; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.bowl__full { font-size: 1.75rem; line-height: 1; font-weight: 800; }

/* ---- the five stations: one row each, 48 pt ---- */
.quest { border-radius: var(--radius-xl); padding: 3px 0; overflow: hidden; }
/* (the leaf is on the card above; here it would sit on the first row's minutes) */
.quest::after { content: none; }
.step { position: relative; }
.step + .step .step__btn::before, .quest__end::before { content: ''; position: absolute; left: 62px; right: 16px; top: 0; height: 0.5px; background: var(--rule); }
.step__btn { position: relative; width: 100%; min-height: 48px; display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 12px; padding: 4px 18px 4px 16px; text-align: left; transition: background 0.15s; }
.step__btn:active:not(:disabled) { background: var(--surface-2); }
.step__n { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: var(--surface-2); box-shadow: inset 0 1px 2px rgba(58, 46, 38, 0.1); }
.step--current .step__n { background: var(--sun-wash); box-shadow: inset 0 0 0 1.5px var(--sun-edge); }
.step--done .step__n { background: var(--jade-wash); }
.step__body { display: flex; flex-direction: column; min-width: 0; }
.step__label { font-weight: 700; font-size: 1rem; line-height: 1.3; letter-spacing: -0.01em; }
/* one line high, and the last line of it: what has no room beside the title is on the line above, out of sight */
.step__meta { display: flex; flex-wrap: wrap; align-content: flex-end; column-gap: 1em; height: 1.35em; overflow: hidden; font-size: 0.8125rem; color: var(--ink-2); line-height: 1.35; }
.step__what { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.step__end { display: flex; align-items: center; }
.step__min { font-size: var(--step--1); color: var(--ink-2); }
/* v8: what is done gets the teacher's red brush circle (multiply, like ink) */
.step__circle { width: 28px; height: 28px; background: url('@/assets/art/objects/mark-circle.webp') center / 112% 112% no-repeat; mix-blend-mode: multiply; }
.step--done .step__label { color: var(--ink-2); font-weight: 600; }
.step--empty .step__label, .step--empty .step__meta { color: var(--ink-3); }
.step--empty .step__n { opacity: 0.55; }
.quest__end { position: relative; display: block; width: 100%; min-height: 46px; font-size: 0.9375rem; font-weight: 600; color: var(--pen); }
.quest__end::before { left: 16px; }

@media (max-height: 700px) {
  .now { gap: 6px; padding: 9px 18px 13px; }
  .now .btn { --h: 48px; }
  .step__btn { min-height: 44px; padding-top: 2px; padding-bottom: 2px; }
  .step__n { width: 32px; height: 32px; }
}

/* ---- games and the song of the week: quiet, not cards that ask for anything ---- */
.play { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.more { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 11px; min-height: 60px; padding: 9px 12px 9px 14px; border-radius: var(--r-control); background: url('@/assets/art/objects/washi-center.webp') -1px -1px / 96px 96px, #FCF5E7; box-shadow: inset 0 0 0 0.75px rgba(192, 150, 63, 0.7), 0 6px 14px -10px rgba(58, 46, 38, 0.4); transition: transform 0.4s var(--spring); }
.more:active { transform: scale(0.98); }
.more__body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.more__k { font-size: 0.9375rem; font-weight: 700; }
/* a long title takes a second line rather than being cut */
.more__t { font-family: var(--font-word); font-size: 0.8125rem; line-height: 1.4; color: var(--ink-2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.more__t--zh { font-family: var(--font-zh); }

/* ---- v7.5: 本期觀察 — its title and first three lines; the whole card opens it ---- */
.coach__k { display: flex; align-items: baseline; justify-content: space-between; font-size: 0.8125rem; font-weight: 600; color: var(--ink-2); padding-right: 14px; }
.coach__date { font-weight: 500; }
.coach__card { display: flex; flex-direction: column; gap: 6px; padding: var(--sp-4) var(--sp-5); transition: transform 0.4s var(--spring); }
.coach__card:active { transform: scale(0.98); }
.coach__t { font-weight: 700; font-size: var(--step-0); line-height: 1.45; }
.coach__p { font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.coach__more { align-self: flex-end; font-size: var(--step--1); font-weight: 600; color: var(--pen); }

.month { text-align: center; font-size: var(--step--1); color: var(--ink-2); }
.nudge { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; margin-top: calc(var(--sp-3) * -1); font-size: 0.8125rem; color: var(--ink-2); }
</style>
