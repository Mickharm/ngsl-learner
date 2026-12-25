/**
 * v9.0 — 拼字規律: 20 short lessons, each on one link between a sound and its letters.
 *
 * For learners who can say a word but not spell it. The order is by use: links that carry many common words and
 * that they get wrong come first, long and short words take turns.
 *
 *   sound   what is heard, IPA as in words.seed.json (weak and long vowels are written in more than one way there;
 *           scripts/test-spelling-units.mjs evens them out). A unit with several sounds lists them, and
 *           `sounds` says which spelling has which.
 *   pats    the spellings the unit teaches: `i_e` is i … silent e, the rest stand together in the word
 *   rivals  spellings it does not teach, but that a learner might write for the same sound
 *   vs      for each pat, the wrong spellings to offer, the most tempting first
 *   words   pat = the letters of w that make the sound, at their first place in it; sub = the line that explains it.
 *           Common words first. not = spellings never to offer for this word: they make another word (coat, cote)
 *           or an accepted variant (license, licence).
 *   odd     well-known words that go against the unit: to show, not to ask (only the piles of sp07 do)
 *
 * rule (the card), subs (the line after a mistake) and notes have their English in `backticks`; between slashes is
 * a sound. The tip of a sub has to be enough to answer every word filed under it.
 *
 * A pat is one sound chunk (n·igh·t) or lies inside a syllable (de·ci·sion). The doubled letters of sp07 stand on
 * both sides of a syllable break by nature (hap·py): ask those by letters, not by chunk.
 */

