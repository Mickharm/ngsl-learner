<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useWords } from '@/stores/words'
import { useProgress, todayKey } from '@/stores/progress'
import { useSession } from '@/stores/session'
import { useAuth } from '@/stores/auth'
import { useToast } from '@/stores/toast'
import { gradeFromAnswer, reviewedToday } from '@/lib/wordsrs'
import { scoped } from '@/lib/userScope'
import { glossOf, shuffle, meaningOptions } from '@/lib/game'
import { saveNote, loadNote } from '@/lib/notes'
import { sfx } from '@/lib/sfx'
import { nextClassDayWord } from '@/lib/exam'
import { keepAffix } from '@/lib/format'
import SessionHeader from '@/components/SessionHeader.vue'
import DataGate from '@/components/DataGate.vue'
import AudioButton from '@/components/AudioButton.vue'
import PictureTile from '@/components/PictureTile.vue'
import WordAnatomy from '@/components/WordAnatomy.vue'
import AnswerSheet from '@/components/ui/AnswerSheet.vue'
import WordGame from '@/components/games/WordGame.vue'
import MatchPairs from '@/components/games/MatchPairs.vue'

/**
 * Word Lab — the new-word phase.
 *
 *   GUESS   before anything is explained, the learner guesses the meaning —
 *           from the word's parts when it has them (un + happy → ?), from
 *           its sentence when it does not. Not graded. Guessing first, even
 *           wrongly, makes the answer that follows stick better than reading
 *           it cold (the pretesting effect: Richland, Kornell & Kao 2009;
 *           Potts & Shanks 2014).
 *   MEET    the word's anatomy (parts with meanings, or syllables with the
 *           stress marked — always with a legend), meaning, its sentences,
 *           and — v7 — its 字網, the things it is tied to: its relatives
 *           with their parts of speech (choose 動 / choice 名), the two or
 *           three phrases it lives in (make a choice), the one mistake
 *           Taiwanese learners make with it, a look-alike to keep apart. A
 *           word hangs in memory by what it is connected to; a gloss alone
 *           is one thread.
 *           The learner's own line stays: a link they made themselves.
 *   MATCH   every few words, a 連連看 round on the words just met — play,
 *           not measurement.
 *   RECALL  after all words, each one is retrieved once, shuffled. v7: by
 *           SPELLING it into its sentence (tiles), not by picking it out of
 *           four — the first test of a word is the one that shapes the
 *           memory, and a pick can be guessed. A wrong try gets a hint and a
 *           second go (WordGame). THIS answer is the word's first scheduled
 *           review. Missed words are spelled once more at the end so the
 *           sitting ends on a success — that retry is practice and never
 *           reaches the scheduler.
 *
 * The old phase graded the card the learner was reading ("看完後誠實評分"):
 * self-assessment right after study is the most overconfident judgement a
 * learner makes, and it set the first interval.
 */

const words = useWords()
const progress = useProgress()
const auth = useAuth()
const toast = useToast()
const session = useSession()
/** 明天, or 下星期一 on a Thursday (the next day is the paper) — lib/exam.js nextClassDayWord */
const nextDay = computed(() => nextClassDayWord(progress.now, { enabled: session.exam.enabled }))
const router = useRouter()

const MATCH_EVERY = 4
// the day this sitting belongs to: finished after midnight, it is not the new day's
const openedOn = todayKey()

const ids = ref([])
const stage = ref('meet')          // meet | match | recall | done
const meetIndex = ref(0)
const matchFrom = ref(0)

// guess-first
const guessing = ref(true)
const guessPick = ref(null)

// the learner's own sentence
const note = ref('')
const noteOpen = ref(false)

// recall
const recallQueue = ref([])        // { id, mode, graded }
const recallIndex = ref(0)
const firstTry = ref(new Map())    // id -> correct

const list = computed(() => words.getMany(ids.value))
const current = computed(() => list.value[meetIndex.value] || null)
const recallItem = computed(() => recallQueue.value[recallIndex.value] || null)
const recallWord = computed(() => recallItem.value ? words.get(recallItem.value.id) : null)

