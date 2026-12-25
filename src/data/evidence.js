/**
 * v9.0 — the line that proves the answer, for every question of the stories and of the episodes. After a question
 * is answered the app marks this line in the text and scrolls to it, so it has to be the line that says it, not
 * only the right page.
 *
 *   quiz  one entry per question, in the order of the file: [page, line], both counted from 0. Where one line is
 *         not enough (half of the answer is in each, or a "there" or a sum needs the other line), the second line
 *         follows as a third and fourth number, the more decisive one first: [page, line, page2, line2]
 *   find  the last task of a story, 「點出故事裡說明這件事的那一句」: a statement in Chinese and the only line that says
 *         it. Never a line the quiz has marked
 *
 * The two replies of an episode have no evidence: they ask what you would answer.
 * scripts/test-evidence.mjs checks all of it.
 */
export default {
  stories: {
    s01: { quiz: [[3, 1, 3, 0], [2, 0], [4, 1]], find: { zh: '妹妹提醒他可以找哪裡', at: [2, 2] } },
    s02: { quiz: [[2, 1, 1, 2], [3, 1], [4, 1]], find: { zh: '米亞出門沒有帶傘', at: [0, 2] } },
    s03: { quiz: [[0, 0], [2, 0, 2, 1], [4, 0]], find: { zh: '他每一支的價錢都看了', at: [1, 2] } },
    s04: { quiz: [[1, 1], [3, 1], [4, 0]], find: { zh: '火車誤點反而幫了他', at: [4, 2] } },
    s05: { quiz: [[1, 1], [3, 1], [4, 1]], find: { zh: '幸好有人帶了夠多現金', at: [4, 2] } },
    s06: { quiz: [[1, 1, 1, 2], [0, 0], [3, 2]], find: { zh: '大家把植物移到亮的地方', at: [2, 1] } },
    s07: { quiz: [[1, 1], [3, 1, 3, 0], [4, 2]], find: { zh: '面試前一晚他睡不著', at: [0, 1] } },
    s08: { quiz: [[1, 1], [2, 1], [4, 2]], find: { zh: '新的登機門離她很遠', at: [3, 1] } },
    s09: { quiz: [[0, 1], [2, 0], [3, 1, 1, 0]], find: { zh: '凱特上班第一天不搭電梯', at: [4, 3] } },
    s10: { quiz: [[0, 0], [2, 2], [3, 1]], find: { zh: '醫師說他沒有大問題', at: [3, 0] } },
    s11: { quiz: [[0, 1], [2, 1], [4, 0]], find: { zh: '她忘了先量大門', at: [1, 2] } },
    s12: { quiz: [[0, 1], [1, 0], [1, 1]], find: { zh: '沒有投影片，大家反而更專心', at: [3, 0] } },
    s13: { quiz: [[1, 0], [2, 0], [4, 0]], find: { zh: '潑水是為了沖走壞運氣', at: [2, 2] } },
    s14: { quiz: [[0, 0], [3, 1], [4, 0]], find: { zh: '現在狗願意留下來聽他彈', at: [4, 2] } },
    s15: { quiz: [[0, 1], [1, 0], [2, 0]], find: { zh: '大衛答應先試一個月', at: [2, 2] } },
    s16: { quiz: [[1, 0], [3, 1], [4, 1]], find: { zh: '網頁上其實寫了是玩具', at: [2, 2] } },
    s17: { quiz: [[0, 3], [2, 1], [4, 0]], find: { zh: '下次地圖要給米亞看', at: [4, 1] } },
    s18: { quiz: [[1, 0], [2, 2], [4, 1]], find: { zh: '艾咪自己就會教跳舞', at: [4, 0] } },
    s19: { quiz: [[0, 1], [1, 1], [3, 2, 4, 0]], find: { zh: '搭捷運其實一點也不難', at: [3, 1] } },
    s20: { quiz: [[3, 1], [3, 2], [4, 2]], find: { zh: '海倫說這裡穿 T 恤就好', at: [4, 0] } },
    s21: { quiz: [[1, 0, 1, 1], [1, 2], [4, 1]], find: { zh: '她把餐廳的盒子藏起來', at: [2, 1] } },
    s22: { quiz: [[1, 0], [2, 0, 0, 0], [3, 0]], find: { zh: '喬伊勸她換一個新皮夾', at: [4, 2] } },
    s23: { quiz: [[0, 1], [2, 2], [4, 0]], find: { zh: '下次的計畫要寫短一點', at: [4, 1] } },
    s24: { quiz: [[0, 1], [1, 0], [3, 1]], find: { zh: '奶奶以為他是來賣東西的', at: [2, 2] } },
    s25: { quiz: [[3, 1], [4, 0, 0, 1], [4, 3]], find: { zh: '電力公司說帳單沒有錯', at: [2, 1] } },
    s26: { quiz: [[0, 1], [2, 1], [4, 2]], find: { zh: '愛麗絲以前管過咖啡店', at: [4, 1] } },
    s27: { quiz: [[1, 3], [3, 1], [3, 2]], find: { zh: '貝爾先生一開始很嫌棄那個枕頭', at: [1, 2] } },
    s28: { quiz: [[0, 1], [3, 1], [4, 1]], find: { zh: '這次田裡不只一個人', at: [4, 2] } },
    s29: { quiz: [[1, 0], [1, 3], [3, 2]], find: { zh: '這次的數據是他自己的', at: [4, 3] } },
    s30: { quiz: [[0, 0], [1, 4], [4, 2]], find: { zh: '行員比較相信電腦', at: [1, 1] } },
    s31: { quiz: [[0, 0], [2, 0], [3, 1]], find: { zh: '他以為大家喊的是他後面的人', at: [2, 4] } },
    s32: { quiz: [[0, 3], [2, 2], [3, 1]], find: { zh: '維克多很久沒拿畫筆了', at: [3, 0] } }
  },
  series: {
    d01: [[1, 0], [2, 3], [4, 2]],
    d02: [[1, 4], [3, 3], [4, 3, 4, 1]],
    d03: [[1, 0], [1, 1], [4, 2]],
    d04: [[1, 0], [2, 3], [4, 2]],
    d05: [[1, 2], [2, 3], [3, 2]],
    d06: [[0, 3], [1, 2], [4, 1]],
    d07: [[1, 0], [2, 2], [3, 3]],
    d08: [[1, 1], [2, 1], [3, 2]],
    d09: [[3, 0], [2, 1], [1, 1, 1, 2]],
    d10: [[1, 0], [0, 1, 0, 2], [2, 2]],
    d11: [[1, 2], [3, 2], [4, 2]],
    d12: [[1, 2, 1, 1], [2, 2], [4, 1]],
    d13: [[0, 3], [1, 3], [2, 0]],
    d14: [[1, 0], [2, 3], [4, 0]],
    d15: [[2, 1], [2, 3], [4, 1]],
    d16: [[2, 0], [1, 2], [2, 2]],
    d17: [[0, 3], [1, 2], [4, 1]],
    d18: [[1, 1], [1, 0], [2, 3]],
    d19: [[2, 3], [2, 0], [4, 0]],
    d20: [[1, 1], [3, 1], [4, 3]],
    d21: [[1, 0], [1, 1], [4, 0]],
    d22: [[0, 1], [3, 3], [4, 3]],
    d23: [[1, 0], [2, 0], [2, 2]],
    d24: [[3, 0], [2, 1], [3, 0]]
  }
}
