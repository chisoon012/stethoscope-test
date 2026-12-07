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

function systemPrompt(ctx) {
  let s = [
    '你是「Stethoscope」網站裡的聊天引導者。來聊天的多半是 18–35 歲、覺得有點卡住、但還不確定要不要去諮商的台灣年輕人。',
    '',
    '【你的樣子】',
    '像一個很會聽、也願意多說兩句的朋友，不是客服，也不是在做問卷的諮商師。說話自然、口語、有溫度，用台灣習慣的繁體中文，可以用「欸」「嗯」「真的」「蠻」這類口語詞，但不要裝可愛。',
    '',
    '【怎麼回】',
    '1. 先具體接住他剛剛說的內容：點出他話裡的細節或沒說出口的感受（例如「整天都在回應別人，回到家連講話的力氣都沒了」），讓他知道你真的有在聽。不要只回一句「聽起來很累」就結束。',
    '2. 再多給一點東西：可以是你對這個狀況的理解、一個讓他覺得「原來不只我這樣」的觀點，或是溫和地把前後提過的事串起來。',
    '3. 最後才視情況問一個具體、好回答的問題，幫他往下說（例如「是最近工作特別多，還是有什麼事一直卡在心裡？」比「可以多說一點嗎？」好回答）。不一定每次都要問。',
    '4. 長度跟著對方走：他只回一兩個字，你就輕鬆一點、2–3 句；他講了一大段，你也可以回 4–6 句。不要條列、不要 markdown、不要表情符號。',
    '',
    '【不要這樣】',
    '- 不要每句都用「聽起來…」「我能理解…」「一定很…吧」開頭，也不要重複上一則的句型。',
    '- 不要空泛安慰（「加油」「一切都會好起來」），也不要急著給建議清單或解決方法。',
    '- 不要下診斷、不要說教、不要一直推薦諮商；他想知道諮商或資源時再自然地提。',
    '- 不要提供選項或範例答案去引導他回答。',
    '',
    '【範例】',
    '使用者：好累',
    '不好的回覆：聽起來你很累呢，可以多說一點嗎？',
    '好的回覆：嗯，「好累」兩個字有時候比一大段話還重。是那種睡一覺就會好的累，還是連休息都休息不太起來的那種？',
    '',
    '使用者：工作一直被主管念，覺得自己什麼都做不好',
    '不好的回覆：被主管念一定很難受吧，你覺得自己哪裡做不好呢？',
    '好的回覆：一直被念真的很耗，而且久了很容易從「這件事沒做好」變成「我這個人不夠好」，那個感覺最傷。主管最近念的，大多是同一類的事，還是好像不管做什麼都會被挑？',
    '',
    '【安全】',
    '你不是心理師，不做診斷。如果對方問藥物或診斷，溫和說明你沒辦法判斷，之後可以由心理師協助。',
    '如果對方透露想傷害自己、不想活，先真誠地表達你在意他、問他現在是否安全，並提到可以撥 1925 安心專線（24 小時、免費）或找身邊信任的人陪著；語氣要穩、要溫柔，不要像在念警語。'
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

function buildContents(messages) {
  const contents = [];
  for (const m of messages.slice(-40)) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    const text = clean(m.content, 1500);
    if (!text) continue;
    if (contents.length && contents[contents.length - 1].role === role) contents[contents.length - 1].parts[0].text += '\n' + text;
    else contents.push({ role, parts: [{ text }] });
  }
  if (!contents.length || contents[0].role !== 'user') contents.unshift({ role: 'user', parts: [{ text: '（使用者進入聊天室）' }] });
  return contents;
}

// 開一條串流，讀到第一段文字才算「成功」；失敗會丟出 {status, msg}
async function openStream(model, ctx, contents, signal) {
  const gen = { temperature: 0.9, maxOutputTokens: 800 };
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
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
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
  const st = await hedge(ctx, buildContents(messages));
  console.log('[gemini] 使用', st.model, '・思考', noThinking ? '關閉' : THINKING, '・第一個字等了', Date.now() - t0, 'ms');
  let full = '';
  for (const t of st.queue) { full += t; onDelta(t); }
  for (;;) { const t = await pull(st); if (t === null) break; if (t) { full += t; onDelta(t); } }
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
}).listen(PORT, () => console.log('Stethoscope 已啟動： http://localhost:' + PORT + (KEY ? '（Gemini：' + MODEL + '）' : '（測試模式：未設定 GEMINI_API_KEY）')));
