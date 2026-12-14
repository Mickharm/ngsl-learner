/**
 * Story Time — bundled graded readers.
 *
 * Why bundled and not generated: a reader is only useful when almost every
 * word in it is already known. Hu & Nation (2000) put the comfortable-reading
 * threshold near 98% known running words (a recent replication could not
 * fully confirm the exact figure, but the direction is not in doubt). A model
 * asked to "use simple words" does not check; these stories are checked —
 * scripts/test-stories.mjs resolves every token with the app's own lexicon and
 * fails the build if a story's level is not met.
 *
 *   level 1  words up to NGSL rank 1000 (B1)   level 2  up to 2000 (B2)
 *   level 3  up to 2801 (B3)
 *
 * `names` are proper nouns (not counted). `gloss` pre-teaches the very few
 * words a story needs above its level; they are shown highlighted with their
 * meaning, the way a graded reader footnotes a word.
 *
 * Each page has an emoji scene so the picture carries part of the meaning
 * (and the sequencing game has something to look at). `words` are the target
 * words for the word-hunt game.
 */

export const LEVEL_CAP = Object.freeze({ 1: 1000, 2: 2000, 3: 2801 })
export const LEVEL_LABEL = Object.freeze({ 1: '入門', 2: '基礎', 3: '進階' })

