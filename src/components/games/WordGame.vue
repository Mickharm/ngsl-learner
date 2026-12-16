<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import PictureTile from '@/components/PictureTile.vue'
import WordAnatomy from '@/components/WordAnatomy.vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import WordWhy from '@/components/WordWhy.vue'
import { sfx, buzz } from '@/lib/sfx'
import { taskFor, judge } from '@/lib/tasks'
import { feedbackFor, spellDiff } from '@/lib/explain'
import { slotReason } from '@/lib/slot'
import { POS_ZH } from '@/lib/forms'
import { speak, prefetch } from '@/lib/tts'
import { teacherNote, tutorTriage, missHistory } from '@/lib/tutor'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { useToast } from '@/stores/toast'
import { clipId } from '@/lib/audioTts'
import { LADDER, PRODUCE_FROM } from '@/lib/wordsrs'
import { useSettings } from '@/stores/settings'
import { useWords } from '@/stores/words'
import { useProgress } from '@/stores/progress'
import UiIcon from '@/components/ui/UiIcon.vue'

/**
 * One retrieval task for one word (v7). What is asked on each rung is
 * decided in lib/tasks.js; this draws it, takes the answer, and explains.
 *
 * Three things here answer "四選一容易用猜的、答對了也不確定算不算會":
 *
 *   不知道     on every task. A miss for the schedule, but no rung is lost.
 *   用猜的     a switch on every choice. A guess that lands is marked as a
 *              guess — it does not climb — and one that misses costs nothing
 *              more. A confident wrong answer is the one that costs a rung,
 *              and it is told so: that is the error most worth correcting.
 *   再試一次   a produced answer (tiles, typing) that is wrong gets a hint
 *              and one more try before the answer is shown. The grade is
 *              already decided by the first try; the second is for the
 *              learner, who remembers a correction they made themselves.
 *
 * After the answer the sheet says why (lib/explain.js) and, for a miss, a
 * teacher's three lines arrive a moment later (lib/tutor.js).
 *
 * `exam`: the weekend test. One attempt, no hint, no sheet — the answer is
 * reported and the next item follows at once; explanations come after the
 * whole paper.
 */
const props = defineProps({
  word: { type: Object, required: true },
  mode: { type: String, required: true },
  pool: { type: Array, default: () => [] },
  seed: { type: Number, default: 1 },
  /** how often the word has been reviewed: rotates its sentences and task variants */
  turn: { type: Number, default: 0 },
  variant: { type: String, default: '' },
  /** Allow the right-answer countdown (the setting still decides). */
  autoNext: { type: Boolean, default: true },
  exam: { type: Boolean, default: false },
  /** practice items are not graded: no guess switch needed */
  graded: { type: Boolean, default: true }
})
const emit = defineEmits(['answer', 'next'])

const settings = useSettings()
const wordsStore = useWords()
const progressStore = useProgress()

const task = computed(() => taskFor({
  word: props.word, mode: props.mode, pool: props.pool, forms: wordsStore.forms, frames: wordsStore.frames,
  seed: props.seed, turn: props.turn, variant: props.variant
}))
const s = computed(() => task.value.sentence)
const isChoice = computed(() => !!task.value.options)
const isZhChoice = computed(() => ['sense', 'word', 'listen'].includes(task.value.kind))
const rung = computed(() => LADDER.find(l => l.key === task.value.mode) || LADDER[0])
const produces = computed(() => rung.value.level >= PRODUCE_FROM)

const shownAt = ref(Date.now())
const phase = ref('ask')          // ask | retry | done
const verdict = ref(null)         // first-attempt verdict (what is graded)
const fixed = ref(false)          // the retry was right
const picked = ref(null)
const guessing = ref(false)
const hinted = ref(false)
const heard = ref(false)          // the word's sound was asked for (a hint)
const cueLen = ref(0)             // letters of the answer printed in the gap
const nudge = ref('')             // "that is right too — not the word this asks for"
const fb = ref(null)
const note = ref(null)
const noteLoading = ref(false)
const canAsk = ref(false)         // v7.3: the tutor was not asked for this miss; 問老師 asks
let noteQ = null                  // what the tutor would be asked about this miss

/* --- spell --- */
const tiles = ref([])
const slots = ref([])
/* --- typed --- */
const typed = ref('')
const input = ref(null)
const retryHint = ref('')

const settled = computed(() => phase.value === 'done')
const opts = { get rate () { return settings.state.ttsRate }, get voiceURI () { return settings.state.ttsVoiceURI }, get leadIn () { return settings.state.ttsLeadIn } }
/*
 * v7.3: a listening task (聽音選義, 聽寫) nobody heard. The promise `speak` returns cannot say whether the
 * clip was heard (false is "stopped by a newer tap" as well as "could not be played"; true comes only at the
 * end, and learners answer mid-clip), so `speak` reports two moments (lib/tts.js): `onStart`, sound is
 * beginning; `onSilent`, nothing could be played. The task is UNHEARD while no play of its prompt has begun
 * to sound and one either failed or is still on its way. An unheard task can be passed over, and an answer
 * given to it is void: the parent grades nothing — a word must not lapse for a clip that never played.
 */
