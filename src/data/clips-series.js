/**
 * v9.0 — the third step of the listening ladder: 48 scenes, two pages of each episode of series.js, heard on their
 * own by someone who has watched the episode some days before.
 *
 * The dialogue is not repeated here: `ep` and `page` point at it, and every `line` is a line of that page, from 0.
 *
 *   page     counted from 0; the id counts it from 1
 *   ctx_zh   the place and who is heard, never what they do: it is all there is before the scene has played
 *   topic    three things these people could be talking about there. A third of the wrong ones are the right ones of
 *            other scenes
 *   keys     four words, as they are said
 *   decoys   three headwords that are not said in any form, all recorded. The first sounds like a word that is said;
 *            the other two belong to the scene, so knowing the topic does not rule them out. Mix them with the keys
 *   details  two questions about different facts; the second is for the day the scene comes back. Only after the
 *            topic: some of them name it. In 「這一段裡，X 說了什麼？」 a wrong option is often said by X on another page,
 *            so it is not false, only not in this scene. Numbers and times stand in their natural order: do not shuffle
 *   gaps     two blanks: a word said once in the scene, and two others that would fit the sentence
 *
 * Right answers sit evenly in the three places. scripts/test-scenes.mjs checks all of it.
 */
export default [
  {
    id: 'd01p2', ep: 'd01', page: 1, ctx_zh: '家裡，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['Kai 的新工作', 'Kai 想換公司', 'Kai 的英文課'], answer: 0 },
    keys: ['apply', 'trusts', 'job', 'video'], decoys: ['supply', 'salary', 'interview'],
    details: [
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['是主管挑他的', '那是美國的團隊', '他只擔心英文'], answer: 0, line: 1 },
      { q_zh: '關於這份工作，Lin 想知道什麼？', options: ['薪水會不會變多', '要不要常出國', '要做些什麼'], answer: 2, line: 2 }
    ],
    gaps: [{ line: 1, word: 'picked', wrong: ['asked', 'told'] }, { line: 3, word: 'week', wrong: ['day', 'month'] }]
  },
  {
    id: 'd01p4', ep: 'd01', page: 3, ctx_zh: '家裡，Kai 和 Lin，留言的是 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['Emma 改開會時間', 'Emma 歡迎新同事', 'Emma 要來台北'], answer: 1 },
    keys: ['welcome', 'team', 'contact', 'worries'], decoys: ['guest', 'phone', 'email'],
    details: [
      { q_zh: 'Lin 叫 Kai 怎麼做？', options: ['放慢一點', '繼續放完', '再聽一次'], answer: 1, line: 2 },
      { q_zh: 'Emma 說，哪種情況下也可以找她？', options: ['她那邊很晚', 'Kai 英文講不好', '只是小問題'], answer: 0, line: 3 }
    ],
    gaps: [{ line: 1, word: 'fast', wrong: ['well', 'much'] }, { line: 3, word: 'time', wrong: ['day', 'hour'] }]
  },
  {
    id: 'd02p2', ep: 'd02', page: 1, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['Kai 負責的工作', 'Kai 的自我介紹', 'Kai 沒有聲音'], answer: 2 },
    keys: ['mouth', 'moving', 'hear', 'minutes'], decoys: ['south', 'camera', 'screen'],
    details: [
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['再說一次就好', '今天會寄細節給他', '每個人都會這樣'], answer: 2, line: 3 },
      { q_zh: 'Kai 說是怎麼回事？', options: ['他的耳機壞了', '他完全忘了', '他以為已經開了'], answer: 1, line: 2 }
    ],
    gaps: [{ line: 0, word: 'thing', wrong: ['word', 'sound'] }, { line: 4, word: 'talked', wrong: ['waited', 'worked'] }]
  },
  {
    id: 'd02p3', ep: 'd02', page: 2, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['Kai 的自我介紹', 'Kai 想問的問題', 'Kai 負責的工作'], answer: 0 },
    keys: ['practiced', 'sentences', 'missed', 'night'], decoys: ['town', 'question', 'language'],
    details: [
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['每個人都會這樣', '再說一次就好', '今天會寄細節給他'], answer: 1, line: 1 },
      { q_zh: 'Kai 練習的第一句說了什麼？', options: ['很高興加入團隊', '負責測試工具', '人在台北上班'], answer: 0, line: 2 }
    ],
    gaps: [{ line: 1, word: 'time', wrong: ['seat', 'phone'] }, { line: 3, word: 'go', wrong: ['do', 'read'] }]
  },
  {
    id: 'd03p3', ep: 'd03', page: 2, ctx_zh: '電話中，Kai 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['電話聽不清楚', '一句話的意思', '更新出了錯'], answer: 1 },
    keys: ['saying', 'simply', 'stuff', 'food'], decoys: ['place', 'restaurant', 'report'],
    details: [
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['他今晚不能參加', '他真的很忙', '他還在座位上'], answer: 1, line: 1 },
      { q_zh: 'Kai 以為真的有什麼？', options: ['一塊蛋糕', '一頭大象', '一個盤子'], answer: 2, line: 2 }
    ],
    gaps: [{ line: 1, word: 'work', wrong: ['time', 'money'] }, { line: 3, word: 'finish', wrong: ['read', 'check'] }]
  },
  {
    id: 'd03p4', ep: 'd03', page: 3, ctx_zh: '電話中，Kai 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['Kai 想晚點再打', 'Kai 想找 Ray', 'Kai 想幫忙'], answer: 2 },
    keys: ['food', 'help', 'particular', 'task'], decoys: ['straight', 'project', 'office'],
    details: [
      { q_zh: 'Emma 要 Kai 做什麼？', options: ['把報告寫完', '先寫信給 Ray', '自己解決那個問題'], answer: 2, line: 3 },
      { q_zh: 'Emma 覺得那句話怎麼樣？', options: ['很奇怪', '很好笑', '很沒禮貌'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 1, word: 'happens', wrong: ['works', 'matters'] }, { line: 3, word: 'thing', wrong: ['job', 'report'] }]
  },
  {
    id: 'd04p3', ep: 'd04', page: 2, ctx_zh: '家裡，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['最近看的電影', '假期想去哪裡', '週末做了什麼'], answer: 2 },
    keys: ['weekend', 'visited', 'short', 'better'], decoys: ['walk', 'movie', 'beach'],
    details: [
      { q_zh: 'Kai 星期六去拜訪誰？', options: ['親戚', '公司同事', '老朋友'], answer: 0, line: 2 },
      { q_zh: 'Kai 星期六幾點起床？', options: ['五點', '六點', '七點'], answer: 2, line: 2 }
    ],
    gaps: [{ line: 0, word: 'bad', wrong: ['sure', 'easy'] }, { line: 2, word: 'car', wrong: ['dog', 'floor'] }]
  },
  {
    id: 'd04p5', ep: 'd04', page: 4, ctx_zh: '家裡，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['一個壞習慣', '一個交換條件', '一個小祕密'], answer: 1 },
    keys: ['saying', 'deal', 'wash', 'dishes'], decoys: ['meal', 'kitchen', 'glass'],
    details: [
      { q_zh: '這一段裡，Lin 說了什麼？', options: ['話講短一點比較好', 'Kai 這下真的很忙了', 'Kai 講話像課本'], answer: 1, line: 3 },
      { q_zh: 'Kai 說他指的是什麼？', options: ['工作', '英文', '體重'], answer: 0, line: 0 }
    ],
    gaps: [{ line: 0, word: 'busy', wrong: ['tired', 'sorry'] }, { line: 3, word: 'plate', wrong: ['desk', 'mind'] }]
  },
  {
    id: 'd05p3', ep: 'd05', page: 2, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['測試工具的狀況', '更新出了錯', '出差的消息'], answer: 0 },
    keys: ['news', 'tools', 'hear', 'clear'], decoys: ['noise', 'machine', 'screen'],
    details: [
      { q_zh: '測試工具現在怎麼樣？', options: ['都沒問題', '只有一半能用', '全部壞掉了'], answer: 0, line: 4 },
      { q_zh: 'Emma 一開始要大家怎麼樣？', options: ['一個一個報告', '先看上次的紀錄', '別再閒聊了'], answer: 2, line: 0 }
    ],
    gaps: [{ line: 3, word: 'always', wrong: ['never', 'really'] }, { line: 4, word: 'broken', wrong: ['ready', 'new'] }]
  },
  {
    id: 'd05p4', ep: 'd05', page: 3, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['Kai 說得太快', 'Kai 睡得太少', 'Kai 做得太慢'], answer: 1 },
    keys: ['lack', 'sleep', 'fair', 'joke'], decoys: ['chair', 'bed', 'dream'],
    details: [
      { q_zh: 'Kai 最後問了什麼？', options: ['他們起不起得來', '能不能改天開會', '公司會不會同意'], answer: 2, line: 3 },
      { q_zh: 'Kai 要撐到幾點？', options: ['半夜十二點', '凌晨一點', '凌晨兩點'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 0, word: 'say', wrong: ['play', 'show'] }, { line: 2, word: 'early', wrong: ['late', 'together'] }]
  },
  {
    id: 'd06p1', ep: 'd06', page: 0, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['有人開著靜音', '更新出了錯', '出差的消息'], answer: 1 },
    keys: ['news', 'update', 'mistake', 'tests'], decoys: ['taste', 'computer', 'boss'],
    details: [
      { q_zh: '這一段裡，Ray 問了什麼？', options: ['咖啡是不是喝完了', '是不是時間的問題', '比例大約是多少'], answer: 0, line: 2 },
      { q_zh: 'Emma 為什麼問 Kai「還好嗎」？', options: ['他一直沒說話', '他看起來很累', '他看起來很擔心'], answer: 2, line: 0 }
    ],
    gaps: [{ line: 1, word: 'bad', wrong: ['good', 'big'] }, { line: 3, word: 'failing', wrong: ['passing', 'changing'] }]
  },
  {
    id: 'd06p3', ep: 'd06', page: 2, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['怎麼防止再出錯', '要不要告訴客戶', '多久才修得好'], answer: 2 },
    keys: ['risk', 'estimate', 'mistake', 'tonight'], decoys: ['spend', 'customer', 'code'],
    details: [
      { q_zh: 'Ray 要 Kai 傳什麼給他？', options: ['最新的檔案', '有錯的檔案', '所有的檔案'], answer: 2, line: 2 },
      { q_zh: 'Kai 說他今晚可以做什麼？', options: ['自己把它修好', '熬夜跟 Ray 一起做', '重寫那個檔案'], answer: 1, line: 3 }
    ],
    gaps: [{ line: 2, word: 'look', wrong: ['break', 'picture'] }, { line: 3, word: 'stay', wrong: ['get', 'wake'] }]
  },
  {
    id: 'd07p1', ep: 'd07', page: 0, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['新版本的日期', '怎麼防止再出錯', '測試失敗的原因'], answer: 2 },
    keys: ['tests', 'failed', 'indicates', 'pattern'], decoys: ['heart', 'number', 'color'],
    details: [
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['他會長話短說', '他熬夜盯著測試', '他的電腦用台北時間'], answer: 0, line: 1 },
      { q_zh: '這一段裡，Ray 說了什麼？', options: ['還好 Kai 沒聽話', '出錯的不是 Kai 的更新', '圖表上好多紅色'], answer: 2, line: 2 }
    ],
    gaps: [{ line: 0, word: 'heard', wrong: ['think', 'know'] }, { line: 3, word: 'see', wrong: ['like', 'remember'] }]
  },
  {
    id: 'd07p4', ep: 'd07', page: 3, ctx_zh: '線上會議室裡，Kai 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['怎麼防止再出錯', '出差的消息', '麥克風沒聲音'], answer: 0 },
    keys: ['prevent', 'computers', 'share', 'problem'], decoys: ['sale', 'system', 'date'],
    details: [
      { q_zh: 'Kai 說，現在兩台電腦有什麼是一樣的？', options: ['程式版本', '密碼', '時間'], answer: 2, line: 1 },
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['叫 Kai 別熬夜', 'Kai 說得有道理', '謝謝 Kai 這麼努力'], answer: 1, line: 2 }
    ],
    gaps: [{ line: 2, word: 'safe', wrong: ['ready', 'free'] }, { line: 3, word: 'passed', wrong: ['failed', 'started'] }]
  },
  {
    id: 'd08p2', ep: 'd08', page: 1, ctx_zh: '線上會議室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['有人開著靜音', '更新出了錯', '出差的消息'], answer: 2 },
    keys: ['travel', 'budget', 'month', 'closed'], decoys: ['crowd', 'flight', 'trip'],
    details: [
      { q_zh: 'Ray 為什麼以 Kai 為榮？', options: ['他這次沒開靜音', '他主動約大家來', '他會用英文開玩笑'], answer: 2, line: 4 },
      { q_zh: 'Ray 不敢相信，問了什麼？', options: ['是不是整個月', '是不是整個城市', '是不是每個人'], answer: 1, line: 2 }
    ],
    gaps: [{ line: 0, word: 'gave', wrong: ['sent', 'showed'] }, { line: 4, word: 'now', wrong: ['again', 'too'] }]
  },
  {
    id: 'd08p4', ep: 'd08', page: 3, ctx_zh: '線上會議室裡，Ray 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['要先吃什麼', '要先問什麼', '要先修什麼'], answer: 0 },
    keys: ['question', 'food', 'depends', 'list'], decoys: ['fast', 'restaurant', 'drink'],
    details: [
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['要從夜市開始', 'Ray 只待五天', '第一頓晚餐他請'], answer: 1, line: 3 },
      { q_zh: '先吃什麼，Kai 說怎麼決定？', options: ['看 Ray 喜歡什麼', '看飛機幾點到', '看有沒有排隊'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 0, word: 'try', wrong: ['buy', 'cook'] }, { line: 2, word: 'things', wrong: ['names', 'places'] }]
  },
  {
    id: 'd09p2', ep: 'd09', page: 1, ctx_zh: '台北的機場裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['飛機誤點很久', '飛機上睡得如何', '天氣怎麼這麼熱'], answer: 1 },
    keys: ['hours', 'plane', 'sleep', 'night'], decoys: ['plan', 'bag', 'ticket'],
    details: [
      { q_zh: 'Emma 說她現在需要什麼？', options: ['喝杯咖啡', '洗個熱水澡', '休息'], answer: 2, line: 1 },
      { q_zh: 'Emma 和 Ray 是星期幾出發的？', options: ['星期六', '星期天', '星期一'], answer: 1, line: 3 }
    ],
    gaps: [{ line: 0, word: 'yet', wrong: ['really', 'today'] }, { line: 3, word: 'left', wrong: ['arrived', 'met'] }]
  },
  {
    id: 'd09p5', ep: 'd09', page: 4, ctx_zh: '台北的機場裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['明天早上的事', '飛機誤點很久', '飯店有多遠'], answer: 0 },
    keys: ['thanks', 'wake', 'morning', 'open'], decoys: ['lake', 'taxi', 'clock'],
    details: [
      { q_zh: 'Kai 說幾點來接他們？', options: ['八點', '九點', '十點'], answer: 1, line: 1 },
      { q_zh: 'Kai 說凌晨四點有什麼店開著？', options: ['便利商店', '小麵店', '早餐店'], answer: 2, line: 3 }
    ],
    gaps: [{ line: 0, word: 'late', wrong: ['early', 'quickly'] }, { line: 3, word: 'Some', wrong: ['Many', 'Most'] }]
  },
  {
    id: 'd10p2', ep: 'd10', page: 1, ctx_zh: '公司一樓，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['午餐去哪裡吃', '要往哪裡走', '電梯怎麼了'], answer: 1 },
    keys: ['procedure', 'floor', 'host', 'follow'], decoys: ['post', 'window', 'card'],
    details: [
      { q_zh: '他們要上幾樓？', options: ['五樓', '十五樓', '五十樓'], answer: 0, line: 1 },
      { q_zh: '他們要先穿過哪裡？', options: ['那條走道', '那個大廳', '那扇門'], answer: 2, line: 1 }
    ],
    gaps: [{ line: 2, word: 'way', wrong: ['name', 'answer'] }, { line: 3, word: 'show', wrong: ['drive', 'walk'] }]
  },
  {
    id: 'd10p5', ep: 'd10', page: 4, ctx_zh: '辦公室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['測試變慢了', '午餐後睡午覺', '見面的好處'], answer: 2 },
    keys: ['true', 'people', 'worth', 'calls'], decoys: ['word', 'flower', 'project'],
    details: [
      { q_zh: 'Ray 說視訊沒辦法做什麼？', options: ['一起吃飯', '跟人握手', '幫盆栽澆水'], answer: 2, line: 2 },
      { q_zh: 'Emma 說，見面一個星期抵得過多久的視訊？', options: ['半年', '一年', '五年'], answer: 1, line: 1 }
    ],
    gaps: [{ line: 0, word: 'together', wrong: ['alone', 'hard'] }, { line: 3, word: 'buy', wrong: ['give', 'send'] }]
  },
  {
    id: 'd11p3', ep: 'd11', page: 2, ctx_zh: '小麵店裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['要吃多辣', '要點幾碗', '要不要香菜'], answer: 0 },
    keys: ['spicy', 'menu', 'middle', 'needs'], decoys: ['dinner', 'sweet', 'water'],
    details: [
      { q_zh: '要吃多辣，Kai 說怎麼決定？', options: ['Emma 自己選', '先試一口再說', '看 Ray 敢不敢'], answer: 0, line: 2 },
      { q_zh: 'Ray 說這件事需要什麼？', options: ['很多冰水', '一場辯論', '一點勇氣'], answer: 1, line: 3 }
    ],
    gaps: [{ line: 0, word: 'differ', wrong: ['change', 'help'] }, { line: 3, word: 'afraid', wrong: ['tired', 'excited'] }]
  },
  {
    id: 'd11p5', ep: 'd11', page: 4, ctx_zh: '小麵店裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['要吃多辣', '付錢的事', '要點幾碗'], answer: 1 },
    keys: ['lunch', 'wonderful', 'fair', 'section'], decoys: ['friend', 'money', 'bill'],
    details: [
      { q_zh: 'Kai 說，Emma 可以改請什麼？', options: ['飯後的咖啡', '夜市的飲料', '明天的早餐'], answer: 1, line: 3 },
      { q_zh: 'Kai 明天幾點來接他們？', options: ['四點', '五點', '六點'], answer: 2, line: 3 }
    ],
    gaps: [{ line: 0, word: 'full', wrong: ['busy', 'cheap'] }, { line: 4, word: 'country', wrong: ['city', 'street'] }]
  },
  {
    id: 'd12p4', ep: 'd12', page: 3, ctx_zh: '夜市裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['要吃幾樣', '付錢的事', '不敢吃臭豆腐'], answer: 0 },
    keys: ['idea', 'pieces', 'everything', 'item'], decoys: ['wash', 'taste', 'oil'],
    details: [
      { q_zh: '這一段裡，Ray 問了什麼？', options: ['第一樣在哪裡', '那是什麼味道', '接下來要去哪裡'], answer: 2, line: 0 },
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['Ray 都不講話了', '沒看過這麼大的夜市', '聞起來像晚餐'], answer: 0, line: 3 }
    ],
    gaps: [{ line: 0, word: 'next', wrong: ['now', 'first'] }, { line: 1, word: 'night', wrong: ['day', 'person'] }]
  },
  {
    id: 'd12p5', ep: 'd12', page: 4, ctx_zh: '夜市裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['Ray 怕吃臭豆腐', 'Ray 吃太飽了', 'Ray 還想再吃'], answer: 1 },
    keys: ['move', 'stomach', 'visitors', 'satisfied'], decoys: ['host', 'food', 'leg'],
    details: [
      { q_zh: 'Emma 又買了什麼？', options: ['喝的東西', '炸的東西', '甜的東西'], answer: 0, line: 3 },
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['久了就會習慣', '一晚十四樣很厲害', '沒有人吃得完四十樣'], answer: 1, line: 1 }
    ],
    gaps: [{ line: 1, word: 'stop', wrong: ['start', 'leave'] }, { line: 3, word: 'have', wrong: ['need', 'want'] }]
  },
  {
    id: 'd13p1', ep: 'd13', page: 0, ctx_zh: '辦公室裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['測試失敗了', '測試做完了', '測試變慢了'], answer: 2 },
    keys: ['customer', 'speed', 'percent', 'machine'], decoys: ['speak', 'computer', 'data'],
    details: [
      { q_zh: '速度慢了多少？', options: ['百分之十三', '百分之二十', '百分之三十'], answer: 2, line: 1 },
      { q_zh: '速度是什麼時候變慢的？', options: ['今天早上', '午餐之後', '昨天晚上'], answer: 1, line: 1 }
    ],
    gaps: [{ line: 0, word: 'slow', wrong: ['long', 'strange'] }, { line: 2, word: 'recent', wrong: ['important', 'expensive'] }]
  },
  {
    id: 'd13p3', ep: 'd13', page: 2, ctx_zh: '辦公室裡，Kai 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['測試變慢了', '手機掉下去了', '見面的好處'], answer: 1 },
    keys: ['box', 'phone', 'fell', 'light'], decoys: ['table', 'floor', 'desk'],
    details: [
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['他要 Ray 過來幫忙', '他現在就換掉', '他來查哪裡變了'], answer: 0, line: 2 },
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['測試太慢了', '這趟沒有白來', '那條線怪怪的'], answer: 2, line: 3 }
    ],
    gaps: [{ line: 1, word: 'late', wrong: ['dark', 'far'] }, { line: 3, word: 'hang', wrong: ['move', 'look'] }]
  },
  {
    id: 'd14p1', ep: 'd14', page: 0, ctx_zh: '家裡，Lin、Emma 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['客人剛進門', '客人帶了禮物', '客人要回去了'], answer: 0 },
    keys: ['welcome', 'shoes', 'home', 'already'], decoys: ['choice', 'door', 'coat'],
    details: [
      { q_zh: 'Kai 說 Lin 聽過 Emma 的什麼？', options: ['名字', '第一則訊息', '笑話'], answer: 1, line: 3 },
      { q_zh: 'Emma 先說了什麼？', options: ['謝謝你們的邀請', '很高興認識妳', '房子好漂亮'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 1, word: 'off', wrong: ['inside', 'outside'] }, { line: 3, word: 'first', wrong: ['last', 'new'] }]
  },
  {
    id: 'd14p4', ep: 'd14', page: 3, ctx_zh: '家裡，Kai、Lin 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['要不要脫鞋', '這道菜跟誰學的', '以前的趣事'], answer: 2 },
    keys: ['creation', 'terrible', 'examinations', 'jokes'], decoys: ['smell', 'school', 'husband'],
    details: [
      { q_zh: '這一段裡，Lin 說了什麼？', options: ['以前都是 Kai 洗碗', '客人安靜就是讚美', 'Kai 把菜全吃光了'], answer: 2, line: 1 },
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['Ray 整晚都沒說話', 'Lin 教 Kai 閒聊', '她以為自己講得慢'], answer: 1, line: 2 }
    ],
    gaps: [{ line: 0, word: 'turned', wrong: ['came', 'worked'] }, { line: 1, word: 'knew', wrong: ['left', 'cried'] }]
  },
  {
    id: 'd15p1', ep: 'd15', page: 0, ctx_zh: '山路上，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['要不要先下山', '大家走得怎麼樣', '接下來往哪邊走'], answer: 1 },
    keys: ['mountain', 'short', 'nature', 'pain'], decoys: ['rain', 'tree', 'river'],
    details: [
      { q_zh: 'Emma 說這裡離 Kai 家多遠？', options: ['十分鐘', '二十分鐘', '三十分鐘'], answer: 0, line: 2 },
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['他從來沒數過幾階', '早餐在山下', '這裡的人天天走上來'], answer: 2, line: 1 }
    ],
    gaps: [{ line: 1, word: 'small', wrong: ['famous', 'quiet'] }, { line: 3, word: 'nice', wrong: ['great', 'free'] }]
  },
  {
    id: 'd15p5', ep: 'd15', page: 4, ctx_zh: '山上，Emma、Ray 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['風景和早餐', '日出和咖啡', '拍照和撿垃圾'], answer: 0 },
    keys: ['reached', 'view', 'pain', 'breakfast'], decoys: ['shop', 'sky', 'water'],
    details: [
      { q_zh: 'Kai 說早餐在哪裡？', options: ['他的背包裡', '山頂的小店', '山下'], answer: 2, line: 2 },
      { q_zh: 'Ray 說他要怎麼下山？', options: ['坐計程車', '走快一點', '用滑的'], answer: 1, line: 3 }
    ],
    gaps: [{ line: 1, word: 'second', wrong: ['hand', 'chair'] }, { line: 3, word: 'tell', wrong: ['ask', 'call'] }]
  },
  {
    id: 'd16p2', ep: 'd16', page: 1, ctx_zh: '飯店裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['一份小禮物', '一頓大餐', '一張合照'], answer: 0 },
    keys: ['plant', 'card', 'desk', 'wrote'], decoys: ['money', 'box', 'letter'],
    details: [
      { q_zh: '給 Kai 的卡片上寫了什麼？', options: ['提醒他澆水', '提醒他開麥克風', '提醒他別熬夜'], answer: 0, line: 1 },
      { q_zh: 'Kai 看完卡片怎麼說？', options: ['很漂亮', '很貼心', '很好笑'], answer: 2, line: 1 }
    ],
    gaps: [{ line: 0, word: 'found', wrong: ['made', 'brought'] }, { line: 2, word: 'chose', wrong: ['bought', 'sent'] }]
  },
  {
    id: 'd16p3', ep: 'd16', page: 2, ctx_zh: '飯店裡，Kai、Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['明天去機場的車', '今晚的送別晚餐', '每年的團隊會議'], answer: 2 },
    keys: ['customer', 'annual', 'team', 'meeting'], decoys: ['actual', 'flight', 'budget'],
    details: [
      { q_zh: '這個會議在幾月？', options: ['三月', '四月', '五月'], answer: 1, line: 1 },
      { q_zh: '這次是誰希望 Kai 到場？', options: ['公司', '總監', '客戶'], answer: 0, line: 3 }
    ],
    gaps: [{ line: 2, word: 'eating', wrong: ['singing', 'sleeping'] }, { line: 3, word: 'wants', wrong: ['needs', 'expects'] }]
  },
  {
    id: 'd17p1', ep: 'd17', page: 0, ctx_zh: '家裡，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['冰箱裡的咖啡', '抽屜裡的護照', '行李裡的襯衫'], answer: 2 },
    keys: ['bag', 'trip', 'coffee', 'shirts'], decoys: ['light', 'hat', 'camera'],
    details: [
      { q_zh: 'Kai 一共帶幾件襯衫？', options: ['七件', '九件', '十一件'], answer: 2, line: 1 },
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['證據在白色那件上', '大衣可以保暖', '有兩件是新買的'], answer: 0, line: 3 }
    ],
    gaps: [{ line: 0, word: 'heavy', wrong: ['small', 'full'] }, { line: 3, word: 'always', wrong: ['never', 'sometimes'] }]
  },
  {
    id: 'd17p3', ep: 'd17', page: 2, ctx_zh: '家裡，Kai 和 Lin，留言的是 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['Emma 改開會時間', 'Ray 請吃晚餐', 'Emma 要來台北'], answer: 1 },
    keys: ['hours', 'economy', 'voice', 'dinner'], decoys: ['marriage', 'phone', 'house'],
    details: [
      { q_zh: '晚餐約在星期幾？', options: ['星期二', '星期三', '星期四'], answer: 2, line: 1 },
      { q_zh: 'Kai 聽完以後怎麼做？', options: ['再聽一次', '馬上答應', '問要帶什麼'], answer: 1, line: 3 }
    ],
    gaps: [{ line: 1, word: 'excited', wrong: ['nervous', 'worried'] }, { line: 3, word: 'love', wrong: ['like', 'hate'] }]
  },
  {
    id: 'd18p3', ep: 'd18', page: 2, ctx_zh: '美國的機場裡，Ray 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['衣服還沒送到', '飛機上睡得如何', '飛機誤點很久'], answer: 0 },
    keys: ['clothes', 'shirt', 'bag', 'roads'], decoys: ['side', 'plane', 'car'],
    details: [
      { q_zh: '這一段裡，Ray 說了什麼？', options: ['明天先休息一下', 'Lin 什麼都想到了', 'Kai 賺回了一天'], answer: 1, line: 2 },
      { q_zh: '其他的衣服什麼時候會送到？', options: ['今天晚上', '明天早上', '明天晚上'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 1, word: 'bring', wrong: ['send', 'wash'] }, { line: 3, word: 'wide', wrong: ['dark', 'long'] }]
  },
  {
    id: 'd18p4', ep: 'd18', page: 3, ctx_zh: '車子裡，Ray 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['路上有多塞', '飯店有多遠', '明天早上的事'], answer: 1 },
    keys: ['population', 'people', 'hotel', 'almost'], decoys: ['smile', 'driver', 'traffic'],
    details: [
      { q_zh: 'Ray 怎麼回答 Kai？', options: ['叫他別擔心', '叫他先睡一下', '叫他看窗外'], answer: 0, line: 2 },
      { q_zh: 'Ray 說這一帶什麼比人多？', options: ['牛', '樹', '車'], answer: 1, line: 0 }
    ],
    gaps: [{ line: 0, word: 'small', wrong: ['large', 'old'] }, { line: 1, word: 'far', wrong: ['big', 'new'] }]
  },
  {
    id: 'd19p3', ep: 'd19', page: 2, ctx_zh: '視訊中，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['下次幾點通話', '怎麼調時差', '行李送到了沒'], answer: 1 },
    keys: ['afternoon', 'treatment', 'sun', 'hours'], decoys: ['ship', 'bed', 'coffee'],
    details: [
      { q_zh: '還要等多久，太陽才會出來？', options: ['一個小時', '兩個小時', '三個小時'], answer: 1, line: 3 },
      { q_zh: 'Kai 說現在兩邊都怎麼樣？', options: ['沒有店開', '在下雨', '很冷'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 1, word: 'best', wrong: ['usual', 'cheapest'] }, { line: 2, word: 'outside', wrong: ['inside', 'home'] }]
  },
  {
    id: 'd19p4', ep: 'd19', page: 3, ctx_zh: '視訊中，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['Kai 的第一天', 'Kai 的週末', 'Kai 的襯衫'], answer: 0 },
    keys: ['hours', 'ahead', 'first', 'joke'], decoys: ['half', 'office', 'boss'],
    details: [
      { q_zh: 'Lin 說 Kai 的這一天會怎麼樣？', options: ['還算順利', '非常成功', '開會時睡著'], answer: 0, line: 2 },
      { q_zh: 'Kai 聽完覺得這一天怎麼樣？', options: ['很值得', '有點丟臉', '跟平常一樣'], answer: 2, line: 3 }
    ],
    gaps: [{ line: 0, word: 'ends', wrong: ['starts', 'looks'] }, { line: 2, word: 'make', wrong: ['hear', 'write'] }]
  },
  {
    id: 'd20p3', ep: 'd20', page: 2, ctx_zh: '美國的辦公室裡，Kai、Ray 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['見面的好處', '測試變慢了', '午餐後睡午覺'], answer: 2 },
    keys: ['employee', 'lunch', 'office', 'cultural'], decoys: ['night', 'dark', 'clock'],
    details: [
      { q_zh: 'Ray 聽了，第一個反應是什麼？', options: ['不會吧', '我們也該這樣', '我也要'], answer: 0, line: 3 },
      { q_zh: '他們說話的時候是幾點？', options: ['十二點', '十二點半', '一點'], answer: 1, line: 0 }
    ],
    gaps: [{ line: 3, word: 'whole', wrong: ['new', 'big'] }, { line: 4, word: 'always', wrong: ['often', 'usually'] }]
  },
  {
    id: 'd20p5', ep: 'd20', page: 4, ctx_zh: '美國的辦公室裡，Emma 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['Ray 在打瞌睡', 'Ray 沒交報告', 'Ray 又遲到了'], answer: 0 },
    keys: ['eyes', 'closed', 'trust', 'twice'], decoys: ['card', 'chair', 'coffee'],
    details: [
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['大家都想認識 Kai', '請 Ray 帶 Kai 參觀', '在座位上睡覺不好看'], answer: 1, line: 0 },
      { q_zh: 'Ray 說自己在做什麼？', options: ['準備開會資料', '測試新椅子', '研究台灣文化'], answer: 2, line: 1 }
    ],
    gaps: [{ line: 0, word: 'show', wrong: ['give', 'lend'] }, { line: 3, word: 'hard', wrong: ['fast', 'long'] }]
  },
  {
    id: 'd21p1', ep: 'd21', page: 0, ctx_zh: '會議室裡，Emma、Kai 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['簡報講得很成功', '螢幕黑掉了', '一句聽不懂的話'], answer: 2 },
    keys: ['start', 'page', 'saying', 'understand'], decoys: ['game', 'report', 'document'],
    details: [
      { q_zh: 'Kai 手上有哪幾頁？', options: ['第一和第二頁', '第一和第三頁', '第二和第三頁'], answer: 0, line: 1 },
      { q_zh: 'Kai 說這就像上次的什麼？', options: ['蛋糕', '盤子', '雨傘'], answer: 1, line: 3 }
    ],
    gaps: [{ line: 1, word: 'only', wrong: ['already', 'still'] }, { line: 3, word: 'real', wrong: ['new', 'last'] }]
  },
  {
    id: 'd21p5', ep: 'd21', page: 4, ctx_zh: '會議室裡，Kai、Ray 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['簡報講得很成功', '講話的方式變了', '螢幕黑掉了'], answer: 1 },
    keys: ['touch', 'base', 'circle', 'tomorrow'], decoys: ['teach', 'idea', 'plan'],
    details: [
      { q_zh: 'Kai 說要在哪裡跟 Emma 談？', options: ['茶水間', '車上', '樓下的咖啡店'], answer: 1, line: 3 },
      { q_zh: 'Kai 來美國幾天了？', options: ['兩天', '三天', '四天'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 1, word: 'like', wrong: ['about', 'for'] }, { line: 2, word: 'hotel', wrong: ['house', 'school'] }]
  },
  {
    id: 'd22p2', ep: 'd22', page: 1, ctx_zh: '會議室裡，Emma、Kai 和 Ray。',
    topic: { q_zh: '他們在講什麼？', options: ['螢幕黑掉了', '一句聽不懂的話', '簡報講得很成功'], answer: 0 },
    keys: ['attention', 'team', 'screen', 'slides'], decoys: ['block', 'video', 'machine'],
    details: [
      { q_zh: 'Ray 說要怎麼辦？', options: ['重新開機', '他來修', '用他的電腦'], answer: 1, line: 2 },
      { q_zh: 'Ray 說他需要多久？', options: ['一下子就好', '五分鐘', '十分鐘'], answer: 0, line: 2 }
    ],
    gaps: [{ line: 1, word: 'black', wrong: ['blue', 'white'] }, { line: 3, word: 'time', wrong: ['power', 'help'] }]
  },
  {
    id: 'd22p4', ep: 'd22', page: 3, ctx_zh: '會議室裡，Kai、Ray 和 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['一句聽不懂的話', '螢幕黑掉了', '簡報講得很成功'], answer: 2 },
    keys: ['sentence', 'nervous', 'director', 'laughed'], decoys: ['service', 'speech', 'question'],
    details: [
      { q_zh: 'Kai 說開場那句話怎麼樣？', options: ['是臨時想到的', '是 Lin 教他的', '是真的'], answer: 2, line: 1 },
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['Kai 比誰都懂這些', '大家聽得很專心', '沒時間等螢幕了'], answer: 1, line: 2 }
    ],
    gaps: [{ line: 2, word: 'loved', wrong: ['watched', 'missed'] }, { line: 3, word: 'notes', wrong: ['help', 'advice'] }]
  },
  {
    id: 'd23p2', ep: 'd23', page: 1, ctx_zh: 'Ray 家裡，Ray、Emma 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['要不要脫鞋', '院子有多大', '今晚誰下廚'], answer: 2 },
    keys: ['nights', 'nurse', 'cook', 'funny'], decoys: ['book', 'kitchen', 'dinner'],
    details: [
      { q_zh: 'Ray 叫大家等著看什麼？', options: ['他的圍裙', '那塊牛排', '那條魚'], answer: 2, line: 2 },
      { q_zh: '這一段裡，Emma 說了什麼？', options: ['她吃過飯才來的', 'Ray 從來不下廚', '今晚家裡好安靜'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 0, word: 'tonight', wrong: ['today', 'tomorrow'] }, { line: 2, word: 'see', wrong: ['try', 'taste'] }]
  },
  {
    id: 'd23p3', ep: 'd23', page: 2, ctx_zh: 'Ray 家裡，Ray、Emma 和 Kai。',
    topic: { q_zh: '他們在講什麼？', options: ['這道菜跟誰學的', '院子有多大', '客人剛進門'], answer: 0 },
    keys: ['tea', 'table', 'fish', 'video'], decoys: ['radio', 'glass', 'oil'],
    details: [
      { q_zh: '這一段裡，Ray 說了什麼？', options: ['為了 Kai 才下廚', '要大家把盤子裝滿', '要大家老實說'], answer: 1, line: 0 },
      { q_zh: 'Ray 覺得教他的人怎麼樣？', options: ['講得太快', '有點嚴格', '很會教'], answer: 2, line: 4 }
    ],
    gaps: [{ line: 1, word: 'tastes', wrong: ['looks', 'smells'] }, { line: 4, word: 'morning', wrong: ['evening', 'afternoon'] }]
  },
  {
    id: 'd24p3', ep: 'd24', page: 2, ctx_zh: '家裡，Kai 和 Lin，留言的是 Emma。',
    topic: { q_zh: '他們在講什麼？', options: ['Ray 請吃晚餐', 'Emma 要來台北', 'Emma 改開會時間'], answer: 1 },
    keys: ['message', 'months', 'decided', 'news'], decoys: ['cause', 'plane', 'email'],
    details: [
      { q_zh: 'Emma 那邊現在是什麼時候？', options: ['下午', '晚上', '半夜'], answer: 0, line: 0 },
      { q_zh: '這件事是誰決定的？', options: ['總監', 'Emma 自己', '公司'], answer: 2, line: 1 }
    ],
    gaps: [{ line: 1, word: 'send', wrong: ['move', 'invite'] }, { line: 3, word: 'first', wrong: ['last', 'other'] }]
  },
  {
    id: 'd24p5', ep: 'd24', page: 4, ctx_zh: '家裡，Kai 和太太 Lin。',
    topic: { q_zh: '他們在講什麼？', options: ['誰來洗碗', '信用卡帳單', '要去吃早餐'], answer: 2 },
    keys: ['breakfast', 'wonderful', 'street', 'home'], decoys: ['hope', 'egg', 'milk'],
    details: [
      { q_zh: '這一段裡，Lin 說了什麼？', options: ['每個星期五請她來', '那件事晚點再談', '比她預期的還多'], answer: 1, line: 0 },
      { q_zh: '這一段裡，Kai 說了什麼？', options: ['那邊四點沒有店開', '身體以為是下午', '他的報告很順利'], answer: 0, line: 1 }
    ],
    gaps: [{ line: 0, word: 'experience', wrong: ['week', 'flight'] }, { line: 3, word: 'good', wrong: ['strange', 'easy'] }]
  }
]