const UNITS = [
  {
    id: 'sp01', title: '字尾的 e：a_e、i_e、o_e', sound: 'eɪ, aɪ, oʊ',
    pats: ['a_e', 'i_e', 'o_e'], rivals: ['ae', 'ai', 'ie', 'y_e', 'oe', 'oa'],
    sounds: { a_e: 'eɪ', i_e: 'aɪ', o_e: 'oʊ' },
    vs: { a_e: ['ae', 'ai'], i_e: ['ie', 'y_e'], o_e: ['oe', 'oa'] },
    rule: [
      '字尾的 `e` 不出聲，卻讓前面的母音念自己的名字',
      '`name` 聽到 `A`，`time` 聽到 `I`，`home` 聽到 `O`',
      '順序不要換：母音、子音、`e`，像 `cr-i-m-e`'
    ],
    subs: {
      a: '聽到字母 `A` 的音 → `a`、子音、最後加 `e`：`name`',
      b: '聽到字母 `I` 的音 → `i`、子音、最後加 `e`：`time`',
      c: '聽到字母 `O` 的音 → `o`、子音、最後加 `e`：`home`'
    },
    words: [
      { w: 'make', pat: 'a_e', sub: 'a' }, { w: 'time', pat: 'i_e', sub: 'b' },
      { w: 'life', pat: 'i_e', sub: 'b' }, { w: 'place', pat: 'a_e', sub: 'a' },
      { w: 'home', pat: 'o_e', sub: 'c' }, { w: 'state', pat: 'a_e', sub: 'a' },
      { w: 'name', pat: 'a_e', sub: 'a' }, { w: 'face', pat: 'a_e', sub: 'a' },
      { w: 'hope', pat: 'o_e', sub: 'c' }, { w: 'price', pat: 'i_e', sub: 'b' },
      { w: 'decide', pat: 'i_e', sub: 'b' }, { w: 'note', pat: 'o_e', sub: 'c' },
      { w: 'drive', pat: 'i_e', sub: 'b' }, { w: 'game', pat: 'a_e', sub: 'a' },
      { w: 'phone', pat: 'o_e', sub: 'c' }, { w: 'nice', pat: 'i_e', sub: 'b' },
      { w: 'vote', pat: 'o_e', sub: 'c' }, { w: 'space', pat: 'a_e', sub: 'a' },
      { w: 'size', pat: 'i_e', sub: 'b' }, { w: 'alone', pat: 'o_e', sub: 'c' },
      { w: 'smile', pat: 'i_e', sub: 'b' }, { w: 'crime', pat: 'i_e', sub: 'b' },
      { w: 'decade', pat: 'a_e', sub: 'a' }, { w: 'smoke', pat: 'o_e', sub: 'c' }
    ],
    odd: [
      { w: 'have', note: '有 `e`，`a` 卻念短短的 /æ/' },
      { w: 'give', note: '有 `e`，`i` 卻念短短的 /ɪ/' },
      { w: 'come', note: '`o` 念 /ʌ/，`some` 也是' },
      { w: 'move', note: '`o` 念 /uː/' }
    ]
  },
  {
    id: 'sp02', title: '字尾 tion 和 sion', sound: 'ʃən, ʒən',
    pats: ['tion', 'sion'], rivals: ['cian', 'tian', 'sian'],
    vs: { tion: ['sion', 'cian', 'tian'], sion: ['tion', 'cian', 'sian'] },
    rule: [
      '尾音 /ʃən/ 像「遜」，先猜 `tion`',
      '尾音 /ʒən/ 像「任」，喉嚨會震，寫 `sion`',
      '前一塊用 `s` 收尾，也寫 `sion`：`ses-sion`'
    ],
    subs: {
      a: '像「遜」的 /ʃən/ → 先猜 `tion`：`posi-tion`',
      b: '像「任」的 /ʒən/，喉嚨會震 → 寫 `sion`：`deci-sion`',
      c: '/ʃən/ 前面有 /k/ → `c` 也要寫：`ac-tion`',
      d: '前面是短短的 `e` 或 `u` → 前一塊加 `s`，再寫 `sion`：`ses-sion`'
    },
    words: [
      { w: 'information', pat: 'tion', sub: 'a' }, { w: 'position', pat: 'tion', sub: 'a' },
      { w: 'situation', pat: 'tion', sub: 'a' }, { w: 'decision', pat: 'sion', sub: 'b' },
      { w: 'action', pat: 'tion', sub: 'c' }, { w: 'education', pat: 'tion', sub: 'a' },
      { w: 'mention', pat: 'tion', sub: 'a' }, { w: 'attention', pat: 'tion', sub: 'a' },
      { w: 'section', pat: 'tion', sub: 'c' }, { w: 'function', pat: 'tion', sub: 'c' },
      { w: 'production', pat: 'tion', sub: 'c' }, { w: 'discussion', pat: 'sion', sub: 'd' },
      { w: 'solution', pat: 'tion', sub: 'a' }, { w: 'television', pat: 'sion', sub: 'b' },
      { w: 'conclusion', pat: 'sion', sub: 'b' }, { w: 'professional', pat: 'sion', sub: 'd' },
      { w: 'direction', pat: 'tion', sub: 'c' }, { w: 'version', pat: 'sion', sub: 'b' },
      { w: 'expression', pat: 'sion', sub: 'd' }, { w: 'occasion', pat: 'sion', sub: 'b' },
      { w: 'provision', pat: 'sion', sub: 'b' }, { w: 'session', pat: 'sion', sub: 'd' },
      { w: 'impression', pat: 'sion', sub: 'd' }, { w: 'foundation', pat: 'tion', sub: 'a' }
    ],
    odd: [
      { w: 'question', note: '`tion` 念 /tʃən/，因為前面是 `s`' },
      { w: 'equation', note: '寫 `tion`，卻念 /ʒən/' },
      { w: 'fashion', note: '尾巴寫 `shion`' },
      { w: 'ocean', note: '尾巴寫 `cean`' }
    ]
  },
  {
    id: 'sp03', title: 'or、ore、our、oar 念 /ɔːr/', sound: 'ɔːr',
    pats: ['or', 'ore', 'our', 'oar', 'ar'], rivals: ['oor'],
    vs: { or: ['oar', 'our', 'oor'], ore: ['or', 'oar', 'our'], our: ['or', 'oar', 'oor'], oar: ['or', 'our', 'oor'], ar: ['or', 'oar', 'our'] },
    rule: [
      '聽到 /ɔːr/：中間先猜 `or`，字尾先猜 `ore`',
      '`course` 裡面有 `our`，`board` 裡面有 `oar`（船槳）',
      '前面是 `w` 的音，改寫 `ar`：`war`、`warm`'
    ],
    subs: {
      a: '不在字尾 → 先猜 `or`：`order`、`north`',
      b: '在字的最後 → 先猜 `ore`：`more`、`store`',
      c: '記這幾個：`course`、`court`、`source` 用 `our`，`board` 用 `oar`',
      d: '前面是 `w` 的音 → 寫 `ar`：`war`、`warm`、`quarter`'
    },
    words: [
      { w: 'more', pat: 'ore', sub: 'b' }, { w: 'before', pat: 'ore', sub: 'b' },
      { w: 'course', pat: 'our', sub: 'c', not: ['oar'] }, { w: 'report', pat: 'or', sub: 'a' },
      { w: 'important', pat: 'or', sub: 'a' }, { w: 'order', pat: 'or', sub: 'a' },
      { w: 'force', pat: 'or', sub: 'a' }, { w: 'short', pat: 'or', sub: 'a' },
      { w: 'morning', pat: 'or', sub: 'a', not: ['our'] }, { w: 'war', pat: 'ar', sub: 'd' },
      { w: 'court', pat: 'our', sub: 'c' }, { w: 'store', pat: 'ore', sub: 'b' },
      { w: 'source', pat: 'our', sub: 'c' }, { w: 'board', pat: 'oar', sub: 'c' },
      { w: 'score', pat: 'ore', sub: 'b', not: ['our'] }, { w: 'quarter', pat: 'ar', sub: 'd' },
      { w: 'resource', pat: 'our', sub: 'c' }, { w: 'warm', pat: 'ar', sub: 'd', not: ['or'] },
      { w: 'warn', pat: 'ar', sub: 'd', not: ['or'] }, { w: 'horse', pat: 'or', sub: 'a', not: ['oar'] },
      { w: 'north', pat: 'or', sub: 'a' }, { w: 'award', pat: 'ar', sub: 'd' },
      { w: 'ignore', pat: 'ore', sub: 'b' }, { w: 'explore', pat: 'ore', sub: 'b' }
    ],
    odd: [
      { w: 'door', note: '寫 `oor`，`floor` 也是' },
      { w: 'floor', note: '寫 `oor`，`door` 也是' },
      { w: 'for', note: '小字 `for`、`or` 不加 `e`；`four` 寫 `our`' }
    ]
  },
  {
    id: 'sp04', title: 'igh 念 /aɪ/', sound: 'aɪ',
    pats: ['igh', 'i_e', 'y'], rivals: ['ie', 'ei'],
    vs: { igh: ['ie', 'i_e', 'ei'], i_e: ['igh', 'ie', 'ei'], y: ['igh', 'ie', 'ei'] },
    rule: [
      '聽到 /aɪt/，先猜 `ight`：`light`、`night`',
      '順序記 `I Go Home`：`i`、`g`、`h`，`gh` 不出聲',
      '/aɪ/ 在字的最後，寫 `y`：`try`、`sky`'
    ],
    subs: {
      a: '後面是 `t` → 先猜 `igh`，順序是 `I Go Home`：`night`',
      b: '這幾個寫 `ite`：`white`、`quite`、`invite`、`despite`',
      c: '/aɪ/ 在字的最後 → 寫 `y`：`try`、`sky`'
    },
    words: [
      { w: 'try', pat: 'y', sub: 'c' }, { w: 'why', pat: 'y', sub: 'c' },
      { w: 'might', pat: 'igh', sub: 'a', not: ['i_e'] }, { w: 'night', pat: 'igh', sub: 'a', not: ['i_e'] },
      { w: 'quite', pat: 'i_e', sub: 'b', not: ['ie'] }, { w: 'light', pat: 'igh', sub: 'a', not: ['i_e'] },
      { w: 'white', pat: 'i_e', sub: 'b' }, { w: 'fight', pat: 'igh', sub: 'a' },
      { w: 'apply', pat: 'y', sub: 'c' }, { w: 'despite', pat: 'i_e', sub: 'b' },
      { w: 'supply', pat: 'y', sub: 'c' }, { w: 'fly', pat: 'y', sub: 'c' }, { w: 'invite', pat: 'i_e', sub: 'b' },
      { w: 'reply', pat: 'y', sub: 'c' }, { w: 'cry', pat: 'y', sub: 'c' }, { w: 'flight', pat: 'igh', sub: 'a' },
      { w: 'tonight', pat: 'igh', sub: 'a', not: ['i_e'] }, { w: 'bright', pat: 'igh', sub: 'a' },
      { w: 'sky', pat: 'y', sub: 'c' }, { w: 'delight', pat: 'igh', sub: 'a' },
      { w: 'slight', pat: 'igh', sub: 'a' }, { w: 'tight', pat: 'igh', sub: 'a' }
    ],
    odd: [
      { w: 'high', note: '`igh` 在字的最後，後面沒有 `t`' },
      { w: 'height', note: '多一個 `e`：`h-eigh-t`' },
      { w: 'buy', note: '寫 `uy`，`guy` 也是' },
      { w: 'write', note: '和 `right` 同音，寫字的是 `write`' }
    ]
  },
  {
    id: 'sp05', title: '聽不清楚的母音：拼字音', sound: 'ə, r',
    pats: ['i', 'er', 'o', 'a'], rivals: ['e', 'u', 'r', 'ar', 'ur'],
    sounds: { i: 'ə', er: 'r', o: 'ə', a: 'ə' },
    vs: { i: ['e', 'a', 'u'], er: ['r', 'ar', 'ur'], o: ['e', 'a', 'u'], a: ['e', 'u', 'o'] },
    rule: [
      '很輕的母音聽起來都像 /ə/，光聽猜不出字母',
      '記字時心裡照字母念一遍，這叫「拼字音」',
      '像這樣記：`sec-ond`、`fam-i-ly`、`sep-a-rate`'
    ],
    subs: {
      a: '這組心裡念 `i`：`fam-i-ly`、`pol-i-cy`',
      b: '`er` 幾乎聽不到，心裡要念出來：`dif-fer-ent`',
      c: '這組心裡念 `o`：`sec-ond`、`his-to-ry`',
      d: '這組心裡念 `a`：`com-pa-ny`、`sep-a-rate`'
    },
    words: [
      { w: 'company', pat: 'a', sub: 'd' }, { w: 'interest', pat: 'er', sub: 'b' },
      { w: 'different', pat: 'er', sub: 'b' }, { w: 'woman', pat: 'a', sub: 'd', not: ['e'] },
      { w: 'family', pat: 'i', sub: 'a' }, { w: 'second', pat: 'o', sub: 'c' },
      { w: 'person', pat: 'o', sub: 'c' }, { w: 'probably', pat: 'a', sub: 'd' },
      { w: 'several', pat: 'er', sub: 'b' }, { w: 'develop', pat: 'o', sub: 'c' },
      { w: 'history', pat: 'o', sub: 'c' }, { w: 'policy', pat: 'i', sub: 'a' },
      { w: 'general', pat: 'er', sub: 'b' }, { w: 'community', pat: 'i', sub: 'a' },
      { w: 'customer', pat: 'o', sub: 'c' }, { w: 'quality', pat: 'i', sub: 'a' },
      { w: 'security', pat: 'i', sub: 'a' }, { w: 'evidence', pat: 'i', sub: 'a' },
      { w: 'average', pat: 'er', sub: 'b' }, { w: 'recognize', pat: 'o', sub: 'c' },
      { w: 'holiday', pat: 'i', sub: 'a' }, { w: 'husband', pat: 'a', sub: 'd' },
      { w: 'separate', pat: 'a', sub: 'd' }, { w: 'federal', pat: 'er', sub: 'b' }
    ],
    odd: [
      { w: 'minute', note: '念 /ˈmɪnɪt/，心裡念 `min-ute`' },
      { w: 'chocolate', note: '中間的 `o` 不出聲：`choc-o-late`' },
      { w: 'vegetable', note: '中間的 `e` 不出聲：`veg-e-table`' }
    ]
  },
  {
    id: 'sp06', title: 'ee、ea、ie 念 /iː/', sound: 'iː',
    pats: ['ee', 'ea', 'ie'], rivals: ['e_e', 'ei'],
    vs: { ee: ['ea', 'ie', 'e_e'], ea: ['ee', 'ie', 'ei'], ie: ['ee', 'ea', 'ei'] },
    rule: [
      '聽到 /iː/，多半是 `ee` 或 `ea`，用句子分組記',
      '`feel free`、`deep sleep` 是 `ee`，`eat a meal` 是 `ea`',
      '`f`、`v` 前面常寫 `ie`：`chief`、`believe`'
    ],
    subs: {
      a: '`ee` 記一句：`I feel free under a tree. I need deep sleep.`',
      b: '`ea` 記一句：`Please eat a cheap meal at the beach.`',
      c: '`ea` 記一句：`The teacher speaks. We read and repeat.`',
      d: '後面是 `f`、`v` → 常寫 `ie`：`chief`、`believe`'
    },
    words: [
      { w: 'need', pat: 'ee', sub: 'a' }, { w: 'feel', pat: 'ee', sub: 'a' },
      { w: 'read', pat: 'ea', sub: 'c', not: ['ee'] }, { w: 'believe', pat: 'ie', sub: 'd' },
      { w: 'speak', pat: 'ea', sub: 'c' }, { w: 'free', pat: 'ee', sub: 'a' },
      { w: 'please', pat: 'ea', sub: 'b' }, { w: 'eat', pat: 'ea', sub: 'b' },
      { w: 'teacher', pat: 'ea', sub: 'c' }, { w: 'tree', pat: 'ee', sub: 'a' },
      { w: 'achieve', pat: 'ie', sub: 'd' }, { w: 'sleep', pat: 'ee', sub: 'a' },
      { w: 'deep', pat: 'ee', sub: 'a' }, { w: 'cheap', pat: 'ea', sub: 'b', not: ['ee'] },
      { w: 'chief', pat: 'ie', sub: 'd' }, { w: 'meal', pat: 'ea', sub: 'b' },
      { w: 'repeat', pat: 'ea', sub: 'c' }, { w: 'brief', pat: 'ie', sub: 'd' },
      { w: 'beach', pat: 'ea', sub: 'b', not: ['ee'] }, { w: 'belief', pat: 'ie', sub: 'd' },
      { w: 'relief', pat: 'ie', sub: 'd' }
    ],
    odd: [
      { w: 'leave', note: '後面是 `v`，卻寫 `ea`' },
      { w: 'receive', note: '`c` 後面寫 `ei`' },
      { w: 'people', note: '寫 `eo`：`p-eo-ple`' },
      { w: 'key', note: '寫 `ey`' }
    ]
  },
  {
    id: 'sp07', title: '兩個一樣的字母', sound: 't, p, m, d, k, l, r, s, f',
    pats: ['tt', 'pp', 'mm', 'dd', 'cc', 'll', 'rr', 'ss', 'ff'], rivals: ['t', 'p', 'm', 'd', 'c', 'l', 'r', 's', 'f'],
    sounds: { tt: 't', pp: 'p', mm: 'm', dd: 'd', cc: 'k', ll: 'l', rr: 'r', ss: 's', ff: 'f' },
    vs: { tt: ['t'], pp: ['p'], mm: ['m'], dd: ['d'], cc: ['c'], ll: ['l'], rr: ['r'], ss: ['s'], ff: ['f'] },
    rule: [
      '短短的母音後面，常寫兩個：`let-ter`、`hap-py`',
      '開頭輕輕的 `a`、`su` 後面也是：`ar-rive`',
      '`necessary`：一個領子 `c`，兩隻袖子 `ss`'
    ],
    subs: {
      a: '前面是短短的母音 → 後面常寫兩個：`let-ter`、`hap-py`',
      b: '開頭是輕輕的 `a`、`su` → 後面常寫兩個：`ar-rive`、`sup-port`',
      c: '短字最後的 `s`、`l`、`f` → 寫兩個：`less`、`still`、`staff`',
      d: '兩個母音中間念 /s/ → 寫 `ss`：`les-son`、`mes-sage`'
    },
    words: [
      { w: 'still', pat: 'll', sub: 'c' }, { w: 'little', pat: 'tt', sub: 'a' },
      { w: 'small', pat: 'll', sub: 'c' }, { w: 'less', pat: 'ss', sub: 'c' },
      { w: 'support', pat: 'pp', sub: 'b' }, { w: 'possible', pat: 'ss', sub: 'd' },
      { w: 'allow', pat: 'll', sub: 'b' }, { w: 'matter', pat: 'tt', sub: 'a' },
      { w: 'letter', pat: 'tt', sub: 'a' }, { w: 'class', pat: 'ss', sub: 'c' },
      { w: 'appear', pat: 'pp', sub: 'b' }, { w: 'pass', pat: 'ss', sub: 'c' },
      { w: 'staff', pat: 'ff', sub: 'c' }, { w: 'account', pat: 'cc', sub: 'b' },
      { w: 'happy', pat: 'pp', sub: 'a' }, { w: 'arrive', pat: 'rr', sub: 'b' },
      { w: 'suppose', pat: 'pp', sub: 'b' }, { w: 'summer', pat: 'mm', sub: 'a' },
      { w: 'necessary', pat: 'ss', sub: 'd' }, { w: 'middle', pat: 'dd', sub: 'a' },
      { w: 'message', pat: 'ss', sub: 'd' }, { w: 'assume', pat: 'ss', sub: 'b' },
      { w: 'lesson', pat: 'ss', sub: 'd' }, { w: 'professor', pat: 'ss', sub: 'd' }
    ],
    odd: [
      { w: 'copy', note: '母音很短，卻只有一個 `p`；`city`、`study` 也是' },
      { w: 'very', note: '只有一個 `r`' },
      { w: 'around', note: '是 `a`＋`round`，只有一個 `r`；`away`、`along` 也是' },
      { w: 'bus', note: '`bus`、`yes`、`this` 只有一個 `s`' }
    ]
  },
  {
    id: 'sp08', title: 'er、ir、ur 念 /ɜːr/', sound: 'ɜːr',
    pats: ['er', 'ir', 'ur', 'or'], rivals: ['ear'],
    vs: { er: ['ir', 'ur', 'ear'], ir: ['er', 'ur', 'ear'], ur: ['er', 'ir', 'ear'], or: ['er', 'ir', 'ur'] },
    rule: [
      '聽到 /ɜːr/，先猜 `er`：`person`、`service`',
      '護士 `nurse` 轉身 `turn`，燙傷 `burn` 好痛 `hurt`',
      '`w` 後面寫 `or`：`work`、`word`、`world`'
    ],
    subs: {
      a: '沒有別的線索 → 先猜 `er`：`person`、`service`',
      b: '`ir` 先記這幾個：`first`、`girl`、`birth`、`dirty`、`shirt`',
      c: '護士 `nurse` 轉身 `turn`，燙傷 `burn` 好痛 `hurt`，都是 `ur`',
      d: '前面是 `w` → 寫 `or`：`work`、`word`、`world`'
    },
    words: [
      { w: 'work', pat: 'or', sub: 'd' }, { w: 'first', pat: 'ir', sub: 'b' }, { w: 'world', pat: 'or', sub: 'd' },
      { w: 'turn', pat: 'ur', sub: 'c', not: ['er'] }, { w: 'word', pat: 'or', sub: 'd' },
      { w: 'service', pat: 'er', sub: 'a' }, { w: 'person', pat: 'er', sub: 'a' },
      { w: 'concern', pat: 'er', sub: 'a' }, { w: 'return', pat: 'ur', sub: 'c' },
      { w: 'certain', pat: 'er', sub: 'a', not: ['ur'] }, { w: 'girl', pat: 'ir', sub: 'b' },
      { w: 'serve', pat: 'er', sub: 'a' }, { w: 'worry', pat: 'or', sub: 'd' },
      { w: 'worker', pat: 'or', sub: 'd' }, { w: 'worth', pat: 'or', sub: 'd' },
      { w: 'prefer', pat: 'er', sub: 'a' }, { w: 'perfect', pat: 'er', sub: 'a' },
      { w: 'expert', pat: 'er', sub: 'a' }, { w: 'burn', pat: 'ur', sub: 'c' },
      { w: 'nurse', pat: 'ur', sub: 'c' }, { w: 'hurt', pat: 'ur', sub: 'c', not: ['ear'] },
      { w: 'birth', pat: 'ir', sub: 'b', not: ['er'] }, { w: 'shirt', pat: 'ir', sub: 'b' },
      { w: 'dirty', pat: 'ir', sub: 'b' }
    ],
    odd: [
      { w: 'learn', note: '寫 `ear`：`l-ear-n`' },
      { w: 'early', note: '寫 `ear`：`ear-ly`' },
      { w: 'search', note: '寫 `ear`：`s-ear-ch`' },
      { w: 'journal', note: '寫 `our`：`j-our-nal`' }
    ]
  },
  {
    id: 'sp09', title: 'c 念 /s/', sound: 's, ns',
    pats: ['ce', 'c', 'nse'], rivals: ['se', 'ss', 's', 'sc', 'nce', 'nss', 'ns'],
    sounds: { ce: 's', c: 's', nse: 'ns' },
    vs: { ce: ['se', 'ss', 's'], c: ['s', 'sc', 'ss'], nse: ['nce', 'nss', 'ns'] },
    rule: [
      '`c` 後面是 `e`、`i`、`y`，就念 /s/：`city`',
      '字尾的 /s/ 先猜 `ce`：`place`、`office`',
      '母音中間的 `s` 常念 /z/，所以寫 `c`：`decide`'
    ],
    subs: {
      a: '在字的最後 → 先猜 `ce`：`face`、`office`',
      b: '後面是 `e`、`i`、`y` 才能寫 `c`；這組都寫 `c`：`city`、`decide`',
      c: '`nse` 先記這幾個：`sense`、`response`、`expense`、`license`'
    },
    words: [
      { w: 'place', pat: 'ce', sub: 'a' }, { w: 'since', pat: 'ce', sub: 'a', not: ['s'] },
      { w: 'service', pat: 'ce', sub: 'a' }, { w: 'face', pat: 'ce', sub: 'a' }, { w: 'city', pat: 'c', sub: 'b' },
      { w: 'process', pat: 'c', sub: 'b' }, { w: 'price', pat: 'ce', sub: 'a' },
      { w: 'center', pat: 'c', sub: 'b' }, { w: 'office', pat: 'ce', sub: 'a' },
      { w: 'force', pat: 'ce', sub: 'a' }, { w: 'decide', pat: 'c', sub: 'b' },
      { w: 'policy', pat: 'c', sub: 'b' }, { w: 'sense', pat: 'nse', sub: 'c' },
      { w: 'certain', pat: 'c', sub: 'b' }, { w: 'practice', pat: 'ce', sub: 'a', not: ['se'] },
      { w: 'percent', pat: 'c', sub: 'b' }, { w: 'chance', pat: 'ce', sub: 'a' },
      { w: 'response', pat: 'nse', sub: 'c' }, { w: 'voice', pat: 'ce', sub: 'a' },
      { w: 'recent', pat: 'c', sub: 'b', not: ['s'] }, { w: 'exercise', pat: 'c', sub: 'b' },
      { w: 'procedure', pat: 'c', sub: 'b' }, { w: 'expense', pat: 'nse', sub: 'c' },
      { w: 'license', pat: 'nse', sub: 'c', not: ['nce'] }
    ],
    odd: [
      { w: 'house', note: '字尾寫 `se`' },
      { w: 'base', note: '字尾寫 `se`，`case` 也是' },
      { w: 'science', note: '開頭寫 `sc`' },
      { w: 'answer', note: '寫 `sw`，`w` 不出聲' }
    ]
  },
  {
    id: 'sp10', title: '字尾 al、le、el', sound: 'əl',
    pats: ['al', 'le', 'el'], rivals: ['il'],
    vs: { al: ['el', 'le', 'il'], le: ['el', 'al', 'il'], el: ['le', 'al', 'il'] },
    rule: [
      '前面的字母很高或有尾巴，多半寫 `le`：`table`、`simple`',
      '前面的字母矮矮的：多半寫 `al`，少數寫 `el`',
      '`na-tion-al`、`trav-el`；「可以…的」寫 `able`'
    ],
    subs: {
      a: '前面的字母矮矮的，中文是「…的」，寫 `al`：`local`',
      b: '前面的字母很高（`t`、`b`）或有尾巴（`p`、`g`），多半寫 `le`：`title`',
      c: '`el` 的字不多，先記：`level`、`travel`、`novel`、`channel`、`counsel`',
      d: '「可以…的」整塊寫 `able`：`comfort-able`'
    },
    words: [
      { w: 'people', pat: 'le', sub: 'b' }, { w: 'little', pat: 'le', sub: 'b' },
      { w: 'level', pat: 'el', sub: 'c' }, { w: 'local', pat: 'al', sub: 'a' },
      { w: 'social', pat: 'al', sub: 'a' }, { w: 'table', pat: 'le', sub: 'b' },
      { w: 'available', pat: 'le', sub: 'd' }, { w: 'travel', pat: 'el', sub: 'c' },
      { w: 'national', pat: 'al', sub: 'a' }, { w: 'single', pat: 'le', sub: 'b' },
      { w: 'personal', pat: 'al', sub: 'a' }, { w: 'simple', pat: 'le', sub: 'b' },
      { w: 'final', pat: 'al', sub: 'a' }, { w: 'trouble', pat: 'le', sub: 'b' },
      { w: 'medical', pat: 'al', sub: 'a' }, { w: 'title', pat: 'le', sub: 'b' },
      { w: 'federal', pat: 'al', sub: 'a' }, { w: 'novel', pat: 'el', sub: 'c' },
      { w: 'comfortable', pat: 'le', sub: 'd' }, { w: 'channel', pat: 'el', sub: 'c' },
      { w: 'reasonable', pat: 'le', sub: 'd' }, { w: 'suitable', pat: 'le', sub: 'd' },
      { w: 'valuable', pat: 'le', sub: 'd' }, { w: 'counsel', pat: 'el', sub: 'c' }
    ],
    odd: [
      { w: 'hospital', note: '`t` 很高，卻寫 `al`；`total`、`capital` 也是' },
      { w: 'model', note: '`d` 很高，卻寫 `el`' },
      { w: 'article', note: '`c` 矮矮的，不是「…的」卻寫 `le`' },
      { w: 'possible', note: '「可以…的」少數寫 `ible`' }
    ]
  },
  {
    id: 'sp11', title: 'oa、ow、o 念 /oʊ/', sound: 'oʊ',
    pats: ['ow', 'oa', 'o'], rivals: ['ou', 'o_e', 'oe'],
    vs: { ow: ['oa', 'o', 'ou'], oa: ['o_e', 'ow', 'oe'], o: ['oa', 'ow', 'ou'] },
    rule: [
      '在字的最後先猜 `ow`：`window`、`tomorrow`',
      '教練 `coach` 穿外套 `coat` 上船 `boat`，都寫 `oa`',
      '後面是 `ld`、`st`，只寫一個 `o`：`cold`、`most`'
    ],
    subs: {
      a: '在字的最後 → 先猜 `ow`：`window`、`follow`',
      b: '`oa` 記這幾個：`boat`、`coat`、`coach`、`goal`、`coal`、`approach`',
      c: '後面是 `ld`、`st` → 只寫一個 `o`：`cold`、`most`'
    },
    words: [
      { w: 'most', pat: 'o', sub: 'c' }, { w: 'show', pat: 'ow', sub: 'a' }, { w: 'old', pat: 'o', sub: 'c' },
      { w: 'follow', pat: 'ow', sub: 'a' }, { w: 'hold', pat: 'o', sub: 'c' }, { w: 'almost', pat: 'o', sub: 'c' },
      { w: 'grow', pat: 'ow', sub: 'a' }, { w: 'approach', pat: 'oa', sub: 'b' },
      { w: 'tomorrow', pat: 'ow', sub: 'a' }, { w: 'window', pat: 'ow', sub: 'a' },
      { w: 'below', pat: 'ow', sub: 'a' }, { w: 'throw', pat: 'ow', sub: 'a' }, { w: 'goal', pat: 'oa', sub: 'b' },
      { w: 'cold', pat: 'o', sub: 'c', not: ['ou'] }, { w: 'post', pat: 'o', sub: 'c' },
      { w: 'slow', pat: 'ow', sub: 'a' }, { w: 'boat', pat: 'oa', sub: 'b' }, { w: 'coach', pat: 'oa', sub: 'b' },
      { w: 'gold', pat: 'o', sub: 'c' }, { w: 'coat', pat: 'oa', sub: 'b', not: ['o_e'] },
      { w: 'coal', pat: 'oa', sub: 'b', not: ['o_e'] }
    ],
    odd: [
      { w: 'go', note: '`go`、`no`、`so`、`also`、`video` 最後只寫 `o`' },
      { w: 'coast', note: '後面是 `st`，卻寫 `oa`；`toast` 也是' },
      { w: 'shoulder', note: '寫 `ou`：`sh-ou-lder`' },
      { w: 'although', note: '寫 `ough`' }
    ]
  },
  {
    id: 'sp12', title: '字尾 er、or、ar、ture', sound: 'ər, tʃər',
    pats: ['er', 'or', 'ar', 'ture'], rivals: ['ur', 'cher', 'chure', 'ter'],
    sounds: { er: 'ər', or: 'ər', ar: 'ər', ture: 'tʃər' },
    vs: { er: ['or', 'ar', 'ur'], or: ['er', 'ar', 'ur'], ar: ['er', 'or', 'ur'], ture: ['cher', 'chure', 'ter'] },
    rule: [
      '字尾的 /ər/ 念起來都一樣，先猜 `er`',
      '聽到 /ktər/、/ɪtər/ 寫 `or`，`l` 後面常寫 `ar`',
      '聽到 /tʃər/，寫 `ture`：`picture`、`future`'
    ],
    subs: {
      a: '沒有別的線索 → 先猜 `er`：`number`、`paper`',
      b: '聽到 /ktər/、/ɪtər/ → 寫 `or`：`doctor`、`visitor`',
      c: '前面是 `l` → 常寫 `ar`：`popular`、`dollar`',
      d: '聽到 /tʃər/ → 寫 `ture`：`picture`、`nature`'
    },
    words: [
      { w: 'number', pat: 'er', sub: 'a' }, { w: 'member', pat: 'er', sub: 'a' },
      { w: 'remember', pat: 'er', sub: 'a' }, { w: 'future', pat: 'ture', sub: 'd' },
      { w: 'paper', pat: 'er', sub: 'a' }, { w: 'computer', pat: 'er', sub: 'a' },
      { w: 'picture', pat: 'ture', sub: 'd' }, { w: 'culture', pat: 'ture', sub: 'd' },
      { w: 'similar', pat: 'ar', sub: 'c' }, { w: 'feature', pat: 'ture', sub: 'd' },
      { w: 'factor', pat: 'or', sub: 'b' }, { w: 'manager', pat: 'er', sub: 'a' },
      { w: 'nature', pat: 'ture', sub: 'd' }, { w: 'structure', pat: 'ture', sub: 'd' },
      { w: 'director', pat: 'or', sub: 'b' }, { w: 'doctor', pat: 'or', sub: 'b' },
      { w: 'popular', pat: 'ar', sub: 'c' }, { w: 'dollar', pat: 'ar', sub: 'c' },
      { w: 'regular', pat: 'ar', sub: 'c' }, { w: 'actor', pat: 'or', sub: 'b' },
      { w: 'visitor', pat: 'or', sub: 'b' }, { w: 'editor', pat: 'or', sub: 'b' },
      { w: 'scholar', pat: 'ar', sub: 'c' }
    ],
    odd: [
      { w: 'character', note: '聽到 /ktər/，卻寫 `er`' },
      { w: 'color', note: '`l` 後面，卻寫 `or`' },
      { w: 'teacher', note: '是 `teach`＋`er`，尾巴寫 `cher`' },
      { w: 'measure', note: '寫 `sure`：`mea-sure`' }
    ]
  },
  {
    id: 'sp13', title: '不出聲的字母', sound: 'n, r, m, s, t, ən, əl, aɪ, ɡ',
    pats: ['kn', 'wr', 'mb', 'gn', 'sw', 'bt', 'ten', 'is', 'tle', 'gu'], rivals: ['n', 'r', 'rh', 'm', 'mm', 'nn', 's', 'ws', 't', 'tt', 'en', 'sen', 'i', 'ai', 'le', 'sle', 'g', 'gh'],
    sounds: { kn: 'n', wr: 'r', mb: 'm', gn: 'n', sw: 's', bt: 't', ten: 'ən', is: 'aɪ', tle: 'əl', gu: 'ɡ' },
    vs: { kn: ['n', 'gn'], wr: ['r', 'rh'], mb: ['m', 'mm'], gn: ['n', 'nn'], sw: ['s', 'ws'], bt: ['t', 'tt'], ten: ['en', 'sen'], is: ['i', 'ai'], tle: ['le', 'sle'], gu: ['g', 'gh'] },
    rule: [
      '有些字母不出聲，寫的時候不能漏',
      '常見的有 `kn`、`wr`、`mb`、`gn`、`gu`',
      '記字時心裡照字母念：`lis-ten`、`an-swer`'
    ],
    subs: {
      a: '開頭 `kn` 只念 /n/、`wr` 只念 /r/，`k`、`w` 還是要寫',
      b: '字尾 `mb` 的 `b`、`gn` 的 `g` 不出聲，還是要寫',
      c: '中間藏著不出聲的字母，心裡照念：`lis-ten`、`an-swer`',
      d: '`g` 後面藏著 `u`，不出聲：`guess`、`guitar`'
    },
    words: [
      { w: 'answer', pat: 'sw', sub: 'c' }, { w: 'design', pat: 'gn', sub: 'b' },
      { w: 'sign', pat: 'gn', sub: 'b' }, { w: 'listen', pat: 'ten', sub: 'c' },
      { w: 'wrong', pat: 'wr', sub: 'a' }, { w: 'knowledge', pat: 'kn', sub: 'a' },
      { w: 'foreign', pat: 'gn', sub: 'b' }, { w: 'campaign', pat: 'gn', sub: 'b' },
      { w: 'doubt', pat: 'bt', sub: 'c' }, { w: 'guess', pat: 'gu', sub: 'd' },
      { w: 'writer', pat: 'wr', sub: 'a' }, { w: 'guide', pat: 'gu', sub: 'd' },
      { w: 'island', pat: 'is', sub: 'c' }, { w: 'bomb', pat: 'mb', sub: 'b' },
      { w: 'guest', pat: 'gu', sub: 'd' }, { w: 'climb', pat: 'mb', sub: 'b' },
      { w: 'guarantee', pat: 'gu', sub: 'd' }, { w: 'debt', pat: 'bt', sub: 'c' },
      { w: 'guard', pat: 'gu', sub: 'd' }, { w: 'knock', pat: 'kn', sub: 'a' }, { w: 'knee', pat: 'kn', sub: 'a' },
      { w: 'guitar', pat: 'gu', sub: 'd' }, { w: 'knife', pat: 'kn', sub: 'a' },
      { w: 'castle', pat: 'tle', sub: 'c' }
    ],
    odd: [
      { w: 'could', note: '`l` 不出聲，`would`、`should` 也是' },
      { w: 'talk', note: '`l` 不出聲，`walk` 也是' },
      { w: 'half', note: '`l` 不出聲' },
      { w: 'hour', note: '開頭的 `h` 不出聲' }
    ]
  },
  {
    id: 'sp14', title: 'ai、ay 念 /eɪ/', sound: 'eɪ',
    pats: ['ay', 'ai'], rivals: ['ey', 'ei', 'a_e'],
    vs: { ay: ['ai', 'ey', 'ei'], ai: ['ay', 'a_e', 'ei', 'ey'] },
    rule: [
      '聽到 /eɪ/：字的最後寫 `ay`，`ai` 只寫在中間',
      '英文字很少用 `i` 收尾，所以最後換成 `y`',
      '`n`、`l` 前面先猜 `ai`：`rain`、`email`'
    ],
    subs: {
      a: '在字的最後 → 寫 `ay`：`day`、`stay`',
      b: '後面是 `n` → 先猜 `ai`：`train`、`main`',
      c: '後面是 `l` → 先猜 `ai`：`email`、`detail`',
      d: '這幾個中間也寫 `ai`：`raise`、`claim`、`paint`、`afraid`'
    },
    words: [
      { w: 'day', pat: 'ay', sub: 'a' }, { w: 'play', pat: 'ay', sub: 'a' }, { w: 'pay', pat: 'ay', sub: 'a' },
      { w: 'away', pat: 'ay', sub: 'a' }, { w: 'today', pat: 'ay', sub: 'a' }, { w: 'train', pat: 'ai', sub: 'b' },
      { w: 'stay', pat: 'ay', sub: 'a' }, { w: 'remain', pat: 'ai', sub: 'b' },
      { w: 'main', pat: 'ai', sub: 'b', not: ['a_e', 'ei'] }, { w: 'detail', pat: 'ai', sub: 'c' },
      { w: 'raise', pat: 'ai', sub: 'd' }, { w: 'explain', pat: 'ai', sub: 'b' },
      { w: 'claim', pat: 'ai', sub: 'd' }, { w: 'contain', pat: 'ai', sub: 'b' },
      { w: 'paint', pat: 'ai', sub: 'd' }, { w: 'fail', pat: 'ai', sub: 'c' }, { w: 'gain', pat: 'ai', sub: 'b' },
      { w: 'display', pat: 'ay', sub: 'a' }, { w: 'email', pat: 'ai', sub: 'c' },
      { w: 'rain', pat: 'ai', sub: 'b', not: ['ei'] }, { w: 'delay', pat: 'ay', sub: 'a' },
      { w: 'afraid', pat: 'ai', sub: 'd' }, { w: 'retail', pat: 'ai', sub: 'c' },
      { w: 'trail', pat: 'ai', sub: 'c' }
    ],
    odd: [
      { w: 'they', note: '字尾寫 `ey`' },
      { w: 'great', note: '寫 `ea`：`gr-ea-t`' },
      { w: 'break', note: '寫 `ea`：`br-ea-k`' },
      { w: 'weight', note: '寫 `eigh`：`w-eigh-t`' }
    ]
  },
  {
    id: 'sp15', title: 'ou、ow 念 /aʊ/', sound: 'aʊ',
    pats: ['ou', 'ow'], rivals: ['au'],
    vs: { ou: ['ow', 'au'], ow: ['ou', 'au'] },
    rule: [
      '聽到 /aʊ/：字的中間多半寫 `ou`，最後寫 `ow`',
      '中間：`about`、`sound`；最後：`now`、`how`',
      '`n`、`er` 收尾也寫 `ow`：`town`、`power`；`crowd` 也是'
    ],
    subs: {
      a: '後面是 `t`、`th`、`nd`、`nt` → 寫 `ou`：`out`、`south`、`sound`',
      b: '在字的最後 → 寫 `ow`：`now`、`how`',
      c: '後面只有 `n`、`er` → 寫 `ow`：`town`、`power`；`crowd` 也是'
    },
    words: [
      { w: 'about', pat: 'ou', sub: 'a' }, { w: 'out', pat: 'ou', sub: 'a' }, { w: 'now', pat: 'ow', sub: 'b' },
      { w: 'how', pat: 'ow', sub: 'b' }, { w: 'down', pat: 'ow', sub: 'c' }, { w: 'around', pat: 'ou', sub: 'a' },
      { w: 'without', pat: 'ou', sub: 'a' }, { w: 'allow', pat: 'ow', sub: 'b' },
      { w: 'power', pat: 'ow', sub: 'c' }, { w: 'town', pat: 'ow', sub: 'c' }, { w: 'sound', pat: 'ou', sub: 'a' },
      { w: 'account', pat: 'ou', sub: 'a' }, { w: 'amount', pat: 'ou', sub: 'a' },
      { w: 'ground', pat: 'ou', sub: 'a' }, { w: 'south', pat: 'ou', sub: 'a' },
      { w: 'crowd', pat: 'ow', sub: 'c' }, { w: 'flower', pat: 'ow', sub: 'c' },
      { w: 'mouth', pat: 'ou', sub: 'a' }, { w: 'somehow', pat: 'ow', sub: 'b' },
      { w: 'brown', pat: 'ow', sub: 'c' }, { w: 'shower', pat: 'ow', sub: 'c' }, { w: 'cow', pat: 'ow', sub: 'b' }
    ],
    odd: [
      { w: 'hour', note: '寫 `our`，`h` 不出聲' },
      { w: 'cloud', note: '後面是 `d` 多半寫 `ou`，`loud` 也是' },
      { w: 'own', note: '`ow` 念 /oʊ/，`know`、`show` 也是' }
    ]
  },
  {
    id: 'sp16', title: 'ge、dge、j 念 /dʒ/', sound: 'dʒ, ɪdʒ',
    pats: ['ge', 'dge', 'j', 'g', 'age'], rivals: ['je', 'dj', 'dg', 'ige', 'ege', 'idge'],
    sounds: { ge: 'dʒ', dge: 'dʒ', j: 'dʒ', g: 'dʒ', age: 'ɪdʒ' },
    vs: { ge: ['dge', 'je'], dge: ['ge', 'je'], j: ['g', 'dj'], g: ['j', 'dg'], age: ['ige', 'ege', 'idge'] },
    rule: [
      '字尾的 /dʒ/ 寫 `ge`，不寫 `j`：`change`、`page`',
      '前面是短短的母音，多一個 `d`：`judge`、`edge`',
      '`a`、`o`、`u` 前面寫 `j`，`e`、`i` 前面常寫 `g`'
    ],
    subs: {
      a: '字尾、前面是長音或 `n`、`r` → 寫 `ge`：`page`、`change`',
      b: '字尾、前面是短短的母音 → 寫 `dge`：`judge`、`knowl-edge`',
      c: '`a`、`o`、`u` 前面寫 `j`：`job`；`e`、`i` 前面常寫 `g`：`region`',
      d: '尾音是輕輕的 /ɪdʒ/ → 寫 `age`：`message`、`village`'
    },
    words: [
      { w: 'just', pat: 'j', sub: 'c' }, { w: 'change', pat: 'ge', sub: 'a' }, { w: 'large', pat: 'ge', sub: 'a' },
      { w: 'job', pat: 'j', sub: 'c' }, { w: 'language', pat: 'age', sub: 'd' },
      { w: 'general', pat: 'g', sub: 'c' }, { w: 'major', pat: 'j', sub: 'c' },
      { w: 'charge', pat: 'ge', sub: 'a' }, { w: 'enjoy', pat: 'j', sub: 'c' },
      { w: 'stage', pat: 'ge', sub: 'a' }, { w: 'knowledge', pat: 'dge', sub: 'b' },
      { w: 'manage', pat: 'age', sub: 'd' }, { w: 'page', pat: 'ge', sub: 'a' },
      { w: 'region', pat: 'g', sub: 'c' }, { w: 'average', pat: 'age', sub: 'd' },
      { w: 'image', pat: 'age', sub: 'd' }, { w: 'village', pat: 'age', sub: 'd' },
      { w: 'message', pat: 'age', sub: 'd' }, { w: 'agency', pat: 'g', sub: 'c' },
      { w: 'judge', pat: 'dge', sub: 'b' }, { w: 'edge', pat: 'dge', sub: 'b' },
      { w: 'engineer', pat: 'g', sub: 'c' }, { w: 'strange', pat: 'ge', sub: 'a' },
      { w: 'bridge', pat: 'dge', sub: 'b' }
    ],
    odd: [
      { w: 'college', note: '尾音 /ɪdʒ/，卻寫 `ege`' },
      { w: 'subject', note: '`e` 前面，卻寫 `j`；`project`、`object` 也是' },
      { w: 'budget', note: '中間寫 `dg`：`bud-get`' }
    ]
  },
  {
    id: 'sp17', title: '字尾 ent、ant、ence、ance', sound: 'ənt, əns',
    pats: ['ent', 'ant', 'ence', 'ance'], rivals: ['int', 'unt', 'ense', 'ince', 'anse'],
    sounds: { ent: 'ənt', ant: 'ənt', ence: 'əns', ance: 'əns' },
    vs: { ent: ['ant', 'int', 'unt'], ant: ['ent', 'int', 'unt'], ence: ['ance', 'ense', 'ince'], ance: ['ence', 'anse', 'ince'] },
    rule: [
      '尾音聽起來都一樣，要一家一家記',
      '有 `ent` 就配 `ence`，有 `ant` 就配 `ance`',
      '重要的助理開餐廳，裡面有螞蟻 `ant`'
    ],
    subs: {
      a: '聽到 /mənt/ → 一定寫 `ment`：`mo-ment`',
      b: '這幾家都用 `e`：`differ-`、`pres-`、`confid-`、`viol-`',
      c: '這幾家都用 `a`：`import-`、`signific-`、`assist-`、`restaur-`',
      d: '動詞後面加尾巴 → 多半寫 `ance`：`perform-ance`'
    },
    words: [
      { w: 'different', pat: 'ent', sub: 'b' }, { w: 'important', pat: 'ant', sub: 'c' },
      { w: 'government', pat: 'ent', sub: 'a' }, { w: 'present', pat: 'ent', sub: 'b' },
      { w: 'development', pat: 'ent', sub: 'a' }, { w: 'moment', pat: 'ent', sub: 'a' },
      { w: 'difference', pat: 'ence', sub: 'b' }, { w: 'performance', pat: 'ance', sub: 'd' },
      { w: 'management', pat: 'ent', sub: 'a' }, { w: 'environment', pat: 'ent', sub: 'a' },
      { w: 'significant', pat: 'ant', sub: 'c' }, { w: 'department', pat: 'ent', sub: 'a' },
      { w: 'restaurant', pat: 'ant', sub: 'c' }, { w: 'importance', pat: 'ance', sub: 'c' },
      { w: 'presence', pat: 'ence', sub: 'b' }, { w: 'insurance', pat: 'ance', sub: 'd' },
      { w: 'violence', pat: 'ence', sub: 'b' }, { w: 'confidence', pat: 'ence', sub: 'b' },
      { w: 'appearance', pat: 'ance', sub: 'd' }, { w: 'assistant', pat: 'ant', sub: 'c' },
      { w: 'assistance', pat: 'ance', sub: 'd' }, { w: 'violent', pat: 'ent', sub: 'b' }
    ],
    odd: [
      { w: 'reference', note: '動詞 `refer` 後面，卻寫 `ence`' },
      { w: 'existence', note: '動詞 `exist` 後面，卻寫 `ence`' },
      { w: 'apparent', note: '名詞 `appearance`，形容詞卻寫 `ent`' }
    ]
  },
  {
    id: 'sp18', title: '字尾 cial 和 tial', sound: 'ʃəl, ʃənt, ʃən',
    pats: ['cial', 'tial', 'cient', 'cian'], rivals: ['sial', 'shal', 'tient', 'sient', 'shent', 'tian', 'tion', 'sian'],
    sounds: { cial: 'ʃəl', tial: 'ʃəl', cient: 'ʃənt', cian: 'ʃən' },
    vs: { cial: ['tial', 'sial', 'shal'], tial: ['cial', 'sial', 'shal'], cient: ['tient', 'sient', 'shent'], cian: ['tian', 'tion', 'sian'] },
    rule: [
      '尾音 /ʃəl/ 有 `cial` 和 `tial`，看前一個字母',
      '前面是母音，寫 `cial`：`so-cial`',
      '前面是 `n`，寫 `tial`：`poten-tial`'
    ],
    subs: {
      a: '前面是母音 → 寫 `cial`：`so-cial`、`spe-cial`',
      b: '前面是 `n` → 寫 `tial`：`poten-tial`、`essen-tial`',
      c: '母音後面也寫 `ci`：`effi-cient`、`musi-cian`'
    },
    words: [
      { w: 'social', pat: 'cial', sub: 'a' }, { w: 'special', pat: 'cial', sub: 'a' },
      { w: 'especially', pat: 'cial', sub: 'a' }, { w: 'official', pat: 'cial', sub: 'a' },
      { w: 'potential', pat: 'tial', sub: 'b' }, { w: 'essential', pat: 'tial', sub: 'b' },
      { w: 'politician', pat: 'cian', sub: 'c' }, { w: 'presidential', pat: 'tial', sub: 'b' },
      { w: 'substantial', pat: 'tial', sub: 'b' }, { w: 'sufficient', pat: 'cient', sub: 'c' },
      { w: 'efficient', pat: 'cient', sub: 'c' }, { w: 'crucial', pat: 'cial', sub: 'a' },
      { w: 'specialist', pat: 'cial', sub: 'a' }, { w: 'musician', pat: 'cian', sub: 'c' },
      { w: 'potentially', pat: 'tial', sub: 'b' }, { w: 'racial', pat: 'cial', sub: 'a' }
    ],
    odd: [
      { w: 'financial', note: '前面是 `n`，卻寫 `cial`' },
      { w: 'commercial', note: '前面是 `r`，也寫 `cial`' },
      { w: 'initial', note: '前面是母音，卻寫 `tial`' },
      { w: 'patient', note: '前面是母音，卻寫 `tient`' }
    ]
  },
  {
    id: 'sp19', title: 'ph、gh 念 /f/，ch 念 /k/', sound: 'f, k',
    pats: ['ph', 'gh', 'ch'], rivals: ['f', 'ff', 'k', 'c', 'ck'],
    sounds: { ph: 'f', gh: 'f', ch: 'k' },
    vs: { ph: ['f', 'gh'], gh: ['f', 'ff', 'ph'], ch: ['k', 'c', 'ck'] },
    rule: [
      '`ph` 念 /f/：`phone`、`photo`、`physical`',
      '`ou`、`au` 後面的 /f/ 寫 `gh`：`enough`、`laugh`',
      '學校的課表、化學、科技，/k/ 都寫 `ch`：`school`'
    ],
    subs: {
      a: '/f/ 寫 `ph` 的：`phone`、`photo`、`physical`、`phase`、`emphasize`',
      b: '`ou`、`au` 後面的 /f/ → 寫 `gh`：`enough`、`laugh`',
      c: '學校的計畫、課表、化學、科技、人物，/k/ 都寫 `ch`'
    },
    words: [
      { w: 'school', pat: 'ch', sub: 'c' }, { w: 'enough', pat: 'gh', sub: 'b' },
      { w: 'phone', pat: 'ph', sub: 'a' }, { w: 'technology', pat: 'ch', sub: 'c' },
      { w: 'laugh', pat: 'gh', sub: 'b' }, { w: 'character', pat: 'ch', sub: 'c' },
      { w: 'telephone', pat: 'ph', sub: 'a' }, { w: 'physical', pat: 'ph', sub: 'a' },
      { w: 'photo', pat: 'ph', sub: 'a' }, { w: 'schedule', pat: 'ch', sub: 'c' },
      { w: 'scheme', pat: 'ch', sub: 'c' }, { w: 'technical', pat: 'ch', sub: 'c' },
      { w: 'tough', pat: 'gh', sub: 'b' }, { w: 'chemical', pat: 'ch', sub: 'c' },
      { w: 'phase', pat: 'ph', sub: 'a' }, { w: 'emphasize', pat: 'ph', sub: 'a' },
      { w: 'laughter', pat: 'gh', sub: 'b' }, { w: 'rough', pat: 'gh', sub: 'b' },
      { w: 'cough', pat: 'gh', sub: 'b' }
    ],
    odd: [
      { w: 'machine', note: '`ch` 念 /ʃ/' },
      { w: 'though', note: '`gh` 不出聲' },
      { w: 'daughter', note: '`gh` 不出聲' }
    ]
  },
  {
    id: 'sp20', title: '字尾 ous、us、ness', sound: 'əs, nəs',
    pats: ['ous', 'us', 'ness'], rivals: ['as', 'is', 'nes', 'nis', 'nous'],
    sounds: { ous: 'əs', us: 'əs', ness: 'nəs' },
    vs: { ous: ['us', 'as', 'is'], us: ['ous', 'as', 'is'], ness: ['nes', 'nis', 'nous'] },
    rule: [
      '尾音 /əs/，先想意思',
      '「…的」寫 `ous`：`famous`；不是的先猜 `us`：`focus`',
      '尾音 /nəs/ 寫 `ness`：`illness`、`business`'
    ],
    subs: {
      a: '中文是「…的」，就寫 `ous`：`famous`、`serious`',
      b: '中文不是「…的」，先猜 `us`：`focus`、`status`',
      c: '尾音 /nəs/ → 寫 `ness`：`illness`、`business`'
    },
    words: [
      { w: 'business', pat: 'ness', sub: 'c' }, { w: 'focus', pat: 'us', sub: 'b' },
      { w: 'various', pat: 'ous', sub: 'a' }, { w: 'serious', pat: 'ous', sub: 'a' },
      { w: 'previous', pat: 'ous', sub: 'a' }, { w: 'famous', pat: 'ous', sub: 'a' },
      { w: 'status', pat: 'us', sub: 'b' }, { w: 'obvious', pat: 'ous', sub: 'a' },
      { w: 'religious', pat: 'ous', sub: 'a' }, { w: 'dangerous', pat: 'ous', sub: 'a' },
      { w: 'witness', pat: 'ness', sub: 'c' }, { w: 'enormous', pat: 'ous', sub: 'a' },
      { w: 'illness', pat: 'ness', sub: 'c' }, { w: 'nervous', pat: 'ous', sub: 'a' },
      { w: 'virus', pat: 'us', sub: 'b' }, { w: 'awareness', pat: 'ness', sub: 'c' },
      { w: 'weakness', pat: 'ness', sub: 'c' }, { w: 'versus', pat: 'us', sub: 'b' },
      { w: 'curious', pat: 'ous', sub: 'a' }, { w: 'happiness', pat: 'ness', sub: 'c' },
      { w: 'darkness', pat: 'ness', sub: 'c' }
    ],
    odd: [
      { w: 'purpose', note: '尾音一樣，卻寫 `ose`' },
      { w: 'purchase', note: '尾音一樣，卻寫 `ase`' }
    ]
  }
]

export default UNITS

/** The word with `pat` written as `to`: respell('night', 'igh', 'i_e') is 'nite'. '' where it cannot be written so. */
export function respell (w, pat, to) {
  const at = pat[1] === '_' ? w.search(new RegExp(`${pat[0]}[^aeiou]+e`)) : w.indexOf(pat)
  if (at < 0) return ''
  const before = w.slice(0, at)
  let after = w.slice(at + (pat[1] === '_' ? 1 : pat.length))
  if (pat[1] === '_') after = after.replace('e', '')
  if (to[1] !== '_') return before + to + after
  const m = after.match(/^([^aeiouy]+)e?$/)
  return m ? before + to[0] + m[1] + 'e' : ''
}
