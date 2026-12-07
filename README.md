# Stethoscope 使用者測試版

一個網址就能測完整流程：我想聊聊（塔羅／直接聊／帶測驗結果聊）、過來人故事、心情測驗、安心地圖、諮商解惑站，以及給團隊看的後台。聊天由 Gemini 即時回覆，受測者不需要任何帳號。

## 檔案

```
server.js          伺服器：網頁 + /api/chat（呼叫 Gemini）+ 後台案件
package.json
public/index.html  網站外框與導覽列
public/styles.css  樣式
public/app.js      所有頁面、分流規則、AI 系統提示以外的前端邏輯
```

不需要 `npm install`，Node 18 以上即可執行。

## 1. 取得 Gemini API 金鑰

到 Google AI Studio 的 API Keys 頁面（aistudio.google.com/apikey）建立一把金鑰。受測者的對話用量都算在這把金鑰上。

> 注意隱私：Gemini 免費方案的內容可能會被 Google 用來改進服務。這是心理健康相關的對話，正式測試前建議為專案開啟付費（用量很小，費用通常很低），並在受測同意書中說明對話會經由 Google Gemini 處理。

## 2. 先在自己電腦試跑（可略過）

```bash
GEMINI_API_KEY=你的金鑰 node server.js
```

打開 http://localhost:8080 。沒有設定金鑰時會進入「測試模式」，聊天會回固定句子，方便檢查流程。

## 3. 部署成公開網址（以 Render 為例，免費）

1. 把整個資料夾上傳到一個 GitHub repository（網頁上可直接拖曳上傳）。
2. 到 render.com 用 GitHub 登入 → New → Web Service → 選這個 repository。
3. 設定：
   - Runtime：Node
   - Build Command：留空（或 `echo ok`）
   - Start Command：`node server.js`
4. Environment Variables 加上：
   - `GEMINI_API_KEY` = 你的金鑰
   - `ADMIN_CODE` = 後台通行碼（自己取，例如 `group4-2026`）
   - （選填）`GEMINI_MODEL`，預設 `gemini-3.6-flash`
5. 部署完成後會得到一個 `https://xxx.onrender.com` 網址，把它給受測者。

Render 免費方案閒置一陣子會休眠，第一次打開要等約 30 秒；測試開始前先自己點開一次即可。其他能跑 Node 的平台（Google Cloud Run、Railway、Fly.io）設定方式相同：啟動指令 `node server.js`，加上同樣的環境變數。

## 4. 測試當天

- **受測者**：打開網址即可。第一次會看到網站導覽；導覽、聊天紀錄只存在該分頁，關掉分頁就清除。
- **團隊後台**：在網址後面加 `#admin`（例如 `https://xxx.onrender.com/#admin`），輸入 `ADMIN_CODE`。每 4 秒更新，可以看到每段對話的分流等級、關鍵字、一句摘要，並模擬指派心理師。
- 後台只保存匿名編號、關鍵字和最新一句話的前 40 字，**不保存完整對話**；資料放在伺服器記憶體，重新部署或休眠後會清空。需要保留資料的話，測試結束前請先截圖或抄下。

## 分流規則（不靠 AI，固定詞庫）

- 危機詞（想死、自殺、自殘、活著好累…）→ 危機卡片：真人心理師、1925 安心專線、附近免費心衛中心；後台標為「危機」。
- 轉介詞（失眠、睡不著、恐慌、一直哭…）→ 「要不要轉給心理師」卡片；後台標為「需轉介」。
- 聊到 2 個以上主題（職場、家庭、感情…）→ 後台標為「建議諮商」。
- 聊到第 5 輪，或達到「建議諮商」→ 出現一次「聊到一個段落」小卡（測驗／故事／地圖）。
- 情緒詞（煩、難過、孤單、擔心…）也會記進後台關鍵字。

詞庫在 `public/app.js` 最上方，可直接增減。AI 的說話方式寫在 `server.js` 的 `systemPrompt()`。

## 測試版的限制

- 「轉給真人心理師」與後台指派是示意流程，不會真的有心理師回覆。
- 安心地圖、心理師名單、過來人故事是示意資料。
- 量表題目與判讀標準需與官方中文版核對後再正式使用。
