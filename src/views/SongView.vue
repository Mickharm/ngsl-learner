<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { todayKey } from '@/stores/progress'
import SONGS from '@/data/songs'
import { shuffle } from '@/lib/game'
import { stopSpeaking } from '@/lib/tts'
import { tapsHeld } from '@/lib/tapGuard'
import { songOfWeek, earlierSongs, songOpen, songsKey, readLog, writeLog, answerSlot, withAnswerAt } from '@/lib/series'
import SessionHeader from '@/components/SessionHeader.vue'
import AudioButton from '@/components/AudioButton.vue'
import PhraseCard from '@/components/PhraseCard.vue'

/**
 * v7.4 — 每週一歌: not a period, something to look forward to on the home screen. One song a week (data/
 * songs.js): what it is about, a plain link to the official video, the everyday sayings in it, what to
 * listen for, three questions; the words themselves only when the song is in the public domain — spoken
 * from our recordings, not sung.
 *
 * Nothing is loaded from YouTube here: the link opens the video in a new tab (no embed: an embedded player
 * would load Google's scripts on this page, and on a phone it plays in a small box anyway). For a song that
 * is not in the public domain there are no lyrics and no audio of the song at all.
 *
 * Whether the questions were done is kept on this device, per learner (lib/series.js songsKey).
 */
const auth = useAuth()
const router = useRouter()
const route = useRoute()
const day = todayKey()

const thisWeek = computed(() => songOfWeek(SONGS, day))
/** ?id=m01: an earlier song; one whose week has not come yet is this week's instead */
const song = computed(() => {
  const id = String(route.query.id || '')
  return (id && songOpen(SONGS, id, day) && SONGS.find(s => s.id === id)) || thisWeek.value
})
const earlier = computed(() => earlierSongs(SONGS, day).filter(s => s.id !== song.value?.id))
/** is a song still to come (after the last one, the newest stays: no "next Monday" to promise) */
const more = computed(() => SONGS.some(s => s.week > (thisWeek.value?.week || '')))
const others = computed(() => (song.value === thisWeek.value ? earlier.value : [thisWeek.value, ...earlier.value].filter(Boolean)))

const log = ref(readLog(songsKey(auth.userId)))
const done = computed(() => log.value[song.value?.id] || null)

/* three questions, each answered on the spot (options shuffled with a seed, as the stories do) */
const picked = ref([])
// the right answer in a balanced place (lib/series.js answerSlot): a seeded shuffle alone put all three of one song's answers first
const orders = computed(() => (song.value?.quiz || []).map((q, k) => withAnswerAt(shuffle(q.options.map((_, i) => i), k * 13 + song.value.id.charCodeAt(2) * 7), q.answer, answerSlot(song.value.id.charCodeAt(2) * 11 + song.value.id.charCodeAt(1), k))))
const answered = computed(() => picked.value.filter(p => p != null).length)
const right = computed(() => picked.value.filter((p, k) => p != null && orders.value[k][p] === song.value.quiz[k].answer).length)
function pick (k, i) {
  if (picked.value[k] != null || tapsHeld()) return
  const next = [...picked.value]; next[k] = i
  picked.value = next
  if (answered.value === song.value.quiz.length) {
    log.value = { ...readLog(songsKey(auth.userId)), [song.value.id]: { quiz: right.value, at: day } }
    writeLog(songsKey(auth.userId), log.value)
  }
}
watch(() => song.value?.id, () => { picked.value = []; stopSpeaking(); if (typeof window !== 'undefined') window.scrollTo(0, 0) })

function open (s) { router.push(s === thisWeek.value ? '/song' : `/song?id=${s.id}`) }
onUnmounted(() => stopSpeaking())
</script>

