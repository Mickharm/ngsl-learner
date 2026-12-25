# The robot (`npm run play`)

It plays whole days of the **built** app in a real browser, as a learner would, in front of a server made up
here, and checks a great deal on the way. `../play.mjs` is the day loop; what is particular to a station is in
that station's module.

| file | what |
|---|---|
| `core.mjs` | options, the fake server and its data, browser, clock, a second device, `state()`, `check()`, `shot()`, errors. Its header lists what is on `ctx`, the one object every function is handed |
| `watch.mjs` | what must hold after every answer, on any screen (below) |
| `follow.mjs` | the example question after a mistake, answered from the content; what the lesson data says is right |
| `thumb.mjs` | the hurried thumb: presses what can be pressed until the screen moves on |
| `words.mjs` | every vocabulary task (`playWord`), the screens of several words, 複習 and its warm-up, 新單字 |
| `stock.mjs` | 大掃除 (/stock), played by `words.mjs` after the last day |
| `read.mjs` · `lesson.mjs` · `listen.mjs` | 影集, 故事 · 文法, 拼字規律, 基礎知識, 字首字尾, 主題對話 · 聽力 |
| `exam.mjs` | the round and its paper |
| `home.mjs` | signing in, the next morning, the home screen, 今天到這裡, 本期觀察, 這次改了什麼, the pages around the day |
| `devices.mjs` | two devices; v8 updated to v9 in the middle of a day |

## What to run

    npm run build                                       # or your own folder, and DIST=/tmp/mine
    node scripts/play.mjs                               # six days, the stations in any order
    DAYS=3,5,3 node scripts/play.mjs                    # three days, five days off, three more
    DAYS=2,120,2 node scripts/play.mjs                  # four months off
    PLAY=wrong DAYS=1 node scripts/play.mjs             # a day of wrong answers only (PLAY=right: of right ones)
    PART=round node scripts/play.mjs                    # 236 points → 250 → the paper, put off, half, the rest → round two
    PART=two node scripts/play.mjs                      # a paper offline on one device, a lesson and a clip on the other
    PART=update node scripts/play.mjs                   # v8 → v9 in mid-review, with answers not sent yet; needs a v8 build (V8)
    PART=update2 node scripts/play.mjs                  # … after v8's lesson of the day
    ONLY=spelling node scripts/play.mjs                 # one station or type
    SKIP=review,learn,listen,lesson,read DAYS=1 node scripts/play.mjs    # none: the pages around the day (練習, 大掃除, 統計 …)

