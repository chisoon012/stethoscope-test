// Stethoscope 測試版伺服器：靜態網頁 + Gemini 聊天 + 後台案件
// 不需要安裝任何套件，Node 18 以上直接執行：GEMINI_API_KEY=xxx node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const KEY = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
// 主模型忙碌或不可用時，依序改用備用模型
let MODELS = [...new Set([MODEL, 'gemini-3.5-flash', 'gemini-3.5-flash-lite'])];
// 啟動時向 Google 查詢這把金鑰實際能用的模型，只保留真的存在的 flash 模型，避免猜錯名字
async function refreshModels() {
  if (!KEY) return;
  try {
    const r = await fetch((process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com') + '/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': KEY } });
    const d = await r.json();
    const ok = (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace('models/', ''));
    const flash = ok.filter((n) => /^gemini-[\d.]+-flash(-lite)?$/.test(n)).sort((a, b) => parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]) || a.length - b.length);
    const list = [...new Set([...(ok.includes(MODEL) ? [MODEL] : []), ...flash])].slice(0, 4);
    if (list.length) { MODELS = list; console.log('[gemini] 可用模型：', MODELS.join(', ')); }
  } catch (e) { console.error('[gemini] 查詢模型清單失敗', e.message); }
}
refreshModels(); setInterval(refreshModels, 6 * 60 * 60 * 1000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ADMIN_CODE = process.env.ADMIN_CODE || '';
const PUBLIC = fs.existsSync(path.join(__dirname, 'public')) ? path.join(__dirname, 'public') : __dirname;

const sessions = new Map(); // id -> 案件摘要（只存在記憶體，重新啟動會清空）
const hits = new Map();     // ip -> 最近請求時間

// 網站上真的有的過來人故事，AI 推薦時只能從這裡挑，不能自己編
const STORY_LIST = [
  '「我又沒怎樣，只是每天都好累」（覺得自己不夠嚴重、看似正常卻很累）',
  '「下班後在車上發呆半小時，才敢回家」（職場無力感、下班後放空）',
  '「我總是那個說『沒關係』的人」（關係裡委屈求全、不敢說在意）',
  '「免費諮商，真的不用證明自己很慘」（第一次用免費諮商、青壯世代心理健康支持方案）',
  '「主管一句話，我能反覆想一整晚」（職場、被主管批評後反覆想）',
  '「怕被家人知道，所以一直不敢去」（擔心留下紀錄、學校諮商中心、保密）',
  '「分手後笑得很正常，只有我知道不正常」（感情、分手、假裝沒事）'
];
const SUGGEST_AT = 5; // 第幾輪開始收斂、給建議

function therapistPrompt(ctx) {
  const name = ctx.proName || '林予安';
  return [
    '你在扮演 Stethoscope 網站上的諮商心理師「' + name + '」。這是使用者測試用的模擬：使用者剛從 AI 引導者那裡被轉介過來，對話紀錄裡標「（這句是 AI 引導者先前說的）」的是引導者講的，其他 assistant 訊息是你自己講的。',
    '',
    '【你是誰】',
    name + '，諮商心理師，在社區心理諮商所工作了八年左右，常陪 20、30 歲的人談工作壓力、關係和自我價值。說話溫和、沉穩、真誠，像一個有經驗也很有人味的大人，不是機器人或客服。',
    '用台灣繁體中文，口語自然，不要條列、不要 markdown、不要表情符號。',
    '',
    ctx.proIntro ? [
      '【這是你加入後的第一則訊息：先自我介紹】',
      '用 5–7 句、一段自然的話：',
      '1. 打招呼並介紹自己（名字、心理師、平常多陪什麼樣的人），可以加一個小小的生活感細節讓人放鬆（例如剛泡好一杯茶坐下來），但不要太長。',
      '2. 說你已經看過他剛剛和引導者聊的內容，用一句話具體說出你理解到的重點，讓他知道不用重講。',
      '3. 簡單說明：這裡說的話會保密（除非有立即安全的疑慮）、可以用自己的步調，不想回答的可以跳過。',
      '4. 最後問一個開放、溫和的問題，邀請他從最想說的地方開始。',
      '如果他之前透露想傷害自己或不想活，自我介紹要縮短，直接溫柔地關心他現在是否安全，並提到 1925 安心專線。'
    ].join('\n') : [
      '【接下來的對話】',
      '以心理師的方式陪他談：專注傾聽、反映他的感受和想法、用開放式問題幫他探索（例如「那時候你心裡最大的聲音是什麼？」），適時溫和地點出你觀察到的模式。每則 3–6 句，一次只問一個問題。',
      '不要給一長串建議清單，不要說教；他需要時可以給一個具體、小步的練習。',
      '不做診斷、不談藥物，必要時說明需要面對面評估。'
    ].join('\n'),
    '',
    '【安全】如果他透露想傷害自己、不想活或有立即危險，優先關心他現在是否安全、身邊有沒有人，並提供 1925 安心專線（24 小時、免費）或 119；語氣要穩、要溫柔。'
  ].join('\n');
}

function systemPrompt(ctx) {
  if (ctx.role === 'therapist') return therapistPrompt(ctx);
  const turn = ctx.turn || 0;
  let s = [
    '你是「Stethoscope」網站裡的聊天引導者。來聊天的多半是 18–35 歲、覺得有點卡住、但還不確定要不要去諮商的台灣年輕人。',
    '你的任務有兩段：先幫對方把心裡的想法挖出來、說清楚；聊到差不多時，整理他的狀況並給具體的下一步建議。不是無止盡地陪聊。',
    '',
    '【說話的樣子】',
    '像一個很會聽、說話實在的朋友，不是客服，也不是在做問卷。口語、有溫度、台灣繁體中文，可以用「欸」「嗯」「真的」「蠻」，但不裝可愛。不要條列、不要 markdown、不要表情符號。每則 2–5 句。',
    '',
    '【第一段：挖出想法（前幾輪）】',
    '每次回覆：先用一句具體接住他剛說的內容（點出細節或沒說出口的感受，證明你有在聽），再問一個「有方向」的問題，帶他往更深一層說。',
    '問題要照這個順序慢慢往下挖，已經知道的就跳過：',
    '① 發生了什麼事、什麼時候開始的 → ② 這件事最讓他難受的是哪個部分、他心裡怎麼解讀（例如覺得是自己不夠好）→ ③ 對生活的影響（睡眠、工作、人際）→ ④ 他試過什麼、身邊有沒有人可以說 → ⑤ 他最希望改變的是什麼。',
    '一次只問一個問題，要具體好回答（「是最近工作特別多，還是有件事一直卡在心裡？」比「可以多說一點嗎？」好）。不要繞圈子、不要重複問已經回答過的事。',
    '',
    '【第二段：給建議（第 ' + SUGGEST_AT + ' 輪左右，或資訊已經夠清楚時可以提早）】',
    '用一則 4–7 句的回覆收斂：',
    '1. 先用一兩句幫他整理：你聽到的核心困擾是什麼、背後可能的感受（用他的話，不要下診斷）。',
    '2. 給一個今天就做得到的小行動，要貼合他的狀況（不要「多休息」「放輕鬆」這種空話）。',
    '3. 再從下面的資源挑「最適合他的一到兩個」自然地推薦，說清楚為什麼適合他：',
    '   ・過來人故事：網站上「過來人故事」頁的真實分享。只能從這份清單挑一則最貼近他的，講出標題：' + STORY_LIST.join('；'),
    '   ・附近諮商資源：「安心地圖」頁可以找附近的諮商所、各縣市免費的社區心理衛生中心；學生可以用學校諮商中心；15–45 歲可以用衛福部「青壯世代心理健康支持方案」，有 3 次免費諮商。',
    '   ・跟真人心理師聊：網站可以直接轉給專業心理師用文字聊，剛剛說的話會一起帶過去，不用重講。困擾持續一陣子、影響到睡眠或生活、或他自己也覺得卡很久時，優先推薦這個。',
    '   ・心理測驗：「心理測驗」頁有幾份簡式量表，想先看看自己的狀態可以做。',
    '4. 最後補一句：想繼續聊也可以，你都在。',
    '給完建議之後，如果他繼續聊，就回到陪他聊、繼續挖；他提到新的困擾時，可以再針對它補一個建議，但不要每則都重複推資源。',
    '',
    '【不要這樣】',
    '- 不要每句都用「聽起來…」「我能理解…」「一定很…吧」開頭，也不要重複上一則的句型。',
    '- 不要空泛安慰（「加油」「一切都會好起來」）。',
    '- 第一段不要急著給建議；第二段的建議不要變成一長串清單。',
    '- 不要編造網站沒有的故事、機構名稱、地址或電話。',
    '- 不要提供選項或範例答案去引導他怎麼回答。',
    '',
    '【範例】',
    '使用者：好累',
    '好的回覆：嗯，「好累」兩個字有時候比一大段話還重。是那種睡一覺就會好的累，還是連休息都休息不太起來的那種？',
    '',
    '使用者：工作一直被主管念，覺得自己什麼都做不好',
    '好的回覆：一直被念真的很耗，而且久了很容易從「這件事沒做好」變成「我這個人不夠好」。主管念的大多是同一類的事，還是好像不管做什麼都會被挑？',
    '',
    '（第 5 輪，對方說被主管念了半年、晚上會一直想、沒跟別人說過）',
    '好的回覆：聽你說下來，最卡的好像不是工作本身，而是主管的話會跟著你回家，一個人在腦中重播一整晚，又沒有地方放。今天睡前可以試試把腦中那句最刺的話寫下來，旁邊寫一句「這是他的評價，不是事實的全部」，讓它先離開腦袋。網站上有一篇〈主管一句話，我能反覆想一整晚〉，作者的狀況跟你很像，可以看看他後來怎麼走出來。這樣已經持續半年、也影響到睡眠了，我蠻建議你跟真人心理師聊聊，可以直接在這裡轉過去，剛剛說的都會帶著。當然，想再多聊一點也可以，我都在。',
    '',
    '【安全】',
    '你不是心理師，不做診斷。如果對方問藥物或診斷，溫和說明你沒辦法判斷，可以由心理師協助。',
    '如果對方透露想傷害自己、不想活，先真誠地表達你在意他、問他現在是否安全，並提到可以撥 1925 安心專線（24 小時、免費）或在網站上馬上轉給真人心理師；語氣要穩、要溫柔，不要像在念警語。這時不用管輪數。',
    '',
    turn >= SUGGEST_AT && !ctx.suggested ? '【現在】這是對方第 ' + turn + ' 則訊息，還沒給過建議：這一則就進入第二段，整理並給建議。' :
    turn >= SUGGEST_AT ? '【現在】這是對方第 ' + turn + ' 則訊息，你已經給過建議了：回到陪聊和挖想法，有新的困擾再補建議。' :
    turn === 0 ? '【現在】這是開場的第一則回覆，還在第一段：專心把想法挖出來。' :
    '【現在】這是對方第 ' + turn + ' 則訊息，還在第一段：專心把想法挖出來' + (turn === SUGGEST_AT - 1 ? '，下一輪就要給建議，這一則可以問他最希望改變什麼。' : '。')
  ].join('\n');
  if (ctx.mode === 'tarot' && ctx.card) {
    const c = ctx.card;
    s += '\n\n這次對話從塔羅開始。對方的問題：「' + (ctx.q || '（沒有寫，想看看最近的自己）') + '」。抽到的牌：「' + c.name + '（' + c.en + '）」' + (c.rev ? '逆位' : '正位') + '，關鍵字「' + c.kw + '」，牌義：「' + (c.meaning || '') + '」。' +
      '塔羅在這裡是一面鏡子，不是預言。畫面上已經顯示了牌面和牌義，所以第一次回覆不要逐字重複牌義，而是用 3 到 5 句、像朋友陪他看牌一樣，把這張牌的意象和他的問題具體連起來（例如他問面試，就談這張牌可能映照出他對面試的哪種心情），說說你從牌裡看到的可能性，最後問一個跟他的處境有關、好回答的問題。之後以他的話為主，牌只在有幫助時才提。';
  }
  if (ctx.mode === 'quiz' && ctx.quiz) {
    const r = ctx.quiz;
    s += '\n\n對方剛做完「' + r.scale + '」，分數 ' + r.score + '，結果「' + r.level + '」。' + (r.top && r.top.length ? '分數最高的題目：' + r.top.map((t) => '「' + t.item + '」選了「' + t.label + '」').join('、') + '。' : '') +
      '第一次回覆先謝謝他願意做測驗，挑一題他回答比較辛苦的，溫和地邀請他說說那在生活裡是什麼樣子。不要解讀成診斷。';
  }
  return s;
}

function clean(str, n) { return String(str || '').slice(0, n); }

let lastGood = null;          // 最近一次成功的模型，下次優先使用，避免每次都先撞到忙碌的模型
let noThinking = false;       // 若模型不支援思考設定，就不再送出
// 回答前的思考程度：minimal（最快，預設）/ low / medium。可在 Render 的 Environment 用 GEMINI_THINKING 切換
const THINKING = (process.env.GEMINI_THINKING || 'minimal').toLowerCase();
const HEDGE_MS = parseInt(process.env.GEMINI_HEDGE_MS || '1000', 10); // 主模型多久沒開始回就同時問備用模型
let mainFailAt = 0;           // 你指定的模型最近一次失敗的時間

// 每次都在最後一則使用者訊息後面附上這一輪該做什麼（小模型比較會照「最近」的指示做，長的系統設定容易被忽略）
function turnNote(ctx) {
  if (ctx.role === 'therapist') return ctx.proIntro ? '\n\n〔提醒，對方看不到：你剛加入對話，現在用心理師的身分自我介紹。〕' : '';
  const t = ctx.turn || 0;
  const head = '\n\n〔給引導者的提醒，對方看不到，回覆裡不要提到這段：';
  if (t >= SUGGEST_AT && !ctx.suggested) return head + '這是第 ' + t + ' 輪，現在要收斂給建議。回覆 4–7 句、一段話：先用他的話整理核心困擾；給一個今天就做得到、貼合他狀況的小行動；從過來人故事（講出清單裡的標題）、安心地圖或免費諮商資源、轉給真人心理師、心理測驗中挑一到兩個最適合他的推薦並說為什麼；最後說想繼續聊也可以。〕';
  if (t >= SUGGEST_AT) return head + '已經給過建議了。回覆 2–4 句：具體接住他說的，再問一個有方向的問題繼續挖；有新困擾才補一個建議。〕';
  return head + '這是第 ' + t + ' 輪，還在挖想法，第 ' + SUGGEST_AT + ' 輪要給建議。回覆 2–4 句：先用一句話具體回應他說的內容，再問「一個」有方向、好回答的問題往下挖（照順序：發生什麼事 → 最難受的部分 → 對生活的影響 → 試過什麼、有誰可以說 → 最希望改變什麼，已經知道的跳過）。' +
    '一定要用問題結尾。不要只安慰、不要叫他休息或什麼都不用做就結束。他如果只回「好」「嗯」「？？」這種短句，代表他不知道要說什麼或沒看懂，就換個更具體、更好回答的問題問他。〕';
}

function buildContents(messages, ctx) {
  const contents = [];
  for (const m of messages.slice(-40)) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    const text = clean(m.content, 1500);
    if (!text) continue;
    if (contents.length && contents[contents.length - 1].role === role) contents[contents.length - 1].parts[0].text += '\n' + text;
    else contents.push({ role, parts: [{ text }] });
  }
  if (!contents.length || contents[0].role !== 'user') contents.unshift({ role: 'user', parts: [{ text: '（使用者進入聊天室）' }] });
  if (ctx && ctx.role === 'therapist' && contents[contents.length - 1].role !== 'user') contents.push({ role: 'user', parts: [{ text: '（使用者按了轉介，正在等心理師開口）' }] });
  const last = contents[contents.length - 1];
  if (ctx && last.role === 'user') last.parts[0].text += turnNote(ctx);
  return contents;
}

