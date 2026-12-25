<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useProgress, todayKey } from '@/stores/progress'
import { useWords } from '@/stores/words'
import { GRAMMAR_BY_ID } from '@/data/grammar'
import { modeFor } from '@/lib/wordsrs'
import { summarize, LEECH_AT } from '@/lib/explain'
import { clozeVariants } from '@/lib/tasks'
import { contrastRound } from '@/lib/confusion'
import { layoutPart2 } from '@/lib/part2'
import { KIND_LABEL } from '@/data/part2'
import { speak, prefetch } from '@/lib/tts'
import { useSettings } from '@/stores/settings'
import { sfx, buzz } from '@/lib/sfx'
import WordGame from '@/components/games/WordGame.vue'
import AudioButton from '@/components/AudioButton.vue'
import DataGate from '@/components/DataGate.vue'
import SessionHeader from '@/components/SessionHeader.vue'
import WordSheet from '@/components/ui/WordSheet.vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import Phrases from '@/components/ui/Phrases.vue'
import { LESSONS, lessonTo } from '@/composables/useLessonKinds'
import { drillFocus } from '@/lib/chrome'

/**
 * 錯題本: every kind of mistake the app records has a place here and a way out of here. A place to look something up
 * or to practise it once more when one feels like it, not a list of debts (v9): nothing red, no number on the tab bar.
 *
 *   忘過的字  words with open misses — drill them with the review games
 *   搞混的字  pairs of words taken for each other — a head-to-head drill
 *             (lib/confusion.js); two clean rounds retire a pair
 *   沒聽出來  words and 應答 items missed by ear — hear them again; they
 *             also lead the next round of 聽單字與句子
 *   題目      reading / talk answers with their explanations, and lessons
 *             that were failed and not passed since
 */
const progress = useProgress()
const words = useWords()
const settings = useSettings()

const picked = ref('')          // the page of the notebook, once one has been picked by hand
const sheet = ref(null)         // the word whose whole card is open
const drilling = ref(false)
const ended = ref(null)         // { words, right }: a drill has just been played to its end
const queue = ref([])
const step = ref(0)
const fixed = ref(new Set())     // the words answered right in this drill (a word asked three times counts once)

const trouble = computed(() =>
  progress.troubleWords
    .map(c => ({ card: c, word: words.get(c.wordId) }))
    .filter(x => x.word)
)
const grouped = computed(() => {
  const g = { grammar: [], article: [], cloze: [], word: [], write: [] }
  for (const e of progress.errors) (g[e.kind] ||= []).push(e)
  return g
})
const talkErrors = computed(() => (grouped.value.write || []).filter(e => e.payload?.better).slice(0, 30))
const current = computed(() => queue.value[step.value] || null)

/**
 * Drilling the notebook is extra practice, not a review: each word already
 * gets its one scheduled review a day, and a second, self-graded one here used
 * to push intervals around on the strength of a card the learner had just been
 * shown. So the drill uses the same games, at the word's own rung (recall at
 * least), and a correct answer only clears the word's open mistakes.
 */
function run (list, title) {
  queue.value = list.filter(q => q.word?.meanings?.length)
  drillTitle.value = title
  step.value = 0
  fixed.value = new Set()
  ended.value = null
  drilling.value = queue.value.length > 0
}
const drillTitle = ref('')
/** One drill takes twenty words, the most forgotten first. A question with its explanation: some twelve seconds. */
const DRILL = 20
const minutesOf = n => Math.max(1, Math.round(n * 12 / 60))
function startDrill () {
  run(trouble.value.slice(0, DRILL).map(t => {
    const m = modeFor(progress.cardOf(t.word.id), t.word)
    return { word: t.word, mode: !m || m === 'meaning' || m === 'listen' ? 'recall' : m }
  }), '忘過的字')
}

