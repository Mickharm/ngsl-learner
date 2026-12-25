<script setup>
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute, onBeforeRouteUpdate } from 'vue-router'
import SessionHeader from '@/components/SessionHeader.vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import FollowUp from '@/components/ui/FollowUp.vue'
import Cover from '@/components/ui/Cover.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import ClipStage from '@/components/listen/ClipStage.vue'
import ClipWords from '@/components/listen/ClipWords.vue'
import ClipText from '@/components/listen/ClipText.vue'
import PlayGlyph from '@/components/listen/PlayGlyph.vue'
import { useSettings } from '@/stores/settings'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useToast } from '@/stores/toast'
import {
  LEVELS, TOP, VOICE, dayNo, levelOf, sittingShare, soundsOf, peopleOf, sceneOf, lineWith, markWords, isGood, sayingOf,
  dealClips, roomLeft, withResult, withStep
} from '@/lib/listenLadder'
import { loadClips } from '@/lib/listenClips'
import { useClipPlayer } from '@/lib/clipPlayer'
import { speak, prefetch, cancelPrefetch } from '@/lib/tts'
import { hasRecorded } from '@/lib/audioTts'
import { faceOf } from '@/lib/covers'
import { hashSeed, shuffle } from '@/lib/game'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { sfx } from '@/lib/sfx'
import SERIES_INDEX from '@/data/series-index'

/**
 * v9 — 聽力: short conversations, every one taken apart the same way, one thing to a screen. Which ones, what counts
 * as understood, up and down: lib/listenLadder.js.
 *
 *   hear     先聽一遍        where, and who; the way on opens when it has been played to its end
 *   topic    在講什麼？      one of three, in Chinese
 *   words    聽到哪些字？    three or four that were said, among six or seven
 *   detail   帶著問題再聽    the question, then the conversation once more, then three answers
 *   text     看對白          from four lines on a word or two to fill in; then all of it, to read and hear line by line
 *
 * Somebody who follows two words out of ten should get the first question right, be told so, and want the next one.
 *
 * /listen?phase=1  today's station. Its clips are fixed when it opens and kept with the day, with everything answered
 *                  so far (session.keep: `sit` below): a reload shows the same screen. Its points are the day's.
 * /listen          practice, one after another, ?lv=1–3 at a level chosen by hand (課程); also 再聽一段 at the end of
 *                  the station. It counts for the level and for what has been heard; no points, and nothing is kept.
 *
 * A clip is behind the learner with its last answer. One that cannot be heard is passed over and leaves no trace.
 */
const settings = useSettings()
const progress = useProgress()
const session = useSession()
const toast = useToast()
const router = useRouter()
const route = useRoute()

const STEPS = ['hear', 'topic', 'words', 'detail', 'text']
const NAMES = { hear: '先聽一遍', words: '聽到哪些字？', detail: '帶著問題再聽', text: '看對白' }     // topic: the question itself
/** The day this was opened on: a station finished after midnight is not the new day's. */
const startedOn = todayKey()
const today = dayNo(startedOn)

/* ================ the sitting ================ */

const clips = shallowRef([])
const clipOf = id => clips.value.find(c => c.id === id) || null
/**
 * lv: the level it began on · picks: [{ id, q: which of the two detail questions }] · at · cur: the clip on the screen,
 * see blank(); null when all are done · done: what came of each, see finishClip()
 */
const sit = ref(null)
const station = ref(false)
const broken = ref(false)       // the texts could not be loaded
let dayEnd = null               // the finished station, while practice goes on after it
let chosen = 0                  // ?lv=
let gone = false
let opening = 0

/** topic, detail: the option taken · picked: words · heard, again: played to its end in the first and in the fourth step · gap: the one asked · gaps: the words taken for them · slow: how often it was asked for slowly */
const blank = () => ({ step: 'hear', heard: false, topic: null, picked: [], checked: false, again: false, detail: null, gap: 0, gaps: [], plays: 0 })
const cur = computed(() => sit.value?.cur || null)
const pick = computed(() => (cur.value ? sit.value.picks[sit.value.at] : null))
const clip = computed(() => (pick.value ? clipOf(pick.value.id) : null))
const step = computed(() => (!sit.value ? 'load' : cur.value ? cur.value.step : 'end'))
const isLast = computed(() => sit.value.at + 1 >= sit.value.picks.length)

function save () { if (station.value) session.keep('listen', sit.value, startedOn) }

