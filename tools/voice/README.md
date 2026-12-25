# 預錄語音（v7.2.0）

App 裡固定的英文——2801 個單字、字典例句與搭配詞、文法、故事、聽力、對話範例，共約 20,650 段——
都在 Mac 上用開源模型 **Kokoro-82M**（Apache 2.0）預先錄好，放在 `public/audio/`：

| 內容 | 檔案 | 聲音 |
|---|---|---|
| 單字 | `public/audio/w2/<字>.m4a` | Heart（`af_heart`） |
| 句子、短語 | `public/audio/s/<id 前兩碼>/<id>.m4a` | Heart；聽力 Part 2 的選項另有一份 Michael（`am_michael`，第二個說話者） |
| 哪些句子有錄 | `src/data/recorded.js`（產生的，不要手改） | |

`id` ＝ `sha1("<normal|second>\n<文字>")` 的前 12 碼（`src/lib/audioTts.js` 的 `clipId`）。App 要唸一段文字時先算出 id，
清單裡有就播檔案，沒有（AI 臨時寫的句子）才照舊交給 Gemini 或系統語音。

錄製不連網、不用任何 API Key、不花錢。聲音是 2026-12-14 兩輪盲測選出來的（對照 Gemini、Mac 內建語音與另外五個開源模型）。
Mac 內建語音（Samantha、Zoe）的授權不准公開散布錄音，所以舊的 `public/audio/words/` 也一併換掉了。

## 資料改了以後怎麼補錄

`npm test`（`scripts/test-recorded.mjs`）會指出哪些句子還沒有錄。補錄：

```bash
LAB=~/kokoro-lab            # 任何 repo 以外的資料夾；第一次要建環境（見下）
export HF_HOME=$LAB/hf HF_HUB_OFFLINE=1
node scripts/speech-texts.mjs $LAB/texts.json                        # 1. App 會唸的全部文字
python -I tools/voice/build_overrides.py $LAB/texts.json $LAB/overrides.json   # 2. 指定唸法表（見下）
for i in 0 1 2 3 4 5; do                                             # 3. 錄（可續跑，已錄的跳過；M5 Pro 全部約 40 分鐘）
  KOKORO_THREADS=3 $LAB/venv/bin/python -I tools/voice/gen_full_kokoro.py $LAB/texts.json $LAB/kokoro $i 6 $LAB/overrides.json &
done; wait
$LAB/venv/bin/python -I tools/voice/check_all.py $LAB/kokoro $LAB/asr.jsonl     # 4. 機器聽回來檢查（見下；全部約 50 分鐘）
$LAB/venv/bin/python -I tools/voice/repair_variants.py $LAB/texts.json $LAB/kokoro $LAB/overrides.json $LAB/asr.jsonl $LAB/repair.json   # 4b. 聽不對的換唸法
$LAB/venv/bin/python -I tools/voice/encode_all.py $LAB/texts.json $LAB/kokoro public/audio src/data/recorded.js --dry-run   # 5. 先看會動到幾個檔
$LAB/venv/bin/python -I tools/voice/encode_all.py $LAB/texts.json $LAB/kokoro public/audio src/data/recorded.js             #    只轉新的、刪掉不再需要的
npm test
```

第 5 步從 v7.3.0 起是**增量**的：它在 `$LAB/kokoro/encoded.json` 記下每個檔是從哪一份錄音轉出來的，只轉新的或重錄過的，並刪掉清單裡已經沒有的檔
（第一次在既有的 repo 上用，加 `--adopt` 讓它把現有的檔案認下來）。兩個聲音的增益預設都是 4.5 dB（`--gain-normal`、`--gain-second`）。
只加幾十句的時候，第 3 步可以只給新句子的清單（`texts.json` 前後兩版的差），一兩分鐘就錄完——2026-12-15 加 18 篇故事的 232 句，錄音 45 秒、聽回來約 3 分鐘。

**重錄同一句話要注意**：檔名是「聲音＋文字」算出來的，文字不變檔名就不變，而手機把語音檔快取一年——已經聽過那一句的手機拿不到新的錄音。
要讓大家都換到，得連文字一起改（哪怕只是標點），或換一個音檔目錄。

環境（一次）：`uv venv $LAB/venv --python 3.12 && uv pip install --python $LAB/venv/bin/python kokoro soundfile numpy scipy transformers torch`，
另外要讓 Whisper（`openai/whisper-large-v3-turbo`）也先下載一次；
第一次執行不要設 `HF_HUB_OFFLINE`，讓它從 Hugging Face 下載 `hexgrad/Kokoro-82M`（約 330 MB，免費、不用帳號）。

## 唸法是怎麼把關的

做這件事的人（Claude）聽不到聲音，所以分兩層：

