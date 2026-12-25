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
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * v7.4 — 每週一歌: not a station of the day, something to look forward to on the home screen. One song a week
 * (data/songs.js): what it is about, a plain link to the official video, the everyday sayings in it, what to
 * listen for, three questions; the words themselves only when the song is in the public domain — spoken
 * from our recordings, not sung.
 *
 * v9: the sayings are one list that can be taken in at a glance before the song is played; a tap on one opens when
 * it is said and an example.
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
/** which sayings are open */
const said = ref(new Set())
function unfold (k) { const s = new Set(said.value); s.has(k) ? s.delete(k) : s.add(k); said.value = s }
watch(() => song.value?.id, () => { picked.value = []; said.value = new Set(); stopSpeaking(); if (typeof window !== 'undefined') window.scrollTo(0, 0) })

// opened from the home page, from 課本目錄, or from another song
const goBack = () => (window.history.state?.back ? router.back() : router.push('/'))
function open (s) { router.push(s === thisWeek.value ? '/song' : `/song?id=${s.id}`) }
onUnmounted(() => stopSpeaking())
</script>

<template>
  <div class="view">
    <SessionHeader :title="song === thisWeek ? '本週一歌' : '之前的歌'" :exit-action="goBack" />

    <main v-if="song" class="shell song">
      <section class="sg card">
        <h1 class="sg__title">{{ song.title }}</h1>
        <p class="sg__by">{{ song.artist }}<span v-if="song.year" class="sg__year num">{{ song.year }}</span></p>
        <a class="btn btn--primary btn--block sg__go zh" :href="song.link.url" target="_blank" rel="noopener noreferrer">
          到 YouTube 看官方影片
          <UiIcon name="external" tight />
        </a>
        <p v-if="!song.public_domain" class="sg__fine zh">歌詞的版權屬於原作者，這裡不放。</p>
      </section>

      <p class="sg__intro zh">{{ song.intro_zh }}</p>

      <h2 class="sec zh">歌裡的日常說法</h2>
      <ul class="says card">
        <li v-for="(p, k) in song.phrases" :key="p.en" class="say">
          <div class="say__row">
            <AudioButton :text="p.en" voice="normal" size="sm" />
            <button class="say__b" :aria-expanded="said.has(k)" @click="unfold(k)">
              <span class="say__t"><span class="say__en">{{ p.en }}</span><span class="say__zh zh">{{ p.zh }}</span></span>
              <UiIcon name="chevD" tight class="say__a" :class="{ 'is-up': said.has(k) }" />
            </button>
          </div>
          <div v-if="said.has(k)" class="say__more">
            <p class="say__use zh">{{ p.use_zh }}</p>
            <div class="say__ex">
              <AudioButton :text="p.ex" voice="normal" size="sm" />
              <p><span class="say__exen">{{ p.ex }}</span><span class="say__exzh zh">{{ p.ex_zh }}</span></p>
            </div>
          </div>
        </li>
      </ul>

      <h2 class="sec zh">聽的時候注意</h2>
      <ul class="tips card">
        <li v-for="(t, k) in song.listening_zh" :key="k" class="zh">{{ t }}</li>
      </ul>

      <template v-if="song.public_domain && song.lyrics?.length">
        <h2 class="sec zh">歌詞<span class="sec__s">這裡是唸的，不是唱的</span></h2>
        <ol class="lyr card">
          <li v-for="(l, k) in song.lyrics" :key="k" class="lyr__l">
            <AudioButton :text="l" voice="normal" size="sm" />
            <p><span class="lyr__en">{{ l }}</span><span class="lyr__zh zh">{{ song.lyrics_zh?.[k] }}</span></p>
          </li>
        </ol>
        <p v-if="song.lyrics_note_zh" class="hint zh">{{ song.lyrics_note_zh }}</p>
      </template>

      <h2 class="sec zh">考考自己<span v-if="done && !answered" class="sec__s">上次答對 {{ done.quiz }}/{{ song.quiz.length }}</span></h2>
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
      <p v-if="answered === song.quiz.length" class="sq__done zh" role="status">答對 {{ right }}/{{ song.quiz.length }}。<template v-if="song === thisWeek && more">下週換下一首。</template></p>

      <template v-if="others.length">
        <h2 class="sec zh">{{ song === thisWeek ? '之前的歌' : '其他的歌' }}</h2>
        <ul class="list card">
          <li v-for="s in others" :key="s.id">
            <button class="row-btn" @click="open(s)">
              <span class="row-btn__b"><span class="row-btn__t">{{ s.title }}</span>
                <span class="row-btn__s zh">{{ s === thisWeek ? '本週的歌' : s.artist }}<template v-if="log[s.id]">，答對 {{ log[s.id].quiz }}/{{ s.quiz.length }}</template></span></span>
              <UiIcon name="chevR" tight class="row-btn__a" />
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
.sec__s { margin-left: 10px; font-size: 0.8125rem; font-weight: 400; color: var(--ink-2); }
.hint { font-size: 0.8125rem; color: var(--ink-2); line-height: 1.6; }

