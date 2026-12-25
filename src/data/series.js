/**
 * v7.4.0 — 影集: a graded series in the shape of a TV show, one episode a class day (views/SeriesView.vue).
 *
 * Generated from the reviewed content (written, edited in English and Chinese, blind-tested, proofread):
 * edit that, not this file. scripts/test-series.mjs holds it to the series' rules with the app's own
 * lexicon — 4–5 pages, 12–20 short lines, 150–250 words, 98% of them within the level, the five target
 * words and the three or four sayings really in the dialogue.
 *
 * Four people, four recorded voices (the clip of a line is named after its speaker's voice — lib/audioTts.js
 * clipId). `irregular` (the irregular past forms in an episode) is not shown yet.
 *
 * Shape: { id, ep, level, title, title_zh, cover, scene_zh, names, gloss, words[5], irregular?,
 *          phrases[{ en, form?, zh, use_zh, ex, ex_zh }], notes_zh?, pages[{ scene, lines[{ who, en, zh }] }],
 *          quiz[{ q, q_zh, options[3], answer: 0, explain_zh }],
 *          replies[{ kind, q, zh, right: [en, zh], wrong: [[en, zh, trap, cue?] × 2] }] }
 * The right option is written first; the screen shuffles (seeded).
 */

export const CAST = Object.freeze({
  Kai: { voice: 'second', zh: '台灣工程師' },
  Emma: { voice: 'normal', zh: '專案經理' },
  Ray: { voice: 'third', zh: '資深工程師' },
  Lin: { voice: 'fourth', zh: 'Kai 的太太' }
})