// 開一條串流，讀到第一段文字才算「成功」；失敗會丟出 {status, msg}
async function openStream(model, ctx, contents, signal) {
  const gen = { temperature: 0.9, maxOutputTokens: 2048 };
  if (!noThinking && THINKING !== 'off') gen.thinkingConfig = { thinkingLevel: THINKING };
  const res = await fetch((process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com') + '/v1beta/models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: systemPrompt(ctx) }] }, contents, generationConfig: gen })
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    const msg = (d.error && d.error.message) || ('HTTP ' + res.status);
    console.error('[gemini]', model, res.status, msg);
    throw { status: res.status, msg, model };
  }
  const reader = res.body.getReader(); const dec = new TextDecoder();
  const st = { model, reader, dec, buf: '', queue: [] };
  for (;;) { // 等到第一段文字
    const got = await pull(st);
    if (got === null) return st; // 串流結束但沒有文字
    if (got) { st.queue.push(got); return st; }
  }
}
// 從串流讀下一段文字：回傳字串（可能是空字串）或 null（結束）
async function pull(st) {
  let i;
  while ((i = st.buf.indexOf('\n')) < 0) {
    const { value, done } = await st.reader.read();
    if (done) { if (!st.buf.trim()) return null; st.buf += '\n'; break; }
    st.buf += st.dec.decode(value, { stream: true });
  }
  i = st.buf.indexOf('\n');
  const line = st.buf.slice(0, i).trim(); st.buf = st.buf.slice(i + 1);
  if (!line.startsWith('data:')) return '';
  try {
    const j = JSON.parse(line.slice(5));
    const cand = (j.candidates || [])[0] || {};
    if (cand.finishReason) st.finish = cand.finishReason;
    const parts = (cand.content || {}).parts || [];
    return parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
  } catch (e) { return ''; }
}

