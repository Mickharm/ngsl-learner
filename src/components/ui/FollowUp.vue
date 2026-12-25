<script setup>
import { ref, computed, inject, watch, onBeforeUnmount } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import ChunkBuild from '@/components/games/ChunkBuild.vue'
import PenMark from './PenMark.vue'
import UiIcon from './UiIcon.vue'
import { shuffle } from '@/lib/game'
import { stemPieces, fillGap, wholeSentence } from '@/lib/stem'
import { speak, stopSpeaking, prefetch, activeEngine } from '@/lib/tts'
import { hasRecorded } from '@/lib/audioTts'
import { sfx } from '@/lib/sfx'
import { holdTaps, tapsHeld } from '@/lib/tapGuard'
import { useSettings } from '@/stores/settings'

/**
 * The one example question that answers a mistake (v9, spec section 3).
 *
 * It is the tap that used to be 繼續: the line above it is enough to answer it,
 * one tap wins it, and the lesson goes on by itself. Missed, the right one is
 * marked and read aloud, and 繼續 is there. One try, never a second example.
 *
 *   pick      a sentence with a gap (or a word to look at), 2–3 options
 *   hear      one of two words is played: which one?
 *   build     the word is shown for two seconds, then built from its chunks
 *   evidence  no question: the line that says so, shown and played
 *
 * In an AnswerSheet it needs nothing but `follow`: the sheet hides 繼續 while
 * the question is open, goes on when it is won (unless 答對後自動下一題 is
 * switched off), and `done` comes before the sheet's `next`. Anywhere else it
 * has its own 繼續, `done` means go on, and `secret` (true, then false) says
 * when the page must not show the right word: it is being built from memory.
 */
const props = defineProps({
  /**
   * { mine, right, reason, hook, … } are the sheet's. Read here:
   *   q  { kind: 'pick', stem, zh?, options: [{ text, correct }], ask? }   stem: `___` is the gap, a word in backticks is the one asked about
   *      { kind: 'hear', say, voice?, options }  ·  { kind: 'build', word, was? }  ·  null      was: the pieces it was built from (else `mine`)
   *   evidence  { en, zh?, say?, voice? }
   * For the robot (spec section 9): `cause`, and `ref`, or `q.ref` when the example has an id of its own.
   */
  follow: { type: Object, default: null },
  /** the order of options and tiles; from the clock unless given (tests) */
  seed: { type: Number, default: 0 }
})
const emit = defineEmits(['done', 'secret'])
const settings = useSettings()
const sheet = inject('answerSheet', null)

const WIN_MS = 700        // 對了 stands this long
const LOOK_MS = 2000      // the right spelling, before it is built
const SAY_MS = 450        // the sheet is up, and the sound of the miss is over

const phase = ref('ask')  // ask | right | wrong
const told = ref(false)   // `done` is out
const options = ref([])   // in the order shown
const picked = ref(-1)
const zhOn = ref(false)
const looking = ref(false)
const mute = ref(false)   // hear: nothing could be played
const order = ref(1)
let timer = null; let leave = null; let run = 0; let talking = false

/** A question that cannot be answered is none: it would hold the lesson. */
const q = computed(() => {
  const q = props.follow?.q
  return (q?.kind === 'build' ? q.word : q?.options?.length > 1 && q.options.some(o => o.correct)) ? q : null
})
const ev = computed(() => (!q.value && props.follow?.evidence?.en ? props.follow.evidence : null))
const kind = computed(() => q.value?.kind || (ev.value ? 'evidence' : 'none'))
const right = computed(() => options.value.find(o => o.correct)?.text || '')
/** 答對後自動下一題 is switched off in the settings: then 繼續 comes after a win, too. */
const byHand = computed(() => settings.state.autoAdvance === false)
/** Something is still to be answered (or 對了 is on show): the sheet has no 繼續. */
const open = computed(() => !!q.value && !told.value && phase.value !== 'wrong' && !(phase.value === 'right' && byHand.value))
/** The word is being built from memory: the sheet covers it in its ✓ line. */
const secret = computed(() => kind.value === 'build' && phase.value === 'ask' && !looking.value)

function start () {
  clearTimeout(timer)
  leave?.()
  phase.value = 'ask'
  told.value = false
  picked.value = -1
  zhOn.value = mute.value = false
  order.value = props.seed || Date.now() % 1e9
  options.value = shuffle(q.value?.options || [], order.value)
  looking.value = kind.value === 'build'
  leave = sheet?.join({ open, secret, close }) || null
  if (q.value) holdTaps()       // it stands where the miss was tapped
  // its sound is fetched now: recordings only
  const v = q.value?.voice || ev.value?.voice
  prefetch([sentence.value, q.value?.say, ev.value && (ev.value.say || ev.value.en)].filter(Boolean).map(text => (v ? { text, voice: v } : text)), { recordedOnly: true })
  if (kind.value === 'hear') timer = setTimeout(play, SAY_MS)
  if (ev.value) timer = setTimeout(() => sayIfRecorded(ev.value.voice, ev.value.say || ev.value.en), SAY_MS)
}