/* ---------------- v7 診斷: what KIND of mistake, and a drill for that kind ----------------
 *
 * "常錯的題目就是那幾個，又不知道訣竅." A list of missed words says which
 * words; it does not say that eight of the twelve were the same mistake.
 * Every miss is logged with its cause (lib/explain.js), so the notebook can
 * open on the pattern — and the drill for a cause asks the words that were
 * missed that way, in the task that trains exactly that.
 */
const dx = computed(() => summarize(progress.missLog, { now: progress.now }))
const causes = computed(() => dx.value.causes.slice(0, 4))
const spellable = w => /^[a-z]+$/i.test(w?.headword || '')
/** The task that trains a cause, for one word: [{ word, mode, variant }] */
function cureFor (key, w) {
  if (key === 'family') {
    const top = clozeVariants(w, words.forms, words.find)
    const variant = ['pos', 'form'].find(v => top.includes(v))
    return variant ? [{ word: w, mode: 'cloze', variant }] : [{ word: w, mode: 'recall' }]
  }
  if (key === 'spelling' || key === 'recall' || key === 'form') return [{ word: w, mode: spellable(w) ? 'spell' : 'recall' }]
  if (key === 'listening') return [{ word: w, mode: 'listen' }, { word: w, mode: 'dictation' }]
  if (key === 'unknown') return [{ word: w, mode: 'meaning' }, { word: w, mode: spellable(w) ? 'spell' : 'recall' }]
  return [{ word: w, mode: 'recall' }]           // lookalike, meaning: pick it out of a sentence
}
function drillCause (c) {
  run(words.getMany(c.wordIds.slice(0, 10)).flatMap(w => cureFor(c.key, w)), c.label)
}
/** Leeches: three different tasks in a row for each — recognise it, pick it, build it. */
const leeches = computed(() => progress.leeches.map(c => ({ card: c, word: words.get(c.wordId) })).filter(x => x.word?.meanings?.length))
/** One drill takes this many of them (three tasks each); the card shows these, the list under it has them all. */
const LEECH_DRILL = 6
function drillLeeches () {
  run(leeches.value.slice(0, LEECH_DRILL).flatMap(x => [
    { word: x.word, mode: 'meaning' }, { word: x.word, mode: 'recall' }, { word: x.word, mode: spellable(x.word) ? 'spell' : 'recall' }
  ]), '三種方式各練一次')
}
function onAnswer (a) {
  if (a.correct) { progress.clearWordErrors(current.value.word.id); fixed.value = new Set(fixed.value).add(current.value.word.id) }
}
function next () {
  if (step.value + 1 < queue.value.length) { step.value++; return }
  ended.value = { words: new Set(queue.value.map(q => q.word.id)).size, right: fixed.value.size }
  drilling.value = false
  sfx('win')
}

/* ---------------- 易混淆: pairs, and the head-to-head drill ---------------- */

const short = w => (w?.meanings?.[0]?.zh || '').replace(/[（(][^）)]*[）)]/g, '').split(/[;；]/)[0].trim()
const daySeed = () => Number(todayKey().replace(/-/g, '')) % 100000
/** Only pairs that can be drilled fairly are listed (progress.drillablePairs), so the count is honest. */
const pairs = computed(() => progress.drillablePairs.map(r => ({ ...r, wa: words.get(r.a), wb: words.get(r.b) })))

/** Pairs in one drill, six quick questions each: some forty seconds a pair. */
const VS_PAIRS = 5
const vs = ref(null)   // { rounds, pair, item, picked, settled, missed:Set, cleared }
const vsRound = computed(() => vs.value?.rounds[vs.value.pair] || null)
// a drill (either kind) has the screen to itself: no tab bar over its last buttons (lib/chrome.js)
watch(() => (drilling.value && !!queue.value.length) || !!vs.value || !!ended.value, on => { drillFocus.value = on }, { immediate: true })
onUnmounted(() => { drillFocus.value = false })
const vsItem = computed(() => vsRound.value?.items[vs.value.item] || null)
const vsTotal = computed(() => vs.value?.rounds.reduce((n, r) => n + r.items.length, 0) || 0)
const vsDone = computed(() => {
  if (!vs.value) return 0
  let n = vs.value.item
  for (let i = 0; i < vs.value.pair; i++) n += vs.value.rounds[i].items.length
  return n
})