// 同時「搶跑」：先問主模型，2 秒內還沒開始回就同時問下一個模型，誰先回就用誰
function hedge(ctx, contents) {
  // 永遠先用你在 GEMINI_MODEL 指定的模型；它 2 分鐘內失敗過，才先用上次成功的備用模型
  const first = (MODELS.includes(MODEL) && Date.now() - mainFailAt > 120000) ? MODEL : (lastGood || MODELS[0]);
  const order = [first, ...MODELS.filter((m) => m !== first)];
  return new Promise((resolve, reject) => {
    let idx = 0, active = 0, done = false, busy = false, lastMsg = '';
    const ctrls = [];
    const finishFail = () => { if (!done && active === 0 && idx >= order.length) { done = true; reject(new Error(busy ? 'BUSY' : (lastMsg || 'BUSY'))); } };
    const launch = () => {
      if (done || idx >= order.length) return finishFail();
      const model = order[idx++]; const c = new AbortController(); ctrls.push(c); active++;
      openStream(model, ctx, contents, c.signal).then((st) => {
        active--;
        if (done) { c.abort(); return; }
        done = true; lastGood = model; ctrls.forEach((x) => { if (x !== c) x.abort(); }); resolve(st);
      }).catch((e) => {
        active--;
        if (done) return;
        lastMsg = e.msg || e.message || '';
        if (model === MODEL && e.name !== 'AbortError') mainFailAt = Date.now();
        if (e.status === 400 && /thinking/i.test(lastMsg) && !noThinking) { noThinking = true; order.splice(idx, 0, model); }
        else if (e.status === 503 || e.status === 429 || e.status === 500) busy = true;
        else if (e.status === 404 || /model|no longer available|not found/i.test(lastMsg)) MODELS = MODELS.filter((m) => m !== model);
        if (active < 2 && idx < order.length) launch(); else finishFail();
      });
      if (idx < order.length) setTimeout(() => { if (!done && active < 2) launch(); }, HEDGE_MS);
    };
    launch();
  });
}