async function open (query = route.query) {
  const me = ++opening
  broken.value = station.value = false
  sit.value = dayEnd = null
  chosen = Number(query.lv) || 0
  const phase = query.phase === '1'
  const kept = phase ? session.kept('listen') : null
  const { listen, watched } = session.listenDeal()
  const list = await loadClips({ lv: Math.max(levelOf(listen), chosen, kept?.lv || 0), watched }).catch(() => null)
  if (gone || me !== opening) return
  if (!list) { broken.value = true; return }
  clips.value = list
  if (!phase || (!kept?.picks && session.isDone('listen'))) return more()
  station.value = true
  const deal = session.listenDeal()
  // (what was done of it on another device is not asked again)
  sit.value = kept?.picks ? kept : { lv: levelOf(deal.listen), picks: dealClips({ ...deal, clips: list, room: 1 - sittingShare(deal.listen, today) }), at: 0, cur: blank(), done: [] }
  settle()
  ahead()
}

/** Practice: one clip, then another. Not one that the station of the day still has to ask about. */
const met = new Set()
function more () {
  const deal = session.listenDeal()
  const kept = session.kept('listen')
  const skip = [...deal.skip, ...met, ...(kept?.picks || []).slice(kept?.at || 0).map(p => p.id)]
  station.value = false
  sit.value = { lv: levelOf(deal.listen), picks: dealClips({ ...deal, clips: clips.value, lv: chosen || levelOf(deal.listen), skip, room: 0.3 }), at: 0, cur: blank(), done: [] }
  if (pick.value) met.add(pick.value.id)
  settle()
  ahead()
}
/** A clip whose text is not there (taken out of the data, a chunk that did not load) is not waited for; and after the last one the station is done. */
function settle () {
  const s = sit.value
  while (s.cur && s.at < s.picks.length && !clipOf(s.picks[s.at].id)) s.picks.splice(s.at, 1)
  if (s.cur && s.at >= s.picks.length) s.cur = null
  if (station.value && s.done.length) {
    session.setPart('listen', { done: s.done.length, total: s.picks.length }, startedOn)
    if (!s.cur) session.markDone('listen', startedOn)
  }
  save()
}
/** Every line that is still to come is fetched now. */
function ahead () {
  const s = sit.value
  prefetch(s.picks.slice(s.at).flatMap(p => soundsOf(clipOf(p.id))), { urgent: true, recordedOnly: true })
}

/* ================ the sound ================ */