<template>
  <div class="view">
    <SessionHeader title="每週一歌" exit-to="/" />

    <main v-if="song" class="shell song">
      <section class="sg card">
        <p class="sg__k zh">{{ song === thisWeek ? '本週一歌' : '之前的歌' }}</p>
        <h1 class="sg__title">{{ song.title }}</h1>
        <p class="sg__by">{{ song.artist }}<span v-if="song.year" class="sg__year num">{{ song.year }}</span></p>
        <a class="btn btn--primary btn--block sg__go zh" :href="song.link.url" target="_blank" rel="noopener noreferrer">
          到 YouTube 看官方影片
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
        </a>
        <p class="sg__fine zh">{{ song.public_domain ? '這首歌的詞曲已經是公有領域；影片裡的錄音仍有版權，所以用連結。' : '歌詞與錄音的版權屬於原作者，這裡不收錄；連結會開啟 YouTube。' }}</p>
      </section>

      <p class="sg__intro zh">{{ song.intro_zh }}</p>

      <h2 class="sec zh">歌裡的日常說法</h2>
      <PhraseCard v-for="p in song.phrases" :key="p.en" :phrase="p" />

      <h2 class="sec zh">聽的時候注意</h2>
      <ul class="tips card">
        <li v-for="(t, k) in song.listening_zh" :key="k" class="zh">{{ t }}</li>
      </ul>

      <template v-if="song.public_domain && song.lyrics?.length">
        <h2 class="sec zh">歌詞</h2>
        <p class="hint zh">這裡是唸的，不是唱的。</p>
        <ol class="lyr card">
          <li v-for="(l, k) in song.lyrics" :key="k" class="lyr__l">
            <div class="lyr__row">
              <p class="lyr__en">{{ l }}</p>
              <AudioButton :text="l" voice="normal" size="sm" />
            </div>
            <p class="lyr__zh zh">{{ song.lyrics_zh?.[k] }}</p>
          </li>
        </ol>
        <p v-if="song.lyrics_note_zh" class="hint hint--left zh">{{ song.lyrics_note_zh }}</p>
      </template>

      <h2 class="sec zh">考考自己</h2>
      <p v-if="done && !answered" class="hint hint--left zh">上次答對 {{ done.quiz }}/{{ song.quiz.length }}。可以再做一次。</p>
      <section v-for="(q, k) in song.quiz" :key="`${song.id}-${k}`" class="sq">
        <div class="card qcard">
          <p class="qcard__q">{{ q.q }}</p>
          <p class="qcard__zh zh">{{ q.q_zh }}</p>
        </div>
        <div class="qopts">
          <button
            v-for="(oi, j) in orders[k]" :key="oi"
            class="qopt"
            :class="{ 'qopt--right': picked[k] != null && oi === q.answer, 'qopt--wrong': picked[k] === j && oi !== q.answer, 'qopt--mute': picked[k] != null && picked[k] !== j && oi !== q.answer }"
            :disabled="picked[k] != null"
            @click="pick(k, j)"
          >{{ q.options[oi] }}</button>
        </div>
        <p v-if="picked[k] != null" class="sq__why zh">{{ q.explain_zh }}</p>
      </section>
      <p v-if="answered === song.quiz.length" class="sq__done zh" role="status">答對 {{ right }}/{{ song.quiz.length }}。<template v-if="song === thisWeek && more">下個星期一換下一首。</template></p>

      <template v-if="others.length">
        <h2 class="sec zh">{{ song === thisWeek ? '之前的歌' : '其他的歌' }}</h2>
        <ul class="list">
          <li v-for="s in others" :key="s.id">
            <button class="row-btn" @click="open(s)">
              <span class="row-btn__t">{{ s.title }}</span>
              <span class="row-btn__s zh">{{ s === thisWeek ? '本週' : s.artist }}<template v-if="log[s.id]"> · 答對 {{ log[s.id].quiz }}/{{ s.quiz.length }}</template></span>
            </button>
          </li>
        </ul>
      </template>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.song { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.sec { margin-top: var(--sp-2); }
.hint { font-size: var(--step--2); color: var(--ink-3); text-align: center; line-height: 1.6; margin-top: calc(var(--sp-2) * -1); }
.hint--left { text-align: left; margin-top: 0; }

.sg { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: var(--sp-5) var(--sp-5) var(--sp-4); text-align: center; }
.sg__k { font-size: var(--step--1); font-weight: 600; color: var(--ink-3); }
.sg__title { font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; line-height: 1.2; text-wrap: balance; }
.sg__by { font-size: var(--step-0); color: var(--ink-2); }
.sg__year { margin-left: 10px; color: var(--ink-3); font-size: var(--step--1); }
.sg__go { margin-top: var(--sp-3); }
.sg__go svg { width: 18px; height: 18px; }
.sg__fine { font-size: var(--step--2); color: var(--ink-3); line-height: 1.6; margin-top: 4px; max-width: 32ch; }
.sg__intro { font-size: var(--step--1); color: var(--ink-2); line-height: 1.8; padding: 0 4px; }

.tips { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-4) var(--sp-5); }
.tips li { position: relative; padding-left: 16px; font-size: var(--step--1); color: var(--ink-2); line-height: 1.75; }
.tips li::before { content: ''; position: absolute; left: 0; top: 0.72em; width: 6px; height: 6px; border-radius: 50%; background: var(--gold); }

.lyr { display: flex; flex-direction: column; padding: var(--sp-2) var(--sp-4); }
.lyr__l { padding: 10px 0; }
.lyr__l + .lyr__l { border-top: 0.5px solid var(--rule); }
.lyr__row { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); }
.lyr__en { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; min-width: 0; }
.lyr__zh { font-size: var(--step--1); color: var(--ink-2); line-height: 1.5; }

.sq { display: flex; flex-direction: column; gap: var(--sp-2); }
.qcard { padding: var(--sp-4); text-align: center; }
.qcard__q { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; }
.qcard__zh { font-size: var(--step--1); color: var(--ink-3); margin-top: 4px; }
.qopts { display: flex; flex-direction: column; gap: var(--sp-2); }
.qopt { min-height: 50px; padding: var(--sp-2) var(--sp-4); text-align: left; font-family: var(--font-word); font-size: var(--step-0); line-height: 1.45; }
.sq__why { font-size: var(--step--1); color: var(--ink-2); line-height: 1.7; padding: 0 4px; }
.sq__done { font-size: var(--step-0); font-weight: 700; color: var(--jade); text-align: center; }

.list { display: flex; flex-direction: column; gap: var(--sp-2); }
.row-btn { width: 100%; display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-3); padding: 14px var(--sp-4); border-radius: var(--r-control); background: var(--surface); box-shadow: var(--rim); text-align: left; }
.row-btn__t { font-family: var(--font-word); font-size: var(--step-0); font-weight: 600; min-width: 0; }
.row-btn__s { font-size: var(--step--2); color: var(--ink-2); white-space: nowrap; }
</style>