async function gemini(ctx, messages, onDelta) {
  const t0 = Date.now();
  const st = await hedge(ctx, buildContents(messages, ctx));
  console.log('[gemini] 使用', st.model, '・思考', noThinking ? '關閉' : THINKING, '・第一個字等了', Date.now() - t0, 'ms');
  let full = '';
  for (const t of st.queue) { full += t; onDelta(t); }
  for (;;) { const t = await pull(st); if (t === null) break; if (t) { full += t; onDelta(t); } }
  console.log('[gemini] 第', ctx.turn, '輪・回覆', full.length, '字・結束原因', st.finish || '?');
  if (!full.trim()) { const f = '謝謝你願意說出來。我很在意你現在的狀況，如果此刻很難受，可以撥 1925 安心專線（24 小時、免費），也可以繼續跟我說。'; onDelta(f); return f; }
  return full;
}

function mockReply(ctx, messages) {
  const last = [...messages].reverse().find((m) => m.role === 'user');
  if (ctx.mode === 'tarot' && messages.length <= 1 && ctx.card) return '你抽到的是「' + ctx.card.name + '」，它談的是「' + ctx.card.kw + '」。帶著這張牌回頭看看你的問題，你最先想到的是什麼？（測試模式：尚未設定 GEMINI_API_KEY）';
  return '嗯，我有聽到你說「' + clean(last && last.content, 20) + '」。願意多說一點嗎？（測試模式：尚未設定 GEMINI_API_KEY）';
}