/* ---------- the sentence ---------- */

/** The stem in pieces: text, gaps (___), and the word it is about (`in backticks`). See lib/stem.js. */
const pieces = computed(() => stemPieces(q.value?.stem))
const gaps = computed(() => pieces.value.filter(p => p.gap != null).length)
const hasMark = computed(() => pieces.value.some(p => p.mark))
const fill = (text, i) => fillGap(pieces.value, text, i)
/** The whole sentence as it is recorded, with the right option in it. */
const sentence = computed(() => (q.value?.stem ? wholeSentence(q.value.stem, right.value) : ''))
/** As it is shown: what touches a gap or the marked word (a comma, a quote) stays on its line. */
const shown = computed(() => {
  const out = pieces.value.map(p => ({ lead: '', tail: '', ...p }))
  out.forEach((p, i) => {
    if (p.t != null) return
    const a = out[i - 1]; const b = out[i + 1]
    if (a?.t) a.t = a.t.replace(/(?:[「『（]+|[^\s\u2E80-\uFFEF]+)$/, m => { p.lead = m; return '' })
    if (b?.t) b.t = b.t.replace(/^(?:[。，、；：？！」』）]+|[^\s\u2E80-\uFFEF]+)/, m => { p.tail = m; return '' })
  })
  return out
})
/** Chinese in clauses: a line breaks after one and not inside a word (as in AnswerSheet). */
const clauses = t => String(t || '').replace(/[，；：。？！]+[」』）]*/g, '$&\n').split('\n').filter(Boolean)
const inGap = i => (phase.value === 'ask' ? '\u200B' : fill(right.value, i))   // never quite empty: its line would sit 2 px higher

const cue = computed(() => {
  if (phase.value === 'right') return '對了'
  if (phase.value === 'wrong') return kind.value === 'build' ? '沒關係，是這樣拼' : '沒關係，是這一個'
  if (q.value?.ask) return q.value.ask
  if (kind.value === 'evidence') return '答案在這一句'
  if (kind.value === 'hear') return '聽聽看，是哪一個？'
  if (kind.value === 'build') return looking.value ? '看一眼，等一下換你拼' : '換你拼'
  return hasMark.value ? '在這一句是什麼意思？' : gaps.value ? '換一句試試' : '再試一題'
})

/* ---------- the options ---------- */

