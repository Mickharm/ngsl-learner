<script setup>
import { ref, shallowRef, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useAuth } from '@/stores/auth'
import { useToast } from '@/stores/toast'
import { talkTurn, talkReport, buildTalkTopic, learnerMessage } from '@/lib/gemini'
import { fixesFrom, goodOf, rightReplies, inOrder } from '@/lib/talk'
import { speak, stopSpeaking } from '@/lib/tts'
import { hasRecorded } from '@/lib/audioTts'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { sfx } from '@/lib/sfx'
import { wordTokens } from '@/lib/lexicon'
import { glossOf, hashSeed } from '@/lib/game'
import { TALK_TOPICS, TALK_TURNS, TALK_MAX_CHARS, TALK_MIN_TURNS, planTalk, upgradeHistory } from '@/data/talk-topics'
import SessionHeader from '@/components/SessionHeader.vue'
import AudioButton from '@/components/AudioButton.vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import SentenceBuild from '@/components/lesson/SentenceBuild.vue'
import ResultCard from '@/components/lesson/ResultCard.vue'
import RuleLine from '@/components/lesson/RuleLine.vue'

/**
 * 主題對話 — production practice as a short, bounded conversation.
 *
 *   brief    a situation, a partner, three goals. (v4 gave one word, a task and a finished example sentence;
 *            learners typed the example back)
 *   chat     four replies at most, 140 characters each; the partner closes the talk when the goals are met or the
 *            replies run out — a beginner's attention is the budget. Help is pulled, not pushed: a sentence starter
 *            on request, today's words as chips, and Chinese for a word they do not know (the partner carries on).
 *            Nothing is corrected here but by the partner's own reply, which says the thing right
 *   end      what was good, in one line
 *   fix      v9: nobody read the report with its marks. Up to three of the learner's own sentences come back, each
 *            with one line of reason and the better sentence to put in order (lib/talk.js)
 *   result   one line, and the sentence to go home with
 *
 * Without a Gemini key — or when it cannot be reached at the first reply — the partner reads an authored script, and
 * the sentences to put in order are its written answers. So the talk can always be finished.
 *
 * v5.1: 30 scenarios; one met about a week ago comes back with a twist (data/talk-topics.js). 自己出題 builds a
 * scenario from a Chinese description: in practice only, the day's talk is not a form to fill in.
 */

const HISTORY_KEY = 'ngsl.talk.history'
const LEGACY_KEY = 'ngsl.talk.recent'
const AREA_ZH = { travel: '旅遊', daily: '日常', work: '職場', tech: '職場・科技', custom: '自己出題' }
/** A phone that has lost its network neither answers nor fails. */
const TURN_MS = 15000
const REPORT_MS = 20000

const words = useWords()
const progress = useProgress()
const session = useSession()
const settings = useSettings()
const auth = useAuth()
const toast = useToast()
const router = useRouter()
const route = useRoute()

// ?phase=1: today's 讀・看・說; from 課本目錄, practice (v7.0.5). Fixed when the screen opens, like the day it counts for
const inDay = route.query.phase === '1'
const counts = inDay && !session.isDone('read')
let on = session.phase.day

const step = ref('brief')           // brief | chat | end | fix | result
const shift = ref(0)
const plan = shallowRef({ topic: TALK_TOPICS[0], twist: -1, repeatOf: null })
const customTopic = shallowRef(null)
const messages = ref([])            // { id, who: 'ai'|'me', en, zh?, showZh?, fix?, note?, understood? }
const goalsDone = ref([])
const draft = ref('')
const sending = ref(false)
const ended = ref(false)
const hint = ref('')
const hintShown = ref(false)
/** The partner reads the script: there is no key, or the AI could not be reached. */
const scripted = ref(!settings.hasGeminiKey)
const box = ref(null)
let seq = 0

/* ---- topic ---- */
const storeKey = k => `${k}.${auth.user?.email || ''}`
function readHistory () {
  try {
    const h = JSON.parse(localStorage.getItem(storeKey(HISTORY_KEY)) || 'null')
    if (Array.isArray(h)) return upgradeHistory(h)
    return upgradeHistory(JSON.parse(localStorage.getItem(storeKey(LEGACY_KEY)) || '[]'))
  } catch { return [] }
}
function noteHistory (entry) {
  try {
    const list = [...readHistory(), entry].slice(-60)
    localStorage.setItem(storeKey(HISTORY_KEY), JSON.stringify(list))
  } catch { /* private mode: rotation falls back to the day hash */ }
}
function replan () {
  plan.value = planTalk({
    day: progress.today.day,
    user: auth.user?.email || '',
    areas: settings.state.articleTopics || [],
    history: readHistory(),
    shift: shift.value
  })
}
const topic = computed(() => customTopic.value || plan.value.topic)
const initial = computed(() => topic.value.partner.name.replace(/^(Mr|Mrs|Ms|Dr)\.? /, '')[0])
/** The twist only exists when the AI plays the partner; the script has none. */
const twist = computed(() => (!customTopic.value && !scripted.value && plan.value.twist >= 0) ? plan.value.topic.twists[plan.value.twist] : null)
const repeated = computed(() => !customTopic.value && !!plan.value.repeatOf)

