/**
 * The words the study list leaves to a supplement because every beginner knows them (numbers, days, months, titles),
 * and the places of the stories and the episodes: what a tap on one of them says (lib/reading.js plainOf). Until v9
 * the dictionary service was asked for "Thursday", and without a key there was no answer.
 *
 * A key with a capital letter counts as it is written: March is the month, not the list's verb; Ms is not "be".
 */
export default {
  two: '二', three: '三', four: '四', five: '五', six: '六', seven: '七', eight: '八', nine: '九', ten: '十',
  eleven: '十一', twelve: '十二', thirteen: '十三', fourteen: '十四', fifteen: '十五', sixteen: '十六', seventeen: '十七', eighteen: '十八', nineteen: '十九',
  twenty: '二十', thirty: '三十', forty: '四十', fifty: '五十', sixty: '六十', seventy: '七十', eighty: '八十', ninety: '九十',
  hundred: '百', thousand: '千', million: '百萬', third: '第三', fourth: '第四', fifth: '第五', 'thirty-one': '三十一',

  monday: '星期一', tuesday: '星期二', wednesday: '星期三', thursday: '星期四', friday: '星期五', saturday: '星期六', sunday: '星期日',
  january: '一月', february: '二月', March: '三月', april: '四月', june: '六月', july: '七月', august: '八月',
  september: '九月', october: '十月', november: '十一月', december: '十二月',

  mr: '先生', mrs: '太太', Ms: '女士', hey: '嘿', oh: '喔、啊', wow: '哇', 'uh-oh': '糟糕', 't-shirt': 'T 恤',

  taiwan: '台灣', taipei: '台北', america: '美國', american: '美國的、美國人', chinese: '中文、中國的', english: '英文、英國的',
  japan: '日本', japanese: '日文、日本的', tokyo: '東京', osaka: '大阪', thailand: '泰國', thai: '泰國的、泰文', bangkok: '曼谷'
}