const toast = useToast()
const earTask = computed(() => task.value.kind === 'listen' || task.value.kind === 'dictation')
const promptMute = ref(false)     // the latest play before the answer made no sound
const promptStarted = ref(false)  // one play before the answer began to sound
const promptPending = ref(0)      // plays asked for that have neither begun, failed nor been stopped
const promptWaiting = ref(false)  // … and one has been on its way for a while
const unheard = computed(() => earTask.value && !promptStarted.value && (promptMute.value || promptPending.value > 0))
const WAIT_MS = 1500
let waitTimer = null
let turnNo = 0                    // names the task on screen: a late result from the one before is ignored
function say (text, o = {}) {
  if (!text) return
  const prompt = earTask.value && phase.value !== 'done'
  if (!prompt) return speak(text, { rate: o.slow ? 0.7 : opts.rate, voiceURI: opts.voiceURI, leadIn: opts.leadIn })
  const mine = turnNo
  promptMute.value = false
  promptPending.value++
  let open = true
  const close = () => { if (open) { open = false; if (mine === turnNo) promptPending.value = Math.max(0, promptPending.value - 1) } }
  clearTimeout(waitTimer)
  waitTimer = setTimeout(() => { if (mine === turnNo && promptPending.value > 0 && !promptStarted.value) promptWaiting.value = true }, WAIT_MS)
  return speak(text, {
    rate: o.slow ? 0.7 : opts.rate, voiceURI: opts.voiceURI, leadIn: opts.leadIn,
    onStart: () => { if (mine === turnNo) { promptStarted.value = true; promptWaiting.value = false } close() },
    onSilent: () => { if (mine === turnNo) promptMute.value = true; close() }
  }).then(ok => { close(); if (ok && mine === turnNo) promptStarted.value = true; return ok })
}

function reset () {
  shownAt.value = Date.now()
  phase.value = 'ask'
  verdict.value = null; fixed.value = false; picked.value = null
  guessing.value = false; hinted.value = false; heard.value = false
  fb.value = null; note.value = null; noteLoading.value = false; canAsk.value = false; noteQ = null
  typed.value = ''; retryHint.value = ''; nudge.value = ''
  turnNo++; promptMute.value = false; promptStarted.value = false; promptPending.value = 0; promptWaiting.value = false
  clearTimeout(waitTimer)
  const t = task.value
  cueLen.value = t.cue ? 1 : 0
  if (t.kind === 'spell') {
    tiles.value = [...t.tiles]
    slots.value = t.target.split('').map(() => null)
  }
  // have the audio ready before it is asked for: the word always (it is said
  // at the reveal), the sentence where this task can play it
  // v7.0.5: every task with a sentence shows it (with its speaker) on the answer
  // sheet — it is made now, not when the sheet appears (the paper has no sheet)
  prefetch([t.headword, !props.exam || ['sense', 'listen', 'dictation'].includes(t.kind) ? s.value?.en : ''].filter(Boolean))
  if (t.kind === 'listen') nextTick(() => say(t.headword))
  else if (t.kind === 'dictation') nextTick(() => say(s.value.en))
  else if ((t.kind === 'sense' || t.kind === 'word') && settings.state.autoPlayAudio) nextTick(() => say(t.headword))
  if (['type', 'form', 'colloc', 'dictation'].includes(t.kind)) nextTick(() => input.value?.focus())
}

/* ---------------- the answer ---------------- */

function otherWord (v) {
  let id = v.givenId ?? null
  if (!id && v.given && !isZhChoice.value) {
    const hit = wordsStore.lookup(v.given)
    // only a headword typed as itself: "arrived" is not the word arrive mistaken for another
    if (hit && wordsStore.get(hit)?.headword.toLowerCase() === String(v.given).toLowerCase()) id = hit
  }
  if (!id || id === props.word.id) return null
  const w = wordsStore.get(id)
  return w?.meanings?.length ? w : null
}

/** The sound never came: the task is over, nothing is graded (see `unheard`). `say`: an answer was not taken. */
function passOver (say = false) {
  if (settled.value || tapsHeld()) return
  holdTaps()   // the next task is under the finger now: a second tap must not answer it
  if (say === true) toast.info('這一題的聲音還沒播出來，沒有計分')
  phase.value = 'done'
  sfx('tap')
  emit('answer', { void: true, correct: false, mode: task.value.mode, kind: task.value.kind })
  emit('next')
}