const how = () => ({ rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
const player = useClipPlayer(clip, how)
const { at: playing, state: sound, speaking, silent } = player
const busy = computed(() => sound.value === 'play' || sound.value === 'load')
/** The line being said, wherever it was asked for. */
const lineOn = computed(() => (speaking.value ? playing.value : -1))
let awake = false       // something has sounded since the page was opened: from then on a sound may start by itself
watch(player.sounded, on => { if (on) awake = true })
const mayStart = () => awake && settings.state.autoPlayAudio

watch(player.ends, n => {
  const c = cur.value
  if (!n || !c || c.step === 'text') return
  c.plays++
  if (c.step === 'hear') c.heard = true
  if (c.step === 'detail') c.again = true
  save()
})

let timer = null
/** By itself, a moment after an answer. */
function later (fn, ms = 900) {
  clearTimeout(timer)
  timer = setTimeout(() => { if (mayStart()) fn() }, ms)
}
function hush () { clearTimeout(timer); player.stop() }

/** Once more, slowly: after it has been heard as people speak, not instead of that. */
function slower () { if (tapsHeld()) return; clearTimeout(timer); cur.value.slow = (cur.value.slow || 0) + 1; save(); player.slowly() }

const cue = computed(() => {
  if (step.value === 'hear' && !cur.value.heard) return '按一下，開始聽'
  return step.value === 'detail' && !cur.value.again ? '看好問題，再按播放' : '再聽一次'
})

/* ================ step by step ================ */

const q = computed(() => clip.value?.details[pick.value.q] || clip.value?.details[0])
const marks = computed(() => (cur.value && clip.value ? markWords(clip.value, cur.value.picked) : { found: [], missed: [], wrong: [], ok: false }))
const topicOk = computed(() => cur.value?.topic === clip.value?.topic.answer)
const detailOk = computed(() => cur.value?.detail === q.value?.answer)
/** How an option looks once one is taken. */
const optClass = (i, took, answer) => (took == null ? '' : i === answer ? 'opt--right' : i === took ? 'opt--wrong' : 'opt--mute')

/** (No look at the tap guard here: an answer sheet holds the taps itself before it says that it goes on.) */
function go (name) {
  hush()
  holdTaps()
  if (name === 'detail') player.reset()      // the question first: this listening counts anew
  cur.value.step = name
  save()
  scrollTo(0, 0)
  if (name === 'text') later(sayGap, 700)
}
function point (ok) {
  sfx(ok ? 'good' : 'soft')
  if (station.value) session.addRight(ok ? 1 : 0, 1)
}

function chooseTopic (i) {
  if (cur.value.topic != null || tapsHeld()) return
  hush()
  cur.value.topic = i
  point(topicOk.value)
  save()
  // now that it is known what this is about: the moment to hear it once more
  if (!topicOk.value) later(player.again)
}

function tapWord (w) {
  const c = cur.value
  if (tapsHeld()) return
  if (c.checked) return sayWord(w)
  c.picked = c.picked.includes(w) ? c.picked.filter(x => x !== w) : [...c.picked, w]
  save()
}
/** A word that was said plays its line; one that was not, itself, if there is a recording of it. */
function sayWord (w) {
  const i = lineWith(clip.value, w)
  hush()
  if (i >= 0) player.line(i)
  else if (hasRecorded(w)) speak(w, how())
}
function check () {
  if (cur.value.checked || tapsHeld()) return
  hush()
  holdTaps()        // the way on stands where this button was
  cur.value.checked = true
  point(marks.value.ok)
  save()
  if (marks.value.missed.length) later(() => player.line(lineWith(clip.value, marks.value.missed[0])))
}
const wordsNote = computed(() => {
  const { found, missed, wrong } = marks.value
  if (!missed.length) return wrong.length ? '劃掉的字，這一段沒有說。' : '有說的字，你全聽到了。'
  return `${found.length ? '' : '沒關係。'}點一下「有說」的字，聽它在哪裡。`
})

function chooseDetail (i) {
  if (cur.value.detail != null || !cur.value.again || tapsHeld()) return
  hush()
  cur.value.detail = i
  point(detailOk.value)
  if (!gaps.value.length) finishClip()
  save()
}
/** The line that says so, shown and played. */
function proof (i, cause) {
  const l = clip.value.lines[i]
  const said = sayingOf(l)
  return { reason: said.reason, follow: { cause, ref: `clip:${clip.value.id}`, src: 'clip', q: null, evidence: { en: l.en, zh: said.zh, voice: VOICE[l.who] } } }
}

/* ---------------- the words to fill in ---------------- */

const gaps = computed(() => [...(clip.value?.gaps || [])].sort((a, b) => a.line - b.line))
const won = ref(-1)             // the gap just filled in stays on the screen for a moment
const gapAt = computed(() => (won.value >= 0 ? won.value : cur.value?.gap ?? 0))
const gap = computed(() => (step.value === 'text' ? gaps.value[gapAt.value] || null : null))
const gapWords = computed(() => (gap.value ? shuffle([gap.value.word, ...gap.value.wrong], hashSeed(`${clip.value.id}|${today}|${gapAt.value}`)) : []))
/** The word taken for it; undefined until then. */
const gapSaid = computed(() => cur.value?.gaps[gapAt.value])
const gapMissed = computed(() => !!gap.value && gapSaid.value != null && gapSaid.value !== gap.value.word)
const gapList = computed(() => gaps.value.map((g, i) => ({
  line: g.line, word: g.word, wide: [g.word, ...g.wrong].reduce((a, b) => (b.length > a.length ? b : a)),
  state: cur.value.gaps[i] != null ? 'done' : i === gapAt.value ? 'now' : 'todo'
})))
let wonTimer = null

function chooseGap (w) {
  const c = cur.value
  if (gapSaid.value != null || tapsHeld()) return
  hush()
  const ok = w === gap.value.word
  c.gaps.push(w)
  point(ok)
  if (c.gaps.length === gaps.value.length) finishClip()
  if (ok) {
    won.value = c.gap
    c.gap++
    clearTimeout(wonTimer)
    wonTimer = setTimeout(() => { won.value = -1; holdTaps(); if (mayStart()) sayGap() }, 750)
  }
  save()
}
function nextGap () { hush(); cur.value.gap++; save(); later(sayGap, 500) }
function sayGap () { if (gap.value) player.line(gap.value.line) }

/* ---------------- reading ---------------- */

const zh = ref(false)           // both stay as they were set, from clip to clip
const slow = ref(false)
const took = ok => gaps.value.filter((g, i) => cur.value.gaps[i] != null && (cur.value.gaps[i] === g.word) === ok).map(g => g.word)
const caught = computed(() => [...marks.value.found, ...took(true)])
const missed = computed(() => [...marks.value.missed, ...took(false)])
const sayLine = i => player.line(i, { slow: slow.value })
const sayAll = () => (busy.value ? hush() : slow.value ? player.slowly() : player.again())
function setSlow () { slow.value = !slow.value; if (busy.value) hush() }
/** Which episode a scene is from. Not before it has been understood: many a title or cover names the topic. */
const episode = computed(() => (clip.value?.ep ? SERIES_INDEX.find(e => e.id === clip.value.ep) : null))

/* ================ behind the learner ================ */

/** The last answer of the clip is given. What follows is reading. */
function finishClip () {
  const c = cur.value
  const { id, level } = clip.value
  const got = { id, topic: topicOk.value, words: marks.value.ok, found: marks.value.found.length, detail: detailOk.value, gaps: took(true).length }
  const good = isGood(got)
  settings.set({ listen: withResult(settings.state.listen, { id, level, good, day: today, now: Date.now(), station: station.value }) })
  // for the analysis between content updates: what was taken for what, and how often it had been played
  progress.logDetail('clip', id, { lv: level, q: pick.value.q, ok: good, topic: c.topic, found: marks.value.found, missed: marks.value.missed, wrong: marks.value.wrong, detail: c.detail, gaps: c.gaps, plays: c.plays, slow: c.slow || 0 })
  sit.value.done.push(got)
  if (!station.value) return
  session.setPart('listen', { done: sit.value.done.length, total: sit.value.picks.length }, startedOn)
  if (isLast.value) session.markDone('listen', startedOn)
}

/** `heard` false: this one could not be played. It leaves the day's list. */
function next (heard = true) {
  if (tapsHeld()) return
  hush()
  holdTaps()
  won.value = -1
  scrollTo(0, 0)
  if (!station.value) return more()
  if (heard) sit.value.at++
  else sit.value.picks.splice(sit.value.at, 1)
  sit.value.cur = blank()
  settle()
}

const nameOf = lv => (lv === TOP ? LEVELS[lv].name : `${LEVELS[lv].name}的對話`)
/** 太簡單 is offered while there is something harder: scenes are only for somebody who has watched an episode. */
const canUp = computed(() => clips.value.some(c => c.level === clip.value.level + 1))
/** 太簡單, 太難: from the next clip on. */
function change (by) {
  if (tapsHeld()) return
  settings.set({ listen: withStep(settings.state.listen, { level: clip.value.level, step: by, now: Date.now() }) })
  chosen = 0
  const deal = session.listenDeal()
  const lv = levelOf(deal.listen)
  const s = sit.value
  // (after the last clip of the station the end page says it)
  if (!station.value || !isLast.value) toast.info(`好，接下來聽${nameOf(lv)}`)
  if (station.value && !isLast.value) {
    const behind = s.picks.slice(0, s.at + 1)
    s.picks = [...behind, ...dealClips({ ...deal, clips: clips.value, skip: [...deal.skip, ...behind.map(p => p.id)], room: roomLeft({ done: s.at + 1, total: s.picks.length, lv }) })]
    s.lv = lv
    ahead()
  }
  next()
  // the scenes of the series are a big chunk: on the device before somebody climbs to them
  if (lv > 1) loadClips({ lv, watched: deal.watched }).then(list => { if (!gone && list.length > clips.value.length) clips.value = list }).catch(() => {})
}

/* ================ the end ================ */

const results = computed(() => (sit.value?.done || []).map(r => ({ ...r, clip: clipOf(r.id) })).filter(r => r.clip))
const points = computed(() => results.value.reduce((a, r) => a + r.topic + r.words + r.detail + r.gaps, 0))
const endTitle = computed(() => {
  const n = results.value.length
  if (results.value.every(r => r.topic)) return n > 1 ? '每一段在講什麼，你都聽懂了' : '這一段在講什麼，你聽懂了'
  return n > 1 ? `今天的 ${n} 段聽完了` : '今天的這一段聽完了'
})
/** What was promised at the beginning: 「抓到一兩個字就好」 */
const wordsHeard = computed(() => results.value.reduce((a, r) => a + r.found, 0))
/** The level moved: by itself, or by hand after the last clip. */
const moved = computed(() => {
  const lv = levelOf(settings.state.listen)
  return !sit.value || lv === sit.value.lv ? '' : `${lv > sit.value.lv ? '聽得越來越多了，' : ''}下次聽${nameOf(lv)}。`
})

/** Everything was understood, and there is something longer: offered here too, the link under each clip is easily overlooked. */
const mayClimb = computed(() => station.value && results.value.length > 1 && results.value.every(isGood) && clips.value.some(c => c.level === sit.value.lv + 1))
function climb () {
  if (tapsHeld()) return
  holdTaps()
  settings.set({ listen: withStep(settings.state.listen, { level: sit.value.lv, step: 1, now: Date.now() }) })
}

function oneMore () {
  if (tapsHeld()) return
  holdTaps()
  dayEnd = sit.value
  scrollTo(0, 0)
  more()
}
/** Out of practice: to the end of the station it was begun from, or where one came from. */
function enough () {
  if (tapsHeld()) return
  hush()
  if (!dayEnd) return leave()
  holdTaps()
  won.value = -1
  sit.value = dayEnd
  station.value = true
  dayEnd = null
  scrollTo(0, 0)
}
function nextStation () {
  if (tapsHeld()) return
  // from the end it is ticked, even if nothing could be heard; from the middle it is not
  if (step.value === 'end') session.markDone('listen', startedOn)
  router.push(session.nextRoute('listen'))
}
const leave = () => router.push(route.query.phase === '1' ? '/' : '/courses')
function tryAgain () { if (tapsHeld()) return; session.keep('listen', null, startedOn); open() }

onMounted(() => { session.startClock(); open() })
onBeforeRouteUpdate(to => { hush(); open(to.query) })
onBeforeUnmount(() => { gone = true; clearTimeout(timer); clearTimeout(wonTimer); session.stopClock(); cancelPrefetch() })

/* ================ the picture of the place, where one is painted ================ */

const PLACES = Object.fromEntries(Object.entries(import.meta.glob('@/assets/art/places/*.webp', { eager: true, import: 'default' })).map(([path, url]) => [/([\w-]+)\.webp$/.exec(path)[1], url]))
const picture = computed(() => PLACES[clip.value?.place] || '')
const scene = computed(() => sceneOf(clip.value))
</script>

<template>
  <div class="view" data-screen="listen" :data-step="step">
    <SessionHeader
      title="聽力"
      :current="station ? (cur ? sit.at + 1 : sit.picks.length) : 0"
      :total="station ? sit.picks.length : 0"
      :exit-action="leave"
    />

    <main class="shell lis" :class="`lis--${step}`">
      <section v-if="broken" class="lis__mid">
        <p class="zh">對話沒有載進來，可能是網路不穩。</p>
        <button class="btn btn--primary btn--block zh" @click="open()">再試一次</button>
        <button class="btn btn--quiet zh" @click="leave">先回去</button>
      </section>

      <!-- ================= a clip ================= -->
      <template v-else-if="clip">
        <header class="lis__head">
          <span class="lis__dots" role="img" :aria-label="`第 ${STEPS.indexOf(step) + 1} 步，一共 5 步`"><i v-for="(k, n) in STEPS" :key="k" :class="{ on: k === step, past: n < STEPS.indexOf(step) }" /></span>
          <h1 class="lis__name zh">{{ NAMES[step] || clip.topic.q_zh }}</h1>
        </header>

        <section v-if="step !== 'text'" class="card lis__stage">
          <template v-if="step === 'hear'">
            <img v-if="picture" class="lis__pic" :src="picture" alt="">
            <p v-if="clip.ep" class="lis__from zh">影集的一小段</p>
            <h2 class="lis__place zh">{{ scene.place }}</h2>
            <p v-if="scene.note" class="lis__from zh">{{ scene.note }}</p>
          </template>
          <h2 v-else-if="step === 'detail'" class="lis__ask zh">{{ q.q_zh }}</h2>
          <ClipStage :key="clip.id" :clip="clip" :player="player" :cue="cue" :big="step === 'hear'" :slower="step === 'detail' ? cur.again : cur.heard" @pass="next(false)" @slow="slower" />
        </section>
        <p v-if="step === 'hear' && sit.at === 0" class="lis__calm lis__calm--first zh">聽不懂沒關係，抓到一兩個字就好。</p>

        <!-- 1 · nothing to read but the place and the people -->
        <template v-if="step === 'hear'">
          <footer class="lis__foot">
            <button v-if="cur.heard" class="btn btn--primary btn--block zh" data-next @click="tapsHeld() || go('topic')">猜猜看在講什麼</button>
            <p v-else class="lis__wait zh">聽完一遍，再往下</p>
            <button v-if="station" class="btn btn--quiet lis__quiet zh" data-act="next-station" @click="nextStation">現在不方便聽？先去下一站</button>
            <button v-else class="btn btn--quiet lis__quiet zh" @click="enough">先到這裡</button>
          </footer>
        </template>

        <!-- 2 -->
        <template v-else-if="step === 'topic'">
          <div class="lis__opts" data-q="topic" :data-ref="clip.id" :data-state="cur.topic == null ? 'ask' : 'done'">
            <button v-for="(o, i) in clip.topic.options" :key="o" class="opt lis__opt zh" :class="optClass(i, cur.topic, clip.topic.answer)" data-opt :disabled="cur.topic != null" @click="chooseTopic(i)">{{ o }}</button>
          </div>
          <AnswerSheet
            v-if="cur.topic != null" :right="topicOk" :title="topicOk ? '對，你聽懂在講什麼了' : ''"
            :mine="topicOk ? '' : clip.topic.options[cur.topic]" :answer="topicOk ? '' : clip.topic.options[clip.topic.answer]"
            :reason="topicOk ? '' : '知道在講這個，再聽一次會清楚很多。'"
            @next="go('words')"
          />
        </template>

        <!-- 3 -->
        <template v-else-if="step === 'words'">
          <div class="lis__words" data-q="words" :data-ref="clip.id" :data-state="cur.checked ? 'done' : 'ask'">
            <ClipWords :clip="clip" :day="today" :picked="cur.picked" :checked="cur.checked" @word="tapWord" />
            <p v-if="cur.checked" class="lis__calm zh" data-reason role="status">{{ wordsNote }}</p>
            <p v-else class="lis__calm zh">聽到的點起來，沒把握的先不點。</p>
          </div>
          <footer class="lis__foot">
            <button v-if="cur.checked" class="btn btn--primary btn--block zh" data-next @click="tapsHeld() || go('detail')">繼續</button>
            <template v-else>
              <button class="btn btn--primary btn--block zh" data-act="check" :disabled="!cur.picked.length" @click="check">對答案</button>
              <!-- (its place stays when the first word is taken: the button above it does not move) -->
              <button class="btn btn--quiet lis__quiet zh" data-act="none" :style="{ visibility: cur.picked.length ? 'hidden' : null }" @click="check">都沒聽到</button>
            </template>
          </footer>
        </template>

        <!-- 4 -->
        <template v-else-if="step === 'detail'">
          <div v-if="cur.again" class="lis__opts" data-q="detail" :data-ref="clip.id" :data-state="cur.detail == null ? 'ask' : 'done'">
            <button v-for="(o, i) in q.options" :key="o" class="opt lis__opt zh" :class="optClass(i, cur.detail, q.answer)" data-opt :disabled="cur.detail != null" @click="chooseDetail(i)">{{ o }}</button>
          </div>
          <p v-else class="lis__wait zh">再聽一遍，選項就會出來</p>
          <AnswerSheet
            v-if="cur.detail != null" :right="detailOk" :title="detailOk ? '對，細節也聽到了' : ''"
            :mine="detailOk ? '' : q.options[cur.detail]" :answer="detailOk ? '' : q.options[q.answer]" :reason="detailOk ? '' : proof(q.line).reason"
            @next="go('text')"
          >
            <template v-if="!detailOk" #follow><FollowUp :follow="proof(q.line, 'detail').follow" /></template>
          </AnswerSheet>
        </template>

        <!-- 5 -->
        <template v-else>
          <div class="tools">
            <button class="tools__play" data-act="play" @click="sayAll">
              <span class="tools__dot"><PlayGlyph :busy="busy" small /></span><span class="zh">{{ busy ? '停止' : '整段播放' }}</span>
            </button>
            <button class="tools__set zh" :class="{ 'tools__set--on': slow }" :aria-pressed="slow" data-act="slow" @click="setSlow">慢一點</button>
            <button v-if="!gap" class="tools__set zh" :class="{ 'tools__set--on': zh }" :aria-pressed="zh" data-act="zh" @click="zh = !zh">中文</button>
          </div>
          <p v-if="silent" class="lis__calm zh" role="status">聲音沒有播出來，可以再按一次。</p>
          <ClipText :clip="clip" :on="lineOn" :zh="zh && !gap" :found="caught" :missed="missed" :gaps="gapList" @line="sayLine" />
          <p v-if="!gap && (caught.length || missed.length)" class="lis__key zh">
            <span v-if="caught.length"><i class="k k--found" />你聽到的</span><span v-if="missed.length"><i class="k k--missed" />漏掉的</span>
          </p>
          <div v-if="!gap && episode" class="lis__ep"><Cover :id="episode.id" :size="64" /><p class="zh">影集第 {{ episode.ep }} 集<b>{{ episode.title_zh }}</b></p></div>

          <footer v-if="gap" class="lis__foot lis__foot--gap">
            <p class="lis__calm zh">空格裡說的是哪個字？</p>
            <div class="lis__three" data-q="gap" :data-ref="`${clip.id}:${gapAt}`" :data-state="gapSaid == null ? 'ask' : 'done'">
              <button v-for="w in gapWords" :key="w" class="opt lis__gap" :class="optClass(w, gapSaid, gap.word)" data-opt :disabled="gapSaid != null" @click="chooseGap(w)">{{ w }}</button>
            </div>
          </footer>
          <footer v-else class="lis__foot">
            <button class="btn btn--primary btn--block zh" data-next @click="next()">{{ !station ? '再聽一段' : isLast ? '看結果' : '下一段' }}</button>
            <div class="lis__level">
              <button v-if="canUp" class="btn btn--quiet lis__quiet zh" data-act="easy" @click="change(1)">太簡單</button>
              <button v-if="clip.level > 1" class="btn btn--quiet lis__quiet zh" data-act="hard" @click="change(-1)">太難</button>
              <button v-if="!station" class="btn btn--quiet lis__quiet zh" @click="enough">先到這裡</button>
            </div>
          </footer>
          <AnswerSheet v-if="gapMissed" :key="gapAt" :right="false" :mine="gapSaid" :answer="gap.word" :reason="proof(gap.line).reason" @next="nextGap">
            <template #follow><FollowUp :follow="proof(gap.line, 'gap').follow" /></template>
          </AnswerSheet>
        </template>
      </template>

      <!-- ================= the end ================= -->
      <section v-else-if="step === 'end'" class="end">
        <template v-if="results.length">
          <h1 class="end__title zh">{{ endTitle }}</h1>
          <ul class="card end__list">
            <li v-for="r in results" :key="r.id" class="end__row">
              <span class="end__faces"><img v-for="who in peopleOf(r.clip)" :key="who" :src="faceOf(who)" :alt="who"></span>
              <span class="end__what">
                <b class="zh">{{ r.clip.topic.options[r.clip.topic.answer] }}</b>
                <span class="end__got zh"><i v-for="[name, ok] in [['大意', r.topic], [`字 ${r.found}/${r.clip.keys.length}`, r.words], ['細節', r.detail]]" :key="name" :class="{ ok }"><UiIcon v-if="ok" name="tick" tight />{{ name }}</i></span>
              </span>
            </li>
          </ul>
          <p class="end__points zh"><span v-if="wordsHeard">抓到 <b class="fig">{{ wordsHeard }}</b> 個字</span><span v-if="points">聽力 <b class="fig">+{{ points }}</b> 分</span></p>
          <p v-if="moved" class="lis__calm zh">{{ moved }}</p>
          <button v-else-if="mayClimb" class="btn btn--ghost btn--sm end__up zh" data-act="easy" @click="climb">太簡單，下次換長一點的</button>
        </template>
        <template v-else>
          <h1 class="end__title zh">這次的聲音都沒有播出來</h1>
          <p class="lis__calm zh">換個網路好的地方再聽就好，不影響今天。</p>
        </template>
        <footer class="lis__foot">
          <button class="btn btn--primary btn--block zh" data-next data-act="next-station" @click="nextStation">{{ session.nextName }}</button>
          <button v-if="results.length" class="btn btn--quiet lis__quiet zh" data-act="more" @click="oneMore">再聽一段</button>
          <button v-else class="btn btn--quiet lis__quiet zh" @click="tryAgain">再試一次</button>
        </footer>
      </section>
    </main>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; display: flex; flex-direction: column; }
.lis { flex: 1; display: flex; flex-direction: column; gap: var(--sp-3); padding-top: var(--sp-2); padding-bottom: 0; }
.lis__mid { margin: auto 0; display: flex; flex-direction: column; align-items: center; gap: var(--sp-4); }

/* where one is, in five dots, and what to do here */
.lis__head { display: flex; flex-direction: column; align-items: center; gap: 6px; padding-top: 2px; }
.lis__dots { display: flex; gap: 6px; }
.lis__dots i { width: 7px; height: 7px; border-radius: 4px; background: var(--rule-strong); transition: width 0.3s, background 0.3s; }
.lis__dots i.past { background: var(--gold); }
.lis__dots i.on { width: 20px; background: var(--gold); }
.lis__name { font-size: var(--step-1); font-weight: 700; line-height: 1.35; text-align: center; }
.lis__ask { margin-bottom: 10px; font-size: var(--step-1); font-weight: 700; line-height: 1.4; text-align: center; text-wrap: balance; }

.lis__stage { padding: var(--sp-4) 10px 4px; display: flex; flex-direction: column; align-items: center; }
/* the first time through: in the middle of the screen, with what is said under it */
.lis--hear .lis__stage { padding: var(--sp-5) 10px var(--sp-3); margin-top: auto; }
.lis__calm--first { margin-top: var(--sp-1); }
.lis__pic { width: 100%; max-width: 300px; height: 144px; object-fit: cover; border-radius: var(--r-inset); margin-bottom: var(--sp-3); image-rendering: crisp-edges; image-rendering: pixelated; }
@media (max-height: 700px) { .lis__pic { height: 112px; } }
.lis__place { font-size: var(--step-2); font-weight: 700; line-height: 1.3; }
.lis__place:last-of-type { margin-bottom: var(--sp-3); }
.lis__from { font-size: var(--step--1); color: var(--ink-2); }
.lis__place + .lis__from { margin: calc(var(--sp-2) * -1) 0 var(--sp-3); }
.lis__calm { font-size: var(--step--1); color: var(--ink-2); text-align: center; line-height: 1.6; }
.lis__wait { min-height: 52px; display: grid; place-items: center; font-size: var(--step--1); color: var(--ink-3); }

.lis__opts { display: flex; flex-direction: column; gap: var(--sp-2); }
.lis__opt { min-height: 54px; padding: 8px var(--sp-4); font-size: var(--step-0); font-weight: 600; text-align: center; }
.lis__words { display: flex; flex-direction: column; gap: var(--sp-4); padding-top: var(--sp-1); }

/* the way on is always at the bottom, over whatever scrolls behind it */
.lis__foot {
  position: sticky; bottom: 0; z-index: 5; margin: auto calc(var(--sp-4) * -1) 0; padding: var(--sp-4) var(--sp-4) calc(env(safe-area-inset-bottom) + var(--sp-3));
  display: flex; flex-direction: column; align-items: center;
  background: linear-gradient(transparent, var(--paper) 22px);
}
.lis__quiet { min-height: 44px; font-size: var(--step--1); }
.lis__level { display: flex; gap: var(--sp-4); }
.lis__foot--gap { gap: var(--sp-2); }
.lis__three { width: 100%; display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-2); }
.lis__gap { min-height: 54px; padding: 4px; font-family: var(--font-word); font-size: var(--step-0); text-align: center; overflow-wrap: anywhere; }

