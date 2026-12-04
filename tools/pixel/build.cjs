// 把 tools/pixel/ 裡四個像素畫的原始檔組成 src/lib/pixelWorld.js（一個 ES 模組）。
// 用法：node tools/pixel/build.cjs   （改了 tools/pixel/*.js 之後要重跑）
// 引擎與京都秋景來自同一家的記帳軟體（Mickharm/finance-tracker 的 tools/pixel），這裡多了課表的小圖示
// 與讀書、唸字母、星星三個泡泡。
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const body = ['pix.js', 'chars.js', 'scenes.js', 'stage.js'].map((n) => fs.readFileSync(path.join(dir, n), 'utf8')).join('\n');
const out = `/* eslint-disable */
// ⚠️ 這個檔案是由 tools/pixel/build.cjs 產生的，不要直接改——改 tools/pixel/ 裡的原始檔再重跑。
// 像素風景（京都・秋）、像素角色（兩個人、貓、鹿）、最下面的舞台（苔地、茶席）、課表小圖示。
${body}
export { PX, makeWorld, makeStage, portrait, iconCanvas, getSprite };
`;
fs.writeFileSync(path.join(dir, '../../src/lib/pixelWorld.js'), out);
console.log('src/lib/pixelWorld.js', Math.round(out.length / 1024), 'KB');