function finish (v) {
  if (tapsHeld()) return
  if (unheard.value) return passOver(true)
  // `verdict` is the first attempt — the one that is graded
  const first = verdict.value || v
  verdict.value = first
  phase.value = 'done'
  const guessed = isChoice.value && guessing.value && !first.unknown
  const other = otherWord(first)
  const cause = feedbackFor({ task: task.value, verdict: first, word: props.word, forms: wordsStore.forms }).cause
  if (other && !first.correct && !first.unknown) progressStore.noteConfusion(props.word.id, other.id)
  // before the parent grades (and logs) this one: what came before it (earlier days only — see recentMisses)
  const past = first.correct ? null : progressStore.recentMisses(props.word.id)
  const fresh = (progressStore.cardOf(props.word.id)?.reps || 0) < 1
  const sent = task.value.sentence?.en ? clipId('normal', task.value.sentence.en) : null
  // a collocation has no sentence: the phrase with its gap stands for it (in the note's name and in the request)
  const col = task.value.kind === 'colloc' && task.value.colloc ? `${task.value.colloc.before}_____${task.value.colloc.after}` : ''

  emit('answer', {
    correct: first.correct,
    hinted: first.hinted || hinted.value,
    guessed,
    unknown: first.unknown,
    // a confident wrong answer costs a rung; a guess or 不知道 does not
    keepRung: !first.correct && (first.unknown || guessed),
    hold: first.correct && guessed,
    elapsedMs: Date.now() - shownAt.value,
    mode: task.value.mode,
    kind: task.value.kind,
    cause,
    given: first.given || null,
    confusedWith: other?.id ?? null,
    // v7.3: the sentence on screen, by the name its recording has — so a miss can be traced to its sentence
    sent
  })

  if (props.exam) { sfx('tap'); emit('next'); return }

  sfx(first.correct ? 'good' : first.unknown ? 'soft' : 'bad')
  if (!first.correct && !first.unknown) buzz(40)
  // the card as it stands AFTER the parent graded it (the emit above is synchronous)
  fb.value = feedbackFor({
    task: task.value, verdict: first, word: props.word, other, forms: wordsStore.forms,
    card: progressStore.cardOf(props.word.id), chunksOf: wordsStore.chunksOf, zhOf: wordsStore.zhOf
  })
  // sound, spelling and meaning together at the reveal (the sentence has its own button)
  say(task.value.headword)

  if (!first.correct) {
    // v7.3: a wrong idea is put right now; a slip, a guess or a word not learned yet is logged for the next
    // content update, and the teacher is asked only if the learner taps 問老師 (lib/tutor.js)
    const recent = past.n + 1
    const again = recent >= 2
    noteQ = {
      wordId: props.word.id, kind: task.value.kind, headword: task.value.headword,
      pos: task.value.pos, zh: task.value.fullGloss,
      sentence: col || (s.value ? `${s.value.before}_____${s.value.after}` : ''), sentenceZh: col ? (task.value.colloc.zh || '') : (s.value?.zh || ''),
      given: first.given || '', givenZh: other ? wordsStore.zhOf(other.headword) : '',
      task: task.value.label, cause: fb.value.label,
      sent: col ? `c:${col}` : (sent || ''), again, history: missHistory({ recent, before: past.given, given: first.given || '' })
    }
    const how = tutorTriage({
      cause: fb.value.cause, unknown: !!first.unknown, guessed, hasOther: !!other,
      recent, lapses: progressStore.cardOf(props.word.id)?.lapses || 0, fresh
    })
    if (how === 'now') askTeacher()
    else {
      // a note already written for this very miss costs nothing to show
      const q = noteQ
      teacherNote(q, { savedOnly: true }).then(lines => {
        if (noteQ !== q) return
        if (lines) note.value = lines
        else canAsk.value = settings.hasGeminiKey
      })
    }
  }
}

function askTeacher () {
  const q = noteQ
  if (!q || noteLoading.value || note.value) return
  canAsk.value = false
  noteLoading.value = settings.hasGeminiKey
  teacherNote(q).then(lines => {
    if (noteQ !== q) return
    note.value = lines
    // no answer (offline, a slow or refused request): the button is back, so it can be asked again
    if (!lines) canAsk.value = settings.hasGeminiKey
  }).finally(() => { if (noteQ === q) noteLoading.value = false })
}

/** The paper moves on in the same tap: a second tap of a double tap would land on the next item, unseen. */
const tooSoon = () => tapsHeld() || (props.exam && Date.now() - shownAt.value < 350)
function pick (i) {
  if (phase.value !== 'ask' || tooSoon()) return
  picked.value = i
  finish(judge(task.value, { optionIndex: i }))
}
function dontKnow () {
  if (settled.value || tooSoon()) return
  // after a first wrong try the grade is already a miss: this just ends it
  finish(verdict.value || judge(task.value, { unknown: true }))
}

/** A produced answer: wrong on the first try → a hint and one more try. */
function produced (text) {
  const v = judge(task.value, { text, hinted: hinted.value, cue: shownCue.value })
  if (phase.value === 'retry') { fixed.value = v.correct; return finish(verdict.value) }
  if (v.correct || props.exam) return finish(v)
  // "classic example" where "typical example" was wanted: said once, not graded
  if (v.also && !nudge.value) {
    const c = task.value.colloc
    nudge.value = `「${c.before}${v.given}${c.after}」也是對的說法。這一題要的是 ${shownCue.value} 開頭的那個字。`
    sfx('tap')
    return
  }
  verdict.value = v
  phase.value = 'retry'
  sfx('soft'); buzz(25)
  retryHint.value = hintFor(v)
}

