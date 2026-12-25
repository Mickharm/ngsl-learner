/** v7: extra drills for the B1 points (g01–g10). See scripts/test-grammar-extra.mjs for the contract. */
export default {
  /* ---------------- g01 主詞 + 動詞 + 受詞 ---------------- */
  g01: [
    {
      type: 'choice',
      q: 'In summer _____ very hot in my city.',
      options: ['is', 'has', 'it is', 'there is'],
      answer: 2,
      zh: '夏天我住的城市很熱。',
      explain: '動詞 is 前面一定要有主詞。講天氣、溫度時沒有真正的主詞，就用虛主詞 it：it is very hot。',
      why: ['中文可以不說主詞，英文動詞 is 前面不能空著。', 'has 前面沒有主詞，而且 hot 是形容詞，要配 be 動詞。', '', 'there is 後面接名詞（有某物），不接形容詞 hot。']
    },
    {
      type: 'choice',
      q: 'I went to the bank _____ some money.',
      options: ['get', 'to get', 'got', 'for get'],
      answer: 1,
      zh: '我去銀行領錢。',
      explain: '一個句子只有一個主要動詞 went。第二個動作是「目的」，要用 to + 原形：to get。',
      why: ['中文「去銀行領錢」兩個動詞直接連用，英文要加 to。', '', 'went 已經是主要動詞，不能再並排第二個過去式。', '表示目的用 to + 原形；for 後面不能接原形動詞。']
    },
    {
      type: 'choice',
      q: 'The hotel staff gave _____ at the front desk.',
      options: ['the key me', 'to me the key', 'me to the key', 'me the key'],
      answer: 3,
      zh: '飯店人員在櫃台把鑰匙給了我。',
      explain: 'gave 後面有兩個受詞時，順序是「人 + 物」：gave me the key。物放前面才需要 to（gave the key to me）。',
      why: ['物放前面時，人的前面要加 to：the key to me。', '人放在物前面時不加 to。', 'to 放錯位置，意思變成「把我交給鑰匙」。', '']
    },
    {
      type: 'choice',
      q: 'The manager _____ to hire two more people.',
      options: ['decided', 'decision', 'deciding', 'to decide'],
      answer: 0,
      zh: '經理決定再請兩個人。',
      explain: '主詞 The manager 後面缺一個主要動詞。四個選項裡只有 decided 可以單獨當動詞。',
      why: ['', 'decision 是名詞；中文「決定」名詞動詞同形，英文不同。', 'V-ing 不能單獨當主要動詞，前面要有 be 動詞。', 'to + 原形不能當句子的主要動詞。']
    },
    {
      type: 'choice',
      q: 'Please _____ me at the front door.',
      options: ['wait', 'wait for', 'wait to', 'waiting for'],
      answer: 1,
      zh: '請在前門等我。',
      explain: 'wait 不能直接接受詞，「等某人」要說 wait for + 人。空格後面是受詞 me，所以要補 for。',
      why: ['中文「等我」直接接受詞，英文 wait 後面要先加 for。', '', '等某人用 for；wait to 後面接的是動詞（wait to see）。', 'Please 後面接原形動詞，不用 V-ing。']
    },
    {
      type: 'choice',
      q: 'We _____ the problem in the meeting this morning.',
      options: ['talked', 'discussed about', 'discussed', 'discussing'],
      answer: 2,
      zh: '我們今天早上在會議中討論了這個問題。',
      explain: 'discuss 是及物動詞，後面直接接受詞 the problem，中間不加介系詞。',
      why: ['talk 不能直接接受詞，要說 talked about。', '「討論關於」是中文直譯；discuss 後面不加 about。', '', 'V-ing 不能單獨當主要動詞，前面要有 be 動詞。']
    },
    {
      type: 'choice',
      q: 'I _____ the food at this restaurant.',
      options: ['really like', 'very like', 'like very much', 'like really'],
      answer: 0,
      zh: '我很喜歡這家餐廳的菜。',
      explain: '修飾動詞 like 用 really，放在動詞前面；very 只能修飾形容詞或副詞。也可以把 very much 放句尾。',
      why: ['', '「很喜歡」直譯；very 不能直接修飾動詞 like。', 'very much 不能插在動詞和受詞中間，要放句尾。', 'like 後面要直接接受詞，really 要放在 like 前面。']
    },
    {
      type: 'choice',
      q: 'She _____ every Saturday morning.',
      options: ['in the park plays tennis', 'plays in the park tennis', 'tennis plays in the park', 'plays tennis in the park'],
      answer: 3,
      zh: '她每個星期六早上在公園打網球。',
      explain: '語序是「主詞 + 動詞 + 受詞」，地點放在受詞後面：plays tennis in the park。動詞和受詞中間不插東西。',
      why: ['中文「在公園打網球」地點在動詞前，英文放受詞後。', '動詞 plays 和受詞 tennis 不能被地點拆開。', '受詞 tennis 跑到動詞前面，變成「網球在打」。', '']
    },
    { type: 'order', tokens: ['us', 'coffee', 'my', 'two', 'bought', 'of', 'boss', 'cups'], answer: 'My boss bought us two cups of coffee', zh: '老闆買了兩杯咖啡給我們。' },
    { type: 'order', tokens: ['the', 'on', 'put', 'table', 'she', 'keys', 'the'], answer: 'She put the keys on the table', zh: '她把鑰匙放在桌上。' },
    { type: 'order', tokens: ['to', 'market', 'buy', 'we', 'the', 'fruit', 'went', 'to'], answer: 'We went to the market to buy fruit', alt: ['To buy fruit we went to the market'], zh: '我們去市場買水果。' },
    { type: 'correct', wrong: 'My manager she works on the top floor.', answer: 'My manager works on the top floor.', explain: '主詞 My manager 已經有了，不能再加一個 she。中文說「我的經理她…」，英文一個動詞只配一個主詞。' },
    { type: 'correct', wrong: 'He every morning reads the news on his phone.', answer: 'He reads the news on his phone every morning.', explain: '中文說「他每天早上看新聞」，但英文的 every morning 不能夾在主詞和動詞中間，要放句尾。' },
    { type: 'correct', wrong: 'This is a nice gift, and I like very much.', answer: 'This is a nice gift, and I like it very much.', explain: 'like 後面一定要有受詞。中文可以只說「我很喜歡」，英文要補上代名詞 it。' }
  ],

  /* ---------------- g02 be 動詞 ---------------- */
  g02: [
    {
      type: 'choice',
      q: 'The new chairs in the meeting room _____ very comfortable.',
      options: ['is', 'are', 'am', 'be'],
      answer: 1,
      zh: '會議室裡的新椅子很舒服。',
      explain: '主詞是 The new chairs（複數），in the meeting room 只是補充地點，所以 be 動詞用 are。',
      why: ['主詞是 chairs，不是離空格最近的單數 room。', '', 'am 只能配主詞 I。', 'be 是原形，放進句子要變成 am / is / are。']
    },
    {
      type: 'choice',
      q: 'Everyone in my office _____ very friendly.',
      options: ['are', 'be', 'does', 'is'],
      answer: 3,
      zh: '我辦公室裡的每個人都很友善。',
      explain: 'everyone 雖然指「大家」，文法上是單數，be 動詞用 is。看到 every- 開頭的字就當單數。',
      why: ['「大家」聽起來是很多人，但 everyone 文法上是單數。', 'be 是原形，放進句子要變成 is。', 'friendly 是形容詞，前面用 be 動詞，不用 does。', '']
    },
    {
      type: 'choice',
      q: '_____ your manager in the office today?',
      options: ['Is', 'Does', 'Are', 'Do'],
      answer: 0,
      zh: '你的經理今天在辦公室嗎？',
      explain: '句子裡沒有一般動詞，只有地點 in the office，所以用 be 動詞問；主詞 your manager 是單數，用 Is。',
      why: ['', 'Does 後面要有原形動詞，這句只有地點，沒有動詞。', '主詞 your manager 是單數；別被 your 影響選 Are。', 'Do 要配一般動詞，而且主詞是單數。']
    },
    {
      type: 'choice',
      q: 'My parents _____ in a small town in the south.',
      options: ['are live', 'living', 'live', 'is live'],
      answer: 2,
      zh: '我父母住在南部的一個小鎮。',
      explain: 'live 本身就是一般動詞，直接放在主詞後面。be 動詞和一般動詞原形不能同時當主要動詞。',
      why: ['live 是一般動詞，前面不能再加 are。', 'V-ing 前面要有 be 動詞才能當動詞用。', '', '多加了 be 動詞，而且 parents 是複數也不配 is。']
    },
    {
      type: 'choice',
      q: 'How much _____ these two tickets?',
      options: ['is', 'are', 'do', 'does'],
      answer: 1,
      zh: '這兩張票多少錢？',
      explain: '問價錢是 How much + be 動詞 + 主詞。be 動詞跟著後面的主詞 these two tickets（複數）變，用 are。',
      why: ['主詞是後面的 these two tickets，複數要用 are。', '', '句中沒有一般動詞（如 cost），不能用 do。', '沒有一般動詞可以配 does，而且 tickets 是複數。']
    },
    {
      type: 'choice',
      q: 'I _____ sure about the meeting time.',
      options: ["don't", 'not', "isn't", 'am not'],
      answer: 3,
      zh: '我不確定開會的時間。',
      explain: 'sure 是形容詞，前面要有 be 動詞；否定是 be + not。主詞是 I，所以用 am not。',
      why: ["sure 是形容詞不是動詞，否定不用 don't。", '中文「我不確定」沒有「是」，英文不能少了 am。', '主詞 I 配 am，不配 is。', '']
    },
    {
      type: 'choice',
      q: 'My keys _____ my other bag.',
      options: ['in', 'is in', 'are in', 'be in'],
      answer: 2,
      zh: '我的鑰匙在另一個包包裡。',
      explain: '中文的「在」本身就是動詞，英文的 in 只是介系詞，前面一定要有 be 動詞。keys 是複數，用 are in。',
      why: ['in 只是介系詞，句子沒有動詞；要補上 be 動詞。', 'keys 是複數，be 動詞用 are 不用 is。', '', 'be 是原形，要依主詞 keys 變成 are。']
    },
    {
      type: 'choice',
      q: 'The price of these shoes _____ too high for me.',
      options: ['is', 'are', 'be', 'does'],
      answer: 0,
      zh: '這雙鞋的價格對我來說太高了。',
      explain: '真正的主詞是 The price（單數），of these shoes 只是說明「什麼的價格」，所以用 is。',
      why: ['', '主詞是 price，不是離空格最近的複數 shoes。', 'be 是原形，放進句子要變成 is。', 'high 是形容詞，前面用 be 動詞，不用 does。']
    },
    { type: 'order', tokens: ['ready', 'the', 'are', 'meeting', 'we', 'for', 'not'], answer: 'We are not ready for the meeting', zh: '我們還沒準備好開會。' },
    { type: 'order', tokens: ['your', 'at', 'is', 'day', 'this', 'work', 'first'], answer: 'Is this your first day at work?', zh: '這是你第一天上班嗎？' },
    { type: 'order', tokens: ['a', 'nurse', 'my', 'hospital', 'is', 'at', 'sister', 'a'], answer: 'My sister is a nurse at a hospital', zh: '我姊姊在醫院當護士。' },
    { type: 'correct', wrong: 'The people in my team is very nice.', answer: 'The people in my team are very nice.', explain: '主詞是 The people（複數），不是離動詞最近的 team，所以 be 動詞用 are。' },
    { type: 'correct', wrong: 'Are you know the way to the station?', answer: 'Do you know the way to the station?', explain: 'know 是一般動詞，疑問句要用 Do 開頭。be 動詞和一般動詞原形不能一起當主要動詞。' },
    { type: 'correct', wrong: 'My boss very busy this week.', answer: 'My boss is very busy this week.', explain: '中文「老闆很忙」不用「是」，但英文形容詞 busy 前面一定要有 be 動詞。' }
  ],

  /* ---------------- g03 現在簡單式 ---------------- */
  g03: [
    {
      type: 'choice',
      q: 'My wife _____ the bus to work every day.',
      options: ['take', 'takes', 'is take', 'taking'],
      answer: 1,
      zh: '我太太每天搭公車上班。',
      explain: 'every day 表示習慣，用現在簡單式；主詞 My wife 是第三人稱單數，動詞加 s：takes。',
      why: ['My wife 是第三人稱單數，動詞不能用原形，要加 s。', '', 'be 動詞和一般動詞原形不能疊在一起用。', 'V-ing 前面沒有 be 不能當動詞；every day 也是習慣。']
    },
    {
      type: 'choice',
      q: "My boss doesn't _____ coffee after lunch.",
      options: ['drinks', 'drinking', 'drank', 'drink'],
      answer: 3,
      zh: '我老闆午餐後不喝咖啡。',
      explain: "doesn't 已經帶了第三人稱單數的 s，後面的動詞一律回到原形 drink。",
      why: ["doesn't 已經有 s 了，後面的動詞不再加 s。", "doesn't 後面接原形；V-ing 要配 be 動詞。", "doesn't 是現在式的否定，後面不接過去式。", '']
    },
    {
      type: 'choice',
      q: 'Where _____ your parents live now?',
      options: ['does', 'are', 'do', 'is'],
      answer: 2,
      zh: '你父母現在住在哪裡？',
      explain: '句中有一般動詞 live，疑問句要借助 do / does；主詞 your parents 是複數，用 do。',
      why: ['does 配第三人稱單數；your parents 是複數。', '已經有一般動詞 live，不能再用 be 動詞 are 來問。', '', '有一般動詞 live 不用 be 動詞，parents 也是複數。']
    },
    {
      type: 'choice',
      q: 'Most people in my office _____ lunch at twelve.',
      options: ['have', 'has', 'having', 'is having'],
      answer: 0,
      zh: '我辦公室裡大部分的人十二點吃午餐。',
      explain: '主詞是 Most people（複數），不是後面的 office，所以動詞用原形 have，不加 s。',
      why: ['', '主詞是 people（複數），不是單數的 office。', 'V-ing 不能單獨當動詞，前面要有 be 動詞。', 'people 是複數不配 is；講習慣也不用進行式。']
    },
    {
      type: 'choice',
      q: 'The new office _____ a large kitchen.',
      options: ['have', 'having', 'has', 'haves'],
      answer: 2,
      zh: '新辦公室有一個大廚房。',
      explain: '主詞 The new office 是第三人稱單數，have 的第三人稱單數是不規則的 has。',
      why: ['The new office 是單數，have 要變成 has。', '「有」不是 having；V-ing 前面沒有 be 不能當動詞。', '', 'have 加 s 是不規則變化，寫成 has，不是 haves。']
    },
    {
      type: 'choice',
      q: 'I usually _____ home at about seven.',
      options: ['gets', 'get', 'am getting', 'getting'],
      answer: 1,
      zh: '我通常七點左右到家。',
      explain: 'usually 表示習慣，用現在簡單式；主詞是 I，動詞用原形 get，不加 s。',
      why: ['主詞是 I，不是第三人稱單數，動詞不加 s。', '', 'usually 講的是習慣，不是此刻正在做，不用進行式。', 'V-ing 不能單獨當動詞；講習慣用原形 get。']
    },
    {
      type: 'choice',
      q: 'We _____ work on public holidays.',
      options: ["doesn't", "aren't", 'not', "don't"],
      answer: 3,
      zh: '我們國定假日不上班。',
      explain: "work 是一般動詞，否定要借助 do；主詞 We 不是第三人稱單數，所以用 don't。",
      why: ["doesn't 配第三人稱單數，We 要用 don't。", 'work 是一般動詞，否定借 do，不用 be 動詞。', '中文「不上班」直接加「不」，英文 not 前要有 do。', '']
    },
    {
      type: 'choice',
      q: 'The bus to the station _____ every twenty minutes.',
      options: ['leaves', 'leave', 'leaving', 'are leaving'],
      answer: 0,
      zh: '往車站的公車每二十分鐘一班。',
      explain: 'every twenty minutes 是固定的班次，用現在簡單式；主詞 The bus 是單數，動詞加 s。',
      why: ['', '主詞 The bus 是第三人稱單數，動詞要加 s。', 'V-ing 前面沒有 be 動詞；固定班次用現在簡單式。', 'The bus 是單數不配 are；固定班次也不用進行式。']
    },
    { type: 'order', tokens: ['work', 'Friday', 'she', 'not', 'afternoons', 'does', 'on'], answer: 'She does not work on Friday afternoons', alt: ['On Friday afternoons she does not work'], zh: '她星期五下午不上班。' },
    { type: 'order', tokens: ['the', 'does', 'open', 'what', 'bank', 'time'], answer: 'What time does the bank open?', zh: '銀行幾點開門？' },
    { type: 'order', tokens: ['your', 'live', 'parents', 'does', 'with', 'brother', 'your'], answer: 'Does your brother live with your parents?', zh: '你弟弟跟你父母住在一起嗎？' },
    { type: 'correct', wrong: 'Everyone in my team want a longer holiday.', answer: 'Everyone in my team wants a longer holiday.', explain: 'everyone 文法上是第三人稱單數，動詞要加 s：wants。' },
    { type: 'correct', either: true, wrong: 'I am not eat meat or fish.', answer: 'I do not eat meat or fish.', explain: 'eat 是一般動詞，否定要借助 do：do not eat。be 動詞不能和動詞原形疊在一起。' },
    { type: 'correct', wrong: 'Where your sister works now?', answer: 'Where does your sister work now?', explain: '有一般動詞的疑問句要加 does，放在主詞前面；加了 does 以後動詞回到原形 work。' }
  ],

  /* ---------------- g04 過去簡單式 ---------------- */
  g04: [
    {
      type: 'choice',
      q: 'We _____ to a nice restaurant last night.',
      options: ['go', 'goes', 'went', 'gone'],
      answer: 2,
      zh: '我們昨晚去了一家不錯的餐廳。',
      explain: 'last night 是過去的時間，動詞用過去式。go 是不規則動詞，過去式是 went。',
      why: ['中文動詞不變化，但 last night 是過去，不能用原形。', 'goes 是現在式，而且主詞 We 也不加 es。', '', 'gone 是過去分詞，要和 have 連用，不能單獨當動詞。']
    },
    {
      type: 'choice',
      q: 'I _____ this jacket two years ago.',
      options: ['buy', 'bought', 'buyed', 'buying'],
      answer: 1,
      zh: '這件外套是我兩年前買的。',
      explain: '看到 ago 就是過去式。buy 是不規則動詞，過去式是 bought。',
      why: ['two years ago 是過去的時間，不能用原形。', '', 'buy 是不規則動詞，過去式不是加 ed。', 'V-ing 不能單獨當動詞，也不能表示過去。']
    },
    {
      type: 'choice',
      q: "She didn't _____ the message until this morning.",
      options: ['saw', 'seen', 'sees', 'see'],
      answer: 3,
      zh: '她到今天早上才看到那則訊息。',
      explain: "didn't 已經表示過去，後面的動詞回到原形 see。一個句子不會出現兩個過去式。",
      why: ["didn't 已經是過去式，後面不能再用過去式 saw。", 'seen 是過去分詞，要和 have 連用。', "sees 是現在式第三人稱；didn't 後面接原形。", '']
    },
    {
      type: 'choice',
      q: '_____ you at the office yesterday afternoon?',
      options: ['Did', 'Was', 'Were', 'Are'],
      answer: 2,
      zh: '你昨天下午在辦公室嗎？',
      explain: '句中沒有一般動詞，只有地點 at the office，要用 be 動詞；yesterday 是過去，you 配 were。',
      why: ['Did 後面要有原形動詞，這句只有地點沒有動詞。', 'you 的 be 動詞過去式是 were，不是 was。', '', 'yesterday afternoon 是過去，不能用現在式 Are。']
    },
    {
      type: 'choice',
      q: 'The tickets _____ very expensive last year, so we bought four.',
      options: ["weren't", "wasn't", "didn't", "aren't"],
      answer: 0,
      zh: '去年票不太貴，所以我們買了四張。',
      explain: "expensive 是形容詞，否定用 be + not；last year 是過去，tickets 是複數，所以用 weren't。",
      why: ['', "tickets 是複數，過去式用 weren't，不用 wasn't。", "expensive 是形容詞不是動詞，不能用 didn't。", 'last year 是過去的時間，不能用現在式。']
    },
    {
      type: 'choice',
      q: 'When I was a student, I _____ to school every day.',
      options: ['walk', 'am walking', 'was walk', 'walked'],
      answer: 3,
      zh: '我當學生的時候，每天走路上學。',
      explain: 'When I was a student 把時間定在過去，所以用過去式 walked。every day 不一定是現在式，要看整句的時間。',
      why: ['看到 every day 就選現在式；但前面是過去的時間。', '進行式講此刻正在做；這裡是過去的習慣。', '過去式是把動詞加 ed，不是在原形前面加 was。', '']
    },
    {
      type: 'choice',
      q: 'What time _____ you get home last night?',
      options: ['do', 'did', 'were', 'was'],
      answer: 1,
      zh: '你昨晚幾點到家？',
      explain: 'last night 是過去，句中有一般動詞 get，疑問句用 did，後面 get 保持原形。',
      why: ['last night 是過去的時間，do 是現在式。', '', '句中有一般動詞 get，要用 did；were 不接原形動詞。', '有一般動詞 get 不用 be 動詞，you 也不配 was。']
    },
    {
      type: 'choice',
      q: 'I _____ at home last weekend because I was sick.',
      options: ['stayed', 'stay', 'staying', 'did stayed'],
      answer: 0,
      zh: '我上週末因為生病待在家裡。',
      explain: 'last weekend 是過去的時間，一般動詞直接變過去式：stay → stayed。',
      why: ['', 'last weekend 是過去，動詞不能用原形。', 'V-ing 前面沒有 be 動詞，也看不出是過去。', 'did 後面接原形；肯定句直接用 stayed 就好。']
    },
    { type: 'order', tokens: ['time', 'not', 'we', 'lunch', 'did', 'for', 'have'], answer: 'We did not have time for lunch', zh: '我們沒時間吃午餐。' },
    { type: 'order', tokens: ['buy', 'you', 'that', 'where', 'jacket', 'did'], answer: 'Where did you buy that jacket?', zh: '你那件外套在哪裡買的？' },
    { type: 'order', tokens: ['happy', 'the', 'were', 'with', 'they', 'food', 'not'], answer: 'They were not happy with the food', zh: '他們對食物不滿意。' },
    { type: 'correct', wrong: 'My friends was late for dinner last night.', answer: 'My friends were late for dinner last night.', explain: 'My friends 是複數，be 動詞的過去式用 were；was 只配 I / he / she / it。' },
    { type: 'correct', wrong: 'Yesterday I meet an old friend at the station.', answer: 'Yesterday I met an old friend at the station.', explain: 'Yesterday 是過去的時間，動詞要用過去式。meet 是不規則動詞，過去式是 met。' },
    { type: 'correct', wrong: 'She was call me three times this morning.', answer: 'She called me three times this morning.', explain: '過去式是把動詞本身變成 called，不是在原形 call 前面加 was。' }
  ],

  /* ---------------- g05 名詞單複數與可數性 ---------------- */
  g05: [
    {
      type: 'choice',
      q: 'How _____ do you have this week?',
      options: ['much meetings', 'many meetings', 'many meeting', 'much meeting'],
      answer: 1,
      zh: '你這星期有幾場會議？',
      explain: 'meeting 是可數名詞，問數量用 How many，而且後面的名詞要用複數 meetings。',
      why: ['much 配不可數名詞；meeting 可數，要用 many。', '', 'many 後面的可數名詞要加 s。', 'meeting 可數：要用 many，名詞也要加 s。']
    },
    {
      type: 'choice',
      q: "I don't have _____ time before the next meeting.",
      options: ['many', 'a few', 'much', 'a lot'],
      answer: 2,
      zh: '下一場會議前我沒有多少時間。',
      explain: 'time 當「時間」是不可數名詞（後面沒有 s），前面用 much。否定句常說 not much。',
      why: ['many 配可數複數；time 當「時間」不可數。', 'a few 配可數複數名詞，time 不可數。', '', 'a lot 後面要加 of 才能接名詞：a lot of time。']
    },
    {
      type: 'choice',
      q: 'My manager gave me _____ about the interview.',
      options: ['an advice', 'some advices', 'many advice', 'some advice'],
      answer: 3,
      zh: '經理給了我一些關於面試的建議。',
      explain: 'advice 是不可數名詞：不加 an、不加 s。要表示「一些」用 some advice。',
      why: ['中文說「一個建議」，但 advice 不可數，不能加 an。', 'advice 不可數，永遠沒有複數形 advices。', 'many 配可數複數；advice 不可數。', '']
    },
    {
      type: 'choice',
      q: 'All the _____ in this room is new.',
      options: ['furniture', 'furnitures', 'chair', 'chairs'],
      answer: 0,
      zh: '這個房間裡所有的家具都是新的。',
      explain: '動詞是單數 is，所以主詞要是不可數名詞 furniture。不可數名詞沒有複數形，動詞用單數。',
      why: ['', 'furniture 不可數，沒有複數形 furnitures。', 'All the 加可數名詞要用複數，不能用單數 chair。', 'chairs 是複數，動詞要用 are，但句中是 is。']
    },
    {
      type: 'choice',
      q: 'Both of her _____ go to the same school.',
      options: ['child', 'childs', 'children', 'childrens'],
      answer: 2,
      zh: '她的兩個孩子上同一所學校。',
      explain: 'Both of 後面接複數名詞。child 的複數是不規則的 children，本身已經是複數，不再加 s。',
      why: ['Both 是「兩個都」，後面的名詞要用複數。', 'child 的複數是不規則變化，不是加 s。', '', 'children 已經是複數，不能再加 s。']
    },
    {
      type: 'choice',
      q: 'I need to buy _____ for my trip.',
      options: ['new bag', 'a new bags', 'two new bag', 'a new bag'],
      answer: 3,
      zh: '我需要為這趟旅行買一個新包包。',
      explain: 'bag 是可數名詞：單數前面一定要有 a（a new bag），兩個以上就要加 s。',
      why: ['單數可數名詞不能「裸奔」，前面要有 a。', 'a 只配單數名詞，bags 是複數。', '數字 two 後面的名詞要加 s：two new bags。', '']
    },
    {
      type: 'choice',
      q: 'This is _____ in the city.',
      options: ['one of the best restaurants', 'one of the best restaurant', 'one of best restaurants', 'one of the bests restaurants'],
      answer: 0,
      zh: '這是城裡最好的餐廳之一。',
      explain: 'one of the … 是「…其中之一」，後面的名詞一定是複數：one of the best restaurants。',
      why: ['', '「其中之一」表示有很多家，名詞要用複數。', '最高級 best 前面要有 the。', '形容詞 best 不加 s；複數只加在名詞上。']
    },
    {
      type: 'choice',
      q: '_____ in the hotel has a small kitchen.',
      options: ['Every rooms', 'Every room', 'All room', 'Every of rooms'],
      answer: 1,
      zh: '這家飯店的每個房間都有小廚房。',
      explain: 'every 後面接單數可數名詞，動詞也用單數。句中的 has 就是線索：Every room has …。',
      why: ['「每個房間」感覺很多間，但 every 後面接單數。', '', 'all 後面的可數名詞要用複數，動詞也不會是 has。', 'every 後面直接接名詞；each of the rooms 才用 of。']
    },
    { type: 'order', tokens: ['much', 'not', 'time', 'she', 'free', 'have', 'does'], answer: 'She does not have much free time', alt: ['She does not have much time free'], zh: '她沒有多少空閒時間。' },
    { type: 'order', tokens: ['a', 'advice', 'gave', 'of', 'he', 'piece', 'me'], answer: 'He gave me a piece of advice', zh: '他給了我一個建議。' },
    { type: 'order', tokens: ['a', 'milk', 'drink', 'my', 'of', 'children', 'lot'], answer: 'My children drink a lot of milk', zh: '我的孩子喝很多牛奶。' },
    { type: 'correct', wrong: 'How many money do you need for the trip?', answer: 'How much money do you need for the trip?', explain: 'money 是不可數名詞，問數量用 How much；How many 配可數名詞的複數。' },
    { type: 'correct', wrong: 'I have a lot of works to do today.', answer: 'I have a lot of work to do today.', explain: 'work 當「工作」是不可數名詞，不加 s。works 是「作品」的意思。' },
    { type: 'correct', wrong: 'I waited for two hour at the station.', answer: 'I waited for two hours at the station.', explain: '數字是 2 以上，可數名詞要加 s：two hours。中文「兩小時」名詞不變，英文要變。' }
  ],

  /* ---------------- g06 冠詞 ---------------- */
  g06: [
    {
      type: 'choice',
      q: 'My brother got a job at _____ university in Japan.',
      options: ['a', 'an', 'the', '—'],
      answer: 0,
      zh: '我哥哥在日本的一所大學找到了工作。',
      explain: 'a / an 看發音：university 開頭發 /juː/（像 y 的子音），所以用 a。第一次提到、沒說是哪一所，也用 a。',
      why: ['', '看發音不看拼字：university 開頭是子音 /j/。', '日本有很多大學，對方不知道是哪一所，不能用 the。', 'university 是單數可數名詞，前面不能沒有冠詞。']
    },
    {
      type: 'choice',
      q: 'I bought a shirt and a jacket, but _____ was too small.',
      options: ['a jacket', 'jacket', 'the jackets', 'the jacket'],
      answer: 3,
      zh: '我買了一件襯衫和一件外套，但那件外套太小了。',
      explain: '前面已經提過 a jacket，第二次提到同一件，雙方都知道是哪一件，所以用 the jacket。',
      why: ['a 是第一次提到；這裡是剛才買的那一件。', '單數可數名詞 jacket 前面不能沒有冠詞。', '只買了一件外套，而且動詞是單數 was。', '']
    },
    {
      type: 'choice',
      q: 'My father was _____ office worker for thirty years.',
      options: ['a', 'an', 'the', '—'],
      answer: 1,
      zh: '我父親當了三十年的上班族。',
      explain: '說某人的職業用「a / an + 單數名詞」。冠詞看下一個字的發音：office 是母音開頭，所以用 an。',
      why: ['office 是母音開頭，要用 an 不用 a。', '', '職業是說身分，不是指特定的某一位職員。', '中文「是上班族」不用冠詞，英文職業前要加 an。']
    },
    {
      type: 'choice',
      q: 'We stayed at _____ as last year.',
      options: ['same hotel', 'a same hotel', 'the same hotel', 'one same hotel'],
      answer: 2,
      zh: '我們住的飯店和去年同一家。',
      explain: 'same 前面固定加 the：the same + 名詞。「同一家」已經限定是哪一家了。',
      why: ['中文「同一家飯店」沒有冠詞，英文 same 前要加 the。', '「同一家」是特定的，不能用表示任意一個的 a。', '', '「同一家」的「一」不翻成 one；固定說 the same。']
    },
    {
      type: 'choice',
      q: 'We usually _____ at twelve thirty.',
      options: ['have lunch', 'have a lunch', 'have the lunch', 'have lunches'],
      answer: 0,
      zh: '我們通常十二點半吃午餐。',
      explain: '三餐（breakfast / lunch / dinner）前面不加冠詞：have lunch 是固定用法。usually 表示是每天的習慣，不是特定某一餐。',
      why: ['', '三餐名稱前不加 a；have lunch 是固定用法。', '泛指每天的午餐，不是特定某一頓，不加 the。', 'have lunch 的 lunch 不加 s，也不加冠詞。']
    },
    {
      type: 'choice',
      q: "She doesn't eat _____, so we ordered fish.",
      options: ['a meat', 'the meat', 'meats', 'meat'],
      answer: 3,
      zh: '她不吃肉，所以我們點了魚。',
      explain: '這裡的 meat 泛指「肉類」這一整類，是不可數名詞：不加冠詞，也不加 s。',
      why: ['meat 是不可數名詞，不能加 a。', '加 the 是指特定的那塊肉；這裡是說她不吃肉類。', '泛指肉類時 meat 不可數，不加 s。', '']
    },
    {
      type: 'choice',
      q: 'Do you have _____ extra pen I can borrow?',
      options: ['the', '—', 'an', 'a'],
      answer: 2,
      zh: '你有多的筆可以借我嗎？',
      explain: '冠詞看「下一個字」的發音：extra 是母音開頭，所以用 an。任何一支筆都行，不是特定的，所以不用 the。',
      why: ['不是指特定哪一支，任何一支都可以，不用 the。', 'pen 是單數可數名詞，前面不能沒有冠詞。', '', '冠詞看下一個字 extra（母音開頭），不是看 pen。']
    },
    {
      type: 'choice',
      q: 'What is _____ of your hotel?',
      options: ['name', 'the name', 'a name', 'names'],
      answer: 1,
      zh: '你住的飯店叫什麼名字？',
      explain: '後面的 of your hotel 把 name 限定住了——你的飯店只有一個名字，所以用 the name。',
      why: ['中文「飯店的名字」沒有冠詞；單數名詞前不能空著。', '', '飯店只有一個名字，是特定的，不能用 a。', '飯店只有一個名字，而且動詞是單數 is。']
    },
    { type: 'order', tokens: ['to', 'hour', 'the', 'it', 'reach', 'an', 'airport', 'takes'], answer: 'It takes an hour to reach the airport', alt: ['To reach the airport it takes an hour'], zh: '到機場要一個小時。' },
    { type: 'order', tokens: ['time', 'the', 'had', 'at', 'we', 'party', 'a', 'great'], answer: 'We had a great time at the party', alt: ['At the party we had a great time'], zh: '我們在派對上玩得很開心。' },
    { type: 'order', tokens: ['only', 'in', 'the', 'she', 'doctor', 'is', 'village', 'the'], answer: 'She is the only doctor in the village', alt: ['In the village she is the only doctor'], zh: '她是村裡唯一的醫生。' },
    { type: 'correct', wrong: 'We went to the restaurant by the taxi.', answer: 'We went to the restaurant by taxi.', explain: '「by + 交通工具」表示搭乘方式時不加冠詞：by taxi、by bus、by train。' },
    { type: 'correct', wrong: 'She is a honest person, and everyone trusts her.', answer: 'She is an honest person, and everyone trusts her.', explain: 'honest 的 h 不發音，開頭是母音，所以用 an。a / an 看發音不看拼字。' },
    { type: 'correct', wrong: 'Can you close window, please?', answer: 'Can you close the window, please?', explain: '說話的人和聽的人都知道是哪一扇窗，要加 the。單數可數名詞前面不能沒有限定詞。' }
  ],

  /* ---------------- g07 介系詞 in / on / at ---------------- */
  g07: [
    {
      type: 'choice',
      q: 'Our flight leaves _____ Friday night.',
      options: ['at', 'in', 'on', 'in the'],
      answer: 2,
      zh: '我們的班機星期五晚上起飛。',
      explain: '單獨說是 at night，但前面有 Friday，變成「特定某一天的晚上」，就跟著星期用 on。',
      why: ['at night 沒錯，但加了 Friday 是特定某天，改用 on。', 'in 用在月份、年份；有星期幾的時段用 on。', '', 'in the evening 的說法不能套在 Friday night 上。']
    },
    {
      type: 'choice',
      q: 'The new manager will start _____ next Tuesday.',
      options: ['—', 'on', 'in', 'at'],
      answer: 0,
      zh: '新經理下星期二開始上班。',
      explain: '時間前面有 next / last / this / every 時，不加任何介系詞：next Tuesday。',
      why: ['', '星期幾平常用 on，但前面有 next 就不加介系詞。', 'in 用在月份、年份，而且 next 前面不加介系詞。', 'at 用在幾點鐘，而且 next 前面不加介系詞。']
    },
    {
      type: 'choice',
      q: 'He never drinks coffee _____ night.',
      options: ['in', 'at', 'on', 'at the'],
      answer: 1,
      zh: '他晚上從不喝咖啡。',
      explain: 'night 是例外：固定說 at night（不加 the）。早上、下午、傍晚則是 in the morning / afternoon / evening。',
      why: ['in 要配 the（in the morning）；night 固定用 at。', '', 'on 用在特定某一天（on Friday night），這裡沒有。', 'at night 是固定用法，中間不加 the。']
    },
    {
      type: 'choice',
      q: 'The train will arrive _____ ten minutes.',
      options: ['after', 'at', 'for', 'in'],
      answer: 3,
      zh: '火車十分鐘後到。',
      explain: 'will arrive 講的是未來；從現在算起「多久之後」用 in + 一段時間：in ten minutes。',
      why: ['「十分鐘後」直譯成 after；從現在算起要用 in。', 'at 接一個時間點（at 9:00），不接一段時間。', 'for ten minutes 是「持續十分鐘」，不是十分鐘後。', '']
    },
    {
      type: 'choice',
      q: 'I often read the news _____ the train to work.',
      options: ['in', 'on', 'at', 'by'],
      answer: 1,
      zh: '我常在上班的火車上看新聞。',
      explain: '公車、火車、飛機這類可以在裡面走動的大眾交通工具用 on：on the train。',
      why: ['in 用在 car / taxi 這種小車；火車用 on。', '', 'at 指一個地點（at the station），不是在車上。', 'by train 表示交通方式且不加 the；這裡是說位置。']
    },
    {
      type: 'choice',
      q: 'We sat _____ the car and waited for the rain to stop.',
      options: ['in', 'on', 'at', 'into'],
      answer: 0,
      zh: '我們坐在車裡等雨停。',
      explain: '汽車、計程車這種只能坐著的小空間用 in：in the car。公車和火車才用 on。',
      why: ['', '中文說「車上」，但汽車用 in；on 變成坐在車頂。', 'at 指一個地點；人在車子「裡面」要用 in。', 'into 是「進入」的動作；坐在裡面用 in。']
    },
    {
      type: 'choice',
      q: "I'll wait for you _____ the bus stop.",
      options: ['in', 'on', 'to', 'at'],
      answer: 3,
      zh: '我在公車站等你。',
      explain: '公車站是一個「點」——約定碰面的地點，用 at：at the bus stop。',
      why: ['in 是在空間內部；公車站是一個點，不是房間。', 'on 是在表面上或在車上；站牌旁邊用 at。', '「到公車站等」的「到」是移動；等的位置用 at。', '']
    },
    {
      type: 'choice',
      q: 'Sorry, she is _____ work until six today.',
      options: ['in', 'at the', 'at', 'in the'],
      answer: 2,
      zh: '抱歉，她今天上班到六點。',
      explain: '「在上班」是固定用法 at work：用 at，而且 work 前面不加 the。',
      why: ['中文「在上班」直譯成 in；固定說法是 at work。', 'at work 是固定用法，work 前面不加 the。', '', '介系詞要用 at，而且 work 前面不加 the。']
    },
    { type: 'order', tokens: ['the', 'May', 'is', 'of', 'her', 'middle', 'in', 'birthday'], answer: 'Her birthday is in the middle of May', zh: '她的生日在五月中。' },
    { type: 'order', tokens: ['on', 'office', 'the', 'second', 'is', 'post', 'floor', 'the'], answer: 'The post office is on the second floor', alt: ['On the second floor is the post office'], zh: '郵局在二樓。' },
    { type: 'order', tokens: ['on', 'hotel', 'we', 'night', 'at', 'Sunday', 'the', 'arrived'], answer: 'We arrived at the hotel on Sunday night', alt: ['On Sunday night we arrived at the hotel', 'We arrived on Sunday night at the hotel'], zh: '我們星期天晚上抵達飯店。' },
    { type: 'correct', wrong: 'The new store will open in March 3.', answer: 'The new store will open on March 3.', explain: '只說月份用 in March，但有日期（3 號）就是特定的某一天，要用 on。' },
    { type: 'correct', either: true, wrong: 'She started her new job on last Monday.', answer: 'She started her new job last Monday.', explain: '時間前面有 last / next / this / every 時，不加 on 這類介系詞。' },
    { type: 'correct', wrong: 'We had dinner in home last night.', answer: 'We had dinner at home last night.', explain: '「在家」是固定用法 at home。中文「在家裡」容易直譯成 in，但 home 前面用 at。' }
  ],

  /* ---------------- g08 There is / There are ---------------- */
  g08: [
    {
      type: 'choice',
      q: 'How many people _____ in your team?',
      options: ['there are', 'are there', 'have', 'there have'],
      answer: 1,
      zh: '你的團隊有幾個人？',
      explain: '問「有多少」用 How many + 複數名詞 + are there。疑問句要把 be 動詞 are 放到 there 前面。',
      why: ['疑問句要倒裝，be 動詞 are 要放在 there 前面。', '', '中文「有幾個人」直譯；存在用 there be，不用 have。', 'there 後面接 be 動詞，不接 have。']
    },
    {
      type: 'choice',
      q: 'There _____ a lot of good restaurants in this area.',
      options: ['is', 'has', 'are', 'have'],
      answer: 2,
      zh: '這一帶有很多不錯的餐廳。',
      explain: 'be 動詞看後面真正的名詞 restaurants（複數），用 are。a lot of 裡的 a 不代表單數。',
      why: ['a lot of 的 a 不是單數；名詞 restaurants 是複數。', 'there 後面接 be 動詞表示存在，不接 has。', '', '中文的「有」直譯；there 後面不接 have。']
    },
    {
      type: 'choice',
      q: 'There is someone _____ for you at the front desk.',
      options: ['wait', 'waits', 'waited', 'waiting'],
      answer: 3,
      zh: '櫃台有人在等你。',
      explain: 'There is 的 is 已經是這句的動詞，後面不能再放第二個主要動詞，要用 V-ing（waiting）說明那個人在做什麼。',
      why: ['is 已經是動詞，後面不能再接原形動詞。', '中文「有人在等你」直譯；一句不能有兩個主要動詞。', '句中已經有動詞 is，不能再加一個過去式動詞。', '']
    },
    {
      type: 'choice',
      q: 'My hotel room _____ two large windows.',
      options: ['has', 'have', 'there are', 'there is'],
      answer: 0,
      zh: '我的飯店房間有兩扇大窗戶。',
      explain: '句子已經有主詞 My hotel room，表示它「擁有」什麼用 has。There is / are 是自己當句首，前面不會再有主詞。',
      why: ['', '主詞 My hotel room 是單數，要用 has。', 'there are 要放句首，前面不能再有主詞。', '已經有主詞 My hotel room，不能再用 there is。']
    },
    {
      type: 'choice',
      q: 'There _____ any milk in the kitchen.',
      options: ["aren't", "isn't", "doesn't", "hasn't"],
      answer: 1,
      zh: '廚房裡沒有牛奶了。',
      explain: "milk 是不可數名詞，be 動詞用單數：There isn't any milk。any 不代表複數。",
      why: ['看到 any 就選複數；但 milk 不可數，要用單數。', '', "there 後面接 be 動詞，否定不用 doesn't。", '中文的「沒有」直譯；存在用 there is，不用 has。']
    },
    {
      type: 'choice',
      q: 'There _____ a long line at the bank yesterday.',
      options: ['is', 'were', 'had', 'was'],
      answer: 3,
      zh: '昨天銀行排了很長的隊。',
      explain: 'yesterday 是過去，a long line 是單數，所以用 There was。',
      why: ['yesterday 是過去的時間，不能用現在式 is。', 'a long line 是單數，用 was 不用 were。', '中文的「有」直譯；there 後面接 be 動詞，不接 had。', '']
    },
    {
      type: 'choice',
      q: 'There _____ no direct trains to the city on Sundays.',
      options: ['are', 'is', "isn't", "aren't"],
      answer: 0,
      zh: '星期天沒有直達市區的火車。',
      explain: 'trains 是複數，用 are。句中已經有 no 表示否定，動詞就用肯定形，不能再加 not。',
      why: ['', 'trains 是複數，be 動詞用 are 不用 is。', '已經有 no，再加 not 變成雙重否定；trains 也是複數。', "no 已經是否定，不能再用 aren't（雙重否定）。"]
    },
    {
      type: 'choice',
      q: 'Is there a bank near here? Yes, _____ one on the corner.',
      options: ['it is', 'it has', 'there is', 'there are'],
      answer: 2,
      zh: '這附近有銀行嗎？有，轉角有一家。',
      explain: '問句用 Is there，回答「有」也用 there is。one 代替 a bank，是單數。',
      why: ['it is 是「它是…」；說某處有某物要用 there is。', '「有」直譯成 has；這裡的 it 沒有指任何東西。', '', 'one 是單數（一家），be 動詞用 is。']
    },
    { type: 'order', tokens: ['a', 'here', 'there', 'office', 'is', 'near', 'post'], answer: 'Is there a post office near here?', zh: '這附近有郵局嗎？' },
    { type: 'order', tokens: ['free', 'on', 'there', 'train', 'no', 'are', 'this', 'seats'], answer: 'There are no free seats on this train', alt: ['There are no seats free on this train', 'On this train there are no free seats', 'On this train there are no seats free'], zh: '這班火車沒有空位了。' },
    { type: 'order', tokens: ['two', 'outside', 'were', 'cars', 'the', 'there', 'bank', 'police'], answer: 'There were two police cars outside the bank', alt: ['Outside the bank there were two police cars'], zh: '銀行外面有兩輛警車。' },
    { type: 'correct', wrong: 'There is many cars on the road today.', answer: 'There are many cars on the road today.', explain: 'be 動詞跟著後面的名詞變：many cars 是複數，用 There are。' },
    { type: 'correct', wrong: 'There is a big storm last night.', answer: 'There was a big storm last night.', explain: 'last night 是過去的時間，There is 要變成過去式 There was。' },
    { type: 'correct', wrong: 'In my office have ten people.', answer: 'There are ten people in my office.', explain: '中文「辦公室裡有十個人」的「有」是存在，英文用 There are …，地點放句尾。have 前面一定要有「擁有者」當主詞。' }
  ],

  /* ---------------- g09 代名詞 ---------------- */
  g09: [
    {
      type: 'choice',
      q: 'Could you come to the meeting with _____ tomorrow?',
      options: ['we', 'our', 'us', 'ours'],
      answer: 2,
      zh: '你明天可以跟我們一起去開會嗎？',
      explain: '空格在介系詞 with 後面，介系詞後面一定用受格：with us。',
      why: ['we 是主格，只能放動詞前面；介系詞後用受格。', 'our 是「我們的」，後面要接名詞。', '', 'ours 是「我們的東西」，不是指「我們」這些人。']
    },
    {
      type: 'choice',
      q: 'The staff parked _____ cars behind the building.',
      options: ['their', 'they', 'them', 'theirs'],
      answer: 0,
      zh: '員工把他們的車停在大樓後面。',
      explain: '空格後面有名詞 cars，要用所有格形容詞 their（他們的）+ 名詞。',
      why: ['', 'they 是主格，不能放在名詞 cars 前面表示「的」。', 'them 是受格；後面還有名詞 cars，要用所有格。', 'theirs 後面不能再接名詞。']
    },
    {
      type: 'choice',
      q: 'Our car is black, but _____ is white.',
      options: ['they', 'theirs', 'their', 'them'],
      answer: 1,
      zh: '我們的車是黑色的，但他們的是白色的。',
      explain: '空格後面直接是動詞 is，沒有名詞，所以用所有格代名詞 theirs（= their car）。',
      why: ['they 是「他們」；而且 they 要配 are，不配 is。', '', 'their 後面一定要接名詞，不能直接接 is。', 'them 是受格，不能放在動詞前面當主詞。']
    },
    {
      type: 'choice',
      q: '_____ too late to change the booking now.',
      options: ['Its', 'It', 'Is', "It's"],
      answer: 3,
      zh: '現在要改訂位已經太晚了。',
      explain: "這裡需要「主詞 + be 動詞」：It is too late，縮寫是 It's（有撇號）。Its 是「它的」。",
      why: ['Its 是「它的」，後面要接名詞；這裡缺的是 It is。', '少了 be 動詞；late 是形容詞，前面要有 is。', '英文句子不能沒有主詞，Is 前面要有 It。', '']
    },
    {
      type: 'choice',
      q: 'I bought two shirts but returned _____ the next day.',
      options: ['it', 'they', 'their', 'them'],
      answer: 3,
      zh: '我買了兩件襯衫，但隔天就退掉了。',
      explain: '代替的是 two shirts（複數），又在動詞 returned 後面當受詞，所以用 them。',
      why: ['two shirts 是複數，代名詞要用 them，不用 it。', 'they 是主格；動詞後面是受詞位置。', 'their 是「他們的」，後面要接名詞。', '']
    },
    {
      type: 'choice',
      q: 'My sister brings _____ own lunch to work every day.',
      options: ['his', 'her', 'hers', 'she'],
      answer: 1,
      zh: '我妹妹每天自己帶午餐上班。',
      explain: '主詞 My sister 是女性，「她自己的」是 her own + 名詞。own 前面的所有格要和主詞一致。',
      why: ['中文「他／她」同音，但 sister 是女性，不用 his。', '', 'hers 後面不能再接 own 或名詞。', 'she 是主格，不能放在名詞前面表示「她的」。']
    },
    {
      type: 'choice',
      q: 'She is an old friend of _____.',
      options: ['mine', 'me', 'my', 'I'],
      answer: 0,
      zh: '她是我的一位老朋友。',
      explain: '「我的一個朋友」固定說 a friend of mine：這個 of 後面用所有格代名詞（mine、yours、hers）。',
      why: ['', 'a friend of 後面要用 mine，不用受格 me。', 'my 後面一定要接名詞，不能放在句尾。', 'I 是主格，介系詞 of 後面不能用主格。']
    },
    {
      type: 'choice',
      q: 'Please tell me when _____ arrive at the station.',
      options: ['them', 'their', 'they', "they're"],
      answer: 2,
      zh: '他們到車站的時候請告訴我。',
      explain: 'when 後面是一個新的子句，動詞 arrive 前面要有主詞，所以用主格 they。',
      why: ['arrive 前面是主詞位置，不能用受格 them。', 'their 是「他們的」，後面要接名詞。', '', "they're = they are，後面不能再接原形動詞 arrive。"]
    },
    { type: 'order', tokens: ['our', 'told', 'plan', 'her', 'I', 'new', 'about'], answer: 'I told her about our new plan', zh: '我跟她說了我們的新計畫。' },
    { type: 'order', tokens: ['not', 'bag', 'mine', 'that', 'is', 'black'], answer: 'That black bag is not mine', alt: ['Mine is not that black bag'], zh: '那個黑色的包包不是我的。' },
    { type: 'order', tokens: ['to', 'us', 'new', 'they', 'house', 'invited', 'their'], answer: 'They invited us to their new house', zh: '他們邀請我們去他們的新家。' },
    { type: 'correct', wrong: 'Excuse me, I think this seat is my.', answer: 'Excuse me, I think this seat is mine.', explain: 'my 後面一定要接名詞。後面沒有名詞時，用所有格代名詞 mine（= my seat）。' },
    { type: 'correct', wrong: "The restaurant changed it's menu last week.", answer: 'The restaurant changed its menu last week.', explain: "it's 是 it is 的縮寫；「它的」是 its，沒有撇號。" },
    { type: 'correct', either: true, wrong: 'My father is a doctor, and she works in a hospital.', answer: 'My father is a doctor, and he works in a hospital.', explain: 'father 是男性，代名詞用 he。中文「他／她」發音一樣，說英文時要特別留意性別。' }
  ],

  /* ---------------- g10 形容詞位置與頻率副詞 ---------------- */
  g10: [
    {
      type: 'choice',
      q: 'This road _____ busy in the morning.',
      options: ['always is', 'is always', 'always', 'are always'],
      answer: 1,
      zh: '這條路早上總是很塞。',
      explain: 'busy 是形容詞，句子要有 be 動詞；頻率副詞 always 放在 be 動詞後面：is always。',
      why: ['頻率副詞要放在 be 動詞後面，不是前面。', '', '少了 be 動詞；busy 是形容詞，不能沒有 is。', '主詞 This road 是單數，be 動詞用 is。']
    },
    {
      type: 'choice',
      q: "He doesn't _____ on Saturdays.",
      options: ['usually work', 'work usually', 'usually works', 'usual work'],
      answer: 0,
      zh: '他星期六通常不上班。',
      explain: "有助動詞 doesn't 時，頻率副詞 usually 放在助動詞和動詞中間；doesn't 後面的動詞用原形 work。",
      why: ['', '頻率副詞放在一般動詞 work 前面，不放後面。', "doesn't 後面的動詞要用原形，不加 s。", 'usual 是形容詞；修飾動詞要用副詞 usually。']
    },
    {
      type: 'choice',
      q: '_____ late on Fridays?',
      options: ['Are you often work', 'Do you work often', 'Do you often work', 'Often you work'],
      answer: 2,
      zh: '你星期五常常工作到很晚嗎？',
      explain: '一般動詞的疑問句是「Do + 主詞 + 頻率副詞 + 原形動詞」：often 緊貼在動詞 work 前面。',
      why: ['work 是一般動詞，疑問句用 Do，不用 Are。', 'often 不能夾在 work 和 late 中間，要放 work 前。', '', '疑問句要用 Do 開頭，不能只在直述句後加問號。']
    },
    {
      type: 'choice',
      q: 'We _____ in your new product.',
      options: ['are very interesting', 'very interest', 'are very interest', 'are very interested'],
      answer: 3,
      zh: '我們對貴公司的新產品很有興趣。',
      explain: '人「感到」有興趣用 -ed 形容詞，前面要有 be 動詞：be interested in。看到後面的 in 就想到這個組合。',
      why: ['-ing 是「令人感興趣的」；主詞是人，要用 -ed。', '「很有興趣」直譯；少了 be 動詞，very 也不修飾動詞。', 'be 動詞後面要接形容詞 interested，不是 interest。', '']
    },
    {
      type: 'choice',
      q: 'They sell many _____ kinds of tea.',
      options: ['differents', 'difference', 'different', 'differently'],
      answer: 2,
      zh: '他們賣很多不同種類的茶。',
      explain: '名詞 kinds 前面要用形容詞 different。英文形容詞永遠不變形，名詞是複數也不加 s。',
      why: ['形容詞不加 s，即使後面的名詞是複數。', 'difference 是名詞，不能放在名詞前面當形容詞。', '', '-ly 是副詞，修飾動詞；修飾名詞要用形容詞。']
    },
    {
      type: 'choice',
      q: 'I _____ eat breakfast before work.',
      options: ['never', "don't never", 'am never', 'not'],
      answer: 0,
      zh: '我上班前從來不吃早餐。',
      explain: "never 本身就是否定，直接放在一般動詞 eat 前面，不需要再加 don't。",
      why: ['', "never 已經是否定，再加 don't 變成雙重否定。", 'eat 是一般動詞，前面不能加 be 動詞 am。', 'not 不能單獨放在動詞前，前面要有助動詞 do。']
    },
    {
      type: 'choice',
      q: 'She wore a _____ dress to the party.',
      options: ['red long beautiful', 'long beautiful red', 'beautiful red long', 'beautiful long red'],
      answer: 3,
      zh: '她穿了一件漂亮的紅色長洋裝去派對。',
      explain: '多個形容詞的順序是「意見 → 大小 → 顏色」：beautiful（意見）long（長短）red（顏色）。',
      why: ['順序反了：意見（beautiful）要放最前面。', '意見 beautiful 要排在大小 long 的前面。', '顏色 red 最靠近名詞，要排在 long 後面。', '']
    },
    {
      type: 'choice',
      q: "I'd like to try _____ for lunch today.",
      options: ['new something', 'something new', 'some new', 'new thing'],
      answer: 1,
      zh: '我今天午餐想試試新的東西。',
      explain: '形容詞通常放名詞前面，但 something / anything / nothing 是例外：形容詞要放在後面（something new）。',
      why: ['something 這類字是例外，形容詞要放在它後面。', '', 'some new 後面少了名詞，句子不完整。', 'thing 是單數可數名詞，前面不能沒有 a。']
    },
    { type: 'order', tokens: ['his', 'at', 'never', 'phone', 'he', 'work', 'answers'], answer: 'He never answers his phone at work', alt: ['At work he never answers his phone'], zh: '他上班時從不接電話。' },
    { type: 'order', tokens: ['first', 'always', 'the', 'in', 'she', 'person', 'is', 'office', 'the'], answer: 'She is always the first person in the office', zh: '她總是第一個到辦公室的人。' },
    { type: 'order', tokens: ['white', 'in', 'nice', 'they', 'house', 'a', 'live', 'small'], answer: 'They live in a nice small white house', zh: '他們住在一棟漂亮的白色小房子裡。' },
    { type: 'correct', either: true, wrong: 'Others people in my team work from home.', answer: 'Other people in my team work from home.', explain: 'other 放在名詞 people 前面是形容詞，形容詞不加 s。others 只能單獨用（= other people）。' },
    { type: 'correct', wrong: 'We eat usually dinner at home on Sundays.', answer: 'We usually eat dinner at home on Sundays.', explain: '頻率副詞 usually 要放在一般動詞 eat 的前面，不能夾在動詞和受詞中間。' },
    { type: 'correct', wrong: 'I was very boring during the long meeting.', answer: 'I was very bored during the long meeting.', explain: '人「覺得」無聊用 -ed：bored。boring 是「令人無聊的」，I was boring 變成「我這個人很無趣」。' }
  ]
}