/* ---- the text ---- */
.tools { display: flex; align-items: center; gap: var(--sp-2); }
.tools__play { flex: 1; min-height: 48px; display: flex; align-items: center; gap: 10px; font-size: var(--step--1); font-weight: 600; text-align: left; }
.tools__dot { width: 48px; height: 48px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; color: var(--gold-ink); background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; box-shadow: inset 0 0 0 1px #C0963F, 0 6px 12px -8px rgba(20, 4, 2, 0.6); }
.tools__play:active .tools__dot { transform: translateY(1px) scale(0.96); }
.tools__set { min-height: 44px; padding: 0 14px; border-radius: 999px; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); box-shadow: inset 0 0 0 1px var(--rule-strong); }
.tools__set--on { color: var(--pen); background: var(--pen-wash); box-shadow: inset 0 0 0 1.5px var(--pen); }
.lis__key { display: flex; justify-content: center; gap: var(--sp-4); font-size: var(--step--1); color: var(--ink-2); }
.lis__key span { display: inline-flex; align-items: center; gap: 6px; }
.k { width: 18px; height: 14px; }
.k--found { border-bottom: 2px solid var(--green); }
.k--missed { border-radius: 4px; background: var(--sun-wash); }
.lis__ep { display: flex; align-items: center; justify-content: center; gap: var(--sp-3); padding: var(--sp-2) 0; font-size: var(--step--1); color: var(--ink-2); }
.lis__ep b { display: block; font-size: var(--step-0); color: var(--ink); }