function hintFor (v) {
  const t = task.value
  if (s.value && t.posKey && (t.kind === 'type' || t.kind === 'form')) {
    const r = slotReason(s.value.before, s.value.after, t.posKey)
    // typed a relative, or the cue is plain: the part of speech is the hint
    if (wordsStore.forms.related(t.headword, v.given) && v.given !== t.target) return r.why || `這一格要${POS_ZH[t.posKey] || ''}。`
  }
  const d = spellDiff(t.target, v.given)
  const right = d.filter(x => x.ok).length
  if (v.given && right >= Math.ceil(t.target.length * 0.5)) return `很接近了：${d.map(x => (x.ok ? x.ch : '＿')).join(' ')}`
  return `${t.target.length} 個字母，開頭是 ${t.target[0]}`
}

/* spell */
const target = computed(() => task.value.target)
function place (tile) {
  if (settled.value || tapsHeld()) return
  sfx('tap')
  const i = slots.value.indexOf(null)
  if (i < 0) return
  slots.value[i] = tile
  tiles.value = tiles.value.filter(t => t.key !== tile.key)
  if (!slots.value.includes(null)) checkSpell()
}
function unplace (i) {
  if (settled.value || !slots.value[i] || slots.value[i].locked) return
  tiles.value = [...tiles.value, slots.value[i]]
  slots.value[i] = null
}
/**
 * One letter, put in the first place that is not right yet. v7.0.5: the
 * letter may be sitting in a later place (two letters swapped: m k a _ for
 * make) — it is taken from there. It used to be looked for in the bank only:
 * nothing was given, the answer still counted as helped, and the wrong tile
 * ended up both in its place and in the bank.
 */
function hint () {
  if (settled.value) return
  for (let i = 0; i < target.value.length; i++) {
    const want = target.value[i]
    const have = slots.value[i]
    if (have && have.ch === want) continue
    let t = tiles.value.find(x => x.ch === want)
    if (!t) {
      const later = k => k > i && slots.value[k] && !slots.value[k].locked && slots.value[k].ch === want
      let j = slots.value.findIndex((x, k) => later(k) && x.ch !== target.value[k])
      if (j < 0) j = slots.value.findIndex((x, k) => later(k))
      if (j < 0) return
      t = slots.value[j]
      slots.value[j] = null
    } else {
      tiles.value = tiles.value.filter(x => x.key !== t.key)
    }
    if (have) tiles.value = [...tiles.value, { ...have, locked: false }]
    slots.value[i] = { ...t, locked: true }
    hinted.value = true
    break
  }
  if (!slots.value.includes(null)) checkSpell()
}
function checkSpell () {
  const spelled = slots.value.map(x => x?.ch || '').join('')
  const wasAsk = phase.value === 'ask'
  produced(spelled)
  if (wasAsk && phase.value === 'retry') {
    // keep the letters that are in the right place; the rest go back
    const back = []
    slots.value = slots.value.map((x, i) => {
      if (x && x.ch === target.value[i]) return { ...x, locked: true }
      if (x) back.push(x)
      return null
    })
    tiles.value = [...tiles.value, ...back]
  }
}

/* typed */
function submitTyped () {
  if (settled.value || !typed.value.trim()) return
  const t = typed.value.trim()
  const wasAsk = phase.value === 'ask'
  const said = nudge.value
  produced(t)
  if ((wasAsk && phase.value === 'retry') || nudge.value !== said) { typed.value = ''; nextTick(() => input.value?.focus()) }
}
/** The letters of the answer printed in the gap, in the case the sentence writes them. */
const shownCue = computed(() => {
  const t = task.value
  const answer = t.kind === 'colloc' ? t.colloc.answer : (s.value?.answer || t.target)
  return String(answer).slice(0, cueLen.value)
})
const canCue = computed(() => cueLen.value < target.value.length - 1)
/** Help is offered on every produced task outside the weekend paper, on the first try and the second. */
const helps = computed(() => !props.exam && ['spell', 'type', 'form', 'colloc', 'dictation'].includes(task.value.kind) && phase.value !== 'done')
/** A letter can still be given: some slot is not yet right. */
const canSpellHint = computed(() => task.value.kind === 'spell' && slots.value.some((x, i) => !x || x.ch !== target.value[i]))
/** The word's sound: a hint like a letter (the answer is then graded as helped). Headwords are recorded files, no AI. */
function hearWord () {
  if (settled.value) return
  hinted.value = true
  heard.value = true
  say(task.value.headword)
  if (task.value.kind !== 'spell') nextTick(() => input.value?.focus())
}
/** One more letter, at the price of a 提示 (the word is then graded as helped). */
function moreLetter () {
  if (!canCue.value) return
  hinted.value = true
  cueLen.value++
  nextTick(() => input.value?.focus())
}

function cont () { emit('next') }