/** About how wide a text is, in its own font size. */
const wide = t => { let n = 0; for (const c of String(t)) n += /[\u2E80-\u9FFF\uFF00-\uFFEF]/.test(c) ? 1 : /[ .,'’ijl]/.test(c) ? 0.32 : /[mwMW]/.test(c) ? 0.86 : 0.58; return n }
/** Short ones side by side (the sheet stays low), long ones one under another. */
const cols = computed(() => {
  const n = options.value.length; const w = Math.max(0, ...options.value.map(o => wide(o.text)))
  return w <= (kind.value === 'hear' ? (n === 3 ? 4.1 : 5.6) : n === 3 ? 5 : 7.6) ? n : 1       // (hear: the speaker stands beside them)
})

function pick (i) {
  if (phase.value !== 'ask' || tapsHeld()) return
  picked.value = i
  settle(!!options.value[i].correct)
}
const built = ({ ok }) => settle(ok)

function settle (ok) {
  clearTimeout(timer)
  zhOn.value = true
  phase.value = ok ? 'right' : 'wrong'
  if (ok) {
    sfx('good')
    sheet?.won()
    if (byHand.value) holdTaps()
    else timer = setTimeout(() => { tell(true); sheet?.next() }, WIN_MS)
  } else {
    sfx('soft')
    holdTaps()                  // 繼續 comes up now
    const say = { build: [q.value.word], hear: [q.value.say] }[kind.value] || [sentence.value, right.value]
    timer = setTimeout(() => sayIfRecorded(q.value.voice, ...say), SAY_MS)
  }
}

/* ---------- sound ---------- */

async function say (text, o) {
  const me = ++run
  talking = true
  await speak(text, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn, ...o })
  if (me === run) talking = false
}
/** The first of these that there is a recording of. No live voice after a mistake. */
function sayIfRecorded (voice, ...texts) {
  const t = texts.find(x => x && hasRecorded(x, 1, voice))
  if (t) say(t, { voice })
}
function play () {
  const { say: text, voice } = q.value
  if (activeEngine() === 'audio' && !hasRecorded(text, 1, voice)) { mute.value = true; return }
  mute.value = false
  say(text, { voice, onSilent: () => { mute.value = true } })
}

/* ---------- done ---------- */

/** ok: true, false, or null where nothing was asked; `void`: the sound never came, so it says nothing about the learner. */
function tell (ok, more) {
  if (told.value) return
  told.value = true
  clearTimeout(timer)
  if (talking) stopSpeaking()
  emit('done', { ok, ...more })
}
/** 繼續 — the sheet's, or its own. */
function close () { tell(q.value ? phase.value === 'right' : null) }
function passOver () {
  if (tapsHeld()) return
  tell(false, { void: true })
  sheet?.next()
}

// by content: a parent that builds the object anew in its template must not start the question again
watch(() => JSON.stringify(props.follow), start, { immediate: true })
watch(secret, on => emit('secret', on))      // after the start: by now the look has begun
onBeforeUnmount(() => {
  // left with an answer given: it still counts
  if (q.value && phase.value !== 'ask') tell(phase.value === 'right')
  clearTimeout(timer)
  if (talking) stopSpeaking()
  leave?.()
})
</script>

<template>
  <div
    v-if="kind !== 'none'" class="fu" :class="[`fu--${kind}`, `fu--${phase}`]"
    :data-follow="follow.cause || ''" :data-q="q?.kind" :data-ref="q ? q.ref || follow.ref : null" :data-state="q ? (phase === 'ask' ? 'ask' : 'done') : null"
  >
    <ChunkBuild
      v-if="kind === 'build'"
      :word="q.word" :was="q.was || follow.mine || ''" :look="LOOK_MS" :seed="order" :away="sheet?.away.value || false"
      @start="looking = false" @done="built"
    >
      <template #cue><p class="fu__cue zh" role="status">{{ cue }}</p></template>
    </ChunkBuild>

    <template v-else>
      <p class="fu__cue zh" role="status">{{ cue }}</p>

      <div v-if="kind === 'evidence'" class="fu__ev" data-evidence>
        <p class="fu__en">{{ ev.en }}</p>
        <span class="fu__say" @click="$refs.ear?.play()"><AudioButton ref="ear" :text="ev.say || ev.en" :voice="ev.voice || ''" size="sm" /></span>
        <p v-if="ev.zh" class="fu__evzh zh"><span v-for="(c, i) in clauses(ev.zh)" :key="i" class="fu__p">{{ c }}</span></p>
      </div>

      <template v-else>
        <div v-if="pieces.length" class="fu__sent">
          <p class="fu__stem">
            <template v-for="(p, i) in shown" :key="i">
              <template v-if="p.t != null">{{ p.t }}</template>
              <span v-else class="fu__keep">{{ p.lead }}<mark v-if="p.mark" class="fu__mark">{{ p.mark }}</mark><span v-else class="fu__gap" :class="{ 'fu__gap--on': phase !== 'ask' }">
                <span class="fu__in"><span v-if="phase === 'ask'" class="fu__sr">空格</span>{{ inGap(p.gap) }}</span>
                <!-- the gap is as wide as its widest option from the start: the sentence does not break anew when a word goes in -->
                <span v-for="o in options" :key="o.text" class="fu__w" aria-hidden="true">{{ fill(o.text, p.gap) }}</span>
              </span>{{ p.tail }}</span>
            </template>
          </p>
          <!-- its line is kept from the start, too -->
          <p v-if="q.zh" class="fu__zh zh">
            <span :class="{ fu__veil: !zhOn }" :aria-hidden="!zhOn"><span v-for="(c, i) in clauses(q.zh)" :key="i" class="fu__p">{{ c }}</span></span>
            <button v-if="!zhOn" class="fu__peek zh" data-act="zh" @click="tapsHeld() || (zhOn = true)">看中文</button>
          </p>
        </div>

        <div class="fu__row">
          <button v-if="kind === 'hear'" class="fu__play" data-act="play" aria-label="再聽一次" @click="play"><UiIcon name="speakerWaves" /></button>
          <div class="fu__opts" role="group" :aria-label="cue" :style="{ '--cols': cols }">
            <button
              v-for="(o, i) in options" :key="o.text"
              class="opt fu__opt" data-opt
              :class="{ 'opt--right': phase !== 'ask' && o.correct, 'opt--wrong': phase === 'wrong' && picked === i, 'opt--mute': phase !== 'ask' && picked !== i && !o.correct }"
              :disabled="phase !== 'ask'"
              @click="pick(i)"
            >
              <span>{{ o.text }}</span><span v-if="phase !== 'ask' && o.correct" class="fu__sr">（正確）</span>
              <PenMark v-if="phase !== 'ask' && o.correct" class="fu__stamp" kind="right" :size="30" />
            </button>
          </div>
        </div>
        <div v-if="mute && phase === 'ask'" class="fu__mute zh" role="status">
          <span>聲音沒有播出來，可以再按一次。</span><button class="fu__pass zh" data-act="skip" @click="passOver">先跳過</button>
        </div>
      </template>
    </template>

    <!-- outside an answer sheet: its own 繼續, in a place kept for it -->
    <button v-if="!sheet" class="btn btn--primary btn--block zh fu__go" :class="{ fu__veil: open || told }" :data-next="open || told ? null : ''" @click="tapsHeld() || close()">繼續</button>
  </div>
</template>

<style scoped>
.fu { display: flex; flex-direction: column; }
.fu__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.fu__veil { visibility: hidden; }

/* what to do, and the line that parts the example from the reason above it */
.fu__cue { flex: 1; display: flex; align-items: center; gap: var(--sp-2); min-height: 22px; font-size: var(--step--1); font-weight: 600; line-height: 1.4; color: var(--pen); white-space: nowrap; }
.fu__cue::after { content: ''; flex: 1; height: 1px; background: var(--rule-strong); opacity: 0.6; }
.fu--right .fu__cue { font-size: var(--step-0); font-weight: 700; line-height: 22px; color: var(--jade); animation: pop-in 0.25s; }
.fu--wrong .fu__cue { color: var(--ink-2); }

.fu__sent { margin-top: 6px; }
.fu__stem { font-family: var(--font-word); font-size: var(--fu-stem, 1.1875rem); line-height: 1.5; text-wrap: pretty; }
.fu__keep { white-space: nowrap; }
.fu__gap { display: inline-grid; justify-items: center; white-space: normal; max-width: 100%; min-width: 3.4em; margin: 0 2px; padding: 0 4px; border-bottom: 2px solid var(--pen); line-height: 1.25; }
.fu__in, .fu__w { grid-area: 1 / 1; }
.fu__w { visibility: hidden; font-weight: 700; }
.fu__gap--on { border-color: var(--jade); color: var(--jade); font-weight: 700; }
.fu__gap--on .fu__in { animation: fu-land 0.24s ease-out; }
@keyframes fu-land { from { transform: translateY(12px); opacity: 0; } }
.fu__mark { white-space: normal; -webkit-box-decoration-break: clone; box-decoration-break: clone; background: var(--sun-wash); color: inherit; padding: 0 5px; border-radius: 6px; font-weight: 700; box-shadow: inset 0 -2px 0 var(--sun); }
.fu__zh { position: relative; font-size: var(--step--1); line-height: 1.55; color: var(--ink-2); text-wrap: balance; }
.fu__p { display: inline-block; max-width: 100%; }
/* a word to tap, with 44 pt around it: mostly above, away from the options */
.fu__peek { position: absolute; left: 0; top: 0; font-size: inherit; line-height: inherit; color: var(--pen); }
.fu__peek::after { content: ''; position: absolute; inset: -16px -14px -6px; }

.fu__row { display: flex; align-items: center; gap: var(--sp-3); margin-top: 10px; }
.fu__opts { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: var(--fu-air, 8px); }
.fu__opt { position: relative; min-height: var(--fu-opt, 46px); padding: 6px 4px; font-family: var(--font-word); font-size: var(--step-0); font-weight: 600; line-height: 1.3; }
.fu__opt.opt--wrong { animation: shake 0.3s; }
/* the teacher's circle on the right one, over its corner: it takes no room */
.fu__stamp { position: absolute; right: -8px; top: -12px; }
.fu__play {
  flex-shrink: 0; width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center;
  background: #200703 url('@/assets/art/objects/lacquer-round.webp') center / cover; color: var(--gold-ink);
  box-shadow: inset 0 0 0 1px #C0963F, 0 10px 18px -12px rgba(20, 4, 2, 0.65), 0 2px 4px -2px rgba(20, 4, 2, 0.3);
}
.fu__play:active { transform: translateY(1.5px) scale(0.97); filter: brightness(0.8); }
.fu__mute { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); font-size: var(--step--1); color: var(--ink-2); }
.fu__pass { min-height: 44px; padding: 0 6px; font-weight: 600; color: var(--pen); white-space: nowrap; }

/* the line that says so */
.fu__ev { display: grid; grid-template-columns: 1fr auto; align-items: start; gap: 2px var(--sp-2); margin-top: 8px; padding: 10px 12px; border-radius: var(--r-inset); background: var(--surface-2); }
.fu__en { font-family: var(--font-word); font-size: 1.125rem; line-height: 1.5; text-wrap: pretty; }
.fu__evzh { grid-column: 1 / -1; font-size: var(--step--1); line-height: 1.55; color: var(--ink-2); text-wrap: balance; }
.fu__say { display: grid; place-items: center; width: 44px; height: 44px; margin: -8px -8px -8px 0; cursor: pointer; }

.fu__go { margin-top: var(--sp-3); }
</style>