1. **錄之前看音標**：`gen_full_kokoro.py … --g2p-only` 只輸出模型「打算怎麼唸」。
   - `heteronyms.py`：把 read／live／record／contract／use／close 這類有兩種唸法的字，逐句列出模型選了哪一種。
   - `headword_check.py`：2801 個單字的唸法對照 App 字典自己的音標（單字照字典教的第一個意思唸）。
   - `g2p_probe.py`：模型用猜的字、縮寫（TOEIC 會被拆成字母）。
   - 讀完之後要改的寫進 `build_overrides.py`：`pin()` 指定某個字的音標，`say()` 換一種寫法（房號 302 → three oh two、7:40 → seven forty、電話號碼逐字）。
     App 查檔案用的還是原來的文字，只是交給模型的字不同。2026-12-14 共 111 筆（含聽回來才發現的：Hsinchu 被拆成字母、sb／sth 被逐字母唸）。
2. **錄之後聽回來**：`check_all.py` 用 Whisper 把每一段轉回文字，和原文不一樣的列出來看（漏字、多字、唸壞）。
   單字單獨唸時 Whisper 大約每 12 個會有 1 個聽成同音字（be／B、see／C、buy／bye），那些要用眼睛看，不是錯。
   輸出長度要設上限（`max_new_tokens`）：很短的片段偶爾會讓它無限重複同一個字，整個檢查就卡住。

### 沒有句點的文字：尾音會被吃掉，所以用「載體句」

第一次全量錄完，聽回來的檢查發現：**文字的結尾沒有句點時（單字、搭配詞），Kokoro 會把最後一個子音唸得很弱甚至不見**——
change 聽成 chain、on stage 聽成 on stay、match 聽成 mat；15 個 -ge 結尾的單字有 12 個辨識不出來（Whisper 與音素辨識兩個模型都一樣）。
補上句點能救回大部分，但 change／page／stage／judge／wage 還是不行。能全部救回來的做法是「不要讓它排在最後」：
這類文字實際上是唸 `<文字>. Okay.`，再照 Kokoro 回報的每個字的時間，在 Okay 之前切斷（`gen_full_kokoro.py` 的 `speak()`）。
有句尾標點的句子檢查過沒有這個問題，維持原樣。細節都是踩過才知道的：

- **切在哪裡**：緊鄰 Okay 的那段停頓的中間，不是「最安靜的 10 毫秒」——p、t、k 結尾的字在最後的吐氣之前自己就有一小段無聲，切在那裡字會沒唸完。
- **很短的字後面沒有停頓**（she、from、stay）：第一次有 191 段是戛然而止的。停頓不到 40 毫秒就改試 `Ten`（塞音開頭，本身就有一段無聲），兩個挑停頓長的；
  兩個都沒有停頓（不到 15 毫秒，例如 a、i、it's）就照原樣唸。
- **`I.`、`wed.` 會被當成縮寫**，把句點吞掉：這時在句點前加一個空格。
- **錄完再用 Whisper 挑**（`repair_variants.py`）：聽回來和文字不同的片段，依序試 Okay、Ten、只加句點、原樣四種唸法，留下 Whisper 聽對的那一種
  （載體有時會讓字尾多出一個音：product 聽成 products、happen 聽成 happened）。都聽不對的維持原樣並列出來人工看——2026-12-14 剩 197 段，全是同音字或拼法差異。

2026-12-14 的結果：10,910 段裡 Okay 10,427、Ten 380、只加句點 86、原樣 17。

後面多了 `. Okay.` 會讓少數單字的詞性判斷改變（invite、recall、consist… 變成名詞重音）；`carrier_g2p_check.py` 會列出「加了載體之後唸法計畫不一樣」的文字，
要改的一樣寫進 `build_overrides.py`。

### 兩句話之間的停頓（v9.0，聽力短對話）

Kokoro 一口氣唸兩句時，中間只停 0.03～0.3 秒，「It does. Did you open the window?」連 Whisper 都聽成一句。給初學者聽的短對話（`src/data/clips.js`）
改成一句一句唸，中間固定停 0.38 秒：`build_overrides.py` 把這些文字的句界換成換行，`gen_full_kokoro.py` 的 `plain()` 看到換行就分開錄再接起來。
2026-12-25 新增 723 段（短對話 144、故事 108、文法與基礎例題的完整句 420、選項單字 48…），錄 90 秒、聽回來約 3 分鐘、轉檔 1 分鐘。

`m4a_tight.py`：`afconvert` 會在每個 .m4a 裡留 3 KB 多的空白，兩萬個短檔就是六十幾 MB；這支把它拿掉（聲音逐位元相同）。
`decode_test.mjs`：確認 Chrome 與 Safari 引擎都能用 Web Audio 解這些檔案。

音量：單字與句子各用一個固定增益（對齊舊單字檔的音量），不逐段拉平，峰值壓在 −1 dBFS 以下。
