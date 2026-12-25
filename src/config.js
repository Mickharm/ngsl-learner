/**
 * Public runtime configuration.
 *
 * The Supabase URL and publishable key are safe in a client bundle by design —
 * every table is guarded by Row Level Security, so this key alone grants
 * nothing. The *secret* key must never appear in this repository.
 *
 * Values can be overridden at build time with VITE_ env vars if you ever move
 * to a different Supabase project.
 */

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://hlwmqtbgpconoclmxwll.supabase.co'

export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_XkY-88x21b4zaC-thoAIiw_YJErlg2k'

/**
 * The people this instance is for. Public signup is turned off in
 * Supabase, so the login screen can present names instead of asking anyone to
 * remember an email address — the address is an implementation detail.
 *
 * v7: `avatar` is the pixel character drawn for each learner — the two people
 * and the cat of the household's finance app.
 * 玟廷 (added in v4) was left out of v7.0 and is back in v7.0.1 at the
 * owner's request, with the cat as her character; her account and data in
 * Supabase were never touched. `firstUse` shows the one-time "set a password"
 * link on her password screen (v4): it only works while sign-up is enabled in
 * Supabase, and is harmless once her account exists.
 */
export const PROFILES = Object.freeze([
  { name: 'Dai', email: 'dai@ngsl.app', accent: 'blue', avatar: 'him' },
  { name: 'Xin', email: 'xin@ngsl.app', accent: 'pink', avatar: 'her' },
  { name: '玟廷', email: 'wenting@ngsl.app', accent: 'yellow', avatar: 'cat', firstUse: true }
])

export const APP_NAME = 'NGSL Learner'
export const TOTAL_WORDS = 2801

export const BANDS = Object.freeze({
  B1: { key: 'B1', label: 'B1', range: [1, 1000], desc: '最高頻 1000 字' },
  B2: { key: 'B2', label: 'B2', range: [1001, 2000], desc: '次高頻 1000 字' },
  B3: { key: 'B3', label: 'B3', range: [2001, 2801], desc: '進階 801 字' }
})

/** Words per unlockable stage. */
export const STAGE_SIZE = 50

/** A stage unlocks the next one once this share of its cards has graduated. */
export const STAGE_UNLOCK_RATIO = 0.8

/**
 * How many words past the placement frontier the learner takes on.
 *
 * Not a preference — a capacity ceiling. Simulating the real scheduler shows a
 * learner who forgets a quarter of the time can hold roughly 1,200-1,500 cards
 * in active rotation at 60 reviews a day; past that the queue accrues a
 * backlog that never clears. Words below the frontier are cheap (they sit on
 * long verification intervals), so the budget is spent on what comes after it.
 */
export const WORDS_PER_PHASE = 1500

export const DEFAULT_SETTINGS = Object.freeze({
  // 8/day finishes 1,500 words in about six months and keeps the review queue
  // convergent. 20/day - what both learners had set - does not.
  newPerDay: 8,
  reviewCap: 60,
  // lower today's new words when the review queue or recent recall says so (lib/pacing.js)
  autoPace: true,
  ttsRate: 0.9,
  ttsVoiceURI: '',
  // Units of leading silence inside each utterance. The OS audio stream loses
  // its first 100-300 ms while it opens, so without this the ramp eats the
  // first syllable instead of a pause. Device-dependent, hence a setting.
  ttsLeadIn: 2,
  autoPlayAudio: true,
  // After a right answer, move on by itself once the explanation has had time
  // to be read (a countdown on 繼續; touching the sheet stops it). A wrong
  // answer never moves on by itself.
  autoAdvance: true,
  clozeRatio: 0.35,
  theme: 'system',
  articleTopics: ['daily', 'travel', 'work'],
  geminiKey: '',
  geminiModel: 'gemini-1.5-flash',
  showIntervalHints: true,
  grammarPerDay: 1,
  // Highest NGSL rank this phase covers. 0 means "no ceiling", which is what
  // an account that has not been placed yet gets.
  targetWords: 0,
  // v9: what the learner has done rather than set. Here because these are synced; two copies are merged key by key
  // (lib/settingsMerge.js), so neither a late save nor a tab still running v8 can move them back.
  rounds: [],                          // finished papers, one row each (lib/round.js)
  exams: [],                           // the weekly papers of v7 and v8: shown in 統計, never added to
  turns: { lesson: 0, read: 0 },       // how many turns 今日一課 and 讀・看・說 have taken (lib/day.js)
  listen: { lv: 1, at: 0, log: [], seen: {} },   // the listening ladder
  paperLater: 0,                       // the round whose paper was put off with 今天先照常練習
  news: 0,                             // the version whose 「這次改了什麼」 has been read (lib/news.js)
  wipedAt: 0                           // when the progress was last cleared (清空進度)
})