function say (text) {
  if (text) speak(text, { rate: settings.state.ttsRate, voiceURI: settings.state.ttsVoiceURI, leadIn: settings.state.ttsLeadIn })
}
function startVs () {
  const rounds = contrastRound(progress.confusedPairs, id => words.get(id), { maxPairs: VS_PAIRS, seed: daySeed() + Object.keys(progress.confusions).length })
  if (!rounds.length) return
  vs.value = { rounds, pair: 0, item: 0, picked: null, settled: false, missed: false, cleared: 0, finished: false }
  // v7.3: the gap sentence now rotates among the word's sentences, so the day's plan does not hold it: fetch the drill's own
  prefetch([...new Set(rounds.flatMap(r => r.items.flatMap(it => [it.say, it.full])).filter(Boolean))], { urgent: true })
  say(rounds[0].items[0].say)
}
function pickVs (i) {
  const v = vs.value
  if (!v || v.settled) return
  const it = vsItem.value
  const ok = i === it.answer
  sfx(ok ? 'good' : 'bad')
  if (!ok) { buzz(40); progress.noteConfusion(it.targetId, it.otherId) }
  vs.value = { ...v, picked: i, settled: true, missed: v.missed || !ok }
  if (it.kind === 'gap') say(it.full)
}
function nextVs () {
  const v = vs.value
  if (!v) return
  const round = vsRound.value
  if (v.item + 1 < round.items.length) {
    vs.value = { ...v, item: v.item + 1, picked: null, settled: false }
  } else {
    // the pair's round is over: a clean one counts toward retiring it
    let cleared = v.cleared
    if (!v.missed) { progress.settlePair(round.a, round.b); cleared++ }
    if (v.pair + 1 < v.rounds.length) vs.value = { ...v, pair: v.pair + 1, item: 0, picked: null, settled: false, missed: false, cleared }
    else { vs.value = { ...v, cleared, finished: true }; sfx('win'); return }
  }
  say(vsItem.value?.say)
}

/* ---------------- 聽力 ---------------- */

const heard = computed(() => progress.listenErrors.map(e => ({ ...e, word: words.get(e.wordId) })))
const missed2 = computed(() => progress.part2Missed.map(it => layoutPart2(it, 1)))
const shown = ref(new Set())
const show = id => { shown.value = new Set(shown.value).add(id) }
const listenCount = computed(() => heard.value.length + missed2.value.length)

/* ---------------- questions, and lessons not passed yet ---------------- */

const units = computed(() => progress.unitErrors.map(e => {
  const kind = LESSONS.find(k => k.error === e.kind)
  return kind && { id: e.id, kind: kind.title, title: e.payload?.title || e.ref_id, right: e.payload?.correct, total: e.payload?.total, to: lessonTo(kind, e.ref_id) }
}).filter(Boolean))
const points = computed(() => (grouped.value.grammar || []).filter(e => GRAMMAR_BY_ID[e.ref_id]).map(e => ({
  id: e.id, kind: '文法', title: GRAMMAR_BY_ID[e.ref_id].title, right: e.payload?.correct, total: e.payload?.total, to: lessonTo(LESSONS[0], e.ref_id)
})))
const again = computed(() => [...units.value, ...points.value])
const reading = computed(() => (grouped.value.article || []).filter(e => e.payload?.q))
const qCount = computed(() => again.value.length + reading.value.length + talkErrors.value.length)

/* ---------------- the pages of the notebook ---------------- */