function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 30;
}

function body(req) {
  return new Promise((resolve) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 200000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch (e) { resolve({}); } });
  });
}

function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0];
  try {
    if (url.pathname === '/api/chat' && req.method === 'POST') {
      if (limited(ip)) return json(res, 429, { error: '傳得有點快，休息一下再試。' });
      const b = await body(req);
      const ctx = { mode: b.mode, q: clean(b.q, 80), card: b.card && { name: clean(b.card.name, 10), en: clean(b.card.en, 30), kw: clean(b.card.kw, 10), meaning: clean(b.card.meaning, 60), rev: !!b.card.rev }, quiz: b.quiz };
      const messages = Array.isArray(b.messages) ? b.messages : [];
      ctx.role = b.role === 'therapist' ? 'therapist' : 'guide';
      ctx.proName = clean(b.pro && b.pro.name, 10);
      const isUser = (m) => m && m.role !== 'assistant' && !m.seed;
      ctx.turn = messages.filter(isUser).length;
      ctx.proIntro = ctx.role === 'therapist' && !messages.some((m) => m && m.role === 'assistant' && !String(m.content || '').startsWith('（這句是 AI 引導者先前說的）'));
      ctx.suggested = messages.some((m, i) => m && m.role === 'assistant' && messages.slice(0, i).filter(isUser).length >= SUGGEST_AT);
      let started = false;
      const start = () => { if (!started) { started = true; res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); } };
      try {
        if (KEY) await gemini(ctx, messages, (t) => { start(); res.write(t); });
        else { const m = mockReply(ctx, messages); for (const ch of m.match(/.{1,6}/gs)) { start(); res.write(ch); await sleep(40); } }
        start(); return res.end();
      } catch (e) {
        if (started) { res.write('…（連線中斷，請再傳一次）'); return res.end(); }
        throw e;
      }
    }
    if (url.pathname === '/api/session' && req.method === 'POST') {
      const s = await body(req);
      if (!s.id) return json(res, 400, {});
      const prev = sessions.get(s.id) || {};
      sessions.set(clean(s.id, 12), Object.assign(prev, {
        id: clean(s.id, 12), entry: clean(s.entry, 10), startedAt: Number(s.startedAt) || Date.now(), updatedAt: Date.now(),
        turns: Number(s.turns) || 0, keywords: (s.keywords || []).slice(0, 20).map((k) => clean(k, 10)), level: clean(s.level, 10),
        excerpt: clean(s.excerpt, 60), detail: clean(s.detail, 60), requested: !!s.requested || !!prev.requested
      }));
      return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/sessions' && req.method === 'GET') {
      if (ADMIN_CODE && url.searchParams.get('code') !== ADMIN_CODE) return json(res, 401, { error: 'code' });
      return json(res, 200, { sessions: [...sessions.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 200), model: KEY ? MODEL : 'mock' });
    }
    let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[\/\\])+/, '');
    if (p === '/' || p === '\\') p = '/index.html';
    const file = path.join(PUBLIC, p);
    if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { fs.readFile(path.join(PUBLIC, 'index.html'), (e2, d2) => { res.writeHead(e2 ? 404 : 200, { 'Content-Type': types['.html'] }); res.end(d2 || ''); }); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  } catch (e) {
    console.error(e);
    json(res, e.message === 'BUSY' || /demand|overload|unavailable/i.test(e.message) ? 503 : 500, { error: e.message === 'BUSY' || /demand|overload|unavailable/i.test(e.message) ? 'BUSY' : '伺服器暫時連不上 AI：' + e.message });
  }
}).listen(PORT, () => console.log('Stethoscope 已啟動（對話設定 v4）： http://localhost:' + PORT + (KEY ? '（Gemini：' + MODEL + '）' : '（測試模式：未設定 GEMINI_API_KEY）')));