/* ---------------- what the sheet says ---------------- */
const title = computed(() => {
  const v = verdict.value
  if (!v) return ''
  if (v.correct) {
    if (v.formSlip) return '字對了，形還差一點'
    if (isChoice.value && guessing.value) return '猜對了——先不升階'
    if (v.hinted || hinted.value) return '對了，有用到提示'
    return produces.value ? '答對了' : '認得'
  }
  if (v.unknown) return '現在把它學起來'
  if (fixed.value) return '第一次沒對，第二次自己改對了——這題仍記一次錯'
  if (isChoice.value && !guessing.value) return '有把握卻答錯——這種最值得記'
  return '再看一次'
})
const worth = computed(() => {
  const v = verdict.value
  if (!v?.correct || !props.graded) return ''
  if (isChoice.value && guessing.value) return '用猜的不算數：這個字下次還是同一種考法。'
  if (!produces.value) return '這是「認得」。拼得出、打得出才算會——它會一路考到那裡。'
  return ''
})
const revealChars = computed(() => {
  const f = fb.value
  let n = (task.value.fullGloss || '').length + (s.value?.en?.length || 0) * 0.5
  if (f?.cause) n += 60 + (f.why || '').length + (f.contrast ? 60 : 0)
  return Math.round(n)
})
const bonus = computed(() => (verdict.value?.correct ? fb.value?.colloc?.[0] : null))

/** the sentence with the word marked (sense) */
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
/**
 * v8.0 QA: the answer as it is SHOWN in its sentence — capitalised when the gap starts the sentence
 * ("She works hard…"). Only the display: what the learner types or picks is graded case-insensitively.
 */
const shownAnswer = computed(() => {
  const a = String(s.value?.answer || '')
  const starts = !s.value?.before || /^[\s"'“‘(]*$|[.!?]["”’)]?\s+$/.test(s.value.before)
  return starts ? a.charAt(0).toUpperCase() + a.slice(1) : a
})

watch(() => [props.word.id, props.mode, props.seed, props.turn, props.variant].join(':'), reset)
onMounted(reset)
onUnmounted(() => { clearTimeout(waitTimer) })
</script>

