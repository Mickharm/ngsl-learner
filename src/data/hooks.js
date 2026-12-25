/**
 * v9.0 — memory hooks for the words missed, misspelled or mixed up most.
 *
 * One line after a mistake, so it has to work at a glance: it ties the form of the word to its meaning by a
 * picture, a part of the word, a word already known, or the word it is taken for. Origins are real ones; where
 * a word has no honest hook, the line is the most useful contrast or phrase instead.
 *
 * Keys are headwords of the list. At most 24 Chinese characters, the English inside not counted
 * (scripts/test-hooks.mjs).
 */
export default {
  // what the word is made of
  extremely: 'extreme（極端）＋ly，e 不去掉：極度、非常',
  certainly: 'certain（確定）＋ly：必定；回答時是「當然可以」',
  trial: 'try（試）變名詞：試用、試驗；在法庭上是審判',
  fairly: 'fair（公平）＋ly：公正地；也是「相當」，比 very 弱一點',
  fully: 'full（滿）＋ly，l 只寫兩個：完全地',
  recently: 'recent（最近的）＋ly：最近、不久前',
  ultimately: 'ultimate（終極）＋ly：到最後，最終',
  financial: 'finance（財務）去掉 e 加 ial：財務的',
  extraordinary: 'extra（超出）＋ordinary（平凡）：非凡的',
  regardless: 'regard（在意）＋less（沒有）：不管、無論如何',
  foundation: 'found（建立）＋ation：建立時先打好的基礎',
  particularly: '和 part（部分）同源：特別指那一部分，尤其',
  difference: 'different 的 t 換成 ce：差別、差異',
  decision: 'decide 尾巴的 de 換成 sion：決定，前面用 make',
  response: 'respond 的 d 換成 se：回答、反應',
  procedure: 'proceed（往前走）的 ee 剩一個 e，加 ure：程序',

  // a part of the word that means something
  contribute: 'con 一起＋tribute 給：貢獻；distribute 是分發',
  concept: 'cept 是「抓住」，accept 也有：抓在腦中的概念',
  facility: 'facil 是「容易」：讓事情好辦的設施、設備',
  perhaps: 'hap 是「碰巧」，happen 也有它：也許',
  satisfy: 'satis 足夠＋fy 使：給到夠，使人滿意',
  determine: 'termin 是「終點」，terminal 也有：定案，決定',
  current: 'cur 是「跑」：跑的水是水流，正在跑的事是目前的',
  event: 'vent 是「來」，adventure 也有：來到眼前的活動、事件',
  approach: 'proach 是「近」：走近；走近問題的路是方法',
  accord: 'cord 是「心」：同心、一致；according to 是根據',
  complete: 'plete 是「填滿」：填滿就完成；compete 是比賽',
  recognize: 're 再＋cogn 知道：再看到就認出來',
  propose: 'pro 往前＋pose 放：擺到大家面前，提議',
  forward: 'ward 是方向：向前；把信往前送就是轉寄',

  // a word already known
  critical: 'critic（評論家）愛挑剔，crisis（危機）是關鍵時刻',
  appreciate: '裡面的 preci 和 price 同源：懂得價值，感激',
  emerge: 'emergency（急事）是突然冒出來的：出現、浮現',
  purchase: '裡面有 chase（追）：追到手，購買',
  develop: 'velop 是「包」：envelope 包起來，develop 打開來就是發展，字尾沒 e',
  contain: 'container（貨櫃）用來裝：contain 是裝著、包含',
  examination: '就是 exam 的全名：考試，看醫生時是檢查',
  journal: 'bonjour 的 jour 是「天」：天天寫的日誌，也指期刊',

  // a picture
  branch: '樹枝長出去：分店、分支',
  board: '原意是木板、桌板：圍著桌子開會的董事會',
  field: '一塊地：種田是田地，打球是球場，專業是領域',
  figure: '本來是「形狀」：人的是身材，寫的是數字',
  course: '原意是跑的路線：一路上完的課程、一道道菜',
  reach: '伸手碰得到就是 reach：到達、聯絡到',
  apply: '原意是「貼上去」：塗抹、套用、遞件申請',

  // the word it is taken for
  decline: 'de 往下：下降；decline an offer 是婉拒',
  among: 'among 是混在一群當中，between 是夾在兩者中間',
  several: '比 two 多、比 many 少：好幾個',
  data: 'a 結尾的 data 是資料，e 結尾的 date 是日期',
  wonder: 'wonder 是心裡納悶；wander 和 walk 都是 wa 開頭，到處走',
  crowd: '人群 crowd、雲 cloud，念起來差在 r 和 l',
  counsel: 'counsel 的 s 記成 say：說出建議；council 是議會',
  purpose: '名詞 purpose 是目的，動詞 propose 是提議',
  affect: 'a 記成 action：affect 是動詞，去影響',
  effect: 'e 記成 end：effect 是名詞，最後的效果',
  quite: 'quite 一拍念完，相當；quiet 兩拍，安靜',
  quiet: 'qui-et 分兩拍念，安靜；quite 是相當',

  // how it is spelled
  tonight: 'to＋night 連在一起：今晚，結尾是 ght',
  answer: 'an＋swer，w 要寫但不念：回答、答案',
  crime: '和 time 押韻，cr＋ime：犯罪；criminal 是罪犯',
  necessary: '襯衫的必要配備：一個領子 collar、兩隻袖子 sleeve，一 c 兩 s'
}