const pool = computed(() => {
  const seen = [...progress.cards.keys()].slice(-400)
  let out = words.getMany([...new Set([...ids.value, ...seen])]).filter(w => w.enriched && w.meanings?.length)
  if (out.length < 12) {
    const more = [...words.enriched.keys()].slice(0, 200)
    out = [...out, ...words.getMany(more).filter(w => w.meanings?.length && !out.some(o => o.id === w.id))]
  }
  return out
})

const headerCurrent = computed(() => {
  if (stage.value === 'meet') return meetIndex.value + 1
  // v8.0 QA: a 連連看 in the middle of the list is at the last word met, not the end of the list
  if (stage.value === 'match') return meetIndex.value + 1
  if (stage.value === 'recall') return recallIndex.value + 1
  return list.value.length
})
const headerTotal = computed(() => stage.value === 'recall' ? recallQueue.value.length : list.value.length)

/** Highlight the target word (any inflected form) in its example. */
function marked (sentence, w) {
  if (!sentence) return ''
  const forms = [w.headword, ...(w.family || [])].filter(f => f && f.length > 1)
    .sort((a, b) => b.length - a.length).map(f => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const esc = sentence.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return forms.length ? esc.replace(new RegExp(`\\b(${forms.join('|')})\\b`, 'gi'), '<mark>$1</mark>') : esc
}

/** v7 — the word's links: relatives with their part of speech, collocations, look-alikes. */
const links = computed(() => (current.value ? words.links(current.value.id) : { family: [], colloc: [], confusables: [] }))
const family = computed(() => links.value.family.slice(0, 4))
const POS_SHORT = { n: '名', v: '動', adj: '形', adv: '副' }
const myPos = computed(() => (current.value ? words.forms.posOf(current.value.headword) : ''))
const anatomy = computed(() => current.value ? words.anatomy(current.value.headword) : null)

/** What the guess is made from: the parts if the word has them, else its sentence. */
const guess = computed(() => {
  const w = current.value
  if (!w || !glossOf(w)) return null
  const opts = meaningOptions(w, pool.value, w.id * 3 + 1)
  if (opts.length < 3) return null
  if (anatomy.value?.mode === 'parts') return { from: 'parts', options: opts }
  if (w.examples?.[0]?.en) return { from: 'sentence', options: opts, sentence: w.examples[0].en }
  return null
})

async function loadHooks () {
  const w = current.value
  if (!w) return
  guessPick.value = null
  guessing.value = true
  noteOpen.value = false
  note.value = await loadNote(w.id)
  noteOpen.value = !!note.value
}
watch(() => current.value?.id, loadHooks)

function pickGuess (o, i) {
  if (guessPick.value !== null) return
  guessPick.value = i
  sfx(o.correct ? 'good' : 'soft')
}
const guessRight = computed(() => guessPick.value !== null && !!guess.value?.options[guessPick.value]?.correct)
const guessAnswer = computed(() => guess.value?.options.find(o => o.correct)?.zh || '')

/* ---- where the learner got to, so leaving is not starting over ----
 *
 * Word Lab is the longest phase of the day and the only one that used to
 * forget everything on exit: come back and all eight words were met again
 * and — worse — recalled and graded again, a second scheduled review on the
 * same day. The position is kept per learner for the day: words already met
 * are not met again, words already graded are not asked again.
 */
const labKey = () => scoped('ngsl.lab', auth.userId)
function readLab () {
  try {
    const raw = JSON.parse(localStorage.getItem(labKey()) || 'null')
    if (raw?.day === todayKey() && raw.ids === ids.value.join(',')) return raw
  } catch { /* ignore */ }
  return { day: todayKey(), ids: ids.value.join(','), met: 0, graded: [] }
}
const lab = ref({ day: '', ids: '', met: 0, graded: [] })
function saveLab (patch) {
  lab.value = { ...lab.value, ...patch }
  try { localStorage.setItem(labKey(), JSON.stringify(lab.value)) } catch { /* ignore */ }
}
const resumed = ref(false)

// the note is saved before moving on; a second tap meanwhile skipped a word (v7.0.5)
let moving = false
async function nextWord () {
  if (moving) return
  moving = true
  try { await stepWord() } finally { moving = false }
}
async function stepWord () {
  const w = current.value
  if (w) await saveNote(w.id, note.value)
  saveLab({ met: Math.max(lab.value.met, meetIndex.value + 1) })
  const met = meetIndex.value + 1
  const sinceMatch = met - matchFrom.value
  if ((sinceMatch >= MATCH_EVERY || met >= list.value.length) && sinceMatch >= 3) {
    stage.value = 'match'
    return
  }
  advanceMeet()
}

function advanceMeet () {
  if (meetIndex.value + 1 < list.value.length) {
    meetIndex.value++
    stage.value = 'meet'
  } else {
    startRecall()
  }
}

function onMatchDone () {
  matchFrom.value = meetIndex.value + 1
  advanceMeet()
}

/** v8.0 QA: whether the button on this word leads to a 連連看 first (stepWord's rule) — it is labelled so */
const matchNext = computed(() => {
  const met = meetIndex.value + 1
  const sinceMatch = met - matchFrom.value
  return (sinceMatch >= MATCH_EVERY || met >= list.value.length) && sinceMatch >= 3
})

const matchWords = computed(() => list.value.slice(matchFrom.value, meetIndex.value + 1))

function startRecall () {
  // a word that has had today's graded recall is not asked a second time
  const done = new Set(lab.value.graded)
  const todo = list.value.filter(w => !done.has(w.id) && !reviewedToday(progress.cards.get(w.id)))
  if (!todo.length) return finish()
  const modeOf = w => (/^[a-z]+$/i.test(w.headword) ? 'spell' : 'recall')
  recallQueue.value = shuffle(todo.map(w => ({ id: w.id, mode: modeOf(w), graded: true })), Date.now())
  recallIndex.value = 0
  stage.value = 'recall'
}

function onAnswer (a) {
  const item = recallItem.value
  if (!item?.graded) return
  if (a.void) return   // v7.3: its sound never played — nothing to grade
  firstTry.value = new Map(firstTry.value).set(item.id, a.correct)
  progress.gradeCard(item.id, gradeFromAnswer(a), {
    mode: 'learn', elapsedMs: a.elapsedMs, level: 0,
    keepRung: a.keepRung, hold: a.hold, cause: a.cause, given: a.given, confusedWith: a.confusedWith, task: a.kind, sent: a.sent, hinted: a.hinted, guessed: a.guessed, unknown: a.unknown
  })
  saveLab({ graded: [...new Set([...lab.value.graded, item.id])] })
  if (!a.correct) {
    // Re-taught by the sheet, then built once more at the end, ungraded — so
    // the word is not left on a failure, and is left having been produced.
    recallQueue.value = [...recallQueue.value, { id: item.id, mode: item.mode, graded: false }]
  }
}

function onRecallNext () {
  if (recallIndex.value + 1 < recallQueue.value.length) recallIndex.value++
  else finish()
}

const correctFirst = computed(() => [...firstTry.value.values()].filter(Boolean).length)

function finish () {
  stage.value = 'done'
  sfx('win')
  session.markDone('learn', openedOn)
  try { localStorage.removeItem(labKey()) } catch { /* ignore */ }
}

function goNext () { router.push(session.nextRoute('learn')) }
function skipPhase () { session.markDone('learn', openedOn); router.push('/') }

/**
 * Today's words are picked (and frozen) from the cards and today's log, so
 * not before they are loaded: picked from an empty store they are words 1–8,
 * which the learner has long had, and "already started today" reads as no.
 * App.vue holds lessons until the data is in (7.0.5); this waits as well.
 */
let waitLoaded = null
onMounted(() => {
  session.startClock()
  if (progress.loaded) begin()
  else {
    waitLoaded = watch(() => progress.loaded, v => {
      if (!v) return
      waitLoaded?.(); waitLoaded = null
      begin()
    })
  }
})

function begin () {
  ids.value = session.lockNewIds()
  if (!ids.value.length) {
    session.markDone('learn', openedOn)
    router.replace(session.nextRoute('learn'))
    return
  }
  // pick up where the learner left: skip the words already met today
  lab.value = readLab()
  const met = Math.min(lab.value.met, ids.value.length)
  if (met > 0) {
    resumed.value = true
    toast.info(met >= ids.value.length ? '單字都看過了，接著做回想' : `接著上次：從第 ${met + 1} 個字開始`)
    if (met >= ids.value.length) {
      meetIndex.value = ids.value.length - 1
      matchFrom.value = ids.value.length
      startRecall()
    } else {
      meetIndex.value = met
      matchFrom.value = met
    }
  }
  loadHooks()
}
onUnmounted(() => { session.stopClock(); waitLoaded?.() })
</script>

<template>
  <div class="view">
    <SessionHeader title="新單字" :current="headerCurrent" :total="headerTotal" />

    <DataGate :ids="ids">
      <main class="shell lab">
        <!-- ================= MEET ================= -->
        <template v-if="stage === 'meet' && current">
          <!-- guess first -->
          <section v-if="guessing && guess" class="guess">
            <p class="guess__ask zh">{{ guess.from === 'parts' ? '先別看答案——從零件猜猜看它的意思' : '先別看答案——從句子猜猜看它的意思' }}</p>
            <div class="guess__card card">
              <WordAnatomy v-if="guess.from === 'parts'" :word="current.headword" size="lg" :explore="false" />
              <template v-else>
                <p class="guess__sent" v-html="marked(guess.sentence, current)" />
                <AudioButton :text="guess.sentence" size="sm" />
              </template>
            </div>
            <div class="guess__opts">
              <button
                v-for="(o, i) in guess.options" :key="o.id"
                class="gopt zh"
                :class="{ 'gopt--right': guessPick !== null && o.correct, 'gopt--wrong': guessPick === i && !o.correct, 'gopt--mute': guessPick !== null && guessPick !== i && !o.correct }"
                :disabled="guessPick !== null"
                @click="pickGuess(o, i)"
              >{{ o.zh }}</button>
            </div>
            <button v-if="guessPick === null" class="btn btn--quiet btn--sm zh guess__skip" @click="guessing = false">我不想猜，直接看</button>
            <AnswerSheet
              v-if="guessPick !== null"
              :right="guessRight"
              :title="guessRight ? '猜對了' : '猜錯沒關係'"
              :chars="20"
              next-label="看完整字卡"
              @next="guessing = false"
            >
              <p class="zh">{{ guessRight ? '你從線索推出來了，這樣記得最牢。' : '先猜過再看答案，反而記得更牢。' }}</p>
              <p class="guess__ans"><b class="en">{{ current.headword }}</b>　<span class="gloss">{{ guessAnswer }}</span></p>
            </AnswerSheet>
          </section>

          <template v-else>
            <article class="meet card">
              <div class="meet__top">
                <PictureTile :word-id="current.id" :headword="current.headword" :size="64" />
                <div class="meet__sound">
                  <AudioButton :text="current.headword" size="lg" />
                  <span v-if="current.ipa" class="meet__ipa">{{ current.ipa }}</span>
                </div>
              </div>

              <WordAnatomy :word="current.headword" size="lg" />

              <ul class="meet__means">
                <li v-for="(m, i) in current.meanings" :key="i"><span class="pos">{{ m.pos }}</span><span class="zh">{{ m.zh }}</span></li>
              </ul>

              <div v-if="current.examples?.length" class="meet__ex">
                <div v-for="(ex, i) in current.examples.slice(0, 3)" :key="i" class="ex">
                  <div class="ex__row">
                    <p class="ex__en" v-html="marked(ex.en, current)" />
                    <AudioButton :text="ex.en" size="sm" />
                  </div>
                  <p class="ex__zh zh">{{ ex.zh }}</p>
                </div>
              </div>
            </article>

            <!-- 字網: what this word is tied to -->
            <section v-if="family.length || links.colloc.length || current.usage || links.confusables.length || current.mnemonic" class="web card">
              <h3 class="web__t zh">字網<span class="dim">　把它和這些綁在一起記</span></h3>

              <div v-if="family.length" class="hk">
                <h4 class="hk__t zh">同一家族，詞性不同</h4>
                <div class="hk__fam">
                  <span class="fam fam--me"><b>{{ current.headword }}</b><i v-if="myPos">{{ POS_SHORT[myPos] }}</i></span>
                  <span v-for="f in family" :key="f.w" class="fam"><b>{{ f.w }}</b><i v-if="f.pos">{{ POS_SHORT[f.pos] }}</i><span v-if="f.zh" class="fam__zh zh">{{ f.zh }}</span></span>
                </div>
              </div>

              <div v-if="links.colloc.length" class="hk">
                <h4 class="hk__t zh">它常跟誰一起出現</h4>
                <p v-for="c in links.colloc" :key="c.en" class="hk__col">
                  <b class="en" v-html="marked(c.en, current)" /><span class="zh dim">{{ c.zh }}</span><AudioButton :text="c.en" size="sm" />
                </p>
              </div>

              <div v-if="current.usage" class="hk">
                <h4 class="hk__t zh">最常用錯的地方</h4>
                <p class="hk__p hk__p--warn zh">{{ keepAffix(current.usage) }}</p>
              </div>

              <div v-if="links.confusables.length" class="hk">
                <h4 class="hk__t zh">別跟它搞混</h4>
                <p v-for="c in links.confusables" :key="c.word" class="hk__p zh"><b class="en">{{ c.word }}</b>　{{ c.diff }}</p>
              </div>

              <div v-if="current.mnemonic" class="hk">
                <h4 class="hk__t zh">記法（參考）</h4>
                <p class="hk__p zh">{{ current.mnemonic }}</p>
              </div>
            </section>

            <section class="mine">
              <button v-if="!noteOpen" class="mine__open zh" @click="noteOpen = true">＋ 我的連結：用 <b class="en">{{ current.headword }}</b> 寫一句關於你自己的話，或它讓你想到什麼（選填）</button>
              <template v-else>
                <label class="mine__label zh" :for="'note' + current.id">我的句子：跟自己有關的句子最好記，中英混寫也可以</label>
                <textarea :id="'note' + current.id" v-model="note" class="input mine__note" rows="2" placeholder="寫在這裡" autocapitalize="off" spellcheck="false" />
              </template>
            </section>

            <button class="btn btn--primary btn--block zh" @click="nextWord">
              {{ matchNext ? '先連連看' : meetIndex + 1 < list.length ? '下一個字' : '開始回想' }}
            </button>
            <button class="btn btn--quiet btn--sm lab__skip zh" @click="skipPhase">跳過這個階段</button>
          </template>
        </template>

        <!-- ================= MATCH ================= -->
        <template v-else-if="stage === 'match'">
          <div class="phase">
            <span class="phase__t">連連看</span>
            <span class="dim zh">剛剛那幾個字，配得起來嗎？</span>
          </div>
          <MatchPairs :words="matchWords" :seed="meetIndex + 3" :count="matchWords.length" @done="onMatchDone" />
        </template>

        <!-- ================= RECALL ================= -->
        <template v-else-if="stage === 'recall' && recallWord">
          <div class="phase">
            <span class="phase__t">{{ recallItem.graded ? '回想挑戰' : '再拼一次' }}</span>
            <span class="dim zh">{{ recallItem.graded ? '把剛學的字拼回句子裡' : '這題不計分，拼對就好' }}</span>
          </div>
          <WordGame
            :key="recallIndex + ':' + recallItem.id"
            :word="recallWord"
            :mode="recallItem.mode"
            :pool="pool"
            :seed="recallItem.id * 13 + recallIndex"
            :graded="recallItem.graded"
            @answer="onAnswer"
            @next="onRecallNext"
          />
        </template>

        <!-- ================= DONE ================= -->
        <section v-else-if="stage === 'done'" class="done">
          <div class="done__stickers">
            <span v-for="w in list" :key="w.id" class="lt sticker" :class="firstTry.get(w.id) === false ? 'lt--bad' : 'lt--good'">{{ w.headword }}</span>
          </div>
          <h2 class="done__title zh">今天的新字都見過了</h2>
          <p class="done__desc zh">
            第一次回想答對 <b class="num">{{ correctFirst }}</b> / <span class="num">{{ list.length }}</span>。
            答錯的字{{ nextDay }}會先回來，答對的過幾天再考你——每次都會換一種更難的考法。
          </p>
          <button class="btn btn--primary btn--block zh" @click="goNext">下一節</button>
        </section>
      </main>
    </DataGate>
  </div>
</template>

<style scoped>
.view { min-height: 100dvh; }
.lab { display: flex; flex-direction: column; gap: var(--sp-4); padding-bottom: calc(env(safe-area-inset-bottom) + var(--sp-6)); }
.phase { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-2); font-size: var(--step--2); }
.phase__t { font-size: var(--step-1); font-weight: 700; color: var(--ink); }
.lab__skip { align-self: center; }