export default [
  {
    id: 's01',
    level: 1,
    title: 'Where Is My Key?',
    title_zh: '我的鑰匙在哪裡？',
    cover: '🔑',
    names: ['Ben'],
    gloss: { bag: '包包' },
    words: ['key', 'look', 'find', 'door', 'bag'],
    pages: [
      { scene: '🧑 🚪 🌅', lines: [
        { en: 'It is Monday morning.', zh: '星期一早上。' },
        { en: 'Ben is late for work.', zh: '班上班要遲到了。' },
        { en: 'He goes to the door, but he cannot find his key.', zh: '他走到門口，卻找不到鑰匙。' }
      ] },
      { scene: '🛏️ 👀 ❓', lines: [
        { en: 'He looks under the bed.', zh: '他看了床底下。' },
        { en: 'No key.', zh: '沒有鑰匙。' },
        { en: 'He looks on the table. No key again.', zh: '他看了桌上。還是沒有。' }
      ] },
      { scene: '📱 🧑 😟', lines: [
        { en: 'Ben calls his sister.', zh: '班打電話給他妹妹。' },
        { en: '"Did you see my key?" he asks.', zh: '「妳有看到我的鑰匙嗎？」他問。' },
        { en: '"No, I did not," she says. "Look in your bag."', zh: '「沒有喔，」她說，「看看你的包包。」' }
      ] },
      { scene: '👜 🔑 😮', lines: [
        { en: 'Ben opens his bag.', zh: '班打開包包。' },
        { en: 'His key is there, next to his phone!', zh: '鑰匙就在那裡，在手機旁邊！' }
      ] },
      { scene: '🏃 🚌 😄', lines: [
        { en: 'He laughs and runs to the bus.', zh: '他笑了出來，跑去搭公車。' },
        { en: 'Now he always puts his key in the same place.', zh: '現在他都把鑰匙放在同一個地方。' }
      ] }
    ],
    quiz: [
      { q: 'Where was the key?', q_zh: '鑰匙在哪裡？', options: ['In his bag', 'Under the bed', 'On the table'], answer: 0, explain_zh: '他打開包包，鑰匙在手機旁邊。' },
      { q: 'Who did Ben call?', q_zh: '班打給誰？', options: ['His sister', 'His boss', 'His mother'], answer: 0, explain_zh: 'Ben calls his sister.' },
      { q: 'What does Ben do now?', q_zh: '班現在會怎麼做？', options: ['He puts his key in the same place.', 'He does not use a key.', 'He gives his key to his sister.'], answer: 0, explain_zh: '最後一句：他都把鑰匙放同一個地方。' }
    ]
  },
  {
    id: 's02',
    level: 1,
    title: 'A Rainy Day',
    title_zh: '下雨天',
    cover: '🌧️',
    names: ['Mia', 'Amy'],
    gloss: { umbrella: '雨傘', rain: '雨；下雨', coffee: '咖啡', wet: '濕的' },
    words: ['rain', 'wait', 'bus', 'coffee', 'friend'],
    pages: [
      { scene: '🌧️ 👩 🚏', lines: [
        { en: 'It is raining hard today.', zh: '今天雨下得很大。' },
        { en: 'Mia is waiting for the bus.', zh: '米亞在等公車。' },
        { en: 'She does not have an umbrella.', zh: '她沒有帶雨傘。' }
      ] },
      { scene: '⏰ 🚌 ❌', lines: [
        { en: 'Ten minutes pass. Twenty minutes pass.', zh: '十分鐘過去了，二十分鐘過去了。' },
        { en: 'The bus does not come.', zh: '公車一直沒來。' },
        { en: 'Mia is cold and wet.', zh: '米亞又冷又濕。' }
      ] },
      { scene: '☕ 🏪 🚶‍♀️', lines: [
        { en: 'She sees a small coffee shop.', zh: '她看到一間小咖啡店。' },
        { en: 'She goes in to wait.', zh: '她走進去等。' }
      ] },
      { scene: '👩 👋 👩', lines: [
        { en: 'A woman at the window says, "Mia? Is that you?"', zh: '窗邊一位女生說：「米亞？是妳嗎？」' },
        { en: 'It is Amy, her old friend from school!', zh: '是艾咪，她的老同學！' }
      ] },
      { scene: '☕ ☕ 😊', lines: [
        { en: 'They drink coffee and talk for an hour.', zh: '她們喝咖啡聊了一個小時。' },
        { en: 'Mia is happy the bus was late.', zh: '米亞很慶幸公車遲到了。' }
      ] }
    ],
    quiz: [
      { q: 'Why did Mia go into the coffee shop?', q_zh: '米亞為什麼走進咖啡店？', options: ['To wait out of the rain', 'To meet Amy', 'To buy an umbrella'], answer: 0, explain_zh: '公車不來、她又冷又濕，所以進去等。遇到艾咪是巧合。' },
      { q: 'Who is Amy?', q_zh: '艾咪是誰？', options: ['An old friend from school', 'Her sister', 'The bus driver'], answer: 0, explain_zh: 'her old friend from school' },
      { q: 'How does Mia feel at the end?', q_zh: '最後米亞的感覺？', options: ['Happy', 'Angry', 'Cold'], answer: 0, explain_zh: 'Mia is happy the bus was late.' }
    ]
  },
  {
    id: 's03',
    level: 1,
    title: 'The New Phone',
    title_zh: '新手機',
    cover: '📱',
    names: ['Leo', 'Max'],
    gloss: { expensive: '貴的', camera: '相機', tail: '尾巴' },
    words: ['buy', 'price', 'camera', 'picture', 'dog'],
    pages: [
      { scene: '📱 💔 😞', lines: [
        { en: "Leo's old phone is broken.", zh: '里歐的舊手機壞了。' },
        { en: 'He needs a new one.', zh: '他需要一支新的。' }
      ] },
      { scene: '🏪 📱📱📱 🏷️', lines: [
        { en: 'At the store, there are many phones.', zh: '店裡有很多手機。' },
        { en: 'Some are very expensive.', zh: '有些很貴。' },
        { en: 'Leo looks at the price of each one.', zh: '里歐看了每一支的價格。' }
      ] },
      { scene: '🧑‍💼 📷 👍', lines: [
        { en: '"This one has a great camera," the man says.', zh: '「這支的相機很棒，」店員說。' },
        { en: '"And it is not too expensive."', zh: '「而且不會太貴。」' },
        { en: 'Leo buys it.', zh: '里歐買了它。' }
      ] },
      { scene: '🏠 🐕 📸', lines: [
        { en: 'At home, he takes a picture of his dog, Max.', zh: '回到家，他幫他的狗麥克斯拍照。' },
        { en: 'Max does not sit still.', zh: '麥克斯一直動來動去。' }
      ] },
      { scene: '🖼️ 🐕 😂', lines: [
        { en: 'The picture shows only the tail of the dog!', zh: '照片上只有狗的尾巴！' },
        { en: 'Leo laughs. "Again, Max. Please sit!"', zh: '里歐笑了。「再一次，麥克斯，坐好！」' }
      ] }
    ],
    quiz: [
      { q: 'Why does Leo need a new phone?', q_zh: '里歐為什麼需要新手機？', options: ['His old phone is broken.', 'He lost his phone.', 'His dog wants one.'], answer: 0, explain_zh: "Leo's old phone is broken." },
      { q: 'Why did Leo buy that phone?', q_zh: '他為什麼買那一支？', options: ['Good camera, not too expensive', 'It was the most expensive', 'It was red'], answer: 0, explain_zh: '店員說相機很棒又不會太貴。' },
      { q: 'What was in the first picture?', q_zh: '第一張照片拍到什麼？', options: ["Only the dog's tail", "The dog's face", 'Leo'], answer: 0, explain_zh: '狗一直動，只拍到尾巴。' }
    ]
  },
  {
    id: 's04',
    level: 2,
    title: 'The Late Train',
    title_zh: '誤點的火車',
    cover: '🚆',
    names: ['Ken', 'Lin'],
    gloss: { announcement: '廣播；公告' },
    words: ['station', 'late', 'meeting', 'manager', 'message'],
    pages: [
      { scene: '🚉 🧑 ⏰', lines: [
        { en: 'Ken was standing at the station at 7:40.', zh: '7 點 40 分，肯站在車站。' },
        { en: 'He had an important meeting at nine.', zh: '他九點有一個重要的會議。' }
      ] },
      { scene: '📢 🚆 ⚠️', lines: [
        { en: 'Then he heard an announcement.', zh: '接著他聽到廣播。' },
        { en: 'The train was going to be thirty minutes late because of a problem with the signal.', zh: '火車因為號誌故障會誤點三十分鐘。' }
      ] },
      { scene: '📱 💬 🧑‍💼', lines: [
        { en: 'Ken sent a message to his manager, Ms. Lin.', zh: '肯傳訊息給他的經理林小姐。' },
        { en: '"My train is late. I may miss the start of the meeting."', zh: '「我的火車誤點了，我可能會錯過會議的開頭。」' }
      ] },
      { scene: '📱 ✅ 😌', lines: [
        { en: 'She answered quickly.', zh: '她很快就回覆了。' },
        { en: '"Don\'t worry. Two other people are late too, so we will start at 9:30."', zh: '「別擔心，另外兩個人也遲到，所以我們九點半開始。」' }
      ] },
      { scene: '🚆 📄 ✍️', lines: [
        { en: 'While he was waiting, Ken read his notes again.', zh: '等車的時候，肯又把筆記讀了一遍。' },
        { en: 'When the meeting started, he was ready.', zh: '會議開始時，他已經準備好了。' },
        { en: 'The late train gave him time to prepare.', zh: '誤點的火車反而給了他準備的時間。' }
      ] }
    ],
    quiz: [
      { q: 'Why was the train late?', q_zh: '火車為什麼誤點？', options: ['There was a problem with the signal.', 'The driver was sick.', 'It was raining.'], answer: 0, explain_zh: 'because of a problem with the signal' },
      { q: 'What time did the meeting start?', q_zh: '會議幾點開始？', options: ['9:30', '9:00', '7:40'], answer: 0, explain_zh: '經理說九點半開始。' },
      { q: 'What did Ken do while he was waiting?', q_zh: '肯等車時做了什麼？', options: ['He read his notes.', 'He took a taxi.', 'He went home.'], answer: 0, explain_zh: 'While he was waiting, Ken read his notes again.' }
    ]
  },
  {
    id: 's05',
    level: 2,
    title: 'Dinner in Osaka',
    title_zh: '在大阪吃晚餐',
    cover: '🍜',
    names: ['Osaka', 'Tom', 'Sara', 'Japanese', 'English'],
    gloss: { menu: '菜單', ramen: '拉麵', hungry: '餓的' },
    words: ['restaurant', 'order', 'menu', 'pay', 'cash'],
    pages: [
      { scene: '🏙️ 🌙 🍜', lines: [
        { en: 'Tom and Sara were on holiday in Osaka.', zh: '湯姆和莎拉在大阪度假。' },
        { en: 'After a long day of walking, they were very hungry.', zh: '走了一整天，他們非常餓。' }
      ] },
      { scene: '🏮 🍜 👥', lines: [
        { en: 'They found a small ramen restaurant near the hotel.', zh: '他們在飯店附近找到一間小拉麵店。' },
        { en: 'There were many people inside, so they thought the food was good.', zh: '裡面很多人，所以他們覺得應該很好吃。' }
      ] },
      { scene: '📜 🤔 🈚', lines: [
        { en: 'But the menu was only in Japanese.', zh: '可是菜單只有日文。' },
        { en: 'Tom could not read it.', zh: '湯姆看不懂。' }
      ] },
      { scene: '📱 📷 🍜', lines: [
        { en: 'Sara used her phone to take a picture of the menu.', zh: '莎拉用手機拍下菜單。' },
        { en: 'The phone changed the words into English.', zh: '手機把字翻成了英文。' },
        { en: 'They ordered two large ramen and a plate of fish.', zh: '他們點了兩碗大碗拉麵和一盤魚。' }
      ] },
      { scene: '💴 💳 ❌', lines: [
        { en: 'The food was excellent.', zh: '東西非常好吃。' },
        { en: 'When they wanted to pay, the cook said, "Sorry, cash only."', zh: '要付錢時，廚師說：「抱歉，只收現金。」' },
        { en: 'Lucky for them, Tom had enough money in his pocket.', zh: '幸好湯姆口袋裡的錢夠。' }
      ] }
    ],
    quiz: [
      { q: 'Why did they choose this restaurant?', q_zh: '他們為什麼選這間？', options: ['Many people were eating there.', 'It was cheap.', 'The menu was in English.'], answer: 0, explain_zh: '裡面人很多，他們覺得應該好吃。' },
      { q: 'How did they read the menu?', q_zh: '他們怎麼看懂菜單？', options: ['A phone changed it into English.', 'The cook read it for them.', 'Tom can read Japanese.'], answer: 0, explain_zh: '莎拉用手機拍照翻譯。' },
      { q: 'What was the problem at the end?', q_zh: '最後遇到什麼問題？', options: ['The restaurant took cash only.', 'The food was cold.', 'They lost their phone.'], answer: 0, explain_zh: 'cash only = 只收現金。' }
    ]
  },
  {
    id: 's06',
    level: 2,
    title: 'The Office Plant',
    title_zh: '辦公室的植物',
    cover: '🪴',
    names: ['Nina'],
    gloss: { symbol: '象徵；符號' },
    words: ['plant', 'water', 'light', 'team', 'grow'],
    pages: [
      { scene: '🏢 🪴 🥀', lines: [
        { en: 'There has been a plant in our office for three years.', zh: '我們辦公室裡有一盆植物已經三年了。' },
        { en: 'Nobody remembers who bought it.', zh: '沒有人記得是誰買的。' },
        { en: 'Last month, its leaves started to turn brown.', zh: '上個月，它的葉子開始變黃。' }
      ] },
      { scene: '👩 🔍 🪴', lines: [
        { en: 'Nina, our new engineer, looked at it carefully.', zh: '我們的新工程師妮娜仔細看了看它。' },
        { en: '"It is not getting enough light," she said.', zh: '「它的光線不夠，」她說。' },
        { en: '"And I think everyone gives it water, so it gets too much."', zh: '「而且我猜每個人都澆水，所以水太多了。」' }
      ] },
      { scene: '📋 💧 📅', lines: [
        { en: 'So the team made a simple plan.', zh: '於是團隊訂了一個簡單的計畫。' },
        { en: 'We moved the plant next to the window.', zh: '我們把植物搬到窗邊。' },
        { en: 'Only one person gives it water, and only on Fridays.', zh: '只有一個人澆水，而且只在星期五。' }
      ] },
      { scene: '🪴 🌱 ☀️', lines: [
        { en: 'Since then, the plant has grown three new leaves.', zh: '從那之後，植物長出了三片新葉子。' },
        { en: 'It has become a small symbol of our team.', zh: '它成了我們團隊的小小象徵。' },
        { en: 'When a project goes well, someone says, "Look, the plant is happy too."', zh: '專案順利的時候，就會有人說：「看，植物也很開心。」' }
      ] }
    ],
    quiz: [
      { q: 'What was wrong with the plant?', q_zh: '植物出了什麼問題？', options: ['Not enough light and too much water', 'Not enough water', 'It was too old'], answer: 0, explain_zh: '光線不夠、水澆太多。' },
      { q: 'How long has the plant been in the office?', q_zh: '植物在辦公室多久了？', options: ['Three years', 'Three months', 'One week'], answer: 0, explain_zh: 'There has been a plant in our office for three years.' },
      { q: 'What does "the plant is happy too" mean?', q_zh: '「植物也很開心」表示？', options: ['The team is doing well.', 'The plant needs water.', 'Nina bought a new plant.'], answer: 0, explain_zh: '專案順利時大家會這樣說，植物象徵團隊。' }
    ]
  },
  {
    id: 's07',
    level: 3,
    title: 'The Interview',
    title_zh: '面試',
    cover: '💼',
    names: ['Jay', 'Wu', 'English'],
    gloss: {},
    words: ['interview', 'nervous', 'prepare', 'project', 'answer'],
    pages: [
      { scene: '🧑 💼 😬', lines: [
        { en: 'Jay had his first job interview in English on Thursday.', zh: '傑星期四有他第一次的英文面試。' },
        { en: 'He was so nervous that he could not sleep the night before.', zh: '他緊張到前一晚睡不著。' }
      ] },
      { scene: '📝 🗣️ 🪞', lines: [
        { en: 'For a week, he had prepared answers to common questions.', zh: '一整個禮拜，他都在準備常見問題的答案。' },
        { en: 'He practiced in front of the mirror and recorded himself on his phone.', zh: '他對著鏡子練習，還用手機錄下自己。' }
      ] },
      { scene: '🏢 🤝 👩‍💼', lines: [
        { en: 'The manager, Ms. Wu, smiled and asked him to describe a difficult project.', zh: '經理吳小姐笑著請他描述一個困難的專案。' },
        { en: 'Jay talked about a machine that kept failing at his old company.', zh: '傑談到他前公司一台一直故障的機器。' },
        { en: 'He explained how his team had found the cause and fixed it.', zh: '他說明團隊怎麼找到原因並修好它。' }
      ] },
      { scene: '❓ 🤔 💬', lines: [
        { en: 'Then she asked a question he had not expected.', zh: '接著她問了一個他沒料到的問題。' },
        { en: '"What do you do when you do not know the answer?"', zh: '「你不知道答案的時候會怎麼做？」' },
        { en: 'Jay paused, then gave an honest answer: "I ask, and I write it down so I do not ask twice."', zh: '傑停了一下，誠實地回答：「我會問，而且會記下來，同樣的問題不問第二次。」' }
      ] },
      { scene: '📧 🎉 😄', lines: [
        { en: 'Two days later, he received an email.', zh: '兩天後，他收到一封電子郵件。' },
        { en: 'He got the job.', zh: '他錄取了。' },
        { en: 'Ms. Wu wrote that his honest answer had impressed the whole team.', zh: '吳小姐寫道，他誠實的回答讓整個團隊印象深刻。' }
      ] }
    ],
    quiz: [
      { q: 'How did Jay prepare?', q_zh: '傑怎麼準備？', options: ['He practiced answers and recorded himself.', 'He did not prepare.', 'He asked Ms. Wu for the questions.'], answer: 0, explain_zh: '準備答案、對鏡子練習、錄音。' },
      { q: 'Which question surprised him?', q_zh: '哪一題讓他意外？', options: ['What he does when he does not know the answer', 'His favorite food', 'His salary'], answer: 0, explain_zh: 'a question he had not expected' },
      { q: 'Why did Jay get the job?', q_zh: '傑為什麼錄取？', options: ['His honest answer impressed the team.', 'He knew Ms. Wu.', 'He was the only person.'], answer: 0, explain_zh: '最後一句：誠實的回答讓團隊印象深刻。' }
    ]
  },
  {
    id: 's08',
    level: 3,
    title: 'Gate Change',
    title_zh: '登機門改了',
    cover: '🛫',
    names: ['Ann', 'Tokyo'],
    gloss: { airport: '機場', passport: '護照' },
    words: ['airport', 'flight', 'passport', 'announcement', 'gate'],
    pages: [
      { scene: '🛫 🧳 👩', lines: [
        { en: 'Ann arrived at the airport two hours before her flight to Tokyo.', zh: '安在飛往東京的班機起飛前兩小時抵達機場。' },
        { en: 'She checked in, went through security, and bought a coffee.', zh: '她辦好報到、通過安檢，買了一杯咖啡。' }
      ] },
      { scene: '📖 😴 ⏰', lines: [
        { en: 'At gate 12, she sat down with a novel.', zh: '在 12 號登機門，她坐下來看小說。' },
        { en: 'The story was so exciting that she did not notice the time.', zh: '故事太精彩，她沒注意時間。' }
      ] },
      { scene: '📢 ❓ 🚶', lines: [
        { en: 'Suddenly she realized that the area around her was almost empty.', zh: '她突然發現周圍幾乎空了。' },
        { en: 'She had missed an announcement: the flight had moved to gate 31.', zh: '她錯過了一則廣播：班機改到 31 號登機門。' }
      ] },
      { scene: '🏃‍♀️ 💨 🛂', lines: [
        { en: 'Ann grabbed her bag and ran.', zh: '安抓起包包就跑。' },
        { en: 'Gate 31 was at the other end of the building.', zh: '31 號門在航廈的另一頭。' },
        { en: 'When she got there, boarding was nearly finished.', zh: '她到的時候，登機已經快結束了。' }
      ] },
      { scene: '✈️ 😮‍💨 🎫', lines: [
        { en: 'The staff checked her passport and let her on.', zh: '工作人員檢查她的護照，讓她登機。' },
        { en: 'She was the last passenger to get on the plane.', zh: '她是最後一位登機的乘客。' },
        { en: 'Since that day, she always checks the screens every twenty minutes.', zh: '從那天起，她每二十分鐘就會看一次螢幕。' }
      ] }
    ],
    quiz: [
      { q: 'Why did Ann miss the announcement?', q_zh: '安為什麼錯過廣播？', options: ['She was reading an exciting novel.', 'She was sleeping on the plane.', 'She was at security.'], answer: 0, explain_zh: '故事太精彩，沒注意時間。' },
      { q: 'Where did the flight move to?', q_zh: '班機改到哪裡？', options: ['Gate 31', 'Gate 12', 'Tokyo'], answer: 0, explain_zh: 'the flight had moved to gate 31' },
      { q: 'What does Ann do now?', q_zh: '安現在會怎麼做？', options: ['She checks the screens often.', 'She never reads at airports.', 'She arrives late.'], answer: 0, explain_zh: '她每二十分鐘看一次螢幕。' }
    ]
  },
  {
    id: 's09',
    level: 3,
    title: 'Stuck in the Elevator',
    title_zh: '困在電梯裡',
    cover: '🏢',
    names: ['Kate', 'Grace'],
    gloss: { elevator: '電梯' },
    words: ['recruit', 'rescue', 'initially', 'impress', 'precisely'],
    pages: [
      { scene: '🏢 ⏰ 👩', lines: [
        { en: 'Kate had a job interview at ten on the top floor of an office building.', zh: '凱特十點有一場工作面試，地點在一棟辦公大樓的頂樓。' },
        { en: 'The company was recruiting a sales manager, and she really wanted to impress them.', zh: '這家公司正在招募業務經理，她非常想讓他們留下深刻的印象。' }
      ] },
      { scene: '🚪 ⚠️ 😨', lines: [
        { en: 'At precisely nine fifty, the elevator stopped between two floors.', zh: '正好九點五十分，電梯停在兩層樓之間。' },
        { en: 'The only other person inside was a woman holding a cup of coffee.', zh: '電梯裡除了她，只有一位拿著咖啡的女士。' },
        { en: 'Initially, Kate could think of nothing except how late she would be.', zh: '起初，凱特滿腦子只想著自己會遲到多久。' }
      ] },
      { scene: '🔔 🗣️ 😌', lines: [
        { en: 'Then she saw that the woman\'s hands were shaking, so she pressed the alarm button.', zh: '接著她發現那位女士的手在發抖，於是按下了警鈴。' },
        { en: '"Someone will rescue us soon," Kate said in a calm voice. "Until then, let\'s talk."', zh: '「很快就會有人來救我們，」凱特用平靜的語氣說，「在那之前，我們聊聊天吧。」' }
      ] },
      { scene: '💬 ☕ ⏳', lines: [
        { en: 'The woman said little initially, but soon they were talking about travel and their worst bosses.', zh: '那位女士起初話不多，但沒多久，她們就聊起旅行，還有各自遇過最糟的老闆。' },
        { en: 'Forty minutes after the elevator stopped, two workers rescued them. Kate thought her chance was gone.', zh: '電梯停住四十分鐘後，兩名工人把她們救了出來。凱特覺得自己已經錯失機會了。' }
      ] },
      { scene: '🤝 😄 🎉', lines: [
        { en: 'The woman smiled. "Relax, Kate. I\'m Grace, the manager you came to meet."', zh: '那位女士笑了。「放輕鬆，凱特。我是葛瑞絲，就是妳要見的那位經理。」' },
        { en: '"We\'re recruiting someone who stays calm under pressure, and that\'s precisely what you did."', zh: '「我們要招募的是在壓力下還能保持冷靜的人，而妳剛才正是這樣。」' },
        { en: '"You impressed me, Kate. I just hope I never join your list of worst bosses."', zh: '「凱特，妳讓我印象深刻。我只希望自己不會被妳列進最糟老闆的名單。」' },
        { en: 'Kate got the job, but on her first day, she took the stairs.', zh: '凱特錄取了，不過上班第一天，她選擇走樓梯。' }
      ] }
    ],
    quiz: [
      { q: 'What job was the company recruiting for?', q_zh: '這家公司正在招募什麼職位？', options: ['A sales manager', 'A project manager', 'An office manager'], answer: 0, explain_zh: '第一頁第二句：這家公司正在招募 sales manager（業務經理），凱特就是來面試這個職位的。故事裡沒有出現專案經理或辦公室經理。' },
      { q: 'What made Kate press the alarm button?', q_zh: '是什麼讓凱特按下警鈴？', options: ['The woman\'s hands were shaking.', 'The woman\'s face had turned white.', 'The woman had started to cry.'], answer: 0, explain_zh: '第三頁第一句：她看到那位女士的手在發抖，「於是」按下警鈴。故事沒有說那位女士臉色發白，也沒有說她哭了。' },
      { q: 'How late was Kate for her interview when the workers got them out?', q_zh: '工人把她們救出來的時候，凱特的面試已經遲到多久了？', options: ['About thirty minutes late', 'About forty minutes late', 'About fifty minutes late'], answer: 0, explain_zh: '面試是十點（第一頁），電梯正好九點五十分停住（第二頁），四十分鐘後才被救出來（第四頁），那時大約十點半，所以遲到約三十分鐘。「四十分鐘」是困在電梯裡的時間，不是遲到的時間。' }
    ]
  },
  {
    id: 's10',
    level: 3,
    title: 'The Checkup',
    title_zh: '健康檢查',
    cover: '🩺',
    names: ['David', 'Lin'],
    gloss: { checkup: '健康檢查' },
    words: ['regularly', 'occasionally', 'rarely', 'alcohol', 'indication'],
    pages: [
      { scene: '🏥 👨 👩', lines: [
        { en: 'David had not had a checkup in five years, so his wife made him an appointment.', zh: '大衛已經五年沒做健康檢查了，所以太太幫他預約了一次。' },
        { en: 'She also decided to come along, which made him a little nervous.', zh: '她還決定陪他一起去，這讓他有點緊張。' }
      ] },
      { scene: '🩺 ❓ 😅', lines: [
        { en: '"Do you exercise regularly?" asked Doctor Lin.', zh: '「你有規律運動嗎？」林醫師問。' },
        { en: '"Yes, regularly," said David, and his wife coughed.', zh: '「有，很規律，」大衛說。他太太咳了一聲。' },
        { en: '"Well, occasionally," he said. She coughed again. "Fine. Rarely."', zh: '「嗯，偶爾啦，」他說。她又咳了一聲。「好啦，很少。」' }
      ] },
      { scene: '🍺 👀 🤐', lines: [
        { en: 'Each cough was a clear indication that his answer was not quite true.', zh: '每一聲咳嗽都是個明顯的跡象，表示他的回答不太老實。' },
        { en: '"And how often do you drink alcohol?" the doctor asked.', zh: '「那你多常喝酒？」醫師問。' },
        { en: '"Rarely," David began, then looked at his wife. "I mean, a beer every night."', zh: '「很少，」大衛才剛開口，就看了太太一眼，「我是說，每天晚上一瓶啤酒。」' }
      ] },
      { scene: '📋 💓 😌', lines: [
        { en: 'Doctor Lin studied his test results. "I see no indication of anything serious," she said.', zh: '林醫師仔細看了他的檢查報告。「我沒有看到任何嚴重問題的跡象，」她說。' },
        { en: '"But your blood pressure is a little high. Walk regularly, and drink less alcohol."', zh: '「不過你的血壓偏高。要規律走路，酒也少喝一點。」' }
      ] },
      { scene: '🚶 🌳 😄', lines: [
        { en: 'Now David and his wife walk in the park every evening after dinner.', zh: '現在大衛和太太每天晚餐後都會去公園散步。' },
        { en: 'He occasionally complains, but he rarely misses a day.', zh: '他偶爾會抱怨，但很少缺席。' },
        { en: 'Next year, he hopes to answer every question without hearing a single cough.', zh: '明年，他希望回答每一題的時候，都不會聽到半聲咳嗽。' }
      ] }
    ],
    quiz: [
      { q: 'Why did David\'s wife make him an appointment for a checkup?', q_zh: '大衛的太太為什麼幫他預約健康檢查？', options: ['He had not had one in five years.', 'He had not had one in ten years.', 'He had not had one in fifteen years.'], answer: 0, explain_zh: '第一頁第一句：大衛已經五年沒做健康檢查了，「所以」太太幫他預約了一次。是五年，不是十年或十五年。' },
      { q: 'What happened just before David changed his answer about alcohol?', q_zh: '就在大衛把喝酒那一題的答案改口之前，發生了什麼事？', options: ['He looked at his wife.', 'His wife gave a cough.', 'The doctor asked him again.'], answer: 0, explain_zh: '第三頁最後一句：他才剛說「很少」，看了太太一眼，就改口說每天晚上一瓶啤酒。太太咳嗽是前面問運動的時候，這一題她並沒有咳。' },
      { q: 'What did Doctor Lin tell David to do?', q_zh: '林醫師要大衛做什麼？', options: ['Walk regularly and drink less alcohol', 'Swim regularly and drink less alcohol', 'Sleep more and drink less alcohol'], answer: 0, explain_zh: '第四頁最後：醫師說他的血壓偏高，要他規律走路、少喝酒。她說的是走路，沒有提到游泳或睡眠。' }
    ]
  },
  {
    id: 's11',
    level: 3,
    title: 'The Sofa and the Door',
    title_zh: '沙發與門',
    cover: '🛋️',
    names: ['Nina', 'Sam'],
    gloss: { sofa: '沙發' },
    words: ['dimension', 'wrap', 'firmly', 'disturb', 'pleasant'],
    pages: [
      { scene: '📦 🏠 😊', lines: [
        { en: 'Nina was moving into her first apartment. It was small but bright and pleasant.', zh: '妮娜要搬進她的第一間公寓。房子不大，但明亮宜人。' },
        { en: 'She had wrapped every cup and plate in her winter clothes, so nothing was broken.', zh: '她把每個杯子和盤子都用冬天的衣服包好，所以一個都沒破。' }
      ] },
      { scene: '📏 🛋️ 🤔', lines: [
        { en: 'She had even measured the living room twice to check its dimensions.', zh: '她甚至把客廳量了兩次，確認尺寸。' },
        { en: 'Her new sofa would fit against the wall perfectly.', zh: '她的新沙發靠牆放會剛剛好。' },
        { en: 'Unfortunately, she had never thought about the dimensions of the front door.', zh: '可惜的是，她從來沒想過大門的尺寸。' }
      ] },
      { scene: '🚪 🛋️ 😫', lines: [
        { en: 'Now the sofa was firmly stuck in the door, half inside and half outside.', zh: '現在沙發牢牢卡在門口，一半在裡面，一半在外面。' },
        { en: 'Nina and her sister pushed and pulled, but it would not move at all.', zh: '妮娜和妹妹又推又拉，沙發卻一動也不動。' }
      ] },
      { scene: '👴 🔧 💡', lines: [
        { en: 'The noise disturbed Sam, the old man next door, and he came out to look.', zh: '吵鬧聲打擾到住在隔壁的老先生山姆，他走出來看看怎麼回事。' },
        { en: '"I\'m so sorry we disturbed you," said Nina.', zh: '「真的很抱歉，我們打擾到您了，」妮娜說。' },
        { en: 'Sam just smiled. "Take the legs off," he said, and went to get his tools.', zh: '山姆只是笑了笑。「把沙發腳拆下來，」他說完就回去拿工具。' }
      ] },
      { scene: '☕ 🛋️ 😄', lines: [
        { en: 'Without its legs, the sofa slid through the door in ten seconds.', zh: '拆掉沙發腳之後，沙發十秒鐘就滑進門了。' },
        { en: 'Sam was her first guest. All three spent a pleasant hour drinking tea on the sofa.', zh: '山姆成了她的第一位客人，三個人坐在沙發上喝茶，度過了愉快的一小時。' },
        { en: 'These days, she measures the door before she buys anything bigger than a chair.', zh: '現在只要是比椅子大的東西，她買之前都會先量門。' }
      ] }
    ],
    quiz: [
      { q: 'Why was nothing broken when Nina moved?', q_zh: '妮娜搬家時，為什麼一樣東西都沒破？', options: ['She had wrapped everything in winter clothes.', 'She had wrapped everything in old newspapers.', 'She had wrapped everything in bed sheets.'], answer: 0, explain_zh: '第一頁最後一句：她把每個杯子和盤子都用冬天的衣服包好，「所以」一個都沒破。她用的是冬天的衣服，不是報紙或床單。' },
      { q: 'Who helped Nina push and pull the sofa?', q_zh: '是誰和妮娜一起又推又拉地搬沙發？', options: ['Her sister', 'Her brother', 'Her father'], answer: 0, explain_zh: '第三頁第二句：妮娜和妹妹又推又拉，沙發卻一動也不動。故事裡沒有兄弟或爸爸來幫忙。' },
      { q: 'How did the sofa finally get into the apartment?', q_zh: '沙發最後是怎麼進到屋裡的？', options: ['They took its legs off.', 'They took the door off.', 'They turned it on its side.'], answer: 0, explain_zh: '第四頁山姆說「把沙發腳拆下來」，第五頁：拆掉腳之後，沙發十秒鐘就滑進門了。被拆下來的是沙發腳，不是門。' }
    ]
  },
  {
    id: 's12',
    level: 3,
    title: 'The Black Screen',
    title_zh: '黑掉的螢幕',
    cover: '📈',
    names: ['Leo'],
    gloss: { laptop: '筆記型電腦（筆電）', whiteboard: '白板', marker: '白板筆' },
    words: ['forecast', 'curve', 'rival', 'tension', 'vital'],
    pages: [
      { scene: '🏢 📊 😰', lines: [
        { en: 'On Friday, Leo had to explain the sales forecast for his company\'s new product.', zh: '星期五，里歐要說明公司新產品的銷售預測。' },
        { en: 'A rival company was launching a similar product soon, so this meeting was vital.', zh: '有一家競爭對手很快也要推出類似的產品，所以這場會議極其重要。' }
      ] },
      { scene: '💻 ⬛ 😱', lines: [
        { en: 'Ten managers were watching when his laptop screen suddenly went black.', zh: '十位主管正看著他，他的筆電螢幕卻突然黑掉了。' },
        { en: 'He pressed every key, but nothing happened, and the tension in the room grew.', zh: '他把每個鍵都按過了，還是沒反應，會議室裡的氣氛越來越緊張。' }
      ] },
      { scene: '🖊️ 📈 🗣️', lines: [
        { en: 'Leo took a deep breath, picked up a marker, and walked to the whiteboard.', zh: '里歐深吸一口氣，拿起白板筆，走到白板前。' },
        { en: 'He drew one simple curve by hand and explained every part of it from memory.', zh: '他徒手畫出一條簡單的曲線，憑記憶把每一段都講解了一遍。' },
        { en: '"Sales start slowly here," he said, "and then the curve climbs fast after summer."', zh: '「一開始在這裡，銷售會比較慢，」他說，「過了夏天，曲線就會快速往上爬。」' }
      ] },
      { scene: '🙋 💬 👍', lines: [
        { en: 'With no slides to look at, the managers listened closely and asked real questions.', zh: '沒有投影片可以看，主管們反而聽得很專心，還認真提出問題。' },
        { en: 'The tension was gone, and the meeting began to feel like a conversation.', zh: '緊張的氣氛消失了，會議開始變得像在聊天。' }
      ] },
      { scene: '👩‍💼 😄 ✅', lines: [
        { en: 'At the end, his boss said it was the clearest forecast she had ever seen.', zh: '結束時，他的老闆說，這是她看過最清楚的一份預測。' },
        { en: '"I doubt our rivals could explain theirs half as clearly," she said.', zh: '「我看我們的競爭對手，恐怕沒辦法把他們的預測講得有你一半清楚，」她說。' },
        { en: '"It seems your laptop isn\'t vital after all. Next time, leave it at home."', zh: '「看來你的筆電也不是不可或缺的嘛。下次就把它放在家裡吧。」' },
        { en: 'Leo still brings his laptop to every meeting, but now he always brings a marker too.', zh: '里歐現在開會還是會帶筆電，不過他也一定會帶一支白板筆。' }
      ] }
    ],
    quiz: [
      { q: 'Why was this meeting so important for the company?', q_zh: '這場會議對公司來說為什麼這麼重要？', options: ['A rival was launching a similar product soon.', 'Sales of the last product had been falling.', 'The managers were choosing which product to drop.'], answer: 0, explain_zh: '第一頁第二句：有一家競爭對手很快要推出類似的產品，「所以」這場會議極其重要。故事沒有說上一個產品賣得不好。' },
      { q: 'How many managers were watching when the screen went black?', q_zh: '螢幕黑掉的時候，有幾位主管正在看？', options: ['Ten', 'Twelve', 'Fifteen'], answer: 0, explain_zh: '第二頁第一句：十位主管正看著他，他的筆電螢幕卻突然黑掉了。故事裡沒有出現十二或十五。' },
      { q: 'What did Leo do first when his screen went black?', q_zh: '螢幕黑掉的時候，里歐最先做了什麼？', options: ['He pressed every key.', 'He turned it off and on.', 'He closed and opened it again.'], answer: 0, explain_zh: '第二頁第二句：他把每個鍵都按過了，還是沒反應；接著第三頁他才深吸一口氣、拿起白板筆。他沒有重開筆電，也沒有把它闔上再打開。' }
    ]
  },
  {
    id: 's13',
    level: 3,
    title: 'A Wet New Year',
    title_zh: '濕答答的新年',
    cover: '💦',
    names: ['Amy', 'Ken', 'Thailand', 'Thai', 'Bangkok'],
    gloss: { temple: '寺廟' },
    words: ['arrival', 'custom', 'grand', 'extraordinary', 'adapt'],
    pages: [
      { scene: '✈️ 🗓️ 👫', lines: [
        { en: 'Amy and Ken had planned every hour of their first trip to Thailand.', zh: '艾咪和肯把第一次泰國之旅的每個小時都計畫好了。' },
        { en: 'The morning after their arrival in Bangkok, they dressed up to visit a grand temple.', zh: '抵達曼谷的隔天早上，他們穿得漂漂亮亮，準備去參觀一座宏偉的寺廟。' }
      ] },
      { scene: '🚪 💦 😲', lines: [
        { en: 'They had just stepped outside the hotel when a boy poured cold water over Ken.', zh: '他們才剛踏出飯店，一個男孩就把冷水往肯身上倒。' },
        { en: 'Before Amy could say a word, a smiling grandmother shot her with a water gun.', zh: '艾咪還來不及開口，一位笑咪咪的老奶奶就拿水槍射了她。' }
      ] },
      { scene: '🧑‍💼 🎉 💡', lines: [
        { en: 'They ran back inside to change their clothes.', zh: '他們跑回飯店裡，想把濕衣服換掉。' },
        { en: 'The woman at the front desk explained that it was the Thai New Year.', zh: '櫃檯小姐解釋說，那天是泰國新年。' },
        { en: '"Throwing water is an old custom," she said. "It washes away last year\'s bad luck."', zh: '「潑水是古老的習俗，」她說，「可以把去年的壞運氣沖走。」' },
        { en: '"Nobody stays dry today, so you can hide in your room or adapt."', zh: '「今天沒有人能保持乾爽，所以你們要嘛躲在房間裡，要嘛就學著適應。」' }
      ] },
      { scene: '🔫 💦 😆', lines: [
        { en: 'They chose to adapt. They put their phones in plastic bags and bought two water guns.', zh: '他們選擇適應。他們把手機裝進塑膠袋，買了兩把水槍。' },
        { en: 'For the rest of the day, they had water fights in the streets with laughing strangers.', zh: '接下來一整天，他們在街上和笑個不停的陌生人打水仗。' }
      ] },
      { scene: '🙏 🌅 😊', lines: [
        { en: 'They did not see the grand temple until the next morning.', zh: '他們直到隔天早上才看到那座宏偉的寺廟。' },
        { en: 'It was beautiful, but it is not what they talk about at home.', zh: '寺廟很美，但他們回家後聊的不是它。' },
        { en: 'They talk about the extraordinary day when an old custom washed their plan away.', zh: '他們聊的是那不平凡的一天：一個古老的習俗把他們的計畫沖走了。' }
      ] }
    ],
    quiz: [
      { q: 'What happened to Ken when he stepped outside the hotel?', q_zh: '肯一踏出飯店，發生了什麼事？', options: ['A boy poured cold water over him.', 'A grandmother shot him with a water gun.', 'A young woman threw ice water at him.'], answer: 0, explain_zh: '第二頁第一句：一個男孩把冷水往肯身上倒。被老奶奶用水槍射的是艾咪，不是肯。' },
      { q: 'Why did Amy and Ken run back inside the hotel?', q_zh: '艾咪和肯為什麼跑回飯店裡？', options: ['To change their wet clothes', 'To ask what was happening', 'To hide from the water guns'], answer: 0, explain_zh: '第三頁第一句：他們跑回飯店裡，是想把濕衣服換掉；櫃檯小姐是看到他們才解釋那天是泰國新年。「躲在房間裡」只是她後來給的選項之一。' },
      { q: 'When did Amy and Ken finally see the grand temple?', q_zh: '艾咪和肯最後是什麼時候才看到那座宏偉的寺廟？', options: ['The morning after the water fights', 'The evening of the water fights', 'A week after the water fights'], answer: 0, explain_zh: '最後一頁第一句：他們直到「隔天早上」才看到那座寺廟，也就是打水仗那天的隔天早上。打水仗那天他們整天都在街上，並沒有去寺廟。' }
    ]
  },
  {
    id: 's14',
    level: 3,
    title: 'The Guitar and the Dog',
    title_zh: '吉他與狗',
    cover: '🎸',
    names: ['Tom', 'Joy'],
    gloss: {},
    words: ['musician', 'devote', 'tune', 'steady', 'gradually'],
    pages: [
      { scene: '🎸 👨 💭', lines: [
        { en: 'Tom was fifty years old, and he had always wanted to be a musician.', zh: '湯姆五十歲了，他一直很想當個音樂家。' },
        { en: 'So he bought a guitar and found a teacher named Joy.', zh: '於是他買了一把吉他，還找了一位叫喬伊的老師。' }
      ] },
      { scene: '😖 🎶 🐕', lines: [
        { en: 'He devoted thirty minutes to practice every evening after work.', zh: '他每天晚上下班後，都投入三十分鐘練習。' },
        { en: 'At first, the sounds were so terrible that his dog left the room.', zh: '一開始，琴聲難聽到連他的狗都離開房間。' }
      ] },
      { scene: '👩‍🏫 ⏱️ 👆', lines: [
        { en: '"You\'re playing too fast," Joy told him. "Slow down and keep a steady beat."', zh: '「你彈太快了，」喬伊告訴他，「放慢速度，保持穩定的節拍。」' },
        { en: 'So Tom played slowly and counted out loud, like a child learning numbers.', zh: '於是湯姆慢慢彈，還大聲數拍子，像個正在學數字的小孩。' }
      ] },
      { scene: '📅 🎵 🙂', lines: [
        { en: 'Gradually, his fingers stopped hurting, and the noise turned into music.', zh: '漸漸地，他的手指不再痛了，噪音也變成了音樂。' },
        { en: 'After six months of steady practice, he could play one simple tune without stopping.', zh: '經過六個月持續的練習，他已經能不間斷地彈完一首簡單的曲子。' }
      ] },
      { scene: '🎉 🎸 🐶', lines: [
        { en: 'He played that tune at a family party, and everyone sang along.', zh: '他在家庭聚會上彈了那首曲子，大家都跟著唱。' },
        { en: 'Tom knows he is no great musician, but he still devotes every evening to his guitar.', zh: '湯姆知道自己不是什麼了不起的音樂家，但他還是把每個晚上都投入在吉他上。' },
        { en: 'And the dog has gradually changed its mind. These days, it stays in the room.', zh: '而那隻狗也漸漸改變了想法。現在，牠會留在房間裡。' }
      ] }
    ],
    quiz: [
      { q: 'Why did Tom buy a guitar?', q_zh: '湯姆為什麼買吉他？', options: ['He had always wanted to be a musician.', 'He had been given lessons as a present.', 'He had been told to try something new.'], answer: 0, explain_zh: '第一頁：湯姆一直很想當個音樂家，「於是」買了一把吉他，還找了老師。故事沒有說有人送他吉他課，也沒有人叫他培養新興趣。' },
      { q: 'How long did Tom practice before he could play a whole tune?', q_zh: '湯姆練了多久，才能把一首曲子完整彈完？', options: ['For six months', 'For nine months', 'For a year'], answer: 0, explain_zh: '第四頁第二句：經過六個月持續的練習，他已經能不間斷地彈完一首簡單的曲子。故事裡沒有說九個月或一年。' },
      { q: 'Where did Tom play his tune for other people?', q_zh: '湯姆是在哪裡彈那首曲子給別人聽的？', options: ['At a family party', 'At a friend\'s wedding', 'At his teacher\'s school'], answer: 0, explain_zh: '第五頁第一句：他在家庭聚會上彈了那首曲子，大家都跟著唱。故事裡沒有婚禮，也沒有提到老師的學校。' }
    ]
  },
  {
    id: 's15',
    level: 2,
    title: 'The Friday Experiment',
    title_zh: '星期五的實驗',
    cover: '💡',
    names: ['Lisa', 'David', 'Mark'],
    gloss: {},
    words: ['announce', 'concept', 'contribute', 'experiment', 'effective'],
    pages: [
      { scene: '🏢 👩‍💼 📣', lines: [
        { en: 'At the Monday meeting, Lisa announced that she had a new idea.', zh: '星期一的會議上，麗莎宣布她有一個新點子。' },
        { en: '"Most of our meetings aren\'t very effective," she said.', zh: '「我們大部分的會議都沒什麼效果，」她說。' },
        { en: '"So the concept is simple. No meetings on Fridays."', zh: '「所以我的概念很簡單：星期五不開會。」' }
      ] },
      { scene: '🧑‍💼 🙅 🤫', lines: [
        { en: 'Her manager, David, shook his head right away.', zh: '她的經理大衛馬上搖頭。' },
        { en: '"We need meetings. That\'s how everyone contributes ideas," he said.', zh: '「我們需要開會，大家就是靠開會貢獻點子的，」他說。' },
        { en: 'The room went quiet, and Lisa\'s idea was nearly dead.', zh: '會議室安靜了下來，麗莎的點子差點就這樣沒了。' }
      ] },
      { scene: '🙋 🧪 🗓️', lines: [
        { en: 'Then Mark spoke up. He almost never contributed anything in meetings.', zh: '這時馬克開口了。他開會時幾乎從來沒有貢獻過什麼意見。' },
        { en: '"Let\'s run an experiment for one month," he said. "Then we decide."', zh: '「我們先做一個月的實驗，」他說，「然後再決定。」' },
        { en: 'David thought for a moment. "Fine. One month," he said.', zh: '大衛想了一下。「好吧，就一個月，」他說。' }
      ] },
      { scene: '💻 ⚡ ✅', lines: [
        { en: 'During the experiment, Fridays were quiet, and people finished their work faster.', zh: '實驗期間，星期五很安靜，大家也更快把工作做完。' },
        { en: 'Even David had to agree that the concept was effective.', zh: '連大衛都不得不同意，這個概念很有效。' }
      ] },
      { scene: '📢 😄 🚫', lines: [
        { en: 'Soon the whole company adopted it, and David announced the new rule himself.', zh: '不久整間公司都採用了這個做法，大衛還親自宣布這項新規定。' },
        { en: 'Now he gets angry if anyone asks him for a meeting on a Friday.', zh: '現在要是有人想在星期五找他開會，他還會生氣呢。' }
      ] }
    ],
    quiz: [
      { q: 'What reason did Lisa give for her idea?', q_zh: '麗莎提出這個點子時，說的理由是什麼？', options: ['Most of their meetings were not very useful.', 'Most of the team was tired by Friday.', 'Most of the team worked at home on Fridays.'], answer: 0, explain_zh: '第一頁第二句麗莎說：「我們大部分的會議都沒什麼效果（not very effective）。」她沒有說大家星期五很累，或星期五在家工作。' },
      { q: 'What did David do right after Lisa shared her idea?', q_zh: '麗莎說出點子之後，大衛馬上做了什麼？', options: ['He shook his head.', 'He laughed at her.', 'He looked at the clock.'], answer: 0, explain_zh: '第二頁第一句：她的經理大衛馬上搖頭，說大家就是靠開會貢獻點子的。他沒有笑，也沒有看時鐘。' },
      { q: 'What does the story say about Mark in meetings?', q_zh: '故事怎麼形容馬克開會時的樣子？', options: ['He almost never contributed anything.', 'He almost always agreed with David.', 'He almost always arrived late.'], answer: 0, explain_zh: '第三頁：馬克開會時幾乎從來沒有貢獻過什麼意見，這次卻開口提議做一個月的實驗。故事沒有說他總是附和大衛，或常常遲到。' }
    ]
  },
  {
    id: 's16',
    level: 2,
    title: 'The Very Small Chair',
    title_zh: '好小的椅子',
    cover: '🪑',
    names: ['Leo'],
    gloss: {},
    words: ['chair', 'deliver', 'examine', 'reality', 'correct'],
    pages: [
      { scene: '💻 🪑 🛒', lines: [
        { en: 'Leo\'s back hurt, so he ordered a new office chair online.', zh: '里歐的背很痛，所以他上網訂了一張新的辦公椅。' },
        { en: 'The chair in the picture looked great, and the price was very low.', zh: '照片裡的椅子看起來很棒，價格也非常低。' }
      ] },
      { scene: '🚚 📦 🤨', lines: [
        { en: 'Three days later, a box was delivered to his door.', zh: '三天後，一個箱子送到了他家門口。' },
        { en: 'It was strange. The box was no bigger than a shoe box.', zh: '奇怪的是，那個箱子只有鞋盒那麼大。' }
      ] },
      { scene: '🔍 🪑 🤏', lines: [
        { en: 'Leo opened it and examined what was inside.', zh: '里歐打開箱子，仔細檢查裡面的東西。' },
        { en: 'It was the chair from the picture, but it was the size of his hand.', zh: '是照片上那張椅子沒錯，但只有他的手掌那麼大。' },
        { en: 'He checked the page again. In very small letters, it said, "Toy chair."', zh: '他回頭再看了一次網頁，上面用很小的字寫著：「玩具椅」。' },
        { en: 'Now he understood. In reality, the very low price was for a toy.', zh: '現在他懂了。實際上，那麼低的價錢賣的只是一個玩具。' }
      ] },
      { scene: '🖱️ 📏 ✅', lines: [
        { en: 'Leo laughed at himself and ordered again from another store.', zh: '里歐笑自己太傻，又到另一家店重新訂了一次。' },
        { en: 'This time, he examined every word to be sure the size was correct.', zh: '這一次，他仔細檢查每一個字，確定尺寸是正確的。' },
        { en: 'A week later, the correct chair was delivered, and his back felt better.', zh: '一個星期後，尺寸正確的椅子送來了，他的背也舒服多了。' }
      ] },
      { scene: '🪑 🖥️ 😄', lines: [
        { en: 'The toy chair still sits on his desk.', zh: '那張玩具椅現在還放在他的書桌上。' },
        { en: 'It reminds him to always read the small print.', zh: '它提醒他：小字一定要看。' }
      ] }
    ],
    quiz: [
      { q: 'How long after Leo ordered did the first box arrive?', q_zh: '里歐下訂之後，第一個箱子過了多久送到？', options: ['Three days', 'Five days', 'Seven days'], answer: 0, explain_zh: '第二頁第一句：三天後，一個箱子送到了他家門口。「一個星期後」是第四頁重新訂購之後，正確的椅子送來的時間。' },
      { q: 'What was different about the way Leo ordered the second time?', q_zh: '里歐第二次下訂的時候，做法有什麼不一樣？', options: ['He read every word carefully.', 'He measured his desk carefully.', 'He compared every price carefully.'], answer: 0, explain_zh: '第四頁第二句：這一次，他仔細檢查每一個字（examined every word），確定尺寸是正確的。故事沒有說他量了書桌，也沒有說他一一比較價錢。' },
      { q: 'Why does Leo keep the toy chair on his desk?', q_zh: '里歐為什麼一直把玩具椅放在書桌上？', options: ['It reminds him to read the small print.', 'It reminds him to check the size twice.', 'It reminds him to avoid very low prices.'], answer: 0, explain_zh: '第五頁：玩具椅還放在書桌上，提醒他小字一定要看。故事說的是「看小字」，不是量兩次尺寸，也不是別買便宜貨。' }
    ]
  },
  {
    id: 's17',
    level: 2,
    title: 'The Short Way',
    title_zh: '抄近路',
    cover: '🚴',
    names: ['Ben', 'Mia'],
    gloss: { cow: '牛、乳牛', truck: '貨車、卡車' },
    words: ['rural', 'map', 'approximately', 'struggle', 'encounter'],
    pages: [
      { scene: '🚴 🗺️ 🌄', lines: [
        { en: 'On Saturday, Ben and Mia went for a bike ride in a rural area.', zh: '星期六，班和米亞到鄉下騎腳踏車。' },
        { en: 'They wanted to have lunch in a small village by a lake.', zh: '他們打算到湖邊的一個小村子吃午餐。' },
        { en: '"This road is the short way," Ben said, looking at his map.', zh: '「走這條路比較近，」班看著地圖說。' },
        { en: '"It takes approximately one hour."', zh: '「大約一個小時就到了。」' }
      ] },
      { scene: '⛰️ 🚴 😓', lines: [
        { en: 'But the map did not show the hills.', zh: '可是地圖上看不出有山坡。' },
        { en: 'The road went up and up, and soon they were both struggling.', zh: '路一直往上，沒多久兩個人都騎得很吃力。' }
      ] },
      { scene: '🚧 🐄 👀', lines: [
        { en: 'They struggled on for approximately two hours and then encountered a bigger problem.', zh: '他們又吃力地騎了大約兩個小時，接著遇到了更大的問題。' },
        { en: 'The road ended at a farm, and twenty cows were looking at them.', zh: '路到一座農場就沒了，二十頭牛正盯著他們看。' }
      ] },
      { scene: '👨‍🌾 🛻 🚲', lines: [
        { en: 'A farmer came out and laughed. "You\'re not the first," he said.', zh: '一位農夫走出來，笑著說：「你們不是第一個。」' },
        { en: '"Rural roads always look short on a map."', zh: '「鄉下的路在地圖上看起來總是很短。」' },
        { en: 'He put their bikes in his truck and drove them to the village.', zh: '他把兩人的腳踏車放上他的貨車，載他們到村子裡。' }
      ] },
      { scene: '🍽️ 🕒 😄', lines: [
        { en: 'They had lunch at three in the afternoon, and it tasted wonderful.', zh: '他們下午三點才吃到午餐，吃起來格外美味。' },
        { en: '"Next time," Mia said, "I hold the map."', zh: '「下次，」米亞說，「地圖給我拿。」' }
      ] }
    ],
    quiz: [
      { q: 'How long did Ben say the short way would take?', q_zh: '班說抄近路大約要多久？', options: ['About one hour', 'About half an hour', 'About twenty minutes'], answer: 0, explain_zh: '第一頁最後一句：班看著地圖說「大約一個小時就到了」。故事裡沒有說半小時或二十分鐘。' },
      { q: 'Why could Ben and Mia not ride any farther?', q_zh: '班和米亞為什麼沒辦法再往前騎？', options: ['The road ended at a farm.', 'The road ended at a river.', 'The road ended in a forest.'], answer: 0, explain_zh: '第三頁第二句：路到一座農場就沒了，二十頭牛正盯著他們看。故事裡有湖，但路並不是斷在水邊。' },
      { q: 'When did Ben and Mia finally have lunch?', q_zh: '班和米亞最後是幾點才吃到午餐？', options: ['At three in the afternoon', 'At two in the afternoon', 'At one in the afternoon'], answer: 0, explain_zh: '第五頁第一句：他們下午三點才吃到午餐，吃起來格外美味。「一個小時」和「兩個小時」是前面騎車花的時間，不是吃午餐的時間。' }
    ]
  },
  {
    id: 's18',
    level: 2,
    title: 'The Noise at Eleven',
    title_zh: '十一點的噪音',
    cover: '🔊',
    names: ['Amy', 'Paul'],
    gloss: {},
    words: ['extremely', 'expression', 'admit', 'reasonable', 'settle'],
    pages: [
      { scene: '🌙 🛏️ 🔊', lines: [
        { en: 'Amy lived on the second floor of an old building.', zh: '艾咪住在一棟舊大樓的二樓。' },
        { en: 'Every night at eleven, a strange noise came from the floor above.', zh: '每天晚上十一點，樓上都會傳來奇怪的聲音。' },
        { en: 'It sounded like someone was jumping, and it went on for an hour.', zh: '聽起來像有人在跳，而且一跳就是一個小時。' }
      ] },
      { scene: '😠 🚪 ✊', lines: [
        { en: 'After a week of this, Amy was extremely tired and a little angry.', zh: '這樣過了一個星期，艾咪非常累，也有點生氣。' },
        { en: 'She decided to settle the matter, so she went up and knocked on the door.', zh: '她決定把這件事解決掉，於是上樓敲了敲門。' }
      ] },
      { scene: '😟 🕺 💒', lines: [
        { en: 'Her neighbor Paul opened it with a worried expression on his face.', zh: '她的鄰居保羅開了門，臉上帶著擔心的表情。' },
        { en: '"Is it the noise? I\'m so sorry," Paul said. "I have to admit something."', zh: '「是因為噪音嗎？真的很抱歉，」保羅說，「我得承認一件事。」' },
        { en: '"I\'m learning to dance for my daughter\'s wedding, and I\'m extremely bad at it."', zh: '「我為了女兒的婚禮在學跳舞，可是我跳得非常差。」' }
      ] },
      { scene: '😄 🤝 🕘', lines: [
        { en: 'Amy\'s expression changed, and she started to laugh.', zh: '艾咪的表情變了，接著笑了出來。' },
        { en: '"Could you practice before nine?" she asked. "That\'s reasonable," Paul said.', zh: '「你可以在九點以前練習嗎？」她問。「這很合理，」保羅說。' },
        { en: 'Like reasonable neighbors, they settled it in two minutes.', zh: '兩個人都通情達理，兩分鐘就把事情解決了。' }
      ] },
      { scene: '💃 🕺 🎶', lines: [
        { en: 'Then Amy admitted something too. She was a dance teacher.', zh: '接著艾咪也承認了一件事：她是舞蹈老師。' },
        { en: 'Now the noise comes every Tuesday at seven, and Amy helps make it.', zh: '現在每個星期二晚上七點還是會有那個聲音，只是艾咪也有份。' }
      ] }
    ],
    quiz: [
      { q: 'How long did Amy wait before she went up to Paul\'s door?', q_zh: '艾咪忍了多久，才上樓去敲門？', options: ['For a week', 'For two weeks', 'For a month'], answer: 0, explain_zh: '第二頁第一句：這樣過了一個星期，艾咪非常累，也有點生氣，於是上樓敲門。故事裡沒有說兩個星期或一個月。' },
      { q: 'Why did Amy start to laugh at Paul\'s door?', q_zh: '艾咪在保羅門口為什麼笑了出來？', options: ['Paul admitted he was terrible at dancing.', 'Paul showed her a few dance steps.', 'Paul asked her to dance with him.'], answer: 0, explain_zh: '第三、四頁：保羅承認他為了女兒的婚禮在學跳舞，而且跳得非常差，艾咪聽了表情一變，笑了出來。他並沒有當場跳給她看。' },
      { q: 'When does the noise come now?', q_zh: '現在那個聲音什麼時候出現？', options: ['Every Tuesday at seven', 'Every Thursday at six', 'Every Saturday at five'], answer: 0, explain_zh: '最後一句：現在聲音改在每個星期二晚上七點出現，而且艾咪也有份。是星期二，不是星期四或星期六。' }
    ]
  },
  {
    id: 's19',
    level: 2,
    title: 'Too Slow in Bangkok',
    title_zh: '曼谷大塞車',
    cover: '🚕',
    names: ['Ken', 'Bangkok', 'English'],
    gloss: { metro: '捷運、地鐵' },
    words: ['taxi', 'slow', 'alternative', 'otherwise', 'complex'],
    pages: [
      { scene: '🏨 🚕 🕑', lines: [
        { en: 'Ken was in Bangkok for work, and he had a meeting at two.', zh: '肯到曼谷出差，下午兩點有一場會議。' },
        { en: 'The metro looked too complex for a visitor, so he took a taxi.', zh: '捷運對外地人來說看起來太複雜，所以他搭了計程車。' }
      ] },
      { scene: '🚗 🚗 🐢', lines: [
        { en: 'But the traffic was very slow that day.', zh: '可是那天路上的車走得非常慢。' },
        { en: 'In twenty minutes, the taxi passed only three buildings.', zh: '二十分鐘過去，計程車只經過了三棟大樓。' },
        { en: 'People walking on the street were faster.', zh: '路上走路的人都比他們快。' }
      ] },
      { scene: '👨‍✈️ 👉 🚇', lines: [
        { en: 'The driver turned around. "This is too slow. You need an alternative," he said.', zh: '司機轉過頭來說：「這樣太慢了，你需要一個替代方案。」' },
        { en: '"Take the metro from here. Otherwise, you\'re going to be very late."', zh: '「從這裡去搭捷運吧，不然你會遲到很久。」' }
      ] },
      { scene: '🚇 🏃 ✅', lines: [
        { en: 'Ken paid him and ran down into the station.', zh: '肯付了車錢，跑進捷運站。' },
        { en: 'It was not complex at all. Every sign was in English too.', zh: '其實一點也不複雜，每個標示也都有英文。' },
        { en: 'Four stops later, he walked into the meeting room five minutes early.', zh: '四站之後，他提早五分鐘走進了會議室。' }
      ] },
      { scene: '📱 😄 🚕', lines: [
        { en: 'But his customer was not there. Then Ken\'s phone rang.', zh: '可是他的客戶還沒到。這時肯的手機響了。' },
        { en: '"I\'m so sorry. I\'m going to be late," the customer said. "I\'m in a taxi."', zh: '「真的很抱歉，我會晚一點到，」客戶說，「我在計程車上。」' },
        { en: 'Ken smiled. "I know a good alternative," he said.', zh: '肯笑了。「我知道一個不錯的替代方案，」他說。' }
      ] }
    ],
    quiz: [
      { q: 'Why did Ken choose a taxi when he left for the meeting?', q_zh: '肯出發去開會時，為什麼選擇搭計程車？', options: ['The metro looked too hard to use.', 'A taxi looked like the fastest way.', 'A taxi was waiting outside his hotel.'], answer: 0, explain_zh: '第一頁第二句：捷運對外地人來說看起來太複雜，「所以」他搭了計程車。故事沒有說他覺得計程車比較快；結果計程車反而最慢。' },
      { q: 'What did the taxi pass in twenty minutes?', q_zh: '二十分鐘裡，計程車經過了什麼？', options: ['Only three buildings', 'Only two traffic lights', 'Only one bus stop'], answer: 0, explain_zh: '第二頁第二句：二十分鐘過去，計程車只經過了三棟大樓，連路上走路的人都比較快。故事裡沒有提到紅綠燈或公車站。' },
      { q: 'What did Ken find when he reached the meeting room?', q_zh: '肯走進會議室的時候，情況是怎樣？', options: ['He was early, but his customer was not there.', 'He was late, and his customer was already waiting.', 'He was late, and so was his customer.'], answer: 0, explain_zh: '第四頁最後一句：肯提早五分鐘走進會議室；第五頁：客戶還沒到，還打電話說會遲到。遲到的是客戶，不是肯。' }
    ]
  },
  {
    id: 's20',
    level: 2,
    title: 'The Only Suit in the Office',
    title_zh: '辦公室裡唯一的西裝',
    cover: '👔',
    names: ['Jay', 'Helen'],
    gloss: {},
    words: ['suit', 'appropriate', 'introduction', 'executive', 'responsible'],
    pages: [
      { scene: '👔 🪞 🌅', lines: [
        { en: 'It was Jay\'s first day at a new company.', zh: '這天是傑到新公司上班的第一天。' },
        { en: 'He wanted to wear something appropriate, so he chose his best suit.', zh: '他想穿得合適一點，所以挑了他最好的一套西裝。' }
      ] },
      { scene: '🏢 👕 😳', lines: [
        { en: 'But in the office, nobody else was wearing a suit.', zh: '可是辦公室裡沒有別人穿西裝。' },
        { en: 'Everyone else was in a T-shirt, and a few people smiled at him.', zh: '其他人都穿著 T 恤，還有幾個人對他笑了笑。' }
      ] },
      { scene: '☕ 👩 🤝', lines: [
        { en: 'In the kitchen, a woman in an old T-shirt gave him a cup of coffee.', zh: '在茶水間，一位穿著舊 T 恤的女士遞給他一杯咖啡。' },
        { en: 'Jay tasted it. "This is terrible," he said. "Who\'s responsible for this?"', zh: '傑喝了一口。「好難喝，」他說，「這是誰負責的？」' },
        { en: '"I am," the woman said, laughing. To Jay, she did not look like an executive.', zh: '「是我，」那位女士笑著說。在傑看來，她一點也不像高階主管。' }
      ] },
      { scene: '👥 🖼️ 😲', lines: [
        { en: 'At ten, the new staff got a short introduction to the company.', zh: '十點，新進員工聽了一段簡短的公司介紹。' },
        { en: 'The first picture showed Helen, the chief executive, in the same old T-shirt.', zh: '第一張照片就是執行長海倫，身上穿著同一件舊 T 恤。' },
        { en: 'Jay\'s face turned red. He had just told his new boss that her coffee was terrible.', zh: '傑的臉紅了。他剛剛才對新老闆說她的咖啡很難喝。' }
      ] },
      { scene: '😅 👕 👔', lines: [
        { en: 'After the introduction, Helen told him, "Nice suit, but a T-shirt is appropriate here."', zh: '介紹結束後，海倫對他說：「西裝很好看，不過在這裡穿 T 恤才合適。」' },
        { en: 'The next day, Jay wore a T-shirt and made the coffee himself.', zh: '隔天，傑穿了 T 恤，還自己動手煮了咖啡。' },
        { en: 'Helen walked in wearing a suit and tasted it. "Who\'s responsible for this?" she asked, smiling.', zh: '海倫穿著西裝走進來，喝了一口。「這是誰負責的？」她笑著問。' }
      ] }
    ],
    quiz: [
      { q: 'How did Jay learn that the woman from the kitchen ran the company?', q_zh: '傑是怎麼知道茶水間那位女士就是公司負責人的？', options: ['He saw a picture of her.', 'He saw her name on a door.', 'He saw her stand up to speak.'], answer: 0, explain_zh: '第四頁：公司介紹的第一張照片就是執行長海倫，身上穿著同一件舊 T 恤，傑一看就認出來了。她並沒有站起來說話。' },
      { q: 'Why did Jay\'s face turn red?', q_zh: '傑為什麼臉紅？', options: ['He had told his new boss her coffee was terrible.', 'He had told his new boss her T-shirt was old.', 'He had told his new boss to wear a suit.'], answer: 0, explain_zh: '第三頁他對茶水間的女士說咖啡很難喝，第四頁看到照片才發現她就是執行長，臉就紅了。他批評的是咖啡，不是她的 T 恤。' },
      { q: 'What question did Helen ask the next day?', q_zh: '隔天海倫問了什麼問題？', options: ['"Who\'s responsible for this?"', '"Who\'s wearing the suit now?"', '"Who\'s making the coffee today?"'], answer: 0, explain_zh: '最後一句：海倫喝了一口傑煮的咖啡，問「這是誰負責的？」——正是傑前一天問她的那句話。她問的不是西裝，也不是今天誰煮咖啡。' }
    ]
  },
  {
    id: 's21',
    level: 2,
    title: 'Dinner for Tom\'s Parents',
    title_zh: '請湯姆的爸媽吃晚餐',
    cover: '🍽️',
    names: ['Sara', 'Tom'],
    gloss: {},
    words: ['expert', 'critical', 'absolutely', 'truth', 'reveal'],
    pages: [
      { scene: '👩‍🍳 📺 🐟', lines: [
        { en: 'Sara invited Tom\'s parents to dinner on Sunday.', zh: '莎拉邀請湯姆的爸媽星期天來家裡吃晚餐。' },
        { en: 'She found a video by a cooking expert and chose his famous fish dish.', zh: '她找到一位料理專家的影片，選了他最有名的一道魚料理。' },
        { en: '"The last two minutes are critical," the expert said. "Don\'t walk away."', zh: '「最後兩分鐘是關鍵，」專家說，「千萬不要走開。」' }
      ] },
      { scene: '🔥 🐟 😱', lines: [
        { en: 'But in those critical two minutes, Tom\'s mother called to ask what time to come.', zh: '可是就在那關鍵的兩分鐘，湯姆的媽媽打電話來問該幾點到。' },
        { en: 'When Sara came back, the fish was black, and the kitchen was full of smoke.', zh: '莎拉回來的時候，魚已經焦黑，廚房裡都是煙。' },
        { en: 'Her guests were coming in one hour, and there was no more fish.', zh: '客人再一個小時就要到了，魚也沒有了。' }
      ] },
      { scene: '📞 🥡 🍽️', lines: [
        { en: 'So she called the restaurant down the street and ordered dinner for four.', zh: '於是她打電話給街上那間餐廳，訂了四人份的晚餐。' },
        { en: 'She laid the food out on her best plates and hid the boxes.', zh: '她把菜擺在自己最好的盤子上，再把餐盒藏起來。' }
      ] },
      { scene: '👵 😋 ❓', lines: [
        { en: '"This is absolutely wonderful!" Tom\'s mother said. "How did you make it?"', zh: '「這真的太好吃了！」湯姆的媽媽說，「妳是怎麼做的？」' },
        { en: 'Sara put down her glass. It was time to reveal the truth.', zh: '莎拉放下杯子。是時候說出真相了。' },
        { en: '"The truth is, I burned the fish. This is from the restaurant down the street."', zh: '「真相是，我把魚煮焦了，這些是街上那間餐廳做的。」' }
      ] },
      { scene: '😂 🤫 🥡', lines: [
        { en: 'Everyone laughed. Then Tom\'s mother revealed a secret of her own.', zh: '大家都笑了。接著湯姆的媽媽也透露了一個自己的祕密。' },
        { en: '"I absolutely hate cooking," she said. "I order from that restaurant every week!"', zh: '「我最討厭煮飯了，」她說，「我每個星期都跟那間餐廳訂餐！」' }
      ] }
    ],
    quiz: [
      { q: 'Why did the fish burn?', q_zh: '魚為什麼會燒焦？', options: ['Sara left it to answer the phone.', 'Sara left it to answer the door.', 'Sara left it to watch the video.'], answer: 0, explain_zh: '第二頁：就在關鍵的兩分鐘，湯姆的媽媽打電話來，莎拉走開去接，回來時魚已經焦黑。她接的是電話，不是去開門；影片也是事前看的。' },
      { q: 'How long did Sara have before her guests arrived?', q_zh: '客人到之前，莎拉還剩多少時間？', options: ['One hour', 'Forty minutes', 'Half an hour'], answer: 0, explain_zh: '第二頁第三句：客人再一個小時就要到了，魚也沒有了。她還有整整一個小時，不是半小時或四十分鐘。' },
      { q: 'At the end, how often does Tom\'s mother say she orders from that restaurant?', q_zh: '故事最後，湯姆的媽媽說她多常跟那間餐廳訂餐？', options: ['Every week', 'Every day', 'Every month'], answer: 0, explain_zh: '最後一句她說：「我最討厭煮飯了，我每個星期都跟那間餐廳訂餐！」是每個星期，不是每天，也不是一個月一次。' }
    ]
  },
  {
    id: 's22',
    level: 2,
    title: 'The Wallet in the Mail',
    title_zh: '寄回來的皮夾',
    cover: '👛',
    names: ['Nina', 'Joy'],
    gloss: { wallet: '皮夾、錢包', cancel: '取消、停用', chocolate: '巧克力' },
    words: ['eventually', 'decade', 'content', 'fully', 'appreciate'],
    pages: [
      { scene: '👛 ❓ 😰', lines: [
        { en: 'On Friday night, Nina got home and could not find her wallet.', zh: '星期五晚上，妮娜回到家，卻找不到她的皮夾。' },
        { en: 'She looked in every pocket, in her bag, and under the car seat.', zh: '她找遍了每個口袋、包包，還有車子的座位底下。' },
        { en: 'Eventually, she gave up and called the bank to cancel her cards.', zh: '最後她放棄了，打電話請銀行把卡片停用。' }
      ] },
      { scene: '😢 👛 🕰️', lines: [
        { en: 'She was sad. She had carried that wallet for more than a decade.', zh: '她很難過。那個皮夾她已經用了十多年。' }
      ] },
      { scene: '📦 📬 😮', lines: [
        { en: 'On Tuesday, a small box arrived in the mail.', zh: '星期二，她收到一個寄來的小盒子。' },
        { en: 'Inside was her wallet! Nina checked the contents right away.', zh: '裡面是她的皮夾！妮娜馬上檢查皮夾裡面的東西。' },
        { en: 'She fully expected the cash to be gone, but everything was still there.', zh: '她原本認定現金一定不見了，結果東西全都還在。' }
      ] },
      { scene: '📝 👧 🌳', lines: [
        { en: 'There was a note too. "I found this in the park."', zh: '盒子裡還有一張紙條：「我在公園撿到這個。」' },
        { en: '"I counted the money, and it\'s all there. From Joy, age nine."', zh: '「我數過錢了，一塊都沒少。喬伊，九歲。」' }
      ] },
      { scene: '🍫 💌 😄', lines: [
        { en: 'Nina sent her a box of chocolates. "I really appreciate what you did," she wrote.', zh: '妮娜寄了一盒巧克力給她，還寫道：「真的很感謝妳做的這件事。」' },
        { en: 'A week later, Joy wrote back.', zh: '一個星期後，喬伊回信了。' },
        { en: '"I really appreciate the chocolates. But your wallet is very old. Please buy a new one."', zh: '「真的很感謝妳的巧克力。可是妳的皮夾很舊了，請買一個新的。」' },
        { en: 'So Nina eventually did, and she fully expects it to last another decade.', zh: '妮娜最後真的買了，而且她深信，這個新的還能再用十年。' }
      ] }
    ],
    quiz: [
      { q: 'Why was losing this wallet so sad for Nina?', q_zh: '弄丟這個皮夾，為什麼讓妮娜這麼難過？', options: ['She had used it for more than ten years.', 'She had gotten it from her mother last year.', 'She had bought it on a trip last month.'], answer: 0, explain_zh: '第二頁：她很難過，因為那個皮夾她已經用了十多年（more than a decade）。它不是去年才收到的禮物，也不是上個月才買的。' },
      { q: 'How many days was the wallet missing before it came back?', q_zh: '皮夾不見之後，過了幾天才回到妮娜手上？', options: ['Four days', 'Seven days', 'Ten days'], answer: 0, explain_zh: '第一頁：星期五晚上發現皮夾不見；第三頁：星期二小盒子寄到。星期六、日、一、二，過了四天。「一個星期」是後來喬伊回信的時間。' },
      { q: 'Where did Joy find the wallet?', q_zh: '喬伊是在哪裡撿到皮夾的？', options: ['In the park', 'On the bus', 'At the bank'], answer: 0, explain_zh: '第四頁的紙條寫著：「我在公園撿到這個。」銀行只是妮娜打電話去停卡的地方。' }
    ]
  },
  {
    id: 's23',
    level: 1,
    title: 'Twenty Pages, Five Minutes',
    title_zh: '二十頁，五分鐘',
    cover: '📊',
    names: ['Grace', 'Paul'],
    gloss: {},
    words: ['develop', 'figure', 'reason', 'certainly', 'consider'],
    pages: [
      { scene: '🏢 📅 👩‍💼', lines: [
        { en: 'It is Monday, and Grace has a big meeting at work.', zh: '星期一，葛瑞絲在公司有一場重要的會議。' },
        { en: 'She has a new plan for the store. It took two months to develop.', zh: '她替店裡想了一套新計畫，花了兩個月才擬定出來。' },
        { en: 'The plan is twenty pages long and full of sales figures.', zh: '計畫書有二十頁，裡面滿滿都是銷售數字。' }
      ] },
      { scene: '⏰ 👨‍💼 ✋', lines: [
        { en: 'Paul, the manager, looks at the clock. "Sorry, Grace," he says.', zh: '經理保羅看了看時鐘。「抱歉，葛瑞絲，」他說。' },
        { en: '"We only have five minutes. Just give us the main idea."', zh: '「我們只剩五分鐘，妳講重點就好。」' }
      ] },
      { scene: '📄 👩‍💼 💡', lines: [
        { en: 'Grace puts down her twenty pages. "Certainly," she says.', zh: '葛瑞絲放下那二十頁。「當然可以，」她說。' },
        { en: '"Let\'s open the store at ten, not at eight. The reason is simple."', zh: '「我們改成十點開店，不要八點。理由很簡單。」' },
        { en: '"Look at the figures. Almost no one comes in before ten."', zh: '「看看這些數字，十點以前幾乎沒有人進來。」' }
      ] },
      { scene: '📊 🤔 👍', lines: [
        { en: 'Paul considers the idea for a moment.', zh: '保羅把這個想法考慮了一會兒。' },
        { en: '"Good idea, good reason," he says. "We can certainly try it."', zh: '「想法好，理由也好，」他說，「我們當然可以試試看。」' }
      ] },
      { scene: '😴 😄 📝', lines: [
        { en: 'The team is happy. Now everyone can sleep two more hours.', zh: '整個團隊都很開心，這下大家可以多睡兩個小時了。' },
        { en: '"And Grace," Paul says, "next time, please consider a shorter plan!"', zh: '「還有，葛瑞絲，」保羅說，「下次請考慮寫短一點的計畫！」' },
        { en: 'Grace laughs. Two months to develop, and one minute to explain!', zh: '葛瑞絲笑了。花了兩個月才擬定出來，一分鐘就講完了！' }
      ] }
    ],
    quiz: [
      { q: 'How long did it take Grace to develop her plan?', q_zh: '葛瑞絲花了多久才把計畫擬定出來？', options: ['Two months', 'Three months', 'Four months'], answer: 0, explain_zh: '第一頁：她替店裡想了一套新計畫，花了兩個月才擬定出來。故事裡沒有出現三個月或四個月。' },
      { q: 'What reason does Grace give for her idea?', q_zh: '葛瑞絲為她的想法提出了什麼理由？', options: ['Almost no one comes in before ten.', 'Almost no one comes in before eleven.', 'Almost no one comes in before twelve.'], answer: 0, explain_zh: '第三頁最後一句：「看看這些數字，十點以前幾乎沒有人進來。」所以她提議改成十點開店，不是十一點或十二點。' },
      { q: 'How much longer can everyone sleep under the new plan?', q_zh: '照新計畫，大家可以多睡多久？', options: ['Two more hours', 'Three more hours', 'Four more hours'], answer: 0, explain_zh: '第三頁：店從八點改成十點開；第五頁：這下大家可以多睡兩個小時了。十點減八點，正好兩個小時。' }
    ]
  },
  {
    id: 's24',
    level: 1,
    title: 'Grandma, It\'s Me!',
    title_zh: '奶奶，是我啦！',
    cover: '🧔',
    names: ['Leo'],
    gloss: { grandma: '奶奶、外婆', beard: '鬍子' },
    words: ['approach', 'wonder', 'recently', 'recognize', 'present'],
    pages: [
      { scene: '🚆 🎁 🧑', lines: [
        { en: 'Leo\'s grandma lives far away, in a small town.', zh: '里歐的奶奶住在很遠的一個小鎮上。' },
        { en: 'His last visit was nearly a year ago.', zh: '他上次去看她，已經是快一年前的事了。' },
        { en: 'Today he takes the train to see her and brings a present.', zh: '今天他搭火車去看她，還帶了一份禮物。' }
      ] },
      { scene: '🧔 🚆 💭', lines: [
        { en: 'Leo looks a little different now. He recently grew a beard.', zh: '里歐現在看起來有點不一樣，他最近留了鬍子。' },
        { en: 'As the train approaches her town, he wonders, "Will she like it?"', zh: '火車快到她住的小鎮時，他心裡在想：「她會喜歡嗎？」' }
      ] },
      { scene: '🚪 👵 🤨', lines: [
        { en: 'Leo approaches the house, and his grandma opens the door.', zh: '里歐走近房子，奶奶打開了門。' },
        { en: 'She does not recognize him. "Who is this man?" she wonders.', zh: '她沒認出他。「這個人是誰？」她很納悶。' },
        { en: '"No, thank you," she says. "I don\'t need to buy anything today."', zh: '「不用了，謝謝，」她說，「我今天不需要買東西。」' }
      ] },
      { scene: '🗣️ 👂 😂', lines: [
        { en: '"Grandma, it\'s me, Leo!"', zh: '「奶奶，是我啦，里歐！」' },
        { en: 'Now she recognizes his voice, and she starts to laugh.', zh: '這下她認出了他的聲音，笑了起來。' },
        { en: '"Leo! I nearly closed the door on you!"', zh: '「里歐！我差點就把你關在門外了！」' }
      ] },
      { scene: '🎁 🖼️ 😄', lines: [
        { en: 'Inside, she opens the present. It is a picture from his last visit.', zh: '進到屋裡，她打開禮物，是他上次來的時候拍的照片。' },
        { en: '"No beard," she says. "Good. This is the Leo I recognize!"', zh: '「沒有鬍子，」她說，「很好，這才是我認得的里歐！」' }
      ] }
    ],
    quiz: [
      { q: 'How long ago was Leo\'s last visit to his grandma?', q_zh: '里歐上一次去看奶奶，是多久以前的事？', options: ['Nearly a year ago', 'Nearly two years ago', 'Nearly five years ago'], answer: 0, explain_zh: '第一頁第二句：他上次去看她，已經是快一年前的事了。故事裡沒有說兩年或五年。' },
      { q: 'Why does Leo\'s grandma not recognize him at the door?', q_zh: '奶奶在門口為什麼沒認出里歐？', options: ['He has a beard now.', 'He has long hair now.', 'He has put on weight.'], answer: 0, explain_zh: '第二頁：里歐最近留了鬍子，看起來不一樣，所以第三頁奶奶開門時沒認出他。故事沒有提到他的頭髮或體重。' },
      { q: 'What does his grandma do right after Leo says his name?', q_zh: '里歐說出自己的名字之後，奶奶馬上做了什麼？', options: ['She starts to laugh.', 'She says she is sorry.', 'She closes the door.'], answer: 0, explain_zh: '第四頁：她認出了他的聲音，笑了起來，還說「我差點就把你關在門外了」。她只是「差點」關門，並沒有真的關上。' }
    ]
  },
  {
    id: 's25',
    level: 1,
    title: 'The Summer Power Bill',
    title_zh: '夏天的電費帳單',
    cover: '🧾',
    names: ['Amy', 'Eric', 'Tom'],
    gloss: { conditioner: '冷氣機（air conditioner）' },
    words: ['period', 'relate', 'record', 'difference', 'claim'],
    pages: [
      { scene: '✉️ 💡 😱', lines: [
        { en: 'Amy opened her power bill. She could not believe the number.', zh: '艾咪打開電費帳單，不敢相信上面的數字。' },
        { en: 'She usually paid fifty dollars a month. This bill was for two hundred.', zh: '她平常一個月付五十美元，這張帳單卻要兩百。' }
      ] },
      { scene: '📞 🏢 🎧', lines: [
        { en: '"That\'s a big difference," she thought. "Something is wrong."', zh: '「這差別也太大了，」她心想，「一定哪裡有問題。」' },
        { en: 'She called the power company, and a man named Eric answered.', zh: '她打電話給電力公司，接電話的是一位叫艾瑞克的先生。' }
      ] },
      { scene: '🗂️ 📈 ☀️', lines: [
        { en: 'Eric checked the records for her home.', zh: '艾瑞克查了她家的用電紀錄。' },
        { en: '"Nothing is wrong," he said. "The records show you used lots of power during this period."', zh: '「帳單沒有問題，」他說，「紀錄顯示，這段期間妳用了很多電。」' },
        { en: '"In summer, a high bill is usually related to the air conditioner."', zh: '「夏天帳單很高，通常都跟冷氣有關。」' }
      ] },
      { scene: '💭 🧊 🛋️', lines: [
        { en: 'Then Amy remembered her brother, Tom. Was the bill related to his visit?', zh: '這時艾咪想起了她弟弟湯姆。帳單會不會跟他來住有關？' },
        { en: 'He had stayed with her for that whole period, and he loved a cold room.', zh: '那段期間他一直住在她家，而且他最喜歡房間冷冷的。' }
      ] },
      { scene: '📱 💸 😏', lines: [
        { en: 'She sent Tom a picture of the bill. "Please pay the difference," she wrote.', zh: '她把帳單拍照傳給湯姆，寫道：「差額請你付。」' },
        { en: '"But I only turned the air conditioner on once!" Tom claimed.', zh: '「可是冷氣我只開過一次啊！」湯姆聲稱。' },
        { en: '"Yes," Amy wrote back. "And you never turned it off."', zh: '「對啊，」艾咪回他，「然後你就再也沒關過。」' },
        { en: 'Ten minutes later, Tom sent her the money.', zh: '十分鐘後，湯姆把錢轉給她了。' }
      ] }
    ],
    quiz: [
      { q: 'Why did Amy think the high bill had something to do with Tom?', q_zh: '艾咪為什麼覺得帳單這麼高跟湯姆有關？', options: ['He was staying with her at the time.', 'He used her home while she was away.', 'He put in a new air conditioner for her.'], answer: 0, explain_zh: '第四頁：那段期間湯姆一直住在她家，而且他最喜歡房間冷冷的。艾咪並沒有出遠門，冷氣也不是他裝的。' },
      { q: 'How much did Amy want Tom to pay?', q_zh: '艾咪要湯姆付多少錢？', options: ['One hundred fifty dollars', 'Two hundred fifty dollars', 'Two hundred dollars'], answer: 0, explain_zh: '第一頁：她平常一個月付五十美元，這張帳單是兩百；最後一頁她要湯姆付「差額」，也就是兩百減五十，一百五十美元。兩百是整張帳單的金額。' },
      { q: 'How long after Amy\'s last message did Tom send the money?', q_zh: '艾咪傳了最後一則訊息之後，湯姆過了多久把錢轉給她？', options: ['Ten minutes', 'Twenty minutes', 'Thirty minutes'], answer: 0, explain_zh: '最後一句：十分鐘後，湯姆把錢轉給她了。故事裡沒有說二十或三十分鐘。' }
    ]
  },
  {
    id: 's26',
    level: 1,
    title: 'Alice\'s First Day',
    title_zh: '愛麗絲上班第一天',
    cover: '☕',
    names: ['Alice', 'David'],
    gloss: { coffee: '咖啡' },
    words: ['position', 'offer', 'patient', 'common', 'hit'],
    pages: [
      { scene: '🏢 👩 👋', lines: [
        { en: 'It is Alice\'s first day in her new position.', zh: '今天是愛麗絲到新職位報到的第一天。' },
        { en: 'David works next to her. He offers to show her around the office.', zh: '大衛的位子就在她旁邊，他主動提出要帶她認識辦公室。' }
      ] },
      { scene: '☕ 🤖 ☝️', lines: [
        { en: '"First, the most important thing," he says. "The coffee machine."', zh: '「首先是最重要的東西，」他說，「咖啡機。」' },
        { en: '"It\'s old and difficult. You have to be patient with it."', zh: '「它又舊又難搞，妳對它要有耐心。」' }
      ] },
      { scene: '👆 ❌ 😤', lines: [
        { en: 'David turns it on and waits. Nothing happens.', zh: '大衛打開機器等著，什麼事都沒發生。' },
        { en: 'He is not very patient. He hits the machine with his hand.', zh: '他自己倒沒什麼耐心，用手打了機器一下。' },
        { en: '"This is a common problem," he says. "It happens every morning."', zh: '「這是常見的問題，」他說，「每天早上都這樣。」' }
      ] },
      { scene: '👩 🔧 ✨', lines: [
        { en: '"Please don\'t hit it," Alice says. "May I try?"', zh: '「拜託別打它，」愛麗絲說，「我可以試試看嗎？」' },
        { en: 'She opens a small door and pushes one part back into place.', zh: '她打開一個小門，把一個零件推回原位。' },
        { en: 'Hot coffee comes out right away.', zh: '熱咖啡馬上流了出來。' }
      ] },
      { scene: '😲 😄 🎉', lines: [
        { en: '"How did you do that?" David asks.', zh: '「妳是怎麼辦到的？」大衛問。' },
        { en: '"In my last position, I managed a coffee shop," Alice says.', zh: '「我上一個職位是咖啡店的店長，」愛麗絲說。' },
        { en: 'She offers him the first coffee. "Welcome to the office, David!"', zh: '她把第一杯咖啡遞給他。「歡迎來到辦公室，大衛！」' }
      ] }
    ],
    quiz: [
      { q: 'Where does David work in the office?', q_zh: '大衛在辦公室裡的位子在哪裡？', options: ['Next to Alice', 'Across from Alice', 'Behind Alice'], answer: 0, explain_zh: '第一頁第二句：大衛的位子就在愛麗絲旁邊，所以他主動提出要帶她認識辦公室。不是在她對面或後面。' },
      { q: 'Why does David hit the machine?', q_zh: '大衛為什麼打咖啡機？', options: ['He is not very patient.', 'He is not very happy today.', 'He is not sure what to do.'], answer: 0, explain_zh: '第三頁：機器打開後沒反應，「他自己倒沒什麼耐心」，就用手打了機器一下。故事沒有說他心情不好；他還說這是每天早上都有的問題，並不是不知道怎麼辦。' },
      { q: 'What happens to the first coffee from the machine?', q_zh: '機器流出來的第一杯咖啡，後來怎麼了？', options: ['Alice offers it to David.', 'David offers it to Alice.', 'Alice keeps it for herself.'], answer: 0, explain_zh: '最後一句：愛麗絲把第一杯咖啡遞給大衛，還說「歡迎來到辦公室，大衛！」新人反過來招待了舊同事，不是大衛請她喝。' }
    ]
  }
]