const tabs = computed(() => [
  { key: 'words', label: '忘過的字', n: trouble.value.length },
  { key: 'pairs', label: '搞混的字', n: pairs.value.length },
  { key: 'listen', label: '沒聽出來', n: listenCount.value },
  { key: 'qs', label: '題目', n: qCount.value }
])
/** It opens where there is something. */
const tab = computed(() => picked.value || tabs.value.find(t => t.n || (t.key === 'words' && dx.value.total))?.key || 'words')
const allWords = ref(false)
const LISTED = 20
const listed = computed(() => (allWords.value ? trouble.value : trouble.value.slice(0, LISTED)))
</script>
<template>
  <!-- ============ a drill with the review games ============ -->
  <div v-if="drilling && current" class="view">
    <SessionHeader :title="drillTitle" :current="step + 1" :total="queue.length" exit-label="結束練習" :exit-action="() => { drilling = false }" />
    <main class="shell run">
      <WordGame
        :key="step + ':' + current.word.id"
        :word="current.word"
        :mode="current.mode"
        :variant="current.variant || ''"
        :seed="current.word.id * 17 + step"
        :turn="step"
        src="notebook"
        @answer="onAnswer"
        @next="next"
      />
      <p v-if="!step" class="small zh run__n">這是多練的，不影響每天的複習。</p>
    </main>
  </div>

  <!-- ============ two words, head to head ============ -->
  <div v-else-if="vs && vsItem && !vs.finished" class="view">
    <SessionHeader title="分清楚兩個字" :current="vsDone + 1" :total="vsTotal" exit-label="結束練習" :exit-action="() => { vs = null }" />
    <main class="shell run">
      <div class="vs__pair zh">
        <span>{{ words.get(vsRound.a)?.headword }}</span><i>還是</i><span>{{ words.get(vsRound.b)?.headword }}</span>
      </div>

      <div class="vs__q card">
        <p class="vs__kind zh">{{ vsItem.kind === 'zh→word' ? '這個意思是哪一個字？' : vsItem.kind === 'word→zh' ? '這個字是哪一個意思？' : '空格裡是哪一個字？' }}</p>
        <p class="vs__prompt" :class="{ zh: vsItem.kind === 'zh→word' }">
          {{ vsItem.prompt }}
          <AudioButton v-if="vsItem.say" :text="vsItem.say" size="sm" />
        </p>
        <p v-if="vsItem.zh && vs.settled" class="vs__zh zh">{{ vsItem.zh }}</p>
      </div>

      <div class="vs__opts">
        <button
          v-for="(o, i) in vsItem.options" :key="i"
          class="opt vs__opt"
          :class="{
            'opt--right': vs.settled && i === vsItem.answer,
            'opt--wrong': vs.settled && vs.picked === i && i !== vsItem.answer,
            'opt--mute': vs.settled && vs.picked !== i && i !== vsItem.answer,
            zh: vsItem.kind === 'word→zh'
          }"
          :disabled="vs.settled"
          @click="pickVs(i)"
        >{{ o.text }}</button>
      </div>

      <template v-if="vs.settled">
        <div class="vs__key">
          <p><b>{{ words.get(vsRound.a)?.headword }}</b><span class="zh">{{ short(words.get(vsRound.a)) }}</span></p>
          <p><b>{{ words.get(vsRound.b)?.headword }}</b><span class="zh">{{ short(words.get(vsRound.b)) }}</span></p>
        </div>
        <button class="btn btn--primary btn--block zh" @click="nextVs">繼續</button>
      </template>
    </main>
  </div>

  <!-- ============ a drill is over ============ -->
  <main v-else-if="ended || vs?.finished" class="shell over">
    <div class="over__c card">
      <h1 class="over__t zh">練完了</h1>
      <template v-if="ended">
        <p class="over__n zh"><b class="num">{{ ended.words }}</b> 個字<template v-if="ended.right">，答對了 <b class="num">{{ ended.right }}</b> 個</template><template v-else>都看過一遍了</template>。</p>
        <p class="small zh">在每天的複習裡再答對兩次，就會離開錯題本。</p>
      </template>
      <template v-else>
        <p class="over__n zh"><b class="num">{{ vs.rounds.length }}</b> 組<template v-if="vs.cleared">裡，有 <b class="num">{{ vs.cleared }}</b> 組全部答對</template><template v-else>都看過一遍了</template>。</p>
        <p class="small zh">同一組連續兩次全部答對，就會離開錯題本。</p>
      </template>
      <button class="btn btn--primary btn--block zh" @click="ended = null; vs = null">回錯題本</button>
    </div>
  </main>

  <!-- ============ the notebook (a first start may get here before the words) ============ -->
  <DataGate v-else-if="!words.enriched.size" />
  <main v-else class="shell err">
    <header>
      <h1 class="page-title zh">錯題本</h1>
      <p class="small zh">想練的時候再來。記牢了，就會自己離開這裡。</p>
    </header>

    <div class="tabs" role="tablist" aria-label="錯題本的分頁">
      <button v-for="t in tabs" :key="t.key" class="tabs__b zh" role="tab" :aria-selected="tab === t.key" :data-tab="t.key" @click="picked = t.key">
        {{ t.label }}<span class="tabs__n num">{{ t.n }}</span>
      </button>
    </div>

    <!-- words -->
    <template v-if="tab === 'words'">
      <button v-if="trouble.length" class="btn btn--primary btn--block go zh" @click="startDrill">
        <span>練忘過的字</span><span class="go__n">{{ Math.min(DRILL, trouble.length) }} 個，約 {{ minutesOf(Math.min(DRILL, trouble.length)) }} 分鐘</span>
      </button>

      <!-- v7 診斷: the pattern before the list -->
      <section v-if="dx.total" class="dx card">
        <div class="head"><h2 class="sec">最常錯在哪裡</h2><span class="head__r zh">最近 30 天</span></div>
        <ul>
          <li v-for="c in causes" :key="c.key" class="dx__row">
            <span class="zh">{{ c.label }}</span>
            <span class="bar"><span class="bar__fill" :style="{ width: Math.max(4, c.share * 100) + '%' }" /></span>
            <span class="dx__n num">{{ c.n }}</span>
            <button class="dx__go zh" :disabled="!c.wordIds.length" :aria-label="`練這一類：${c.label}`" @click="drillCause(c)">練這一類</button>
          </li>
        </ul>
        <p class="small zh">{{ causes[0].tip }}</p>
      </section>

      <section v-if="leeches.length" class="lee card">
        <div class="head"><h2 class="sec">忘了三次以上</h2></div>
        <p class="lee__words"><span v-for="x in leeches.slice(0, LEECH_DRILL)" :key="x.word.id" class="lee__w">{{ x.word.headword }}</span></p>
        <p class="small zh">換三種方式各練一次：認、選、拼。</p>
        <button class="btn btn--ghost btn--block zh" @click="drillLeeches">練這 {{ Math.min(LEECH_DRILL, leeches.length) }} 個字</button>
      </section>

      <section v-if="trouble.length" class="card list">
        <ul>
          <li v-for="t in listed" :key="t.word.id" class="row1">
            <button class="row1__b" @click="sheet = t.word">
              <span class="row1__w"><b>{{ t.word.headword }}</b><span class="zh">{{ t.word.meanings?.[0]?.zh || '' }}</span></span>
              <!-- (lapses counts failures of a review only: a word missed while it was new has none) -->
              <span v-if="t.card.lapses > 0" class="row1__n zh">忘 <span class="num">{{ t.card.lapses }}</span> 次</span>
            </button>
            <AudioButton :text="t.word.headword" size="sm" />
          </li>
        </ul>
        <button v-if="trouble.length > LISTED && !allWords" class="quiet zh" @click="allWords = true">看全部 {{ trouble.length }} 個</button>
      </section>
      <div v-else class="none"><p class="none__t zh">現在沒有忘過的字</p><p class="small zh">複習時答錯的字會記在這裡。</p></div>
    </template>

    <!-- confusable pairs -->
    <template v-else-if="tab === 'pairs'">
      <button v-if="pairs.length" class="btn btn--primary btn--block go zh" @click="startVs">
        <span>分清楚它們</span><span class="go__n">{{ Math.min(VS_PAIRS, pairs.length) }} 組，約 {{ Math.max(1, Math.round(Math.min(VS_PAIRS, pairs.length) * 40 / 60)) }} 分鐘</span>
      </button>
      <section v-if="pairs.length" class="card list">
        <ul>
          <li v-for="p in pairs" :key="p.a + '-' + p.b" class="pair">
            <button class="pair__w" @click="sheet = p.wa"><b>{{ p.wa.headword }}</b><span class="zh">{{ short(p.wa) }}</span></button>
            <button class="pair__w" @click="sheet = p.wb"><b>{{ p.wb.headword }}</b><span class="zh">{{ short(p.wb) }}</span></button>
          </li>
        </ul>
      </section>
      <div v-else class="none"><p class="none__t zh">沒有搞混的字</p><p class="small zh">選成或拼成另一個字的時候，那兩個字會一起記在這裡。</p></div>
    </template>

    <!-- listening -->
    <template v-else-if="tab === 'listen'">
      <p v-if="listenCount" class="small zh">先聽，再看答案。</p>
      <section v-if="heard.length" class="card list">
        <ul>
          <li v-for="e in heard" :key="e.id" class="ear">
            <AudioButton :text="e.payload?.audio || e.word.headword" size="md" />
            <div v-if="shown.has(e.id)" class="ear__b">
              <p class="ear__en">{{ e.payload?.audio || e.word.headword }}</p>
              <p class="small zh"><b>{{ e.word.headword }}</b>，{{ short(e.word) }}</p>
            </div>
            <button v-else class="ear__show zh" @click="show(e.id)">看答案</button>
            <button v-if="shown.has(e.id)" class="ok zh" @click="progress.clearListenErrors(e.wordId)">聽懂了</button>
          </li>
        </ul>
      </section>
      <section v-if="missed2.length" class="card part">
        <div class="head"><h2 class="sec">應答聽力</h2></div>
        <div v-for="it in missed2" :key="it.id" class="q">
          <div class="q__say"><AudioButton :text="it.q" size="sm" /><p class="q__en">{{ it.q }}</p></div>
          <p class="small zh">{{ it.zh }}</p>
          <div class="q__say"><AudioButton :text="it.options[it.answer].en" size="sm" /><p class="q__en q__ok">{{ it.options[it.answer].en }}</p></div>
          <p class="small zh">{{ it.tip }}</p>
        </div>
      </section>
      <div v-if="!listenCount" class="none"><p class="none__t zh">沒有聽錯的題目</p><p class="small zh">單字、句子、應答的題目，<br>聽錯的會記在這裡。</p></div>
    </template>

    <!-- lessons to take again, and questions with their explanations -->
    <template v-else>
      <section v-if="again.length" class="card list">
        <ul>
          <li v-for="u in again" :key="u.id">
            <RouterLink :to="u.to" class="unit">
              <span class="unit__b"><span class="unit__t zh"><Phrases :text="u.title" /></span><span class="small zh">{{ u.kind }}<template v-if="u.total">，上次答對 {{ u.right }}/{{ u.total }}</template></span></span>
              <span class="unit__go zh">再上一次</span><UiIcon name="chevR" tight />
            </RouterLink>
          </li>
        </ul>
      </section>

      <section v-if="reading.length" class="card part">
        <div class="head"><h2 class="sec">閱讀</h2></div>
        <div v-for="e in reading" :key="e.id" class="q">
          <p class="q__en">{{ e.payload.q }}</p>
          <p v-if="e.payload.picked" class="q__said">{{ e.payload.picked }}</p>
          <p class="q__en q__ok">{{ e.payload.answer }}</p>
          <p v-if="e.payload.explain" class="small zh">{{ e.payload.explain }}</p>
          <button class="ok zh" @click="progress.resolveError(e.id)">懂了</button>
        </div>
      </section>

      <section v-if="talkErrors.length" class="card part">
        <div class="head"><h2 class="sec">主題對話裡可以改的句子</h2></div>
        <div v-for="e in talkErrors" :key="e.id" class="q">
          <p class="q__said">{{ e.payload.said }}</p>
          <div class="q__say"><AudioButton :text="e.payload.better" size="sm" /><p class="q__en q__ok">{{ e.payload.better }}</p></div>
          <p v-if="e.payload.explain" class="small zh">{{ e.payload.explain }}</p>
          <button class="ok zh" @click="progress.resolveError(e.id)">懂了</button>
        </div>
      </section>

      <div v-if="!qCount" class="none"><p class="none__t zh">沒有要再看的題目</p><p class="small zh">沒過的課、讀錯的題目，<br>還有對話裡可以改的句子，會記在這裡。</p></div>
    </template>

    <WordSheet v-if="sheet" :word="sheet" @close="sheet = null" />
  </main>