<template>
  <section class="wg" :class="[`wg--${task.kind}`, settled && !exam && (verdict.correct ? 'wg--right' : 'wg--wrong')]">
    <div class="wg__tag">
      <span class="chip chip--violet zh">{{ task.label }}</span>
      <!-- an ungraded retry (「（不計分）」) says nothing about what a right answer is worth (v8.0 QA) -->
      <span v-if="!exam" class="wg__worth zh">{{ !graded ? '' : produces ? '答對＝會' + (rung.level === 4 ? '用' : '拼') : '答對＝認得' }}</span>
    </div>

    <!-- ===== prompt ===== -->
    <div class="wg__prompt card">
      <template v-if="task.kind === 'sense'">
        <p class="wg__sentence">
          <span>{{ s.before }}</span><mark class="wg__mark">{{ shownAnswer }}</mark><span>{{ s.after }}</span>
        </p>
        <div class="wg__sounds">
          <AudioButton :text="task.headword" size="md" />
          <button class="wg__mini zh" @click="say(s.en)">聽整句</button>
        </div>
        <p class="wg__ask zh">標出來的字，在這一句是什麼意思？</p>
      </template>

      <template v-else-if="task.kind === 'word'">
        <p class="wg__word">{{ task.headword }}</p>
        <AudioButton :text="task.headword" size="lg" />
      </template>

      <template v-else-if="task.kind === 'listen'">
        <button class="wg__bigplay" aria-label="再聽一次" @click="say(task.headword)">
          <UiIcon name="speakerWaves" />
        </button>
        <div class="wg__sounds">
          <button class="wg__mini zh" @click="say(task.headword, { slow: true })">放慢</button>
          <button v-if="s" class="wg__mini zh" @click="say(s.en)">聽它在句子裡</button>
        </div>
        <div v-if="earTask && !settled && !promptStarted && (promptMute || promptWaiting)" class="wg__mute zh" role="status">
          <p v-if="promptMute">聲音沒有播出來（網路不穩？）。請再按一次播放；還是沒有聲音，就先跳過，不算錯。</p>
          <p v-else>聲音還在路上（網路慢？）。可以再等一下，或先跳過這一題，不算錯。</p>
          <button class="wg__mini zh" @click="passOver()">跳過這一題</button>
        </div>
        <p class="wg__ask zh">聽到的字是什麼意思？</p>
        <p v-if="settled && !exam" class="wg__word wg__word--sm">{{ task.headword }}</p>
      </template>

      <template v-else-if="task.kind === 'dictation'">
        <button class="wg__bigplay" aria-label="再聽一次" @click="say(s.en)">
          <UiIcon name="speakerWaves" />
        </button>
        <div class="wg__sounds"><button class="wg__mini zh" @click="say(s.en, { slow: true })">放慢再聽</button></div>
        <div v-if="earTask && !settled && !promptStarted && (promptMute || promptWaiting)" class="wg__mute zh" role="status">
          <p v-if="promptMute">聲音沒有播出來（網路不穩？）。請再按一次播放；還是沒有聲音，就先跳過，不算錯。</p>
          <p v-else>聲音還在路上（網路慢？）。可以再等一下，或先跳過這一題，不算錯。</p>
          <button class="wg__mini zh" @click="passOver()">跳過這一題</button>
        </div>
        <p class="wg__sentence">
          <span>{{ s.before }}</span>
          <span class="wg__gap" :class="{ 'wg__gap--filled': settled && !exam }">{{ settled && !exam ? shownAnswer : shownCue + '＿＿＿' }}</span>
          <span>{{ s.after }}</span>
        </p>
        <p class="wg__ask zh">把聽到的那個字打出來</p>
      </template>

      <template v-else-if="task.kind === 'gloss'">
        <PictureTile :word-id="word.id" :headword="word.headword" :size="84" />
        <p class="wg__gloss zh"><span class="wg__pos">{{ task.pos }}</span>{{ task.fullGloss }}</p>
      </template>

      <template v-else-if="task.kind === 'colloc'">
        <p class="wg__ask zh">常見搭配</p>
        <p class="wg__sentence">
          <span>{{ task.colloc.before }}</span>
          <span class="wg__gap" :class="{ 'wg__gap--filled': settled && !exam }">{{ settled && !exam ? task.colloc.answer : shownCue + '＿＿＿' }}</span>
          <span>{{ task.colloc.after }}</span>
        </p>
        <p class="wg__zh zh">{{ task.colloc.zh }}</p>
      </template>

      <template v-else>
        <!-- pick / spell / type / form: the sentence with the word missing -->
        <p v-if="task.kind === 'form'" class="wg__from zh">
          把 <b class="en">{{ task.from.w }}</b><span class="wg__pos">（{{ POS_ZH[task.from.pos] }}）</span>換成這一句需要的詞性
        </p>
        <p v-if="s" class="wg__sentence">
          <span>{{ s.before }}</span>
          <span class="wg__gap" :class="{ 'wg__gap--filled': settled && !exam }">{{ settled && !exam ? shownAnswer : shownCue + '＿＿＿' }}</span>
          <span>{{ s.after }}</span>
        </p>
        <p v-if="s" class="wg__zh zh">{{ s.zh }}</p>
        <p v-if="task.kind !== 'pick' && task.kind !== 'form'" class="wg__hintline zh">
          <span class="wg__pos">{{ task.pos }}</span>{{ task.hintGloss || task.fullGloss }}
          <span v-if="task.kind === 'spell' && s && s.answer.toLowerCase() !== task.target" class="dim">（拼原形）</span>
        </p>
      </template>
    </div>

    <!-- ===== answer area ===== -->
    <div v-if="isZhChoice" class="wg__grid">
      <button
        v-for="(o, i) in task.options" :key="o.id"
        class="opt"
        :class="!exam && { 'opt--right': settled && o.correct, 'opt--wrong': settled && picked === i && !o.correct, 'opt--mute': settled && picked !== i && !o.correct }"
        :disabled="settled"
        @click="pick(i)"
      >
        <span v-if="o.pic" class="opt__pic" aria-hidden="true">{{ o.pic }}</span>
        <span class="opt__zh zh">{{ o.zh }}</span>
      </button>
    </div>

    <div v-else-if="isChoice" class="wg__list">
      <button
        v-for="(o, i) in task.options" :key="o.text"
        class="optw"
        :class="!exam && { 'opt--right': settled && o.correct, 'opt--wrong': settled && picked === i && !o.correct, 'opt--mute': settled && picked !== i && !o.correct }"
        :disabled="settled"
        @click="pick(i)"
      >{{ o.text }}</button>
    </div>

    <div v-else-if="task.kind === 'spell'" class="wg__spell">
      <div class="slots" :class="{ 'slots--shake': phase === 'retry' }">
        <button
          v-for="(sl, i) in slots" :key="i"
          class="slot"
          :class="{ 'slot--on': sl, 'slot--lock': sl?.locked, 'slot--bad': settled && !exam && !verdict.correct && sl && sl.ch !== target[i] }"
          @click="unplace(i)"
        >{{ sl?.ch || '' }}</button>
      </div>
      <p v-if="phase === 'retry'" class="wg__retry zh">綠色的位置對了，其他的再排一次。</p>
      <div v-if="!settled" class="tiles">
        <button v-for="t in tiles" :key="t.key" class="tile" @click="place(t)">{{ t.ch }}</button>
      </div>
    </div>

    <form v-else class="wg__cloze" @submit.prevent="submitTyped">
      <p v-if="phase === 'retry'" class="wg__retry zh"><b>再試一次</b>　{{ retryHint }}</p>
      <p v-else-if="nudge" class="wg__retry wg__nudge zh">{{ nudge }}</p>
      <input
        ref="input"
        v-model="typed"
        class="input wg__input"
        :disabled="settled"
        autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false"
        :placeholder="phase === 'retry' ? '再打一次' : cueLen ? `打出整個字（${shownCue} 開頭）` : '打出這個字'"
        enterkeyhint="done"
      />
      <button v-if="!settled" type="submit" class="btn btn--primary btn--block zh" :disabled="!typed.trim()">確定</button>
    </form>

    <!-- ===== honesty row: guess / don't know / hint ===== -->
    <div v-if="!settled" class="wg__honest">
      <button
        v-if="isChoice && graded && !exam" class="wg__guess zh" :class="{ 'wg__guess--on': guessing }"
        :aria-pressed="guessing" @click="guessing = !guessing"
      >
        <i aria-hidden="true" />{{ guessing ? '這題用猜的' : '不確定？先按這裡再選' }}
      </button>
      <!-- v7.0.1: producing a word may ask for help — its sound, or one more letter — before or after a first try -->
      <div v-else-if="helps" class="wg__helps">
        <button v-if="task.kind !== 'dictation'" class="wg__help zh" :class="{ 'wg__help--used': heard }" @click="hearWord">
          <UiIcon name="speakerWaves" tight />
          {{ heard ? '再聽一次' : '聽發音' }}
        </button>
        <button v-if="task.kind === 'spell'" class="wg__help zh" :disabled="!canSpellHint" @click="hint">
          <b aria-hidden="true">A</b>提示一個字母
        </button>
        <button v-else-if="canCue" class="wg__help zh" @click="moreLetter">
          <b aria-hidden="true">A</b>{{ cueLen ? '再給一個字母' : '提示第一個字母' }}
        </button>
      </div>
      <span v-else />
      <button class="wg__idk zh" @click="dontKnow">{{ exam ? '跳過' : phase === 'retry' ? '看答案' : '不知道' }}</button>
    </div>

    <!-- ===== feedback: waits on a wrong answer, counts down on a right one ===== -->
    <AnswerSheet
      v-if="settled && !exam && fb"
      :right="verdict.correct" :hinted="verdict.hinted || hinted"
      :title="title"
      :chars="revealChars" :no-auto="!autoNext || (isChoice && guessing)"
      @next="cont"
    >
      <div class="reveal__top">
        <WordAnatomy :word="word.headword" size="sm" :legend="false" :explore="false" />
        <AudioButton :text="word.headword" size="md" />
      </div>
      <p class="reveal__zh"><span v-for="(m, i) in word.meanings" :key="i" class="reveal__m"><span class="wg__pos">{{ m.pos }}</span><span class="gloss zh">{{ m.zh }}</span></span></p>
      <!-- v8.0 QA: two columns — the sentence on the left, its speaker pinned top-right (it used to drop onto a line of its own) -->
      <div v-if="s" class="reveal__ex">
        <div class="reveal__exrow">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <p class="reveal__en" v-html="`${esc(s.before)}<mark>${esc(shownAnswer)}</mark>${esc(s.after)}`" />
          <AudioButton :text="s.en" size="sm" />
        </div>
        <p class="zh dim">{{ s.zh }}</p>
      </div>

      <WordWhy v-if="!verdict.correct || fb.cause" :fb="fb" :note="note" :note-loading="noteLoading" :can-ask="canAsk" :usage="s?.m ? '' : word.usage" @ask="askTeacher" />

      <p v-if="bonus" class="reveal__bonus"><span class="zh dim">順便記</span><b class="en">{{ bonus.en }}</b><span class="zh dim">{{ bonus.zh }}</span></p>
      <p v-if="worth" class="reveal__worth zh">{{ worth }}</p>
    </AnswerSheet>
  </section>