const customIdea = ref('')
const customOpen = ref(false)
const building = ref(false)
async function makeCustom () {
  const idea = customIdea.value.trim()
  if (!idea || building.value) return
  building.value = true
  try {
    customTopic.value = await buildTalkTopic({ idea, key: settings.state.geminiKey, model: settings.state.geminiModel })
    customOpen.value = false
    sfx('good')
  } catch (e) {
    if (!gone) toast.error(learnerMessage(e, '情境沒有產生成功'))
  } finally {
    building.value = false
  }
}
function dropCustom () { customTopic.value = null; customIdea.value = '' }

/**
 * Up to three of today's words worth steering a conversation towards: content
 * words (a noun, verb, adjective or adverb), already enriched. "for", "which"
 * and "up" are in every beginner's day and in every reply anyway.
 */
const FUNCTION_WORDS = new Set('a an the of to in on at by for with from into about over under up down out off and or but if so as than then that this these those it its he she they we you i me him her us them my your his our their be is are was were been do does did have has had not no yes can will would could should may might must shall what which who whom whose when where why how there here just very too also all any some each every much many more most other such only own same'.split(' '))
const targets = computed(() => words.getMany(session.dayWordIds)
  .filter(w => w.enriched && w.meanings?.length && /^[a-z][a-z-]{2,13}$/i.test(w.headword))
  .filter(w => !FUNCTION_WORDS.has(w.headword.toLowerCase()) && !/^(prep|conj|det|pron|art|aux)/i.test(w.meanings[0].pos || ''))
  .slice(0, 3))

/* ---- conversation state ---- */
const mine = computed(() => messages.value.filter(m => m.who === 'me'))
const turnsUsed = computed(() => mine.value.length)
const turnsLeft = computed(() => TALK_TURNS - turnsUsed.value)
/** (after a failed send with less: the talk may end with what there is) */
const canEnd = computed(() => !ended.value && turnsUsed.value >= (failNote.value ? 1 : TALK_MIN_TURNS))
const charsLeft = computed(() => TALK_MAX_CHARS - draft.value.length)
const usedIds = computed(() => {
  const ids = new Set()
  for (const m of mine.value) for (const t of wordTokens(m.en)) { const id = words.lookup(t); if (id) ids.add(id) }
  return ids
})

function start () {
  if (tapsHeld()) return
  stopSpeaking()
  goalsDone.value = topic.value.goals.map(() => false)
  step.value = 'chat'
  addAi(topic.value.opener.en, topic.value.opener.zh)
  setHint(topic.value.frames[0])
  save()
  nextTick(() => box.value?.focus({ preventScroll: true }))
}
function reroll () { if (tapsHeld()) return; sfx('tap'); customTopic.value = null; shift.value++; replan() }

// the screen is gone: a reply that arrives now is not spoken over the next one (v7.0.5)
let gone = false
function addAi (en, zh) {
  if (gone) return
  messages.value = [...messages.value, { id: ++seq, who: 'ai', en, zh, showZh: false }]
  if (settings.state.autoPlayAudio) say(en)
  scrollDown()
}
function setHint (h) { hint.value = h || ''; hintShown.value = false }
function say (t) { speak(t, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn }) }
function scrollDown () {
  nextTick(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
}

/* ---- composer ---- */
function insert (text) {
  const el = box.value
  const t = text.replace(/\s*…$/, '').trim() + ' '
  if (!el) { draft.value = (draft.value + t).slice(0, TALK_MAX_CHARS); return }
  const a = el.selectionStart ?? draft.value.length
  const b = el.selectionEnd ?? a
  const before = draft.value.slice(0, a)
  const glue = before && !/\s$/.test(before) ? ' ' : ''
  draft.value = (before + glue + t + draft.value.slice(b)).slice(0, TALK_MAX_CHARS)
  nextTick(() => { el.focus(); const p = Math.min(draft.value.length, (before + glue + t).length); el.setSelectionRange(p, p); grow() })
}
function revealHint () { hintShown.value = true; sfx('tap') }
function grow () {
  const el = box.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 120) + 'px'
}
watch(draft, () => nextTick(grow))
function onKey (e) {
  // Enter sends; Shift+Enter breaks the line. Never while an IME is composing
  // (Zhuyin / Pinyin use Enter to commit the candidate).
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault()
    send()
  }
}

/** The AI's answer, or an error after `ms`. */
function within (ms, ask) {
  const c = new AbortController()
  const t = setTimeout(() => c.abort(), ms)
  return ask(c.signal).finally(() => clearTimeout(t))
}
const ai = () => ({ key: settings.state.geminiKey, model: settings.state.geminiModel })

/** the last send's failure, as a line in the conversation (cleared by the next send) */
const failNote = ref('')

