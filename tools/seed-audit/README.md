# 內建字典的校對紀錄（v7.0）

`src/data/words.seed.json` 是壓成一行的 JSON，git diff 看不出改了什麼，所以把校對的原始紀錄留在這裡。App 不會載入這個資料夾。

- `findings.json`：368 處被標為「確定的錯」的地方（哪個字、哪個欄位、原文、為什麼錯）
- `corrections.json`：每一處的改正（`en`／`zh`）；`keep: true` 表示複查後認定原文沒錯；`zh` 空白的記法表示刪除

重新套用（對還沒改過的字典）：

```
node scripts/audit-word-seed.mjs --apply tools/seed-audit/findings.json --fixes tools/seed-audit/corrections.json
node scripts/test-seed.mjs
```

另外有幾處是直接改的（機制表達不了）：`disturb` 的重複釋義、`abuse`／`pause`／`research` 補上例句實際用到的詞性、`sorry`／`port` 移除不是同家族的字、`top`／`regular` 的例句改成和所標意思一致。