</template>

<style scoped>
.err { display: flex; flex-direction: column; gap: var(--sp-4); }
.small { font-size: 0.875rem; line-height: 1.6; color: var(--ink-2); }
.head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-3); }
.head__r { font-size: 0.8125rem; color: var(--ink-2); padding-right: 14px; }
.quiet { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; font-size: 0.9375rem; font-weight: 600; color: var(--pen); }

/* (on paper: it lies over the scene, and the temple ran through the words) */
.tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; padding: 3px; background: linear-gradient(var(--surface-2), var(--surface-2)), #FCF5E7; border-radius: var(--radius); }
.tabs__b { min-height: 48px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; border-radius: 9px; font-size: 0.875rem; font-weight: 600; line-height: 1.25; color: var(--ink-2); transition: background 0.15s, color 0.15s; }
.tabs__b[aria-selected="true"] { background: var(--surface-solid); color: var(--ink); box-shadow: var(--shadow-1); }
.tabs__n { font-size: 0.75rem; font-weight: 500; color: var(--ink-2); }

.go { --h: 52px; justify-content: space-between; padding: 0 22px 0 26px; font-size: 1.125rem; }
.go__n { font-size: 0.875rem; font-weight: 500; opacity: 0.8; }

/* v7 診斷 */
.dx, .lee, .part { display: flex; flex-direction: column; gap: 8px; padding: 14px 18px; }
.dx__row { display: grid; grid-template-columns: 4.4em 1fr 1.6em auto; align-items: center; gap: 10px; font-size: 0.9375rem; }
.dx__n { text-align: right; }
.dx__go { min-height: 44px; padding: 0 0 0 6px; font-size: 0.875rem; font-weight: 600; color: var(--pen); }
.dx__go:disabled { opacity: 0.35; }
.lee__words { display: flex; flex-wrap: wrap; gap: 6px; }
.lee__w { padding: 3px 11px; border-radius: 999px; background: var(--surface-2); font-family: var(--font-word); font-size: 0.9375rem; line-height: 1.5; }