/* ---- the end ---- */
.end { flex: 1; display: flex; flex-direction: column; gap: var(--sp-4); padding-top: var(--sp-5); }
.end__up { align-self: center; }
.end__title { font-size: var(--step-2); font-weight: 700; line-height: 1.35; text-align: center; text-wrap: balance; }
.end__list { padding: var(--sp-2) var(--sp-4); }
.end__row { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-3) 0; }
.end__row + .end__row { border-top: 0.5px solid var(--rule-strong); }
.end__faces { display: flex; }
.end__faces img { width: 46.5px; height: 52.5px; image-rendering: crisp-edges; image-rendering: pixelated; }
.end__faces img + img { margin-left: -14px; }
.end__what { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.end__what b { font-size: var(--step-0); }
.end__got { display: flex; gap: 6px; }
.end__got i { display: inline-flex; align-items: center; gap: 4px; padding: 1px 9px; border-radius: 999px; font-style: normal; font-size: var(--step--2); font-weight: 600; color: var(--ink-3); background: var(--surface-2); }
.end__got i.ok { color: var(--jade); background: var(--jade-wash); }
.end__points { display: flex; justify-content: center; gap: var(--sp-6); font-size: var(--step-0); color: var(--ink-2); }
.end__points b { font-size: var(--step-3); color: var(--ink); }
</style>