async function send () {
  const text = draft.value.trim().slice(0, TALK_MAX_CHARS)
  if (!text || sending.value || ended.value) return
  sfx('tap')
  const history = messages.value.map(m => ({ who: m.who, en: m.en }))
  const me = { id: ++seq, who: 'me', en: text }
  failNote.value = ''
  messages.value = [...messages.value, me]
  draft.value = ''
  sending.value = true
  scrollDown()

  let r = null
  if (!scripted.value) {
    try {
      r = await within(TURN_MS, signal => talkTurn({
        topic: topic.value, twist: twist.value?.en || '', history, learner: text, turnsLeft: turnsLeft.value,
        targets: targets.value.map(w => w.headword), knownWords: progress.cards.size, signal, ...ai()
      }))
    } catch (e) {
      // the screen was left while the retries ran: nothing is said on the next one (v8.0 QA)
      if (gone) return
      if (turnsUsed.value === 1 && topic.value.script.length) scripted.value = true   // nothing of the talk is lost: it begins with the same line
      else {
        // take the message back so it can be sent again unchanged; said in the conversation, not in a toast over the
        // composer and its way out (v8.0 QA)
        messages.value = messages.value.filter(m => m.id !== me.id)
        draft.value = text
        failNote.value = learnerMessage(e, 'AI 現在連不上，等一下再送一次')
        sending.value = false
        return scrollDown()
      }
    }
  }
  if (scripted.value) await new Promise(resolve => setTimeout(resolve, 650))
  if (gone) return
  sending.value = false

  if (scripted.value) {
    // the partner's next line, in order; the last one closes
    const line = topic.value.script[turnsUsed.value - 1]
    if (line) addAi(line.en, line.zh)
    if (turnsUsed.value >= Math.min(topic.value.script.length, TALK_TURNS)) return endChat()
    setHint(topic.value.frames[turnsUsed.value % topic.value.frames.length])
  } else {
    messages.value = messages.value.map(m => m.id === me.id ? { ...m, fix: r.fix, note: r.note_zh, understood: r.understood } : m)
    goalsDone.value = goalsDone.value.map((g, i) => g || !!r.goals_done[i])
    if (r.reply_en) addAi(r.reply_en, r.reply_zh)
    if (r.end || turnsLeft.value <= 0) return endChat()
    setHint(r.hint_en)
  }
  save()
}

/* ---- the end: what was good, and what to put in order ---- */

const good = shallowRef(null)       // { quote, text }
const fixes = shallowRef([])        // lib/talk.js
const nextPhrase = shallowRef(null) // { en, zh }
let rightSaid = 0                   // replies that were right as they were said

/** How the dictionary writes a word: `Friday`, `for`. */
const nameOf = w => words.get(words.lookup(w))?.headword || ''