/* one paper, one hairline a row */
.list { padding: 4px 18px; }
.list::after { content: none; }
.list li + li, .list .quiet { box-shadow: inset 0 0.5px 0 var(--rule); }
.row1 { display: flex; align-items: center; gap: var(--sp-2); }
.row1__b { flex: 1; min-width: 0; min-height: 58px; display: flex; align-items: center; gap: var(--sp-3); padding: 6px 0; text-align: left; }
.row1__w { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.row1__w b, .pair__w b { font-family: var(--font-word); font-size: 1.0625rem; font-weight: 600; line-height: 1.35; }
.row1__w span, .pair__w span { font-size: 0.875rem; line-height: 1.45; color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row1__n { font-size: 0.8125rem; color: var(--ink-2); white-space: nowrap; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); }
.pair__w { min-width: 0; min-height: 58px; display: flex; flex-direction: column; justify-content: center; padding: 6px 0; text-align: left; }

.ear { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--sp-3); padding: 8px 0; }
.ear__b { min-width: 0; }
.ear__en { font-family: var(--font-word); font-size: 1rem; line-height: 1.45; }
.ear__show, .ok { min-height: 44px; font-size: 0.9375rem; font-weight: 600; color: var(--pen); text-align: left; }
.ok { align-self: flex-start; padding: 0 12px 0 0; }