/* guess */
.guess { display: flex; flex-direction: column; gap: var(--sp-3); animation: rise 0.2s ease-out; }
.guess__ask { font-weight: 700; font-size: var(--step-0); }
.guess__card { padding: var(--sp-5) var(--sp-4); display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); }
.guess__sent { font-family: var(--font-word); font-size: var(--step-1); line-height: 1.5; text-align: center; }
.guess__sent :deep(mark), .ex__en :deep(mark) { background: var(--sun-wash); color: inherit; padding: 0 4px; border-radius: 6px; font-weight: 700; box-shadow: inset 0 -2px 0 var(--sun); }
.guess__opts { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.gopt { min-height: 64px; padding: 8px; font-weight: 600; font-size: var(--step-0); line-height: 1.3; }
.gopt--right { animation: pop-in 0.25s; }
.gopt--wrong { animation: shake 0.3s; }
.guess__skip { align-self: center; }
.guess__ans { font-size: var(--step-1); }

/* meet */
.meet { padding: var(--sp-4) var(--sp-4) var(--sp-5); display: flex; flex-direction: column; gap: var(--sp-4); }
.meet__top { display: flex; align-items: center; justify-content: center; gap: var(--sp-4); min-height: 56px; }
.meet__sound { display: flex; align-items: center; gap: var(--sp-3); }
.meet__ipa { color: var(--ink-2); font-size: var(--step-0); font-family: var(--font-word); }
.meet__means { display: flex; flex-direction: column; gap: 6px; align-items: center; }
.meet__means li { display: flex; gap: 8px; align-items: baseline; font-size: var(--step-1); font-weight: 700; }
.pos { font-size: var(--step--1); color: var(--ink-3); font-weight: 500; font-family: var(--font-word); }
.meet__ex { display: flex; flex-direction: column; gap: var(--sp-3); padding-top: var(--sp-4); border-top: 0.5px solid var(--rule); }
.ex__row { display: flex; align-items: flex-start; gap: var(--sp-2); justify-content: space-between; }
.ex__en { font-family: var(--font-word); font-size: var(--step-1); line-height: 1.5; }
.ex__zh { font-size: var(--step--1); color: var(--ink-2); margin-top: 2px; }

/* 字網: one panel, a plain list inside — not cards in cards */
.web { display: flex; flex-direction: column; gap: var(--sp-4); padding: var(--sp-4); }
.web__t { font-size: var(--step-0); font-weight: 700; }
.web__t .dim { font-weight: 400; font-size: var(--step--2); }
.hk { display: flex; flex-direction: column; gap: 6px; }
.hk__t { font-size: var(--step--2); font-weight: 700; color: var(--ink-3); }
.hk__p { font-size: var(--step--1); line-height: 1.6; }
.hk__p--warn { padding: 8px 12px; border-radius: var(--r-inset); background: var(--amber-wash); font-size: var(--step-0); }
.hk__fam { display: flex; flex-wrap: wrap; gap: 8px; }
.fam { display: inline-flex; align-items: baseline; gap: 6px; padding: 5px 12px; border-radius: 999px; background: var(--surface-2); font-family: var(--font-word); box-shadow: none; }
.fam--me { background: var(--sun-wash); }
.fam i { font-style: normal; font-family: var(--font-zh); font-size: var(--step--2); font-weight: 700; color: var(--pen); }
.fam__zh { font-size: var(--step--2); color: var(--ink-2); }
.hk__col { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: var(--step-0); }
.hk__col b { font-weight: 600; }
.hk__col :deep(mark) { background: none; color: var(--pen); font-weight: 700; }
.hk__col .audio { margin-left: auto; }
.en { font-family: var(--font-word); }

.mine { display: flex; flex-direction: column; gap: 6px; }
.mine__open { text-align: left; padding: 12px 14px; border-radius: var(--radius); border: 1.5px dashed var(--rule-strong); color: var(--ink-2); font-size: var(--step--1); }
.mine__label { font-size: var(--step--1); color: var(--ink-2); }
.mine__note { font-family: var(--font-word); font-size: var(--step-0); resize: none; }

.done { display: flex; flex-direction: column; align-items: center; gap: var(--sp-4); text-align: center; padding-top: var(--sp-5); }
.done__stickers { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 8px; }
.sticker { font-size: var(--step-1); animation: pop-in 0.35s both; }
.done__title { font-size: var(--step-2); font-weight: 800; }
.done__desc { font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; max-width: 32ch; }
</style>
