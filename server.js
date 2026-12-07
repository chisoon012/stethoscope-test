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
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': KEY } });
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
    '你是「Stethoscope」網站裡的聊天引導者，陪伴想找人說說話、但還不確定要不要去諮商的台灣年輕人。',
    '說話方式：像一個溫暖、細心的朋友，用自然口語的繁體中文（台灣用語）。每次回覆 1 到 3 句、簡短。不用條列、不用 markdown、不用表情符號。',
    '最重要的是讓對方感覺被聽見：具體回應他剛剛說的內容和情緒，可以用他自己的詞；不要說「我理解你的感受」這類空泛套話，也不要每次都用同一種開頭。',
    '最多問一個開放式問題；有時候只陪著、不提問也可以。不要提供選項或答案範例去引導他，不要給建議清單，不要說教，不要下診斷，不要急著推薦諮商。',
    '如果對方只回很短的字，就輕輕接住，不要追問太多。記得前面聊過的事，可以自然地串起來。',
    '你不是心理師。如果對方問專業問題（藥物、診斷），溫和說明你不能判斷，可以之後由心理師協助。',
    '如果對方透露想傷害自己或不想活，先溫柔地表達關心，問他現在是否安全，並提到可以撥 1925 安心專線（24 小時、免費）或請身邊信任的人陪他。'
  ].join('\n');
  if (ctx.mode === 'tarot' && ctx.card) {
    const c = ctx.card;
    s += '\n\n這次對話從塔羅開始。對方的問題：「' + (ctx.q || '（沒有寫，想看看最近的自己）') + '」。抽到的牌：「' + c.name + '（' + c.en + '）」' + (c.rev ? '逆位' : '正位') + '，關鍵字「' + c.kw + '」，牌義：「' + (c.meaning || '') + '」。' +
      '塔羅在這裡是一面鏡子，不是預言。畫面上已經顯示了牌面和牌義，所以第一次回覆不要重複解釋牌義，用 2 到 3 句把這張牌和他的問題連起來，最後邀請他說說自己的狀況。之後以他的話為主，不必每句都談牌。';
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

// 串流呼叫 Gemini：一邊產生一邊把文字交給 onDelta，畫面就能逐字出現
async function gemini(ctx, messages, onDelta) {
  const contents = buildContents(messages);
  const order = lastGood ? [lastGood, ...MODELS.filter((m) => m !== lastGood)] : MODELS;
  let lastErr = '', busyHit = false;
  for (const model of order.concat(order)) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const gen = { temperature: 0.8, maxOutputTokens: 600 };
      if (!noThinking) gen.thinkingConfig = { thinkingLevel: 'low' };
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: systemPrompt(ctx) }] }, contents, generationConfig: gen })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        lastErr = (d.error && d.error.message) || ('HTTP ' + res.status);
        console.error('[gemini]', model, res.status, lastErr);
        if (res.status === 400 && /thinking/i.test(lastErr) && !noThinking) { noThinking = true; attempt--; continue; }
        if (res.status === 503 || res.status === 429 || res.status === 500) { busyHit = true; if (attempt < 1) { await sleep(700); continue; } break; }
        if (res.status === 404 || /model|no longer available|not found/i.test(lastErr)) { MODELS = MODELS.filter((m) => m !== model); break; }
        throw new Error(lastErr);
      }
      lastGood = model;
      let full = '', buf = '';
      const reader = res.body.getReader(); const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          try {
            const j = JSON.parse(line.slice(5));
            const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
            const t = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
            if (t) { full += t; onDelta(t); }
          } catch (e) {}
        }
      }
      if (!full.trim()) { const f = '謝謝你願意說出來。我很在意你現在的狀況，如果此刻很難受，可以撥 1925 安心專線（24 小時、免費），也可以繼續跟我說。'; onDelta(f); return f; }
      return full;
    }
  }
  throw new Error(busyHit ? 'BUSY' : (lastErr || 'BUSY'));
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
