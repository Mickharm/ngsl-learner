/**
 * v9.0 — the first two steps of the listening ladder: 24 clips of two lines (k101–k124), 24 of four (k201–k224).
 *
 * For people who understand nothing without the text. So one small situation each, in the commonest words, and the
 * words that carry it are the ones the voice leans on. Names, days and numbers under twenty come on top.
 *
 *   ctx_zh   shown before anything is heard: the place and the people, never what they do
 *   topic    the wrong ones are the right ones of other clips in the same place, each used twice: only the sound
 *            can say which it is today
 *   decoys   not said in any form; words of some other little story on the same topic. Level 1: none sounds like a
 *            word that was said. Level 2: the first one does, and only that one
 *   details  two facts that neither the place, the topic nor each other give away; the second is for the next time.
 *            `line` is the line that says it, from 0. No wrong one is what the picture of the place shows
 *            (assets/art/places: the train there is blue, the street has a bus stop)
 *   gaps     level 2: words that no step before it has shown on the first time round; the wrong ones fit the sentence too
 *
 * Right answers sit evenly in the three places. scripts/test-clips.mjs checks all of it.
 */
export default [
  /* ---- level 1: two lines ---- */
  { id: 'k101', level: 1, place: 'cafe', ctx_zh: '咖啡店裡，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'Kai, what do you want to drink?', zh: 'Kai，你想喝什麼？' },
      { who: 'Kai', en: 'A cold water, please. A small one.', zh: '冰水就好，謝謝。小杯的。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['想喝什麼', '名字寫錯了', '打電話'], answer: 0 },
    keys: ['drink', 'cold', 'please'], decoys: ['something', 'same', 'new'],
    details: [
      { q_zh: 'Kai 要喝什麼？', options: ['水', '咖啡', '果汁'], answer: 0, line: 1 },
      { q_zh: 'Kai 要多大杯的？', options: ['中杯', '小杯', '大杯'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k102', level: 1, place: 'home', ctx_zh: '家裡，Kai 和 Lin。',
    lines: [
      { who: 'Kai', en: 'I can\'t find my phone again.', zh: '我又找不到手機了。' },
      { who: 'Lin', en: 'It\'s under your book, Kai.', zh: '在你的書底下啦，Kai。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['週末去海邊', '身體不舒服', '找東西'], answer: 2 },
    keys: ['find', 'again', 'under'], decoys: ['left', 'seen', 'head'],
    details: [
      { q_zh: 'Kai 在找什麼？', options: ['鑰匙', '手機', '錢包'], answer: 1, line: 0 },
      { q_zh: '東西在哪裡？', options: ['書底下', '椅子底下', '床底下'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k103', level: 1, place: 'office', ctx_zh: '辦公室裡，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'Kai, there\'s a fish on my screen.', zh: 'Kai，我的螢幕上有一條魚。' },
      { who: 'Kai', en: 'That\'s Ray\'s game. Just close it.', zh: '那是 Ray 的遊戲，關掉就好。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['會議要多久', '螢幕怪怪的', '太冷了'], answer: 1 },
    keys: ['screen', 'game', 'close'], decoys: ['wrong', 'turned', 'playing'],
    details: [
      { q_zh: '螢幕上出現了什麼？', options: ['一隻貓', '一個小人', '一條魚'], answer: 2, line: 0 },
      { q_zh: '那是誰的遊戲？', options: ['Kai 的', 'Ray 的', 'Lin 的'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k104', level: 1, place: 'hotel', ctx_zh: '飯店裡，Emma 和 Ray。',
    lines: [
      { who: 'Emma', en: 'Did you sleep well last night, Ray?', zh: 'Ray，你昨晚睡得好嗎？' },
      { who: 'Ray', en: 'No. A dog walked in at four.', zh: '不好。四點的時候有一隻狗走進來。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['房間的風景', '昨晚睡得如何', '門打不開'], answer: 1 },
    keys: ['sleep', 'night', 'walked'], decoys: ['heard', 'small', 'called'],
    details: [
      { q_zh: '什麼東西跑進房間了？', options: ['一隻貓', '一隻狗', '一隻蟲'], answer: 1, line: 1 },
      { q_zh: '那是幾點的事？', options: ['四點', '兩點', '三點'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k105', level: 1, place: 'street', ctx_zh: '街上，Ray 和 Lin。',
    lines: [
      { who: 'Ray', en: 'It\'s too hot today, Lin.', zh: 'Lin，今天太熱了。' },
      { who: 'Lin', en: 'It\'s only nine. Let\'s find a tree.', zh: '才九點耶。找棵樹躲太陽吧。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['雨下不停', '怎麼走', '天氣太熱'], answer: 2 },
    keys: ['hot', 'today', 'find'], decoys: ['inside', 'home', 'car'],
    details: [
      { q_zh: '現在幾點？', options: ['十點', '八點', '九點'], answer: 2, line: 1 },
      { q_zh: 'Lin 想找什麼？', options: ['一棵樹', '一張椅子', '一家店'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k106', level: 1, place: 'restaurant', ctx_zh: '餐廳裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Do you have money? I forgot mine.', zh: '你有錢嗎？我忘了帶。' },
      { who: 'Kai', en: 'Ten dollars. Let\'s just order water.', zh: '十塊錢。我們點水就好了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['菜太辣', '要排隊', '錢帶不夠'], answer: 2 },
    keys: ['money', 'forgot', 'order'], decoys: ['pay', 'share', 'call'],
    details: [
      { q_zh: 'Kai 身上有多少錢？', options: ['十塊', '五塊', '二十塊'], answer: 0, line: 1 },
      { q_zh: 'Kai 說要點什麼？', options: ['一份炒飯', '湯', '水'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k107', level: 1, place: 'station', ctx_zh: '車站裡，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'Emma, our train is fifteen minutes late.', zh: 'Emma，我們的火車晚了十五分鐘。' },
      { who: 'Emma', en: 'Good. Lin is late, too.', zh: '太好了，Lin 也遲到了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['搭哪班車', '火車誤點', '火車快開了'], answer: 1 },
    keys: ['train', 'minutes', 'late', 'good'], decoys: ['hour', 'again', 'early'],
    details: [
      { q_zh: '火車晚了幾分鐘？', options: ['五分鐘', '三十分鐘', '十五分鐘'], answer: 2, line: 0 },
      { q_zh: '還有誰也遲到了？', options: ['Ray', 'Lin', '客戶'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k108', level: 1, place: 'shop', ctx_zh: '店裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Kai, which dress should I buy?', zh: 'Kai，我該買哪一件洋裝？' },
      { who: 'Kai', en: 'The blue one. Can we eat now?', zh: '藍色那件。現在可以去吃飯了嗎？' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['便宜的鞋子', '挑洋裝', '東西太貴'], answer: 1 },
    keys: ['dress', 'buy', 'now'], decoys: ['like', 'short', 'party'],
    details: [
      { q_zh: 'Kai 選了哪一件？', options: ['藍色的', '黑色的', '紅色的'], answer: 0, line: 1 },
      { q_zh: 'Kai 現在想做什麼？', options: ['回家', '坐下來', '吃飯'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k109', level: 1, place: 'kitchen', ctx_zh: '廚房裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Kai, who ate all the fish?', zh: 'Kai，誰把魚都吃光了？' },
      { who: 'Kai', en: 'Emma did. She loved it.', zh: 'Emma 啊，她超喜歡的。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['東西被吃光了', '澆花', '請客人來'], answer: 0 },
    keys: ['ate', 'all', 'loved'], decoys: ['nothing', 'thought', 'friend'],
    details: [
      { q_zh: '什麼被吃光了？', options: ['麵包', '蛋', '魚'], answer: 2, line: 0 },
      { q_zh: '是誰吃的？', options: ['Emma', 'Ray', 'Kai'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k110', level: 1, place: 'office', ctx_zh: '辦公室裡，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'Emma, how long is the meeting?', zh: 'Emma，會議要開多久？' },
      { who: 'Emma', en: 'Four hours. Ray is speaking today.', zh: '四個小時，今天是 Ray 要講。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['會議要多久', '分享螢幕', '眼睛很紅'], answer: 0 },
    keys: ['long', 'hours', 'today'], decoys: ['minutes', 'leave', 'talk'],
    details: [
      { q_zh: '會議要開幾小時？', options: ['兩小時', '四小時', '三小時'], answer: 1, line: 1 },
      { q_zh: '今天是誰要講？', options: ['客戶', 'Kai', 'Ray'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k111', level: 1, place: 'airport', ctx_zh: '機場裡，Ray 和 Emma。',
    lines: [
      { who: 'Ray', en: 'Emma, we\'re five hours early!', zh: 'Emma，我們早到了五個小時！' },
      { who: 'Emma', en: 'I know. I love the food here.', zh: '我知道啊，我最愛吃這裡的東西了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['選座位', '太早到了', '客戶長什麼樣子'], answer: 1 },
    keys: ['hours', 'early', 'know', 'love'], decoys: ['wait', 'wrong', 'read'],
    details: [
      { q_zh: '他們早到了幾小時？', options: ['兩小時', '五小時', '三小時'], answer: 1, line: 0 },
      { q_zh: 'Emma 喜歡這裡的什麼？', options: ['商店', '音樂', '吃的'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k112', level: 1, place: 'home', ctx_zh: '家裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Go to bed, Kai. It\'s late.', zh: 'Kai，去睡覺，很晚了。' },
      { who: 'Kai', en: 'Ten more minutes. It\'s a good book.', zh: '再十分鐘，這本書很好看。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['戒咖啡', '箱子裡是什麼', '該睡覺了'], answer: 2 },
    keys: ['bed', 'late', 'minutes'], decoys: ['hour', 'working', 'music'],
    details: [
      { q_zh: 'Kai 在做什麼？', options: ['看書', '看電影', '玩遊戲'], answer: 0, line: 1 },
      { q_zh: 'Kai 還要多久？', options: ['十分鐘', '三十分鐘', '五分鐘'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k113', level: 1, place: 'cafe', ctx_zh: '咖啡店裡，Ray 和 Kai。',
    lines: [
      { who: 'Ray', en: 'Kai, I need to call my wife.', zh: 'Kai，我得打電話給我太太。' },
      { who: 'Kai', en: 'Is your phone still broken? Use mine.', zh: '你的手機還是壞的嗎？用我的吧。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['想喝什麼', '打電話', '找不到對方'], answer: 1 },
    keys: ['need', 'call', 'phone', 'still'], decoys: ['number', 'late', 'answer'],
    details: [
      { q_zh: 'Ray 要打給誰？', options: ['太太', '老闆', '客戶'], answer: 0, line: 0 },
      { q_zh: 'Ray 的手機怎麼了？', options: ['壞了', '忘了帶', '沒電了'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k114', level: 1, place: 'street', ctx_zh: '街上，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'Kai, is the hotel this way?', zh: 'Kai，飯店是往這邊嗎？' },
      { who: 'Kai', en: 'Yes. You turn left at the park.', zh: '對，到公園左轉。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['雨下不停', '找車子', '怎麼走'], answer: 2 },
    keys: ['way', 'turn', 'left'], decoys: ['right', 'minutes', 'road'],
    details: [
      { q_zh: 'Emma 想去哪裡？', options: ['車站', '飯店', '醫院'], answer: 1, line: 0 },
      { q_zh: '要在哪裡轉彎？', options: ['學校', '公園', '銀行'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k115', level: 1, place: 'office', ctx_zh: '辦公室裡，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'Kai, your eyes are so red.', zh: 'Kai，你的眼睛好紅。' },
      { who: 'Kai', en: 'I watched movies all weekend.', zh: '我整個週末都在看電影。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['客戶快到了', '眼睛很紅', '螢幕怪怪的'], answer: 1 },
    keys: ['eyes', 'red', 'watched', 'all'], decoys: ['face', 'worked', 'home'],
    details: [
      { q_zh: 'Kai 看了什麼？', options: ['電影', '球賽', '影集'], answer: 0, line: 1 },
      { q_zh: 'Kai 看了多久？', options: ['一整晚', '整個週末', '三個小時'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k116', level: 1, place: 'kitchen', ctx_zh: '廚房裡，Kai 和 Lin。',
    lines: [
      { who: 'Kai', en: 'Lin, I water this plant every night.', zh: 'Lin，我每天晚上都幫這盆植物澆水。' },
      { who: 'Lin', en: 'Kai, it\'s not real. Emma made it.', zh: 'Kai，那是假的，是 Emma 做的。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['澆花', '晚餐煮壞了', '買蛋'], answer: 0 },
    keys: ['water', 'plant', 'real', 'made'], decoys: ['forgot', 'beautiful', 'much'],
    details: [
      { q_zh: 'Kai 什麼時候澆水？', options: ['每個週末', '每天早上', '每天晚上'], answer: 2, line: 0 },
      { q_zh: '這盆植物是誰做的？', options: ['Ray', 'Lin', 'Emma'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k117', level: 1, place: 'hotel', ctx_zh: '飯店裡，Ray 和 Emma。',
    lines: [
      { who: 'Ray', en: 'I can\'t open this door, Emma.', zh: 'Emma，這扇門我打不開。' },
      { who: 'Emma', en: 'That\'s Kai\'s room. You\'re in room six.', zh: '那是 Kai 的房間，你住六號房。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['昨晚睡得如何', '門打不開', '明天幾點出發'], answer: 1 },
    keys: ['open', 'door', 'room'], decoys: ['push', 'number', 'turn'],
    details: [
      { q_zh: '這是誰的房間？', options: ['Ray 的', 'Emma 的', 'Kai 的'], answer: 2, line: 1 },
      { q_zh: 'Ray 應該住幾號房？', options: ['八號', '九號', '六號'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k118', level: 1, place: 'shop', ctx_zh: '店裡，Emma 和 Lin。',
    lines: [
      { who: 'Emma', en: 'Lin, how much is this table?', zh: 'Lin，這張桌子多少錢？' },
      { who: 'Lin', en: 'Don\'t ask. It\'s more than my car.', zh: '別問了，比我的車還貴。' }
    ],
    topic: { q_zh: '她們在講什麼？', options: ['東西太貴', '便宜的鞋子', '買禮物'], answer: 0 },
    keys: ['much', 'ask', 'more'], decoys: ['less', 'old', 'look'],
    details: [
      { q_zh: 'Emma 在看什麼？', options: ['桌子', '電視', '椅子'], answer: 0, line: 0 },
      { q_zh: '它比什麼還貴？', options: ['房租', '車子', '電腦'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k119', level: 1, place: 'station', ctx_zh: '車站裡，Ray 和 Kai。',
    lines: [
      { who: 'Ray', en: 'Kai, which train goes to the market?', zh: 'Kai，哪一班車到市場？' },
      { who: 'Kai', en: 'The green one. We have to run!', zh: '綠色那班。我們得用跑的！' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['搭哪班車', '坐過站了', '火車誤點'], answer: 0 },
    keys: ['train', 'goes', 'run'], decoys: ['other', 'side', 'minutes'],
    details: [
      { q_zh: 'Ray 想去哪裡？', options: ['海邊', '市場', '公園'], answer: 1, line: 0 },
      { q_zh: '是哪一班車？', options: ['綠色的', '紅色的', '紫色的'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k120', level: 1, place: 'home', ctx_zh: '家裡，Lin 和 Emma。',
    lines: [
      { who: 'Lin', en: 'Emma, what\'s in this old box?', zh: 'Emma，這個舊箱子裡是什麼？' },
      { who: 'Emma', en: 'My school pictures. Don\'t open it!', zh: '我學生時代的照片。不准打開！' }
    ],
    topic: { q_zh: '她們在講什麼？', options: ['身體不舒服', '週末去海邊', '箱子裡是什麼'], answer: 2 },
    keys: ['box', 'school', 'open'], decoys: ['kept', 'mother', 'touch'],
    details: [
      { q_zh: 'Lin 說那個箱子怎麼樣？', options: ['很舊', '很大', '很重'], answer: 0, line: 0 },
      { q_zh: '裡面是什麼？', options: ['信', '衣服', '照片'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k121', level: 1, place: 'restaurant', ctx_zh: '餐廳裡，Emma 和 Ray。',
    lines: [
      { who: 'Emma', en: 'What did the doctor say, Ray?', zh: 'Ray，醫生怎麼說？' },
      { who: 'Ray', en: 'To walk more. I\'ll start next year.', zh: '要我多走路。我明年開始。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['錢帶不夠', '菜太辣', '看醫生'], answer: 2 },
    keys: ['doctor', 'say', 'start'], decoys: ['drinking', 'new', 'worry'],
    details: [
      { q_zh: '醫生要 Ray 怎麼做？', options: ['早點睡', '多走路', '少吃一點'], answer: 1, line: 1 },
      { q_zh: 'Ray 什麼時候開始？', options: ['明天', '下星期', '明年'], answer: 2, line: 1 }
    ],
    gaps: [] },
  { id: 'k122', level: 1, place: 'street', ctx_zh: '街上，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Kai, where did you park the car?', zh: 'Kai，你把車停在哪裡？' },
      { who: 'Kai', en: 'It\'s behind the hospital. I think.', zh: '在醫院後面。應該吧。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['找車子', '天氣太熱', '找博物館'], answer: 0 },
    keys: ['park', 'car', 'think'], decoys: ['street', 'train', 'took'],
    details: [
      { q_zh: '車停在什麼地方附近？', options: ['銀行', '醫院', '學校'], answer: 1, line: 1 },
      { q_zh: '車停在那棟建築的哪一邊？', options: ['前面', '後面', '旁邊'], answer: 1, line: 1 }
    ],
    gaps: [] },
  { id: 'k123', level: 1, place: 'office', ctx_zh: '辦公室裡，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'Why is it so cold in here?', zh: '這裡怎麼這麼冷？' },
      { who: 'Emma', en: 'Ray left the door open again.', zh: 'Ray 又沒關門了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['太冷了', '客戶快到了', '分享螢幕'], answer: 0 },
    keys: ['cold', 'open', 'again'], decoys: ['morning', 'outside', 'summer'],
    details: [
      { q_zh: '是誰弄的？', options: ['客戶', 'Kai 自己', 'Ray'], answer: 2, line: 1 },
      { q_zh: '什麼東西沒關？', options: ['門', '窗戶', '冷氣'], answer: 0, line: 1 }
    ],
    gaps: [] },
  { id: 'k124', level: 1, place: 'airport', ctx_zh: '機場裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Kai, what time does Emma arrive?', zh: 'Kai，Emma 幾點到？' },
      { who: 'Kai', en: 'It says an hour ago!', zh: '上面寫一個小時前就到了！' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['客戶長什麼樣子', '選座位', '飛機幾點到'], answer: 2 },
    keys: ['time', 'arrive', 'ago'], decoys: ['already', 'behind', 'wrong'],
    details: [
      { q_zh: '他們來接誰？', options: ['Ray', 'Lin 的媽媽', 'Emma'], answer: 2, line: 0 },
      { q_zh: '飛機是什麼時候到的？', options: ['兩小時前', '一小時前', '半小時前'], answer: 1, line: 1 }
    ],
    gaps: [] },

  /* ---- level 2: four lines, the last one with a turn ---- */
  { id: 'k201', level: 2, place: 'kitchen', ctx_zh: '廚房裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Did you remember to buy the eggs?', zh: '你有記得買蛋嗎？' },
      { who: 'Kai', en: 'Yes. I bought ten of them.', zh: '有，買了十顆。' },
      { who: 'Lin', en: 'Great. So where are they?', zh: '太好了，那蛋呢？' },
      { who: 'Kai', en: 'Well, they\'re still at the store.', zh: '呃，還在店裡。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['買蛋', '東西被吃光了', '請客人來'], answer: 0 },
    keys: ['remember', 'buy', 'eggs'], decoys: ['box', 'forgot', 'dog'],
    details: [
      { q_zh: '蛋現在在哪裡？', options: ['店裡', '車子裡', '公車上'], answer: 0, line: 3 },
      { q_zh: 'Kai 買了幾顆蛋？', options: ['十二顆', '十顆', '六顆'], answer: 1, line: 1 }
    ],
    gaps: [
      { line: 1, word: 'ten', wrong: ['twelve', 'six'] },
      { line: 3, word: 'still', wrong: ['all', 'probably'] }
    ] },
  { id: 'k202', level: 2, place: 'office', ctx_zh: '辦公室裡，Ray 和 Kai。',
    lines: [
      { who: 'Ray', en: 'Kai, this machine won\'t print my photos.', zh: 'Kai，這台機器印不出我的照片。' },
      { who: 'Kai', en: 'Did you put more paper in it?', zh: '你有加紙嗎？' },
      { who: 'Ray', en: 'Yes, and I turned it off and on.', zh: '有，我還關掉重開過。' },
      { who: 'Kai', en: 'Ray, that\'s the coffee machine.', zh: 'Ray，那是咖啡機。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['太冷了', '會議要多久', '印不出東西'], answer: 2 },
    keys: ['machine', 'paper', 'turned'], decoys: ['copy', 'broken', 'help'],
    details: [
      { q_zh: 'Ray 想印什麼？', options: ['照片', '報告', '地圖'], answer: 0, line: 0 },
      { q_zh: '那台其實是什麼？', options: ['碎紙機', '微波爐', '咖啡機'], answer: 2, line: 3 }
    ],
    gaps: [
      { line: 1, word: 'more', wrong: ['new', 'white'] },
      { line: 3, word: 'coffee', wrong: ['water', 'ticket'] }
    ] },
  { id: 'k203', level: 2, place: 'shop', ctx_zh: '店裡，Emma 和 Lin。',
    lines: [
      { who: 'Emma', en: 'Look, Lin! These shoes are just eight dollars.', zh: 'Lin，妳看！這雙鞋才八塊錢。' },
      { who: 'Lin', en: 'Why are they so cheap?', zh: '怎麼這麼便宜？' },
      { who: 'Emma', en: 'I don\'t know. They look new to me.', zh: '不知道，看起來是新的啊。' },
      { who: 'Lin', en: 'Emma, they\'re both left shoes.', zh: 'Emma，這兩隻都是左腳的。' }
    ],
    topic: { q_zh: '她們在講什麼？', options: ['挑洋裝', '便宜的鞋子', '買禮物'], answer: 1 },
    keys: ['dollars', 'cheap', 'left'], decoys: ['bought', 'size', 'children'],
    details: [
      { q_zh: 'Emma 覺得鞋子看起來怎樣？', options: ['很好看', '很新', '很好走'], answer: 1, line: 2 },
      { q_zh: '這雙鞋多少錢？', options: ['十二塊', '五塊', '八塊'], answer: 2, line: 0 }
    ],
    gaps: [
      { line: 0, word: 'eight', wrong: ['five', 'twelve'] },
      { line: 3, word: 'both', wrong: ['all', 'only'] }
    ] },
  { id: 'k204', level: 2, place: 'station', ctx_zh: '車站裡，Ray 和 Emma。',
    lines: [
      { who: 'Ray', en: 'Where are we? This isn\'t our station.', zh: '這是哪裡？這不是我們要下的站。' },
      { who: 'Emma', en: 'We missed it four stops ago.', zh: '我們四站前就坐過頭了。' },
      { who: 'Ray', en: 'Why didn\'t you say something?', zh: '妳怎麼都沒說？' },
      { who: 'Emma', en: 'My movie was too good.', zh: '我在看的電影太好看了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['火車誤點', '坐過站了', '火車快開了'], answer: 1 },
    keys: ['missed', 'ago', 'say'], decoys: ['moving', 'talking', 'thought'],
    details: [
      { q_zh: '他們坐過頭幾站？', options: ['兩站', '三站', '四站'], answer: 2, line: 1 },
      { q_zh: 'Emma 剛剛在做什麼？', options: ['睡覺', '看電影', '看書'], answer: 1, line: 3 }
    ],
    gaps: [
      { line: 2, word: 'something', wrong: ['anything', 'sorry'] },
      { line: 3, word: 'movie', wrong: ['music', 'book'] }
    ] },
  { id: 'k205', level: 2, place: 'home', ctx_zh: '家裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Who was singing at five this morning?', zh: '今天早上五點是誰在唱歌？' },
      { who: 'Kai', en: 'I don\'t know. Maybe the guy next door.', zh: '不知道，可能是隔壁那位吧。' },
      { who: 'Lin', en: 'He just called me, Kai.', zh: 'Kai，他剛剛打電話給我了。' },
      { who: 'Kai', en: 'Really? Did he like my song?', zh: '真的嗎？他喜歡我唱的歌嗎？' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['一早就很吵', '該睡覺了', '找東西'], answer: 0 },
    keys: ['singing', 'morning', 'door'], decoys: ['baby', 'noise', 'moving'],
    details: [
      { q_zh: '隔壁的人後來做了什麼？', options: ['報警了', '打電話來', '來按門鈴'], answer: 1, line: 2 },
      { q_zh: '是早上幾點的事？', options: ['五點', '六點', '七點'], answer: 0, line: 0 }
    ],
    gaps: [
      { line: 1, word: 'guy', wrong: ['man', 'kid'] },
      { line: 3, word: 'song', wrong: ['music', 'voice'] }
    ] },
  { id: 'k206', level: 2, place: 'hotel', ctx_zh: '飯店裡，Emma 和 Ray。',
    lines: [
      { who: 'Emma', en: 'Ray, our bus leaves at four tomorrow.', zh: 'Ray，我們的巴士明天四點開。' },
      { who: 'Ray', en: 'Great. I can sleep all day.', zh: '太好了，我可以睡一整天。' },
      { who: 'Emma', en: 'No, four in the morning.', zh: '不是，是早上四點。' },
      { who: 'Ray', en: 'There\'s a four in the morning?', zh: '早上也有四點喔？' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['門打不開', '房間的風景', '明天幾點出發'], answer: 2 },
    keys: ['leaves', 'tomorrow', 'sleep'], decoys: ['late', 'early', 'ready'],
    details: [
      { q_zh: '他們明天幾點出發？', options: ['早上四點', '早上六點', '早上五點'], answer: 0, line: 2 },
      { q_zh: '他們明天要搭什麼？', options: ['巴士', '飛機', '火車'], answer: 0, line: 0 }
    ],
    gaps: [
      { line: 0, word: 'bus', wrong: ['plane', 'train'] },
      { line: 1, word: 'day', wrong: ['night', 'afternoon'] }
    ] },
  { id: 'k207', level: 2, place: 'street', ctx_zh: '街上，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'Emma, it\'s raining really hard.', zh: 'Emma，雨下得好大。' },
      { who: 'Emma', en: 'My phone says it\'ll stop in ten minutes.', zh: '我的手機說再十分鐘就會停。' },
      { who: 'Kai', en: 'Good. Let\'s wait in the bank.', zh: '很好，那我們到銀行裡等。' },
      { who: 'Emma', en: 'It said the same thing an hour ago.', zh: '它一個小時前也是這麼說。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['找博物館', '雨下不停', '怎麼走'], answer: 1 },
    keys: ['raining', 'stop', 'wait'], decoys: ['home', 'run', 'shoes'],
    details: [
      { q_zh: '手機說再多久會停？', options: ['半小時', '一小時', '十分鐘'], answer: 2, line: 1 },
      { q_zh: '他們要在哪裡等？', options: ['咖啡店', '銀行', '書店'], answer: 1, line: 2 }
    ],
    gaps: [
      { line: 1, word: 'phone', wrong: ['watch', 'computer'] },
      { line: 3, word: 'same', wrong: ['right', 'wrong'] }
    ] },
  { id: 'k208', level: 2, place: 'restaurant', ctx_zh: '餐廳裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'There are fifteen people in front of us.', zh: '我們前面有十五個人耶。' },
      { who: 'Kai', en: 'Then the food must be really cheap.', zh: '那東西一定很便宜。' },
      { who: 'Lin', en: 'What kind of food is it?', zh: '這家是賣什麼的？' },
      { who: 'Kai', en: 'No idea. I just saw the line.', zh: '不知道，我只是看到有人在排隊。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['看醫生', '要排隊', '錢帶不夠'], answer: 1 },
    keys: ['people', 'front', 'kind'], decoys: ['like', 'wait', 'hurt'],
    details: [
      { q_zh: '前面有多少人？', options: ['十五個', '五個', '三十個'], answer: 0, line: 0 },
      { q_zh: 'Kai 覺得這家怎麼樣？', options: ['一定很乾淨', '一定很好吃', '一定很便宜'], answer: 2, line: 1 }
    ],
    gaps: [
      { line: 1, word: 'cheap', wrong: ['good', 'special'] },
      { line: 3, word: 'saw', wrong: ['found', 'followed'] }
    ] },
  { id: 'k209', level: 2, place: 'airport', ctx_zh: '機場裡，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'How will we recognize the customer?', zh: '我們要怎麼認出那位客戶？' },
      { who: 'Emma', en: 'His office sent me a picture. Look.', zh: '他們公司有傳照片給我，你看。' },
      { who: 'Kai', en: 'He looks about six years old in this picture!', zh: '他在照片裡看起來才六歲耶！' },
      { who: 'Emma', en: 'Then let\'s look for someone older.', zh: '那我們就找年紀大一點的人吧。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['飛機幾點到', '太早到了', '客戶長什麼樣子'], answer: 2 },
    keys: ['customer', 'picture', 'someone'], decoys: ['took', 'hair', 'standing'],
    details: [
      { q_zh: '照片有什麼問題？', options: ['只拍到背面', '戴著口罩', '是小時候拍的'], answer: 2, line: 2 },
      { q_zh: '照片是誰給的？', options: ['他的公司', '客戶自己', 'Ray'], answer: 0, line: 1 }
    ],
    gaps: [
      { line: 1, word: 'sent', wrong: ['gave', 'showed'] },
      { line: 2, word: 'years', wrong: ['months', 'weeks'] }
    ] },
  { id: 'k210', level: 2, place: 'cafe', ctx_zh: '咖啡店裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Is this your coffee? It says Guy.', zh: '這是你的咖啡嗎？上面寫 Guy。' },
      { who: 'Kai', en: 'That\'s not me. I told them Kai.', zh: '那不是我，我跟他們說的是 Kai。' },
      { who: 'Lin', en: 'Did you order a small one?', zh: '你點的是小杯的嗎？' },
      { who: 'Kai', en: 'Yes. Okay, today my name is Guy.', zh: '對。好吧，我今天就叫 Guy。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['名字寫錯了', '找不到對方', '打電話'], answer: 0 },
    keys: ['order', 'today', 'name'], decoys: ['cold', 'wrong', 'write'],
    details: [
      { q_zh: '杯子上寫了什麼名字？', options: ['Kay', 'Jay', 'Guy'], answer: 2, line: 0 },
      { q_zh: 'Kai 點的是哪一種？', options: ['大杯的', '熱的', '小杯的'], answer: 2, line: 2 }
    ],
    gaps: [
      { line: 0, word: 'coffee', wrong: ['drink', 'cup'] },
      { line: 2, word: 'small', wrong: ['large', 'hot'] }
    ] },
  { id: 'k211', level: 2, place: 'office', ctx_zh: '辦公室裡，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'Kai, the customer will be here in fifteen minutes.', zh: 'Kai，客戶再十五分鐘就到了。' },
      { who: 'Kai', en: 'Is the meeting room ready?', zh: '會議室準備好了嗎？' },
      { who: 'Emma', en: 'Almost. Ray is taking care of the food.', zh: '差不多了，Ray 在負責吃的。' },
      { who: 'Kai', en: 'Ray? Then there\'s no food left.', zh: 'Ray？那就沒東西吃了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['螢幕怪怪的', '客戶快到了', '印不出東西'], answer: 1 },
    keys: ['customer', 'meeting', 'care'], decoys: ['late', 'report', 'coffee'],
    details: [
      { q_zh: '會議室準備得怎麼樣了？', options: ['早就好了', '差不多了', '還沒開始'], answer: 1, line: 2 },
      { q_zh: '客戶再幾分鐘到？', options: ['五分鐘', '十分鐘', '十五分鐘'], answer: 2, line: 0 }
    ],
    gaps: [
      { line: 1, word: 'room', wrong: ['table', 'plan'] },
      { line: 3, word: 'left', wrong: ['today', 'now'] }
    ] },
  { id: 'k212', level: 2, place: 'home', ctx_zh: '家裡，Kai 和 Lin。',
    lines: [
      { who: 'Kai', en: 'Lin, my head hurts. I can\'t clean today.', zh: 'Lin，我頭痛，今天沒辦法打掃。' },
      { who: 'Lin', en: 'That\'s too bad. I got us concert tickets.', zh: '真可惜，我買了演唱會的票耶。' },
      { who: 'Kai', en: 'For tonight? I feel much better now.', zh: '今晚的嗎？我現在好多了。' },
      { who: 'Lin', en: 'Great. You can start with the bedroom.', zh: '太好了，那你從臥室開始掃吧。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['一早就很吵', '身體不舒服', '戒咖啡'], answer: 1 },
    keys: ['hurts', 'tickets', 'tonight', 'better'], decoys: ['hand', 'doctor', 'party'],
    details: [
      { q_zh: 'Lin 買了什麼票？', options: ['電影', '球賽', '演唱會'], answer: 2, line: 1 },
      { q_zh: 'Kai 要從哪裡開始打掃？', options: ['臥室', '客廳', '廚房'], answer: 0, line: 3 }
    ],
    gaps: [
      { line: 0, word: 'clean', wrong: ['cook', 'work'] },
      { line: 3, word: 'start', wrong: ['help', 'finish'] }
    ] },
  { id: 'k213', level: 2, place: 'hotel', ctx_zh: '飯店裡，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'You said my room had a beach view.', zh: '你說我的房間看得到海灘。' },
      { who: 'Kai', en: 'It does. Did you open the window?', zh: '看得到啊。妳有打開窗戶嗎？' },
      { who: 'Emma', en: 'I did. There\'s just a big tree.', zh: '有啊，外面只有一棵大樹。' },
      { who: 'Kai', en: 'Stand on the bed and look left.', zh: '站到床上，往左邊看。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['明天幾點出發', '昨晚睡得如何', '房間的風景'], answer: 2 },
    keys: ['room', 'view', 'window'], decoys: ['bad', 'water', 'change'],
    details: [
      { q_zh: 'Kai 叫 Emma 站在哪裡？', options: ['浴室裡', '床上', '椅子上'], answer: 1, line: 3 },
      { q_zh: 'Emma 打開窗戶看到什麼？', options: ['停車場', '一面牆', '一棵樹'], answer: 2, line: 2 }
    ],
    gaps: [
      { line: 0, word: 'beach', wrong: ['city', 'garden'] },
      { line: 3, word: 'left', wrong: ['right', 'down'] }
    ] },
  { id: 'k214', level: 2, place: 'kitchen', ctx_zh: '廚房裡，Lin 和 Ray。',
    lines: [
      { who: 'Lin', en: 'Ray, why is your kitchen full of smoke?', zh: 'Ray，你家廚房怎麼都是煙？' },
      { who: 'Ray', en: 'I\'m cooking dinner for my wife.', zh: '我在煮晚餐給我太太吃。' },
      { who: 'Lin', en: 'Is that fish? It\'s all black.', zh: '那是魚嗎？整個都黑了。' },
      { who: 'Ray', en: 'It was. We\'re eating out tonight.', zh: '本來是。我們今晚出去吃。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['晚餐煮壞了', '買蛋', '澆花'], answer: 0 },
    keys: ['full', 'cooking', 'black'], decoys: ['finish', 'burned', 'minutes'],
    details: [
      { q_zh: 'Ray 煮的是什麼？', options: ['蛋', '魚', '牛排'], answer: 1, line: 2 },
      { q_zh: 'Ray 後來打算怎麼辦？', options: ['叫外送', '出去吃', '請 Lin 幫忙煮'], answer: 1, line: 3 }
    ],
    gaps: [
      { line: 1, word: 'wife', wrong: ['mother', 'son'] },
      { line: 3, word: 'tonight', wrong: ['tomorrow', 'again'] }
    ] },
  { id: 'k215', level: 2, place: 'street', ctx_zh: '街上，Ray 和 Emma。',
    lines: [
      { who: 'Ray', en: 'Emma, the map says the museum is right here.', zh: 'Emma，地圖說博物館就在這裡。' },
      { who: 'Emma', en: 'But this is a bank.', zh: '可是這是銀行耶。' },
      { who: 'Ray', en: 'It should be next to a big river.', zh: '它應該在一條大河旁邊才對。' },
      { who: 'Emma', en: 'Ray, that\'s a map of another city.', zh: 'Ray，那是別的城市的地圖。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['找博物館', '天氣太熱', '找車子'], answer: 0 },
    keys: ['map', 'river', 'right'], decoys: ['music', 'closed', 'building'],
    details: [
      { q_zh: '他們走到了哪裡？', options: ['銀行', '學校', '車站'], answer: 0, line: 1 },
      { q_zh: '地圖有什麼問題？', options: ['太舊了', '是別的城市的', '拿反了'], answer: 1, line: 3 }
    ],
    gaps: [
      { line: 2, word: 'big', wrong: ['long', 'small'] },
      { line: 3, word: 'city', wrong: ['country', 'town'] }
    ] },
  { id: 'k216', level: 2, place: 'shop', ctx_zh: '店裡，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'I need a gift for Lin by tonight.', zh: '我今晚以前要買到送 Lin 的禮物。' },
      { who: 'Emma', en: 'What did you give her last year?', zh: '你去年送她什麼？' },
      { who: 'Kai', en: 'A kitchen light. It was cheap.', zh: '一盞廚房的燈，很便宜。' },
      { who: 'Emma', en: 'Okay. Let\'s get flowers this year.', zh: '好。今年我們買花吧。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['東西太貴', '買禮物', '挑洋裝'], answer: 1 },
    keys: ['gift', 'last', 'flowers'], decoys: ['like', 'forgot', 'size'],
    details: [
      { q_zh: 'Kai 去年送了什麼？', options: ['廚房的燈', '浴室的鏡子', '車上的垃圾桶'], answer: 0, line: 2 },
      { q_zh: 'Kai 最晚什麼時候要買到？', options: ['今天晚上', '星期天', '明天'], answer: 0, line: 0 }
    ],
    gaps: [
      { line: 1, word: 'give', wrong: ['buy', 'send'] },
      { line: 2, word: 'cheap', wrong: ['small', 'free'] }
    ] },
  { id: 'k217', level: 2, place: 'cafe', ctx_zh: '咖啡店裡，Ray 和 Emma。',
    lines: [
      { who: 'Ray', en: 'I\'m at the coffee shop. I can\'t find you.', zh: '我在咖啡店了，找不到妳。' },
      { who: 'Emma', en: 'I\'m by the door, with a black bag.', zh: '我在門旁邊，拿著黑色的包包。' },
      { who: 'Ray', en: 'There\'s only a dog by the door.', zh: '門旁邊只有一隻狗啊。' },
      { who: 'Emma', en: 'Ray, which coffee shop are you in?', zh: 'Ray，你在哪一家咖啡店？' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['找不到對方', '名字寫錯了', '想喝什麼'], answer: 0 },
    keys: ['find', 'bag', 'dog'], decoys: ['stop', 'street', 'table'],
    details: [
      { q_zh: 'Emma 說她在哪裡？', options: ['窗戶旁邊', '二樓', '門旁邊'], answer: 2, line: 1 },
      { q_zh: 'Emma 的包包是什麼顏色？', options: ['黑色', '紅色', '藍色'], answer: 0, line: 1 }
    ],
    gaps: [
      { line: 1, word: 'black', wrong: ['red', 'big'] },
      { line: 2, word: 'only', wrong: ['also', 'even'] }
    ] },
  { id: 'k218', level: 2, place: 'home', ctx_zh: '家裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'Let\'s go to the beach on Sunday.', zh: '我們星期天去海邊吧。' },
      { who: 'Kai', en: 'But it\'s going to rain all weekend.', zh: '可是整個週末都會下雨耶。' },
      { who: 'Lin', en: 'Perfect. Then nobody else will be there.', zh: '太好了，那就不會有別人了。' },
      { who: 'Kai', en: 'Right. Not even me.', zh: '對啊，連我都不會去。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['箱子裡是什麼', '該睡覺了', '週末去海邊'], answer: 2 },
    keys: ['beach', 'weekend', 'perfect', 'right'], decoys: ['train', 'dog', 'swim'],
    details: [
      { q_zh: 'Lin 想哪一天去？', options: ['星期天', '星期五', '星期六'], answer: 0, line: 0 },
      { q_zh: 'Lin 為什麼覺得正好？', options: ['不會曬黑', '不會有別人', '她喜歡下雨天'], answer: 1, line: 2 }
    ],
    gaps: [
      { line: 2, word: 'nobody', wrong: ['everybody', 'somebody'] },
      { line: 3, word: 'even', wrong: ['just', 'only'] }
    ] },
  { id: 'k219', level: 2, place: 'station', ctx_zh: '車站裡，Kai 和 Lin。',
    lines: [
      { who: 'Kai', en: 'Lin, our train leaves in three minutes!', zh: 'Lin，我們的車再三分鐘就要開了！' },
      { who: 'Lin', en: 'Relax. I have the tickets right here.', zh: '放輕鬆，票在我這裡。' },
      { who: 'Kai', en: 'Good. What are our seat numbers?', zh: '很好，我們坐幾號？' },
      { who: 'Lin', en: 'Nine and ten. But they\'re for next week.', zh: '九號和十號。可是票是下星期的。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['坐過站了', '火車快開了', '搭哪班車'], answer: 1 },
    keys: ['tickets', 'seat', 'numbers'], decoys: ['late', 'stop', 'bag'],
    details: [
      { q_zh: '火車再幾分鐘開？', options: ['五分鐘', '三分鐘', '十分鐘'], answer: 1, line: 0 },
      { q_zh: '車票有什麼問題？', options: ['是下星期的', '是昨天的', '是明天的'], answer: 0, line: 3 }
    ],
    gaps: [
      { line: 0, word: 'leaves', wrong: ['arrives', 'comes'] },
      { line: 3, word: 'week', wrong: ['month', 'Sunday'] }
    ] },
  { id: 'k220', level: 2, place: 'office', ctx_zh: '辦公室裡，Kai 和 Emma。',
    lines: [
      { who: 'Kai', en: 'Can everyone see my screen now?', zh: '大家現在看得到我的螢幕嗎？' },
      { who: 'Emma', en: 'Yes, we can. It\'s very clear.', zh: '看得到，很清楚。' },
      { who: 'Kai', en: 'Good. This is our plan for next month.', zh: '好，這是我們下個月的計畫。' },
      { who: 'Emma', en: 'Kai, that\'s a picture of your foot.', zh: 'Kai，那張照片是你的腳。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['印不出東西', '眼睛很紅', '分享螢幕'], answer: 2 },
    keys: ['screen', 'clear', 'picture'], decoys: ['say', 'show', 'wrong'],
    details: [
      { q_zh: '照片上其實是什麼？', options: ['他的小狗', '他的腳', '他的午餐'], answer: 1, line: 3 },
      { q_zh: 'Kai 本來想給大家看什麼？', options: ['下個月的計畫', '新產品的價錢', '上個月的報告'], answer: 0, line: 2 }
    ],
    gaps: [
      { line: 0, word: 'everyone', wrong: ['anyone', 'somebody'] },
      { line: 2, word: 'month', wrong: ['week', 'year'] }
    ] },
  { id: 'k221', level: 2, place: 'restaurant', ctx_zh: '餐廳裡，Emma 和 Kai。',
    lines: [
      { who: 'Emma', en: 'Is your food too hot, Kai?', zh: 'Kai，你的菜太辣了嗎？' },
      { who: 'Kai', en: 'No, it\'s fine. I love it.', zh: '不會啊，剛剛好，我很喜歡。' },
      { who: 'Emma', en: 'Then why are you crying?', zh: '那你怎麼在哭？' },
      { who: 'Kai', en: 'I\'m just happy. Can I have your drink?', zh: '我只是太開心了。妳的飲料可以給我嗎？' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['菜太辣', '看醫生', '要排隊'], answer: 0 },
    keys: ['food', 'hot', 'love', 'crying'], decoys: ['think', 'face', 'red'],
    details: [
      { q_zh: 'Kai 說他為什麼哭？', options: ['想到他媽媽', '眼睛不舒服', '太開心了'], answer: 2, line: 3 },
      { q_zh: 'Kai 最後跟 Emma 要什麼？', options: ['水', '衛生紙', '飲料'], answer: 2, line: 3 }
    ],
    gaps: [
      { line: 1, word: 'fine', wrong: ['good', 'cold'] },
      { line: 3, word: 'drink', wrong: ['fish', 'water'] }
    ] },
  { id: 'k222', level: 2, place: 'kitchen', ctx_zh: '廚房裡，Lin 和 Kai。',
    lines: [
      { who: 'Lin', en: 'How many guests are coming tomorrow?', zh: '明天有幾個客人要來？' },
      { who: 'Kai', en: 'Four. No, maybe five or six.', zh: '四個。不對，可能五、六個。' },
      { who: 'Lin', en: 'Kai, how many people did you invite?', zh: 'Kai，你到底邀了多少人？' },
      { who: 'Kai', en: 'Well, I told the whole building.', zh: '呃，我跟整棟樓的人都說了。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['晚餐煮壞了', '東西被吃光了', '請客人來'], answer: 2 },
    keys: ['guests', 'people', 'tomorrow'], decoys: ['baby', 'chairs', 'cook'],
    details: [
      { q_zh: 'Kai 跟誰說了？', options: ['整個球隊', '整棟樓的人', '全公司的人'], answer: 1, line: 3 },
      { q_zh: 'Kai 一開始說有幾個人？', options: ['三個', '四個', '兩個'], answer: 1, line: 1 }
    ],
    gaps: [
      { line: 0, word: 'coming', wrong: ['staying', 'eating'] },
      { line: 3, word: 'told', wrong: ['asked', 'called'] }
    ] },
  { id: 'k223', level: 2, place: 'airport', ctx_zh: '機場裡，Emma 和 Ray。',
    lines: [
      { who: 'Emma', en: 'Ray, do you want the window seat again?', zh: 'Ray，你又要坐靠窗的位子嗎？' },
      { who: 'Ray', en: 'Yes, please. It\'s a nine-hour flight.', zh: '對，麻煩了。這趟要飛九個小時。' },
      { who: 'Emma', en: 'But you never look outside.', zh: '可是你從來不看外面啊。' },
      { who: 'Ray', en: 'I know. It\'s great for sleeping.', zh: '我知道，那裡很好睡。' }
    ],
    topic: { q_zh: '他們在講什麼？', options: ['選座位', '太早到了', '飛機幾點到'], answer: 0 },
    keys: ['seat', 'again', 'great'], decoys: ['inside', 'change', 'pay'],
    details: [
      { q_zh: 'Ray 為什麼喜歡那個位子？', options: ['好睡覺', '可以看風景', '腳可以伸直'], answer: 0, line: 3 },
      { q_zh: '這趟要飛幾個小時？', options: ['十二個小時', '六個小時', '九個小時'], answer: 2, line: 1 }
    ],
    gaps: [
      { line: 0, word: 'window', wrong: ['front', 'back'] },
      { line: 1, word: 'flight', wrong: ['trip', 'wait'] }
    ] },
  { id: 'k224', level: 2, place: 'home', ctx_zh: '家裡，Emma 和 Lin。',
    lines: [
      { who: 'Emma', en: 'I\'m not drinking any coffee this week.', zh: '我這個星期都不喝咖啡。' },
      { who: 'Lin', en: 'Good for you! Since when?', zh: '很棒耶！從什麼時候開始的？' },
      { who: 'Emma', en: 'Since lunch. It\'s really hard.', zh: '從中午開始。真的好難。' },
      { who: 'Lin', en: 'So what\'s in that cup, Emma?', zh: 'Emma，那妳杯子裡是什麼？' }
    ],
    topic: { q_zh: '她們在講什麼？', options: ['找東西', '一早就很吵', '戒咖啡'], answer: 2 },
    keys: ['drinking', 'coffee', 'hard'], decoys: ['cut', 'stopped', 'doctor'],
    details: [
      { q_zh: 'Emma 從什麼時候開始的？', options: ['今天早上', '星期一', '今天中午'], answer: 2, line: 2 },
      { q_zh: 'Emma 說她什麼時候不喝咖啡？', options: ['今年', '這個星期', '這個月'], answer: 1, line: 0 }
    ],
    gaps: [
      { line: 0, word: 'week', wrong: ['month', 'year'] },
      { line: 3, word: 'cup', wrong: ['box', 'bag'] }
    ] }
]