.sg { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: var(--sp-5) var(--sp-5) var(--sp-4); text-align: center; }
.sg__title { font-family: var(--font-word); font-size: var(--step-3); font-weight: 700; line-height: 1.2; text-wrap: balance; }
.sg__by { font-size: var(--step-0); color: var(--ink-2); }
.sg__year { margin-left: 10px; font-size: 0.875rem; }
.sg__go { margin-top: var(--sp-3); }
.sg__fine { font-size: 0.8125rem; color: var(--ink-2); line-height: 1.6; margin-top: 4px; }
.sg__intro { font-size: 0.9375rem; color: var(--ink-2); line-height: 1.8; padding: 0 4px; text-wrap: pretty; }

/* a list of what will be heard; one tapped tells when it is said */
.says, .lyr, .list { padding: 4px 18px 4px 10px; }
.says::after, .lyr::after, .list::after { content: none; }
.say + .say, .lyr__l + .lyr__l, .list li + li { box-shadow: inset 0 0.5px 0 var(--rule); }
.say__row { display: flex; align-items: center; gap: 10px; }
.say__b { flex: 1; min-width: 0; min-height: 62px; display: flex; align-items: center; gap: 12px; padding: 9px 0; text-align: left; }
.say__t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.say__en { font-family: var(--font-word); font-size: 1.1875rem; font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; }
.say__zh { font-size: 0.875rem; line-height: 1.5; color: var(--ink-2); text-wrap: pretty; }
.say__a { flex-shrink: 0; color: var(--ink-3); transition: transform 0.2s; }
.say__a.is-up { transform: rotate(180deg); }
.say__more { display: flex; flex-direction: column; gap: 8px; padding: 0 0 14px; }
.say__use { padding-left: 40px; font-size: 0.9375rem; line-height: 1.7; }
.say__ex { display: flex; align-items: flex-start; gap: 10px; }
.say__exen { display: block; font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; }
.say__exzh { display: block; font-size: 0.875rem; line-height: 1.5; color: var(--ink-2); }

.tips { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-4) var(--sp-5); }
.tips li { position: relative; padding-left: 16px; font-size: 0.9375rem; line-height: 1.7; text-wrap: pretty; }
.tips li::before { content: ''; position: absolute; left: 0; top: 0.72em; width: 6px; height: 6px; border-radius: 50%; background: var(--gold); }

.lyr__l { display: flex; align-items: center; gap: 10px; padding: 8px 0; }
.lyr__en { display: block; font-family: var(--font-word); font-size: var(--step-0); line-height: 1.4; }
.lyr__zh { display: block; font-size: 0.875rem; color: var(--ink-2); line-height: 1.5; }

.sq { display: flex; flex-direction: column; gap: var(--sp-2); }
.sq + .sq { margin-top: var(--sp-2); }
.qcard { padding: var(--sp-4); text-align: center; }
.qcard__q { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.5; text-wrap: balance; }
.qcard__zh { font-size: 0.875rem; color: var(--ink-2); margin-top: 4px; text-wrap: balance; }
.qopts { display: flex; flex-direction: column; gap: var(--sp-2); }
.qopt { min-height: 50px; padding: var(--sp-2) var(--sp-4); text-align: left; font-family: var(--font-word); font-size: var(--step-0); line-height: 1.45; }
.sq__why { font-size: 0.9375rem; line-height: 1.7; padding: 0 4px; text-wrap: pretty; }
.sq__done { font-size: var(--step-0); font-weight: 700; color: var(--jade); text-align: center; }

.list { padding: 2px 18px; }
.row-btn { width: 100%; min-height: 60px; display: flex; align-items: center; gap: var(--sp-3); padding: 8px 0; text-align: left; }
.row-btn__b { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.row-btn__t { font-family: var(--font-word); font-size: var(--step-0); font-weight: 700; line-height: 1.4; }
.row-btn__s { font-size: 0.8125rem; line-height: 1.45; color: var(--ink-2); }
.row-btn__a { flex-shrink: 0; color: var(--ink-3); }
</style>