</template>

<style scoped>
.wg { display: flex; flex-direction: column; gap: var(--sp-4); }
.wg__tag { display: flex; align-items: center; justify-content: space-between; min-height: 24px; }
.wg__worth { font-size: var(--step--2); color: var(--ink-3); }

.wg__prompt {
  padding: var(--sp-5) var(--sp-4);
  display: flex; flex-direction: column; align-items: center; gap: var(--sp-3);
  text-align: center;
  min-height: 168px; justify-content: center;
}
.wg__word { font-family: var(--font-word); font-size: var(--step-5); font-weight: 700; line-height: 1.1; }
.wg__word--sm { font-size: var(--step-3); }
.wg__ask { font-size: var(--step--1); color: var(--ink-2); }
.wg__sounds { display: flex; align-items: center; gap: var(--sp-2); }
.wg__mute { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 10px 14px; border-radius: var(--r-inset); background: var(--amber-wash); color: var(--ink); font-size: var(--step--1); line-height: 1.6; text-align: center; }
.wg__mute .wg__mini { background: var(--surface); }
.wg__mini { min-height: 32px; padding: 0 12px; border-radius: 999px; background: var(--surface-2); font-size: var(--step--2); font-weight: 600; color: var(--ink-2); }
.wg__mini:active { background: var(--surface-3); }

.wg__bigplay {
  width: 92px; height: 92px; border-radius: 50%;
  display: grid; place-items: center;
  /* v8: the big play is a round of black lacquer, its glyph in gold */
  background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; color: var(--gold-ink); box-shadow: inset 0 0 0 1px #C0963F, 0 12px 22px -12px rgba(20, 4, 2, 0.65), 0 2px 4px -2px rgba(20, 4, 2, 0.3);
}
.wg__bigplay:active { transform: translateY(1.5px) scale(0.97); filter: brightness(0.8); }
.wg__hintline { font-size: var(--step-0); color: var(--ink); font-weight: 600; }
.wg__gloss { font-size: var(--step-2); font-weight: 600; }
.wg__pos { font-family: var(--font-word); font-size: 0.72em; color: var(--ink-3); margin-right: 6px; font-weight: 400; }
.wg__from { font-size: var(--step--1); color: var(--ink-2); }
.wg__from b { font-size: var(--step-1); color: var(--ink); margin: 0 2px; }
.en { font-family: var(--font-word); }

