/**
 * v9.0 — the rule card a grammar lesson opens with, and the one line shown after a mistake.
 *
 * After a mistake nobody reads an explanation, so each point is cut into the 2–5 decisions a learner has to
 * make (`subs`). A miss shows the tip of its decision and at once asks another drill of the same letter:
 * the tip therefore says what decides, never what the answer of one drill is.
 *
 *   rule      1–3 lines, at most 24 Chinese characters each (the English in backticks does not count)
 *   eg        two of the point's own examples, word for word: those are recorded
 *   subs      letter → tip, at most 26 characters
 *   drills    one letter per drill of grammar-b*.js, in the file's order
 *   extra     the same for grammar-extra-*.js
 *   more      drills written for this file, in the format of grammar-extra-*.js, at most three a point: where a
 *             sub-rule had only one drill that can be asked with one tap, or two that ask for different things
 *   moreTags  one letter per drill of `more`
 *   studio    one letter per item of grammar-studio.js, `-` where it asks for none of the sub-rules
 *
 * A drill is filed under what its WRONG options test. Changing, adding or moving a drill in one of those files
 * means looking at its letter here (scripts/test-tips.mjs).
 */
export default {
  g01: {
    rule: ['誰 → 做什麼 → 東西 → 地點 → 時間', '動詞前一定要有主詞，天氣也要說 `it`', '第二個動作前面加 `to`'],
    eg: [['I finished the report.', '我完成了報告。'], ['She sent me an email.', '她寄了一封 email 給我。']],
    subs: {
      a: '動詞前面要有一個主詞（`I`、`he`、`it`），不能省，也不能放兩個',
      b: '順序：誰 → 做什麼 → 給誰（不加 `to`）→ 東西',
      c: '東西緊跟著動詞，地點、時間放後面；動詞前不放 `very`',
      d: '主要動詞跟著時間變；第二個動作用 `to`＋原形',
      e: '`wait for`、`talk about` 才能接人或事；`discuss`、`like` 後面直接接，不能空著'
    },
    drills: 'adbbba',
    extra: 'adbdeeccbcdace',
    more: [
      {
        type: 'choice',
        q: 'My friend sent _____ from her trip.',
        options: ['a photo me', 'me a photo', 'to me a photo', 'me to a photo'],
        answer: 1,
        zh: '我朋友旅行時傳了一張照片給我。',
        explain: 'sent 後面有人也有東西時，先放人，再放東西：sent me a photo。',
        why: ['東西放前面時，人的前面要加 to：a photo to me。', '', '人緊跟在動詞後面時，前面不加 to。', 'to 放錯位置，意思變成「把我送到一張照片」。']
      }
    ],
    moreTags: 'b',
    studio: 'bcb'
  },
  g02: {
    rule: ['是什麼、怎麼樣、在哪裡：都要 `be` 動詞', '`I` 用 `am`，一個用 `is`，`you` 和多個用 `are`', '已經有動詞（`work`）就不加 `be`'],
    eg: [['I am an engineer.', '我是工程師。'], ['The keys are on the table.', '鑰匙在桌上。']],
    subs: {
      a: '主詞一個用 `is`，兩個以上用 `are`；`A and B` 算兩個',
      b: '看最前面的主詞，不看最近的字：一個 `is`，多個 `are`；`everyone` 算一個',
      c: '中文沒說「是」，英文還是要有 `is`／`are`',
      d: '後面是形容詞或地點：問句 `Is she…?`，否定 `is not`，不用 `do`',
      e: '已經有動詞（`go`、`like`）就直接用，前面不加 `am`／`is`／`are`'
    },
    drills: 'aadcee',
    extra: 'bbdeadcbddcbec',
    studio: 'c-c'
  },
  g03: {
    rule: ['每天、常常做的事，用動詞原來的樣子', '主詞是 `he`／`she`／`it`，動詞加 `s`', '否定、問句用 `do`／`does`，動詞不加 `s`'],
    eg: [['I check my email every morning.', '我每天早上收信。'], ['Water boils at 100 degrees.', '水在一百度沸騰。']],
    subs: {
      a: '主詞能換成 `he`／`she`／`it`，動詞加 `s`（`has`）；其他不加',
      b: '一般動詞的問句、否定：`he`／`she`／`it` 用 `does`，其他用 `do`，不用 `be`',
      c: '問句 `does she…`、否定 `does not`，後面的動詞用原形，不加 `s`'
    },
    drills: 'abbabc',
    extra: 'acbaaabacccabc',
    studio: '--a'
  },
  g04: {
    rule: ['`yesterday`、`last`、`ago`：用過去式', '否定、問句用 `did`，後面的動詞回到原形', '`is` 變 `was`，`are` 變 `were`'],
    eg: [['We visited Japan last year.', '我們去年去了日本。'], ['I did not receive your message.', '我沒收到你的訊息。']],
    subs: {
      a: '看到 `yesterday`、`last`、`ago` 用過去式；常用動詞多半不加 `ed`',
      b: '過去式是動詞自己變（`worked`），前面不加 `was`、`did`',
      c: '過去的問句 `did you…`、否定 `did not`，後面的動詞用原形',
      d: '形容詞、地點前面用 `was`／`were`：一個 `was`，`you` 和多個 `were`'
    },
    drills: 'bcdbca',
    extra: 'aacddbcbccddab',
    studio: 'a-a'
  },
  g05: {
    rule: ['一個要加 `a`／`an`，兩個以上加 `s`', '建議、資訊不能數：不加 `a`，不加 `s`', '能數的用 `many`，不能數的用 `much`'],
    eg: [['We received three applications.', '我們收到三份申請。'], ['She gave me some useful advice.', '她給了我一些有用的建議。']],
    subs: {
      a: '資訊、建議、家具、設備、工作、頭髮不能數，不加 `a` 或 `s`',
      b: '能數的加 `s`，用 `many`；不能數（時間、錢）用 `much`；`a lot of` 都行',
      c: '兩個以上、`one of the` 後面用複數；`people`、`children` 已是複數，不加 `s`',
      d: '只有一個：前面加 `a`／`an`，名詞不加 `s`；`every` 後面也不加 `s`'
    },
    drills: 'acacad',
    extra: 'bbaacdcdbabbac',
    studio: 'cba'
  },
  g06: {
    rule: ['第一次提到，隨便哪一個：`a`／`an`', '你我都知道是哪一個：`the`', '講整類東西：什麼都不加'],
    eg: [['I saw a dog. The dog was huge.', '我看到一隻狗。那隻狗很大。'], ['Cars are expensive in Taiwan.', '台灣的車很貴。']],
    subs: {
      a: '看下一個字的發音，不看拼字：母音開頭用 `an`，其他用 `a`',
      b: '聽的人知道是哪一個，用 `the`；第一次提到用 `a`',
      c: '`best`、`same`、`only` 指的只有一個，前面加 `the`',
      d: '整類東西、三餐、搭什麼車、上班，都不加 `a`、`the`'
    },
    drills: 'abdbcd',
    extra: 'abacddababcdab',
    studio: 'bad'
  },
  g07: {
    rule: ['時間：月份 `in`，哪一天 `on`，幾點 `at`', '地點：裡面 `in`，上面 `on`，一個點 `at`', '`next`、`last` 前面什麼都不加'],
    eg: [['The meeting is at 3 p.m. on Friday.', '會議在星期五下午三點。'], ['She was born in 1995.', '她 1995 年出生。']],
    subs: {
      a: '幾點用 `at`，哪一天用 `on`，月份、年份用 `in`',
      b: '`next`、`last` 前面不加字；只說 `night` 用 `at`，多久後用 `in`',
      c: '車站、機場這種「點」用 `at`；`home`、`work` 也是，而且不加 `the`',
      d: '樓層、公車、火車用 `on`；汽車、計程車用 `in`'
    },
    drills: 'aadaca',
    extra: 'abbbddccadcabc',
    studio: '--a'
  },
  g08: {
    rule: ['某個地方「有」：`there is`／`there are`', '一個或不能數用 `is`，兩個以上用 `are`', '某人「有」東西才用 `have`'],
    eg: [['There is a problem with the system.', '系統有個問題。'], ['There are five people in the room.', '房間裡有五個人。']],
    subs: {
      a: '看後面：兩個以上用 `are`，一個或不能數用 `is`；有 `no` 不加 `not`',
      b: '「某處有」用 `there is`／`are` 開頭；已經有主詞才用 `have`／`has`',
      c: '過去的事用 `was`／`were`：一個用 `was`，兩個以上用 `were`',
      d: '問句把 `is`／`are` 搬到 `there` 前面；兩個以上用 `are`',
      e: '順序：`there is`＋人或東西＋在哪裡；在做什麼用 `-ing`'
    },
    drills: 'dacebb',
    extra: 'daebacabdecacb',
    more: [
      {
        type: 'choice',
        q: 'There is a little girl _____ in the next room.',
        options: ['cries', 'cry', 'crying', 'cried'],
        answer: 2,
        zh: '隔壁房間有個小女孩在哭。',
        explain: 'there is 後面先說人，再說在做什麼，動詞加 -ing：a little girl crying。',
        why: ['句子已經有動詞 is，不能再放一個 cries。', '句子已經有動詞 is，第二個動詞要加 -ing，不用原形。', '', '句子已經有動詞 is，不能再放過去式；正在哭用 crying。']
      }
    ],
    moreTags: 'e',
    studio: 'ae-'
  },
  g09: {
    rule: ['動詞前用 `I`／`he`，動詞後用 `me`／`him`', '後面有名詞用 `my`，沒有名詞用 `mine`', "`its` 是「它的」，`it's` 是 `it is`"],
    eg: [['She gave him her number.', '她給了他她的電話。'], ['This laptop is mine.', '這台筆電是我的。']],
    subs: {
      a: '動詞前用 `I`、`he`、`they`；動詞和 `to`、`with` 後面用 `me`、`him`、`them`',
      b: '後面有名詞用 `my`、`their`；後面沒有名詞用 `mine`、`theirs`',
      c: "`it's` 就是 `it is`；「它的」是 `its`，沒有撇號",
      d: '看說的是誰：男生用 `he`、`his`，女生用 `she`、`her`，別看後面的名詞'
    },
    drills: 'abcdaa',
    extra: 'abbcadbaababcd',
    more: [
      {
        type: 'choice',
        q: 'My brother called _____ wife from the office.',
        options: ['her', 'him', 'he', 'his'],
        answer: 3,
        zh: '我哥哥從辦公室打電話給他太太。',
        explain: '「他的太太」說的是 brother，男生用 his，不要因為 wife 是女生就用 her。',
        why: ['her 是「她的」；這裡是哥哥的太太，男生用 his。', 'him 放在動詞後面，後面不能再接名詞 wife。', 'he 放在動詞前面；名詞 wife 前面要用 his。', '']
      }
    ],
    moreTags: 'd',
    studio: 'ada'
  },
  g10: {
    rule: ['`always`、`never` 放在動作前、`is`／`are` 後', '形容詞放名詞前面，永遠不加 `s`', '人的感覺用 `-ed`，東西給人的感覺用 `-ing`'],
    eg: [['She always arrives early.', '她總是很早到。'], ['He is never late for meetings.', '他開會從不遲到。']],
    subs: {
      a: "`always`、`never` 這類字放一般動詞前面；`never` 不再加 `don't`",
      b: '形容詞前要有 `is`／`are`；`always` 放在 `is`／`are` 後面',
      c: '形容詞不加 `s`，放名詞前面，但放在 `something` 後面',
      d: '順序：感覺 → 大小 → 顏色 → 名詞',
      e: '人的感覺用 `-ed`；東西讓人有這種感覺用 `-ing`'
    },
    drills: 'aebaad',
    extra: 'baaecadcabdcae',
    more: [
      {
        type: 'choice',
        q: 'We have two _____ meetings this week.',
        options: ['importants', 'importance', 'importantly', 'important'],
        answer: 3,
        zh: '我們這週有兩場重要的會議。',
        explain: '形容詞放在名詞前面，永遠不加 s；兩場會議，加 s 的是 meetings。',
        why: ['形容詞不加 s，加 s 的是名詞 meetings。', 'importance 是名詞「重要性」；名詞 meetings 前面要用形容詞。', 'importantly 用來說明動作；名詞 meetings 前面要用形容詞。', '']
      }
    ],
    moreTags: 'c',
    studio: 'ab-'
  },
  g11: {
    rule: ['現在正在做：`am`／`is`／`are`＋動詞 `-ing`', '每天、平常做的事：不用 `-ing`', '懂、知道、需要、擁有：不用 `-ing`'],
    eg: [['She is reviewing the contract right now.', '她正在審合約。'], ['I understand your point.', '我懂你的意思。']],
    subs: {
      a: '現在正在做用 `be`＋`-ing`；每天、平常做的不用 `-ing`',
      b: '看主詞用 `am`／`is`／`are`（`not`），動詞加 `-ing`，兩個都要；問句把 `is` 放前面',
      c: '懂、知道、需要、擁有、屬於都不是動作，不用 `-ing`'
    },
    drills: 'bcabbc',
    extra: 'acaabbcabbbbbc',
    studio: 'aba'
  },
  g12: {
    rule: ['過去那一刻正在做：`was`／`were`＋`-ing`', '突然插進來的事：用過去式', '`while` 接正在做的事，`when` 接突然的事'],
    eg: [['I was working late when the power went out.', '我在加班時停電了。'], ['While we were waiting, the flight was cancelled.', '我們等的時候，班機被取消了。']],
    subs: {
      a: '別的事發生時，正在做的事用 `was`／`were`＋`-ing`',
      b: '突然發生、一下就結束的事用過去式，不用 `-ing`',
      c: '`I`、一個人用 `was`，`you`、多個人用 `were`，動詞加 `-ing`；問句把 `was` 放前面',
      d: '想要、看見、擁有不是動作，不用 `-ing`，用過去式'
    },
    drills: 'aaaacd',
    extra: 'abccbcdacaccdb',
    studio: 'aaa'
  },
  g13: {
    rule: ['當下才決定、答應別人：`will`', '早就計畫好：`be going to`', '`if`、`when` 後面那句不用 `will`'],
    eg: [["I'll help you with that.", '我來幫你。'], ["We're going to launch in March.", '我們預計三月上線。']],
    subs: {
      a: '早就計畫好、快要發生：`be going to`＋原形；當下才決定：`will`',
      b: "`will`、`won't` 後面接原形，不加 `to`，也不加 `s`",
      c: '要說 `am`／`is`／`are going to`，一個都不能少；問句把 `is` 放前面',
      d: '`if`、`when` 這類字後面用現在式，另一句才用 `will`'
    },
    drills: 'daacdb',
    extra: 'dbacabdccbcbdc',
    studio: '-aa'
  },
  g14: {
    rule: ['從以前到現在的事：`have`＋過去分詞', '有 `last`、`ago`：用過去式，不用 `have`', '一段時間用 `for`，起點用 `since`'],
    eg: [['I have finished the report.', '報告我寫完了。'], ['He has lived in Tainan since 2019.', '他 2019 年起就住台南。']],
    subs: {
      a: '看到 `ago`、`last`、`when I was…`，用過去式，不用 `have`',
      b: '從以前到現在，或現在還看得到結果：`have`＋過去分詞',
      c: '`have`／`has`（`just`、`never`）＋過去分詞；還沒回來是 `gone`，去過是 `been`',
      d: '一段時間用 `for`，起點用 `since`；`yet`（了沒、還沒）放句尾'
    },
    drills: 'bbacca',
    extra: 'dbadcbcbcdddab',
    more: [
      {
        type: 'choice',
        q: 'My sister has worked at this hospital _____ 2021.',
        options: ['since', 'for', 'in', 'from'],
        answer: 0,
        zh: '我姊姊從 2021 年就在這家醫院工作。',
        explain: '2021 是起點，用 since；for 後面接一段時間，例如 two years。',
        why: ['', 'for 後面接一段時間（two years）；2021 是起點。', 'in 2021 只說那一年的事；從那時一直到現在，起點用 since。', '中文說「從」，但和 has worked 一起用的起點是 since。']
      }
    ],
    moreTags: 'd',
    studio: 'bba'
  },
  g15: {
    rule: ['兩個比：短字 `-er`，長字 `more`，接 `than`', '最…：短字 `the -est`，長字 `the most`', '例外：`good` → `better` → `best`，`bad` → `worse` → `worst`'],
    eg: [['This method is faster than the old one.', '這個方法比舊的快。'], ['It is the most reliable sensor we have tested.', '這是我們測過最可靠的感測器。']],
    subs: {
      a: '後面有 `than`：短字加 `-er`，長字用 `more`，前面不加 `the`',
      b: '`-er` 的字前面可以加 `much`，不能加 `more`、`very`',
      c: '一群裡「最」怎樣：短字 `the -est`，長字 `the most`',
      d: '越來越：`-er and -er`；越…越…：`the -er, the -er`',
      e: '`good` 變 `better`、`bad` 變 `worse`、`little` 變 `less`，不加 `more`'
    },
    drills: 'acbece',
    extra: 'abcedcdaecdbac',
    studio: 'ac-'
  },
  g16: {
    rule: ['`can`、`should`、`must`＋原形，不加 `to`', "`must not` 不可以，`don't have to` 不必", '`must` 一定、`should` 應該、`might` 可能'],
    eg: [['Visitors must wear a badge.', '訪客必須配戴識別證。'], ["You don't have to come to the meeting.", '你不必來開會。']],
    subs: {
      a: '`can`、`must`、`should` 後面接原形，不加 `to`、`s`，也不用 `do`',
      b: "`must not` 是不可以，`don't have to` 是不必",
      c: '`have to` 跟著主詞、時間變；`will`、`can` 不能連用，改用 `be able to`',
      d: '一定 `must`、應該 `should`、可能 `might`，都不加 `to`、`s`；客氣請人用 `Could you`'
    },
    drills: 'abdcaa',
    extra: 'abcddadcadbaba',
    studio: 'bbd'
  },
  g17: {
    rule: ['主詞是「被做」的：`be`＋過去分詞', '時間看 `be`：`was`、`will be`、`has been`', '發生 `happen`、到達 `arrive`：不用被動'],
    eg: [['The meeting was rescheduled.', '會議改期了。'], ['Your order will be shipped tomorrow.', '您的訂單明天出貨。']],
    subs: {
      a: '主詞是「被做」的，用 `be`＋過去分詞；過去的事用 `was`／`were`',
      b: '被動用過去分詞（`done`），不用原形，也不用過去式',
      c: '「發生、到達」不用被動；後面有受詞，也不用被動',
      d: '時間變在 `be` 上：`will be`、`has been`、`is being`＋過去分詞'
    },
    drills: 'dadcab',
    extra: 'aacbddcdaddbac',
    more: [
      {
        type: 'choice',
        q: 'This color was _____ by my wife.',
        options: ['chose', 'chosen', 'choose', 'choosing'],
        answer: 1,
        zh: '這個顏色是我太太選的。',
        explain: '顏色是「被選的」，was 後面用過去分詞：choose → chose → chosen。',
        why: ['chose 是過去式；was 後面要用過去分詞 chosen。', '', 'choose 是原形；was 後面要用過去分詞 chosen。', 'was choosing 是「正在選」；顏色是被選的，要用 chosen。']
      }
    ],
    moreTags: 'b',
    studio: '-ab'
  },
  g18: {
    rule: ['`want`、`decide`、`promise` 後面用 `to`', '`enjoy`、`finish`、`mind` 後面用 `-ing`', '`at`、`for`、`in` 後面一律用 `-ing`'],
    eg: [['We decided to postpone the launch.', '我們決定延後上線。'], ['She avoided answering the question.', '她避而不答。']],
    subs: {
      a: '`want`、`decide`、`promise`、`refuse`、`afford` 後面用 `to`＋原形',
      b: '`enjoy`、`finish`、`mind`、`suggest`、`consider` 後面用 `-ing`',
      c: '`at`、`for`、`in` 和 `look forward to` 後面用 `-ing`',
      d: '還沒做的事用 `to`；要停掉、要繼續的事用 `-ing`'
    },
    drills: 'baccab',
    extra: 'abcadddbabccaa',
    studio: 'ddb'
  },
  g19: {
    rule: ['原因用 `because`，結果用 `so`', '「雖然…但是」英文只留一個字', '後面只有名詞，用 `because of`'],
    eg: [['We delayed the launch because the tests failed.', '因為測試沒過，我們延後上線。'], ['The flight was cancelled because of the typhoon.', '因為颱風，班機取消了。']],
    subs: {
      a: '後面有主詞和動詞用 `because`；只有名詞用 `because of`',
      b: '「雖然…但是」「因為…所以」，英文只留一個',
      c: '`because` 後面說原因，`so` 後面說結果',
      d: '前後相反：「雖然」是 `although`，「但是」是 `but`；二選一用 `or`'
    },
    drills: 'daccba',
    extra: 'adbbddaccdaaca',
    studio: 'dcd'
  },
  g20: {
    rule: ['`when`、`before`、`after` 後面那句不用 `will`', '還沒發生，用現在式就好', '一直到用 `until`，最晚用 `by`'],
    eg: [["I'll text you as soon as I land.", '我一落地就傳訊息給你。'], ['After she left, the room felt empty.', '她走後房間顯得很空。']],
    subs: {
      a: '`when`、`until` 這類字後面：未來用現在式（`he` 加 `s`），過去用過去式',
      b: '「一直到」用 `until`；「最晚在…前完成」用 `by`',
      c: '後面有主詞和動詞用 `while`；只有名詞用 `during`'
    },
    drills: 'abbaaa',
    extra: 'aabbcaaabacabc',
    more: [
      {
        type: 'choice',
        q: 'We took a lot of photos _____ the trip.',
        options: ['while', 'when', 'because', 'during'],
        answer: 3,
        zh: '我們在旅途中拍了很多照片。',
        explain: '後面只有名詞 the trip，沒有動詞，所以用 during。',
        why: ['while 後面要有主詞和動詞：while we were on the trip。', 'when 後面也要有主詞和動詞：when we were on the trip。', 'because 說的是原因，後面也要有主詞和動詞。', '']
      }
    ],
    moreTags: 'c',
    studio: '--a'
  },
  g21: {
    rule: ['兩件過去的事，先發生的用 `had`', '`had` 後面接過去分詞：`had left`', '只說一件過去的事，用過去式就好'],
    eg: [['By the time we got there, they had left.', '我們到的時候他們已經走了。'], ['He realized he had forgotten his passport.', '他發現自己忘了帶護照。']],
    subs: {
      a: '兩件過去的事，先發生的那件用 `had`＋過去分詞',
      b: '到「過去那時」為止用 `had`；到「現在」為止才用 `have`',
      c: '只說一件過去的事，或後發生的那件，用過去式',
      d: '`had` 後面用過去分詞（`gone`），不用過去式（`went`）'
    },
    drills: 'aabacd',
    extra: 'acbcbbbdaaabcd',
    more: [
      {
        type: 'choice',
        q: 'I had never _____ to her before that day.',
        options: ['spoke', 'speak', 'spoken', 'speaking'],
        answer: 2,
        zh: '在那天之前，我從來沒跟她說過話。',
        explain: 'had 後面用過去分詞：speak → spoke → spoken。',
        why: ['spoke 是過去式；had 後面要用過去分詞 spoken。', 'speak 是原形；had 後面要用過去分詞 spoken。', '', 'had 後面不直接接 speaking，要用過去分詞 spoken。']
      }
    ],
    moreTags: 'd',
    studio: 'aac'
  },
  g22: {
    rule: ['`if` 後面用現在式，不用 `will`', '另一句才用 `will`＋原形', '`unless` 就是「如果不」，不再加 `not`'],
    eg: [['If the test fails, we will roll back.', '如果測試沒過，我們就退回上一版。'], ['Unless we get approval, the project cannot start.', '除非拿到核准，否則專案無法開始。']],
    subs: {
      a: '`if`、`unless` 後面用現在式，就算是明天的事也不用 `will`',
      b: '`if` 後面的現在式：一個人或東西加 `s`，否定用 `does not`',
      c: '`if` 那句用現在式，另一句用 `will`＋原形',
      d: '`unless` 就是「如果不」，後面不再加 `not`'
    },
    drills: 'bcdaad',
    extra: 'bcbdaadccadaba',
    studio: '-ad'
  },
  g23: {
    rule: ['不是真的、只是想像：`if` 後面用過去式', '另一句用 `would`＋原形', '`be` 動詞一律用 `were`'],
    eg: [['If I were you, I would ask for a discount.', '如果我是你，我會要求打折。'], ['If we had a bigger budget, we could hire more people.', '預算多一點的話我們就能多請人。']],
    subs: {
      a: '看另一句：有 `would`，`if` 後面用過去式；有 `will`，用現在式',
      b: '假設的 `be` 動詞都用 `were`，`I`、`he`、`it` 也一樣',
      c: '`if` 後面是過去式，另一句用 `would`、`could`；問句把 `would` 放前面'
    },
    drills: 'abcbab',
    extra: 'abcaccbaabccba',
    studio: '--b'
  },
  g24: {
    rule: ['中文「…的」放前面，英文放在名詞後面', '前面是人用 `who`，是東西用 `which`／`that`', '`who` 後面不再放 `he`、`she`'],
    eg: [['The engineer who designed this is on leave.', '設計這個的工程師請假了。'], ['This is the report which explains the issue.', '這是說明問題的那份報告。']],
    subs: {
      a: '前面是東西，用 `which` 或 `that`；是人才用 `who`',
      b: '逗號後面不用 `that`：人用 `who`，東西用 `which`',
      c: '`who`、`which`、`that` 就是前面那個字，後面不再放 `he`、`it`',
      d: '`who` 後面是動詞時不能少，動詞要完整；單複數看前面的人',
      e: '講人：後面是動詞用 `who`，是「他的…」用 `whose`，是主詞（`we`）用 `whom`'
    },
    drills: 'eabeac',
    extra: 'eabecdadaeccbd',
    more: [
      {
        type: 'choice',
        q: 'This is the phone that I _____ last week.',
        options: ['bought it', 'bought that', 'bought', 'it bought'],
        answer: 2,
        zh: '這是我上週買的手機。',
        explain: 'that 就是前面的 the phone，所以 bought 後面不再放 it。',
        why: ['that 已經代表 the phone，後面不再放 it。', '前面已經有 that 了，後面不再放一次。', '', '主詞是 I，後面直接接動詞；that 已經代表 the phone，不再放 it。']
      },
      {
        type: 'choice',
        q: 'The man who _____ us this morning was very helpful.',
        options: ['he called', 'called', 'called he', 'he was calling'],
        answer: 1,
        zh: '今天早上打電話給我們的那位先生幫了很大的忙。',
        explain: 'who 就是前面的 the man，後面直接接動詞 called，不再放 he。',
        why: ['who 已經代表 the man，後面不再放 he。', '', '動詞後面也不放 he，who 就是打電話的那個人。', 'who 已經代表 the man，後面直接接動詞，不再放 he。']
      }
    ],
    moreTags: 'cc',
    studio: '--d'
  },
  g25: {
    rule: ['有說對誰：`told me`；沒說對誰：`said`', '以前說的話，動詞退一格：`will` → `would`', '問句變回「主詞＋動詞」：`where it was`'],
    eg: [['She said she was working on it.', '她說她正在處理。'], ['He told me that he would call back.', '他跟我說他會回電。']],
    subs: {
      a: '有說「對誰」用 `told`＋人；沒說就用 `said`',
      b: '轉述以前的話：動詞退一格（`would`、`had`），`tomorrow` 也要改',
      c: '包在句子裡的問句：先主詞再動詞，不用 `do`、`did`',
      d: '轉述「是不是、要不要」的問題用 `if`，不用 `that`'
    },
    drills: 'abdbac',
    extra: 'aaccdbbbcadacc',
    studio: 'bba'
  },
  g26: {
    rule: ['`make`／`let`／`have`＋人＋原形', '`get`＋人＋`to`', '東西是「被做」的：用過去分詞'],
    eg: [['She let me use her charger.', '她讓我用她的充電器。'], ['We got the vendor to lower the price.', '我們讓廠商降價了。']],
    subs: {
      a: '`make`、`let`、`have`＋人＋原形，不加 `to`',
      b: '`get`＋人要加 `to`；被迫（`be made`）也要加 `to`',
      c: '`have`、`get`＋東西：東西是「被做」的，用過去分詞'
    },
    drills: 'abcaaa',
    extra: 'aaabcbababcabc',
    studio: 'c-a'
  },
  g27: {
    rule: ['看到、聽到整件事：`see`＋人＋原形', '看到時正在做：`see`＋人＋`-ing`', '都不加 `to`'],
    eg: [['I heard someone knock on the door.', '我聽到有人敲門。'], ['She saw him waiting outside.', '她看到他在外面等。']],
    subs: {
      a: '`see`、`hear`＋人＋動作，不加 `to`；「被看到」才加',
      b: '看到、聽到誰做完一件事，用原形，不加 `to`、`s`、`ed`',
      c: '看到、聽到時正在做，用 `-ing`，前面不加 `is`／`are`'
    },
    drills: 'bccaab',
    extra: 'bbcbaacbabcabc',
    studio: 'bca'
  },
  g28: {
    rule: ['人自己覺得：`-ed`（`I am bored`）', '東西讓人覺得：`-ing`（`It is boring`）', '別說 `I am boring`，那是「我很無趣」'],
    eg: [['The instructions were confusing.', '那份說明很讓人困惑。'], ['I was confused by the instructions.', '我被說明搞糊塗了。']],
    subs: {
      a: '人覺得怎樣用 `-ed`：我很無聊是 `I am bored`',
      b: '東西讓人覺得怎樣用 `-ing`：電影很無聊是 `boring`',
      c: '先看形容誰：自己有感覺用 `-ed`，讓別人有感覺用 `-ing`'
    },
    drills: 'baacba',
    extra: 'abcccbaaabaabc',
    studio: 'bac'
  },
  g29: {
    rule: ['`and`、`or`、`but` 兩邊要長得一樣', '名詞配名詞，`-ing` 配 `-ing`，`to` 配 `to`', '先看前面那個，再選後面的'],
    eg: [['He enjoys hiking and swimming.', '他喜歡健行和游泳。'], ['She is not only smart but also reliable.', '她不只聰明還很可靠。']],
    subs: {
      a: '`and` 前面是 `-ing`，後面也用 `-ing`',
      b: '照前一個動詞的樣子：原形、過去式、加 `s`、`to` 都要一樣',
      c: '詞性要一樣：名詞配名詞，形容詞配形容詞，`-ly` 配 `-ly`'
    },
    drills: 'aacbbc',
    extra: 'abbcbbacbbaacc',
    studio: 'cac'
  },
  g30: {
    rule: ['`so…that` 太…所以，`too…to` 太…不能', '`enough` 放在形容詞後面', '`used to`＋原形：以前常做，現在沒有'],
    eg: [['The file was so large that the upload failed.', '檔案太大導致上傳失敗。'], ['The instructions were too vague to follow.', '說明太模糊，沒辦法照做。']],
    subs: {
      a: '`It is`＋形容詞（`for` 人）＋`to`；句子用動詞開頭要加 `-ing`',
      b: '後面是句子用 `so…that`；是動詞用 `too…to`，不加 `not`',
      c: '`enough` 放在形容詞後面、名詞前面，能數的名詞加 `s`',
      d: '以前常做：`used to`＋原形；習慣了：`be used to`＋`-ing`'
    },
    drills: 'abcdab',
    extra: 'aabbccddabcacd',
    studio: 'cdb'
  }
}
