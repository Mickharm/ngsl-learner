/**
 * v7.4.0 — 每週一歌 (views/SongView.vue): one song a week, from the Monday in `week`; after the last one the
 * newest stays. Generated from the reviewed content: edit that, not this file.
 *
 * Copyright: a song that is not in the public domain has NO lyrics here and no audio of it is played —
 * only our own text about it and a plain link that opens the official video on YouTube in a new tab
 * (nothing is loaded from YouTube by the app). A public-domain song has its words, spoken (recorded like
 * every other sentence), not sung. scripts/test-series.mjs checks both.
 *
 * Shape: { id, week, title, artist, year|null, public_domain, link { url, channel }, intro_zh,
 *          phrases[{ en, zh, use_zh, ex, ex_zh }], listening_zh[], quiz[…], lyrics[]?, lyrics_zh[]?, lyrics_note_zh? }
 */
export default [
  {
    id: 'm01',
    week: '2026-12-14',
    title: 'Jingle Bells',
    artist: 'James Lord Pierpont',
    year: 1857,
    public_domain: true,
    link: { url: 'https://www.youtube.com/watch?v=hLf0-lro8X8', channel: 'Frank Sinatra (FrankSinatraVEVO)' },
    intro_zh: '這首歌唱的是冬天坐著一匹馬拉的雪橇，在雪地上一路奔馳、一路笑的快樂。作者是美國人 James Lord Pierpont，1857 年出版時歌名叫〈The One Horse Open Sleigh〉，兩年後重新發行才改成現在的名字。歌詞裡其實完全沒提到聖誕節，它原本只是一首冬天玩雪橇的歌，後來才慢慢變成聖誕歌的代表。1965 年，兩位美國太空人還在太空船上用口琴和鈴鐺演奏它，跟地面的人開了個玩笑。選它當第一首，是因為十二月到處都聽得到，歌詞短，又已經是公有領域，可以整段放進來邊聽邊對照。',
    phrases: [
      { en: 'all the way', zh: '一路上；從頭到尾；大老遠', use_zh: '講一段路程或過程「整段都這樣」。也常用來強調距離遠：come all the way（大老遠跑來）。口語、很常用。', ex: 'She talked about her trip all the way home.', ex_zh: '回家的路上，她一路都在講她的旅行。' },
      { en: 'what fun', zh: '真好玩！多有趣啊！', use_zh: '感嘆的說法。fun 是不可數名詞，所以 What 後面不加 a。What fun! 單獨說也可以，但聽起來有點老派、偏英式；美國人聊天更常說 That was so much fun! 或 Sounds like fun!', ex: 'What fun we had at the night market!', ex_zh: '我們在夜市玩得好開心！' },
      { en: 'through the snow', zh: '穿過雪地', use_zh: 'through 是「從中間穿過去」。把名詞換掉就能用在很多地方：through the park、through the rain、through the crowd。', ex: 'We walked through the park to the station.', ex_zh: '我們穿過公園走到車站。' },
      { en: 'ride in', zh: '搭、坐（車子這類坐在裡面的交通工具）', use_zh: '坐在「裡面」的用 ride in（a car、a taxi）；跨坐在上面的直接說 ride a bike、ride a horse。', ex: 'The children love to ride in their father\'s old car.', ex_zh: '孩子們很愛坐爸爸的那台老車。' },
      { en: 'one-horse', zh: '一匹馬拉的（「數字-名詞」當形容詞）', use_zh: '「數字-單數名詞」放在名詞前面當形容詞，中間的名詞不加 s：a two-hour meeting、a five-day trip。講工作和旅行時很常用。', ex: 'It is a three-hour drive from here to my parents\' house.', ex_zh: '從這裡開車到我爸媽家要三個小時。' },
      { en: 'make spirits bright', zh: '讓大家的心情開朗起來', use_zh: '句型是 make＋人或東西＋形容詞，「讓…變得…」。make spirits bright 本身是歌詞的講法，平常不會這樣說，要帶走的是句型。spirits 在這裡是「心情」，平常會說 in good spirits（心情很好）。', ex: 'The good news made everyone happy.', ex_zh: '這個好消息讓大家都很開心。' }
    ],
    listening_zh: [
      'O\'er 是 over 的古老縮寫，詩和老歌才會用；只唱一個音節，聽起來像 or。平常說話、寫字都用 over。',
      '有幾個現在很少用的字：dashing（飛快地衝）、sleigh（雪橇）、bobtail（尾巴剪短的馬）。聽不懂很正常，知道意思就好，不必背。',
      'What fun it is to… 是把 fun 搬到前面的感嘆句，歌和文章才這樣寫；聊天會說 It is so much fun to ride. 另外 fun it is 三個字是連在一起唱的，聽起來像 fu-ni-tiz。',
      '連結的是 Frank Sinatra 1957 年的錄音：一開頭合音會把 jingle 一個字母一個字母拼出來，接著 Sinatra 先唱副歌、再唱主歌，和這裡收錄的順序相反，個別的字也可能和這裡有一點出入；節奏是輕快的搖擺爵士。原曲後面還有好幾段主歌，各家版本唱的段數不同，這裡只收第一段和副歌。'
    ],
    quiz: [
      { q: 'Your friend says she sang all the way home. What does this mean?', q_zh: '朋友說她 sang all the way home，這是什麼意思？', options: ['She sang during the whole trip home.', 'She sang only after she got home.', 'She sang on every road in town.'], answer: 0, explain_zh: 'all the way 是「整段路、從頭到尾」，所以是回家的一路上都在唱。' },
      { q: 'Which sentence is correct?', q_zh: '哪一句是對的？', options: ['We had a two-hour meeting.', 'We had a two-hours meeting.', 'We had a two hour\'s meeting.'], answer: 0, explain_zh: '「數字-名詞」放在名詞前當形容詞時，中間的名詞用單數、加連字號，跟 one-horse 是同一個句型。' },
      { q: 'You had a great time at your friend\'s party. What can you say?', q_zh: '你在朋友的派對上玩得很開心，可以怎麼說？', options: ['What fun we had!', 'What a fun we had!', 'How fun we had it!'], answer: 0, explain_zh: 'fun 不可數，前面不加 a；感嘆句是 What fun（＋主詞＋動詞）!' }
    ],
    lyrics: [
      'Dashing through the snow',
      'In a one-horse open sleigh',
      'O\'er the fields we go',
      'Laughing all the way',
      'Bells on bobtail ring',
      'Making spirits bright',
      'What fun it is to ride and sing',
      'A sleighing song tonight',
      'Jingle bells, jingle bells',
      'Jingle all the way',
      'Oh, what fun it is to ride',
      'In a one-horse open sleigh',
      'Jingle bells, jingle bells',
      'Jingle all the way',
      'Oh, what fun it is to ride',
      'In a one-horse open sleigh'
    ],
    lyrics_zh: [
      '飛快地穿過雪地',
      '坐著一匹馬拉的敞篷雪橇',
      '我們越過一片片田野',
      '一路笑個不停',
      '短尾馬身上的鈴鐺響著',
      '讓大家的心情都亮了起來',
      '邊坐雪橇邊唱歌，多好玩啊',
      '今晚就唱一首雪橇的歌',
      '鈴鐺響啊，鈴鐺響',
      '一路響個不停',
      '喔，坐上去多好玩啊',
      '這一匹馬拉的敞篷雪橇',
      '鈴鐺響啊，鈴鐺響',
      '一路響個不停',
      '喔，坐上去多好玩啊',
      '這一匹馬拉的敞篷雪橇'
    ]
  },
  {
    id: 'm02',
    week: '2026-12-21',
    title: 'We Wish You a Merry Christmas',
    artist: 'English traditional',
    year: null,
    public_domain: true,
    link: { url: 'https://www.youtube.com/watch?v=sh7ivFJZLMY', channel: 'George Strait (GeorgeStraitVEVO)' },
    intro_zh: '這是英國西南部流傳下來的傳統聖誕歌，唱的是一群人挨家挨戶報佳音，祝屋主聖誕快樂、新年快樂，順便半開玩笑地討東西吃——沒吃到就不走。歌裡的 figgy pudding 是當地對葡萄乾布丁（也就是聖誕布丁）的叫法，不一定真的有無花果。這首歌很晚才被寫成樂譜：1935 年，英國布里斯托大學的音樂老師 Arthur Warrell 把它編成合唱曲，之後才傳遍全世界。選它是因為旋律人人會哼、句子短又一再重複，而且 wish、bring、won\'t … until 這些說法平常就用得到。',
    phrases: [
      { en: 'wish you', zh: '祝你…', use_zh: 'wish＋人＋名詞，用來祝福：wish you luck、wish you all the best。寫卡片、道別、送行時都用得到，比 hope 正式一點。', ex: 'We wish you a safe trip home.', ex_zh: '祝你回程一路平安。' },
      { en: 'Merry Christmas', zh: '聖誕快樂', use_zh: '十二月見面、道別、傳訊息都可以說。merry（歡樂的）現在幾乎只和 Christmas 一起出現；英國人也常說 Happy Christmas。', ex: 'Merry Christmas to you and your family!', ex_zh: '祝你和家人聖誕快樂！' },
      { en: 'Happy New Year', zh: '新年快樂', use_zh: '跨年前後見面的招呼語，元旦和農曆新年都能用。年底道別時常和上一句連著說。', ex: 'Happy New Year! I hope it is a good one for you.', ex_zh: '新年快樂！希望你今年一切順利。' },
      { en: 'bring us some', zh: '拿一些…來給我們', use_zh: 'bring＋人＋東西：請對方把東西「帶過來」。在餐廳、在公司都用得到；前面加 Could you… 就很客氣。', ex: 'Could you bring us some more chairs, please?', ex_zh: '可以麻煩你再拿幾張椅子給我們嗎？' },
      { en: 'right here', zh: '就在這裡', use_zh: 'right 用來加強語氣，表示「就是、正好」：right here（就在這裡）、right now（現在馬上）、right there（就在那裡）。', ex: 'Please wait right here. I\'ll be back soon.', ex_zh: '請在這裡等一下，我馬上回來。' },
      { en: 'won\'t go until', zh: '不…就不走；要等到…才肯走', use_zh: 'not … until 是「等到…才…」。講條件、表示堅持的時候很好用；go 可以換成別的動詞。', ex: 'The children won\'t go to bed until they hear a story.', ex_zh: '孩子們沒聽到故事就不肯去睡覺。' },
      { en: 'get some', zh: '拿到一些、吃到一些', use_zh: 'some 用來代替前面提過的東西，不必把名詞再說一次。看到別人有好吃的，很自然就會這樣問。', ex: 'The tea smells good. Can I get some?', ex_zh: '這茶聞起來好香，我可以來一點嗎？' }
    ],
    listening_zh: [
      'wish you 兩個字會黏在一起，聽起來像 wi-shoo；and a 則弱讀成很輕的 ən-ə，幾乎一帶而過。',
      'won\'t 的 t 幾乎聽不到，後面的 until we 也連著唱。它和 want 很像，要靠 won\'t 比較長、比較圓的母音來分辨。',
      '兩個古老的字：tidings（消息，現在說 news）和 kin（家人、親戚，現在說 family）。副歌有一句把受詞 tidings 放在最前面、動詞放在後面，也是詩和老歌才有的語序，平常會說 We bring good news. 連結的版本在 tidings 前面唱的是 glad，別的版本多半唱 good，意思一樣。',
      '這首歌各家版本的歌詞有一點出入，例如布丁那一段的最後一句，有人唱「拿到這裡來」，也有人唱「再來一杯好酒」。連結的 George Strait 版本是官方歌詞影片，畫面上有他唱的字，可以邊聽邊對照。'
    ],
    quiz: [
      { q: 'Your friend is starting a new job tomorrow. What can you say?', q_zh: '朋友明天要開始新工作，你可以怎麼說？', options: ['I wish you good luck.', 'I bring you good luck.', 'I get you some luck.'], answer: 0, explain_zh: '祝福別人用 wish＋人＋名詞：I wish you good luck.' },
      { q: 'Your boss says she will not leave until the work is done. What does this mean?', q_zh: '主管說她 will not leave until the work is done，這是什麼意思？', options: ['She will leave after the work is done.', 'She will leave before the work is done.', 'She has already left the office.'], answer: 0, explain_zh: 'not … until 是「等到…才…」：工作做完了，她才會離開。' },
      { q: 'You are at a restaurant, and there is no water on the table. What can you ask?', q_zh: '你在餐廳，桌上沒有水，可以怎麼問？', options: ['Could you bring us some water, please?', 'Could you wish us some water, please?', 'Could you get us until water, please?'], answer: 0, explain_zh: '請人把東西拿過來用 bring＋人＋東西；wish 是「祝福」，until 是「直到」，放在這裡都不通。' }
    ],
    lyrics: [
      'We wish you a merry Christmas',
      'We wish you a merry Christmas',
      'We wish you a merry Christmas',
      'And a happy New Year'
    ],
    lyrics_zh: [
      '我們祝你聖誕快樂',
      '我們祝你聖誕快樂',
      '我們祝你聖誕快樂',
      '也祝你新年快樂'
    ],
    lyrics_note_zh: '這裡只收開頭的祝賀詞（十九世紀就有紀錄）。後面幾段最早的印刷本是 1935 年，為了保險不收錄，請看影片。'
  },
  {
    id: 'm03',
    week: '2026-12-28',
    title: 'Count on Me',
    artist: 'Bruno Mars',
    year: 2010,
    public_domain: false,
    link: { url: 'https://www.youtube.com/watch?v=6k8cpUkKK4c', channel: 'Bruno Mars (@brunomars)' },
    intro_zh: '這首歌講的是朋友之間的承諾：不管你遇到什麼難關，我都會在，我也相信你會這樣對我。它收在 Bruno Mars 2010 年的第一張專輯《Doo-Wops & Hooligans》，由他和兩位老搭檔 Philip Lawrence、Ari Levine 一起寫成，編曲以木吉他和輕輕的打擊樂為主，帶著他家鄉夏威夷的悠閒味道。這首歌在美國沒有當成主打單曲宣傳，卻還是拿到五白金的銷售認證。選它是因為速度慢、咬字清楚、用字簡單，而且歌裡講「朋友互相幫忙」的說法，平常聊天、傳訊息都用得到。',
    phrases: [
      { en: 'count on', zh: '依靠、信賴、指望', use_zh: '相信對方一定會幫忙，或一定做得到。朋友、同事之間都能用，語氣溫暖可靠。後面接人或事情。', ex: 'He is never late, so we can count on him.', ex_zh: '他從不遲到，所以我們都信得過他。' },
      { en: 'in the middle of', zh: '在…的中間；正在…到一半', use_zh: '可以講地點（in the middle of town），也可以講「事情做到一半」（in the middle of dinner）。被打斷時很常用。', ex: 'Sorry, I\'m in the middle of a meeting. Can I call you back?', ex_zh: '抱歉，我正在開會，可以等一下回電給你嗎？' },
      { en: 'find out', zh: '查出、得知', use_zh: '原本不知道的事，後來查到或聽說了。後面常接 when、where、why 這類問句。', ex: 'Let me find out when the next train leaves.', ex_zh: '我來查一下下一班火車幾點開。' },
      { en: 'in need', zh: '有困難、需要幫助的', use_zh: '多半放在名詞後面：people in need、families in need。講捐款、做志工時常見，語氣比較正式。', ex: 'The group collects food for families in need.', ex_zh: '這個團體為有困難的家庭募集食物。' },
      { en: 'be there', zh: '在某人身邊支持他、陪著他', use_zh: '常說成 be there for＋人：不是真的「人在那裡」，而是「你需要的時候我會陪你、幫你」。安慰朋友、感謝家人時常說。', ex: 'My parents were always there for me when I was a student.', ex_zh: '我當學生的時候，爸媽一直都很支持我。' },
      { en: 'supposed to', zh: '應該、照理說要', use_zh: 'be supposed to＋動詞：講規定、約定或大家的期待。用過去式 was supposed to 時，常常是「本來應該…但沒有」。', ex: 'I was supposed to call my mother last night, but I forgot.', ex_zh: '我昨晚本來應該打電話給我媽，結果忘了。' },
      { en: 'fall asleep', zh: '睡著', use_zh: '強調「睡著」的那一刻；go to bed 只是上床，不一定睡著。過去式是 fell asleep。', ex: 'I was so tired that I fell asleep on the train.', ex_zh: '我累到在火車上睡著了。' },
      { en: 'let go', zh: '放手、放下', use_zh: '可以是真的鬆開手，也可以是「放下」一件事或一段過去：let go of＋東西。', ex: 'It took him years to let go of the past.', ex_zh: '他花了好幾年才放下過去。' }
    ],
    listening_zh: [
      'because 在歌裡唱成很短的 \'cause，聽起來像 cuz。口語很常見，但寫正式的文字要寫完整的 because。',
      'supposed to 不會一個字一個字唸：d 不見、s 唸成清音 s（不是 z）、to 弱讀，平常說話聽起來像 suh-POHS-tuh。這首歌唱得更省，連第一個音節都幾乎吞掉，官方歌詞影片的畫面上直接寫成 s\'pose to；自己寫的時候還是要寫 supposed to。',
      'can 和 can\'t 很難分：can\'t 的 t 常常沒有唸出來，要靠它的母音比較長、比較重來判斷。這首歌兩個都出現，可以仔細比較。',
      '主歌裡有兩個動詞的 -ing 被唱成 -in（字尾的 g 不見了），官方歌詞影片的畫面上也直接寫成 -in\'。這是唱歌和口語的習慣，平常寫字要寫完整的 -ing。'
    ],
    quiz: [
      { q: 'Your friend always helps you when you ask. What can you say about her?', q_zh: '你的朋友有求必應，你可以怎麼形容她？', options: ['We can all count on her.', 'I can find her out.', 'I can let her go.'], answer: 0, explain_zh: 'count on＋人是「信賴、指望某人」，和「數數」的 count 意思不同；歌裡是故意拿這兩個意思玩雙關，才會接著數數字。' },
      { q: 'You are eating dinner when the phone rings. What can you say?', q_zh: '你正在吃晚餐，電話響了，可以怎麼說？', options: ['Sorry, I\'m in the middle of dinner.', 'Sorry, I\'m in need of dinner.', 'Sorry, I\'m supposed to be dinner.'], answer: 0, explain_zh: 'in the middle of＋事情，表示「正在做、做到一半」。' },
      { q: 'You had a plan to meet a friend at six, but you forgot. What can you say?', q_zh: '你跟朋友約了六點見面，卻忘了，可以怎麼說？', options: ['I was supposed to meet my friend at six.', 'I was there for my friend at six.', 'I counted on my friend at six.'], answer: 0, explain_zh: 'was supposed to＋動詞是「本來應該…」，通常暗示後來沒做到。' }
    ]
  },
  {
    id: 'm04',
    week: '2027-01-04',
    title: 'Take Me Home, Country Roads',
    artist: 'John Denver',
    year: 1971,
    public_domain: false,
    link: { url: 'https://www.youtube.com/watch?v=1vrEljMfXYo', channel: 'John Denver (JohnDenverVEVO)' },
    intro_zh: '這首歌唱的是離家在外的人對山裡老家的想念，一心只想沿著鄉間小路回去。1970 年底，John Denver 在華盛頓演出後，到朋友 Bill Danoff 和 Taffy Nivert 這對情侶家裡，三個人熬夜把歌寫完，隔年四月發行，一路衝到美國告示牌單曲榜第二名。歌裡唱到的西維吉尼亞州後來把它定為州歌之一；吉卜力動畫《心之谷》也用了這首歌，所以很多台灣人一聽就認得。選它是因為速度不快、咬字清楚，而且「想家」這個主題，出過差、離家工作的人都懂。',
    phrases: [
      { en: 'take me home', zh: '帶我回家、送我回家', use_zh: 'take＋人＋home：送某人回家。home 前面不加 to。聚餐結束、下班順路時常用。', ex: 'It\'s late. Let me take you home.', ex_zh: '很晚了，我送你回家吧。' },
      { en: 'older than', zh: '比…老、比…年紀大', use_zh: '比較級＋than，是最基本的比較句。younger、bigger、smaller 都是同樣的用法。', ex: 'My brother is three years older than me.', ex_zh: '我哥哥比我大三歲。' },
      { en: 'remind me of', zh: '讓我想起…', use_zh: '看到、聽到或聞到某樣東西，想起另一個人、地方或往事。句型是 remind＋人＋of＋想起的東西。', ex: 'This smell reminds me of summer in the country.', ex_zh: '這個味道讓我想起鄉下的夏天。' },
      { en: 'far away', zh: '很遠、在遠方', use_zh: '講距離遠。可以單獨用，也可以說 far away from＋地方。', ex: 'His office is far away from the station.', ex_zh: '他的辦公室離車站很遠。' },
      { en: 'get a feeling', zh: '有種感覺、隱約覺得', use_zh: '沒有證據，但心裡覺得是這樣。後面接 that＋句子。口語常說 I get the feeling that…', ex: 'I get the feeling that she is not happy with the plan.', ex_zh: '我有種感覺，她對這個計畫不太滿意。' },
      { en: 'should have been', zh: '早就應該…（但沒有）', use_zh: 'should have＋過去分詞：對過去的事表示後悔或可惜。口語會縮成 should\'ve，聽起來像 shoulda。', ex: 'We should have been more careful with the numbers.', ex_zh: '那些數字我們早該更小心一點的。' },
      { en: 'down the road', zh: '沿著這條路過去；（引申）將來', use_zh: '本來是「順著路走下去」。口語也用來指「以後」：a few years down the road（幾年之後）。', ex: 'There is a good coffee shop just down the road.', ex_zh: '沿這條路過去一點，就有一家不錯的咖啡店。' }
    ],
    listening_zh: [
      '有好幾個 -ing 的字，字尾的 g 都沒唱出來（聽起來是 -in）。這是鄉村歌曲和口語的習慣，寫的時候還是要寫 -ing。',
      'should have been 唱得很快，have 弱到只剩一個很輕的 uh，整串聽起來像 shoulda-been。',
      'around 被縮成 \'round，少了開頭的 a；也是歌和口語才有的省略。',
      '副歌裡的 belong 是「屬於、該待在某個地方」的意思；歌裡把 place 後面的 where 省掉了，口語常這樣省。平常可以說 This is where I belong.（這裡才是我該待的地方。）另外歌一開頭是一連串美國東部的地名和山河名，還有 moonshine（私釀酒）這種當地才常用的字，聽不懂不用在意。'
    ],
    quiz: [
      { q: 'After a late report, your boss says the team should have been faster. What does she mean?', q_zh: '報告遲交了，主管說 the team should have been faster，她的意思是什麼？', options: ['The team was too slow.', 'The team was fast enough.', 'The team will be slow next time.'], answer: 0, explain_zh: 'should have＋過去分詞是「當時應該…卻沒有」：她是說當時做得太慢了。' },
      { q: 'You hear an old song and think of your high school days. What can you say?', q_zh: '你聽到一首老歌，想起高中時代，可以怎麼說？', options: ['This song reminds me of high school.', 'This song takes me home from school.', 'This song is older than my school.'], answer: 0, explain_zh: 'remind＋人＋of…是「讓人想起…」。' },
      { q: 'Your friend\'s house is a short walk from here on the same street. What can you say?', q_zh: '朋友家就在同一條街上，走路一下就到，可以怎麼說？', options: ['Her house is just down the road.', 'Her house is far away from here.', 'She should have been on the road.'], answer: 0, explain_zh: 'just down the road 是「沿這條路過去一點」，表示很近。' }
    ]
  },
  {
    id: 'm05',
    week: '2027-01-11',
    title: 'Yesterday Once More',
    artist: 'Carpenters',
    year: 1973,
    public_domain: false,
    link: { url: 'https://www.youtube.com/watch?v=Aa9YmR8SdeA', channel: 'Carpenters - Topic (shown by YouTube under \'Carpenters\')' },
    intro_zh: '這首歌講的是從收音機裡又聽到年輕時愛聽的老歌，熟悉的旋律一響起，當年的心情也跟著湧上心頭，有懷念，也有一點感傷。它由哥哥 Richard Carpenter 和老搭檔 John Bettis 合寫，收在 1973 年的專輯《Now & Then》，在美國拿到告示牌單曲榜第二名，也是 Carpenters 全球賣得最好的一張單曲。Richard 說過，這是他寫過的歌裡自己最喜歡的一首。選它是因為在台灣很多人都聽過，Karen 的咬字清楚、速度慢，而且歌裡講「回憶」的說法，平常聊天就用得到。',
    phrases: [
      { en: 'sing along', zh: '跟著唱', use_zh: '跟著音樂或別人一起唱。可以說 sing along to＋歌，或 sing along with＋人。唱 KTV、聽演唱會、車上放歌時都用得到。', ex: 'Everyone in the car started to sing along.', ex_zh: '車上的每個人都跟著唱了起來。' },
      { en: 'make me smile', zh: '讓我微笑、讓我開心', use_zh: 'make＋人＋原形動詞：讓某人有某種反應。make me laugh、make me think、make me wait 都是同一個句型。', ex: 'Photos of my dog always make me smile.', ex_zh: '我家狗狗的照片總是讓我忍不住微笑。' },
      { en: 'not so long ago', zh: '不久以前', use_zh: '比 recently 多一點「回想」的味道，常用來感嘆時間過得快。也可以說 not long ago。', ex: 'Not so long ago, this street had no shops at all.', ex_zh: '不久以前，這條街上還一家店都沒有。' },
      { en: 'just like', zh: '就像…一樣', use_zh: '拿兩樣東西相比，強調「一模一樣」。後面接名詞或句子都可以。', ex: 'This tea tastes just like the one my mother makes.', ex_zh: '這茶喝起來就跟我媽泡的一模一樣。' },
      { en: 'get to the part', zh: '到了…的那一段', use_zh: '講電影、書、歌或故事進行到某一段，後面常接 where＋句子。跟朋友聊劇情時很好用。', ex: 'Tell me when you get to the part about the money.', ex_zh: '講到錢的那一段時，跟我說一聲。' },
      { en: 'break someone\'s heart', zh: '傷透某人的心', use_zh: 'break＋某人的＋heart。不只用在愛情，任何讓人非常難過的事都能說。', ex: 'It would break my mother\'s heart if I moved so far away.', ex_zh: '如果我搬到那麼遠的地方，我媽會很傷心。' },
      { en: 'look back on', zh: '回顧、回想', use_zh: '回頭看過去的一段時間或經驗，常帶點感慨。後面接那段日子或那件事。', ex: 'When I look back on my first job, I see how much I learned.', ex_zh: '回想我的第一份工作，才發現自己學到了多少。' },
      { en: 'the good times', zh: '美好的時光', use_zh: '指過去開心的日子，朋友敘舊時常說。也有 good times and bad times（順境和逆境）的說法。', ex: 'Old friends help you remember the good times.', ex_zh: '老朋友會讓你想起那些美好的時光。' }
    ],
    listening_zh: [
      '開頭幾句的 I\'d 是 I would，講「以前常常…」的習慣。\'d 很輕，幾乎聽不到，要靠後面接的是原形動詞來判斷。',
      '好幾個 -ing 的字，字尾的 g 都沒唱出來（聽起來是 -in）。這是歌和口語的唸法，寫的時候還是 -ing。',
      '副歌裡有幾串沒有意思的音節，是在模仿老歌的合音，不是單字，不用查字典。',
      '有一處把 is 縮寫後直接黏在動詞後面，是為了配合拍子，平常不會這樣寫。另外 rather（有點、相當）在美式口語裡比較少用，聽起來偏正式或英式；美國人聊天多用 pretty 或 kind of。'
    ],
    quiz: [
      { q: 'A song you know well starts to play at a party, and you sing with it. What are you doing?', q_zh: '派對上播了一首你很熟的歌，你開口跟著唱。你正在做什麼？', options: ['I am singing along.', 'I am looking back.', 'I am breaking a heart.'], answer: 0, explain_zh: 'sing along 是「跟著唱」。' },
      { q: 'You want to talk about your past with warm feelings. Which sentence fits best?', q_zh: '你想帶著懷念的心情談過去，哪一句最合適？', options: ['I often look back on my school days.', 'I often sing along my school days.', 'I often get to my school days.'], answer: 0, explain_zh: 'look back on 是「回顧、回想」過去的一段日子。' },
      { q: 'A sad story made you feel very, very sad. What can you say?', q_zh: '一個悲傷的故事讓你非常難過，可以怎麼說？', options: ['It broke my heart.', 'It was a lot of fun.', 'It was just like the good times.'], answer: 0, explain_zh: 'break＋某人的＋heart 是「讓人非常難過」；過去式是 broke。' }
    ]
  },
  {
    id: 'm06',
    week: '2027-01-18',
    title: 'Let It Be',
    artist: 'The Beatles',
    year: 1970,
    public_domain: false,
    link: { url: 'https://www.youtube.com/watch?v=CGj85pVzRJs', channel: 'The Beatles (TheBeatlesVEVO)' },
    intro_zh: '這首歌講的是遇到難關時，學著放寬心、不強求，相信事情總會過去。它由 Paul McCartney 創作並主唱（作者掛名 Lennon–McCartney）；他說靈感來自一場夢，夢見在他十四歲時因癌症過世的母親 Mary，母親要他別擔心，一切都會好起來。歌在 1970 年 3 月發行，是 McCartney 宣布離團前 The Beatles 的最後一張單曲，後來登上美國告示牌冠軍。選它是因為旋律人人熟、速度慢、句子短又一再重複，而且歌名本身就是一句很好用的日常英文。',
    phrases: [
      { en: 'let it be', zh: '隨它去、順其自然、別再管它', use_zh: '勸人不要再插手，或不要再煩惱一件改變不了的事。語氣平和。Let it go 則比較偏「放下、別再計較」。', ex: 'You\'ve said sorry twice. Now just let it be.', ex_zh: '你已經道歉兩次了，現在就順其自然吧。' },
      { en: 'find myself', zh: '發現自己（不知不覺）處在某種情況', use_zh: 'find＋自己＋地點、狀態或動詞-ing：回過神來，才發現自己已經這樣了。', ex: 'I often find myself checking my phone during dinner.', ex_zh: '我常常發現自己吃晚餐時還在看手機。' },
      { en: 'in times of', zh: '在…的時候（多指不容易的時期）', use_zh: '後面接 need、change、war 這類名詞。語氣比 when 正式，新聞和演講裡很常見。', ex: 'In times of change, good friends matter even more.', ex_zh: '在變動的時期，好朋友更顯得重要。' },
      { en: 'come to me', zh: '（人）來到我身邊；（點子、答案）忽然浮現', use_zh: '主詞是點子或答案時，意思是「我忽然想到了」。講靈感怎麼來的時候很常用。', ex: 'The answer came to me while I was walking home.', ex_zh: '我走路回家的時候，忽然想到了答案。' },
      { en: 'right in front of', zh: '就在…的正前方', use_zh: 'right 用來強調「正好、就在」。東西找了半天，結果就在眼前時最常說。', ex: 'A big dog was sitting right in front of the door.', ex_zh: '一隻大狗就坐在門的正前方。' },
      { en: 'there will be', zh: '將會有…', use_zh: 'There is、There are 的未來式，預告之後會有什麼。開會、公告、行程說明都常用。', ex: 'There will be a short test at the end of the class.', ex_zh: '下課前會有一個小考。' },
      { en: 'still a chance', zh: '還有機會、還有可能', use_zh: '事情還沒定案、還有希望時用。後面可以接 to＋動詞、of＋名詞，或 that＋句子。', ex: 'Is there still a chance to change the meeting time?', ex_zh: '還有機會改開會時間嗎？' },
      { en: 'wake up to', zh: '一醒來就聽到、看到或聞到…', use_zh: 'wake up to＋聲音、景象或味道：一睜開眼迎接你的東西。過去式是 woke up to。', ex: 'On Sunday I woke up to the smell of fresh coffee.', ex_zh: '星期天我一醒來就聞到剛煮好的咖啡香。' }
    ],
    listening_zh: [
      '歌名的三個字是連在一起唱的：let 的 t 接上後面的 it，聽起來像 le-tit-be，不會一個字一個字斷開。',
      'of 幾乎都弱讀成很輕的 uhv，例如 in times of、in front of；front of 還會連成 fron-tuv。',
      'McCartney 是英國利物浦人，字尾的 r 不捲舌：answer 聽起來像 AN-suh，mother 像 MUH-thuh。和美式發音不一樣，但兩種都對。',
      '有一句用 for 來表示「因為」，這是文學、古老的用法，現在說話不這樣講；同一句裡的 parted（分開的）也是比較詩意的字。'
    ],
    quiz: [
      { q: 'A friend tells you to let it be. What does she want you to do?', q_zh: '朋友叫你 let it be，她希望你怎麼做？', options: ['Stop worrying and leave it alone.', 'Wait here and let her do it.', 'Fix the problem right now.'], answer: 0, explain_zh: 'let it be 是「隨它去、別再管它」，勸人不要再煩惱或插手。' },
      { q: 'You were on the bus when you suddenly thought of a good idea. What can you say?', q_zh: '你在公車上忽然想到一個好點子，可以怎麼說？', options: ['The idea came to me on the bus.', 'The idea was right in front of the bus.', 'I let the idea be on the bus.'], answer: 0, explain_zh: '點子、答案＋come to＋人，是「忽然想到」的意思。' },
      { q: 'The game is not over, and your team still has a chance to win. What does this mean?', q_zh: '比賽還沒結束，你們隊 still has a chance to win，這是什麼意思？', options: ['Your team may win.', 'Your team has already won.', 'Your team cannot win now.'], answer: 0, explain_zh: 'still a chance 是「還有機會、還有可能」：不是已經贏了，也不是沒希望了。' }
    ]
  }
]