.unit { display: flex; align-items: center; gap: var(--sp-2); min-height: 60px; padding: 8px 0; }
.unit__b { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.unit__t { font-size: 1rem; font-weight: 600; line-height: 1.4; }
.unit__go { font-size: 0.875rem; font-weight: 600; color: var(--pen); white-space: nowrap; }
.unit .uii { color: var(--ink-3); }

.q { display: flex; flex-direction: column; gap: 4px; }
.q + .q { padding-top: 12px; box-shadow: inset 0 0.5px 0 var(--rule); }
.q__say { display: flex; align-items: center; gap: var(--sp-2); }
.q__en { font-family: var(--font-word); font-size: 1rem; line-height: 1.5; }
.q__ok { color: var(--jade); font-weight: 700; }
.q__said { font-family: var(--font-word); font-size: 0.9375rem; line-height: 1.5; color: var(--ink-2); text-decoration: line-through; text-decoration-color: var(--ink-3); }

.none { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 56px var(--sp-4); text-align: center; }
.none__t { font-size: 1.125rem; font-weight: 700; }
.none .small { max-width: 19em; text-wrap: balance; }

/* a drill has the screen to itself */
.run { display: flex; flex-direction: column; gap: var(--sp-4); }
.run__n { text-align: center; }
.over { display: grid; place-items: center; min-height: 100dvh; }
.over__c { width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 8px; padding: 26px 24px 24px; text-align: center; }
.over__t { font-size: 1.75rem; font-weight: 800; line-height: 1.3; }
.over__n { font-size: 1.125rem; line-height: 1.5; }
.over .btn { margin-top: 14px; }

/* head to head */
.vs__pair { display: flex; align-items: baseline; justify-content: center; gap: var(--sp-3); font-family: var(--font-word); font-size: 1.25rem; font-weight: 700; }
.vs__pair i { font-family: var(--font-zh); font-style: normal; font-weight: 400; font-size: 0.9375rem; color: var(--ink-2); }
.vs__q { display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-5); min-height: 148px; justify-content: center; text-align: center; }
.vs__kind { font-size: 0.9375rem; color: var(--ink-2); }
.vs__prompt { font-family: var(--font-word); font-size: 1.375rem; line-height: 1.45; display: flex; align-items: center; justify-content: center; gap: var(--sp-2); flex-wrap: wrap; }
.vs__prompt.zh { font-family: var(--font-zh); font-weight: 700; }
.vs__zh { font-size: 0.9375rem; color: var(--ink-2); }
.vs__opts { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); }
.vs__opt { min-height: 72px; justify-content: center; text-align: center; font-family: var(--font-word); font-size: 1.125rem; font-weight: 600; padding: var(--sp-3); }
.vs__opt.zh { font-family: var(--font-zh); font-size: 1rem; }
.vs__key { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border-radius: var(--r-inset); background: var(--surface-2); }
.vs__key p { display: flex; align-items: baseline; gap: 10px; font-size: 0.9375rem; }
.vs__key b { font-family: var(--font-word); font-size: 1rem; min-width: 5.5em; }
</style>
