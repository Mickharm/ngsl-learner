/**
 * v9.0 — the rule card a lesson of the basics opens with, and the one line shown after a mistake.
 *
 * The shape is that of grammar-tips.js: a miss shows the tip of its sub-rule and at once asks another drill of the
 * same letter, so the tip has to be enough to answer every drill filed under it.
 *
 *   drills    one letter per drill of essentials-*.js, in the file's order
 *   more      drills written for this file where a sub-rule had fewer than two that can be asked with one tap
 *   moreTags  one letter per drill of `more`
 *   eg        word for word from the unit. Only e09–e12 have example sentences of their own; elsewhere it is the
 *             answer of an `order` or `correct` drill (it gives that drill away: ask it last), and where there is
 *             only one of those, a line of the table (e07) or of the introduction (e08), or a gap-fill with its
 *             answer in (e13).
 */
export default {
  e01: {
    rule: ['幾點用 `at`，哪一天用 `on`，月、季、年用 `in`', '有星期幾就用 `on`：`on Friday afternoon`', '早上說 `in the morning`，夜裡說 `at night`'],
    eg: [['The flight leaves at six in the morning', '班機早上六點起飛。'], ['I will call you on Monday morning.', '我星期一早上會打電話給你。']],
    subs: {
      a: '幾點用 `at`，哪一天用 `on`，月、季、年用 `in`',
      b: '有星期幾或日期就用 `on`，後面接早上、晚上也一樣',
      c: '早上、下午用 `in the`，夜裡用 `at night`，幾點放前面'
    },
    drills: 'aaabbac',
    more: [
      { type: 'choice', q: 'The party is _____ Saturday night.', options: ['at', 'in', 'to', 'on'], answer: 3, zh: '派對在星期六晚上。', explain: '有星期幾就用 on，後面接 night 也一樣。' },
      { type: 'choice', q: 'I drink coffee _____ the morning.', options: ['in', 'at', 'on', 'to'], answer: 0, zh: '我早上喝咖啡。', explain: '早上說 in the morning。' },
      { type: 'choice', q: 'It is very quiet here _____ night.', options: ['in', 'at', 'on', 'to'], answer: 1, zh: '這裡晚上很安靜。', explain: '夜裡固定說 at night。' }
    ],
    moreTags: 'bcc'
  },
  e02: {
    rule: ['月份、星期的第一個字母一定大寫', '日期念「第幾」：`June 21` 念 `June twenty-first`', '星期前面用 `on`，月份前面用 `in`'],
    eg: [['My flight is on June 21.', '我的班機是六月二十一日。'], ['The office is closed on Sundays in August', '辦公室八月的週日不開。']],
    subs: {
      a: '月份、星期的第一個字母一定大寫',
      b: '日期念「第幾」：3 念 `third`，5 念 `fifth`',
      c: '星期二 `Tues`、三 `Wednes`、四 `Thurs`，都加 `day`，前面用 `on`'
    },
    drills: 'abccac',
    more: [
      { type: 'choice', q: 'We will meet again in _____.', options: ['july', 'october', 'March', 'january'], answer: 2, zh: '我們三月會再見面。', explain: '月份的第一個字母要大寫，只有 March 寫對。' },
      { type: 'choice', q: 'June 5 is read "June _____".', options: ['five', 'fifth', 'fiveth', 'the five'], answer: 1, zh: '6 月 5 日念作 June fifth。', explain: '日期念「第幾」，5 念 fifth。' },
      { type: 'choice', q: 'Today is Tuesday. Tomorrow is _____.', options: ['Wednesday', 'Thursday', 'Monday', 'Sunday'], answer: 0, zh: '今天星期二，明天星期三。', explain: 'Tuesday 是星期二，下一天是星期三 Wednesday。' }
    ],
    moreTags: 'abc'
  },
  e03: {
    rule: ['「第幾」用 `first`、`second`、`third`，其他多半加 `th`', '`three hundred people`：前面有數字，`hundred` 不加 `s`', '`-teen` 重音在後面，`-ty` 重音在前面'],
    eg: [['This is my third visit to Japan.', '這是我第三次去日本。'], ['We booked a room on the twenty-first floor', '我們訂了二十一樓的房間。']],
    subs: {
      a: '「第幾」用 `third`，不用 `three`；`ninth` 沒有 `e`，`twelfth` 有 `f`',
      b: '`hundred`、`thousand` 前面有數字，就不加 `s`',
      c: '`-teen` 重音在後面，`-ty` 重音在前面'
    },
    drills: 'abacaa',
    more: [
      { type: 'choice', q: 'My desk is on the _____ floor.', options: ['two', 'second', 'twos', 'twice'], answer: 1, zh: '我的座位在二樓。', explain: '樓層說「第幾」，用 second。' },
      { type: 'choice', q: 'The hotel has three _____ rooms.', options: ['hundred', 'hundreds', 'hundredth', 'hundred of'], answer: 0, zh: '這間飯店有三百個房間。', explain: '前面有數字 three，hundred 不加 s。' },
      { type: 'choice', q: 'In "fifteen", you say _____ louder.', options: ['fif', 'nothing', 'teen'], answer: 2, zh: '念 fifteen 時，teen 要念得比較大聲。', explain: '-teen 的重音在後面：fif-TEEN。' }
    ],
    moreTags: 'abc'
  },
  e04: {
    rule: ["整點說 `eight o'clock`，`9:05` 說 `nine oh five`", '`past` 是過了幾分，`to` 是還差幾分', '半夜 12 點起是 `a.m.`，中午 12 點起是 `p.m.`'],
    eg: [["The meeting starts at eight o'clock.", '會議八點整開始。'], ['The last bus leaves at a quarter past eleven', '末班車十一點十五分開。']],
    subs: {
      a: '`past` 是過了幾分，`to` 是還差幾分；`quarter` 是 15 分，`half` 是 30 分',
      b: "整點說 `o'clock`；有分鐘就直接念數字，`05` 念 `oh five`",
      c: '半夜 12 點起是 `a.m.`，中午 12 點起是 `p.m.`'
    },
    drills: 'abacba',
    more: [
      { type: 'choice', q: 'We read 9:08 as "nine _____ eight".', options: ['oh', 'point', 'and', 'zero and'], answer: 0, zh: '9:08 念作 nine oh eight。', explain: '個位數的分鐘，前面的 0 念 oh。' },
      { type: 'choice', q: 'We have lunch at 12:00 _____.', options: ['a.m.', "o'clock", 'midnight', 'p.m.'], answer: 3, zh: '我們中午十二點吃午餐。', explain: 'p.m. 從中午 12 點開始算。' },
      { type: 'choice', q: 'The party ended after midnight, at 12:30 _____.', options: ['p.m.', 'a.m.', 'noon', "o'clock"], answer: 1, zh: '派對過了半夜才結束，是凌晨十二點半。', explain: 'a.m. 從半夜 12 點開始算。' }
    ],
    moreTags: 'bcc'
  },
  e05: {
    rule: ['動詞前面用 `I`，動詞或 `to` 後面用 `me`', '後面有名詞用 `my`，沒有名詞用 `mine`', "`its` 是「它的」，`it's` 是 `it is`"],
    eg: [['Please send the file to Tom and me.', '請把檔案寄給湯姆和我。'], ['The company updated its website.', '那家公司更新了它的網站。']],
    subs: {
      a: '動詞前用 `I`、`they`，動詞或 `to` 後用 `me`、`them`，名詞前用 `my`',
      b: '後面有名詞用 `my`、`your`；沒有名詞用 `mine`、`yours`',
      c: "`its` 是「它的」；換成 `it is` 說得通，才寫 `it's`"
    },
    drills: 'abaaac',
    more: [
      { type: 'choice', q: 'That blue coat is _____.', options: ['my', 'me', 'I', 'mine'], answer: 3, zh: '那件藍色外套是我的。', explain: '後面沒有名詞，用 mine。' },
      { type: 'choice', q: '_____ raining again.', options: ["It's", 'Its', 'It', "Its'"], answer: 0, zh: '又下雨了。', explain: "換成 It is raining 說得通，所以寫 It's。" },
      { type: 'choice', q: 'The dog is eating _____ dinner.', options: ["it's", 'its', 'it', 'it is'], answer: 1, zh: '那隻狗正在吃牠的晚餐。', explain: '「牠的」用 its，沒有撇號。' }
    ],
    moreTags: 'bcc'
  },
  e06: {
    rule: ['動詞有三個字：`drive`、`drove`、`driven`', '昨天的事用第二個；`has`、`have`、`was` 後面用第三個', '`did` 後面用第一個：`Did you go?`'],
    eg: [['He has driven to work every day this week.', '他這星期每天都開車上班。'], ['We have eaten lunch already.', '我們已經吃過午餐了。']],
    subs: {
      a: '`has`、`have`、`was` 後面用第三個字：`drive`、`drove`、`driven`',
      b: '有 `yesterday`、`last week` 就用第二個字：`go`、`went`、`gone`',
      c: '`did` 後面的動詞用原形：`Did you go?`'
    },
    drills: 'abacaa',
    more: [
      { type: 'choice', q: 'We _____ her at the station last night.', options: ['meet', 'have met', 'met', 'meeting'], answer: 2, zh: '我們昨晚在車站遇到她。', explain: '有 last night，用過去式 met。' },
      { type: 'choice', q: 'He _____ a new phone last week.', options: ['bought', 'buys', 'has bought', 'buying'], answer: 0, zh: '他上星期買了新手機。', explain: '有 last week，用過去式 bought。' },
      { type: 'choice', q: 'Did you _____ the email?', options: ['saw', 'seen', 'seeing', 'see'], answer: 3, zh: '你看到那封 email 了嗎？', explain: 'did 後面的動詞用原形 see。' }
    ],
    moreTags: 'bbc'
  },
  e07: {
    rule: ["`'re` 是 `are`，`n't` 是 `not`，`'s` 是 `is` 或 `has`", '「…的」寫 `your`、`their`，沒有撇號', "`will not` 要寫成 `won't`"],
    eg: [["They're going to the airport now.", '他們現在正要去機場。'], ["he's", 'he is／he has，看後面接什麼']],
    subs: {
      a: "換成 `are` 說得通就寫 `'re`；「…的」寫 `your`、`their`",
      b: "`'s` 後面是「做了什麼」（`finished the task`）就是 `has`；不然是 `is`",
      c: "`'re` 是 `are`，`n't` 是 `not`；`will not` 要寫成 `won't`"
    },
    drills: 'abcca',
    more: [
      { type: 'choice', q: 'Is this _____ umbrella?', options: ["you're", 'yours', 'your', 'you'], answer: 2, zh: '這是你的雨傘嗎？', explain: '「你的」用 your；換成 you are 說不通。' },
      { type: 'choice', q: '"She\'s at the airport" means "She _____ at the airport".', options: ['has', 'is', 'does', 'was'], answer: 1, zh: '「She\'s at the airport」是「她在機場」。', explain: "at the airport 是地點，不是「做了什麼」，所以 she's 是 she is。" },
      { type: 'choice', q: 'We _____ wait any longer.', options: ["willn't", 'not will', 'wo not', "won't"], answer: 3, zh: '我們不會再等下去了。', explain: "will not 縮寫成 won't。" }
    ],
    moreTags: 'abc'
  },
  e08: {
    rule: ['能數的用 `many`、`a few`，不能數的用 `much`、`a little`', '`a few` 是有一些，`few` 是幾乎沒有', '肯定句用 `some`，否定句和問句用 `any`'],
    eg: [['How much money do you need?', '你需要多少錢？'], ['I have a few friends here.', '我在這裡有幾個朋友。']],
    subs: {
      a: '能數的用 `many`、`a few`；錢、水、時間、資訊、建議用 `much`、`some`',
      b: '`a few`、`a little` 是「有一些」；沒有 `a` 就是「幾乎沒有」',
      c: '肯定句用 `some`，否定句和問句用 `any`'
    },
    drills: 'aabaa',
    more: [
      { type: 'choice', q: "Don't worry. We have _____ seats left.", options: ['few', 'little', 'a few', 'any'], answer: 2, zh: '別擔心，我們還有幾個位子。', explain: '有 a 才是「有一些」：a few seats。' },
      { type: 'choice', q: "I don't have _____ questions.", options: ['some', 'much', 'a', 'any'], answer: 3, zh: '我沒有問題要問。', explain: "don't 是否定，用 any。" },
      { type: 'choice', q: 'There is _____ milk in the fridge.', options: ['some', 'any', 'many', 'a few'], answer: 0, zh: '冰箱裡有一些牛奶。', explain: '肯定句用 some。' }
    ],
    moreTags: 'bcc'
  },
  e09: {
    rule: ['直接問：疑問詞＋`did`、`can`＋人或物＋動詞原形', '`Could you tell me` 後面：先說人或物，再說動詞', '`Who` 自己就是做的人，後面直接接動詞'],
    eg: [['Where is the restroom?', '洗手間在哪裡？'], ['How long does it take?', '要花多久時間？']],
    subs: {
      a: '幾點 `What time`、多久 `How long`、多少錢 `How much`',
      b: '直接問，`did`、`can` 放在人或物前面；`Could you tell me` 後面先說人或物',
      c: '`Who` 自己就是做的人，後面直接接動詞'
    },
    drills: 'abcabb',
    more: [
      { type: 'choice', q: 'Where _____ yesterday?', options: ['you went', 'you did go', 'did you go', 'did you went'], answer: 2, zh: '你昨天去了哪裡？', explain: '直接問，did 放在 you 前面，go 用原形。' },
      { type: 'choice', q: 'Could you tell me what time _____?', options: ['does it start', 'is it start', 'starts it', 'it starts'], answer: 3, zh: '可以告訴我幾點開始嗎？', explain: 'Could you tell me 後面先說 it，再說 starts。' },
      { type: 'choice', q: '_____ made this cake?', options: ['Who did', 'Who', 'Who does', 'Who was'], answer: 1, zh: '這個蛋糕是誰做的？', explain: 'Who 就是做蛋糕的人，後面直接接 made。' }
    ],
    moreTags: 'bbc'
  },
  e10: {
    rule: ['裡面用 `in`，牆面、樓層用 `on`，一個點用 `at`', '`between` 是兩者中間，`across from` 是對面', '`arrive` 後面接 `in` 或 `at`，不接 `to`'],
    eg: [["It's at the end of this hallway.", '就在這條走廊的盡頭。'], ['The hotel is across from the station.', '飯店在車站對面。']],
    subs: {
      a: '裡面、第幾排用 `in`；牆面、樓層用 `on`；車站、盡頭用 `at`',
      b: '`between A and B` 是兩者中間；`across from` 是對面',
      c: '`arrive` 到城市用 `in`，到一個地點用 `at`，不用 `to`'
    },
    drills: 'bacaab',
    more: [
      { type: 'choice', q: 'Our office is _____ the third floor.', options: ['in', 'on', 'at', 'to'], answer: 1, zh: '我們的辦公室在三樓。', explain: '樓層用 on：on the third floor。' },
      { type: 'choice', q: 'The bus stop is _____ the station, on the other side of the street.', options: ['between', 'among', 'next', 'across from'], answer: 3, zh: '公車站在車站對面，馬路的另一邊。', explain: '馬路的另一邊就是對面：across from。' },
      { type: 'choice', q: 'We arrived _____ Tokyo at noon.', options: ['to', 'on', 'in', 'at'], answer: 2, zh: '我們中午抵達東京。', explain: 'Tokyo 是城市，arrive 後面用 in。' }
    ],
    moreTags: 'abc'
  },
  e11: {
    rule: ['`look for` 是找，`look after` 是照顧：整組一起記', '`it`、`me`、`them` 一定放中間：`turn it off`', '`out` 後面還要接東西，就說 `out of`'],
    eg: [['Please turn it off.', '請把它關掉。'], ["I'm looking for my passport.", '我在找我的護照。']],
    subs: {
      a: '`it`、`me`、`them` 一定放中間：`turn it off`',
      b: '`look for` 是找，`look after` 是照顧',
      c: '`out` 後面還要接東西，就說 `out of`'
    },
    drills: 'abccaa',
    more: [
      { type: 'choice', q: 'Here is the form. Please fill _____.', options: ['out it', 'it off', 'off it', 'it out'], answer: 3, zh: '表格在這裡，請填好。', explain: 'it 放中間：fill it out。' },
      { type: 'choice', q: 'I will be away next week. Can you _____ my cat?', options: ['look after', 'look for', 'look up', 'look out'], answer: 0, zh: '我下星期不在，你可以照顧我的貓嗎？', explain: '照顧是 look after。' },
      { type: 'choice', q: "I can't find my key. Can you help me _____ it?", options: ['look after', 'look up', 'look for', 'look at'], answer: 2, zh: '我找不到鑰匙，你可以幫我找嗎？', explain: '找東西是 look for。' }
    ],
    moreTags: 'abb'
  },
  e12: {
    rule: ['問價錢說 `How much is this?`', '`$24.99` 直接念兩個數字：`twenty-four ninety-nine`', '打八折是 `20% off`，說的是減掉多少'],
    eg: [['How much is this?', '這個多少錢？'], ['Can I try it on?', '可以試穿嗎？']],
    subs: {
      a: '價錢直接念兩個數字：先元後分，不說 `point`',
      b: '`off` 前面是減掉的：付 `80%` 就是 `20% off`',
      c: '整句記：`How much is this`、`try it on`、`Card, please`、`a larger size`'
    },
    drills: 'abcccc',
    more: [
      { type: 'choice', q: 'We read "$8.50" as "eight _____".', options: ['point fifty', 'and fifty', 'fifty', 'fifty dollars'], answer: 2, zh: '$8.50 念作 eight fifty。', explain: '直接念兩個數字：eight fifty。' },
      { type: 'choice', q: 'You pay 70% of the price. That is _____ off.', options: ['70%', '30%', '7%', '3%'], answer: 1, zh: '你付七成的價錢，就是打七折。', explain: '付 70%，就是減掉 30%：30% off。' },
      { type: 'choice', q: '_____ is this jacket?', options: ['How many', 'What much', 'How cost', 'How much'], answer: 3, zh: '這件外套多少錢？', explain: '問價錢說 How much is this。' }
    ],
    moreTags: 'abc'
  },
  e13: {
    rule: ['先看空格前後，再看字尾', '`a`、`the` 後面放名詞；說動作怎麼做用 `-ly`', '人覺得怎樣用 `-ed`，東西讓人覺得怎樣用 `-ing`'],
    eg: [['I am very interested in the marketing position.', '我對那個行銷職位很有興趣。'], ['The team made an important decision about the new project.', '團隊針對這個新專案做了一個重要的決定。']],
    subs: {
      a: '`a`、`the`、形容詞後面放名詞，像 `-sion`、`-ment`、`-ity`、`-ness`、`-ing`',
      b: '說動作怎麼做用 `-ly`；`be`、`very` 後面用形容詞（`friendly` 也是）',
      c: '人覺得怎樣用 `-ed`；東西讓人覺得怎樣用 `-ing`'
    },
    drills: 'abbaac',
    more: [
      { type: 'choice', q: 'We had a long _____ about the plan.', options: ['discuss', 'discussion', 'discussed'], answer: 1, zh: '我們針對這個計畫討論了很久。', explain: 'a long 後面放名詞：discussion。' },
      { type: 'choice', q: 'The movie was very _____.', options: ['bored', 'bore', 'boredom', 'boring'], answer: 3, zh: '那部電影很無聊。', explain: '電影讓人覺得無聊，用 -ing：boring。' },
      { type: 'choice', q: 'I am _____ about the trip.', options: ['excited', 'exciting', 'excite', 'excitement'], answer: 0, zh: '我很期待這趟旅行。', explain: '人覺得興奮，用 -ed：excited。' }
    ],
    moreTags: 'acc'
  }
}