export default [
  {
    id: 'd01',
    ep: 1,
    level: 2,
    title: 'Big News',
    title_zh: '大消息',
    cover: '📱',
    scene_zh: '晚上，Kai 一回到家，就急著告訴太太 Lin 一個消息。',
    names: ['Kai', 'Lin', 'Emma'],
    gloss: {},
    words: ['apply', 'involve', 'concern', 'pause', 'contact'],
    phrases: [
      { en: 'guess what', zh: '你猜怎麼樣、跟你說喔', use_zh: '有消息要講之前，先吊一下對方的胃口。家人、朋友、同事之間都常用，對方通常回一句 What?', ex: 'Guess what? I passed the test.', ex_zh: '你猜怎麼樣？我考試過了。' },
      { en: 'hang on', zh: '等一下', use_zh: '請對方稍等幾秒。比 wait 口語，也比較不像在命令人，講電話和開會時很常聽到。', ex: 'Hang on. I can\'t find my phone.', ex_zh: '等一下，我找不到手機。' },
      { en: 'feel free to', zh: '儘管…、不用客氣', use_zh: '告訴對方「想做就做，不必先問我」。主管或同事表示歡迎時常說，後面接動詞。', ex: 'Feel free to call me after lunch.', ex_zh: '午餐後儘管打給我。' },
      { en: 'no worries', zh: '沒關係、別擔心', use_zh: '對方道歉、道謝或擔心的時候回一句，語氣輕鬆，意思接近 That\'s okay.，同事、朋友之間很常用。也可以像這一集的 Emma，自己先說一句，讓對方放心。', ex: 'No worries. We still have plenty of time.', ex_zh: '沒關係，我們時間還很多。' }
    ],
    pages: [
      { scene: '🏠 🚪 📣', lines: [
        { who: 'Kai', en: 'Lin, guess what? My manager put me on a new team today.', zh: 'Lin，妳猜怎麼樣？主管今天把我調到一個新團隊。' },
        { who: 'Lin', en: 'A new team? Is that good news or bad news?', zh: '新團隊？這算好消息還是壞消息？' },
        { who: 'Kai', en: 'I\'m not sure yet. It\'s an American team.', zh: '我還不確定。是美國的團隊。' }
      ] },
      { scene: '🌎 💼 🤔', lines: [
        { who: 'Lin', en: 'Wow. Did you apply for it?', zh: '哇。是你自己申請的嗎？' },
        { who: 'Kai', en: 'No, I didn\'t apply. My manager just picked me.', zh: '不是，我沒有申請。是主管直接挑我的。' },
        { who: 'Lin', en: 'Then he trusts you. What does the job involve?', zh: '那表示他信任你啊。這份工作包含哪些內容？' },
        { who: 'Kai', en: 'It involves a video call every week. All in English.', zh: '包含每個星期一次的視訊會議，全程講英文。' }
      ] },
      { scene: '😟 🗣️ 📱', lines: [
        { who: 'Lin', en: 'I see. So your concern is your English.', zh: '原來如此。所以你擔心的是英文。' },
        { who: 'Kai', en: 'It\'s my only concern. I understand a lot, but speaking is hard.', zh: '我唯一擔心的就是這個。我聽得懂不少，可是要開口很難。' },
        { who: 'Lin', en: 'Take it easy. Your English is better than you think.', zh: '放輕鬆，你的英文比你自己想的還要好。' },
        { who: 'Kai', en: 'Hang on. I just got a voice message from Emma. She runs the team.', zh: '等一下。Emma 剛傳了一則語音訊息給我，她是帶這個團隊的人。' }
      ] },
      { scene: '▶️ ⏸️ 👂', lines: [
        { who: 'Emma', en: 'Hi, Kai, this is Emma. Welcome to the team!', zh: '嗨，Kai，我是 Emma。歡迎加入團隊！' },
        { who: 'Kai', en: 'Wait, let me pause it. She talks so fast.', zh: '等等，我先按暫停。她講話好快。' },
        { who: 'Lin', en: 'She sounds friendly. Go on, play the rest.', zh: '她聽起來很親切啊。繼續，把後面的放完。' },
        { who: 'Emma', en: 'Feel free to contact me any time, even if it\'s late here. No worries.', zh: '有事儘管聯絡我，什麼時候都可以，就算我這邊很晚了也一樣。別擔心。' },
        { who: 'Lin', en: 'See? She wants you to contact her. And stop pausing it!', zh: '你看，她希望你聯絡她耶。還有，不要一直按暫停啦！' }
      ] },
      { scene: '📅 😱 😄', lines: [
        { who: 'Emma', en: 'Our first video call is tomorrow morning, your time. Talk to you then!', zh: '我們第一次視訊會議是你那邊的明天早上。到時候聊！' },
        { who: 'Kai', en: 'Tomorrow morning? I thought I had a week!', zh: '明天早上？我以為我還有一個星期！' },
        { who: 'Lin', en: 'Good. Now you only have one night to worry.', zh: '很好啊，這樣你只需要擔心一個晚上。' },
        { who: 'Kai', en: 'That\'s not funny. Okay, it\'s a little funny.', zh: '這不好笑。好啦，是有一點好笑。' }
      ] }
    ],
    quiz: [
      { q: 'What does Lin ask right after Kai says it is an American team?', q_zh: 'Kai 說是美國的團隊之後，Lin 馬上問了什麼？', options: ['If he applied for it', 'If he has to move there', 'If his English is good enough'], answer: 0, explain_zh: 'Lin 說「Wow. Did you apply for it?」，問他是不是自己申請的。對白裡沒有提到要不要搬去美國；英文是後來 Kai 自己擔心的事，Lin 並沒有問他英文夠不夠好。' },
      { q: 'How did Emma first contact Kai?', q_zh: 'Emma 第一次是怎麼聯絡 Kai 的？', options: ['With a voice message', 'With an email', 'Through his manager'], answer: 0, explain_zh: 'Kai 說「I just got a voice message from Emma.」，是語音訊息，所以他才能一直按暫停。主管只是把 Kai 調到新團隊的人，沒有替 Emma 傳話；對白裡也沒有提到電子郵件。' },
      { q: 'Lin says Kai only has one night now. One night to do what?', q_zh: 'Lin 說 Kai 現在只剩一個晚上可以做什麼？', options: ['Worry', 'Practice', 'Sleep'], answer: 0, explain_zh: '聽到會議就在明天早上，Lin 說「Now you only have one night to worry.」，她是在開玩笑：這樣只需要擔心一個晚上。她沒有叫他練習，也沒有提到睡覺。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Did you apply for the new job?', zh: '新工作是你自己申請的嗎？', right: ['No, my manager picked me.', '不是，是主管挑我的。'],
        wrong: [['You did a great job.', '你做得很好。', 'echo', 'job'], ['Yes, they applied for it together.', '對，他們是一起申請的。', 'subject']] },
      { kind: 'statement', q: 'Feel free to contact me any time.', zh: '有事儘管聯絡我，什麼時候都可以。', right: ['Thanks, I\'ll call you tomorrow.', '謝謝，我明天打給你。'],
        wrong: [['Yes. The coffee is free.', '對。咖啡是免費的。', 'echo', 'free'], ['I signed the contract myself.', '合約是我自己簽的。', 'sound', 'contract（合約）']] }
    ]
  },
  {
    id: 'd02',
    ep: 2,
    level: 2,
    title: 'You\'re on Mute',
    title_zh: '你開靜音了',
    cover: '🔇',
    scene_zh: '隔天早上，Kai 第一次和美國團隊視訊開會。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { mute: '靜音', nervous: '緊張的', loud: '大聲的' },
    words: ['sentence', 'currently', 'especially', 'completely', 'further'],
    phrases: [
      { en: 'go ahead', zh: '請說、你先請', use_zh: '請對方開始說話，或表示「可以，你做吧」。開會時請人發言最常用這一句。', ex: 'Go ahead and start without me.', ex_zh: '你們先開始，不用等我。' },
      { en: 'you\'re on mute', zh: '你開著靜音（我們聽不到）', use_zh: '視訊或電話會議裡，對方嘴巴在動卻沒有聲音時提醒他。大概是線上會議最常聽到的一句話。', ex: 'I think you\'re on mute, Emma.', ex_zh: 'Emma，妳好像開著靜音。' },
      { en: 'loud and clear', zh: '聽得很清楚', use_zh: '對方問 Can you hear me? 的時候這樣回答，表示聲音很清楚。也可以用來表示「你的意思我完全收到了」。', ex: 'Yes, I can hear you loud and clear.', ex_zh: '可以，我聽得很清楚。' },
      { en: 'it happens', zh: '難免的、這種事常有', use_zh: '對方出了小差錯、覺得不好意思的時候安慰他。後面可以加 to everyone（每個人都會）。', ex: 'You missed the bus? It happens.', ex_zh: '你沒趕上公車？難免的啦。' }
    ],
    pages: [
      { scene: '💻 🎥 👋', lines: [
        { who: 'Emma', en: 'Hi, Kai! It\'s so nice to meet you.', zh: '嗨，Kai！很高興認識你。' },
        { who: 'Ray', en: 'Hey, Kai, I\'m Ray. I fix things here. Sometimes I break them first.', zh: '嘿，Kai，我是 Ray。我在這裡負責修東西。有時候是我自己先弄壞的。' },
        { who: 'Emma', en: 'Kai, why don\'t you go ahead and tell us about yourself?', zh: 'Kai，要不要先跟我們介紹一下你自己？' }
      ] },
      { scene: '🔇 😶 🙊', lines: [
        { who: 'Ray', en: 'His mouth is moving, but I can\'t hear a thing.', zh: '他嘴巴在動，可是我什麼都聽不到。' },
        { who: 'Emma', en: 'Hang on, Kai. You\'re on mute.', zh: '等一下，Kai。你開靜音了。' },
        { who: 'Kai', en: 'I\'m so sorry! I completely forgot. Can you hear me now?', zh: '真的很抱歉！我完全忘了。現在聽得到嗎？' },
        { who: 'Emma', en: 'Loud and clear. And no worries. It happens to everyone.', zh: '很清楚。沒關係，每個人都會這樣。' },
        { who: 'Ray', en: 'Especially to me. Last week I talked for five minutes on mute.', zh: '尤其是我。上星期我開著靜音講了五分鐘。' }
      ] },
      { scene: '📝 🗣️ 👂', lines: [
        { who: 'Kai', en: 'I practiced three sentences last night. You missed all of them.', zh: '我昨天晚上練了三個句子，結果你們全都沒聽到。' },
        { who: 'Emma', en: 'Then say them again. Take your time.', zh: '那就再說一次。慢慢來。' },
        { who: 'Kai', en: 'Sentence one. Hello, I\'m Kai, and I\'m happy to join this team.', zh: '第一句。大家好，我是 Kai，很高興加入這個團隊。' },
        { who: 'Ray', en: 'Nice. One down, two to go.', zh: '不錯。講完一句，還有兩句。' }
      ] },
      { scene: '🛠️ 😬 🤯', lines: [
        { who: 'Kai', en: 'Sentence two. I\'m currently working on the test tools in Taipei.', zh: '第二句。我目前在台北負責測試工具。' },
        { who: 'Ray', en: 'Good, because I\'m currently breaking those tools. We need you.', zh: '太好了，因為我目前正在把那些工具弄壞。我們很需要你。' },
        { who: 'Kai', en: 'And sentence three. I\'m sorry. I completely forgot it.', zh: '然後是第三句。對不起，我完全忘記了。' },
        { who: 'Ray', en: 'Don\'t worry. Two out of three is great. Especially on day one.', zh: '別擔心。三句講出兩句已經很厲害了，尤其今天才第一天。' }
      ] },
      { scene: '📧 💡 😄', lines: [
        { who: 'Emma', en: 'He\'s right, Kai. Don\'t be nervous. I\'ll email you the details today. Any further questions?', zh: '他說得對，Kai，別緊張。我今天會把細節用電子郵件寄給你。還有其他問題嗎？' },
        { who: 'Kai', en: 'No further questions. Oh! Now I remember the third sentence.', zh: '沒有其他問題了。啊！我想起第三句了。' },
        { who: 'Ray', en: 'Go ahead. We\'re listening.', zh: '說吧，我們在聽。' },
        { who: 'Kai', en: 'It was this. I\'m a little nervous today.', zh: '那句是：我今天有點緊張。' }
      ] }
    ],
    quiz: [
      { q: 'How long did Ray talk on mute last week?', q_zh: 'Ray 上星期開著靜音講了多久？', options: ['Five minutes', 'Ten minutes', 'Fifteen minutes'], answer: 0, explain_zh: 'Ray 說「Last week I talked for five minutes on mute.」。five 和 fifteen 聽起來很像，要聽清楚；對白裡沒有提到十分鐘。' },
      { q: 'Who says that two out of three is great?', q_zh: '是誰說「三句講出兩句已經很棒了」？', options: ['Ray', 'Emma', 'Kai'], answer: 0, explain_zh: 'Ray 說「Don\'t worry. Two out of three is great.」，Emma 接著說 He\'s right，是同意 Ray 的話。Kai 自己只說了對不起。' },
      { q: 'What was the third sentence about?', q_zh: '第三句是在講什麼？', options: ['Feeling a little nervous', 'Working on test tools', 'Being happy to join'], answer: 0, explain_zh: '最後 Kai 想起來了：「It was this. I\'m a little nervous today.」。很高興加入團隊是第一句，負責測試工具是第二句。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Can you hear me now?', zh: '現在聽得到我嗎？', right: ['Yes, loud and clear.', '可以，很清楚。'],
        wrong: [['Wait here. I\'ll get the car.', '在這裡等一下，我去開車過來。', 'sound', 'here（這裡）'], ['Now is a good time.', '現在是個好時機。', 'echo', 'now']] },
      { kind: 'request', q: 'Why don\'t you tell us about yourself?', zh: '要不要跟我們介紹一下你自己？', right: ['I\'m an engineer from Taipei.', '我是台北來的工程師。'],
        wrong: [['Because the train was full.', '因為火車客滿了。', 'wh', '把 Why don\'t you 當成真的在問原因'], ['My boss told us about it.', '我主管跟我們說過了。', 'subject']] }
    ]
  },
  {
    id: 'd03',
    ep: 3,
    level: 2,
    title: 'A Lot on His Plate',
    title_zh: '他的盤子上東西很多？',
    cover: '🍽️',
    scene_zh: '台北的早上、美國的晚上。Kai 打給 Emma，想找 Ray 問問題。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: {},
    words: ['perhaps', 'simply', 'stuff', 'particular', 'issue'],
    phrases: [
      { en: 'have a lot on your plate', form: 'a lot on my plate', zh: '手上事情很多、忙不過來', use_zh: '說自己或別人工作太多，沒辦法再接新的事。這是一句慣用語（英文叫 a saying），跟吃飯沒有關係；同事之間很常用，plate 前面換成 my、his、her 都可以。', ex: 'I can\'t help today. I have a lot on my plate.', ex_zh: '我今天沒辦法幫忙，手上事情太多了。' },
      { en: 'got it', zh: '了解、知道了', use_zh: '聽懂對方的說明或交代時回一句，比 I understand 口語，同事之間每天都會聽到。', ex: 'Got it. I\'ll send the file before lunch.', ex_zh: '了解，我午餐前把檔案寄出去。' },
      { en: 'actually', zh: '其實、事實上', use_zh: '要說的話跟對方預期的不太一樣時，先用這個字墊一下，語氣會比較柔和。', ex: 'Actually, I have a different idea.', ex_zh: '其實我有另一個想法。' },
      { en: 'take your time', zh: '慢慢來、不急', use_zh: '告訴對方不用趕。交代事情但不急，或看到對方緊張、手忙腳亂的時候說，聽起來很體貼。', ex: 'Take your time. The meeting doesn\'t start until ten.', ex_zh: '慢慢來，會議十點才開始。' }
    ],
    pages: [
      { scene: '📞 💻 🌙', lines: [
        { who: 'Kai', en: 'Hi, Emma. Do you have a moment? I have a question.', zh: '嗨，Emma。妳現在方便嗎？我有個問題。' },
        { who: 'Emma', en: 'Hey, Kai! Sure, go ahead. What\'s up?', zh: '嘿，Kai！可以啊，你說。怎麼了？' },
        { who: 'Kai', en: 'There\'s a small issue in Ray\'s report. Can he join us?', zh: 'Ray 的報告裡有一個小問題。可以請他一起加入嗎？' },
        { who: 'Emma', en: 'Not tonight, sorry. He has a lot on his plate.', zh: '抱歉，今晚不行。他現在「盤子上東西很多」。' }
      ] },
      { scene: '🍽️ 🤔 ⏳', lines: [
        { who: 'Kai', en: 'Oh, he\'s having dinner. No worries. I can wait.', zh: '喔，他在吃晚餐啊。沒關係，我可以等。' },
        { who: 'Emma', en: 'Dinner? No, he\'s still at his desk.', zh: '晚餐？沒有啊，他還在座位上。' },
        { who: 'Kai', en: 'He eats at his desk? Perhaps I should call back later.', zh: '他在座位上吃飯？也許我晚一點再打來比較好。' },
        { who: 'Emma', en: 'Wait. Oh, no, no. Sorry, Kai. It\'s just a saying.', zh: '等等。喔，不是不是。抱歉，Kai，那只是一句慣用語。' }
      ] },
      { scene: '💡 🚫 🍛', lines: [
        { who: 'Kai', en: 'A saying? Sorry, what does it mean?', zh: '慣用語？不好意思，那是什麼意思？' },
        { who: 'Emma', en: 'It simply means he\'s really busy. He has too much work.', zh: '意思只是他真的很忙，工作太多了。' },
        { who: 'Kai', en: 'So there\'s no plate?', zh: '所以沒有盤子？' },
        { who: 'Emma', en: 'No plate and no food. Just a lot of stuff to finish by Friday.', zh: '沒有盤子，也沒有食物。只有一大堆星期五以前要做完的東西。' }
      ] },
      { scene: '🙋 📋 🔧', lines: [
        { who: 'Kai', en: 'Stuff, not food. I see. Sorry about that.', zh: '是要做的東西，不是吃的東西。我懂了。不好意思。' },
        { who: 'Emma', en: 'Don\'t be sorry. It happens. It\'s a strange saying.', zh: '不用道歉，這難免的。這本來就是一句很怪的慣用語。' },
        { who: 'Kai', en: 'Perhaps I can help. Is there a particular task for me?', zh: '也許我可以幫忙。有沒有哪一件特定的工作可以交給我？' },
        { who: 'Emma', en: 'Actually, yes. Could you fix that particular issue yourself? That would take one thing off his plate.', zh: '其實還真的有。就是那個問題，你可以自己修嗎？這樣他的「盤子」上就少一樣東西。' }
      ] },
      { scene: '✅ 😄 👍', lines: [
        { who: 'Kai', en: 'Off his plate. Got it. I\'ll start today.', zh: '「從他的盤子上拿走」。了解，我今天就開始。' },
        { who: 'Emma', en: 'Thanks, Kai. Take your time, and feel free to ask questions.', zh: '謝啦，Kai。慢慢來，有問題儘管問。' },
        { who: 'Kai', en: 'And Emma? Now I have a lot on my plate too.', zh: '還有，Emma，現在我也「盤子上東西很多」了。' },
        { who: 'Emma', en: 'Good one! You learn fast.', zh: '接得好！你學得真快。' }
      ] }
    ],
    quiz: [
      { q: 'What did Kai say right after Emma told him Ray could not join?', q_zh: 'Emma 說 Ray 今晚不能加入之後，Kai 馬上說了什麼？', options: ['That he could wait', 'That he could call back', 'That he could help'], answer: 0, explain_zh: 'Kai 馬上說的是「No worries. I can wait.」。晚點再打來是他下一句才說的；幫忙則是更後面、弄清楚狀況之後才提的。' },
      { q: 'Where was Ray during the call?', q_zh: '通話的時候 Ray 在哪裡？', options: ['At his desk', 'At dinner', 'At home'], answer: 0, explain_zh: 'Emma 說「No, he\'s still at his desk.」。在吃晚餐是 Kai 誤會了；對白裡也沒有說 Ray 已經回家了。' },
      { q: 'How does the call end?', q_zh: '這通電話最後是怎麼結束的？', options: ['Kai makes a joke.', 'Ray joins the call.', 'Emma has to leave.'], answer: 0, explain_zh: '最後 Kai 說「Now I have a lot on my plate too.」，把剛學到的慣用語用在自己身上，Emma 回他「Good one! You learn fast.」。Ray 從頭到尾都沒有加入；Emma 也沒有說她要先離開。' }
    ],
    replies: [
      { kind: 'request', q: 'Could you fix that issue yourself?', zh: '那個問題你可以自己修嗎？', right: ['Sure, I\'ll start today.', '好，我今天就開始。'],
        wrong: [['Yes, he fixed his car himself.', '對，他自己把車修好了。', 'subject'], ['We found that issue on Monday.', '那個問題是我們星期一發現的。', 'off']] },
      { kind: 'what', q: 'Sorry, what does it mean?', zh: '不好意思，那是什麼意思？', right: ['It just means he\'s very busy.', '意思就是他很忙而已。'],
        wrong: [['Yes, I mean it.', '對，我是認真的。', 'yesno'], ['That was a mean thing to say.', '說那種話很過分。', 'echo', 'mean']] }
    ]
  },
  {
    id: 'd04',
    ep: 4,
    level: 2,
    title: 'Small Talk',
    title_zh: '閒聊也要練',
    cover: '💬',
    scene_zh: '晚餐時間。Kai 不太會跟美國同事閒聊，太太 Lin 決定陪他練習。',
    names: ['Kai', 'Lin', 'Emma'],
    gloss: { textbook: '課本' },
    words: ['particularly', 'relative', 'necessarily', 'deal', 'article'],
    phrases: [
      { en: 'how\'s it going', zh: '最近怎麼樣、還好嗎', use_zh: '見面或會議一開始的招呼，跟 How are you? 一樣，但更口語。對方不是真的要聽細節，簡短回答就好。', ex: 'Hi, Emma! How\'s it going today?', ex_zh: '嗨，Emma！今天還好嗎？' },
      { en: 'not bad', zh: '還不錯', use_zh: '回答 How\'s it going? 或 How was…? 最安全的說法。意思其實是「還滿好的」，不是「不太好」。', ex: 'How was the movie? Not bad at all.', ex_zh: '電影好看嗎？還滿不錯的。' },
      { en: 'small talk', zh: '閒聊、寒暄', use_zh: '開會前、見面時聊的輕鬆話題，像週末、天氣、吃了什麼。目的是讓氣氛輕鬆，不是交換資訊，所以回答簡短、友善就好。動詞用 make：make small talk。', ex: 'We made small talk while we waited for the bus.', ex_zh: '等公車的時候，我們隨便聊了幾句。' },
      { en: 'keep it short', zh: '講短一點、長話短說', use_zh: '最得體的用法是自己開口前先說 I\'ll keep it short.（我長話短說），開會、報告都適用。直接對別人說 Keep it short. 像在下命令，只適合家人或很熟的人；對同事要加 please，或說 Could you keep it short?', ex: 'We only have ten minutes, so please keep it short.', ex_zh: '我們只有十分鐘，所以請講短一點。' }
    ],
    pages: [
      { scene: '🍚 🏠 😩', lines: [
        { who: 'Kai', en: 'Guess what? Emma asked about my weekend today.', zh: '妳猜怎麼樣？Emma 今天問我週末過得怎麼樣。' },
        { who: 'Lin', en: 'That\'s nice of her. What did you say?', zh: '她人真好。那你怎麼回答？' },
        { who: 'Kai', en: 'I said one word. Fine. Then nobody spoke for ten seconds.', zh: '我只回了一句：還好。然後整整十秒沒有人講話。' },
        { who: 'Lin', en: 'Oh no. You\'re not particularly good at small talk, are you?', zh: '天啊。你不是特別會閒聊，對吧？' }
      ] },
      { scene: '📰 🎭 💬', lines: [
        { who: 'Kai', en: 'Not particularly. So I found an article about it. It has twenty steps.', zh: '不是特別會。所以我找了一篇教人閒聊的文章，裡面有二十個步驟。' },
        { who: 'Lin', en: 'Forget the article. Let\'s practice. I\'m Emma now. Hey, Kai! How\'s it going?', zh: '別管那篇文章了，我們來練習。我現在是 Emma。嘿，Kai！最近怎麼樣？' },
        { who: 'Kai', en: 'I am fine, thank you. And you?', zh: '我很好，謝謝妳。妳呢？' },
        { who: 'Lin', en: 'You sound like a textbook. Try this. Not bad. How about you?', zh: '你講話好像課本。試試這樣回：還不錯，妳呢？' }
      ] },
      { scene: '🙂 🗓️ ✂️', lines: [
        { who: 'Kai', en: 'Got it. Not bad. How about you?', zh: '了解。還不錯，妳呢？' },
        { who: 'Lin', en: 'Pretty good! So, how was your weekend? Take your time.', zh: '滿好的！那你週末過得怎麼樣？慢慢來。' },
        { who: 'Kai', en: 'On Saturday I woke up at seven. Then I washed the car. Then I visited my relatives.', zh: '星期六我七點起床。然後我洗了車。然後我去拜訪親戚。' },
        { who: 'Lin', en: 'Stop, stop! Keep it short. Longer isn\'t necessarily better.', zh: '停、停！講短一點。講得長不一定比較好。' }
      ] },
      { scene: '🤔 🍽️ 🐟', lines: [
        { who: 'Kai', en: 'I visited my relatives. Does it have to be interesting?', zh: '我去拜訪了親戚。一定要講有趣的事嗎？' },
        { who: 'Lin', en: 'Not necessarily. It\'s small talk, not a test. Now eat. Your plate is full.', zh: '不一定。這是閒聊，又不是考試。快吃吧，你盤子裡還滿滿的。' },
        { who: 'Kai', en: 'Emma taught me this. I have a lot on my plate.', zh: 'Emma 教過我這一句：我「盤子上東西很多」。' },
        { who: 'Lin', en: 'You mean the fish?', zh: '你是說這條魚嗎？' }
      ] },
      { scene: '💼 🤝 🧽', lines: [
        { who: 'Kai', en: 'No, I mean my work. It\'s a saying. It means I\'m really busy.', zh: '不是，我是說工作。這是一句慣用語，意思是我真的很忙。' },
        { who: 'Lin', en: 'Then here\'s the deal. I help you practice, and you wash the dishes.', zh: '那我們來做個交易：我陪你練習，你負責洗碗。' },
        { who: 'Kai', en: 'Every night? Okay, okay. It\'s a deal.', zh: '每天晚上？好啦好啦，成交。' },
        { who: 'Lin', en: 'Good. Now you really have a lot on your plate.', zh: '很好。這下你真的「盤子上東西很多」了。' }
      ] }
    ],
    quiz: [
      { q: 'How many steps does the article about small talk have?', q_zh: '那篇教人閒聊的文章有幾個步驟？', options: ['Twenty', 'Twelve', 'Ten'], answer: 0, explain_zh: 'Kai 說「It has twenty steps.」。twenty 和 twelve 聽起來很像，要聽清楚；ten 是沒有人講話的秒數（ten seconds）。' },
      { q: 'What was wrong with Kai\'s weekend answer when he practiced with Lin?', q_zh: 'Kai 跟 Lin 練習時，講週末的那個回答有什麼問題？', options: ['It was too long.', 'It sounded like a textbook.', 'It was not interesting.'], answer: 0, explain_zh: 'Kai 一口氣講了起床、洗車、拜訪親戚，Lin 馬上說「Stop, stop! Keep it short.」，問題是太長。像課本的是更前面那句 I am fine, thank you；有不有趣是 Kai 後來問的，Lin 說不一定要有趣。' },
      { q: 'How often will Kai wash the dishes under his deal with Lin?', q_zh: '照 Kai 和 Lin 談好的交易，Kai 多久洗一次碗？', options: ['Every night', 'Every other night', 'Every weekend'], answer: 0, explain_zh: 'Lin 說「you wash the dishes」，Kai 問「Every night?」之後回答「It\'s a deal.」，所以是每天晚上。weekend 是 Emma 問他的話題，不是洗碗的時間；對白裡也沒有說隔一天洗一次。' }
    ],
    replies: [
      { kind: 'how', q: 'Hey, how\'s it going?', zh: '嘿，最近怎麼樣？', right: ['Not bad. How about you?', '還不錯，你呢？'],
        wrong: [['Sure, where are we going?', '好啊，我們要去哪裡？', 'echo', 'going'], ['No, it isn\'t.', '不，不是。', 'yesno']] },
      { kind: 'how', q: 'How was your weekend?', zh: '你週末過得怎麼樣？', right: ['Pretty good. I visited my relatives.', '滿好的，我去拜訪了親戚。'],
        wrong: [['I\'ll be busy next weekend.', '我下個週末會很忙。', 'tense', '題目是過去 was'], ['By train. It was very fast.', '搭火車。速度很快。', 'wh', '交通方式']] }
    ]
  },
  {
    id: 'd05',
    ep: 5,
    level: 2,
    title: 'Twelve Hours Apart',
    title_zh: '相隔十二個小時',
    cover: '🌙',
    scene_zh: '這星期的會議排在美國的中午，Kai 這邊已經快半夜十二點了。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { midnight: '半夜十二點', mute: '靜音', loud: '大聲的' },
    words: ['apart', 'nearly', 'lack', 'fair', 'allow'],
    phrases: [
      { en: 'call it a day', zh: '今天就到這裡、收工', use_zh: '決定今天的工作就做到這裡時說，口語，同事之間誰提議都可以：Let\'s call it a day. 如果只是一場會議開完、之後還要繼續上班，說 Let\'s stop here. 比較貼切。晚上收工也可以說 call it a night。', ex: 'We finished the report. Let\'s call it a day.', ex_zh: '報告做完了，今天就到這裡吧。' },
      { en: 'just kidding', zh: '開玩笑的啦', use_zh: '講完玩笑話馬上補一句，讓對方知道你不是認真的。朋友、熟的同事之間用。', ex: 'I ate your lunch. Just kidding.', ex_zh: '我把你的午餐吃掉了。開玩笑的啦。' },
      { en: 'stay up', zh: '熬夜、晚睡', use_zh: '過了平常睡覺的時間還醒著。常說 stay up late（熬到很晚）。', ex: 'I can\'t stay up late on Sunday nights.', ex_zh: '星期天晚上我不能熬夜。' },
      { en: 'say that again', zh: '再說一次', use_zh: '沒聽清楚時用 Can you say that again? 請對方重複。開會、講電話隨時可以用，一點都不失禮。', ex: 'The connection is bad. Can you say that again?', ex_zh: '連線不太好，可以再說一次嗎？' }
    ],
    pages: [
      { scene: '🌙 💻 ☕', lines: [
        { who: 'Ray', en: 'Kai! How\'s it going over there?', zh: 'Kai！你那邊還好嗎？' },
        { who: 'Kai', en: 'Not bad, Ray. How about you?', zh: '還不錯，Ray。你呢？' },
        { who: 'Ray', en: 'Pretty good! Wait, is that coffee? At night?', zh: '滿好的！等等，那是咖啡嗎？晚上喝咖啡？' },
        { who: 'Kai', en: 'Yes. It\'s nearly midnight here.', zh: '對。我這邊差不多半夜十二點了。' }
      ] },
      { scene: '🕛 🌍 🔮', lines: [
        { who: 'Emma', en: 'And it\'s lunch time for us. We\'re twelve hours apart.', zh: '我們這邊是午餐時間。我們相隔十二個小時。' },
        { who: 'Ray', en: 'Twelve hours apart. So Kai is calling from the future. Kai, how does today end?', zh: '相隔十二個小時。所以 Kai 是從未來打來的。Kai，今天的結局是什麼？' },
        { who: 'Kai', en: 'I don\'t know yet. It\'s nearly tomorrow. Ask me in ten minutes.', zh: '我還不知道。差不多要到明天了，十分鐘後再問我。' }
      ] },
      { scene: '🔇 😂 🔊', lines: [
        { who: 'Emma', en: 'Okay, enough small talk. Ray, any news on the test tools?', zh: '好，閒聊到這裡。Ray，測試工具有什麼新消息嗎？' },
        { who: 'Kai', en: 'Ray, you\'re on mute.', zh: 'Ray，你開靜音了。' },
        { who: 'Ray', en: 'Sorry! Can you hear me now?', zh: '抱歉！現在聽得到嗎？' },
        { who: 'Kai', en: 'Loud and clear. I\'ve always wanted to say that.', zh: '很清楚。我一直很想講這一句。' },
        { who: 'Ray', en: 'I said the tools are all broken. Just kidding. They\'re fine.', zh: '我剛剛是說，工具全都壞了。開玩笑的啦，都沒問題。' }
      ] },
      { scene: '😴 ⚖️ 🗓️', lines: [
        { who: 'Kai', en: 'Sorry, can you say that again? It\'s the lack of sleep.', zh: '抱歉，可以再說一次嗎？都怪我睡眠不足。' },
        { who: 'Emma', en: 'You know, this isn\'t fair to Kai. He has to stay up until midnight for us.', zh: '說真的，這樣對 Kai 不公平。他為了我們得熬夜到半夜十二點。' },
        { who: 'Ray', en: 'Fair point. Lack of sleep is no joke. Next week, we\'ll get up early.', zh: '說得有道理。睡眠不足可不是開玩笑的。下星期換我們早起。' },
        { who: 'Kai', en: 'Really? Does the company allow that?', zh: '真的嗎？公司允許這樣嗎？' }
      ] },
      { scene: '🛌 👋 🌃', lines: [
        { who: 'Emma', en: 'I\'m the manager. I\'ll allow it. Seven in the evening, your time.', zh: '我是經理，我允許。就約你那邊的晚上七點。' },
        { who: 'Ray', en: 'Good. Kai, it\'s time to call it a day. Or call it a night.', zh: '好。Kai，你今天可以收工了。或者該說，可以去睡了。' },
        { who: 'Kai', en: 'Thank you both. Good night. I mean, enjoy your lunch.', zh: '謝謝你們兩位。晚安。我是說，午餐愉快。' }
      ] }
    ],
    quiz: [
      { q: 'When does Kai tell Ray to ask him again?', q_zh: 'Kai 叫 Ray 什麼時候再問他一次？', options: ['In ten minutes', 'Tomorrow morning', 'Next week'], answer: 0, explain_zh: 'Ray 開玩笑說 Kai 是從未來打來的，問他今天的結局；Kai 說「It\'s nearly tomorrow. Ask me in ten minutes.」，因為再過十分鐘左右就半夜十二點了。他說的是「快到明天了」，不是叫 Ray 明天早上再問；next week 是後面談下一次會議時才提到的。' },
      { q: 'What does Kai say he has always wanted to say?', q_zh: 'Kai 說他一直很想講的是哪一句？', options: ['Loud and clear', 'You\'re on mute', 'Just kidding'], answer: 0, explain_zh: 'Ray 問 Can you hear me now? 之後，Kai 回答「Loud and clear. I\'ve always wanted to say that.」。You\'re on mute 他也說了，但沒有說一直想講；Just kidding 是 Ray 說的。' },
      { q: 'Who says they will get up early next week?', q_zh: '是誰說下星期他們要早起？', options: ['Ray', 'Emma', 'Kai'], answer: 0, explain_zh: 'Ray 說「Next week, we\'ll get up early.」。Emma 先說這樣對 Kai 不公平，後來說 I\'ll allow it；Kai 只是問公司允不允許。' }
    ],
    replies: [
      { kind: 'request', q: 'Sorry, can you say that again?', zh: '抱歉，可以再說一次嗎？', right: ['Sure, I said the tools are fine.', '好，我剛剛是說工具都沒問題。'],
        wrong: [['My wife can say it better.', '我太太說得比較好。', 'subject'], ['Sure, I\'ll watch it again with you.', '好啊，我再陪你看一次。', 'echo', 'again']] },
      { kind: 'statement', q: 'It\'s nearly midnight here.', zh: '我這邊差不多半夜十二點了。', right: ['Then let\'s stop for today.', '那今天就先到這裡吧。'],
        wrong: [['I nearly missed the bus.', '我差點沒趕上公車。', 'echo', 'nearly'], ['Sure. Seven in the evening is fine.', '好啊，晚上七點可以。', 'off']] }
    ]
  },
  {
    id: 'd06',
    ep: 6,
    level: 2,
    title: 'Bad News',
    title_zh: '壞消息',
    cover: '😰',
    scene_zh: 'Kai 發現自己的更新好像出了問題，鼓起勇氣在會議上說出來。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: {},
    words: ['release', 'percentage', 'risk', 'estimate', 'contain'],
    phrases: [
      { en: 'at least', zh: '至少、起碼', use_zh: '在壞事裡找出一個好的地方來安慰人，或是表示「最低限度」。', ex: 'It rained all day, but at least it was warm.', ex_zh: '雨下了一整天，不過至少天氣很暖和。' },
      { en: 'right away', zh: '馬上、立刻', use_zh: '表示一點都不拖。主管交代事情時回一句 I\'ll do it right away. 很得體。', ex: 'Please call me right away if anything changes.', ex_zh: '有任何變化請馬上打給我。' },
      { en: 'take a look', zh: '看一下', use_zh: '請別人幫忙看看，或表示自己來看看。比 look at 輕鬆，後面接 at 加東西。', ex: 'Could you take a look at my email before I send it?', ex_zh: '我寄出去之前，你可以幫我看一下這封信嗎？' },
      { en: 'figure out', form: 'figure it out', zh: '想出辦法、弄清楚', use_zh: '問題還沒有答案，但表示會想辦法找出來。Let\'s figure it out. 有「我們一起解決」的感覺。注意 it 要放中間：figure it out，不說 figure out it。', ex: 'I don\'t know the answer yet, but I\'ll figure it out.', ex_zh: '我還不知道答案，不過我會想辦法弄清楚。' }
    ],
    pages: [
      { scene: '😰 💻 ☕', lines: [
        { who: 'Emma', en: 'Hi, Kai. You look worried. Is everything okay?', zh: '嗨，Kai。你看起來好像在擔心什麼，還好嗎？' },
        { who: 'Kai', en: 'Actually, no. I have some bad news.', zh: '其實不太好。我有個壞消息。' },
        { who: 'Ray', en: 'Uh-oh. Did your office run out of coffee?', zh: '糟糕。你們辦公室的咖啡喝完了嗎？' },
        { who: 'Kai', en: 'No. I think my last update contains a mistake. Some tests started failing this morning.', zh: '不是。我想我上次的更新裡有一個錯誤。有些測試從今天早上開始失敗。' }
      ] },
      { scene: '🧪 ❌ 🔢', lines: [
        { who: 'Ray', en: 'Okay, not funny. What percentage are we talking about?', zh: '好，不開玩笑了。大概是多少比例？' },
        { who: 'Kai', en: 'About twenty percent. And the percentage grew all morning.', zh: '大約百分之二十，而且整個早上比例一直上升。' },
        { who: 'Emma', en: 'Wait, can you say that again? Twenty percent?', zh: '等等，可以再說一次嗎？百分之二十？' },
        { who: 'Kai', en: 'Yes, twenty. There\'s a risk we can\'t release the new version on Friday.', zh: '對，百分之二十。有風險，星期五可能沒辦法發布新版本。' }
      ] },
      { scene: '⏱️ 🔍 📁', lines: [
        { who: 'Emma', en: 'That\'s a real risk. Can you estimate how long a fix will take?', zh: '這確實是個風險。你可以估計要多久才修得好嗎？' },
        { who: 'Kai', en: 'I can\'t estimate it yet. I don\'t know which file contains the mistake.', zh: '現在還沒辦法估計。我不知道錯誤在哪一個檔案裡。' },
        { who: 'Ray', en: 'Then send me all the files. I\'ll take a look.', zh: '那把所有的檔案都傳給我，我來看一下。' },
        { who: 'Kai', en: 'Thanks, Ray. I can stay up tonight and work with you.', zh: '謝謝你，Ray。我今天晚上可以熬夜跟你一起處理。' }
      ] },
      { scene: '🛌 🌍 😌', lines: [
        { who: 'Emma', en: 'Don\'t stay up. We can release it a few days late.', zh: '別熬夜。我們可以晚幾天再發布。' },
        { who: 'Ray', en: 'And I can work while you sleep. Being twelve hours apart is good for something.', zh: '而且你睡覺的時候我可以接著做。相隔十二個小時還是有好處的。' },
        { who: 'Kai', en: 'It\'s probably my fault. I was afraid to tell you.', zh: '這大概是我的錯。我本來很怕跟你們說。' },
        { who: 'Ray', en: 'Hey, at least you told us right away. I once hid a mistake for a week.', zh: '嘿，至少你馬上就告訴我們了。我以前出過一個錯，藏了一個星期。' }
      ] },
      { scene: '😲 😄 🤝', lines: [
        { who: 'Emma', en: 'You did what?', zh: '你說什麼？！' },
        { who: 'Ray', en: 'Just kidding. It was two days.', zh: '開玩笑的啦。只有兩天。' },
        { who: 'Emma', en: 'Bad news is okay, Kai. Late news is the problem. Let\'s figure it out together.', zh: '壞消息沒關係，Kai。太晚說才是問題。我們一起想辦法解決。' },
        { who: 'Kai', en: 'Thank you. Now I can sleep tonight.', zh: '謝謝。這樣我今晚睡得著了。' }
      ] }
    ],
    quiz: [
      { q: 'When did the tests start failing, Taipei time?', q_zh: '以台北時間來說，測試是什麼時候開始失敗的？', options: ['This morning', 'Last night', 'Last week'], answer: 0, explain_zh: 'Kai 說「Some tests started failing this morning.」，他人在台北，說的是台北的今天早上，所以他是當天就說出來的。對白裡沒有提到昨晚或上星期。' },
      { q: 'What does Emma ask Kai to do after he says twenty percent?', q_zh: 'Kai 說出百分之二十之後，Emma 請他做什麼？', options: ['Say it again', 'Send her the files', 'Stay up tonight'], answer: 0, explain_zh: 'Emma 說「Wait, can you say that again? Twenty percent?」，是請他再說一次。要他把檔案傳過去的是 Ray；熬夜是 Kai 自己提的，Emma 反而叫他不要熬夜。' },
      { q: 'What does Ray tell Emma when she is surprised by his story?', q_zh: 'Emma 被 Ray 講的事嚇一跳時，Ray 怎麼說？', options: ['It was two days.', 'It was a week.', 'It never happened.'], answer: 0, explain_zh: 'Ray 先說自己把一個錯誤藏了一個星期，Emma 嚇一跳（You did what?），他才說「Just kidding. It was two days.」。玩笑的只是時間長短，不是整件事都沒發生。' }
    ],
    replies: [
      { kind: 'request', q: 'Can you estimate how long a fix will take?', zh: '你可以估計要多久才修得好嗎？', right: ['No, I need to find the cause first.', '還不行，我得先找到原因。'],
        wrong: [['It took a long time yesterday.', '昨天花了很久。', 'tense', '題目問的是之後 will take'], ['No, she can\'t estimate the price.', '不行，她沒辦法估價。', 'subject']] },
      { kind: 'statement', q: 'I have some bad news.', zh: '我有個壞消息。', right: ['Oh no. What happened?', '糟糕，怎麼了？'],
        wrong: [['Oh no. I missed the news.', '糟糕，我錯過新聞了。', 'echo', 'news'], ['Thanks. I like the new one better.', '謝謝。我比較喜歡新的那個。', 'sound', 'new（新的）']] }
    ]
  },
  {
    id: 'd07',
    ep: 7,
    level: 2,
    title: 'The Fix',
    title_zh: '找到原因了',
    cover: '🔧',
    scene_zh: '兩天後，Kai 找到測試失敗的原因，在會議上說明給大家聽。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { midnight: '半夜十二點' },
    words: ['pattern', 'attempt', 'prevent', 'indicate', 'effort'],
    phrases: [
      { en: 'walk someone through', form: 'walk us through', zh: '一步一步說明給…聽', use_zh: '請人把過程或做法從頭講一遍，或表示自己要帶對方看過一遍。開會時常說 Can you walk me through it?', ex: 'Can you walk us through the new plan?', ex_zh: '你可以把新計畫一步一步說明給我們聽嗎？' },
      { en: 'good catch', zh: '抓得好、還好你發現了', use_zh: '稱讚對方發現了別人沒注意到的錯誤或問題。同事之間很常用。', ex: 'The date was wrong? Good catch!', ex_zh: '日期寫錯了？還好你發現了！' },
      { en: 'that makes sense', zh: '有道理、說得通', use_zh: '聽完對方的解釋，表示聽懂了也覺得合理，同事之間很常用。反過來，That doesn\'t make sense. 是「這不合理、說不通」，是在質疑對方講的內容，語氣比較直接；如果只是自己沒聽懂，說 Sorry, I don\'t understand. 就好。', ex: 'Oh, the store is closed on Mondays. That makes sense.', ex_zh: '喔，那家店星期一公休。這樣就說得通了。' }
    ],
    pages: [
      { scene: '💻 📊 🔴', lines: [
        { who: 'Emma', en: 'Kai, I heard you found out why the tests failed. Can you walk us through it?', zh: 'Kai，聽說你找到測試失敗的原因了。可以一步一步說明給我們聽嗎？' },
        { who: 'Kai', en: 'Sure. I\'ll keep it short. Take a look at this chart.', zh: '好。我長話短說。看一下這張圖表。' },
        { who: 'Ray', en: 'Wow. That\'s a lot of red.', zh: '哇，好多紅色。' },
        { who: 'Kai', en: 'Red indicates a failed test. But do you see the pattern?', zh: '紅色顯示的是失敗的測試。不過，你們有看出規律嗎？' }
      ] },
      { scene: '🕛 🤔 🖥️', lines: [
        { who: 'Emma', en: 'Let me see. They all failed after midnight?', zh: '我看看。全部都是半夜十二點以後失敗的？' },
        { who: 'Kai', en: 'Yes, midnight in Taipei. The pattern indicates a time problem.', zh: '對，台北的半夜十二點。這個規律顯示是時間的問題。' },
        { who: 'Ray', en: 'A time problem? How so?', zh: '時間的問題？怎麼說？' },
        { who: 'Kai', en: 'My computer is on Taipei time. Yours is on your local time.', zh: '我的電腦用的是台北時間，你們的用的是你們當地的時間。' }
      ] },
      { scene: '🕰️ 💡 😮', lines: [
        { who: 'Emma', en: 'So the two computers are twelve hours apart. Just like us.', zh: '所以這兩台電腦相隔十二個小時，就跟我們一樣。' },
        { who: 'Kai', en: 'Exactly. For half the day, they don\'t agree on the date.', zh: '沒錯。一天裡有一半的時間，兩邊的日期對不起來。' },
        { who: 'Ray', en: 'So the time difference broke the tests. At least it wasn\'t your update.', zh: '所以是時差把測試弄壞的。至少不是你的更新出錯。' },
        { who: 'Kai', en: 'It took some effort to fix. My first attempt failed, but my second attempt worked.', zh: '修這個花了不少力氣。我第一次嘗試失敗了，不過第二次嘗試成功了。' }
      ] },
      { scene: '🔧 ✅ 🗓️', lines: [
        { who: 'Emma', en: 'How do we prevent this next time?', zh: '下次要怎麼防止這種情況？' },
        { who: 'Kai', en: 'Now both computers share one clock. That should prevent the problem.', zh: '現在兩台電腦共用同一個時鐘。這樣應該就能防止問題再發生。' },
        { who: 'Emma', en: 'That makes sense. So are we safe for Friday?', zh: '有道理。所以星期五沒問題了嗎？' },
        { who: 'Kai', en: 'Yes. All the tests passed this morning.', zh: '沒問題。今天早上所有的測試都通過了。' }
      ] },
      { scene: '👏 😄 🌙', lines: [
        { who: 'Ray', en: 'Good catch, Kai. I looked at those files and saw nothing.', zh: '抓得好，Kai。那些檔案我看過，什麼都沒看出來。' },
        { who: 'Emma', en: 'Thanks for all your effort, Kai. How did you figure it out?', zh: '謝謝你花了這麼多心力，Kai。你是怎麼想出來的？' },
        { who: 'Kai', en: 'I stayed up until midnight and watched the tests. Sorry, Emma.', zh: '我熬夜到半夜十二點，一直盯著測試看。對不起，Emma。' },
        { who: 'Ray', en: 'She told you to sleep. Good thing you didn\'t listen!', zh: '她明明叫你去睡覺。還好你沒聽話！' }
      ] }
    ],
    quiz: [
      { q: 'Who first guesses the pattern on the chart?', q_zh: '是誰先猜出圖表上的規律？', options: ['Emma', 'Ray', 'Kai'], answer: 0, explain_zh: 'Kai 只問大家有沒有看出規律，先說出來的是 Emma，Kai 接著才確認她說得對。Ray 只說了紅色很多。' },
      { q: 'What broke the tests?', q_zh: '是什麼把測試弄壞的？', options: ['The time difference', 'The last update', 'The test files'], answer: 0, explain_zh: 'Ray 說「So the time difference broke the tests. At least it wasn\'t your update.」，直接排除了更新。對白裡沒有任何一句說問題出在檔案上。' },
      { q: 'When did all the tests pass, Taipei time?', q_zh: '以台北時間來說，所有測試是什麼時候全部通過的？', options: ['This morning', 'After midnight', 'On Friday'], answer: 0, explain_zh: 'Kai 說「All the tests passed this morning.」，他人在台北，說的是台北的今天早上。after midnight 是測試失敗的時間；Friday 是 Emma 問來不來得及的日子。' }
    ],
    replies: [
      { kind: 'request', q: 'Can you walk us through it?', zh: '可以一步一步說明給我們聽嗎？', right: ['Yes, let\'s start with this chart.', '可以，我們先從這張圖表開始。'],
        wrong: [['Yes, we walk to work together.', '對，我們一起走路上班。', 'echo', 'walk'], ['The others can\'t come with us.', '其他人沒辦法跟我們一起來。', 'echo', 'us']] },
      { kind: 'how', q: 'How did you figure it out?', zh: '你是怎麼想出來的？', right: ['I saw a pattern last night.', '我昨天晚上看出一個規律。'],
        wrong: [['I\'ll figure it out tomorrow.', '我明天會想出來。', 'tense', '題目是過去 did'], ['Yes, I did.', '是的，我有。', 'yesno']] }
    ]
  },
  {
    id: 'd08',
    ep: 8,
    level: 2,
    title: 'See You in Taipei',
    title_zh: '台北見',
    cover: '✈️',
    scene_zh: '新版本順利發布了。週會快結束時，Emma 說她有個消息。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { mute: '靜音', menu: '菜單' },
    words: ['budget', 'decision', 'achieve', 'type', 'depend'],
    phrases: [
      { en: 'can\'t wait', zh: '等不及了、好期待', use_zh: '表示非常期待某件事：I can\'t wait. 後面可以接 to 加動詞，例如 I can\'t wait to see you.', ex: 'I can\'t wait to try the new restaurant.', ex_zh: '我等不及要去吃那家新餐廳了。' },
      { en: 'in person', zh: '當面、親自', use_zh: '不是透過電話、視訊或訊息，而是真的面對面。遠距工作的同事第一次見面時常說。', ex: 'It\'s nice to finally meet you in person.', ex_zh: '終於當面見到你了，真好。' },
      { en: 'it\'s on me', form: 'is on me', zh: '我請客', use_zh: '吃飯、喝咖啡時表示這次由我付錢。可以說 It\'s on me. 或 Lunch is on me.', ex: 'Put your money away. Lunch is on me.', ex_zh: '錢收起來，午餐我請。' }
    ],
    pages: [
      { scene: '📅 📣 🎯', lines: [
        { who: 'Emma', en: 'Kai, before you call it a day, I have some news.', zh: 'Kai，在你收工之前，我有個消息要說。' },
        { who: 'Kai', en: 'Good news or bad news? I had enough bad news last week.', zh: '好消息還是壞消息？上星期的壞消息我已經受夠了。' },
        { who: 'Emma', en: 'Good news. We released the new version on Friday, and we achieved every goal this month.', zh: '好消息。我們星期五發布了新版本，這個月的每一個目標也都達成了。' },
        { who: 'Ray', en: 'Thanks to your fix, Kai. So the company made a decision.', zh: '多虧你把問題修好了，Kai。所以公司做了一個決定。' }
      ] },
      { scene: '✈️ 🏙️ 😲', lines: [
        { who: 'Emma', en: 'They gave us a travel budget. Ray and I are coming to Taipei next month!', zh: '公司給了我們一筆出差預算。Ray 和我下個月要去台北！' },
        { who: 'Kai', en: 'Next month? I\'m sorry. Taipei is closed next month.', zh: '下個月？很抱歉，台北下個月公休。' },
        { who: 'Ray', en: 'Closed? The whole city?', zh: '公休？整個城市？' },
        { who: 'Kai', en: 'Just kidding.', zh: '開玩笑的啦。' },
        { who: 'Ray', en: 'He\'s making jokes in English now! I\'m so proud.', zh: '他現在會用英文開玩笑了！我好欣慰。' }
      ] },
      { scene: '🗓️ 🔎 👍', lines: [
        { who: 'Emma', en: 'Me too. Coming to Taipei was an easy decision. We leave on Sunday and land Sunday night.', zh: '我也是。去台北是個很容易的決定。我們星期天出發，星期天晚上抵達。' },
        { who: 'Kai', en: 'Monday night. You lose a day on the way here.', zh: '是星期一晚上。飛過來的路上會少掉一天。' },
        { who: 'Emma', en: 'Oh, that makes sense. Good catch. I\'ll fix the plan right away.', zh: '喔，有道理。還好你發現了。我馬上修改計畫。' }
      ] },
      { scene: '🍜 📝 😋', lines: [
        { who: 'Ray', en: 'Big question. What type of food should I try first?', zh: '重要的問題來了。我應該先吃哪一類的東西？' },
        { who: 'Kai', en: 'It depends on you. What type do you like?', zh: '那要看你。你喜歡哪一類？' },
        { who: 'Ray', en: 'Every type. I have a list with forty things on it.', zh: '每一類都喜歡。我有一張清單，上面有四十樣東西。' },
        { who: 'Kai', en: 'Forty? You\'ll only be here for five days.', zh: '四十樣？你們只會待五天耶。' }
      ] },
      { scene: '🤝 🎉 😅', lines: [
        { who: 'Ray', en: 'I know. And the menus are all in Chinese. You\'ll have to walk us through them.', zh: '我知道。而且菜單全都是中文。你得一樣一樣說明給我們聽。' },
        { who: 'Kai', en: 'I can\'t wait. We\'ll start at the night market. The first dinner is on me.', zh: '我等不及了。我們就從夜市開始。第一頓晚餐我請客。' },
        { who: 'Emma', en: 'We\'re looking forward to it. See you next month, in person!', zh: '我們很期待。下個月見，這次是當面見！' },
        { who: 'Kai', en: 'In person? Oh no. I can\'t go on mute in person.', zh: '當面見？糟了。當面就不能開靜音了。' }
      ] }
    ],
    quiz: [
      { q: 'What does Kai say about Taipei next month?', q_zh: 'Kai 說台北下個月怎麼了？', options: ['It is closed.', 'It is full.', 'It is too hot.'], answer: 0, explain_zh: 'Kai 說「Taipei is closed next month.」，接著補一句 Just kidding，原來是在開玩笑，Ray 還誇他會用英文開玩笑了。對白裡沒有說台北客滿，也沒有提到天氣。' },
      { q: 'When will Emma and Ray land in Taipei?', q_zh: 'Emma 和 Ray 什麼時候會抵達台北？', options: ['On Monday night', 'On Sunday night', 'On Sunday morning'], answer: 0, explain_zh: 'Emma 原本說星期天晚上抵達，Kai 更正「Monday night. You lose a day on the way here.」，Emma 也說 that makes sense。星期天是出發的日子。' },
      { q: 'How many things are on Ray\'s list?', q_zh: 'Ray 的清單上有幾樣東西？', options: ['Forty', 'Fourteen', 'Five'], answer: 0, explain_zh: 'Ray 說「I have a list with forty things on it.」，Kai 還驚訝地重複了一次 Forty?。forty 和 fourteen 聽起來很像，要聽清楚；five 是他們要待的天數（five days）。' }
    ],
    replies: [
      { kind: 'what', q: 'What type of food should I try first?', zh: '我應該先吃哪一類的東西？', right: ['Most people try night market food first.', '大部分的人都先吃夜市小吃。'],
        wrong: [['Thanks, I tried it last year.', '謝謝，我去年試過了。', 'tense', '題目問的是接下來要吃什麼'], ['I type very slowly.', '我打字很慢。', 'echo', 'type']] },
      { kind: 'statement', q: 'The first dinner is on me.', zh: '第一頓晚餐我請客。', right: ['Thanks! That\'s very kind of you.', '謝謝！你人真好。'],
        wrong: [['No, the first one was too small.', '不，第一個太小了。', 'echo', 'first'], ['I had dinner with them yesterday.', '我昨天跟他們吃過晚餐了。', 'tense', '對方說的是之後那一頓']] }
    ]
  },
  {
    id: 'd09',
    ep: 9,
    level: 2,
    title: 'You Made It',
    title_zh: '你們到了',
    cover: '🛬',
    scene_zh: '星期一深夜的機場。Kai 來接剛下飛機的 Emma 和 Ray。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { jet: '噴射機（jet lag：長途飛行後的時差疲倦）', lag: '落後（jet lag：長途飛行後的時差疲倦）' },
    words: ['yet', 'rest', 'near', 'agency', 'much'],
    irregular: ['made', 'slept', 'left', 'told', 'found', 'thought'],
    phrases: [
      { en: 'make it', form: 'made it', zh: '到了、趕上', use_zh: '表示終於到達某個地方，或趕上某件事。接到遠道來的人，說 You made it!（你們到了！）很自然；去不了的時候說 I can\'t make it.', ex: 'Sorry, I can\'t make it to dinner tonight.', ex_zh: '抱歉，今天的晚餐我沒辦法去。' },
      { en: 'no wonder', zh: '難怪', use_zh: '知道原因之後，覺得「那就不奇怪了」。後面直接接句子：No wonder you\'re tired.', ex: 'You walked all the way here? No wonder you\'re late.', ex_zh: '你一路走過來的？難怪你遲到。' },
      { en: 'pick someone up', form: 'pick you up', zh: '去接某人', use_zh: '開車或親自到機場、車站、飯店接人。代名詞要放中間：pick you up、pick him up。', ex: 'My sister will pick you up at the station.', ex_zh: '我妹妹會去車站接你。' }
    ],
    pages: [
      { scene: '🛬 🧳 👋', lines: [
        { who: 'Kai', en: 'Emma! Ray! Over here! You made it!', zh: 'Emma！Ray！這邊！你們到了！' },
        { who: 'Emma', en: 'Kai! It\'s so good to see you in person at last.', zh: 'Kai！終於當面見到你了，真好。' },
        { who: 'Ray', en: 'He\'s real! And he\'s taller than on my screen.', zh: '他是真人耶！而且比我螢幕上的還高。' },
        { who: 'Kai', en: 'Welcome to Taipei! Have you eaten yet?', zh: '歡迎來台北！你們吃過了沒？' }
      ] },
      { scene: '😴 🍽️ ✈️', lines: [
        { who: 'Ray', en: 'Not yet. I slept for ten hours on the plane, so now I need food.', zh: '還沒。我在飛機上睡了十個小時，所以現在超想吃東西。' },
        { who: 'Emma', en: 'I slept for two. I don\'t need food. I need to rest.', zh: '我只睡了兩個小時。我不需要吃東西，我需要休息。' },
        { who: 'Kai', en: 'Only two hours? That\'s not much sleep. No wonder you\'re tired.', zh: '才兩個小時？那睡得不多耶。難怪妳這麼累。' },
        { who: 'Emma', en: 'It\'s the jet lag. We left on Sunday, and now it\'s Monday night.', zh: '是時差的關係。我們星期天出發，現在已經星期一晚上了。' }
      ] },
      { scene: '🏨 📍 🏮', lines: [
        { who: 'Kai', en: 'I told you. You lose a day on the way here.', zh: '我早就跟妳說過了，飛過來的路上會少掉一天。' },
        { who: 'Emma', en: 'You did. Our travel agency found us a hotel near your office.', zh: '你說過。我們的旅行社幫我們找了一家在你公司附近的飯店。' },
        { who: 'Kai', en: 'Good agency. That hotel is near the night market too.', zh: '這家旅行社不錯。那家飯店也在夜市附近。' },
        { who: 'Ray', en: 'The night market? I can\'t wait. Let\'s go tonight!', zh: '夜市？我等不及了。今天晚上就去吧！' }
      ] },
      { scene: '🛌 🙅 🍢', lines: [
        { who: 'Emma', en: 'I can wait. I can wait until Wednesday.', zh: '我等得及。等到星期三都沒問題。' },
        { who: 'Kai', en: 'Wednesday is better. Tonight you both need to rest.', zh: '星期三比較好。今天晚上你們兩個都需要休息。' },
        { who: 'Ray', en: 'Rest? I\'m not tired yet. I thought we could eat first.', zh: '休息？我還不累啊。我以為我們可以先吃點東西。' },
        { who: 'Kai', en: 'We can. There\'s a small shop near the hotel. It\'s open late.', zh: '可以啊。飯店附近有一家小店，開到很晚。' }
      ] },
      { scene: '🚕 🌙 🥞', lines: [
        { who: 'Emma', en: 'Good. You two eat. And thanks for coming to get us so late.', zh: '太好了，你們兩個去吃。還有，謝謝你這麼晚還來接我們。' },
        { who: 'Kai', en: 'Of course. I\'ll pick you up at nine. But with jet lag, you\'ll wake up at four.', zh: '應該的。我九點去接你們。不過有時差，你們四點就會醒了。' },
        { who: 'Ray', en: 'Four in the morning? What\'s open at four?', zh: '凌晨四點？四點有什麼店開著？' },
        { who: 'Kai', en: 'In Taipei? Some breakfast shops.', zh: '在台北嗎？有些早餐店就開了。' }
      ] }
    ],
    quiz: [
      { q: 'Until what day does Emma say she can wait for the night market?', q_zh: 'Emma 說夜市她可以等到星期幾再去？', options: ['Until Wednesday', 'Until Tuesday', 'Until Thursday'], answer: 0, explain_zh: 'Ray 說今晚就想去夜市，Emma 回他「I can wait. I can wait until Wednesday.」，Kai 也說 Wednesday is better。對白裡沒有提到星期二或星期四。' },
      { q: 'Who found the hotel near Kai\'s office?', q_zh: '那家在 Kai 公司附近的飯店是誰找的？', options: ['Their travel agency', 'Kai\'s company', 'Kai himself'], answer: 0, explain_zh: 'Emma 說「Our travel agency found us a hotel near your office.」，是他們的旅行社找的，所以 Kai 才說 Good agency。對白裡沒有說是 Kai 的公司安排的，Kai 自己也沒有幫他們找。' },
      { q: 'How long did Emma sleep on the plane?', q_zh: 'Emma 在飛機上睡了多久？', options: ['Two hours', 'Ten hours', 'Five hours'], answer: 0, explain_zh: 'Emma 說「I slept for two.」，Kai 還重複了一次 Only two hours?。睡了十個小時的是 Ray；對白裡沒有人說五個小時。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Have you eaten yet?', zh: '你們吃過了沒？', right: ['No, and Ray wants food right now.', '還沒，而且 Ray 現在就想吃東西。'],
        wrong: [['Yes. We\'ll eat there tomorrow.', '有。我們明天會去那裡吃。', 'tense', '題目問的是到現在為止吃了沒'], ['She eats lunch at her desk every day.', '她每天都在座位上吃午餐。', 'subject']] },
      { kind: 'statement', q: 'I\'ll pick you up at nine tomorrow.', zh: '我明天九點去接你們。', right: ['Great. Where should we wait for you?', '太好了。我們要在哪裡等你？'],
        wrong: [['I picked the blue one. It looked better.', '我挑了藍色的那個，看起來比較好。', 'echo', 'pick'], ['No, that seat is mine.', '不，那個位子是我的。', 'sound', 'mine（我的）']] }
    ]
  },
  {
    id: 'd10',
    ep: 10,
    level: 2,
    title: 'Show You Around',
    title_zh: '帶你們到處看看',
    cover: '🏢',
    scene_zh: '星期二早上，Emma 和 Ray 第一次走進 Kai 在台北的辦公室。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: {},
    words: ['procedure', 'facility', 'die', 'field', 'through'],
    irregular: ['made', 'ate', 'slept', 'woke', 'came', 'forgot'],
    phrases: [
      { en: 'show someone around', form: 'show you around', zh: '帶…到處看看、帶…參觀', use_zh: '帶第一次來的人認識環境，辦公室、學校、城市都可以用。', ex: 'It\'s your first day, so I\'ll show you around the office.', ex_zh: '今天是你第一天來，我帶你參觀一下辦公室。' },
      { en: 'after you', zh: '你先請', use_zh: '在門口、電梯口禮讓對方先走。簡短有禮，隨時可以用。', ex: 'I\'ll get the door. After you.', ex_zh: '我來開門。你先請。' },
      { en: 'have a seat', zh: '請坐', use_zh: '請客人或訪客坐下，比 Sit down. 客氣得多。也可以說 Take a seat.', ex: 'Please have a seat. The doctor will see you soon.', ex_zh: '請坐，醫生馬上就幫你看診。' }
    ],
    pages: [
      { scene: '🏢 ✍️ 🪪', lines: [
        { who: 'Kai', en: 'We made it, right on time. So, how was four in the morning?', zh: '到了，很準時。對了，凌晨四點過得怎麼樣？' },
        { who: 'Ray', en: 'Wonderful. I ate two breakfasts. Then I slept until eight.', zh: '好極了。我吃了兩頓早餐，然後睡到八點。' },
        { who: 'Emma', en: 'I woke up at four too. I just looked at the wall.', zh: '我也是四點就醒了，只能盯著牆壁看。' },
        { who: 'Kai', en: 'First, the security procedure. Visitors sign here and get a card.', zh: '首先是門禁手續：訪客在這裡簽名，然後領一張訪客證。' }
      ] },
      { scene: '🚪 🚶 🙂', lines: [
        { who: 'Emma', en: 'Same procedure as our office. Do we go through that door?', zh: '跟我們公司的手續一樣。我們是從那扇門進去嗎？' },
        { who: 'Kai', en: 'Yes, through the door and up to the fifth floor. After you.', zh: '對，穿過那扇門，上五樓。你們先請。' },
        { who: 'Ray', en: 'After you? No, you\'re the host. I don\'t know the way!', zh: '要我們先走？不行啦，你是主人，我又不認得路！' },
        { who: 'Kai', en: 'Good point. Follow me, then. Let me show you around.', zh: '說得也是。那跟我來，我帶你們到處看看。' }
      ] },
      { scene: '🧪 🖥️ 😮', lines: [
        { who: 'Emma', en: 'What\'s behind that glass door?', zh: '那扇玻璃門後面是什麼？' },
        { who: 'Kai', en: 'That\'s our test facility. Every failed test came from this room.', zh: '那是我們的測試設施。所有失敗的測試，都是在這個房間裡跑出來的。' },
        { who: 'Ray', en: 'So this is the facility! It looked much bigger on video.', zh: '原來這就是那個設施！在視訊裡看起來大多了。' },
        { who: 'Emma', en: 'And this is the famous desk. What happened to your plant?', zh: '這就是傳說中的那張桌子啊。你的盆栽怎麼了？' }
      ] },
      { scene: '🪴 😅 ☕', lines: [
        { who: 'Kai', en: 'It died. During the release week, I forgot to water it.', zh: '它死了。發布那個星期，我忘了幫它澆水。' },
        { who: 'Ray', en: 'It died for the release? A new one is on me.', zh: '它為了發布犧牲了？新的那盆算我的。' },
        { who: 'Kai', en: 'Thank you. Please, have a seat. Tea or coffee?', zh: '謝謝。請坐。喝茶還是咖啡？' },
        { who: 'Emma', en: 'Coffee, please. You know, in our field, most teams never meet like this.', zh: '咖啡，謝謝。你知道嗎，在我們這個領域，大部分的團隊從來不會這樣見面。' }
      ] },
      { scene: '🤝 💬 😄', lines: [
        { who: 'Kai', en: 'That\'s true. Some people work together for years and never meet in person.', zh: '真的。有些人一起工作好幾年，卻從來沒有當面見過。' },
        { who: 'Emma', en: 'That\'s why we came. One week in person is worth a year of calls.', zh: '所以我們才來啊。當面相處一個星期，抵得過一整年的視訊會議。' },
        { who: 'Ray', en: 'And a year of calls can\'t water a plant.', zh: '而且開一整年的會，也沒辦法幫盆栽澆水。' },
        { who: 'Kai', en: 'Then please buy me one that can\'t die.', zh: '那拜託買一盆不會死的給我。' }
      ] }
    ],
    quiz: [
      { q: 'What does Emma say about the security procedure?', q_zh: '關於門禁手續，Emma 怎麼說？', options: ['It\'s the same as at her office.', 'It\'s slower than at her office.', 'It\'s easier than at her office.'], answer: 0, explain_zh: 'Kai 說訪客要簽名、領訪客證，Emma 說「Same procedure as our office.」，跟他們自己公司的手續一樣。她沒有說比較慢，也沒有說比較簡單。' },
      { q: 'Who went back to sleep after waking up at four?', q_zh: '凌晨四點醒來之後，誰又回去睡了？', options: ['Only Ray', 'Only Emma', 'Ray and Emma'], answer: 0, explain_zh: 'Ray 說「I ate two breakfasts. Then I slept until eight.」，吃了兩頓早餐又睡到八點。Emma 說她也是四點醒來，之後只能盯著牆壁看，沒有再睡，所以不是兩個人都睡了。' },
      { q: 'What looked much bigger on video, according to Ray?', q_zh: 'Ray 說什麼東西在視訊裡看起來大多了？', options: ['The test facility', 'Kai\'s desk', 'The glass door'], answer: 0, explain_zh: '看到玻璃門後面的測試設施，Ray 說「So this is the facility! It looked much bigger on video.」。玻璃門只是 Emma 問後面是什麼的那扇門；桌子是 Emma 說的傳說中的那張，沒有人說它在視訊裡比較大。' }
    ],
    replies: [
      { kind: 'where', q: 'Where do visitors sign?', zh: '訪客要在哪裡簽名？', right: ['At the desk, and they give you a card.', '在櫃檯，他們會給你一張訪客證。'],
        wrong: [['Not every morning. Only on Mondays.', '不是每天早上，只有星期一。', 'wh', '時間'], ['Thanks, I saw the sign.', '謝謝，我看到告示了。', 'echo', 'sign']] },
      { kind: 'choice', q: 'Which would you like, tea or coffee?', zh: '茶和咖啡，你要哪一個？', right: ['Coffee, please. I woke up at four.', '咖啡，謝謝。我四點就醒了。'],
        wrong: [['Yes, I would. Thank you.', '好，我要。謝謝。', 'yesno'], ['Is our team on the fifth floor?', '我們團隊在五樓嗎？', 'sound', 'team（團隊）']] }
    ]
  },
  {
    id: 'd11',
    ep: 11,
    level: 2,
    title: 'Small Spicy, Big Spicy',
    title_zh: '小辣還是大辣',
    cover: '🍜',
    scene_zh: '中午，Kai 帶兩人到公司附近的小麵店，菜單全是中文。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { menu: '菜單', noodle: '麵', spicy: '辣的' },
    words: ['section', 'debate', 'differ', 'relatively', 'less'],
    irregular: ['thought', 'grew', 'made', 'paid'],
    phrases: [
      { en: 'I\'ll have', zh: '我要點…', use_zh: '點餐時最自然的說法，後面接想點的東西。比 I want… 有禮貌。', ex: 'I\'ll have the fish, please.', ex_zh: '我要點魚，謝謝。' },
      { en: 'it\'s up to you', form: 'up to you', zh: '由你決定、看你', use_zh: '把決定權交給對方。朋友、同事之間都常用。', ex: 'We can leave now or later. It\'s up to you.', ex_zh: '我們可以現在走，也可以晚一點走。看你。' },
      { en: 'kind of', zh: '有點、算是', use_zh: '口語裡把話說得不那麼絕對，放在形容詞或動詞前面：kind of tired（有點累）。真人說話常連成一個音，寫的時候寫 kind of。', ex: 'I\'m kind of busy this week.', ex_zh: '我這個星期有點忙。' }
    ],
    pages: [
      { scene: '🍜 🚪 📄', lines: [
        { who: 'Kai', en: 'Here we are. After you. Have a seat anywhere.', zh: '到了。你們先請。隨便坐。' },
        { who: 'Emma', en: 'Is this the menu? I thought it was a test.', zh: '這是菜單嗎？我還以為是考卷。' },
        { who: 'Kai', en: 'Yes, that\'s the menu. You mark what you want, and I\'ll take it to the front.', zh: '對，這就是菜單。想吃什麼就在上面做記號，我再拿到前面去。' },
        { who: 'Ray', en: 'I don\'t understand a word. Kai, please walk us through it.', zh: '我一個字都看不懂。Kai，拜託你一樣一樣說明給我們聽。' }
      ] },
      { scene: '📝 🍜 🤔', lines: [
        { who: 'Kai', en: 'Sure. This section is noodles. The next section is small dishes.', zh: '好。這一區是麵，下一區是小菜。' },
        { who: 'Ray', en: 'I\'ll have everything in the noodle section.', zh: '麵那一區的我全部都要。' },
        { who: 'Kai', en: 'Order less food, Ray. The bowls here are big.', zh: '少點一些吧，Ray。這裡的碗很大。' },
        { who: 'Emma', en: 'How do these two differ? They look the same to me.', zh: '這兩個有什麼不一樣？我看都一樣啊。' }
      ] },
      { scene: '🌶️ 🗣️ 😨', lines: [
        { who: 'Kai', en: 'They only differ in one way. This one is spicy.', zh: '只有一個地方不一樣：這一種是辣的。' },
        { who: 'Emma', en: 'How spicy? Kind of spicy, or very spicy?', zh: '有多辣？有點辣，還是非常辣？' },
        { who: 'Kai', en: 'It\'s up to you. The menu says small spicy, middle spicy, or big spicy.', zh: '看妳自己。菜單上寫的是小辣、中辣、大辣。' },
        { who: 'Ray', en: 'This needs a debate. I say small. I\'m kind of afraid.', zh: '這需要辯論一下。我選小辣。我有點怕。' }
      ] },
      { scene: '🔥 😢 ✅', lines: [
        { who: 'Emma', en: 'No debate. I\'ll have big spicy. At home we call it hot. I grew up on it.', zh: '不用辯論。我要大辣，在我們那邊叫 hot。我是吃辣長大的。' },
        { who: 'Kai', en: 'Are you sure? Small spicy is relatively safe. Big spicy made me cry once.', zh: '妳確定嗎？小辣相對比較安全。大辣曾經把我辣到哭。' },
        { who: 'Ray', en: 'Then I\'ll have small spicy. Even less, if that\'s possible.', zh: '那我要小辣。可以的話，再少辣一點。' }
      ] },
      { scene: '😋 💵 😄', lines: [
        { who: 'Emma', en: 'This is wonderful. No wonder this place is full. Lunch is on me.', zh: '太好吃了。難怪這家店客滿。這頓午餐我請。' },
        { who: 'Kai', en: 'Too late. You pay first here. I paid at the front.', zh: '來不及了。這家店是先付錢的，我剛剛在前面付過了。' },
        { who: 'Emma', en: 'You paid already? That\'s not fair!', zh: '你已經付了？這樣不公平！' },
        { who: 'Kai', en: 'Then the drinks at the night market are on you. I\'ll pick you up at six tomorrow.', zh: '那夜市的飲料就給妳請。我明天六點去接你們。' },
        { who: 'Ray', en: 'I like this country. Now, what\'s in the next section?', zh: '我喜歡這個國家。好，下一區有什麼？' }
      ] }
    ],
    quiz: [
      { q: 'Why does Kai tell Ray to order less food?', q_zh: 'Kai 為什麼叫 Ray 少點一些？', options: ['They give you a lot here.', 'Lunch here is quite expensive.', 'They have a big dinner tonight.'], answer: 0, explain_zh: 'Kai 說「Order less food, Ray. The bowls here are big.」，這家店一碗的份量很大。對白裡沒有說這裡很貴，也沒有說今天晚上有大餐。' },
      { q: 'How spicy are Ray\'s noodles?', q_zh: 'Ray 點的麵是幾辣？', options: ['Small spicy', 'Middle spicy', 'Big spicy'], answer: 0, explain_zh: 'Ray 一開始就說 I say small，聽到 Kai 被大辣辣哭過，又說「Then I\'ll have small spicy. Even less, if that\'s possible.」。點大辣的是 Emma；中辣只是菜單上的選項，沒有人點。' },
      { q: 'What does Emma do when she learns Kai has paid?', q_zh: 'Emma 知道 Kai 已經付了錢，她怎麼做？', options: ['She says it isn\'t fair.', 'She says dinner is on her.', 'She thanks him for lunch.'], answer: 0, explain_zh: 'Emma 本來說 Lunch is on me，Kai 說他已經在前面付過了，Emma 說「You paid already? That\'s not fair!」。她沒有說改請晚餐，也沒有道謝。' }
    ],
    replies: [
      { kind: 'how', q: 'How spicy do you want it?', zh: '你要多辣？', right: ['Not very. I\'m kind of afraid.', '不要太辣。我有點怕。'],
        wrong: [['Yes, I want it.', '對，我要。', 'yesno'], ['They want it by Friday. No later.', '他們星期五以前要，不能再晚。', 'echo', 'want']] },
      { kind: 'statement', q: 'Lunch is on me today.', zh: '今天午餐我請。', right: ['That\'s nice of you, but next time it\'s on me.', '你人真好，不過下次換我請。'],
        wrong: [['Did they have lunch on the plane?', '他們在飛機上吃過午餐了嗎？', 'echo', 'lunch'], ['She\'s on the phone with a customer.', '她正在跟客戶講電話。', 'echo', 'on']] }
    ]
  },
  {
    id: 'd12',
    ep: 12,
    level: 2,
    title: 'Item Fourteen',
    title_zh: '第十四樣',
    cover: '🏮',
    scene_zh: '星期三晚上的夜市。Ray 帶著他那張四十樣小吃的清單。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { stinky: '臭的', tofu: '豆腐', stomach: '胃、肚子' },
    words: ['scale', 'establish', 'associate', 'satisfy', 'powerful'],
    irregular: ['brought', 'told', 'said', 'heard', 'bought'],
    phrases: [
      { en: 'watch out', zh: '小心！', use_zh: '看到危險時馬上提醒對方：東西很燙、車子來了、地上很滑。', ex: 'Watch out! There\'s a car coming.', ex_zh: '小心！有車過來了。' },
      { en: 'get used to', form: 'get used to it', zh: '習慣（某件事）', use_zh: '一開始不習慣的事，久了就習慣。to 後面接名詞或動詞加 ing：get used to the weather、get used to eating late。注意和 used to（以前常常）不一樣：I used to eat there. 是「我以前常在那裡吃」。', ex: 'The winters here are cold, but you get used to it.', ex_zh: '這裡的冬天很冷，不過會習慣的。' },
      { en: 'give it a try', zh: '試試看', use_zh: '鼓勵對方試一件沒做過的事，語氣輕鬆。自己要試的時候說 I\'ll give it a try.', ex: 'I\'ve never played this game, but I\'ll give it a try.', ex_zh: '我從來沒玩過這個遊戲，不過我試試看。' }
    ],
    pages: [
      { scene: '🏮 👣 😮', lines: [
        { who: 'Emma', en: 'Wow. I\'ve never seen a market on this scale!', zh: '哇，我從來沒看過這麼大規模的夜市！' },
        { who: 'Kai', en: 'It\'s one of the biggest in Taipei. Tonight is on me. I\'ll show you around.', zh: '這是台北最大的夜市之一。今晚我請客，我帶你們到處逛逛。' },
        { who: 'Ray', en: 'I brought my list. Forty things. Where is item one?', zh: '我把清單帶來了。四十樣東西。第一樣在哪裡？' },
        { who: 'Kai', en: 'Right here. Watch out, the oil is hot!', zh: '就在這裡。小心，油很燙！' }
      ] },
      { scene: '👃 😖 🍢', lines: [
        { who: 'Ray', en: 'What is that smell? It\'s powerful.', zh: '那是什麼味道？好強烈。' },
        { who: 'Kai', en: 'That\'s item one. Stinky tofu. This family established the shop fifty years ago.', zh: '那就是第一樣：臭豆腐。這家人五十年前創立了這家店。' },
        { who: 'Emma', en: 'Fifty years? Then it must be good. I\'ll have some.', zh: '五十年？那一定很好吃。我要來一點。' },
        { who: 'Ray', en: 'I don\'t know. I associate that smell with my old shoes.', zh: '我不確定耶。這個味道讓我聯想到我的舊鞋子。' }
      ] },
      { scene: '😋 💡 🥢', lines: [
        { who: 'Kai', en: 'Everybody does at first. But you get used to it. Give it a try.', zh: '每個人一開始都這樣，不過會習慣的。試試看嘛。' },
        { who: 'Ray', en: 'Okay, one piece. Oh! It\'s powerful, but it\'s kind of good.', zh: '好吧，一塊就好。喔！味道很強烈，可是還滿好吃的耶。' },
        { who: 'Emma', en: 'I told you. Now I associate that smell with dinner.', zh: '我就說吧。現在這個味道讓我聯想到晚餐了。' },
        { who: 'Kai', en: 'Here\'s my plan. We buy one of everything and share it.', zh: '我的計畫是這樣：每樣都買一份，大家分著吃。' }
      ] },
      { scene: '📋 🏃 😵', lines: [
        { who: 'Ray', en: 'Great idea. Small pieces of everything. So where do we go next?', zh: '好主意，每樣都吃一小塊。那我們接下來去哪裡？' },
        { who: 'Kai', en: 'It\'s up to you. But forty is a lot for one night. Nobody finishes forty.', zh: '看你囉。不過一個晚上四十樣太多了，沒有人吃得完四十樣。' },
        { who: 'Ray', en: 'Watch me.', zh: '看我的。' },
        { who: 'Emma', en: 'Ray, that was item fourteen. You stopped talking. Are you okay?', zh: 'Ray，剛剛那是第十四樣了。你都不講話了，還好嗎？' }
      ] },
      { scene: '😮‍💨 😄 🧋', lines: [
        { who: 'Ray', en: 'I can\'t move. I said forty, but my stomach heard fourteen.', zh: '我動不了了。我嘴巴說四十，可是我的胃聽成十四。' },
        { who: 'Kai', en: 'Fourteen in one night is great. Most visitors stop at five.', zh: '一個晚上十四樣很厲害了。大部分的觀光客吃到第五樣就停了。' },
        { who: 'Ray', en: 'Really? Then I\'m satisfied. For tonight.', zh: '真的嗎？那我滿足了。今天晚上先這樣。' },
        { who: 'Emma', en: 'Wait. I just bought item fifteen. It\'s a drink. You don\'t have to move.', zh: '等一下，我剛買了第十五樣。是喝的，你不用動。' }
      ] }
    ],
    quiz: [
      { q: 'Why does Emma think the stinky tofu must be good?', q_zh: 'Emma 為什麼覺得這家臭豆腐一定很好吃？', options: ['The shop is fifty years old.', 'There is a long line for it.', 'Kai eats there every week.'], answer: 0, explain_zh: 'Kai 說這家人五十年前創立了這家店，Emma 馬上說「Fifty years? Then it must be good.」。對白裡沒有提到排隊，也沒有說 Kai 每個星期都來吃。' },
      { q: 'What does Emma associate the smell with?', q_zh: '這個味道讓 Emma 聯想到什麼？', options: ['Dinner', 'Old shoes', 'Hot oil'], answer: 0, explain_zh: 'Ray 吃了一塊之後，Emma 說「I told you. Now I associate that smell with dinner.」。聯想到舊鞋子的是 Ray；熱油是 Kai 提醒大家小心燙的東西，不是誰的聯想。' },
      { q: 'According to Kai, after how many items do most visitors stop?', q_zh: 'Kai 說大部分的觀光客吃到第幾樣就停了？', options: ['After five', 'After nine', 'After twenty'], answer: 0, explain_zh: 'Kai 說「Fourteen in one night is great. Most visitors stop at five.」，大部分的觀光客吃到第五樣就停了，所以 Ray 吃到第十四樣已經很厲害。對白裡沒有提到第九樣或第二十樣。' }
    ],
    replies: [
      { kind: 'request', q: 'Just give it a try.', zh: '試試看嘛。', right: ['Only a small piece, then.', '那就只吃一小塊。'],
        wrong: [['I tried to call you. Nobody answered.', '我試著打給你，沒有人接。', 'echo', 'try'], ['The market opens at six every night.', '夜市每天晚上六點開始。', 'off']] },
      { kind: 'what', q: 'What is that smell?', zh: '那是什麼味道？', right: ['It\'s the tofu from that shop.', '是那家店的臭豆腐。'],
        wrong: [['Sure, it smells a little.', '當然，是有一點味道。', 'yesno'], ['Isn\'t it too small for you?', '那對你來說不會太小嗎？', 'sound', 'small（小的）']] }
    ]
  },
  {
    id: 'd13',
    ep: 13,
    level: 2,
    title: 'Face to Face',
    title_zh: '面對面',
    cover: '🔦',
    scene_zh: '星期四，辦公室。明天要給客戶看的測試，速度突然變慢了。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { cable: '電線、纜線', loose: '鬆的' },
    words: ['decline', 'recent', 'replace', 'responsibility', 'forward'],
    irregular: ['wrote', 'thought', 'sent', 'found', 'fell', 'knew', 'came'],
    phrases: [
      { en: 'turn out', form: 'turned out', zh: '結果是、原來是', use_zh: '事情的結果跟原本想的不一樣時用：It turned out to be…（結果原來是…）、It turned out great.（結果很棒）。', ex: 'I was worried about the test, but it turned out fine.', ex_zh: '我本來很擔心那個考試，結果考得還不錯。' },
      { en: 'find out', zh: '查出來、弄清楚', use_zh: '原本不知道的事，去查、去問之後知道了。後面常接 what、why、how。', ex: 'I\'ll find out what time the store opens.', ex_zh: '我去查一下那家店幾點開。' },
      { en: 'good point', zh: '說得有道理', use_zh: '對方提出你沒想到的理由時回一句，開會、討論時很常用。', ex: 'Good point. I didn\'t think about the cost.', ex_zh: '說得有道理，我沒想到費用的問題。' }
    ],
    pages: [
      { scene: '📉 🖥️ 😟', lines: [
        { who: 'Emma', en: 'Kai, the customer is coming tomorrow. Why is this test so slow?', zh: 'Kai，客戶明天就要來了。這個測試怎麼這麼慢？' },
        { who: 'Kai', en: 'I don\'t know. The speed declined after lunch, about thirty percent.', zh: '我不知道。午餐之後速度就下降了，大約百分之三十。' },
        { who: 'Ray', en: 'Thirty percent? Then it\'s the most recent update. I wrote it. Sorry.', zh: '百分之三十？那就是最近一次的更新了。是我寫的，抱歉。' },
        { who: 'Kai', en: 'I thought so too. But the same update runs fine on my other machine.', zh: '我本來也這麼想。可是同一個更新，在我另一台機器上跑得好好的。' }
      ] },
      { scene: '🤔 📧 😬', lines: [
        { who: 'Ray', en: 'Good point. Then it\'s not my update. I feel better.', zh: '說得有道理。那就不是我的更新了。我好過多了。' },
        { who: 'Emma', en: 'I don\'t. The customer is my responsibility. What if it\'s still slow tomorrow?', zh: '我可沒有。客戶是我的責任。萬一明天還是這麼慢怎麼辦？' },
        { who: 'Kai', en: 'This machine is my responsibility. Let me find out what changed.', zh: '這台機器是我的責任。我來查出到底是哪裡變了。' },
        { who: 'Ray', en: 'Last month we sent twenty emails about this machine. We found nothing.', zh: '上個月我們為了這台機器寄了二十封信，什麼都沒找到。' }
      ] },
      { scene: '📦 📱 🔦', lines: [
        { who: 'Kai', en: 'Emma, watch out. There\'s a box behind you.', zh: 'Emma，小心。妳後面有個箱子。' },
        { who: 'Emma', en: 'Thanks. Oh no. Too late. My phone fell behind the machine.', zh: '謝謝。糟糕，來不及了。我的手機掉到機器後面了。' },
        { who: 'Kai', en: 'I\'ll get it. Ray, come over here and hold this light, please.', zh: '我來撿。Ray，麻煩你過來幫我拿一下手電筒。' },
        { who: 'Emma', en: 'Wait. Kai, should that cable hang like that?', zh: '等一下。Kai，那條線本來就是那樣垂著的嗎？' }
      ] },
      { scene: '🔌 💡 🔧', lines: [
        { who: 'Kai', en: 'No. It\'s loose. And it\'s very old. Maybe that\'s the problem!', zh: '不應該。線鬆了，而且很舊。問題可能就出在這裡！' },
        { who: 'Ray', en: 'Twenty emails. And Emma found it with a phone.', zh: '二十封信。結果 Emma 用一支手機就找到了。' },
        { who: 'Emma', en: 'My phone found it. Can you replace the cable today?', zh: '是我的手機找到的。那條線你今天可以換掉嗎？' },
        { who: 'Kai', en: 'I\'ll replace it right now. There. Ray, give it a try.', zh: '我現在就換。好了。Ray，你試試看。' }
      ] },
      { scene: '⚡ 🙌 😄', lines: [
        { who: 'Ray', en: 'It\'s fast again! Faster than before.', zh: '又變快了！比之前還要快。' },
        { who: 'Emma', en: 'So it turned out to be the cable. I knew we came here for a reason.', zh: '結果原來是這條線的問題。我就知道我們這趟沒有白來。' },
        { who: 'Kai', en: 'Yes, we can move forward. And I\'ll replace every old cable.', zh: '對，可以繼續往前推進了。我會把所有的舊線都換掉。' },
        { who: 'Ray', en: 'On a call, we\'d still be writing emails. In person, we just drop a phone.', zh: '要是只靠視訊開會，我們現在大概還在寫信。人在現場，掉一支手機就解決了。' }
      ] }
    ],
    quiz: [
      { q: 'Why does Ray say the problem is not his update?', q_zh: 'Ray 為什麼說問題不是出在他的更新？', options: ['It runs fine on another machine.', 'The speed fell before he wrote it.', 'Kai found no mistake in it.'], answer: 0, explain_zh: 'Kai 說「But the same update runs fine on my other machine.」，Ray 才說 Then it\'s not my update。速度是午餐之後才下降的，對白沒有說是在他寫更新之前；Kai 也沒有說他檢查過更新、找不到錯。' },
      { q: 'What did the team do about this machine last month?', q_zh: '上個月，團隊為了這台機器做了什麼？', options: ['They sent a lot of emails.', 'They had a video call.', 'They moved it to this room.'], answer: 0, explain_zh: 'Ray 說「Last month we sent twenty emails about this machine. We found nothing.」。對白裡沒有提到上個月開過視訊會議，也沒有說機器搬過地方。' },
      { q: 'Why does Kai tell Emma to watch out?', q_zh: 'Kai 為什麼叫 Emma 小心？', options: ['There\'s a box behind her.', 'There\'s a cable by her feet.', 'There\'s hot coffee near her.'], answer: 0, explain_zh: 'Kai 說「Emma, watch out. There\'s a box behind you.」，她後面有個箱子。那條鬆掉的線是手機掉下去之後才看到的，而且在機器後面，不在她腳邊；對白裡沒有提到咖啡。' }
    ],
    replies: [
      { kind: 'request', q: 'Can you replace the cable today?', zh: '那條線你今天可以換掉嗎？', right: ['Sure, I\'ll do it right now.', '好，我現在就換。'],
        wrong: [['She replaced her old phone last week.', '她上星期把舊手機換掉了。', 'subject'], ['Today is Thursday, I think.', '今天應該是星期四吧。', 'echo', 'today']] },
      { kind: 'why', q: 'Why is the test so slow today?', zh: '今天的測試怎麼這麼慢？', right: ['I\'m not sure. Ray thinks it\'s the update.', '我不確定。Ray 覺得是更新的關係。'],
        wrong: [['For about two hours.', '大約兩個小時。', 'wh', '多久'], ['Yes, I passed the test.', '對，我考試過了。', 'yesno']] }
    ]
  },
  {
    id: 'd14',
    ep: 14,
    level: 2,
    title: 'Make Yourself at Home',
    title_zh: '別客氣，當自己家',
    cover: '🏠',
    scene_zh: '星期五晚上，Kai 和 Lin 請 Emma、Ray 到家裡吃飯。',
    names: ['Kai', 'Lin', 'Emma', 'Ray'],
    gloss: { slippers: '拖鞋', chopsticks: '筷子', rice: '飯、米' },
    words: ['creation', 'remain', 'examination', 'individual', 'lay'],
    irregular: ['heard', 'told', 'thought', 'spoke', 'ate', 'knew', 'taught'],
    phrases: [
      { en: 'thanks for having us', zh: '謝謝你們邀請我們、謝謝招待', use_zh: '到別人家作客時說。進門時說，意思接近「謝謝你們請我們來」；離開時說，就像「謝謝招待」。只有自己一個人就說 Thanks for having me.', ex: 'Thanks for having us. We had a great time.', ex_zh: '謝謝你們的招待，我們玩得很開心。' },
      { en: 'make yourself at home', zh: '別客氣、當自己家', use_zh: '主人對客人說，請對方放輕鬆、不要拘束。', ex: 'Make yourself at home. I\'ll get you some water.', ex_zh: '別客氣，當自己家。我去幫你倒杯水。' },
      { en: 'help yourself', zh: '請自己來、自己拿', use_zh: '請對方自己拿吃的、喝的，不用等人招呼。後面可以接 to 加東西：Help yourself to some tea.', ex: 'There\'s coffee in the kitchen. Help yourself.', ex_zh: '廚房有咖啡，請自己來。' }
    ],
    notes_zh: 'lay（放、擺）是規則以外的動詞：lay – laid – laid，例如 I laid the chopsticks down.（我把筷子放下了）。容易搞混的是 lie（躺）：lie – lay – lain，所以 lay 也是「躺」的過去式，例如 I lay down for an hour.（我躺了一個小時）。這一集的 lay them down 是「把筷子放下」。',
    pages: [
      { scene: '🚪 🥿 👋', lines: [
        { who: 'Lin', en: 'Welcome! Come in, come in. I\'m Lin.', zh: '歡迎！請進請進。我是 Lin。' },
        { who: 'Emma', en: 'Lin! Thanks for having us. Should we take our shoes off?', zh: 'Lin！謝謝你們邀請我們。我們要脫鞋嗎？' },
        { who: 'Lin', en: 'Yes, please. Here are some slippers. Make yourself at home.', zh: '要喔，麻煩你們了。這裡有拖鞋。別客氣，當自己家就好。' },
        { who: 'Kai', en: 'Emma, Lin knows your voice already. She heard your first message.', zh: 'Emma，Lin 早就認得妳的聲音了。她聽過妳的第一則訊息。' }
      ] },
      { scene: '⏸️ 😳 🍽️', lines: [
        { who: 'Lin', en: 'I did. Kai paused it six times. I told him to stop.', zh: '聽過。Kai 按了六次暫停，是我叫他不要再按的。' },
        { who: 'Emma', en: 'Six times? I thought I spoke slowly!', zh: '六次？我還以為我講得很慢！' },
        { who: 'Kai', en: 'You did not. Please sit. There are no individual plates here. We share everything.', zh: '一點也不慢。請坐。我們這裡不是一人一盤，每道菜都是大家一起吃。' },
        { who: 'Lin', en: 'Only the rice comes in individual bowls. So help yourself.', zh: '只有飯是一人一碗。所以想吃什麼就自己夾，別客氣。' }
      ] },
      { scene: '🥢 🐟 😋', lines: [
        { who: 'Emma', en: 'I will. But I\'m slow with chopsticks. Where do I lay them when I\'m done?', zh: '好。不過我用筷子很慢。吃完的時候，筷子要放在哪裡？' },
        { who: 'Lin', en: 'Just lay them down like this. You\'ll get used to it.', zh: '像這樣平放著就好。妳會習慣的。' },
        { who: 'Emma', en: 'Thanks. Oh, this fish is wonderful. What\'s in it?', zh: '謝謝。喔，這道魚好好吃。裡面加了什麼？' },
        { who: 'Lin', en: 'Tea. It\'s my own creation. I wasn\'t sure about it.', zh: '茶。這道是我自創的，本來還沒什麼把握。' }
      ] },
      { scene: '💕 📚 🧽', lines: [
        { who: 'Kai', en: 'It turned out great. Her first creation was terrible. I ate it anyway.', zh: '結果很成功。她第一次自創的菜超難吃，不過我還是吃了。' },
        { who: 'Lin', en: 'He did. He ate all of it. That\'s when I knew.', zh: '真的。他全部吃光了。我就是那時候認定他的。' },
        { who: 'Emma', en: 'Kai told us you taught him small talk. Every night.', zh: 'Kai 跟我們說，是妳教他閒聊的。每天晚上都教。' },
        { who: 'Lin', en: 'I did. For ten years, his English was only for examinations. Now he tells jokes.', zh: '對啊。他的英文有十年都只拿來考試。現在他會講笑話了。' }
      ] },
      { scene: '🍳 🤐 😄', lines: [
        { who: 'Kai', en: 'And I washed the dishes every night. It was harder than any examination.', zh: '然後我每天晚上都要洗碗。那比什麼考試都難。' },
        { who: 'Lin', en: 'The dishes remain your job. Even tonight.', zh: '洗碗依然是你的工作。今天晚上也一樣。' },
        { who: 'Emma', en: 'Poor Kai. And look at Ray. He hasn\'t said a word all night.', zh: '可憐的 Kai。你們看 Ray，他整個晚上一句話都沒說。' },
        { who: 'Lin', en: 'For a cook, that\'s the best thing a guest can say.', zh: '對煮飯的人來說，這就是客人最好的讚美。' }
      ] }
    ],
    quiz: [
      { q: 'How many times did Kai pause Emma\'s first message?', q_zh: 'Emma 的第一則訊息，Kai 按了幾次暫停？', options: ['Six times', 'Sixteen times', 'Three times'], answer: 0, explain_zh: 'Lin 說「Kai paused it six times. I told him to stop.」，Emma 還驚訝地說 Six times?。six 和 sixteen 聽起來很像，要聽清楚；對白裡沒有人說三次。' },
      { q: 'What does Lin say about the fish?', q_zh: '關於那道魚，Lin 怎麼說？', options: ['It\'s her own creation.', 'It\'s her mother\'s dish.', 'It\'s Kai\'s favorite dish.'], answer: 0, explain_zh: 'Emma 問魚裡面加了什麼，Lin 說「Tea. It\'s my own creation. I wasn\'t sure about it.」，是她自創的菜。對白裡沒有說這是她媽媽的菜，也沒有說是 Kai 最喜歡的。' },
      { q: 'Who says washing the dishes was harder than any examination?', q_zh: '是誰說洗碗比任何考試都難？', options: ['Kai', 'Lin', 'Emma'], answer: 0, explain_zh: 'Kai 說「And I washed the dishes every night. It was harder than any examination.」。Lin 也提到考試，但她說的是 Kai 的英文有十年只拿來考試，接著說洗碗還是 Kai 的工作；Emma 只說了 Poor Kai。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Should we take our shoes off?', zh: '我們要脫鞋嗎？', right: ['Yes, please. Do you want slippers?', '要喔，麻煩你們了。要不要穿拖鞋？'],
        wrong: [['Thanks. I bought these shoes in Taipei.', '謝謝。這雙鞋是我在台北買的。', 'echo', 'shoes'], ['He always takes his shoes off on planes.', '他搭飛機都會把鞋子脫掉。', 'subject']] },
      { kind: 'statement', q: 'Help yourself. There\'s plenty of food.', zh: '請自己來，東西很多。', right: ['It all looks wonderful, Lin.', '每一樣看起來都好好吃，Lin。'],
        wrong: [['Can you help me with this bag?', '你可以幫我拿這個包包嗎？', 'echo', 'help'], ['There are twenty people in line. Let\'s wait.', '有二十個人在排隊。我們等一下吧。', 'sound', 'twenty（二十）']] }
    ]
  },
  {
    id: 'd15',
    ep: 15,
    level: 2,
    title: 'Almost There',
    title_zh: '快到了',
    cover: '⛰️',
    scene_zh: '星期六早上，Kai 帶 Emma 和 Ray 去爬他家附近的小山。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: {},
    words: ['physical', 'intellectual', 'reach', 'nature', 'pain'],
    irregular: ['said', 'sat', 'went', 'thought'],
    phrases: [
      { en: 'almost there', zh: '快到了', use_zh: '路上告訴同伴快到目的地了，也可以比喻事情快要完成。', ex: 'Don\'t stop now. We\'re almost there.', ex_zh: '現在別停下來，我們快到了。' },
      { en: 'take a break', zh: '休息一下', use_zh: '工作、走路、開會中途停下來休息幾分鐘。', ex: 'We\'ve worked for three hours. Let\'s take a break.', ex_zh: '我們已經工作三個小時了，休息一下吧。' },
      { en: 'worth it', zh: '值得', use_zh: '雖然花了力氣、時間或錢，但結果讓人覺得划得來。', ex: 'The tickets cost a lot, but the show was worth it.', ex_zh: '票很貴，不過那場表演很值得。' }
    ],
    pages: [
      { scene: '⛰️ 🌳 🥵', lines: [
        { who: 'Ray', en: 'Kai, you said a short walk. This is a mountain.', zh: 'Kai，你說只是走一小段路。這明明是一座山。' },
        { who: 'Kai', en: 'It\'s a small hill. People here walk up every morning. We\'re almost there.', zh: '這只是小山丘。這裡的人每天早上都走上來。我們快到了。' },
        { who: 'Emma', en: 'I love it. Real nature, ten minutes from your home.', zh: '我好喜歡。真正的大自然，離你家才十分鐘。' },
        { who: 'Ray', en: 'Nature is nice. But I\'m in pain. Both legs.', zh: '大自然是很好啦。可是我好痛，兩條腿都痛。' }
      ] },
      { scene: '🪑 ☕ 🧠', lines: [
        { who: 'Kai', en: 'Me too. Let\'s take a break. I sat at a desk all week.', zh: '我也是。我們休息一下吧。我整個星期都坐在辦公桌前。' },
        { who: 'Emma', en: 'You two do intellectual work all day. This is physical work. It\'s good for you.', zh: '你們兩個整天做的都是腦力工作。這個是體力工作，對你們有好處。' },
        { who: 'Ray', en: 'I like intellectual work. It has chairs. And coffee. And no steps.', zh: '我喜歡腦力工作。有椅子，有咖啡，而且沒有階梯。' },
        { who: 'Kai', en: 'Good point. Okay, the break is over. Come on, we\'re almost there.', zh: '有道理。好，休息結束。走吧，我們快到了。' }
      ] },
      { scene: '👵 🚶 😳', lines: [
        { who: 'Ray', en: 'You said that twenty minutes ago! How many steps are left?', zh: '你二十分鐘前就這樣說了！還剩幾階？' },
        { who: 'Kai', en: 'I never counted. Let\'s find out.', zh: '我從來沒數過。我們走上去就知道了。' },
        { who: 'Emma', en: 'Good morning! Kai, that lady just went past us. Again.', zh: '早安！Kai，剛剛那位阿姨又超過我們了。' },
        { who: 'Kai', en: 'She\'s eighty. She comes up here twice every morning.', zh: '她八十歲了。她每天早上都上來兩趟。' }
      ] },
      { scene: '💪 🔝 👀', lines: [
        { who: 'Ray', en: 'Eighty? Twice? I thought I was strong.', zh: '八十歲？兩趟？我還以為我很強壯。' },
        { who: 'Emma', en: 'She\'s had a lot of practice, Ray. Look, I can see the top!', zh: '人家是練出來的，Ray。你們看，我看到山頂了！' },
        { who: 'Kai', en: 'She\'s right. Twenty more steps and we reach the top.', zh: '她說得對。再二十階，我們就到山頂了。' },
        { who: 'Ray', en: 'Twenty real steps? Or twenty of your steps?', zh: '真的二十階？還是你說的那種二十階？' }
      ] },
      { scene: '🏙️ 😌 🥞', lines: [
        { who: 'Emma', en: 'We reached the top! Look at that view. The whole city. Was it worth it, Ray?', zh: '我們到山頂了！你們看這片風景，整個城市都看得到。Ray，值得吧？' },
        { who: 'Ray', en: 'Give me a second. Okay. Yes. The pain was worth it.', zh: '等我一下。好。對，痛得很值得。' },
        { who: 'Kai', en: 'Good. Because breakfast is at the bottom of the hill.', zh: '很好。因為早餐在山下。' },
        { who: 'Ray', en: 'At the bottom? Now you tell me. I\'ll be faster going down.', zh: '在山下？你現在才說。下山我會走得比較快。' }
      ] }
    ],
    quiz: [
      { q: 'What does Kai say when Ray first asks how many steps are left?', q_zh: 'Ray 第一次問還剩幾階時，Kai 怎麼回答？', options: ['He never counted them.', 'About twenty more.', 'Just a few more.'], answer: 0, explain_zh: 'Ray 問「How many steps are left?」，Kai 說「I never counted. Let\'s find out.」，他從來沒數過。再二十階是後來看得到山頂時 Kai 才說的；對白裡沒有人說只剩幾階。' },
      { q: 'How old is the lady who goes past them?', q_zh: '超過他們的那位阿姨幾歲？', options: ['Eighty', 'Seventy', 'Ninety'], answer: 0, explain_zh: 'Kai 說「She\'s eighty. She comes up here twice every morning.」，Ray 還驚訝地重複 Eighty? Twice?。對白裡沒有提到七十或九十。' },
      { q: 'Who says the pain was worth it?', q_zh: '是誰說「痛得很值得」？', options: ['Ray', 'Kai', 'Emma'], answer: 0, explain_zh: 'Emma 問 Was it worth it, Ray?，Ray 喘口氣之後說「Yes. The pain was worth it.」。Kai 一開始也說腿痛，但他沒有說值不值得；Emma 是問問題的人。' }
    ],
    replies: [
      { kind: 'how', q: 'How far is the top?', zh: '離山頂還有多遠？', right: ['About twenty more steps.', '大概再二十階。'],
        wrong: [['Sure, at seven in the morning.', '好啊，早上七點。', 'wh', '時間'], ['No, the top one is mine.', '不，最上面那個是我的。', 'echo', 'top']] },
      { kind: 'request', q: 'Can we take a break?', zh: '我們可以休息一下嗎？', right: ['Yes, my legs need one too.', '好啊，我的腿也需要休息。'],
        wrong: [['Who broke the window? It wasn\'t me.', '誰把窗戶打破了？不是我喔。', 'echo', 'break（broke）'], ['They take a break together.', '他們都一起休息。', 'subject']] }
    ]
  },
  {
    id: 'd16',
    ep: 16,
    level: 2,
    title: 'Your Turn',
    title_zh: '換你了',
    cover: '🎁',
    scene_zh: '最後一晚，Kai 到飯店道別。Emma 說她還有一件事。',
    names: ['Kai', 'Emma', 'Ray', 'Lin'],
    gloss: { menu: '菜單' },
    words: ['proceed', 'annual', 'expectation', 'growth', 'importance'],
    irregular: ['lost', 'thought', 'bought', 'found', 'chose', 'wrote', 'saw'],
    phrases: [
      { en: 'I\'d love to', zh: '我很樂意、好啊', use_zh: '接受邀請最自然的說法，比 Yes 熱情。要婉拒的時候說 I\'d love to, but…', ex: 'Dinner on Friday? I\'d love to.', ex_zh: '星期五吃晚餐？我很樂意。' },
      { en: 'look forward to', form: 'looking forward to', zh: '期待', use_zh: '表示期待之後的事，口語和信件都常用。to 後面接名詞或動詞加 ing：looking forward to seeing you.', ex: 'I\'m looking forward to the weekend.', ex_zh: '我很期待週末。' },
      { en: 'have a safe flight', zh: '一路平安（搭飛機）', use_zh: '送人去搭飛機時說。對方是開車或搭車，可以說 Have a safe trip.', ex: 'Have a safe flight, and call me when you land.', ex_zh: '一路平安，落地後打給我。' }
    ],
    pages: [
      { scene: '🏨 📋 🍵', lines: [
        { who: 'Kai', en: 'So, your last night. Ray, how did the list go?', zh: '今天是你們最後一晚了。Ray，你的清單最後吃得怎麼樣？' },
        { who: 'Ray', en: 'Thirty out of forty. I lost. But every one was worth it.', zh: '四十樣吃了三十樣。我輸了。不過每一樣都很值得。' },
        { who: 'Emma', en: 'Thirty is above my expectations. I thought you would stop at twenty.', zh: '三十樣，超出我的預期了。我本來以為你吃到二十樣就會停了。' },
        { who: 'Kai', en: 'I expected fourteen. Here, Lin bought you both some tea.', zh: '我本來猜十四樣。來，Lin 買了茶要送你們兩位。' }
      ] },
      { scene: '🎁 🪴 😄', lines: [
        { who: 'Emma', en: 'Thank you! And we found something for your desk.', zh: '謝謝！我們也找到一樣東西，要放在你的桌上。' },
        { who: 'Kai', en: 'A plant! And a card about watering it. Very funny.', zh: '是盆栽！還有一張提醒我澆水的卡片。你們很幽默喔。' },
        { who: 'Ray', en: 'Emma chose the plant. I only wrote the card.', zh: '盆栽是 Emma 挑的。我只負責寫卡片。' },
        { who: 'Emma', en: 'Now, before you go, I have one more thing.', zh: '對了，在你回去之前，我還有一件事。' }
      ] },
      { scene: '📅 ✈️ 😲', lines: [
        { who: 'Kai', en: 'Is it about the customer?', zh: '是客戶的事嗎？' },
        { who: 'Emma', en: 'No, it\'s about April. Every April we have our annual team meeting.', zh: '不是，是四月的事。我們每年四月都會開年度團隊會議。' },
        { who: 'Ray', en: 'The annual meeting. Three days of talking, one day of eating.', zh: '一年一度的會議：三天講話，一天吃東西。' },
        { who: 'Emma', en: 'This time, the company wants you there, Kai. In person.', zh: '這次公司希望你也來參加，Kai。親自到場。' }
      ] },
      { scene: '🌱 🗣️ 🤝', lines: [
        { who: 'Kai', en: 'Me? In America? With my English?', zh: '我？去美國？用我這種英文？' },
        { who: 'Emma', en: 'Your English? I saw real growth this week. You explained a whole menu!', zh: '你的英文？這個星期我看到你真的成長很多。你把一整張菜單都解釋完了！' },
        { who: 'Ray', en: 'And a night market, and a hill. That\'s a lot of growth.', zh: '還有一座夜市、一座山。成長得可多了。' },
        { who: 'Emma', en: 'And we all saw the importance of meeting in person. So, will you come?', zh: '而且我們都看到了面對面的重要性。所以，你會來嗎？' }
      ] },
      { scene: '🙌 📝 👋', lines: [
        { who: 'Kai', en: 'I\'d love to. I\'m already looking forward to it.', zh: '我很樂意。我已經開始期待了。' },
        { who: 'Ray', en: 'Good. I\'ll make you a list. Forty American things to eat.', zh: '很好。我也幫你列一張清單：四十樣美國必吃的東西。' },
        { who: 'Kai', en: 'Then I\'ll proceed with my own plan. Forty English sentences. Have a safe flight tomorrow!', zh: '那我也要照我自己的計畫進行：練四十個英文句子。明天一路平安！' },
        { who: 'Ray', en: 'Forty sentences? Just don\'t forget the third one.', zh: '四十個句子？只要別忘了第三句就好。' }
      ] }
    ],
    quiz: [
      { q: 'When Emma says she has one more thing, what does Kai ask?', q_zh: 'Emma 說她還有一件事，Kai 問了什麼？', options: ['If it\'s about the customer', 'If it\'s about his English', 'If it\'s about the hotel bill'], answer: 0, explain_zh: 'Kai 問「Is it about the customer?」，Emma 說不是，是四月的事。Kai 擔心自己的英文是後面聽到要去美國時才說的；對白裡沒有人提到飯店的帳單。' },
      { q: 'Who chose the plant for Kai\'s desk?', q_zh: '送給 Kai 放在桌上的盆栽是誰挑的？', options: ['Emma', 'Ray', 'Lin'], answer: 0, explain_zh: 'Ray 說「Emma chose the plant. I only wrote the card.」。第十集說新盆栽算他的是 Ray，但挑盆栽的是 Emma，Ray 只寫了卡片；Lin 買的是送給 Emma 和 Ray 的茶。' },
      { q: 'What does Ray say about the annual meeting?', q_zh: '關於年度會議，Ray 怎麼說？', options: ['Most of it is talking.', 'Most of it is eating.', 'Most of it is online.'], answer: 0, explain_zh: 'Ray 說「Three days of talking, one day of eating.」，四天裡有三天在講話，吃東西只有一天。而且 Emma 說公司要 Kai 親自到場，不是在線上參加。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Will you come to the annual meeting in April?', zh: '四月的年度會議你會來嗎？', right: ['Yes, I\'d love to.', '會，我很樂意。'],
        wrong: [['Yes, I went there last April.', '有，我去年四月去過。', 'tense', '題目問的是之後的四月（will）'], ['The meeting room is on the fifth floor.', '會議室在五樓。', 'echo', 'meeting']] },
      { kind: 'statement', q: 'Have a safe flight tomorrow!', zh: '明天一路平安！', right: ['Thanks. See you on our next call.', '謝謝。下次視訊會議見。'],
        wrong: [['The water here is safe.', '這裡的水很安全。', 'echo', 'safe'], ['My flight was three hours late.', '我的班機晚了三個小時。', 'tense', '對方說的是明天的班機']] }
    ]
  },
  {
    id: 'd17',
    ep: 17,
    level: 2,
    title: 'Just in Case',
    title_zh: '以防萬一',
    cover: '🧳',
    scene_zh: '出發去美國的前一晚，Kai 在家收拾行李，Lin 在旁邊看。',
    names: ['Kai', 'Lin', 'Emma', 'Ray'],
    gloss: {},
    words: ['economy', 'degree', 'instead', 'evidence', 'excite'],
    irregular: ['said'],
    phrases: [
      { en: 'just in case', zh: '以防萬一', use_zh: '為了可能發生的狀況先做準備。可以單獨放在句尾（…, just in case.），也可以後面接一個句子：just in case it rains（以防下雨）。', ex: 'Bring a coat, just in case it gets cold.', ex_zh: '帶件外套吧，以防天氣變冷。' },
      { en: 'make sure', zh: '一定要、確定', use_zh: '提醒對方「務必做到」，後面直接接句子：Make sure you lock the door.；也可以是自己去確認：I\'ll make sure.', ex: 'Make sure you call me when you get there.', ex_zh: '到了一定要打給我。' },
      { en: 'have someone over', form: 'have you over', zh: '請某人到家裡來（吃飯、坐坐）', use_zh: '邀請朋友、同事到自己家。代名詞放中間：have you over、have them over。', ex: 'We\'d like to have you over for dinner next week.', ex_zh: '我們下星期想請你來家裡吃晚餐。' }
    ],
    notes_zh: '美國人平常用華氏溫度。Lin 和 Kai 說的 eight degrees 是攝氏八度；跟美國人說 eight degrees，對方會以為是零下十幾度。',
    pages: [
      { scene: '🧳 👕 😮', lines: [
        { who: 'Lin', en: 'Kai, this bag is so heavy. What\'s in it?', zh: 'Kai，這個行李箱也太重了吧。裡面裝了什麼？' },
        { who: 'Kai', en: 'Shirts. Eleven of them. Seven for the trip, and four just in case.', zh: '襯衫。十一件。七件是這趟要穿的，四件是以防萬一。' },
        { who: 'Lin', en: 'Just in case of what?', zh: '防什麼萬一？' },
        { who: 'Kai', en: 'Coffee. I always get coffee on my shirts. The evidence is on my white one.', zh: '咖啡啊。我的襯衫老是沾到咖啡。證據就在我那件白的上面。' }
      ] },
      { scene: '🌡️ 🧥 💺', lines: [
        { who: 'Lin', en: 'Then take two out and pack your warm coat instead.', zh: '那拿兩件出來，改帶你那件保暖的大衣。' },
        { who: 'Kai', en: 'A coat? But it\'s April.', zh: '大衣？可是現在是四月耶。' },
        { who: 'Lin', en: 'I checked the weather there. It\'s eight degrees at night. Make sure you take it.', zh: '我查了那邊的天氣，晚上只有八度。一定要帶。' },
        { who: 'Kai', en: 'Okay. It\'ll keep me warm on the plane too. My seat is in economy.', zh: '好啦。在飛機上也可以保暖。我坐的是經濟艙。' }
      ] },
      { scene: '📱 ▶️ 🍽️', lines: [
        { who: 'Lin', en: 'Fifteen hours in economy? Oh, look. A voice message from Emma.', zh: '經濟艙坐十五個小時？咦，你看，Emma 傳語音訊息來了。' },
        { who: 'Emma', en: 'Hi, Kai! Ray wants to have you over for dinner on Thursday. He\'s so excited. He\'s cooking!', zh: '嗨，Kai！Ray 想請你星期四到他家吃晚餐。他超興奮的。他要親自下廚！' },
        { who: 'Lin', en: 'She talks fast, and you didn\'t pause it once.', zh: '她講話很快，你居然一次都沒按暫停。' },
        { who: 'Kai', en: 'I didn\'t need to. Let me answer her. Emma, I\'d love to come!', zh: '不需要啊。我來回她。Emma，我很樂意去！' }
      ] },
      { scene: '🚪 👟 🎭', lines: [
        { who: 'Lin', en: 'Wait. Dinner at an American home. Let\'s practice. I\'m Ray. Welcome, Kai! Make yourself at home.', zh: '等一下。到美國人家裡吃飯耶，我們來練習。我現在是 Ray。歡迎，Kai！別客氣，當自己家。' },
        { who: 'Kai', en: 'Thanks for having us. Should I take my shoes off?', zh: '謝謝你們邀請我們。我要脫鞋嗎？' },
        { who: 'Lin', en: 'Us? Am I in your bag too?', zh: '我們？我也在你的行李箱裡嗎？' },
        { who: 'Kai', en: 'Sorry. Emma said that at our door. Thanks for having me.', zh: '抱歉，那是 Emma 在我們家門口說的。謝謝你邀請我。' }
      ] },
      { scene: '🍲 🙋 😄', lines: [
        { who: 'Lin', en: 'Good. Now dinner is on the table. Help yourself.', zh: '很好。現在晚餐上桌了，自己夾，別客氣。' },
        { who: 'Kai', en: 'Just a little, please. Can you put some on my plate?', zh: '一點點就好，謝謝。可以幫我夾一些到盤子裡嗎？' },
        { who: 'Lin', en: 'No. Help yourself means you take it yourself. The cook won\'t do it for you.', zh: '不行。Help yourself 的意思就是你自己拿。煮飯的人不會幫你夾。' },
        { who: 'Kai', en: 'Then I\'ll eat a lot tonight, just in case. Ray is cooking on Thursday.', zh: '那我今天晚上要多吃一點，以防萬一。星期四是 Ray 下廚。' }
      ] }
    ],
    quiz: [
      { q: 'Why does Kai pack four extra shirts?', q_zh: 'Kai 為什麼多帶四件襯衫？', options: ['He often gets coffee on his shirts.', 'His bag might not arrive.', 'He wants to look nice every day.'], answer: 0, explain_zh: 'Kai 說「I always get coffee on my shirts.」，他的襯衫老是沾到咖啡，還說證據就在那件白襯衫上。他沒有擔心行李到不了，也沒有說想每天都穿得很體面。' },
      { q: 'How cold does Lin say it is there at night?', q_zh: 'Lin 說那邊晚上有多冷？', options: ['Eight degrees', 'Ten degrees', 'Twelve degrees'], answer: 0, explain_zh: 'Lin 說「It\'s eight degrees at night.」，所以叫 Kai 帶大衣。對白裡沒有人說十度或十二度。' },
      { q: 'During the practice dinner, what does Kai ask Lin to do?', q_zh: '練習吃飯的時候，Kai 請 Lin 做什麼？', options: ['Put some food on his plate', 'Cut the fish for him', 'Fill his cup with tea'], answer: 0, explain_zh: 'Kai 說「Can you put some on my plate?」，想請 Lin 幫他夾菜。Lin 說 help yourself 就是自己拿，煮飯的人不會幫你夾。對白裡沒有提到切魚或倒茶。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Would you like to come to dinner on Thursday?', zh: '星期四要不要來吃晚餐？', right: ['I\'d love to. What can I bring?', '我很樂意。要我帶什麼過去嗎？'],
        wrong: [['Yes, I came here on Thursday.', '對，我星期四來過這裡。', 'tense', '對方問的是之後的星期四'], ['She\'d love to. She cooks every Thursday.', '她很樂意。她每個星期四都會煮飯。', 'subject']] },
      { kind: 'statement', q: 'Make yourself at home.', zh: '別客氣，當自己家。', right: ['Thanks. You have a nice place.', '謝謝。你家很漂亮。'],
        wrong: [['Okay. I\'ll be home soon.', '好。我快到家了。', 'echo', 'home'], ['Sure, he made it himself.', '對啊，那是他自己做的。', 'echo', 'make（made）']] }
    ]
  },
  {
    id: 'd18',
    ep: 18,
    level: 2,
    title: 'Two Sundays',
    title_zh: '兩個星期天',
    cover: '🛄',
    scene_zh: '星期天深夜，美國的機場。Ray 來接剛下飛機的 Kai。',
    names: ['Kai', 'Ray', 'Emma', 'Lin'],
    gloss: {},
    words: ['entire', 'drop', 'wide', 'compare', 'population'],
    irregular: ['said', 'got', 'lost', 'found', 'put', 'ate'],
    phrases: [
      { en: 'how was your flight', zh: '飛機坐得怎麼樣？', use_zh: '接機或見到剛搭完飛機的人，第一句幾乎都是這句。回答不用長：Long, but good.（很久，不過還不錯。）', ex: 'Welcome back! How was your flight?', ex_zh: '歡迎回來！飛機坐得還好嗎？' },
      { en: 'drop someone off', form: 'drop you off', zh: '載某人到某處、讓某人下車', use_zh: '開車送人到某個地方。代名詞放中間：drop you off、drop her off。相反的是 pick someone up（去接某人）。', ex: 'I can drop you off at the station on my way to work.', ex_zh: '我上班的路上可以順便載你到車站。' },
      { en: 'trust me', zh: '相信我', use_zh: '要對方照你的建議做，或相信你說的話。口氣輕鬆，朋友、同事之間都常用。', ex: 'Trust me, this place has the best coffee in town.', ex_zh: '相信我，這家店的咖啡是這一帶最好的。' }
    ],
    notes_zh: 'pick up 和 drop off 是一對：pick you up 是去接你，drop you off 是送你到某個地方、讓你下車。Ray 來機場是 pick Kai up，載他到飯店是 drop him off。',
    pages: [
      { scene: '🛬 👋 😄', lines: [
        { who: 'Ray', en: 'Kai! Over here! Welcome to America!', zh: 'Kai！這邊！歡迎來到美國！' },
        { who: 'Kai', en: 'Ray! Thank you for picking me up so late.', zh: 'Ray！謝謝你這麼晚還來接我。' },
        { who: 'Ray', en: 'Hey, you did the same for us. So, how was your flight?', zh: '嘿，你也這樣接過我們啊。飛機坐得怎麼樣？' },
        { who: 'Kai', en: 'Long. Everyone said have a safe flight. Nobody said have a short one.', zh: '很久。大家都祝我一路平安，就是沒有人祝我早點到。' }
      ] },
      { scene: '📅 🔄 🌙', lines: [
        { who: 'Ray', en: 'Fifteen hours in economy. Did you get any sleep?', zh: '經濟艙坐十五個小時。你有睡一下嗎？' },
        { who: 'Kai', en: 'No. I watched movies the entire flight. And look, it\'s still Sunday night!', zh: '沒有，我整趟都在看電影。而且你看，現在還是星期天晚上！' },
        { who: 'Ray', en: 'Right. You got a day back. The one Emma lost on her way to Taipei.', zh: '對啊，你賺回了一天。就是 Emma 飛去台北的路上弄丟的那一天。' },
        { who: 'Kai', en: 'So I found Emma\'s day. But I lost my bag. It\'s on a later flight.', zh: '所以我找到了 Emma 弄丟的那一天，卻弄丟了自己的行李箱。行李搭的是晚一點的班機。' }
      ] },
      { scene: '🛄 👕 😅', lines: [
        { who: 'Ray', en: 'Oh no. So all your clothes are still in the air?', zh: '不會吧。所以你的衣服全都還在天上飛？' },
        { who: 'Kai', en: 'Not all. Lin put one shirt in my small bag, just in case. They\'ll bring the rest tonight.', zh: '不是全部。Lin 在我的小包包裡放了一件襯衫，以防萬一。其他的今天晚上會送到。' },
        { who: 'Ray', en: 'Lin thinks of everything. Okay, let\'s go. I\'ll drop you off at your hotel.', zh: 'Lin 真是什麼都想到了。好，走吧。我載你到飯店。' },
        { who: 'Kai', en: 'Thank you. Wow, the roads are so wide, and there\'s nobody on them.', zh: '謝謝。哇，這裡的路好寬，而且路上都沒有人。' }
      ] },
      { scene: '🚗 🌲 🌙', lines: [
        { who: 'Ray', en: 'Compared to Taipei? Sure. The population out here is small. More trees than people.', zh: '跟台北比？當然。這一帶人口很少，樹比人還多。' },
        { who: 'Kai', en: 'Is the hotel far?', zh: '飯店很遠嗎？' },
        { who: 'Ray', en: 'Don\'t worry. We\'re almost there.', zh: '別擔心，我們快到了。' },
        { who: 'Kai', en: 'Almost there? Ray, we haven\'t even started the car.', zh: '快到了？Ray，我們連車子都還沒發動耶。' }
      ] },
      { scene: '🏨 🛌 🐟', lines: [
        { who: 'Ray', en: 'I learned that from you, on a small hill. Tomorrow, take a break. Come in after lunch.', zh: '這句是在一座小山上跟你學的。明天先休息一下，吃完午餐再進公司。' },
        { who: 'Kai', en: 'After lunch? But I want to meet the team in the morning.', zh: '吃完午餐？可是我想早上就跟大家見面。' },
        { who: 'Ray', en: 'Trust me, you\'ll need the rest. And on Thursday, I want to have you over.', zh: '相信我，你會需要休息的。還有，星期四我想請你來我家。' },
        { who: 'Kai', en: 'I know. I\'m looking forward to it. I ate a lot last night, just in case.', zh: '我知道。我很期待。我昨天晚上吃了很多，以防萬一。' }
      ] }
    ],
    quiz: [
      { q: 'What did Kai do during the flight?', q_zh: 'Kai 在飛機上做了什麼？', options: ['He watched movies the whole way.', 'He slept most of the way.', 'He worked on his slides.'], answer: 0, explain_zh: 'Ray 問他有沒有睡，Kai 說「No. I watched movies the entire flight.」，整趟都在看電影。他沒有睡，對白裡也沒有說他在飛機上準備投影片。' },
      { q: 'How long was Kai\'s flight?', q_zh: 'Kai 這趟飛機飛了多久？', options: ['Fifteen hours', 'Fourteen hours', 'Sixteen hours'], answer: 0, explain_zh: 'Ray 說「Fifteen hours in economy.」，Lin 在上一集也說過經濟艙要坐十五個小時。對白裡沒有提到十四或十六個小時。' },
      { q: 'What does Kai say about the roads?', q_zh: 'Kai 說這裡的路怎麼樣？', options: ['There\'s nobody on them.', 'There are so many big cars.', 'They all look the same.'], answer: 0, explain_zh: 'Kai 說「Wow, the roads are so wide, and there\'s nobody on them.」，路很寬，而且路上都沒有人。對白裡沒有說車很多，也沒有說每條路看起來都一樣。' }
    ],
    replies: [
      { kind: 'how', q: 'How was your flight?', zh: '飛機坐得怎麼樣？', right: ['Long, but I watched some good movies.', '很久，不過我看了幾部好看的電影。'],
        wrong: [['It leaves at seven. Don\'t be late.', '七點起飛，別遲到。', 'tense', '對方問的是已經坐完的這一趟'], ['Yes, it was.', '對，是的。', 'yesno']] },
      { kind: 'yesno', q: 'Can Ray drop you off at the hotel?', zh: 'Ray 可以載你到飯店嗎？', right: ['Yes. He says it\'s on his way home.', '可以。他說剛好順路。'],
        wrong: [['Oh no. I dropped my phone last night.', '慘了，我昨天晚上把手機摔到地上了。', 'echo', 'drop'], ['Sure. I\'ll drop you off at six.', '好啊，我六點載你過去。', 'subject']] }
    ]
  },
  {
    id: 'd19',
    ep: 19,
    level: 2,
    title: 'Four in the Afternoon',
    title_zh: '下午四點',
    cover: '🕓',
    scene_zh: '星期一凌晨四點，美國的飯店房間。Kai 打視訊給台北的 Lin。',
    names: ['Kai', 'Lin', 'Ray'],
    gloss: { jet: '噴射機（jet lag：長途飛行後的時差疲倦）', lag: '落後（jet lag：長途飛行後的時差疲倦）' },
    words: ['situation', 'fairly', 'suppose', 'ahead', 'treatment'],
    irregular: ['slept', 'came'],
    phrases: [
      { en: 'go back to sleep', zh: '再睡回去', use_zh: '半夜或太早醒來，再繼續睡。也可以說 I couldn\'t go back to sleep.（我醒了就睡不回去了。）', ex: 'The baby woke up at two, but she went back to sleep.', ex_zh: '寶寶兩點醒來，不過又睡回去了。' },
      { en: 'the other way around', zh: '反過來、正好相反', use_zh: '說「兩件事的關係正好顛倒」。常放在句尾：Your dinner is my breakfast, and the other way around.', ex: 'I thought he was helping her, but it was the other way around.', ex_zh: '我以為是他在幫她，結果正好相反。' },
      { en: 'I mean', zh: '我是說、我的意思是', use_zh: '說錯或說得不清楚時，馬上改口或補充說明。口語裡非常常見。', ex: 'See you on Monday. I mean, Tuesday.', ex_zh: '星期一見。我是說，星期二。' }
    ],
    pages: [
      { scene: '🕓 📱 🛏️', lines: [
        { who: 'Lin', en: 'Kai? It\'s four in the afternoon here. What time is it there?', zh: 'Kai？我這裡是下午四點。你那邊幾點？' },
        { who: 'Kai', en: 'Four in the morning. I slept for two hours. Ray was right. I need the rest.', zh: '凌晨四點。我只睡了兩個小時。Ray 說得沒錯，我需要休息。' },
        { who: 'Lin', en: 'Is it the jet lag?', zh: '是時差的關係嗎？' },
        { who: 'Kai', en: 'Not only that. The hotel called at three. My bag came.', zh: '不只這樣。飯店三點打來，我的行李箱到了。' }
      ] },
      { scene: '🧳 👕 😅', lines: [
        { who: 'Lin', en: 'Good news! So what\'s the situation? Do you have everything?', zh: '好消息！那現在情況怎麼樣？東西都到齊了嗎？' },
        { who: 'Kai', en: 'Everything. Now I have too many shirts again.', zh: '全都到了。現在我的襯衫又太多了。' },
        { who: 'Lin', en: 'Then you can get coffee on a different one every day.', zh: '那你每天都可以換一件沾咖啡。' },
        { who: 'Kai', en: 'Very funny. I suppose nothing is open at four. I want breakfast.', zh: '很好笑喔。我猜凌晨四點應該沒有店開吧。我想吃早餐。' }
      ] },
      { scene: '🏮 ☀️ 🍳', lines: [
        { who: 'Lin', en: 'Our breakfast shop is closed too. It\'s afternoon here, remember?', zh: '我們家附近的早餐店也關了。別忘了，我這裡是下午。' },
        { who: 'Kai', en: 'So nothing is open anywhere. What\'s the best treatment for jet lag?', zh: '所以兩邊都沒有店開。治時差最好的方法是什麼？' },
        { who: 'Lin', en: 'The sun. Make sure you go outside when it comes up.', zh: '曬太陽。太陽出來的時候，一定要到外面走走。' },
        { who: 'Kai', en: 'It comes up at six. That\'s two more hours.', zh: '太陽六點才出來，還要再等兩個小時。' }
      ] },
      { scene: '🔮 😄 💬', lines: [
        { who: 'Lin', en: 'You know, I\'m twelve hours ahead of you. I know how your day ends.', zh: '你知道嗎，我比你快十二個小時。我知道你這一天的結局。' },
        { who: 'Kai', en: 'Then tell me. How does my first day go?', zh: '那告訴我，我第一天上班會怎麼樣？' },
        { who: 'Lin', en: 'Fairly well. You make one joke, and nobody laughs.', zh: '還算順利。你講了一個笑話，沒有人笑。' },
        { who: 'Kai', en: 'So, a normal day.', zh: '所以就是平常的一天嘛。' }
      ] },
      { scene: '🍽️ 🔄 🌙', lines: [
        { who: 'Lin', en: 'Call me after work. Your dinner is my breakfast, and the other way around.', zh: '下班後打給我。你的晚餐是我的早餐，反過來也一樣。' },
        { who: 'Kai', en: 'So we eat together every day. Just not the same meal.', zh: '所以我們每天都一起吃飯，只是吃的不是同一餐。' },
        { who: 'Lin', en: 'Exactly. Now try to go back to sleep.', zh: '沒錯。好了，你再回去睡睡看吧。' },
        { who: 'Kai', en: 'Okay. Good night. I mean, have a good afternoon.', zh: '好。晚安。我是說，祝你下午愉快。' }
      ] }
    ],
    quiz: [
      { q: 'When does the sun come up, according to Kai?', q_zh: 'Kai 說太陽幾點出來？', options: ['At six', 'At seven', 'At half past six'], answer: 0, explain_zh: 'Lin 叫他太陽出來時到外面走走，Kai 說「It comes up at six. That\'s two more hours.」。對白裡沒有提到七點或六點半。' },
      { q: 'What does Lin say about her breakfast shop?', q_zh: 'Lin 說她家附近的早餐店怎麼了？', options: ['It\'s closed.', 'It\'s very busy.', 'It\'s out of eggs.'], answer: 0, explain_zh: 'Kai 說凌晨四點應該沒有店開，Lin 說「Our breakfast shop is closed too. It\'s afternoon here.」，台北那邊是下午，早餐店也關了。對白裡沒有說很忙或蛋賣完了。' },
      { q: 'When does Lin want Kai to call her?', q_zh: 'Lin 要 Kai 什麼時候打給她？', options: ['After work', 'At lunch time', 'Before his first meeting'], answer: 0, explain_zh: 'Lin 說「Call me after work. Your dinner is my breakfast, and the other way around.」。對白裡沒有說午餐時間或第一個會議之前。' }
    ],
    replies: [
      { kind: 'what', q: 'What time is it there?', zh: '你那邊現在幾點？', right: ['Almost seven. I\'m just getting up.', '快七點了，我正要起床。'],
        wrong: [['I\'ll be there at nine.', '我九點會到那裡。', 'echo', 'there'], ['It took about fifteen hours. It was long.', '大概花了十五個小時，很久。', 'wh', '多久']] },
      { kind: 'request', q: 'Try to go back to sleep, okay?', zh: '再回去睡睡看，好嗎？', right: ['Okay, I\'ll try. Talk to you later.', '好，我試試看。晚點再聊。'],
        wrong: [['Sure. I went back there on Sunday.', '好啊。我星期天回去那裡了。', 'tense', '對方說的是現在去睡'], ['I always sleep well on planes.', '我在飛機上都睡得很好。', 'off']] }
    ]
  },
  {
    id: 'd20',
    ep: 20,
    level: 2,
    title: 'Lights Out',
    title_zh: '午休關燈',
    cover: '😴',
    scene_zh: '星期一，Kai 第一天到美國的辦公室上班。中午到了。',
    names: ['Kai', 'Emma', 'Ray', 'Lin'],
    gloss: { nap: '午睡、小睡' },
    words: ['society', 'cultural', 'employee', 'similar', 'court'],
    irregular: ['went', 'got'],
    phrases: [
      { en: 'back home', zh: '在我們那裡、在家鄉', use_zh: '人在外地或國外時，說自己家鄉的習慣或情況。', ex: 'Back home, we eat dinner at six.', ex_zh: '在我們那裡，六點就吃晚餐了。' },
      { en: 'what do you mean', zh: '你是說…？什麼意思？', use_zh: '聽不懂對方的意思，或覺得意外、想問清楚時說。語氣平常就好，不是在生氣。', ex: 'What do you mean? The store is open today.', ex_zh: '什麼意思？那家店今天有開啊。' },
      { en: 'no way', zh: '不會吧、怎麼可能', use_zh: '聽到讓人吃驚、不敢相信的事。也可以表示「才不要」：No way. I\'m not doing that.', ex: 'No way! You ran ten miles before work?', ex_zh: '不會吧！你上班前跑了十英里？' }
    ],
    notes_zh: 'back home 是出門在外的人說「在我們那裡、在我老家」。Kai 在美國說 back home，指的是台灣；回到台灣之後就不會這樣說了。',
    pages: [
      { scene: '🏢 ☀️ 👋', lines: [
        { who: 'Emma', en: 'Kai, welcome! Did you go back to sleep after four?', zh: 'Kai，歡迎！你四點醒來之後有再睡回去嗎？' },
        { who: 'Kai', en: 'For one hour. Then I went out in the sun. Lin says it helps.', zh: '睡了一個小時。然後我出去曬太陽。Lin 說這樣有用。' },
        { who: 'Emma', en: 'Good. Everyone here wants to meet you. Get ready for one question.', zh: '很好。這裡每個人都想認識你。你要有心理準備，大家都會問同一個問題。' },
        { who: 'Kai', en: 'Let me guess. How was your flight?', zh: '我猜猜看。飛機坐得怎麼樣？' }
      ] },
      { scene: '💬 🔁 😅', lines: [
        { who: 'Ray', en: 'So, Kai, how many people asked about your flight?', zh: '所以呢，Kai，有幾個人問你飛機坐得怎麼樣？' },
        { who: 'Kai', en: 'Eleven. My answer got shorter every time. Now I just say long, but good.', zh: '十一個。我的回答一次比一次短。現在只剩「很久，不過還不錯」。' },
        { who: 'Ray', en: 'Perfect small talk. Lin would be proud.', zh: '完美的閒聊。Lin 知道了一定很欣慰。' }
      ] },
      { scene: '🕛 💡 😴', lines: [
        { who: 'Kai', en: 'It\'s twelve thirty. When do we turn off the lights?', zh: '十二點半了。我們什麼時候關燈？' },
        { who: 'Ray', en: 'Turn off the lights? What do you mean?', zh: '關燈？什麼意思？' },
        { who: 'Kai', en: 'For the nap. Back home, every employee sleeps for half an hour after lunch.', zh: '午睡啊。在我們那裡，每個員工吃完午餐都會睡半個小時。' },
        { who: 'Ray', en: 'No way. The whole office sleeps? At work?', zh: '不會吧。整間公司都在睡覺？上班時間？' },
        { who: 'Emma', en: 'It\'s a cultural thing, Ray. Kai\'s office did it every day. You were always out eating.', zh: '這是文化上的差異，Ray。Kai 的公司每天都這樣。你那時候都跑出去吃東西了。' }
      ] },
      { scene: '🏀 🥤 🤔', lines: [
        { who: 'Kai', en: 'So there\'s nothing similar here? What do people do after lunch?', zh: '所以這裡沒有類似的習慣？大家吃完午餐都做什麼？' },
        { who: 'Ray', en: 'Most of us eat at our desks. Some guys play ball on the court out back.', zh: '我們大部分人都在座位上吃。有些人會到後面的球場打球。' },
        { who: 'Emma', en: 'And nobody sleeps. In American society, sleeping at your desk looks bad.', zh: '而且沒有人睡覺。在美國社會，在座位上睡覺給人的印象不太好。' },
        { who: 'Kai', en: 'I understand. No nap for me this week.', zh: '我懂了。這個星期我就不午睡了。' }
      ] },
      { scene: '😪 🇹🇼 😄', lines: [
        { who: 'Emma', en: 'Good. Ray, can you show Kai the test room? Ray?', zh: '很好。Ray，你可以帶 Kai 去看測試室嗎？Ray？' },
        { who: 'Ray', en: 'Sorry. My eyes were closed. I mean, I\'m studying the culture of Taiwan.', zh: '抱歉，我剛剛閉上眼睛了。我是說，我在研究台灣文化。' },
        { who: 'Emma', en: 'Kai, look what you started.', zh: 'Kai，你看，都是你起的頭。' },
        { who: 'Ray', en: 'Trust me, Emma. Half an hour, and I\'ll work twice as hard.', zh: '相信我，Emma。睡半個小時，我會加倍努力工作。' }
      ] }
    ],
    quiz: [
      { q: 'How many people asked Kai about his flight?', q_zh: '有幾個人問 Kai 飛機坐得怎麼樣？', options: ['Eleven', 'Nine', 'Seventeen'], answer: 0, explain_zh: 'Ray 問有幾個人問過，Kai 說「Eleven.」，還說他的回答一次比一次短。對白裡沒有人說九或十七。' },
      { q: 'Where does Ray say most people eat lunch?', q_zh: 'Ray 說大部分的人午餐在哪裡吃？', options: ['At their desks', 'In the office kitchen', 'At a place across the road'], answer: 0, explain_zh: 'Ray 說「Most of us eat at our desks.」，大部分人都在自己的座位上吃。對白裡沒有提到茶水間或對面的店。' },
      { q: 'At the end, what does Ray say will happen after half an hour?', q_zh: '最後 Ray 說睡半個小時之後會怎樣？', options: ['He\'ll work much harder.', 'He\'ll show Kai the test room.', 'He\'ll stop feeling so tired.'], answer: 0, explain_zh: 'Ray 說「Half an hour, and I\'ll work twice as hard.」，睡一下就會加倍努力工作。Emma 剛剛請他帶 Kai 去看測試室，但他沒有說睡完要去；也沒有說他就不會累了。' }
    ],
    replies: [
      { kind: 'why', q: 'Why do you turn off the lights at twelve thirty?', zh: '你們為什麼十二點半要關燈？', right: ['So everyone can sleep a little after lunch.', '讓大家吃完午餐可以睡一下。'],
        wrong: [['For about half an hour.', '大概半個小時。', 'wh', '多久'], ['No, they\'re on. It\'s not dark.', '不，燈是開著的，不暗啊。', 'yesno']] },
      { kind: 'yesno', q: 'Is it similar in your office?', zh: '你們公司也差不多嗎？', right: ['No. Back home, we sleep after lunch.', '不一樣。在我們那裡，吃完午餐會睡一下。'],
        wrong: [['Her office is on the fifth floor.', '她的辦公室在五樓。', 'echo', 'office'], ['He works in a similar office.', '他在一間差不多的辦公室上班。', 'subject']] }
    ]
  },
  {
    id: 'd21',
    ep: 21,
    level: 2,
    title: 'On the Same Page',
    title_zh: '在同一頁？',
    cover: '📄',
    scene_zh: '星期二，年度會議第一天。Emma 開會時用了好幾個會議用語。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { ultimately: '說到底、到頭來' },
    words: ['opinion', 'discussion', 'extent', 'conclusion', 'sector'],
    irregular: ['heard'],
    phrases: [
      { en: 'on the same page', zh: '想法一致、有共識', use_zh: '開會或合作前，確定大家理解的是同一件事。跟頁數無關。', ex: 'We talked for an hour, and now we\'re on the same page.', ex_zh: '我們談了一個小時，現在想法一致了。' },
      { en: 'circle back', zh: '之後再回頭談', use_zh: '開會時把一件事先放著，之後再回來討論。後面常接 to：circle back to that。', ex: 'Good question. Let\'s circle back to it after the break.', ex_zh: '好問題。休息之後我們再回頭談這個。' },
      { en: 'touch base', zh: '簡短聯絡一下、碰個面談一下', use_zh: '工作上跟某人簡單談一談、確認進度。後面接 with 某人：touch base with Emma。', ex: 'I\'ll touch base with you on Friday.', ex_zh: '我星期五再跟你聯絡一下。' }
    ],
    notes_zh: '這一集的三個說法都是開會常聽到的話，平常聊天比較少用。on the same page 是「想法一致」，circle back 是「之後再回頭談」，touch base 是「簡短聯絡、談一下」。',
    pages: [
      { scene: '📋 👥 📄', lines: [
        { who: 'Emma', en: 'Okay, everyone. Before we start, let\'s make sure we\'re all on the same page.', zh: '好，各位。開始之前，先確定大家都「在同一頁上」。' },
        { who: 'Kai', en: 'Which page? I only have pages one and two.', zh: '哪一頁？我只有第一頁和第二頁。' },
        { who: 'Ray', en: 'It\'s a saying, Kai. It means we all understand the same thing.', zh: '那是一句慣用語啦，Kai。意思是大家理解的是同一件事。' },
        { who: 'Kai', en: 'Oh. Like the plate. There\'s no real page.', zh: '喔，就跟那個盤子一樣，不是真的有哪一頁。' }
      ] },
      { scene: '🏥 🗣️ 🔁', lines: [
        { who: 'Emma', en: 'Exactly. Our new customer is in the health care sector. They want the new version by June.', zh: '沒錯。我們的新客戶是醫療保健業的，他們要在六月以前拿到新版本。' },
        { who: 'Ray', en: 'In my opinion, June is fine. But we need two more people.', zh: '我的看法是，六月沒問題。不過我們還需要兩個人。' },
        { who: 'Emma', en: 'Good point. Let\'s circle back to that.', zh: '說得有道理。這個我們之後再回頭談。' },
        { who: 'Kai', en: 'Circle back? So we talk about people first, and June later?', zh: '回頭談？所以我們先談人力，之後再談六月？' },
        { who: 'Ray', en: 'No, the other way around. June first. People later. Or never.', zh: '不是，正好相反。先談六月，人力之後再說。或是永遠不談。' }
      ] },
      { scene: '✅ 🤔 🧪', lines: [
        { who: 'Emma', en: 'Not helping, Ray. Okay, good discussion, everyone. So, June it is?', zh: 'Ray，你這樣沒幫上忙喔。好，各位，剛才討論得很好。那就六月囉？' },
        { who: 'Kai', en: 'To some extent, yes. But I have one concern about the tests.', zh: '某種程度上是。不過測試方面，我有一件擔心的事。' },
        { who: 'Emma', en: 'Then let\'s touch base at lunch, just the two of us.', zh: '那我們午餐的時候談一下，就我們兩個。' },
        { who: 'Kai', en: 'Touch base? What do you mean?', zh: 'Touch base？那是什麼意思？' }
      ] },
      { scene: '📝 🤷 🔄', lines: [
        { who: 'Ray', en: 'A short talk. Meeting words. Nobody talks like this at home.', zh: '就是簡短談一下。開會用語啦。在家裡沒有人這樣講話。' },
        { who: 'Kai', en: 'Back home, every meeting has a conclusion. What\'s ours?', zh: '在我們那裡，每個會議都會有個結論。我們這次的結論是什麼？' },
        { who: 'Ray', en: 'Ultimately, June and more meetings. Want to get lunch, Kai?', zh: '說到底，就是六月，還有更多會要開。Kai，要不要一起吃午餐？' }
      ] },
      { scene: '🍔 😄 🚗', lines: [
        { who: 'Kai', en: 'Sorry. I have to touch base with Emma. Let\'s circle back tomorrow.', zh: '抱歉，我要跟 Emma 談一下。我們明天再回頭談。' },
        { who: 'Ray', en: 'Oh no. Two days in America, and he talks like Emma.', zh: '完了。才來美國兩天，他講話就跟 Emma 一樣了。' },
        { who: 'Emma', en: 'I heard that, Ray. Kai, I\'ll drop you off at your hotel after work.', zh: '我聽到了喔，Ray。Kai，下班後我載你回飯店。' },
        { who: 'Kai', en: 'Thanks, Emma. Let\'s touch base in the car.', zh: '謝謝，Emma。我們在車上談一下吧。' }
      ] }
    ],
    quiz: [
      { q: 'By when does the new customer want the new version?', q_zh: '新客戶要在什麼時候以前拿到新版本？', options: ['By June', 'By August', 'By September'], answer: 0, explain_zh: 'Emma 說「They want the new version by June.」，後面大家也一直在講六月。對白裡沒有提到八月或九月。' },
      { q: 'What does Ray say the team needs?', q_zh: 'Ray 說團隊需要什麼？', options: ['Two more people', 'Two more weeks', 'A bigger test room'], answer: 0, explain_zh: 'Ray 說「In my opinion, June is fine. But we need two more people.」，六月可以，但還需要兩個人。他沒有要更多時間，也沒有提到測試室。' },
      { q: 'Why does Kai say no to lunch with Ray?', q_zh: 'Kai 為什麼沒有跟 Ray 去吃午餐？', options: ['He has to talk with Emma.', 'He has to call home.', 'He has to fix a test.'], answer: 0, explain_zh: 'Ray 約 Kai 吃午餐，Kai 說「I have to touch base with Emma.」，因為 Emma 剛說要在午餐時間跟他談測試的事。他擔心的是測試，可是沒有說要去修；也沒有說要打電話回家。' }
    ],
    replies: [
      { kind: 'choice', q: 'Do you want to talk now or after lunch?', zh: '你想現在談，還是午餐後再談？', right: ['After lunch is better for me, I think.', '我覺得午餐後比較好。'],
        wrong: [['Yes, I want to.', '對，我想談。', 'yesno'], ['Thanks. I already had lunch.', '謝謝。我已經吃過午餐了。', 'echo', 'lunch']] },
      { kind: 'what', q: 'What\'s Ray\'s opinion on the June date?', zh: 'Ray 對六月這個時間有什麼看法？', right: ['He thinks June is fine for us.', '他覺得六月對我們來說沒問題。'],
        wrong: [['My sister visits in June. She loves it.', '我妹妹六月會來玩。她很喜歡。', 'echo', 'June'], ['Since last June, I think.', '我想是從去年六月開始的。', 'wh', '從什麼時候']] }
    ]
  },
  {
    id: 'd22',
    ep: 22,
    level: 2,
    title: 'The Third Sentence',
    title_zh: '第三句話',
    cover: '🎤',
    scene_zh: '星期三，年度會議。輪到 Kai 上台報告，螢幕卻突然黑掉了。',
    names: ['Kai', 'Emma', 'Ray'],
    gloss: { nervous: '緊張的', regardless: '不管怎樣、無論如何', cable: '電線、纜線' },
    words: ['trial', 'director', 'senior', 'attention', 'financial'],
    irregular: ['went', 'found', 'took'],
    phrases: [
      { en: 'go well', zh: '進行得順利', use_zh: '問或說一件事的結果好不好：Did it go well?（順利嗎？）It went well.（很順利。）', ex: 'I hope your interview goes well tomorrow.', ex_zh: '希望你明天面試順利。' },
      { en: 'you\'ve got this', zh: '你可以的、你一定沒問題', use_zh: '在對方要上場、要做一件難事之前，幫他打氣。比 Good luck 更有「我相信你做得到」的意思。', ex: 'Don\'t worry about the test. You\'ve got this.', ex_zh: '別擔心考試，你一定沒問題的。' },
      { en: 'here goes', zh: '要開始了、豁出去了', use_zh: '自己要開始做一件有點緊張、沒把握的事之前說。', ex: 'Okay, here goes. I\'m calling her now.', ex_zh: '好，豁出去了。我現在就打給她。' }
    ],
    pages: [
      { scene: '🎤 🧪 ✅', lines: [
        { who: 'Emma', en: 'Kai, you\'re next. Did the trial run go well?', zh: 'Kai，下一個就是你。預演順利嗎？' },
        { who: 'Kai', en: 'Yes. I tried it twice this morning. The screen and I are on the same page.', zh: '順利。我今天早上試了兩次。螢幕跟我很有共識。' },
        { who: 'Ray', en: 'Good, because the director is in the front row. With all the senior managers.', zh: '很好，因為總監就坐在第一排。所有的高階主管也都在。' },
        { who: 'Kai', en: 'The director? Now I\'m nervous again.', zh: '總監？我現在又緊張起來了。' }
      ] },
      { scene: '🖥️ ⬛ 😨', lines: [
        { who: 'Emma', en: 'Everyone, may I have your attention, please? Next up is Kai, from our Taipei team.', zh: '各位，麻煩注意這邊一下。接下來是我們台北團隊的 Kai。' },
        { who: 'Kai', en: 'Wait. Emma, the screen just went black!', zh: '等一下。Emma，螢幕突然黑掉了！' },
        { who: 'Ray', en: 'Hang on. I\'ll fix it. Give me a second.', zh: '等一下，我來修。給我一秒鐘。' },
        { who: 'Emma', en: 'We don\'t have time. Regardless, you\'re next. Can you start without slides?', zh: '我們沒有時間了。不管怎樣，下一個就是你。你可以不用投影片就開始嗎？' }
      ] },
      { scene: '💪 🗣️ 👀', lines: [
        { who: 'Kai', en: 'Without slides? No way. Not in front of the director.', zh: '不用投影片？不行啦。總監就坐在前面耶。' },
        { who: 'Emma', en: 'You know this work better than anyone here. You\'ve got this.', zh: '這些工作你比在場的任何人都清楚。你一定沒問題的。' },
        { who: 'Kai', en: 'Okay. Here goes.', zh: '好。豁出去了。' }
      ] },
      { scene: '😂 👏 🌟', lines: [
        { who: 'Ray', en: 'Kai! You opened with the third sentence!', zh: 'Kai！你一開場就用了第三句話！' },
        { who: 'Kai', en: 'I did. Hello, everyone. I\'m a little nervous today. It was true.', zh: '對啊。「大家好，我今天有點緊張。」這是實話。' },
        { who: 'Emma', en: 'Everybody laughed, and then everybody listened. The director loved it.', zh: '大家都笑了，然後大家都很專心聽。總監很喜歡。' },
        { who: 'Ray', en: 'Even the financial planning team wants your notes. And they never want anything.', zh: '連財務規劃團隊都想要你的講稿。他們從來不跟人要東西的。' }
      ] },
      { scene: '🔌 📱 😄', lines: [
        { who: 'Kai', en: 'Thanks. Ray, what happened to the screen?', zh: '謝謝。Ray，螢幕到底怎麼了？' },
        { who: 'Ray', en: 'Good news, I found the problem. Bad news, it was me.', zh: '好消息，我找到問題了。壞消息，問題就是我。' },
        { who: 'Emma', en: 'You? How?', zh: '你？怎麼會？' },
        { who: 'Ray', en: 'My phone was dying. So I took the screen\'s cable to charge it.', zh: '我的手機快沒電了，所以我把螢幕的線拿去充電。' },
        { who: 'Kai', en: 'So you fix things. But sometimes you break them first.', zh: '所以你負責修東西。不過有時候是你自己先弄壞的。' }
      ] }
    ],
    quiz: [
      { q: 'How many times did Kai do the trial run that morning?', q_zh: '那天早上 Kai 預演了幾次？', options: ['Twice', 'Once', 'Five times'], answer: 0, explain_zh: 'Emma 問預演順不順利，Kai 說「I tried it twice this morning.」。對白裡沒有說一次或五次。' },
      { q: 'Which team does Ray say wants Kai\'s notes?', q_zh: 'Ray 說哪一個團隊想要 Kai 的講稿？', options: ['The financial planning team', 'The customer support team', 'The product design team'], answer: 0, explain_zh: 'Ray 說「Even the financial planning team wants your notes. And they never want anything.」，是財務規劃團隊。對白裡沒有提到客服團隊或產品設計團隊。' },
      { q: 'Why did the screen go black?', q_zh: '螢幕為什麼會突然黑掉？', options: ['Ray took its cable to charge his phone.', 'Ray took its cable to play music in the kitchen.', 'Ray tried to fix it and broke it.'], answer: 0, explain_zh: 'Ray 說「My phone was dying. So I took the screen\'s cable to charge it.」，他把螢幕的線拿去給手機充電了。對白裡沒有說他拿線去廚房放音樂；Ray 說要修是螢幕黑掉之後的事，不是他修壞的。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Did the trial run go well?', zh: '預演順利嗎？', right: ['Yes. We tried it twice this morning.', '順利，我們今天早上試了兩次。'],
        wrong: [['Ray will run there after lunch.', 'Ray 午餐後會跑步去那裡。', 'echo', 'run'], ['Yes, it will go well tomorrow morning.', '會，明天早上會很順利。', 'tense', '問的是已經試過的那一次']] },
      { kind: 'statement', q: 'You\'ve got this, Kai.', zh: '你一定沒問題的，Kai。', right: ['I hope you\'re right.', '希望你說得對。'],
        wrong: [['I got this shirt in Taipei.', '這件襯衫是我在台北買的。', 'echo', 'got'], ['We have this one too. It\'s blue.', '我們也有這一個，是藍色的。', 'echo', 'this']] }
    ]
  },
  {
    id: 'd23',
    ep: 23,
    level: 2,
    title: 'Ray\'s Kitchen',
    title_zh: 'Ray 下廚',
    cover: '🐟',
    scene_zh: '星期四晚上，Kai 和 Emma 到 Ray 家吃晚餐。這次換 Ray 下廚。',
    names: ['Kai', 'Ray', 'Emma', 'Lin'],
    gloss: {},
    words: ['nurse', 'fill', 'roll', 'influence', 'property'],
    irregular: ['ate', 'came'],
    phrases: [
      { en: 'no need', zh: '不用了、不必', use_zh: '客氣地告訴對方不用麻煩。比 You don\'t need to 簡短。', ex: 'No need to wait for me. I\'ll be late.', ex_zh: '不用等我，我會晚到。' },
      { en: 'that\'s why', zh: '所以才…、就是因為這樣', use_zh: '說明前面那件事就是原因：She\'s a nurse. That\'s why she works nights.', ex: 'I missed the bus. That\'s why I\'m late.', ex_zh: '我沒趕上公車，所以才遲到。' },
      { en: 'tell me the truth', zh: '老實告訴我', use_zh: '希望對方說真話，就算答案不好聽。常用在問別人的意見時。', ex: 'Tell me the truth. Do you like my new shirt?', ex_zh: '老實告訴我，你喜歡我的新襯衫嗎？' }
    ],
    pages: [
      { scene: '🚪 👟 🍵', lines: [
        { who: 'Ray', en: 'Emma! Kai! Come in, come in. Kai, make yourself at home.', zh: 'Emma！Kai！快進來。Kai，別客氣，當自己家。' },
        { who: 'Kai', en: 'Thanks for having me. This tea is from Lin. Should I take my shoes off?', zh: '謝謝你邀請我。這茶是 Lin 送的。我要脫鞋嗎？' },
        { who: 'Ray', en: 'No need. Keep them on. But thanks for asking.', zh: '不用，穿著就好。不過謝謝你先問一聲。' },
        { who: 'Emma', en: 'Your place is so quiet tonight, Ray. Where\'s your wife?', zh: 'Ray，你家今天晚上好安靜。你太太呢？' }
      ] },
      { scene: '🏥 🌙 🍳', lines: [
        { who: 'Ray', en: 'At work. She\'s a nurse, Kai. She works nights this week. So tonight, I\'m the cook.', zh: '在上班。Kai，她是護理師，這個星期上夜班。所以今天晚上我下廚。' },
        { who: 'Emma', en: 'That\'s why I ate before I came.', zh: '所以我才先吃過再來。' },
        { who: 'Ray', en: 'Very funny. Wait until you see the fish.', zh: '很好笑喔。等你們看到那條魚再說。' },
        { who: 'Kai', en: 'Fish? You cook fish?', zh: '魚？你會煮魚？' }
      ] },
      { scene: '🐟 🍵 😮', lines: [
        { who: 'Ray', en: 'Tonight I do. Here goes. Fill your plates. There are rolls on the table too.', zh: '今天晚上就會。豁出去了。盤子裝滿吧，桌上還有小餐包。' },
        { who: 'Kai', en: 'Wait. This tastes just like Lin\'s tea fish.', zh: '等一下。這吃起來跟 Lin 的茶香魚一模一樣。' },
        { who: 'Ray', en: 'That\'s because it\'s Lin\'s tea fish. She walked me through it on a video call.', zh: '因為這就是 Lin 的茶香魚。她用視訊一步一步教我的。' },
        { who: 'Emma', en: 'When? You two are twelve hours apart.', zh: '什麼時候？你們兩個相隔十二個小時耶。' },
        { who: 'Ray', en: 'Monday night for me. Tuesday morning for her. She\'s a great teacher.', zh: '我這邊是星期一晚上，她那邊是星期二早上。她很會教。' }
      ] },
      { scene: '🤝 🌳 🏡', lines: [
        { who: 'Emma', en: 'Lin is a good influence on you, Ray. You never cook.', zh: 'Lin 對你的影響真好，Ray。你從來不下廚的。' },
        { who: 'Ray', en: 'For Kai, I cook. He showed us his city. I can show him my kitchen.', zh: '為了 Kai，我願意下廚。他帶我們看了他的城市，我也可以帶他看看我的廚房。' },
        { who: 'Kai', en: 'And your yard. It\'s huge. Is all of this yours?', zh: '還有你的院子，好大喔。這些全都是你的嗎？' },
        { who: 'Ray', en: 'The whole property, up to that big tree. Help yourself to more fish.', zh: '整塊地都是，一直到那棵大樹。魚再多夾一點，別客氣。' }
      ] },
      { scene: '🍽️ 🤫 😄', lines: [
        { who: 'Emma', en: 'Look at Kai. He hasn\'t said a word since his second plate.', zh: '你看 Kai。夾了第二盤之後，他就一句話都沒說了。' },
        { who: 'Ray', en: 'Is it bad? Tell me the truth.', zh: '很難吃嗎？老實告訴我。' },
        { who: 'Kai', en: 'It\'s wonderful. Lin says a quiet guest is the best thing a cook can hear.', zh: '超好吃的。Lin 說，對煮飯的人來說，客人安靜吃飯就是最好的讚美。' }
      ] }
    ],
    quiz: [
      { q: 'Why is Ray the cook tonight?', q_zh: '為什麼今天晚上是 Ray 下廚？', options: ['His wife works nights this week.', 'His wife is sick this week.', 'His wife is visiting her mother this week.'], answer: 0, explain_zh: 'Ray 說「At work. She\'s a nurse, Kai. She works nights this week. So tonight, I\'m the cook.」，太太是護理師，這星期上夜班。她沒有生病，對白裡也沒有說她回娘家。' },
      { q: 'Besides the fish, what does Ray say is on the table?', q_zh: '除了魚，Ray 說桌上還有什麼？', options: ['Some rolls', 'Some chips', 'Some greens'], answer: 0, explain_zh: 'Ray 說「Fill your plates. There are rolls on the table too.」，桌上還有小餐包。對白裡沒有提到洋芋片或青菜。' },
      { q: 'How did Lin teach Ray to make the fish?', q_zh: 'Lin 是怎麼教 Ray 做這道魚的？', options: ['On a video call', 'In a long voice message', 'In a note she sent with Kai'], answer: 0, explain_zh: 'Ray 說「She walked me through it on a video call.」，還說是他的星期一晚上、Lin 的星期二早上。Kai 帶來的是 Lin 送的茶，沒有紙條；對白裡也沒有提到語音訊息。' }
    ],
    replies: [
      { kind: 'yesno', q: 'Should Kai take his shoes off?', zh: 'Kai 要脫鞋嗎？', right: ['No need. He can keep them on.', '不用，他穿著就好。'],
        wrong: [['I like your shoes. Are they new?', '我喜歡你的鞋子。是新的嗎？', 'echo', 'shoes'], ['I took my shoes off at the door.', '我在門口就把鞋子脫了。', 'subject']] },
      { kind: 'statement', q: 'Help yourself to more fish.', zh: '魚再多夾一點，別客氣。', right: ['Thanks, I will. It\'s really wonderful.', '謝謝，我會自己來。真的很好吃。'],
        wrong: [['Thanks for all your help.', '謝謝你幫了這麼多忙。', 'echo', 'help'], ['Lin cooked it all herself.', '那全部是 Lin 自己煮的。', 'subject']] }
    ]
  },
  {
    id: 'd24',
    ep: 24,
    level: 2,
    title: 'Welcome Home',
    title_zh: '歡迎回家',
    cover: '🥞',
    scene_zh: '星期天凌晨四點，台北的家。剛回國的 Kai 睡不著，Lin 也醒了。',
    names: ['Kai', 'Lin', 'Emma', 'Ray'],
    gloss: { jet: '噴射機（jet lag：長途飛行後的時差疲倦）', lag: '落後（jet lag：長途飛行後的時差疲倦）' },
    words: ['statement', 'demand', 'experience', 'beyond', 'decide'],
    irregular: ['said', 'saw', 'told'],
    phrases: [
      { en: 'tell me everything', zh: '通通說給我聽、我全都要聽', use_zh: '對方剛旅行回來、剛發生大事時，表示你很想聽細節。', ex: 'You met him? Tell me everything!', ex_zh: '你見到他了？快說，我全都要聽！' },
      { en: 'welcome home', zh: '歡迎回家', use_zh: '家人或朋友出遠門回來時說。也可以說 Welcome back.（歡迎回來），辦公室、學校都可以用。', ex: 'Welcome home! How was your trip?', ex_zh: '歡迎回家！這趟旅行怎麼樣？' },
      { en: 'it\'s good to be back', form: 'good to be back', zh: '回來真好', use_zh: '出遠門回到家、回到熟悉的地方時說。', ex: 'It was a long trip. It\'s good to be back.', ex_zh: '這趟出門好久，回來真好。' }
    ],
    pages: [
      { scene: '🏠 🕓 🌙', lines: [
        { who: 'Lin', en: 'Kai? It\'s four in the morning. Why are you up?', zh: 'Kai？現在凌晨四點耶。你怎麼醒著？' },
        { who: 'Kai', en: 'Jet lag again. My body thinks it\'s afternoon. That\'s why I\'m up.', zh: '又是時差。我的身體以為現在是下午，所以我才醒著。' },
        { who: 'Lin', en: 'Then tell me everything. On our calls you only said fine. Did your talk really go well?', zh: '那你通通說給我聽。打電話的時候你都只說「還好」。你的報告真的順利嗎？' },
        { who: 'Kai', en: 'Better than well. The screen died, but the third sentence worked.', zh: '何止順利。螢幕掛了，不過第三句話很管用。' }
      ] },
      { scene: '📋 💳 🏆', lines: [
        { who: 'Lin', en: 'And Ray\'s list? I saw your card statement. A lot of food.', zh: '那 Ray 的清單呢？我看到你的信用卡帳單了，買了好多吃的。' },
        { who: 'Kai', en: 'Thirty-one things. One more than Ray in Taipei.', zh: '三十一樣。比 Ray 在台北多一樣。' },
        { who: 'Lin', en: 'Thirty-one? That\'s beyond my expectations. Did you tell him?', zh: '三十一樣？遠遠超出我的預期了。你有跟他說嗎？' },
        { who: 'Kai', en: 'I told him every day. The whole office knows.', zh: '我每天都跟他說。整間辦公室都知道了。' }
      ] },
      { scene: '📱 ▶️ 📣', lines: [
        { who: 'Lin', en: 'Your phone. A voice message from Emma. It\'s afternoon there.', zh: '你的手機響了。Emma 傳語音訊息來了。她那邊是下午。' },
        { who: 'Emma', en: 'Hi, Kai! Big news. The company decided to send me to Taipei for three months!', zh: '嗨，Kai！大消息。公司決定派我去台北三個月！' },
        { who: 'Kai', en: 'Three months! Wait, let me pause it.', zh: '三個月！等一下，我先按暫停。' },
        { who: 'Lin', en: 'You paused her first message too. Six times.', zh: '她第一則訊息你也按了暫停。按了六次。' },
        { who: 'Kai', en: 'Only once this time. This is big news.', zh: '這次只按一次。這是大消息耶。' }
      ] },
      { scene: '🍵 📈 🤝', lines: [
        { who: 'Emma', en: 'And Ray wants more of Lin\'s tea. It\'s in high demand here. Let\'s touch base on Monday!', zh: '對了，Ray 還想再要一些 Lin 的茶。那茶在這裡超搶手的。我們星期一再聯絡！' },
        { who: 'Lin', en: 'Three months. Then we can have her over every Friday.', zh: '三個月耶。那我們每個星期五都可以請她來家裡吃飯。' },
        { who: 'Kai', en: 'And who washes the dishes every Friday?', zh: '那每個星期五誰洗碗？' }
      ] },
      { scene: '🥞 🏮 😄', lines: [
        { who: 'Lin', en: 'Let\'s circle back to that. So, how was the whole experience?', zh: '這個我們之後再回頭談。那這次出差，整體的經驗怎麼樣？' },
        { who: 'Kai', en: 'Wonderful. But nothing was open at four there. What\'s open at four here?', zh: '很棒。不過在那邊，凌晨四點什麼都沒開。這裡四點有什麼開著？' },
        { who: 'Lin', en: 'In Taipei? The breakfast shop on our street. Welcome home, Kai.', zh: '在台北？我們這條街上的早餐店。歡迎回家，Kai。' },
        { who: 'Kai', en: 'It\'s good to be back. Let\'s go. Breakfast is on me.', zh: '回來真好。走吧，早餐我請。' }
      ] }
    ],
    quiz: [
      { q: 'When does Emma want to touch base with Kai?', q_zh: 'Emma 想什麼時候跟 Kai 聯絡？', options: ['On Monday', 'On Tuesday', 'On Friday'], answer: 0, explain_zh: 'Emma 的訊息最後說「Let\'s touch base on Monday!」。星期五是 Lin 說可以請 Emma 來家裡吃飯的日子，不是聯絡的日子；對白裡沒有提到星期二。' },
      { q: 'How long will Emma be in Taipei?', q_zh: 'Emma 會在台北待多久？', options: ['Three months', 'Four months', 'About a year'], answer: 0, explain_zh: 'Emma 說「The company decided to send me to Taipei for three months!」，Kai 和 Lin 也都重複了 Three months。對白裡沒有提到四個月或一年左右。' },
      { q: 'What does Emma say Ray wants?', q_zh: 'Emma 說 Ray 想要什麼？', options: ['More of Lin\'s tea', 'A cooking lesson from Lin', 'A visit from Lin'], answer: 0, explain_zh: 'Emma 說「And Ray wants more of Lin\'s tea. It\'s in high demand here.」。這則訊息沒有說他要上做菜的課，也沒有說要 Lin 去美國。' }
    ],
    replies: [
      { kind: 'why', q: 'Why are you up at four in the morning?', zh: '你怎麼凌晨四點就醒了？', right: ['I\'m still on American time.', '我的身體還在美國時間。'],
        wrong: [['Since about three. I can\'t remember.', '大概從三點吧，我記不太清楚。', 'wh', '從什麼時候'], ['Yes, I\'m going up now.', '對，我現在要上樓了。', 'echo', 'up']] },
      { kind: 'statement', q: 'Welcome home! We missed you.', zh: '歡迎回家！我們好想你。', right: ['Thanks. It\'s good to be back.', '謝謝，回來真好。'],
        wrong: [['I missed the bus this morning.', '我今天早上沒趕上公車。', 'echo', 'miss'], ['No, I\'m coming home on Friday.', '不，我星期五才回家。', 'tense', '對方說的是你現在已經回來了']] }
    ]
  }
]