Several at once need a `PORT` each, ten apart (a second device's build takes the next one), and a build nobody else
is writing to: `npx vite build --outDir /tmp/mine --emptyOutDir`.

**`ONLY`** takes a station (`review learn listen lesson read`: what the day gives) or a type (`grammar spelling
essentials parts series story talk`: the turn is set so that the first day has it). It is opened from its row, played
to its end, has to be ticked then, and hands on. `DAYS=3`: three days that have it. `SKIP=review,talk` is the
opposite: whole days with those ticked.

**What an ordinary day does to a station** besides playing it (`CUTS=0`: none of it): the page is loaded again in the
middle of each (新單字: once the first word is learned); now and then it is left by the ✕ for another one and gone
back to; now and then 今天到這裡 is looked at, or the day ends there with stations left. `ORDER=app` follows 下一站
instead of going in any order.

## After every answer (`watch.mjs`)

The page itself writes down every answer sheet, reason, example and press, so nothing is missed by a robot that
looks a moment late. One check a rule and screen, at the end of the run, with the first cases:

- a wrong answer has exactly one `data-reason`, 1 to 26 characters (counted as `test-tips.mjs` does: no spaces, no
  English), or a `data-evidence`;
- one `data-follow` at most follows a mistake;
- no request to Gemini unless 問老師 was tapped or the screen is one that lives of it (主題對話, 寫作 …);
- nothing is wider than the screen; there is one `data-next`, a tap in its middle lands on it (it may be scrolled
  to), and it is 44 points high at whatever `VIEW` is. (It counts where a tap goes, not what is painted.)

`core.mjs` adds: no console error, no uncaught exception, nothing from YouTube.

## A station's module

`scripts/robot/<name>.mjs`, imported in `play.mjs` and listed in its `MODULES` (hooks are called in that order).
Every export is optional; `day` = `{ d, date, tag, nth, away, s }`, `s` being `state()` as the day was opened, `away`
the days off before it.

```js
export function init (ctx) { ctx.clips = { played: 0 } }      // what it remembers: on ctx, under its own name
export const players = { spelling: playSpelling }             // { station or type: async (ctx, day, station) }, from the home screen
export const screens = { '/spelling': async ctx => true }     // the app went there by itself (下一站); without it the robot goes home and in again
export const moves = [bubble]                                 // async ctx => 'what was done', or null: not my screen
export const truthOf = ref => ({ texts: ['name'] })           // what is right for a question of its own, by data-ref: for the examples
export async function morning (ctx, day) {}                   // the day is open, nothing played yet
export async function evening (ctx, day) {}                   // the day is over (some stations may be left)
export async function afterwards (ctx) {}                     // after the last day
export function finish (ctx) {}                               // totals; leave out what needs a whole run on ctx.opt.only
```

- Without a player the thumb plays the station, by the attributes of the spec (`data-opt` in a `data-q` that asks,
  `data-next`, `data-act`). That shows it can be got through, not that it marks right.
- A player opens its station with `await ctx.openStation('lesson')` and may stop anywhere: the thumb goes on to the
  station's end (ticked, `data-act="next-station"` on the screen). Forty looks at a screen that does not change, over
  six seconds in which nothing is playing, fail the run; so do 400 presses that change something but lead no
  further (no other step, question or count).
- The station may have been begun (`station.state === 'part'`): from another one the day loop looks in and does a
  little of it, by the thumb. A check that counts the whole of a station has to allow for that.
- **Between two questions a player calls `if (await ctx.between()) …`**: that is where the day loop loads the page
  again or goes to another station and back. True: the page is a new one, on the same station; read it again.
- The example question after a mistake is `await ctx.playFollow()` (null when none is open): build, hear and pick,
  right or wrong as `PLAY` wants, its mark compared with the content. The thumb calls it before any `move`. What the
  lesson and word data do not say is asked of `truthOf`: `{ texts }`, the right options, `{ word }` or `{ pieces }`,
  what is to be built. Examples answered blindly are listed at the end of the run.
- `ctx.wantsRight()` says whether the next answer is to be a right one. A player asks it for every answer, also the
  ones it has special plans for: a day of `PLAY=wrong` has to be all wrong. (The thumb knows no answers: a station
  without a player is answered at random, whatever `PLAY` says.)
- `await ctx.held()` waits until the app takes taps again (`lib/tapGuard.js`), instead of sleeping.
- `await ctx.wider()` is by how many px the page is too wide, `widest()` what makes it so. Not `scrollWidth -
  innerWidth`: that is always 0 here, as a phone zooms out until the page fits.
- `check(name, pass, detail)`: the name says what must hold (begin it with `day.tag`), the detail what was seen.
- Dice are `ctx.chance(p)` and `ctx.rand()`. The app's own shuffles and the timing are not seeded: two runs of
  one `SEED` are alike, not the same, and on a run of one day the totals that count how the dice fell (kinds of
  task, causes, ways of being wrong) can fail by luck.
- Wait for the page (`waitFor`, `waitForFunction`), not for time.

## How the right answer is found

From the content in `src/data`, never from what the app holds to be right (a class, an attribute, a store): the
player reads the question off the screen, looks up where it comes from, answers right — or wrong, on purpose,
`WRONG` of the time — and compares the app's mark with what it meant.

- A word task: `solve(ctx, await readTask(ctx))`. `ctx.dict.cuts` has every example sentence of the word data, by
  what stands before and after the gap; `frames` the collocations, with their Chinese; `glossesOf(id)` and
  `fullOf(id)` are the meanings the way options show them.
- A lesson question: `ctx.known()` has `asked`, the right texts of every question of the grammar points, the basics
  and their tips by its stem, `right`, every English sentence known to be right, and `zhOf`, the Chinese of the words'
  sentences. Look things up by `ctx.keyOf(text)`.
- What was heard: `await ctx.heard(n)`, the last n lines of `window.__ttsTrace`: `{ text, word, part, voice, at, ended }`,
  one a clip as it starts. (`window.__tts.spoken` only has what the device's own voice would have said, which is next
  to nothing now that words and sentences are recorded.) Recordings are played five times as fast (`SPEED`).

## The server

`seedServer` in `core.mjs`. The run starts on Thursday 3 December 2026, 09:00 (`FROM=4`: the Monday), and
`page.clock` moves it on. The learner has 150 words on all rungs (90 from lessons, 60 from a placement test), two
more whose next task is a collocation with two right answers, a pile of 100 old cards (half of them rows of the
old format), three days of `daily_log`, two weekly papers of v8, five grammar points, a cap of 24 and a stub Gemini
key. `ctx.db[table]` is what the server holds now: the app's writes land there and a reload reads them back, so a
check can look at the row (`ctx.db.error_log`), and `morning` may change rows and reload. A condition PostgREST has
and `meets()` does not know throws. A table that is not in `ctx.db` reads as empty; one whose rows are updated in
place needs its key in `TABLES`. An insert of a row that is there is refused (409), as by the real table.
`coach_notes` answers as the real one does, with row-level security. Gemini (`answerGemini`) gives the tutor's three
lines, and speech with `AUDIO=1`; everything else gets a 503, which the app has to cope with — unless a module plays
the model: `ctx.ai.replies.push(prompt => ({ … }))`, null for what it does not answer (主題對話: a turn, the report).
Only the web fonts come from outside (Google): without a connection `no console errors` fails.

`openDevice(ctx, { name })` is a second phone on the same server, a ctx of its own (`dev.page`, `dev.state()` …) for
every function here; `dev.offline(true)` takes its connection away, `dist` gives it another build.

## Environment

| | |
|---|---|
| `DIST` `PORT` `V8` | the build (`dist`; a folder of the repo or an absolute path; a development build also has Vue's warnings checked) · 4179 · a build of v8 (`/tmp/ngsl-v8-base`) |
| `PART` | `round` `two` `update` `update2` (above); none: days |
| `DAYS` `FROM` `WHO` `SEED` | days, or days on, off, on … with commas (6; 1 with ONLY) · days after 12/3 to start on (0) · learner 0–2 · dice (1) |
| `PLAY` `WRONG` | `right` `wrong` `mixed` · of mixed, the share answered wrong (0.25) |
| `ONLY` `SKIP` `ORDER` `CUTS` | one station or type · stations ticked unplayed, with commas · `app`: as 下一站 leads · `0`: no reload, no leaving, no early end |
| `ROUNDS` `STEPS` | most stations a day (20) · most presses a station (6000) |
| `BROWSER` `PW_MODULE` | `webkit` for Safari's engine · a newer Playwright's `index.mjs`, when the installed WebKit needs one |
| `CHROME_PATH` `WEBKIT_PATH` | another browser binary |
| `VIEW` `SCALE` | `390x844` (iPhone SE: `375x667`) · 2 (3 for WebKit) |
| `SPEED` | recordings are played this many times as fast (5; 1 with `AUDIO`) |
| `AUDIO` `TTS_MS` `TTS_RPM` `TTS_MODELS` | `1` plays as iOS 27, no system voice, and reports how long sentences waited · how long the model takes · its limit a minute · how many models |
| `TAP` `PACE` | `1` presses speakers and listens · ms of reading before an answer (450 or more: the paper takes no quicker tap) |
| `SHOTS` `FULL` | folder for a screenshot of every new kind of screen · `1`: long pages whole as well |
| `TRACE` `TTSLOG` `CHECKLOG` | the first n presses of a station printed · file for the speech log · file for every check, as JSON, to compare two runs |
| `SOUND` | `1` leaves the sound on |

**The robot is silent, and has to stay so: somebody is using the machine it runs on.** Headless Chromium has no
sound; for WebKit, which has no such switch, `mute()` in `core.mjs` sets the gain to zero just before the speaker.
Clips still load, play to their end and report it. Never `headless: false`, no `SOUND=1` in a test.