.wg__sentence { font-family: var(--font-word); font-size: var(--step-2); line-height: 1.5; text-wrap: balance; }
.wg__mark { background: var(--sun-wash); color: inherit; padding: 0 5px; border-radius: 6px; font-weight: 700; box-shadow: inset 0 -2px 0 var(--sun); }
.wg__gap {
  display: inline-block; min-width: 3.6em; margin: 0 2px;
  border-bottom: 2px solid var(--pen);
  color: var(--pen); font-size: 0.8em; padding: 0 4px; letter-spacing: 0.1em;
}
.wg__gap--filled { color: var(--jade); border-color: var(--jade); font-size: 1em; font-weight: 700; letter-spacing: 0; }
.wg__zh { font-size: var(--step--1); color: var(--ink-2); }

/* meaning grid */
.wg__grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.opt { min-height: 96px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: var(--sp-2); }
.opt__pic { font-size: 2rem; line-height: 1; }
.opt__zh { font-size: var(--step-0); font-weight: 600; text-align: center; line-height: 1.3; }
.opt--wrong { animation: shake 0.35s; }

/* word list */
.wg__list { display: flex; flex-direction: column; gap: var(--sp-2); }
.optw { min-height: 54px; font-family: var(--font-word); font-size: var(--step-1); }

/* spell */
.wg__spell { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); }
.slots { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.slots--shake { animation: shake 0.35s; }
.slot {
  width: 38px; height: 48px;
  border: 2px dashed var(--rule-strong); border-radius: 10px;
  font-family: var(--font-word); font-size: var(--step-2); font-weight: 600;
  display: grid; place-items: center;
}
.slot--on { border-style: solid; background: var(--surface-solid); border-color: var(--rule-strong); box-shadow: 0 3px 0 var(--rule-strong); color: var(--ink); }
.slot--lock { background: var(--jade-wash); border-color: var(--jade-edge); box-shadow: 0 3px 0 var(--jade-edge); color: var(--jade-ink); }
.slot--bad { background: var(--rose-wash); border-color: var(--rose); color: var(--rose); box-shadow: none; }
.wg--right .slot--on { background: var(--jade-wash); border-color: var(--jade); box-shadow: 0 3px 0 var(--jade-edge); }
.tiles { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 8px; max-width: 360px; }
.tile { width: 48px; height: 52px; font-family: var(--font-word); font-size: var(--step-2); font-weight: 600; color: var(--ink); }

/* typed */
.wg__cloze { display: flex; flex-direction: column; gap: var(--sp-2); }
.wg__input { font-family: var(--font-word); font-size: var(--step-2); text-align: center; }
.wg__retry { padding: 9px 12px; border-radius: var(--r-inset); background: var(--amber-wash); font-size: var(--step--1); line-height: 1.55; text-align: left; }
.wg__retry b { color: var(--amber); }
.wg__nudge { background: var(--jade-wash); }

/* honesty row */
.wg__honest { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); min-height: 44px; }
.wg__helps { display: flex; flex-wrap: wrap; gap: 8px; }
.wg__help {
  display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px 0 11px; border-radius: 999px;
  font-size: var(--step--1); font-weight: 600; color: var(--pen, #5B7BA8);
  background: var(--pen-wash); box-shadow: inset 0 0 0 1px rgba(91, 123, 168, 0.22);
}
.wg__help b { font-family: var(--font-word); font-size: 15px; line-height: 1; }
.wg__help--used { color: var(--ink-2); background: transparent; box-shadow: inset 0 0 0 1px var(--rule-strong); }
.wg__help:disabled { opacity: 0.45; }
.wg__guess { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px 0 10px; border-radius: 999px; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); background: var(--surface-2); transition: background 0.2s, color 0.2s; }
.wg__guess i { width: 18px; height: 18px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--rule-strong); transition: background 0.2s, box-shadow 0.2s; }
.wg__guess--on { background: var(--amber-wash); color: var(--amber); }
.wg__guess--on i { background: var(--amber); box-shadow: inset 0 0 0 4px var(--amber-wash), 0 0 0 1.5px var(--amber); }
.wg__idk { min-height: 40px; padding: 0 16px; border-radius: 999px; font-size: var(--step--1); font-weight: 600; color: var(--ink-2); box-shadow: inset 0 0 0 1px var(--rule-strong); }
.wg__idk:active, .wg__guess:active { transform: scale(0.96); }

/* reveal */
.reveal__top { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); }
.reveal__zh { display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: var(--step-1); color: var(--ink); }
.reveal__m { display: inline-flex; align-items: baseline; }
.reveal__ex { font-family: var(--font-word); font-size: var(--step-0); line-height: 1.55; background: var(--surface-2); border-radius: var(--r-inset); padding: 10px 12px; }
.reveal__ex :deep(mark) { background: var(--sun-wash); color: inherit; padding: 0 4px; border-radius: 5px; font-weight: 700; }
.reveal__exrow { display: flex; align-items: flex-start; gap: 8px; }
.reveal__en { flex: 1; min-width: 0; }
.reveal__ex .audio { flex-shrink: 0; }
.reveal__bonus { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: var(--step--1); }
.reveal__bonus b { font-size: var(--step-0); }
.reveal__worth { font-size: var(--step--2); color: var(--ink-3); }
</style>