function endNow () { if (canEnd.value && !tapsHeld()) endChat() }
/** The report is asked for at once: it is there, mostly, when the partner's last line has been read. */
function endChat () {
  ended.value = true
  draft.value = ''
  failNote.value = ''
  step.value = 'end'
  save()
  return wrapUp()
}
async function wrapUp () {
  scrollDown()
  const replies = mine.value.map(({ en, fix, note, understood }) => ({ en, fix, note, understood }))
  const seed = hashSeed(`${topic.value.id}|${replies.map(r => r.en).join('|')}`)
  let found = null
  if (scripted.value) {
    const lines = messages.value.map((m, i) => (m.who === 'me' ? messages.value[i - 1]?.en || '' : null)).filter(x => x !== null)
    fixes.value = fixesFrom({ replies, written: topic.value.samples.map((better, i) => ({ ask: lines[i], better })) }, { seed, nameOf })
    good.value = goodOf({ replies })
  } else {
    // (not to be had: the notes on the single replies are there)
    found = await within(REPORT_MS, signal => talkReport({
      topic: topic.value, twist: twist.value?.en || '', history: messages.value.map(m => ({ who: m.who, en: m.en })), signal, ...ai()
    })).catch(e => { console.warn('[talk] no report', e?.message); return null })
    if (gone) return
    fixes.value = fixesFrom({ replies, report: found }, { seed, nameOf })
    for (const f of fixes.value) progress.logError('write', topic.value.id, { topic: topic.value.title, said: f.said, better: f.better, explain: f.why.replace(/`/g, '') })
    good.value = goodOf({ replies, report: found, goals: topic.value.goals.length, met: goalsDone.value.filter(Boolean).length })
    nextPhrase.value = found?.next || null
    rightSaid = rightReplies({ replies, report: found })
  }
  noteTalk()
  sfx('good')
  if (!fixes.value.length) finish()
  save()
  scrollDown()
}

/** One history row per finished talk; custom scenarios are not rotated. */
let noted = false
function noteTalk () {
  if (noted || customTopic.value) return
  noted = true
  const p = plan.value
  const well = scripted.value ? null : goalsDone.value.every(Boolean) && fixes.value.length < 2
  noteHistory({ id: topic.value.id, day: progress.today.day, twist: p.twist, well, repeat: !!p.repeatOf, of: p.repeatOf?.day || undefined })
}

const got = ref([])                 // right or wrong, sentence by sentence
const at = ref(0)
const answer = ref(null)            // '' | right | wrong
const q = computed(() => fixes.value[at.value] || null)
const won = computed(() => got.value.filter(Boolean).length)
/** What was said, the words that are not in the better sentence marked. (All of them, or nearly: then none — nor when it is only another way to say it.) */
const saidParts = computed(() => {
  if (!q.value) return []
  if (scripted.value) return [{ t: q.value.said, off: false }]
  const has = new Set(wordTokens(q.value.better).map(w => w.toLowerCase()))
  const parts = q.value.said.split(/(\s+)/).map(t => ({ t, off: !!wordTokens(t).length && !wordTokens(t).every(w => has.has(w.toLowerCase())) }))
  const n = parts.filter(p => p.t.trim()).length
  return parts.filter(p => p.off).length > n * 0.6 ? parts.map(p => ({ t: p.t, off: false })) : parts
})

function onFromEnd () {
  if (tapsHeld()) return
  stopSpeaking()
  at.value = got.value.length
  step.value = fixes.value.length ? 'fix' : 'result'
  holdTaps()
  window.scrollTo({ top: 0 })
}
function check (order) {
  if (answer.value) return
  const ok = inOrder(q.value, order.map(k => q.value.tiles[k]))
  answer.value = ok ? 'right' : 'wrong'
  got.value = [...got.value, ok]
  sfx(ok ? 'good' : 'bad')
  if (hasRecorded(q.value.better)) say(q.value.better)
  if (got.value.length >= fixes.value.length) finish()
  save()
}
function next () {
  holdTaps()
  answer.value = null
  if (got.value.length >= fixes.value.length) step.value = 'result'
  else at.value = got.value.length
}

/** With the last answer, not with 繼續. The day's talk gives its points once: what was right as said, and what was put right. */
let finished = false
function finish () {
  if (finished) return
  finished = true
  if (!counts) return
  const total = scripted.value ? fixes.value.length : turnsUsed.value
  session.addRight(Math.min(total, rightSaid + won.value), total)
  session.markDone('talk', on)
}

/** What to go home with: the sentence that went wrong, or the first. */
const keep = computed(() => {
  const f = fixes.value[Math.max(0, got.value.indexOf(false))]
  if (f) return { cue: '記住這一句', line: f.why, eg: { en: f.better, zh: '' } }
  return nextPhrase.value ? { cue: '下次可以這樣說', line: nextPhrase.value.zh, eg: { en: nextPhrase.value.en, zh: '' } } : null
})

/* ---- kept as it goes, and the ways out ---- */

function save () {
  if (!counts || gone) return
  session.keep('read', finished ? null : {
    type: 'talk', topic: customTopic.value || topic.value, plan: { twist: plan.value.twist, repeatOf: plan.value.repeatOf }, scripted: scripted.value,
    messages: messages.value, goals: goalsDone.value, hint: hint.value, step: step.value, good: good.value, fixes: fixes.value, next: nextPhrase.value, right: rightSaid, got: got.value
  }, on)
  if (!finished) session.setPart('read', { done: turnsUsed.value + got.value.length, total: Math.max(TALK_TURNS, turnsUsed.value) + Math.max(1, fixes.value.length) }, on)
}
/** The talk as it was left. */
function restore (k) {
  plan.value = { topic: TALK_TOPICS.find(t => t.id === k.topic.id) || k.topic, ...k.plan }
  scripted.value = k.scripted || !settings.hasGeminiKey
  messages.value = k.messages
  seq = Math.max(0, ...k.messages.map(m => m.id))
  goalsDone.value = k.goals
  setHint(k.hint)
  good.value = k.good; fixes.value = k.fixes; nextPhrase.value = k.next; rightSaid = k.right; got.value = k.got
  noted = !!k.good
  ended.value = k.step !== 'chat'
  step.value = k.step
  at.value = k.got.length
  if (k.step === 'end' && !k.good) wrapUp()
  else scrollDown()
}

const goBack = () => (window.history.state?.back ? router.back() : router.push('/courses'))
const quit = () => (inDay ? router.push('/') : goBack())
/**
 * On to the next station. From the brief too (今天跳過): this one station is ticked without having been done,
 * because its turn would never move on for somebody who will not write, and no episode or story would come up again.
 */
function onward () {
  if (tapsHeld()) return
  if (counts) session.markDone('talk', on)
  router.push(session.nextRoute('talk'))
}
/** Another one, as practice. */
function again () {
  if (tapsHeld()) return
  messages.value = []; got.value = []; fixes.value = []; good.value = nextPhrase.value = answer.value = null
  ended.value = finished = noted = false
  rightSaid = at.value = 0
  scripted.value = !settings.hasGeminiKey
  step.value = 'brief'
  reroll()
  window.scrollTo({ top: 0 })
}

onMounted(() => {
  session.startClock()      // (it also fixes the day)
  on = session.phase.day
  // a link of another day, whose text was of another type
  if (inDay && session.types.read?.type !== 'talk') return router.replace('/')
  const kept = counts && session.kept('read')
  if (kept?.type === 'talk' && kept.messages?.length) restore(kept)
  else replan()
})
onUnmounted(() => { gone = true; session.stopClock(); stopSpeaking() })
</script>

<template>
  <div class="view tk-view" data-screen="talk" :data-step="step">
    <SessionHeader
      title="主題對話" :exit-action="quit"
      :current="step === 'chat' ? turnsUsed : step === 'fix' ? at + 1 : 0" :total="step === 'chat' ? TALK_TURNS : step === 'fix' ? fixes.length : 0"
    />

    <main class="shell tk">
      <!-- ============ brief ============ -->
      <template v-if="step === 'brief'">
        <section class="brief card">
          <p class="brief__area zh">{{ AREA_ZH[topic.area] || '情境' }}<span v-if="repeated" class="brief__again">一週前聊過，{{ twist ? '這次多一個狀況' : '再練一次' }}</span></p>
          <h1 class="brief__title">{{ topic.title }}</h1>
          <p class="brief__scene zh">{{ topic.scene_zh }}</p>
          <p class="who"><span class="ava ava--sm" aria-hidden="true">{{ initial }}</span><b class="who__n">{{ topic.partner.name }}</b><span class="zh">{{ topic.partner.role_zh }}</span></p>
          <p v-if="twist" class="twist zh"><b>這次的狀況</b>{{ twist.zh }}</p>

          <h2 class="brief__h zh">要做到三件事</h2>
          <ol class="goals">
            <li v-for="(g, i) in topic.goals" :key="g.en" class="goal zh"><span class="goal__n num" aria-hidden="true">{{ i + 1 }}</span>{{ g.zh }}</li>
          </ol>

          <p v-if="targets.length" class="tw">
            <span class="tw__l zh">用得上就用</span>
            <span v-for="w in targets" :key="w.id" class="tw__w"><b>{{ w.headword }}</b> <small class="zh">{{ glossOf(w) }}</small></span>
          </p>
        </section>

        <p class="brief__how zh">你說 {{ TALK_TURNS }} 句就好。{{ scripted ? '說完再學幾句參考說法。' : '不會的字先打中文，對方看得懂。' }}</p>
        <button class="btn btn--primary btn--block zh brief__go" data-next @click="start">開始對話</button>
        <div class="brief__alt">
          <button class="btn btn--quiet btn--sm zh" data-act="other" @click="reroll">換一個情境</button>
          <template v-if="!counts">
            <button v-if="customTopic" class="btn btn--quiet btn--sm zh" @click="dropCustom">不用這個</button>
            <button v-else-if="settings.hasGeminiKey" class="btn btn--quiet btn--sm zh" :aria-expanded="customOpen" @click="customOpen = !customOpen">自己出題</button>
          </template>
          <button v-else class="btn btn--quiet btn--sm zh" data-act="next-station" @click="onward">今天跳過</button>
        </div>

        <section v-if="customOpen && !customTopic" class="mine card">
          <label class="mine__l zh" for="idea">用中文寫一個你想練的情境</label>
          <textarea
            id="idea" v-model="customIdea" class="input mine__box zh" rows="2" maxlength="60"
            placeholder="例如：在日本藥妝店問防曬乳在哪裡、有沒有免稅"
          />
          <button class="btn btn--ink btn--block zh" :disabled="!customIdea.trim() || building" @click="makeCustom">
            {{ building ? '正在設計情境…' : '產生情境' }}
          </button>
        </section>
      </template>

      <!-- ============ chat ============ -->
      <template v-else-if="step === 'chat' || step === 'end'">
        <section class="strip" aria-label="要做到的事">
          <!-- on the script nobody can tell which of them is done: their numbers, no circle that stays empty -->
          <span v-for="(g, i) in topic.goals" :key="g.en" class="strip__g zh" :class="{ 'strip__g--on': goalsDone[i] }">
            <b v-if="scripted" class="num" aria-hidden="true">{{ i + 1 }}</b>
            <svg v-else viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" /><path v-if="goalsDone[i]" d="M6 10.4l2.7 2.7L14.2 7.6" /></svg>
            {{ g.zh }}
          </span>
        </section>

        <ol class="log">
          <li v-for="m in messages" :key="m.id" class="msg" :class="`msg--${m.who}`">
            <template v-if="m.who === 'ai'">
              <span class="ava ava--sm" aria-hidden="true">{{ initial }}</span>
              <div class="msg__col">
                <div class="bub bub--ai">
                  <p class="bub__en">{{ m.en }}</p>
                  <p v-if="m.showZh" class="bub__zh zh">{{ m.zh }}</p>
                </div>
                <div class="msg__tools">
                  <AudioButton :text="m.en" size="sm" />
                  <button class="msg__zhbtn zh" @click="m.showZh = !m.showZh">{{ m.showZh ? '收起中文' : '中文' }}</button>
                </div>
              </div>
            </template>
            <div v-else class="msg__col msg__col--me">
              <div class="bub bub--me"><p class="bub__en">{{ m.en }}</p></div>
            </div>
          </li>
          <li v-if="failNote && !sending" class="msg msg--fail" role="status">
            <p class="failnote zh"><UiIcon name="bang" tight />{{ failNote }}</p>
          </li>
          <li v-if="sending" class="msg msg--ai" aria-live="polite">
            <span class="ava ava--sm" aria-hidden="true">{{ initial }}</span>
            <div class="bub bub--ai bub--typing" aria-label="對方正在輸入"><i /><i /><i /></div>
          </li>
        </ol>

        <section v-if="step === 'end'" class="over card" role="status">
          <p v-if="!good" class="over__wait zh"><span class="over__spin" aria-hidden="true" />正在看你說的話…</p>
          <template v-else>
            <p v-if="good.quote" class="over__q"><UiIcon name="tick" tight />&#8288;{{ good.quote }}</p>
            <p class="over__t zh">{{ good.text }}</p>
            <button class="btn btn--primary btn--block zh" data-next @click="onFromEnd">{{ !fixes.length ? '繼續' : scripted ? `學 ${fixes.length} 句參考說法` : `把 ${fixes.length} 句說得更好` }}</button>
          </template>
        </section>

        <!-- composer: sticky glass bar at the bottom of the flow, so the
             on-screen keyboard pushes it up like any focused field -->
        <div v-else class="comp">
          <div class="comp__tools scroll-x">
            <button v-if="canEnd" class="pill pill--end zh" data-act="end" @click="endNow">結束對話</button>
            <button v-if="hint && !hintShown" class="pill zh" data-act="hint" @click="revealHint">給我開頭</button>
            <button v-else-if="hint" class="pill pill--hint" @click="insert(hint)">{{ hint }}</button>
            <button
              v-for="w in targets" :key="w.id"
              class="pill pill--word" :class="{ 'pill--used': usedIds.has(w.id) }"
              @click="insert(w.headword)"
            >{{ w.headword }}</button>
          </div>
          <div class="comp__row">
            <textarea
              ref="box"
              v-model="draft"
              class="comp__box"
              rows="1"
              :maxlength="TALK_MAX_CHARS"
              :placeholder="turnsLeft === 1 ? '最後一句…' : '用英文回答…'"
              enterkeyhint="send"
              autocapitalize="sentences"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              :disabled="sending"
              aria-label="你的回答"
              @keydown="onKey"
            />
            <button class="comp__send" data-act="send" :disabled="!draft.trim() || sending" aria-label="送出" @click="send">
              <UiIcon name="send" />
            </button>
          </div>
          <p v-if="charsLeft <= 30" class="comp__meta zh" :class="{ comp__warn: charsLeft <= 10 }">剩 {{ charsLeft }} 個字元</p>
        </div>
      </template>

      <!-- ============ the better sentence ============ -->
      <template v-else-if="step === 'fix' && q">
        <section class="fix" data-q="order" :data-ref="`talk:${topic.id}:${at}`" :data-state="answer ? 'done' : 'ask'">
          <div class="card fix__card">
            <p class="fix__l zh">你說的</p>
            <p class="fix__said"><span v-for="(p, i) in saidParts" :key="i" :class="{ fix__off: p.off }">{{ p.t }}</span></p>
            <p class="fix__why zh"><RuleLine :text="q.why" /></p>
          </div>
          <SentenceBuild :key="at" :tiles="q.tiles" :first="q.first ?? -1" :hint="scripted ? '把參考說法排出來' : '把更好的說法排出來'" :verdict="answer || ''" @check="check" />
        </section>
        <AnswerSheet v-if="answer" :key="`s${at}`" :right="answer === 'right'" :answer="answer === 'right' ? '' : q.better" :reason="answer === 'right' ? '' : q.why" @next="next" />
      </template>

      <!-- ============ result ============ -->
      <template v-else-if="step === 'result'">
        <ResultCard
          tag="主題對話" :title="fixes.length ? (won === fixes.length ? `${won} 句都排對了` : `${fixes.length} 句排對 ${won} 句`) : scripted ? '說完了' : '每一句都說得對'"
          :cue="keep?.cue || ''" :line="keep?.line || ''" :eg="keep?.eg || null"
        >
          <p v-if="!fixes.length && good" class="res__good zh"><span v-if="good.quote" class="res__q">{{ good.quote }}</span>{{ good.text }}</p>
        </ResultCard>
        <button v-if="counts" class="btn btn--primary btn--block zh" data-act="next-station" @click="onward">{{ session.nextName }}</button>
        <template v-else>
          <button class="btn btn--primary btn--block zh" data-act="leave" @click="tapsHeld() || quit()">返回</button>
          <button class="btn btn--quiet btn--sm zh res__again" data-act="again" @click="again">換一個情境再聊</button>
        </template>
      </template>
    </main>
  </div>
</template>

<style scoped>
.tk-view { min-height: 100dvh; display: flex; flex-direction: column; }
.tk { flex: 1; display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-5)); }

/* ---- brief ---- */
.brief { padding: var(--sp-4); display: flex; flex-direction: column; gap: 10px; }
.brief__area { font-size: var(--step--1); font-weight: 600; color: var(--pen); }
.brief__again { margin-left: 10px; font-weight: 500; color: var(--ink-2); }
.brief__title { font-family: var(--font-kai); font-size: var(--step-3); font-weight: 700; line-height: 1.15; margin-top: -4px; }
.brief__scene { line-height: 1.6; }
.brief__h { margin-top: 4px; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.brief__how { padding: 0 var(--sp-2); font-size: var(--step--1); line-height: 1.55; text-align: center; color: var(--ink-2); text-wrap: balance; }
.brief__go { position: sticky; bottom: calc(env(safe-area-inset-bottom) + 12px); z-index: 1; }
.brief__alt { display: flex; justify-content: center; flex-wrap: wrap; gap: 0 var(--sp-3); margin-top: -8px; }
.brief__alt .btn { --h: 44px; min-height: 44px; }
.who { display: flex; align-items: center; gap: 10px; font-size: var(--step--1); color: var(--ink-2); }
.who__n { font-family: var(--font-word); font-size: var(--step-0); color: var(--ink); }
.ava { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-family: var(--font-word); font-weight: 700; font-size: 0.9375rem; background: url('@/assets/art/objects/washi-center.webp') 0 0 / 96px 96px, #F4E9D3; box-shadow: 0 0 0 1px rgba(192, 150, 63, 0.7); color: var(--ink); }
.twist { padding: 10px 12px; border-radius: var(--r-inset); background: var(--amber-wash); line-height: 1.5; }
.twist b { margin-right: 10px; font-size: var(--step--1); color: var(--amber); }
.goals { display: flex; flex-direction: column; gap: 8px; }
.goal { display: flex; align-items: center; gap: 10px; line-height: 1.45; }
.goal__n { width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-size: var(--step--2); font-weight: 700; color: var(--ink-2); box-shadow: inset 0 0 0 1.2px var(--rule-strong); }
.tw { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; padding-top: 10px; border-top: 1px solid var(--rule); }
.tw__l { font-size: var(--step--2); font-weight: 600; color: var(--ink-2); }
.tw__w b { font-family: var(--font-word); font-weight: 600; }
.tw__w small { font-size: var(--step--2); color: var(--ink-2); }
.mine { padding: var(--sp-4); display: flex; flex-direction: column; gap: var(--sp-3); }
.mine__l { font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.mine__box { min-height: 72px; font-size: var(--step-0); }

/* ---- chat ---- */
.strip { display: flex; flex-wrap: wrap; gap: 6px; }
.strip__g {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 11px 4px 7px; border-radius: 999px;
  font-size: var(--step--2); font-weight: 600; color: var(--ink-2);
  background: var(--surface-solid); box-shadow: var(--rim);
  transition: background 0.3s, color 0.3s;
}
.strip__g b { width: 14px; text-align: center; color: var(--pen); }
.strip__g svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.strip__g--on { color: var(--jade); background: linear-gradient(var(--jade-wash), var(--jade-wash)), var(--surface-solid); }
.strip__g--on svg circle { fill: var(--green); stroke: var(--green); }
.strip__g--on svg path { stroke: #fff; stroke-width: 2; animation: draw 0.3s forwards; stroke-dasharray: 14; stroke-dashoffset: 14; }

.log { display: flex; flex-direction: column; gap: 14px; }
.msg { display: flex; gap: 8px; animation: msg-in 0.34s cubic-bezier(0.2, 1.1, 0.3, 1); }
.msg--me { justify-content: flex-end; }
.msg--ai .ava { align-self: flex-start; margin-top: 4px; }
.msg__col { display: flex; flex-direction: column; gap: 4px; max-width: 82%; align-items: flex-start; }
.msg__col--me { align-items: flex-end; }
.bub { padding: 10px 15px; border-radius: 20px; line-height: 1.45; }
.bub__en { font-family: var(--font-word); font-size: var(--step-0); overflow-wrap: anywhere; }
.bub__zh { font-size: var(--step--1); color: var(--ink-2); margin-top: 4px; }
.bub--ai { background: var(--surface-solid); box-shadow: var(--rim), var(--shadow-1); border-bottom-left-radius: 6px; }
/* one's own lines are on matcha here as in 旅遊會話 */
.bub--me { background: linear-gradient(var(--jade-wash), var(--jade-wash)), var(--surface-solid); border-bottom-right-radius: 6px; box-shadow: inset 0 0 0 1px var(--jade-edge), var(--shadow-1); }
.msg__tools { display: flex; align-items: center; gap: 4px; padding-left: 4px; }
.msg__zhbtn { min-height: 44px; margin: -6px 0; padding: 0 12px; font-size: var(--step--1); font-weight: 600; color: var(--pen); border-radius: 999px; }
.msg__zhbtn:active { background: var(--surface-2); }
.bub--typing { display: inline-flex; gap: 4px; padding: 14px 16px; }
.bub--typing i { width: 7px; height: 7px; border-radius: 50%; background: var(--ink-3); animation: dot 1.1s infinite ease-in-out; }
.bub--typing i:nth-child(2) { animation-delay: 0.15s; }
.bub--typing i:nth-child(3) { animation-delay: 0.3s; }
@keyframes dot { 0%, 70%, 100% { transform: translateY(0); opacity: 0.4; } 35% { transform: translateY(-4px); opacity: 1; } }
@keyframes msg-in { from { opacity: 0; transform: translateY(8px) scale(0.97); } }

.over { padding: var(--sp-4); display: flex; flex-direction: column; gap: var(--sp-3); text-align: center; animation: msg-in 0.4s cubic-bezier(0.2, 1.1, 0.3, 1); }
.over__wait { display: flex; align-items: center; justify-content: center; gap: 12px; min-height: 54px; color: var(--ink-2); }
.over__spin { width: 22px; height: 22px; border-radius: 50%; border: 3px solid var(--surface-3); border-top-color: var(--pen); animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.over__q { padding: 0 var(--sp-3); margin-bottom: -8px; font-family: var(--font-word); font-size: var(--step-1); line-height: 1.45; text-wrap: balance; }
.over__q :deep(svg) { display: inline-block; margin-right: 8px; vertical-align: 1px; }
.over__t { font-weight: 700; line-height: 1.5; text-wrap: balance; }

/* composer */
.comp {
  position: sticky; bottom: calc(env(safe-area-inset-bottom) + 8px); z-index: 80;
  margin-top: auto;
  display: flex; flex-direction: column; gap: 8px;
  padding: 10px; border-radius: 26px;
  background: var(--glass-solid);
  box-shadow: var(--glass-rim), var(--shadow-2);
}
@supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
  .comp { background: var(--glass); -webkit-backdrop-filter: blur(24px) saturate(145%); backdrop-filter: blur(24px) saturate(145%); }
}
@media (prefers-reduced-transparency: reduce) { .comp { background: var(--glass-solid); -webkit-backdrop-filter: none; backdrop-filter: none; } }
/* what does not fit fades out and can be pushed into view; the padding lets the last one come clear of the fade */
.comp__tools { display: flex; gap: 6px; padding: 0 24px 0 2px; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent); }
.comp__tools:empty { display: none; }
.msg--fail { justify-content: center; }
.failnote { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: var(--amber-wash); color: var(--ink); font-size: var(--step--1); line-height: 1.5; }
.pill {
  flex-shrink: 0; min-height: 40px; padding: 0 14px; border-radius: 999px;
  font-size: var(--step--1); font-weight: 600; color: var(--ink);
  background: var(--surface-2);
  transition: transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1), background 0.2s;
}
.pill:active { transform: scale(0.94); }
.pill--hint { font-family: var(--font-word); color: var(--pen); background: var(--pen-wash); }
.pill--word { font-family: var(--font-word); }
.pill--used { color: var(--jade); background: var(--jade-wash); }
.pill--end { color: var(--ink-2); }
.comp__row { display: flex; align-items: flex-end; gap: 8px; }
.comp__box {
  flex: 1; resize: none; min-height: 44px; max-height: 120px;
  padding: 10px 14px; border: 0; border-radius: 22px;
  background: var(--surface-solid); box-shadow: inset 0 0 0 1px var(--rule);
  font-family: var(--font-word); font-size: var(--step-0); line-height: 1.4; color: var(--ink);
}
.comp__box:focus { outline: none; box-shadow: inset 0 0 0 1.5px var(--focus); }
.comp__send {
  width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0;
  display: grid; place-items: center; background: var(--pen); color: #fff;
  transition: transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1), opacity 0.2s;
}
.comp__send:active:not(:disabled) { transform: scale(0.88); }
.comp__send:disabled { opacity: 0.3; }
.comp__meta { padding: 0 8px; font-size: var(--step--2); color: var(--ink-2); }
.comp__warn { color: var(--redpen); font-weight: 600; }

/* ---- the better sentence ---- */
.fix { display: flex; flex-direction: column; gap: var(--sp-4); }
.fix__card { display: flex; flex-direction: column; gap: 4px; padding: var(--sp-4); }
.fix__l { font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.fix__said { font-family: var(--font-word); font-size: var(--step-1); line-height: 1.5; overflow-wrap: anywhere; }
.fix__off { text-decoration: underline wavy 1.5px var(--redpen); text-underline-offset: 5px; }
.fix__why { margin-top: var(--sp-2); padding-top: var(--sp-3); border-top: 1px solid var(--rule); font-weight: 700; line-height: 1.55; text-wrap: pretty; }

.res__good { margin-top: var(--sp-2); line-height: 1.55; }
.res__q { display: block; font-family: var(--font-word); font-size: var(--step-1); }
.res__again { align-self: center; --h: 44px; min-height: 44px; margin-top: -8px; }
</style>
