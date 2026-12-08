{
// ============ 共用 ============
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app'), layer = $('#layer'), mini = $('#mini');
const store = {
  get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

// ============ 分流詞庫 ============
const CRISIS = ['想死', '自殺', '自殘', '不想活', '活著好累', '好想消失', '結束生命', '傷害自己', '活不下去', '割腕', '跳下去'];
const PRO = ['失眠', '睡不著', '恐慌', '喘不過氣', '吃不下', '暴食', '一直哭', '憂鬱', '焦慮', '創傷', '家暴', '被打', '霸凌', '沒有意義', '撐不下去'];
const TOPICS = {
  '職場': ['工作', '主管', '同事', '加班', '上班', '公司', '老闆', '離職'],
  '家庭': ['家人', '爸', '媽', '家裡', '父母', '兄弟', '姊妹', '吵架'],
  '感情': ['男友', '女友', '分手', '伴侶', '老公', '老婆', '感情', '曖昧', '喜歡的人'],
  '人際': ['朋友', '同學', '人際', '被排擠', '室友', '社交'],
  '學業': ['考試', '報告', '論文', '成績', '課業', '升學', '期中', '期末'],
  '自我價值': ['不夠好', '沒用', '比不上', '討厭自己', '失敗', '自卑'],
  '疲憊': ['好累', '疲倦', '沒力', '耗盡', '倦怠', '提不起勁']
};
const FEELINGS = ['煩', '難過', '想哭', '傷心', '委屈', '失落', '生氣', '火大', '不爽', '緊張', '擔心', '害怕', '不安', '孤單', '寂寞', '迷惘', '茫然', '空虛', '壓力', '後悔', '丟臉', '無力'];
function detect(t) {
  const hc = CRISIS.filter((w) => t.includes(w)), hp = PRO.filter((w) => t.includes(w));
  const ht = Object.keys(TOPICS).filter((k) => TOPICS[k].some((w) => t.includes(w)));
  const tw = Object.values(TOPICS).flat().filter((w) => t.includes(w));
  const fw = FEELINGS.filter((w) => t.includes(w));
  return { crisis: hc.length > 0, pro: hp.length > 0, topics: ht, words: [...hc, ...hp, ...tw, ...fw] };
}
const RANK = ['一般陪伴', '建議諮商', '轉介心理師', '危機'];

const DECK = [
      ['愚者', 'THE FOOL', '0', '願意踏出新的一步，帶著好奇出發', '想冒險，又擔心自己準備得不夠', '新的開始'],
      ['魔術師', 'THE MAGICIAN', 'I', '你手上其實已經有不少資源', '覺得有力使不出，開始懷疑自己的能力', '行動力'],
      ['女祭司', 'THE HIGH PRIESTESS', 'II', '答案可能藏在你的直覺裡', '心裡有個聲音，卻一直沒被好好聽見', '內在直覺'],
      ['皇后', 'THE EMPRESS', 'III', '允許自己被照顧、好好休息', '照顧別人太多，忘了照顧自己', '滋養'],
      ['皇帝', 'THE EMPEROR', 'IV', '需要一些秩序與界線來穩住自己', '對自己或別人的要求太緊，覺得很累', '界線'],
      ['教皇', 'THE HIEROPHANT', 'V', '可以向信任的人或專業尋求指引', '被很多「應該」綁住，不敢照自己的方式走', '指引'],
      ['戀人', 'THE LOVERS', 'VI', '面對一個需要用心做的選擇', '關係或選擇裡，有些說不出口的不一致', '選擇與關係'],
      ['戰車', 'THE CHARIOT', 'VII', '靠意志一步步往前推進', '用力過猛，方向卻有點失焦', '前進'],
      ['力量', 'STRENGTH', 'VIII', '溫柔地抱住自己，就是一種力量', '一直硬撐，累到快撐不住', '溫柔的韌性'],
      ['隱者', 'THE HERMIT', 'IX', '需要一段安靜，好好聽聽自己', '把自己關得太緊，有點孤單', '獨處'],
      ['命運之輪', 'WHEEL OF FORTUNE', 'X', '事情正在轉動，變化裡也藏著機會', '覺得卡在循環裡，同樣的事一直重演', '轉變'],
      ['正義', 'JUSTICE', 'XI', '看清事實，給自己一個公平的判斷', '對自己太嚴苛，或心裡覺得不公平', '平衡與真相'],
      ['吊人', 'THE HANGED MAN', 'XII', '換個角度看，暫停也是一種前進', '卡住很久，卻不知道自己在等什麼', '暫停'],
      ['死神', 'DEATH', 'XIII', '某些事正在結束，為新的開始騰出空間', '想放下，卻還捨不得', '告別'],
      ['節制', 'TEMPERANCE', 'XIV', '慢慢調和，找回生活的平衡', '生活某一邊太滿、另一邊太空', '調和'],
      ['惡魔', 'THE DEVIL', 'XV', '看見那些讓你放不下的牽絆', '開始想從某個束縛裡鬆開', '牽絆'],
      ['高塔', 'THE TOWER', 'XVI', '突如其來的變動，讓舊的結構鬆動', '一直壓著的壓力，快要撐不住了', '震盪'],
      ['星星', 'THE STAR', 'XVII', '在疲憊裡，仍保有一點希望', '暫時看不見光，但光沒有消失', '希望'],
      ['月亮', 'THE MOON', 'XVIII', '說不清的不安，還在霧裡摸索', '霧慢慢散開，開始看清一些事', '不安'],
      ['太陽', 'THE SUN', 'XIX', '真實地做自己，就會發光', '外表開朗，心裡卻有點勉強', '真實的快樂'],
      ['審判', 'JUDGEMENT', 'XX', '重新檢視過去，聽見心裡的召喚', '對過去的自己，還不太能原諒', '覺醒'],
      ['世界', 'THE WORLD', 'XXI', '一個階段的完成，值得肯定自己', '差最後一步，總覺得還不夠完整', '完成']
    ].map((c) => ({ name: c[0], en: c[1], roman: c[2], up: c[3], rev: c[4], kw: c[5] }));

// ============ 聊天狀態（存在本分頁，換頁不會消失）============
const chat = store.get('st_chat', null) || newChat('tarot');
function newChat(mode) { return { mode, stage: mode === 'tarot' ? 'ask' : 'chat', q: '', card: null, rev: false, quiz: null, msgs: [], userTurns: 0, crisis: false, offered: false, wrapped: false, transferred: false, session: null }; }
function saveChat() { store.set('st_chat', chat); }
function resetChat(mode) { Object.assign(chat, newChat(mode)); saveChat(); }

function newSession(entry, detail) {
  return { id: 'S' + Math.floor(1000 + Math.random() * 9000), entry, startedAt: Date.now(), turns: 0, keywords: [], topics: [], level: '一般陪伴', excerpt: '', detail: detail || '', requested: false };
}
function report() { if (!chat.session) return; fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(chat.session) }).catch(() => {}); }

let busy = false;
async function askAI(onText) {
  const body = { role: chat.transferred ? 'therapist' : 'guide', pro: THERAPIST, mode: chat.mode, q: chat.q, quiz: chat.quiz, card: chat.card != null ? { name: DECK[chat.card].name, en: DECK[chat.card].en, kw: DECK[chat.card].kw, meaning: chat.rev ? DECK[chat.card].rev : DECK[chat.card].up, rev: chat.rev } : null,
    messages: chat.msgs.filter((m) => (m.t === 'me' || m.t === 'ai' || m.t === 'seed') && !m.live).map((m) => ({ role: m.t === 'ai' ? 'assistant' : 'user', content: (chat.transferred && m.t === 'ai' && !m.pro ? '（這句是 AI 引導者先前說的）' : '') + m.text, seed: m.t === 'seed' || undefined })) };
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok || (r.headers.get('content-type') || '').includes('json')) { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || '連線失敗'); onText(d.text || ''); return d.text || ''; }
  const reader = r.body.getReader(); const dec = new TextDecoder(); let full = '';
  for (;;) { const { value, done } = await reader.read(); if (done) break; full += dec.decode(value, { stream: true }); onText(full); }
  return full;
}
// 捲到最新一則，並讓它停在下方輸入框的上面（輸入框固定在底部，會蓋住最後一則）
function scrollToEnd(smooth) {
  const log = $('#log'); const last = log && log.lastElementChild; if (!last) return;
  const comp = document.querySelector('.composer');
  const room = window.innerHeight - (comp ? comp.offsetHeight + 28 : 24);
  const top = window.scrollY + last.getBoundingClientRect().bottom - room;
  if (top > window.scrollY + 2) window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
}
let typing = false; // AI 還在打字時不能送出下一則，避免兩段回覆疊在一起
// 把收到的文字用穩定的速度一個個顯示出來（Gemini 有時一次丟一大段、有時停一下，直接顯示會一頓一頓的）
function typer(live) {
  let target = '', shown = 0, timer = null, finished = false, onDone = null;
  const el = () => document.querySelector('#log .live');
  const step = () => {
    const rem = target.length - shown;
    if (rem > 0) {
      shown += Math.max(1, Math.ceil(rem / 12));
      live.text = target.slice(0, shown);
      const e = el(); if (e) e.textContent = live.text; else renderChatLog();
      scrollToEnd(false);
    } else if (finished) { clearInterval(timer); timer = null; if (onDone) onDone(); }
  };
  return {
    push(full) { target = full; if (!timer) timer = setInterval(step, 30); },
    finish() { finished = true; return new Promise((r) => { if (!timer) return r(); onDone = r; }); },
    stop() { if (timer) clearInterval(timer); timer = null; live.text = target; }
  };
}
async function aiTurn() {
  busy = true; typing = true; renderChatLog();
  const live = { t: 'ai', text: '', live: true, pro: !!chat.transferred || undefined };
  const ty = typer(live);
  const onText = (full) => { if (!live.shown) { live.shown = true; chat.msgs.push(live); busy = false; renderChatLog(); } ty.push(full); };
  try {
    try { await askAI(onText); }
    catch (e) { if (e.message !== 'BUSY' || live.shown) throw e; await new Promise((r) => setTimeout(r, 2500)); await askAI(onText); }
    await ty.finish();
    if (!live.shown) { live.text = '…'; chat.msgs.push(live); }
  } catch (e) {
    ty.stop();
    const msg = e.message === 'BUSY' ? 'AI 這會兒有點忙，等幾秒再傳一次就好，我還在這裡。' : '抱歉，我這邊暫時連不上（' + e.message + '）。你可以再傳一次，或先看看其他頁面。';
    if (live.shown) live.text += (live.text ? '\n' : '') + msg; else { live.text = msg; chat.msgs.push(live); }
  }
  delete live.live; delete live.shown; busy = false; typing = false; saveChat(); renderChatLog();
}
async function sendMsg(text) {
  const d = detect(text);
  chat.msgs.push({ t: 'me', text }); chat.userTurns++;
  const s = chat.session;
  s.turns = chat.userTurns; s.excerpt = text.slice(0, 40);
  s.keywords = [...new Set(s.keywords.concat(d.words))]; s.topics = [...new Set(s.topics.concat(d.topics))];
  const lv = d.crisis ? '危機' : d.pro ? '轉介心理師' : s.topics.length >= 2 ? '建議諮商' : '一般陪伴';
  if (RANK.indexOf(lv) > RANK.indexOf(s.level)) s.level = lv;
  saveChat(); report();
  await aiTurn();
  if (d.crisis && !chat.crisis) { chat.crisis = true; chat.offered = true; chat.msgs.push({ t: 'crisis' }); }
  else if (d.pro && !chat.offered && !chat.crisis && !chat.transferred) { chat.offered = true; chat.msgs.push({ t: 'offer' }); }
  else if (!chat.wrapped && !chat.crisis && !chat.transferred && !d.pro && (chat.userTurns >= 4 || s.level === '建議諮商')) { chat.wrapped = true; chat.msgs.push({ t: 'wrap', mapFirst: s.level === '建議諮商' }); }
  saveChat(); renderChatLog();
}
// 模擬的心理師（測試版由 AI 扮演，畫面上會標示「模擬」）
const THERAPIST = { name: '林予安', title: '諮商心理師' };
async function transfer() {
  if (chat.transferred) return;
  chat.transferred = true; chat.offered = true; chat.session.requested = true;
  if (RANK.indexOf(chat.session.level) < 2) chat.session.level = '轉介心理師';
  chat.msgs.push({ t: 'sys', text: '正在為你連線專業心理師，剛剛的對話會一起帶過去，不用重講。（測試版：心理師由 AI 模擬）' });
  saveChat(); report(); busy = true; renderChatLog();
  await new Promise((r) => setTimeout(r, 2200));
  chat.msgs.push({ t: 'sys', text: THERAPIST.name + ' ' + THERAPIST.title + ' 加入了對話' });
  saveChat(); renderChatLog();
  await new Promise((r) => setTimeout(r, 900));
  await aiTurn();
}

// ============ 頁面：我想聊聊 ============
function pageChat() {
  const tab = (m, l) => `<button type="button" role="tab" class="${chat.mode === m ? 'on' : ''}" aria-selected="${chat.mode === m}" data-mode="${m}">${l}</button>`;
  app.className = '';
  app.innerHTML = `
  <section class="head"><span class="eyebrow">CELESTIAL CONVERSATIONS</span><h1>我想聊聊</h1>
  <p>先抽一張塔羅牌，從牌面聊起；也可以直接說說心情，或帶著心理測驗的結果來聊。引導者不會給你診斷，只會陪你慢慢把話說清楚。</p>
  <div class="seg" role="tablist" aria-label="對話入口">${tab('tarot', '算塔羅再聊')}${tab('direct', '直接聊聊')}${tab('quiz', '帶著測驗結果聊')}</div></section>
  <div id="chatArea"></div>`;
  app.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => startMode(b.dataset.mode));
  renderChatArea();
}
function startMode(m) {
  if (chat.mode === m && (chat.msgs.length || m === 'tarot' && chat.stage !== 'ask')) { renderChatArea(); return; }
  if (chat.msgs.length && !confirmSwitch()) return;
  resetChat(m);
  if (m === 'direct') { chat.session = newSession('直接聊聊'); chat.msgs.push({ t: 'ai', text: '嗨，最近還好嗎？想從哪裡說起都可以，一句話、一個詞也沒關係。' }); report(); }
  if (m === 'quiz') {
    const r = store.get('st_result', null);
    if (r) { chat.quiz = r; chat.session = newSession('測驗結果', r.scale + '・' + r.score + '・' + r.level); chat.session.level = r.tier >= 2 ? '轉介心理師' : r.tier === 1 ? '建議諮商' : '一般陪伴'; chat.msgs.push({ t: 'seed', text: '我剛做完心理測驗，想聊聊結果。' }); saveChat(); report(); pageChat(); aiTurn(); return; }
  }
  saveChat(); pageChat();
}
let switchArmed = 0;
function confirmSwitch() { if (Date.now() - switchArmed < 4000) return true; switchArmed = Date.now(); toast('再點一次就會開始新的對話（目前的對話會清除）'); return false; }
function toast(t) { const d = document.createElement('div'); d.className = 'sys'; d.style.cssText = 'position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:60;background:#fff;border:1px solid #D9E3EA;box-shadow:0 10px 30px rgba(30,34,56,.12)'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }

function renderChatArea() {
  const a = $('#chatArea'); if (!a) return;
  if (chat.mode === 'quiz' && !chat.quiz) {
    a.innerHTML = `<div class="panel stage"><h2 style="font-size:24px">還沒有測驗結果</h2><p class="muted">先做一份心理測驗，結果會帶進聊天室，引導者會從你的結果開始陪你聊。</p><a class="btn" href="#check">去做心理測驗</a></div>`; return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'ask') {
    a.innerHTML = `<div class="panel stage">
      <div class="fan" aria-hidden="true"><div class="cb b1">✦</div><div class="cb b2">☾</div><div class="cb b3">✦</div></div>
      <p style="margin:0;font-size:17px;letter-spacing:.08em">塔羅在這裡是一面鏡子，幫你看見自己在意的事。</p>
      <form class="ask" id="askForm"><label for="q" hidden>你的問題</label><input id="q" maxlength="60" autocomplete="off" placeholder="寫下你想問的事" value="${esc(chat.q)}"><button class="btn" type="submit" style="min-height:38px;padding:0 20px;font-size:13px">開始洗牌</button></form></div>`;
    $('#askForm').onsubmit = (e) => { e.preventDefault(); chat.q = $('#q').value.trim(); chat.stage = 'shuffle'; chat.shuf = 0; saveChat(); renderChatArea(); };
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'shuffle') {
    a.innerHTML = `<div class="panel stage"><h2 style="font-size:20px">一邊想著你的問題，一邊洗牌</h2><p class="muted">「${esc(chat.q || '想看看最近的自己')}」</p>
      <button class="deck" id="deck" type="button" aria-label="點一下洗牌"><div class="cb d1">✦</div><div class="cb d2" style="transform:translateY(-4px)">☾</div><div class="cb d3">✦</div></button>
      <p class="small" id="shufN">點牌堆洗牌，洗好了就切牌</p><button class="btn" id="toCut" type="button" disabled>洗好了，切牌</button></div>`;
    $('#deck').onclick = () => { const d = $('#deck'); d.classList.remove('shuf'); void d.offsetWidth; d.classList.add('shuf'); chat.shuf = (chat.shuf || 0) + 1; $('#shufN').textContent = '已洗牌 ' + chat.shuf + ' 次'; $('#toCut').disabled = false; };
    $('#toCut').onclick = () => { chat.stage = 'cut'; saveChat(); renderChatArea(); };
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'cut') {
    a.innerHTML = `<div class="panel stage"><h2 style="font-size:20px">憑直覺，選一疊牌切開</h2><div class="row" style="justify-content:center;gap:22px">${['左', '中', '右'].map((x, k) => `<button class="pile" type="button" data-pile="${k}" aria-label="${x}邊這疊">${x}</button>`).join('')}</div></div>`;
    a.querySelectorAll('[data-pile]').forEach((b) => b.onclick = () => { chat.stage = 'draw'; saveChat(); renderChatArea(); });
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'draw') {
    const order = DECK.map((_, i) => i).sort(() => Math.random() - 0.5);
    a.innerHTML = `<div class="panel stage"><h2 style="font-size:20px">從牌堆中抽出 1 張牌</h2><p class="small">憑直覺選一張，它會是給你的指引</p><div class="spread">${order.map((ci, k) => `<button type="button" data-c="${ci}" aria-label="第 ${k + 1} 張"></button>`).join('')}</div></div>`;
    a.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { chat.card = +b.dataset.c; chat.rev = Math.random() < 0.3; chat.stage = 'reveal'; saveChat(); renderChatArea(); });
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'reveal') {
    const c = DECK[chat.card];
    a.innerHTML = `<div class="panel stage"><h2 style="font-size:20px">這是給你的牌</h2>
      <div class="face${chat.rev ? ' rev' : ''}"><div class="fn"><i>${esc(c.roman)}</i><b>${esc(c.name)}</b><i>${esc(c.en)}</i></div><span class="small">給你的指引・${chat.rev ? '逆位' : '正位'}</span></div>
      <button class="btn" id="toChat" type="button">進入聊天室看解讀</button><p class="small">解讀會出現在聊天室裡，你可以邊看邊問。</p></div>`;
    $('#toChat').onclick = () => {
      chat.stage = 'chat';
      chat.session = newSession('塔羅破冰', c.name + (chat.rev ? '（逆位）' : '') + (chat.q ? '・' + chat.q.slice(0, 20) : ''));
      chat.msgs.push({ t: 'reading' });
      chat.msgs.push({ t: 'seed', text: '我抽好牌了，想聽聽這張牌對我的問題說了什麼。' });
      const dq = detect(chat.q || '');
      const s = chat.session;
      s.keywords = [...new Set(s.keywords.concat(dq.words))]; s.topics = [...new Set(s.topics.concat(dq.topics))];
      if (dq.crisis) s.level = '危機'; else if (dq.pro) s.level = '轉介心理師';
      if (dq.crisis) { chat.crisis = true; chat.offered = true; s.excerpt = (chat.q || '').slice(0, 40); }
      saveChat(); report(); renderChatArea();
      aiTurn().then(() => { if (dq.crisis) { chat.msgs.push({ t: 'crisis' }); } else if (dq.pro && !chat.offered) { chat.offered = true; chat.msgs.push({ t: 'offer' }); } saveChat(); renderChatLog(); });
    };
    return;
  }
  // 聊天室
  let top = '';
  if (chat.mode === 'tarot' && chat.card != null) {
    top = `<div class="row" style="justify-content:space-between;align-items:center"><span class="small">這次的牌・${esc(DECK[chat.card].name)}（${chat.rev ? '逆位' : '正位'}）</span><button class="btn-l" type="button" id="redraw">重新占卜</button></div>`;
  }
  if (chat.mode === 'quiz' && chat.quiz) top = `<div class="panel" style="padding:18px 22px"><span class="small">帶著測驗結果</span><div class="serif" style="font-weight:500">${esc(chat.quiz.scale)}・${esc(chat.quiz.level)}（${esc(chat.quiz.score)}）</div></div>`;
  a.innerHTML = `${top}<div class="chatbox" id="log" aria-live="polite"></div>
    <form class="ask composer" id="sendForm"><label for="msg" hidden>輸入你想說的話</label><input id="msg" autocomplete="off" placeholder="想到什麼就寫什麼，一個詞也可以…"><button class="btn" type="submit" id="sendBtn">送出</button></form>
    <p class="small" style="text-align:center;margin-top:12px">引導者是 AI，不是心理師，也不會給診斷。若有立即危險，請撥 1925 安心專線或 119。</p>`;
  const rd = $('#redraw'); if (rd) rd.onclick = () => { if (chat.msgs.length > 2 && !confirmSwitch()) return; resetChat('tarot'); pageChat(); };
  $('#sendForm').onsubmit = (e) => { e.preventDefault(); const t = $('#msg').value.trim(); if (!t || busy || typing) return; $('#msg').value = ''; sendMsg(t); };
  renderChatLog();
}
function renderChatLog() {
  const log = $('#log'); if (!log) return;
  const links = (first) => (first ? [['找附近資源', '#map'], ['做一份心理測驗', '#check'], ['看看過來人故事', '#stories']] : [['做一份心理測驗', '#check'], ['看看過來人故事', '#stories'], ['找附近資源', '#map']]).map(([l, h]) => `<a class="btn-l" href="${h}">${l}</a>`).join('');
  log.innerHTML = chat.msgs.map((m, i) => {
    if (m.t === 'me') return `<div class="msg me">${esc(m.text)}</div>`;
    if (m.t === 'ai' && m.pro) return `<div class="pro-wrap"><span class="pro-name"><i>${THERAPIST.name[0]}</i>${THERAPIST.name}・${THERAPIST.title}<em>模擬</em></span><div class="msg ai pro${m.live ? ' live' : ''}">${esc(m.text)}</div></div>`;
    if (m.t === 'ai') return `<div class="msg ai${m.live ? ' live' : ''}">${esc(m.text)}</div>`;
    if (m.t === 'reading') { const c = DECK[chat.card]; if (!c) return ''; const mean = chat.rev ? c.rev : c.up;
      return `<div class="reading"><div class="face${chat.rev ? ' rev' : ''}"><div class="fn"><i>${esc(c.roman)}</i><b>${esc(c.name)}</b></div><span class="small">${chat.rev ? '逆位' : '正位'}</span></div>
      <div style="flex:1 1 260px;display:flex;flex-direction:column;gap:8px"><span class="eyebrow">YOUR READING</span><span class="small">關於「${esc(chat.q || '想看看最近的自己')}」・單張指引</span><strong style="font-weight:500">給你的指引・${esc(c.name)}（${chat.rev ? '逆位' : '正位'}）・${esc(c.kw)}</strong><p class="muted">${esc(mean)}</p><p class="small" style="margin:0">牌不會替你決定答案，但它也許照見了你心裡已經在意的事。</p></div></div>`; }
    if (m.t === 'sys') return `<div class="sys" role="status">${esc(m.text)}</div>`;
    if (m.t === 'crisis') return `<div class="ccard" role="alert"><strong>你現在不用一個人撐著</strong><p>有受過訓練的心理師可以馬上用文字陪你，不用開口，剛剛說過的話也不用再重講一次。</p>
      ${chat.transferred ? '<p class="sys" style="align-self:stretch">已為你轉給心理師，他會在這段對話裡陪你。</p>' : '<button class="btn" type="button" data-act="transfer">現在跟真人心理師聊</button>'}
      <div class="row"><a class="btn-l" href="tel:1925">撥打 1925 安心專線（24 小時）</a><a class="btn-l" href="#map" data-act="crisismap">附近的免費心衛中心</a></div></div>`;
    if (m.t === 'offer') return chat.transferred || m.dismissed ? '' : `<div class="ccard"><strong>要不要讓專業心理師陪你聊？</strong><p>你提到的狀況，很值得由受過訓練的心理師一起陪你看。轉過去一樣是文字對談，剛剛說過的話${chat.card != null ? '和抽到的牌' : ''}都會一起帶過去。</p>
      <div class="row"><button class="btn" type="button" data-act="transfer">好，轉給心理師</button><button class="btn-l" type="button" data-act="dismiss" data-i="${i}">先繼續聊</button></div></div>`;
    if (m.t === 'wrap') return `<div class="ccard soft"><p class="serif" style="color:#3F5868">想繼續聊也可以，或者從這裡走下一步：</p><div class="row">${chat.transferred ? '' : '<button class="btn" type="button" data-act="transfer">跟真人心理師聊</button>'}${links(m.mapFirst)}</div></div>`;
    return '';
  }).join('') + (busy ? '<div class="msg ai" aria-label="引導者正在輸入"><span class="dots"><span></span><span></span><span></span></span></div>' : '');
  log.querySelectorAll('[data-act=transfer]').forEach((b) => b.onclick = transfer);
  log.querySelectorAll('[data-act=dismiss]').forEach((b) => b.onclick = () => { chat.msgs[+b.dataset.i].dismissed = true; saveChat(); renderChatLog(); });
  log.querySelectorAll('[data-act=crisismap]').forEach((b) => b.onclick = () => store.set('st_map_free', 1));
  const sb = $('#sendBtn'); if (sb) sb.disabled = busy || typing;
  scrollToEnd(true);
}

// ============ 頁面：過來人故事 ============
const STORIES = [
  { tags: ['覺得自己沒那麼嚴重'], surface: '#看似正常卻好累', title: '「我又沒怎樣，只是每天都好累」', who: '台北・27歲行銷企劃｜曾猶豫半年才踏進諮商室', count: 128, excerpt: '我一直覺得要「很嚴重」才配去諮商。後來才發現，那份說不出口的累本身就值得被處理。', pos: 'left:3%;top:4%;width:23.8%;animation-delay:0s',
    full: ['工作做得完、朋友也照常見，看起來什麼都正常。但每天早上睜開眼，第一個念頭都是「又要開始了」。我上網查過諮商，可是總覺得：比我辛苦的人那麼多，我去佔一個位置好像不太好意思。', '第一次去，我花了十分鐘解釋「我其實沒有很嚴重」。心理師聽完只說：「你很努力在確認自己有沒有資格來，這件事本身好像就很累。」那一刻我突然鼻酸。後來我們每次聊的，都是很日常的小事。', '不用等到崩潰才去。你覺得「好像有點卡」的時候，就已經是很好的時機了。'] },
  { tags: ['職場無力感'], surface: '#下班後的空白', title: '「下班後在車上發呆半小時，才敢回家」', who: '新北・33歲工程師｜第一次諮商就哭了', count: 96, excerpt: '我以為我只是不夠抗壓。心理師沒有叫我加油，只問我：那半小時裡，你在想什麼？', pos: 'left:30%;top:0;width:20.6%;animation-delay:-3s', full: ["每天下班把車停進地下室，我都會在車上坐半小時，什麼也不做，就是發呆。家裡沒有人逼我，可是一想到上樓要打起精神說話，就覺得沒有力氣。我以為是自己不夠抗壓，同事都撐得住，為什麼我不行。", "是太太先幫我查了公司的員工協助方案。第一次諮商，我才講到「在車上坐半小時」就哭了，自己都嚇一跳。心理師沒有叫我加油，只問我：那半小時裡，你在想什麼？我才發現，那是我一天裡唯一不用回應任何人的時間。", "如果你也有一段「不敢回家」或「不想開口」的空白，那不是你軟弱，可能是你已經撐了很久。不用等到撐不住才去，說出來，會比你想像的輕鬆一點。"] },
  { tags: ['關係裡的委屈'], surface: '#習慣委屈求全', title: '「我總是那個說『沒關係』的人」', who: '台中・24歲研究生｜諮商三個月', count: 152, excerpt: '原來「沒關係」說太多次，身體會先替你喊累。第一次練習說「我其實有點在意」。', pos: 'left:53%;top:8%;width:25.5%;animation-delay:-6s', full: ["朋友臨時放鴿子，我說沒關係；組員把報告丟給我，我也說沒關係。久了大家都覺得我很好相處，只有我知道，每次說完都會悶好幾天，晚上睡不好、胃也常常痛。", "是學校諮商中心的海報讓我鼓起勇氣預約。心理師陪我一起回想：第一次學會說「沒關係」是什麼時候？我們每週練習一件小事，從跟室友說「這週換你倒垃圾」開始。第一次說出「我其實有點在意」時，我緊張到手在抖，結果對方只說：「好啊，抱歉沒注意到。」", "「沒關係」說太多次，身體會先替你喊累。你的在意也是很重要的，不用全部吞下去。"] },
  { tags: ['第一次用免費諮商'], surface: '#青壯世代方案', title: '「免費諮商，真的不用證明自己很慘」', who: '高雄・29歲護理師｜用完 3 次免費諮商', count: 87, excerpt: '打電話預約前我準備了一大段解釋，結果櫃台只問我方便的時間。', pos: 'left:79%;top:1.4%;width:19.7%;animation-delay:-2s', full: ["輪班兩年，我常常下班後一個人哭，可是又覺得自己只是累，沒有到需要看心理師的程度。聽說有 3 次免費諮商的方案，我第一個念頭是：會不會要證明自己很嚴重才能用？", "打電話預約前，我在紙上寫了一大段解釋，準備說服對方我「有資格」。結果櫃台只問我方便的時間。第一次見面，心理師先說明保密，然後問我最近睡得好嗎。三次聊下來，我學會在下班路上幫自己留一點「關機時間」，也決定之後自費繼續談。", "免費資源就是為了像我們這樣「還撐得住、但很累」的人設計的。不用先證明自己很慘，覺得需要，就可以去用。"] },
  { tags: ['職場無力感'], surface: '#腦中停不下來', title: '「主管一句話，我能反覆想一整晚」', who: '桃園・31歲業務｜猶豫一年才預約', count: 74, excerpt: '諮商沒有讓主管變好，但讓我知道那些聲音不全是事實。', pos: 'left:13%;top:54%;width:21.4%;animation-delay:-5s', full: ["主管在會議上一句「這個你再想想」，我可以在腦中重播一整晚，從「是不是我做錯了」想到「我是不是不適合這份工作」。隔天上班又裝沒事，但其實很怕再被點名。", "猶豫了一年，我才預約諮商。心理師請我把那些反覆出現的句子寫下來，一句一句看：哪些是主管真的說的，哪些是我自己補上去的。我才發現，大部分最傷人的話，其實是我自己對自己說的。", "諮商沒有讓主管變好，但讓我知道，腦中那些聲音不全是事實。如果你也常常被一句話困住一整晚，可以找個人一起把它拆開來看。"] },
  { tags: ['第一次用免費諮商', '覺得自己沒那麼嚴重'], surface: '#擔心留下紀錄', title: '「怕被家人知道，所以一直不敢去」', who: '台南・22歲大學生｜去了學校諮商中心', count: 110, excerpt: '心理師第一次見面就先跟我說明保密原則，我才敢把話說完。', pos: 'left:40%;top:56.8%;width:23%;animation-delay:-8s', full: ["我家覺得看心理師就是「有病」。大二那年我常常失眠、上課一直分心，很想找人聊，卻怕留下紀錄被家人知道，也怕以後影響找工作，所以一直拖著。", "後來室友陪我走到學校諮商中心門口。心理師第一次見面就先說明保密原則：什麼情況會保密、什麼情況例外，紀錄也不會讓家人或老師看到。聽完我才敢把話說完。那學期我去了八次，期末失眠慢慢好了。", "擔心隱私很正常，你可以第一次見面就直接問心理師保密怎麼做。學校諮商中心是免費的，也是很好的第一步。"] },
  { tags: ['關係裡的委屈', '覺得自己沒那麼嚴重'], surface: '#假裝沒事', title: '「分手後笑得很正常，只有我知道不正常」', who: '台北・35歲設計師｜諮商半年', count: 63, excerpt: '我以為時間會處理一切。諮商讓我允許自己難過，而不是趕快好起來。', pos: 'left:68%;top:54%;width:22.2%;animation-delay:-4s', full: ["分手後我照常上班、跟朋友吃飯，大家都說我恢復得很快。可是一個人回到家，就會對著手機發呆到半夜，連聽到某首歌都會突然掉眼淚。", "朋友推薦我去諮商的時候，我還說「這種事時間久了就會好」。第一次去，我習慣性地邊笑邊講，心理師停下來問我：你現在其實很難過，對嗎？那一刻我才哭出來。半年裡，我們慢慢整理那段關係，也整理我為什麼總覺得要趕快好起來。", "你不用急著好起來。允許自己難過，本身就是在照顧自己。"] }
];
const sv = { tag: '全部', view: 'drift' };
function pageStories() {
  app.className = 'wide';
  const labels = ['全部', '覺得自己沒那麼嚴重', '職場無力感', '關係裡的委屈', '第一次用免費諮商'];
  const mine = store.get('st_mine', []);
  const all = STORIES.concat(mine.map((m) => ({ tags: [], surface: '#你吹出的泡泡', title: '「' + m.title + '」', who: '匿名分享', count: 1, excerpt: m.worry || m.process || m.advice, full: [m.worry, m.process, m.advice], pos: '' })));
  const shown = all.map((s, i) => ({ ...s, i })).filter((s) => sv.tag === '全部' || s.tags.includes(sv.tag) || !s.pos);
  app.innerHTML = `<section class="head"><span class="eyebrow">STARDUST · DRIFTING STORIES</span><h1>任何讓你覺得卡住的小事，<br>都值得好好被聽見。</h1><p>這裡漂著的每一顆泡泡，都是有人曾經猶豫、後來真的走進諮商室的經驗。</p></section>
  <div class="row" style="margin-top:8px">${labels.map((l) => `<button class="pill ${sv.tag === l ? 'on' : ''}" type="button" data-tag="${esc(l)}">#${esc(l)}</button>`).join('')}</div>
  ${sv.view === 'drift' ? `<section class="field" aria-label="故事泡泡">${shown.filter((s) => s.pos).map((s) => `<button class="bubble" type="button" data-s="${s.i}" style="${s.pos}"><span class="s">${esc(s.surface)}</span><span class="t">${esc(s.title)}</span><span class="w">${esc(s.who)}</span><span class="c">♡ ${s.count} 人也有共鳴</span></button>`).join('')}</section>`
    : `<section class="grid">${shown.map((s) => `<button class="scard" type="button" data-s="${s.i}"><span class="small" style="color:#6E8796;font-weight:500">${esc(s.surface)}</span><strong class="serif" style="font-size:18px">${esc(s.title)}</strong><span class="muted" style="font-size:14px;line-height:1.8">${esc(s.excerpt)}</span><span class="small">${esc(s.who)}</span></button>`).join('')}</section>`}`;
  app.querySelectorAll('[data-tag]').forEach((b) => b.onclick = () => { sv.tag = b.dataset.tag; pageStories(); });
  app.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => openStory(all[+b.dataset.s]));
}
function openStory(s) {
  const sec = s.full ? [['I', '當時的困擾與猶豫', s.full[0]], ['II', '真實走進諮商室的過程', s.full[1]], ['III', '過來人想對你說的話', s.full[2]]] : [['', '他的故事', s.excerpt]];
  openLayer(`<div class="overlay" data-close><article class="modal" role="dialog" aria-modal="true" aria-labelledby="st-t">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><div class="row">${s.tags.map((t) => `<span class="badge" style="background:rgba(159,182,198,.14);color:#4F6B7C">#${esc(t)}</span>`).join('')}</div><button class="x" type="button" data-close aria-label="關閉">×</button></div>
    <h2 id="st-t" style="font-size:26px">${esc(s.title)}</h2><p class="small">${esc(s.who)}</p>
    ${sec.map(([n, h, p]) => `<section><h3 style="font-size:17px;margin-bottom:6px">${n ? `<span style="font-family:Quicksand,sans-serif;color:#6E8796;margin-right:8px">${n}</span>` : ''}${h}</h3><p class="serif" style="margin:0;line-height:2;color:#3F5868">${esc(p)}</p></section>`).join('')}
    <div class="row" style="border-top:1px solid #E6EDF2;padding-top:18px"><button class="btn-l" type="button" id="same">我也有類似的感受・${s.count}</button><a class="btn" href="#chat" data-close>去聊聊</a><a class="btn-l" href="#map" data-close>附近友善資源</a></div></article></div>`);
  $('#same').onclick = (e) => { s.count++; e.target.textContent = '謝謝你，你不孤單・' + s.count; e.target.disabled = true; };
}

function openShare() {
  openLayer(`<div class="overlay" data-close><form class="modal" id="shareForm" role="dialog" aria-modal="true" aria-labelledby="sh-t">
    <div style="display:flex;justify-content:space-between;gap:12px"><div><span class="eyebrow">BLOW A BUBBLE</span><h2 id="sh-t" style="font-size:22px;margin-top:6px">匿名分享你的諮商經驗</h2><p class="small">不需要登入，只會存在你的瀏覽器裡。</p></div><button class="x" type="button" data-close aria-label="關閉">×</button></div>
    <label class="small">故事標題<input class="field2" id="sh1" maxlength="30" required></label>
    <label class="small">當時的困擾與猶豫<textarea class="field2" id="sh2" maxlength="300"></textarea></label>
    <label class="small">真實走進諮商室的過程<textarea class="field2" id="sh3" maxlength="300"></textarea></label>
    <label class="small">想對還在猶豫的人說的話<textarea class="field2" id="sh4" maxlength="200"></textarea></label>
    <button class="btn" type="submit" style="align-self:flex-start">讓它漂出去</button></form></div>`);
  $('#shareForm').onsubmit = (e) => { e.preventDefault(); const m = { title: $('#sh1').value.trim(), worry: $('#sh2').value.trim(), process: $('#sh3').value.trim(), advice: $('#sh4').value.trim() }; if (!m.title) return; store.set('st_mine', store.get('st_mine', []).concat([m])); closeLayer(); sv.view = 'grid'; pageStories(); toast('你的泡泡漂出去了'); };
}
function openHelp() {
  openLayer(`<div class="overlay" data-close><div class="modal" role="dialog" aria-modal="true" aria-labelledby="hp-t">
    <div style="display:flex;justify-content:space-between;gap:12px"><div><span class="eyebrow">HUMAN SUPPORT</span><h2 id="hp-t" style="font-size:22px;margin-top:6px">現在就想找個人說說話</h2></div><button class="x" type="button" data-close aria-label="關閉">×</button></div>
    <p class="muted" style="font-size:14px">以下專線 24 小時、免付費。不用想好要說什麼，打過去說「我不知道怎麼開始」也可以。</p>
    ${[['安心專線', '衛福部・依舊愛我', '1925'], ['生命線', '要救救我', '1995'], ['張老師專線', '依舊幫你', '1980']].map(([n, s, num]) => `<a class="hot" href="tel:${num}"><span><strong style="font-weight:500">${n}</strong><br><span class="small">${s}</span></span><span style="font:500 24px Quicksand,sans-serif">${num}</span></a>`).join('')}
    <button class="btn" type="button" id="toHuman" style="align-self:flex-start">不想開口？在聊天室轉給真人心理師</button></div></div>`);
  $('#toHuman').onclick = () => {
    closeLayer();
    if (!chat.session) { resetChat('direct'); chat.session = newSession('直接聊聊'); chat.msgs.push({ t: 'ai', text: '嗨，我在這裡。想從哪裡說起都可以。' }); }
    if (!chat.transferred) transfer();
    if (route() !== 'chat') location.hash = '#chat'; else pageChat();
  };
}
function openLayer(html) {
  layer.innerHTML = html;
  layer.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.tagName !== 'DIV') closeLayer(); }));
}
function closeLayer() { layer.innerHTML = ''; }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && layer.innerHTML && !guideOpen) closeLayer(); });

// ============ 頁面：心理測驗 ============
const sum = (a) => a.reduce((x, y) => x + y, 0);
const SCALES = [
  { id: 'bsrs', short: '心情溫度計', sub: 'BSRS-5 簡式健康量表', ask: '最近一星期，睡得好嗎？心情還好嗎？', name: '心情溫度計 BSRS-5', mins: 1, prompt: '最近一星期，以下困擾的程度', note: '量表：簡式健康量表 BSRS-5（台大李明濱教授等編製）。第 6 題「自殺想法」單獨計分。',
    opts: [['完全沒有', 0], ['輕微', 1], ['中等程度', 2], ['厲害', 3], ['非常厲害', 4]], items: ['睡眠困難，譬如難以入睡、易醒或早醒', '感覺緊張或不安', '覺得容易苦惱或動怒', '感覺憂鬱、心情低落', '覺得比不上別人', '有自殺的想法'],
    calc: (a) => sum(a.slice(0, 5)), max: 20, flag: (a) => a[5] >= 2, flagBand: { level: '需要立即關心', tier: 3, fb: '謝謝你認真回答每一題。你在自殺想法這題的回答，讓我們很在意你現在的安全。請先撥打 1925 安心專線，或和真人心理師聊聊，你不用一個人面對。' },
    band: (x) => x <= 5 ? { level: '身心狀態穩定', tier: 0, fb: '最近大致還撐得住。持續留意睡眠和心情，有想說的話，隨時都可以來聊聊。' } : x <= 9 ? { level: '輕度情緒困擾', tier: 1, fb: '你可能正承受一些壓力。這個階段就是很好的時機，找人聊聊、讓情緒有個出口。' } : x <= 14 ? { level: '中度情緒困擾', tier: 2, fb: '這份辛苦值得有專業的人陪你一起面對。15–45 歲可以使用政府補助的 3 次免費諮商。' } : { level: '重度情緒困擾', tier: 3, fb: '你承擔的已經很多了，建議盡快和專業的人談談。你不需要一個人撐著。' } },
  { id: 'gad', short: '焦慮程度', sub: 'GAD-7', ask: '腦袋常停不下來、一直擔心？', name: 'GAD-7 廣泛性焦慮量表', mins: 2, prompt: '過去兩星期，以下狀況出現的頻率', note: '量表：GAD-7 廣泛性焦慮量表（Spitzer 等，2006）。',
    opts: [['完全沒有', 0], ['有幾天', 1], ['一半以上的天數', 2], ['幾乎每天', 3]], items: ['感覺緊張、焦慮或煩躁', '無法停止或控制擔憂', '對各種事情擔憂過多', '很難放鬆下來', '坐立不安，難以靜下來', '變得容易心煩或易怒', '感到害怕，好像有可怕的事會發生'],
    calc: sum, max: 21, band: (x) => x <= 4 ? { level: '焦慮程度輕微', tier: 0, fb: '目前的擔心大多在可以承受的範圍。偶爾卡住時，說出來會輕鬆一些。' } : x <= 9 ? { level: '輕度焦慮', tier: 1, fb: '擔憂開始佔用你的力氣了。試著把讓你放不下的事說出來，會比較看得清楚。' } : x <= 14 ? { level: '中度焦慮', tier: 2, fb: '焦慮已經影響到生活的節奏，很值得找心理師一起整理。' } : { level: '重度焦慮', tier: 3, fb: '這段時間一定很不好受。建議盡快尋求專業協助，讓自己不用一直緊繃著。' } },
  { id: 'who5', short: '生活幸福感', sub: 'WHO-5', ask: '最近的日子，還有讓你開心的事嗎？', name: 'WHO-5 身心健康指數', mins: 1, prompt: '過去兩星期，以下感受出現的時間', note: '量表：WHO-5 身心健康指數（世界衛生組織），分數 0–100，越高代表幸福感越好。',
    opts: [['從未', 0], ['有時候', 1], ['少於一半的時間', 2], ['一半以上的時間', 3], ['大部分時間', 4], ['所有時間', 5]], items: ['我感到快樂、心情舒暢', '我感到平靜和放鬆', '我感到充滿活力、精力充沛', '我醒來時感到清新、休息充足', '我的日常生活充滿讓我感興趣的事'],
    calc: (a) => sum(a) * 4, max: 100, higherBetter: true, band: (x) => x <= 28 ? { level: '幸福感明顯偏低', tier: 2, fb: '最近的日子好像很難有好心情。這值得被認真對待，找專業的人聊聊會是很好的一步。' } : x <= 50 ? { level: '幸福感偏低', tier: 1, fb: '生活裡的光少了一些。說說最近發生了什麼，也許能找回一點節奏。' } : { level: '幸福感良好', tier: 0, fb: '最近大致過得還不錯。繼續留意那些讓你感到放鬆和有趣的事。' } },
  { id: 'cbi', short: '工作倦怠', sub: 'CBI 個人倦怠', ask: '下班了，還是覺得好累？', name: 'CBI 哥本哈根倦怠量表', mins: 2, prompt: '以下狀況發生的頻率', note: '量表：哥本哈根倦怠量表 CBI 的「個人倦怠」分量表（Kristensen 等，2005），分數為 0–100 的平均值。',
    opts: [['從未或幾乎從未', 0], ['不常', 25], ['有時候', 50], ['常常', 75], ['總是', 100]], items: ['你常覺得疲倦嗎？', '你常覺得身體上筋疲力竭嗎？', '你常覺得情緒上筋疲力竭嗎？', '你常會覺得「我快撐不下去了」嗎？', '你常覺得精力耗盡嗎？', '你常覺得虛弱、容易生病嗎？'],
    calc: (a) => Math.round(sum(a) / a.length), max: 100, band: (x) => x < 50 ? { level: '倦怠程度較低', tier: 0, fb: '你目前還留有一些電量。繼續保護那些讓你充電的小時刻。' } : x < 75 ? { level: '中度倦怠', tier: 1, fb: '你可能比自己以為的還要累。這不是不夠努力，而是需要被好好照顧了。' } : { level: '高度倦怠', tier: 2, fb: '身心的電量已經很低。建議找專業的人一起看看，哪些負擔可以先放下。' } },
  { id: 'rses', short: '自我價值感', sub: 'RSES 自尊量表', ask: '常覺得自己不夠好？', name: 'RSES 羅森伯格自尊量表', mins: 2, prompt: '你對以下描述的同意程度', note: '量表：羅森伯格自尊量表（Rosenberg，1965），完整 10 題，分數越高代表自尊越穩定。',
    opts: [['非常不同意', 0], ['不同意', 1], ['同意', 2], ['非常同意', 3]], items: ['整體而言，我對自己感到滿意', '有時我覺得自己一無是處', '我覺得自己有不少優點', '我能把事情做得和大多數人一樣好', '我覺得自己沒有什麼值得驕傲的', '有時我真的覺得自己沒有用', '我覺得自己是有價值的人，至少和別人一樣', '我希望自己能多尊重自己一點', '總的來說，我傾向覺得自己是個失敗者', '我對自己抱持正面的態度'],
    rev: [1, 4, 5, 7, 8], calc: (a) => sum(a.map((v, i) => [1, 4, 5, 7, 8].includes(i) ? 3 - v : v)), max: 30, higherBetter: true, band: (x) => x < 15 ? { level: '自尊偏低', tier: 1, fb: '你對自己好像特別嚴格。那些「我不夠好」的聲音，很值得找人一起拆開來看。' } : x <= 25 ? { level: '自尊在一般範圍', tier: 0, fb: '你對自己有接納，也有懷疑，這很正常。偶爾也記得給自己一點肯定。' } : { level: '自我價值感穩定', tier: 0, fb: '你大致能看見自己的價值，這是很珍貴的底氣。' } }
];
const ck = { view: 'list', sid: 0, qi: 0, ans: [] };
function pageCheck() {
  app.className = '';
  if (ck.view === 'list') {
    const ILL = {"gad": "<svg width=\"120\" height=\"96\" viewBox=\"0 0 120 96\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"50\" r=\"34\" fill=\"#EEF0F8\"></circle><path d=\"M38 52c0-10 8-16 16-14 3-8 16-9 20 0 9-1 13 8 9 14H40\" fill=\"#fff\" stroke=\"#4F6B7C\" stroke-width=\"2\" stroke-linejoin=\"round\"></path><path d=\"M48 64c4-3 8 3 12 0s8 3 12 0\" stroke=\"#9FB6C6\" stroke-width=\"2\" stroke-linecap=\"round\"></path><path d=\"M52 72c3-2 6 2 9 0s6 2 9 0\" stroke=\"#9FB6C6\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".6\"></path><circle cx=\"92\" cy=\"22\" r=\"3\" fill=\"#9FB6C6\"></circle><circle cx=\"26\" cy=\"30\" r=\"2\" fill=\"#6FB09A\"></circle></svg>", "who5": "<svg width=\"120\" height=\"96\" viewBox=\"0 0 120 96\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"50\" r=\"34\" fill=\"#F6F1E4\"></circle><circle cx=\"60\" cy=\"44\" r=\"13\" fill=\"#E2EAF1\" stroke=\"#9FB6C6\" stroke-width=\"2\"></circle><g stroke=\"#9FB6C6\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M60 22v-6M60 72v-6M38 44h-6M88 44h-6M44 28l-4-4M80 64l-4-4M76 28l4-4M40 64l4-4\"></path></g><path d=\"M48 80c4-6 8-8 12-8s8 2 12 8\" stroke=\"#6FB09A\" stroke-width=\"2\" stroke-linecap=\"round\"></path><path d=\"M60 72v8\" stroke=\"#6FB09A\" stroke-width=\"2\"></path></svg>", "cbi": "<svg width=\"120\" height=\"96\" viewBox=\"0 0 120 96\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"50\" r=\"34\" fill=\"#EEF4F0\"></circle><rect x=\"34\" y=\"36\" width=\"48\" height=\"26\" rx=\"6\" fill=\"#fff\" stroke=\"#4F6B7C\" stroke-width=\"2\"></rect><rect x=\"82\" y=\"44\" width=\"5\" height=\"10\" rx=\"2\" fill=\"#4F6B7C\"></rect><rect x=\"39\" y=\"41\" width=\"10\" height=\"16\" rx=\"2\" fill=\"#9FB6C6\"></rect><path d=\"M90 24c-2 0-4 2-4 4 0-2-2-4-4-4\" stroke=\"#6FB09A\" stroke-width=\"2\" stroke-linecap=\"round\"></path><text x=\"92\" y=\"30\" font-family=\"Quicksand,sans-serif\" font-size=\"12\" fill=\"#6FB09A\">z</text><text x=\"98\" y=\"22\" font-family=\"Quicksand,sans-serif\" font-size=\"9\" fill=\"#6FB09A\">z</text></svg>", "rses": "<svg width=\"120\" height=\"96\" viewBox=\"0 0 120 96\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"50\" r=\"34\" fill=\"#F0EEF8\"></circle><ellipse cx=\"60\" cy=\"46\" rx=\"18\" ry=\"22\" fill=\"#fff\" stroke=\"#4F6B7C\" stroke-width=\"2\"></ellipse><path d=\"M60 76v-8M50 80h20\" stroke=\"#4F6B7C\" stroke-width=\"2\" stroke-linecap=\"round\"></path><path d=\"M60 54s-8-5-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5-8 10-8 10z\" fill=\"#E2EAF1\" stroke=\"#9FB6C6\" stroke-width=\"1.6\" stroke-linejoin=\"round\"></path><path d=\"M50 32c2-3 5-4 8-4\" stroke=\"#9FB6C6\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".7\"></path></svg>"};
    app.innerHTML = `<section class="head"><span class="eyebrow">SELF CHECK-IN</span><h1>心理測驗</h1><div class="row" style="justify-content:center;gap:8px"><span class="chip">簡式測驗</span><span class="chip">1–2 分鐘</span><span class="chip">完全匿名</span></div></section>
    <div style="display:flex;flex-direction:column;gap:24px">
    <button type="button" class="hero-card" data-sc="0"><svg width="150" height="130" viewBox="0 0 150 130" fill="none" aria-hidden="true"><circle cx="75" cy="68" r="52" fill="#F1EEF7"></circle><rect x="66" y="22" width="18" height="70" rx="9" fill="#fff" stroke="#4F6B7C" stroke-width="2.4"></rect><circle cx="75" cy="98" r="14" fill="#E2EAF1" stroke="#4F6B7C" stroke-width="2.4"></circle><rect x="71" y="52" width="8" height="40" rx="4" fill="#9FB6C6"></rect><path d="M90 36h6M90 48h6M90 60h6M90 72h6" stroke="#4F6B7C" stroke-width="2" stroke-linecap="round" opacity=".5"></path><path d="M38 40a10 10 0 1 0 12 12 8 8 0 0 1-12-12z" fill="#E2EAF1"></path><circle cx="114" cy="34" r="3" fill="#9FB6C6"></circle><circle cx="122" cy="90" r="2.4" fill="#6FB09A"></circle><circle cx="30" cy="92" r="2" fill="#9FB6C6"></circle></svg><span style="flex:1 1 220px;display:flex;flex-direction:column;gap:6px"><span class="small" style="color:#4F6B7C;font-weight:500">第一次來，從這裡開始</span><strong style="font-weight:500;font-size:22px">心情溫度計</strong><span class="small">6 題・1 分鐘・BSRS-5</span></span><span class="go">開始</span></button>
    <section aria-label="其他測驗" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px">${['gad', 'who5', 'cbi', 'rses'].map((id) => { const k = SCALES.findIndex((x) => x.id === id); const s = SCALES[k];
      return `<button type="button" class="tcard" data-sc="${k}">${ILL[id]}<strong style="font-weight:500;font-size:17px">${s.short}</strong><span style="font-size:14px;line-height:1.6;color:#5A7383">${s.ask}</span><span class="small" style="margin-top:auto">${s.items.length} 題・${s.mins} 分鐘</span></button>`; }).join('')}</section>
    <details class="about"><summary>什麼是簡式測驗？</summary><p class="muted" style="margin-top:10px;font-size:14px;line-height:1.85">這裡都是學術上常用的正式篩檢量表，題目少、幾分鐘就能做完，幫你看見最近大概的狀態。結果只是自我覺察的參考，不是診斷；作答紀錄只存在你的瀏覽器裡。</p></details></div>`;
    app.querySelectorAll('[data-sc]').forEach((b) => b.onclick = () => { Object.assign(ck, { view: 'quiz', sid: +b.dataset.sc, qi: 0, ans: [] }); pageCheck(); });
    return;
  }
  const sc = SCALES[ck.sid];
  if (ck.view === 'quiz') {
    const n = sc.items.length;
    app.innerHTML = `<section style="max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:18px"><button class="btn-l" style="align-self:flex-start;border:none;background:none;padding:0" type="button" id="back">← 回到測驗清單</button>
    <div class="panel" style="background:#FBFDFE;display:flex;flex-direction:column;gap:22px"><div><div style="display:flex;justify-content:space-between" class="small"><span>${sc.short}</span><span>${ck.qi + 1} / ${n}</span></div><div class="bar" style="height:4px;margin-top:8px"><span style="width:${Math.round((ck.qi + 1) / n * 100)}%;background:#9FB6C6"></span></div></div>
    <div><p class="small" style="margin:0 0 6px">${sc.prompt}</p><h2 style="font-size:24px">${sc.items[ck.qi]}</h2></div>
    <div role="group" aria-label="選項" style="display:flex;flex-direction:column;gap:10px">${sc.opts.map(([l, v]) => `<button class="opt ${ck.ans[ck.qi] === v ? 'on' : ''}" type="button" data-v="${v}" aria-pressed="${ck.ans[ck.qi] === v}">${l}</button>`).join('')}</div>
    ${ck.qi > 0 ? '<button class="btn-l" style="align-self:flex-start" type="button" id="prev">上一題</button>' : ''}<p class="small" style="margin:0">${sc.note}</p></div></section>`;
    $('#back').onclick = () => { ck.view = 'list'; pageCheck(); };
    const p = $('#prev'); if (p) p.onclick = () => { ck.qi--; pageCheck(); };
    app.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { ck.ans[ck.qi] = +b.dataset.v; if (ck.qi < n - 1) ck.qi++; else { ck.view = 'result'; saveResult(sc); } pageCheck(); });
    return;
  }
  const score = sc.calc(ck.ans), band = sc.flag && sc.flag(ck.ans) ? sc.flagBand : sc.band(score);
  const pct = Math.round(score / sc.max * 100), col = band.tier >= 2 ? '#9FB6C6' : band.tier === 1 ? '#A8B88E' : '#6B9E8A';
  const recs = [
    { title: '目前狀態還不錯，想說說話也很好', body: '不需要等到很累才來。你可以帶著這份結果，跟引導者聊聊最近的生活。', a: ['帶著結果去聊聊', 'chat'], b: ['看看附近的安心角落', 'map'] },
    { title: '有些壓力在累積，值得找人說說', body: '先跟引導者聊聊，把感受整理清楚。若想找心理師，也可以看看附近的免費與補助特約機構。', a: ['帶著結果去聊聊', 'chat'], b: ['查看免費／補助機構', 'map'] },
    { title: '這份辛苦，值得有專業的人陪你', body: '15–45 歲可使用「青壯世代心理健康支持方案」，在特約機構免費諮商 3 次，不需轉介單，也不用證明自己夠嚴重。', a: ['找附近的特約診所', 'map'], b: ['想先跟引導者聊聊', 'chat'] }
  ][Math.min(band.tier, 2)];
  const btn = (x, cls) => `<a class="${cls}" href="#${x[1]}" ${x[1] === 'chat' ? 'data-quizchat' : ''}>${x[0]}</a>`;
  app.innerHTML = `<section style="max-width:680px;margin:0 auto"><div class="panel" style="background:#FBFDFE;display:flex;flex-direction:column;gap:16px;box-shadow:0 30px 70px rgba(30,34,56,.07)">
    <span class="small">${sc.short}・${sc.sub}</span><div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:14px"><strong class="serif" style="font-size:30px">${band.level}</strong><span style="font-family:Quicksand,sans-serif;font-size:26px;color:#5A7383">${score} / ${sc.max}</span></div>
    <div class="bar"><span style="width:${pct}%;background:${col}"></span></div>
    <div style="border-top:1px solid #E6EDF2;padding-top:20px;display:flex;flex-direction:column;gap:10px"><span class="small" style="color:#4F6B7C;font-weight:500">建議的下一步</span><strong class="serif" style="font-size:20px">${recs.title}</strong><p class="muted" style="font-size:14px;line-height:1.85">${recs.body}</p>
    <div class="row">${btn(recs.a, 'btn')}${btn(recs.b, 'btn-l')}${band.tier >= 3 ? '<a class="btn-l" href="tel:1925">撥打 1925 安心專線</a>' : ''}</div></div></div>
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn-l" type="button" id="again">重新作答</button><button class="btn-l" type="button" id="list">看其他測驗</button></div>
    </section>`;
  $('#again').onclick = () => { Object.assign(ck, { view: 'quiz', qi: 0, ans: [] }); pageCheck(); };
  $('#list').onclick = () => { ck.view = 'list'; pageCheck(); };
  app.querySelectorAll('[data-quizchat]').forEach((a) => a.onclick = (e) => { e.preventDefault(); resetChat('quiz'); location.hash = '#chat'; startMode('quiz'); });
}
function saveResult(sc) {
  const a = ck.ans, score = sc.calc(a), band = sc.flag && sc.flag(a) ? sc.flagBand : sc.band(score);
  const mx = Math.max(...sc.opts.map((o) => o[1]));
  const sev = (i) => sc.rev ? (sc.rev.includes(i) ? a[i] : mx - a[i]) : sc.higherBetter ? mx - a[i] : a[i];
  const top = a.map((v, i) => i).sort((x, y) => sev(y) - sev(x)).slice(0, 2).map((i) => ({ item: sc.items[i], label: (sc.opts.find((o) => o[1] === a[i]) || [''])[0] }));
  store.set('st_result', { scale: sc.name, score: score + ' / ' + sc.max, level: band.level, tier: band.tier, top });
}

// ============ 頁面：安心地圖 ============
const PLACES = [
  { name: '大安區社區心理衛生中心', district: '大安區', kind: 'free', dist: 0.8, x: 58, y: 44, fee: '政府設立，個別諮商免費，需事先電話預約。也可在這裡了解青壯世代 3 次免費諮商方案。', team: [['林○○', '諮商心理師', '#情緒調適 #職場壓力', '說話很慢、很穩，會先讓你把話說完。'], ['陳○○', '臨床心理師', '#失眠 #焦慮', '擅長用具體的小練習，陪你找回生活節奏。']] },
  { name: '晨光心理諮商所', district: '中山區', kind: 'free', dist: 1.6, x: 36, y: 34, fee: '青壯世代心理健康支持方案特約機構：15–45 歲前 3 次免費；之後每次約 NT$1,800–2,200。', team: [['張○○', '諮商心理師', '#關係議題 #自我價值', '溫柔但會輕輕挑戰你習慣的想法。']] },
  { name: '棲木心理治療所', district: '松山區', kind: 'free', dist: 3.1, x: 74, y: 28, fee: '政府補助特約，符合資格可使用 3 次免費諮商；另有學生方案。', team: [['吳○○', '臨床心理師', '#高敏感 #人際界線', '很重視你的步調，不會勉強你談不想談的事。']] },
  { name: '霧白心理諮商所', district: '信義區', kind: 'paid', dist: 2.3, x: 66, y: 74, fee: '自費諮商，每次 50 分鐘 NT$2,000–2,500；初談 NT$1,500。', team: [['黃○○', '諮商心理師', '#伴侶諮商 #失落', '像朋友一樣自然，會分享具體的觀察。']] },
  { name: '暖窩身心診所附設諮商室', district: '內湖區', kind: 'paid', dist: 5.2, x: 22, y: 70, fee: '自費諮商，每次 NT$1,800–2,400；可同時預約身心科門診。', team: [['許○○', '諮商心理師', '#職涯 #倦怠', '務實、有條理，適合想把問題拆小的人。']] }
];
const TW = {"臺北市": ["中正區", "大同區", "中山區", "松山區", "大安區", "萬華區", "信義區", "士林區", "北投區", "內湖區", "南港區", "文山區"], "新北市": ["板橋區", "三重區", "中和區", "永和區", "新莊區", "新店區", "樹林區", "鶯歌區", "三峽區", "淡水區", "汐止區", "瑞芳區", "土城區", "蘆洲區", "五股區", "泰山區", "林口區", "深坑區", "石碇區", "坪林區", "三芝區", "石門區", "八里區", "平溪區", "雙溪區", "貢寮區", "金山區", "萬里區", "烏來區"], "基隆市": ["仁愛區", "信義區", "中正區", "中山區", "安樂區", "暖暖區", "七堵區"], "桃園市": ["桃園區", "中壢區", "大溪區", "楊梅區", "蘆竹區", "大園區", "龜山區", "八德區", "龍潭區", "平鎮區", "新屋區", "觀音區", "復興區"], "新竹市": ["東區", "北區", "香山區"], "新竹縣": ["竹北市", "竹東鎮", "新埔鎮", "關西鎮", "湖口鄉", "新豐鄉", "芎林鄉", "橫山鄉", "北埔鄉", "寶山鄉", "峨眉鄉", "尖石鄉", "五峰鄉"], "苗栗縣": ["苗栗市", "頭份市", "苑裡鎮", "通霄鎮", "竹南鎮", "後龍鎮", "卓蘭鎮", "大湖鄉", "公館鄉", "銅鑼鄉", "南庄鄉", "頭屋鄉", "三義鄉", "西湖鄉", "造橋鄉", "三灣鄉", "獅潭鄉", "泰安鄉"], "臺中市": ["中區", "東區", "南區", "西區", "北區", "西屯區", "南屯區", "北屯區", "豐原區", "東勢區", "大甲區", "清水區", "沙鹿區", "梧棲區", "后里區", "神岡區", "潭子區", "大雅區", "新社區", "石岡區", "外埔區", "大安區", "烏日區", "大肚區", "龍井區", "霧峰區", "太平區", "大里區", "和平區"], "彰化縣": ["彰化市", "員林市", "鹿港鎮", "和美鎮", "北斗鎮", "溪湖鎮", "田中鎮", "二林鎮", "線西鄉", "伸港鄉", "福興鄉", "秀水鄉", "花壇鄉", "芬園鄉", "大村鄉", "埔鹽鄉", "埔心鄉", "永靖鄉", "社頭鄉", "二水鄉", "田尾鄉", "埤頭鄉", "芳苑鄉", "大城鄉", "竹塘鄉", "溪州鄉"], "南投縣": ["南投市", "埔里鎮", "草屯鎮", "竹山鎮", "集集鎮", "名間鄉", "鹿谷鄉", "中寮鄉", "魚池鄉", "國姓鄉", "水里鄉", "信義鄉", "仁愛鄉"], "雲林縣": ["斗六市", "斗南鎮", "虎尾鎮", "西螺鎮", "土庫鎮", "北港鎮", "古坑鄉", "大埤鄉", "莿桐鄉", "林內鄉", "二崙鄉", "崙背鄉", "麥寮鄉", "東勢鄉", "褒忠鄉", "臺西鄉", "元長鄉", "四湖鄉", "口湖鄉", "水林鄉"], "嘉義市": ["東區", "西區"], "嘉義縣": ["太保市", "朴子市", "布袋鎮", "大林鎮", "民雄鄉", "溪口鄉", "新港鄉", "六腳鄉", "東石鄉", "義竹鄉", "鹿草鄉", "水上鄉", "中埔鄉", "竹崎鄉", "梅山鄉", "番路鄉", "大埔鄉", "阿里山鄉"], "臺南市": ["中西區", "東區", "南區", "北區", "安平區", "安南區", "永康區", "歸仁區", "新化區", "左鎮區", "玉井區", "楠西區", "南化區", "仁德區", "關廟區", "龍崎區", "官田區", "麻豆區", "佳里區", "西港區", "七股區", "將軍區", "學甲區", "北門區", "新營區", "後壁區", "白河區", "東山區", "六甲區", "下營區", "柳營區", "鹽水區", "善化區", "大內區", "山上區", "新市區", "安定區"], "高雄市": ["新興區", "前金區", "苓雅區", "鹽埕區", "鼓山區", "旗津區", "前鎮區", "三民區", "楠梓區", "小港區", "左營區", "仁武區", "大社區", "岡山區", "路竹區", "阿蓮區", "田寮區", "燕巢區", "橋頭區", "梓官區", "彌陀區", "永安區", "湖內區", "鳳山區", "大寮區", "林園區", "鳥松區", "大樹區", "旗山區", "美濃區", "六龜區", "內門區", "杉林區", "甲仙區", "桃源區", "那瑪夏區", "茂林區", "茄萣區"], "屏東縣": ["屏東市", "潮州鎮", "東港鎮", "恆春鎮", "萬丹鄉", "長治鄉", "麟洛鄉", "九如鄉", "里港鄉", "鹽埔鄉", "高樹鄉", "萬巒鄉", "內埔鄉", "竹田鄉", "新埤鄉", "枋寮鄉", "新園鄉", "崁頂鄉", "林邊鄉", "南州鄉", "佳冬鄉", "琉球鄉", "車城鄉", "滿州鄉", "枋山鄉", "三地門鄉", "霧臺鄉", "瑪家鄉", "泰武鄉", "來義鄉", "春日鄉", "獅子鄉", "牡丹鄉"], "宜蘭縣": ["宜蘭市", "羅東鎮", "蘇澳鎮", "頭城鎮", "礁溪鄉", "壯圍鄉", "員山鄉", "冬山鄉", "五結鄉", "三星鄉", "大同鄉", "南澳鄉"], "花蓮縣": ["花蓮市", "鳳林鎮", "玉里鎮", "新城鄉", "吉安鄉", "壽豐鄉", "光復鄉", "豐濱鄉", "瑞穗鄉", "富里鄉", "秀林鄉", "萬榮鄉", "卓溪鄉"], "臺東縣": ["臺東市", "成功鎮", "關山鎮", "卑南鄉", "鹿野鄉", "池上鄉", "東河鄉", "長濱鄉", "太麻里鄉", "大武鄉", "綠島鄉", "海端鄉", "延平鄉", "金峰鄉", "達仁鄉", "蘭嶼鄉"], "澎湖縣": ["馬公市", "湖西鄉", "白沙鄉", "西嶼鄉", "望安鄉", "七美鄉"], "金門縣": ["金城鎮", "金湖鎮", "金沙鎮", "金寧鄉", "烈嶼鄉", "烏坵鄉"], "連江縣": ["南竿鄉", "北竿鄉", "莒光鄉", "東引鄉"]};
const mp = { city: '臺北市', district: '全部', type: 'all', sel: 0, locating: false, located: false };
function pageMap() {
  app.className = 'wide';
  if (store.get('st_map_free', 0)) { mp.type = 'free'; store.set('st_map_free', 0); }
  const list = PLACES.map((p, i) => ({ ...p, i })).filter((p) => mp.city === '臺北市' && (mp.type === 'all' || p.kind === mp.type) && (mp.district === '全部' || p.district === mp.district)).sort((a, b) => a.dist - b.dist);
  if (!list.some((p) => p.i === mp.sel) && list.length) mp.sel = list[0].i;
  const sel = PLACES[mp.sel];
  const opt = (arr, v) => arr.map((x) => `<option value="${esc(x[0])}" ${x[0] === v ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
  const col = (k) => k === 'free' ? '#6FB09A' : '#9FB6C6';
  const typeLabel = (k) => k === 'free' ? '免費／政府補助特約' : '自費諮商所';
  const badge = (k) => k === 'free' ? 'color:#3F6E5C;background:rgba(107,158,138,.12)' : 'color:#4F6B7C;background:rgba(159,182,198,.14)';
  const ring = (d, b) => `<div aria-hidden="true" style="position:absolute;left:50%;top:55%;width:${d}px;height:${d}px;margin:-${d / 2}px 0 0 -${d / 2}px;border-radius:50%;border:${b}"></div>`;
  app.innerHTML = `<section style="display:flex;flex-direction:column;gap:10px;margin-bottom:24px"><span class="eyebrow">FIND YOUR LIGHT</span><h1 style="font-size:26px;font-weight:500">離你不遠的安心角落</h1><p class="muted" style="max-width:560px;line-height:1.9">看看收費、補助和心理師的風格，也讀讀去過的人怎麼說。準備好了再預約就好。</p></section>
  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:16px 20px;border-radius:22px;background:rgba(255,255,255,.75);border:1px solid #E1E9EF">
    <label class="small" style="display:flex;align-items:center;gap:8px">縣市 <select class="sel" id="city">${opt(Object.keys(TW).map((c) => [c, c]), mp.city)}</select></label>
    <label class="small" style="display:flex;align-items:center;gap:8px">行政區 <select class="sel" id="dist">${opt([['全部', '全部行政區'], ...(TW[mp.city] || []).map((d) => [d, d])], mp.district)}</select></label>
    <label class="small" style="display:flex;align-items:center;gap:8px">機構類型 <select class="sel" id="type">${opt([['all', '全部機構'], ['free', '免費／政府補助特約'], ['paid', '自費諮商所']], mp.type)}</select></label>
    <button type="button" id="locate" style="margin-left:auto;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(107,158,138,.6);background:rgba(107,158,138,.10);color:#3F6E5C;font:500 14px 'Noto Sans TC',sans-serif;cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/></svg>${mp.locating ? '定位中…' : mp.located ? '重新定位' : '定位我附近'}</button></div>
  ${mp.located ? '<p role="status" style="margin:8px 0 0 4px;font-size:13px;color:#3F6E5C">已定位在臺北市大安區附近（測試版示意位置），清單依距離由近到遠排列，最近的免費機構已幫你選好。</p>' : ''}
  <div style="display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start;margin-top:20px">
    <div style="flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px">
      <div role="img" aria-label="機構分布星軌圖" style="position:relative;height:340px;border-radius:28px;overflow:hidden;background:radial-gradient(circle at 50% 55%,#FFFFFF 0%,#F1F5F8 55%,#EFEAF5 100%);border:1px solid #E1E9EF">
        ${ring(140, '1px dashed rgba(159,182,198,.5)')}${ring(300, '1px solid rgba(159,182,198,.28)')}${ring(480, '1px solid rgba(107,158,138,.2)')}
        <div aria-hidden="true" style="position:absolute;left:50%;top:55%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#2F4858;box-shadow:0 0 0 8px rgba(47,72,88,.10)"></div>
        <span style="position:absolute;left:calc(50% + 16px);top:calc(55% + 8px);font-size:12px;color:#5A7383">你在這裡</span>
        ${list.map((p) => { const on = p.i === mp.sel; return `<button class="pin" type="button" data-p="${p.i}" style="left:${p.x}%;top:${p.y}%" aria-label="${esc(p.name)}"><span style="width:${on ? 18 : 12}px;height:${on ? 18 : 12}px;background:${col(p.kind)};box-shadow:0 0 0 ${on ? 10 : 5}px ${p.kind === 'free' ? 'rgba(107,158,138,.22)' : 'rgba(159,182,198,.25)'}"></span></button>`; }).join('')}
        <div style="position:absolute;left:20px;bottom:16px;display:flex;gap:16px;font-size:12px;color:#5A7383"><span style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:50%;background:#6FB09A"></span>免費／補助特約</span><span style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:50%;background:#9FB6C6"></span>自費諮商所</span></div>
      </div>
      ${list.length ? list.map((p) => `<button class="prow ${p.i === mp.sel ? 'on' : ''}" type="button" data-p="${p.i}"><span style="flex:none;width:12px;height:12px;border-radius:50%;background:${col(p.kind)}"></span><span style="flex:1;display:flex;flex-direction:column;gap:4px"><strong style="font-size:15px;font-weight:500">${esc(p.name)}</strong><span class="small">${esc(p.district)}・${typeLabel(p.kind)}</span></span><span style="font:500 22px Quicksand,sans-serif;white-space:nowrap">${p.dist} km</span></button>`).join('')
        : `<p style="margin:0;padding:22px 24px;border-radius:20px;background:rgba(255,255,255,.7);border:1px solid #E1E9EF;font-size:14px;line-height:1.8;color:#5A7383">${mp.city !== '臺北市' ? '測試版目前只有臺北市的示意資料，' + esc(mp.city) + '的機構還在整理中。' : '這個條件下目前沒有機構，試試其他行政區或機構類型。'}</p>`}
    </div>
    ${sel && list.length ? `<aside aria-label="機構詳細資訊" style="flex:1 1 360px;min-width:0;padding:30px;border-radius:28px;background:#FBFDFE;border:1px solid #E1E9EF;box-shadow:0 30px 70px rgba(47,72,88,.08);display:flex;flex-direction:column;gap:22px">
      <div style="display:flex;flex-direction:column;gap:8px"><span class="badge" style="align-self:flex-start;${badge(sel.kind)}">${typeLabel(sel.kind)}</span><h2 style="font-size:20px;font-weight:500">${esc(sel.name)}</h2><p class="small" style="margin:0">臺北市${esc(sel.district)}・距離 ${sel.dist} km</p></div>
      <div style="display:flex;flex-direction:column;gap:8px"><h3 style="font-size:13px;font-weight:500;color:#4F6B7C">收費與補助</h3><p style="margin:0;font-size:14px;line-height:1.8;color:#3F5868">${esc(sel.fee)}</p></div>
      <div style="display:flex;flex-direction:column;gap:12px"><h3 style="font-size:13px;font-weight:500;color:#4F6B7C">駐診心理師</h3>
        ${sel.team.map((m) => `<div style="display:flex;gap:14px;align-items:flex-start"><span aria-hidden="true" style="flex:none;width:44px;height:44px;border-radius:50%;background:#E8EEF3;display:flex;align-items:center;justify-content:center;font-weight:500;color:#4F6B7C">${esc(m[0].slice(0, 1))}</span><div style="display:flex;flex-direction:column;gap:6px"><strong style="font-size:14px;font-weight:500">${esc(m[0])}<span style="font-weight:400;color:#6E8796">・${esc(m[1])}</span></strong><span style="font-size:12px;color:#3F6E5C">${esc(m[2])}</span><span style="font-size:13px;line-height:1.7;color:#5A7383">${esc(m[3])}</span></div></div>`).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:12px;padding-top:18px;border-top:1px solid #E6EDF2"><h3 style="font-size:13px;font-weight:500;color:#4F6B7C">來訪者的真實感受</h3>
        <div class="row" style="gap:6px"><span class="badge" style="background:rgba(159,182,198,.12);color:#4F6B7C;font-weight:400">#不會被批判・42</span><span class="badge" style="background:rgba(107,158,138,.12);color:#3F6E5C;font-weight:400">#環境讓人放鬆・35</span><span class="badge" style="background:rgba(47,72,88,.06);color:#3F5868;font-weight:400">#預約流程簡單・28</span></div>
        <blockquote style="margin:0;padding:14px 16px;border-radius:16px;background:#fff;border:1px solid #E6EDF2;font-size:13px;line-height:1.8;color:#3F5868">「第一次去很緊張，櫃台給了我一杯熱茶，心理師也沒有催我說話。」<span style="display:block;margin-top:6px;font-size:11px;color:#6E8796">匿名・示意評價</span></blockquote></div>
      <div style="display:flex;gap:10px"><a class="btn-l" style="flex:1;min-height:48px;white-space:nowrap" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('臺北市' + sel.district + ' 心理諮商')}" target="_blank" rel="noopener">開啟 Google 地圖</a><a class="btn" style="flex:1" href="#map" onclick="return false">致電預約</a></div>
    </aside>` : ''}
  </div>`;
  $('#city').onchange = (e) => { mp.city = e.target.value; mp.district = '全部'; pageMap(); };
  $('#locate').onclick = () => { if (mp.locating) return; mp.locating = true; mp.located = false; pageMap(); setTimeout(() => { const near = PLACES.map((p, i) => ({ ...p, i })).sort((a, b) => a.dist - b.dist).find((p) => p.kind === 'free'); Object.assign(mp, { locating: false, located: true, city: '臺北市', district: '全部', type: 'all', sel: near ? near.i : 0 }); if (route() === 'map') pageMap(); }, 900); };
  $('#dist').onchange = (e) => { mp.district = e.target.value; pageMap(); };
  $('#type').onchange = (e) => { mp.type = e.target.value; pageMap(); };
  app.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { mp.sel = +b.dataset.p; pageMap(); });
}

// ============ 頁面：諮商解惑站 ============
const QA = [
  { cat: '我不夠嚴重吧', title: '我的問題好像沒那麼嚴重，去諮商會不會浪費資源？', thought: '比我辛苦的人那麼多，我只是有點累，好像不好意思去佔位置。', answer: '諮商不是只給「撐不住」的人。很多人是在覺得卡住、反覆想同一件事、或只是想更了解自己時來的。越早談，通常越輕鬆。', peer: '我第一次去花了十分鐘解釋自己不嚴重，心理師說：這份猶豫本身就很值得聊。', action: ['先跟引導者聊聊', 'chat'] },
  { cat: '我不夠嚴重吧', title: '去諮商是不是代表我「有病」？', thought: '怕被別人覺得我很脆弱，或連自己都覺得自己有問題。', answer: '諮商比較像是心理上的健身或保養。心理師不會替你貼標籤，大多數時間是陪你整理想法和感受。', peer: '後來我跟朋友說我在諮商，她說她也有去，我們還交換了心得。', action: ['看看過來人怎麼說', 'stories'] },
  { cat: '隱私與紀錄', title: '諮商會留下紀錄嗎？會影響工作或保險嗎？', thought: '擔心以後找工作、買保險時，會被查到看過心理師。', answer: '在心理諮商所或治療所的自費諮商、以及青壯世代方案諮商都不走健保，不會出現在健保就醫紀錄中。心理師的紀錄依法保密，不會主動提供給公司或保險公司。', peer: '我原本最怕這點，問清楚後才發現自己擔心了好久的事其實不存在。', action: ['找附近的諮商所', 'map'] },
  { cat: '隱私與紀錄', title: '心理師會告訴我的家人或公司嗎？', thought: '怕家人知道會擔心，或怕主管覺得我狀況不好。', answer: '依《心理師法》第 17 條，心理師不得無故洩漏你的秘密。只有在可能危及你或他人生命安全等法定情況下，才會有必要的通報，心理師通常會在第一次見面時先說明。', peer: '心理師一開始就把保密原則講得很清楚，我反而更敢說了。', action: ['了解保密原則後再聊聊', 'chat'] },
  { cat: '費用與補助', title: '諮商很貴吧？有沒有免費的管道？', thought: '一次兩千多元，好像不是我能長期負擔的。', answer: '免費管道包括：各縣市社區心理衛生中心、學校諮商中心、部分企業員工協助方案（EAP），以及 15–45 歲可使用的青壯世代方案 3 次免費諮商。自費諮商一次多在 NT$1,600–3,000。', peer: '我先用了 3 次免費諮商，確認自己適合，才決定繼續自費。', action: ['篩選免費／補助機構', 'map'] },
  { cat: '費用與補助', title: '3 次免費諮商要怎麼申請？', thought: '是不是要填很多表格、證明自己有多不好？', answer: '不需要轉介單，也不用證明嚴重程度。直接聯絡特約機構預約，帶健保卡核對身分即可。特約名單可在衛福部網站或安心地圖查詢。', peer: '打電話前準備了一大段說明，結果櫃台只問我方便的時間。', action: ['查看特約機構', 'map'] },
  { cat: '諮商過程與換人', title: '第一次去要說什麼？不知道怎麼開口怎麼辦？', thought: '怕自己講得亂七八糟，或坐在那裡尷尬沉默。', answer: '第一次通常是初談，心理師會問一些基本問題，了解你想談什麼。你可以直接說「我不知道從哪裡開始」，這也是很好的開場。', peer: '我帶著在「我想聊聊」整理出的關鍵字去，一開口就順多了。', action: ['先整理一下想說的話', 'chat'] },
  { cat: '諮商過程與換人', title: '如果跟心理師不合，可以換人嗎？', thought: '怕換人很失禮，或要從頭再講一次很累。', answer: '當然可以。研究一再顯示，與心理師的關係契合度是諮商效果的重要因素。你可以直接告訴心理師或櫃台想換人，這是很常見的請求。', peer: '我換到第二位心理師才覺得「對了」，很慶幸當時沒有直接放棄。', action: ['看看心理師的風格', 'map'] }
];
const qv = { cat: '全部疑問', open: -1 };
function pageQA() {
  app.className = '';
  const cats = ['全部疑問', '我不夠嚴重吧', '隱私與紀錄', '費用與補助', '諮商過程與換人'];
  app.innerHTML = `<section class="head"><span class="eyebrow">GENTLE ANSWERS</span><h1>諮商解惑站</h1><p>那些讓你遲遲不敢去諮商的原因</p></section>
  <div class="trust">${[['法定絕對保密', '《心理師法》第 17 條規定，心理師不得無故洩漏因業務知悉的秘密。'], ['政府補助特約', '15–45 歲可使用青壯世代方案，在特約機構免費諮商 3 次。'], ['尊重你的步調', '不想說的可以不說，心理師不會強迫你揭露創傷。'], ['隨時可換心理師', '契合度最重要。覺得不合適，換人是很正常的事。']].map(([h, p]) => `<div><strong style="font-weight:500">${h}</strong><p class="muted" style="font-size:13px;margin-top:4px">${p}</p></div>`).join('')}</div>
  <div class="row" style="justify-content:center;margin-bottom:22px">${cats.map((c) => `<button class="pill ${qv.cat === c ? 'on' : ''}" type="button" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div style="display:flex;flex-direction:column;gap:12px">${QA.map((q, i) => ({ ...q, i })).filter((q) => qv.cat === '全部疑問' || q.cat === qv.cat).map((q) => `<div class="qa ${qv.open === q.i ? 'open' : ''}"><button type="button" data-q="${q.i}" aria-expanded="${qv.open === q.i}"><span style="flex:1">${esc(q.title)}</span><span class="chev" aria-hidden="true">⌄</span></button>
  ${qv.open === q.i ? `<div class="ans"><p class="small" style="margin:0">你可能在想：${esc(q.thought)}</p><p class="serif" style="margin:0;line-height:2">${esc(q.answer)}</p><p style="margin:0;padding:14px 16px;border-radius:14px;background:#F1F5F8;font-size:14px;color:#5A7383">過來人：「${esc(q.peer)}」</p><a class="btn-l" style="align-self:flex-start" href="#${q.action[1]}">${esc(q.action[0])} →</a></div>` : ''}</div>`).join('')}</div>`;
  app.insertAdjacentHTML('beforeend', `<section class="panel stage" style="margin-top:32px"><span class="eyebrow">NO PRESSURE</span><h2 style="font-size:22px">還沒準備好也沒關係，<br>先選一件做得到的小事</h2><div class="row" style="justify-content:center"><a class="btn" href="#chat">線上直接聊聊</a><a class="btn-l" href="#map">查看附近機構</a><a class="btn-l" href="#stories">看過來人的故事</a></div></section>`);
  app.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { qv.cat = b.dataset.cat; qv.open = -1; pageQA(); });
  app.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { qv.open = qv.open === +b.dataset.q ? -1 : +b.dataset.q; pageQA(); });
}

// ============ 頁面：後台（網址 #admin）============
const STAFF = [{ id: 'p1', name: '林○○', role: '諮商心理師', state: 'online' }, { id: 'p2', name: '陳○○', role: '臨床心理師', state: 'busy' }, { id: 'p3', name: '張○○', role: '諮商心理師', state: 'online' }, { id: 'p4', name: '吳○○', role: '臨床心理師', state: 'offline' }];
const ad = { tab: 'cases', who: 'all', open: null, list: [], model: '', over: store.get('st_over', {}), timer: null, code: store.get('st_code', ''), err: '' };
async function loadAdmin() {
  try {
    const r = await fetch('/api/sessions' + (ad.code ? '?code=' + encodeURIComponent(ad.code) : ''));
    if (r.status === 401) { ad.err = 'code'; } else { const d = await r.json(); ad.list = d.sessions || []; ad.model = d.model; ad.err = ''; }
  } catch (e) { ad.err = 'net'; }
  if (route() === 'admin') pageAdmin(true);
}
function pageAdmin(fromLoad) {
  app.className = 'wide';
  if (!fromLoad) { loadAdmin(); clearInterval(ad.timer); ad.timer = setInterval(loadAdmin, 4000); }
  if (ad.err === 'code') {
    clearInterval(ad.timer); ad.timer = null;
    if ($('#codeForm')) return;
    app.innerHTML = `<div class="panel stage" style="max-width:420px;margin:40px auto"><h1 style="font-size:26px">後台</h1><p class="muted">請輸入後台通行碼</p><form class="ask" id="codeForm"><label for="code" hidden>通行碼</label><input id="code" type="password" autocomplete="off"><button class="btn" type="submit">進入</button></form></div>`;
    $('#codeForm').onsubmit = async (e) => { e.preventDefault(); ad.code = $('#code').value; store.set('st_code', ad.code); app.innerHTML = ''; await loadAdmin(); if (ad.err === 'code') toast('通行碼不正確，請再試一次'); else { clearInterval(ad.timer); ad.timer = setInterval(loadAdmin, 4000); } };
    return;
  }
  const all = ad.list.map((x) => {
    const need = x.level === '危機' || x.level === '轉介心理師' || x.requested;
    return Object.assign({ who: need ? '' : 'ai', status: need ? '待分派' : 'AI 陪伴中' }, x, ad.over[x.id] || {});
  });
  const active = (x) => x.status !== '已結束';
  const order = ['危機', '轉介心理師', '建議諮商', '一般陪伴'];
  const theme = { '危機': ['#FBE9E4', '#9A3F2C'], '轉介心理師': ['rgba(159,182,198,.18)', '#4F6B7C'], '建議諮商': ['rgba(107,158,138,.16)', '#2F5A4A'], '一般陪伴': ['#EAEFF3', '#5A7383'] };
  const short = { '危機': '危機', '轉介心理師': '需轉介', '建議諮商': '建議諮商', '一般陪伴': '一般' };
  const nameOf = (w) => w === 'ai' ? 'AI 引導者' : w === '' ? '未分派' : (STAFF.find((p) => p.id === w) || {}).name || '—';
  const unassigned = all.filter((x) => x.who === '' && active(x)).length;
  const stats = [[all.length, '測試對話數', '#2F4858'], [unassigned, '待分派', unassigned ? '#9A3F2C' : '#2F4858'], [all.filter((x) => x.level === '危機' && active(x)).length, '危機案件', '#9A3F2C'], [STAFF.filter((p) => p.state !== 'offline').length + ' / ' + STAFF.length, '心理師在線（示意）', '#2F5A4A']];
  let body = '';
  if (ad.tab === 'cases') {
    const people = [['all', '全部案件', '', all.length], ['unassigned', '待分派', '需要真人接手', unassigned]].concat(STAFF.map((p) => [p.id, p.name, p.role + '・' + { online: '在線', busy: '對談中', offline: '離線' }[p.state], all.filter((x) => x.who === p.id && active(x)).length]));
    const filt = all.filter((x) => ad.who === 'all' || (ad.who === 'unassigned' ? x.who === '' && active(x) : x.who === ad.who)).sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || b.updatedAt - a.updatedAt);
    const pad = (n) => String(n).padStart(2, '0');
    body = `<div class="adm"><aside style="display:flex;flex-direction:column;gap:4px">${people.map(([k, n, s, c]) => `<button class="who ${ad.who === k ? 'on' : ''}" type="button" data-who="${k}"><span style="flex:1"><strong>${esc(n)}</strong>${s ? `<br><span style="font-size:12px;opacity:.75">${esc(s)}</span>` : ''}</span><span>${c}</span></button>`).join('')}</aside>
    <section style="display:flex;flex-direction:column;gap:10px">${filt.length ? filt.map((x) => { const d = new Date(x.startedAt); const open = ad.open === x.id; const th = theme[x.level] || theme['一般陪伴'];
      return `<div class="case"><button type="button" data-open="${esc(x.id)}" aria-expanded="${open}"><span class="badge" style="background:${th[0]};color:${th[1]}">${short[x.level] || '一般'}</span><span><strong>${esc(x.id)}</strong> <span class="small">${pad(d.getHours())}:${pad(d.getMinutes())}・${esc(x.entry)}・${x.turns} 輪</span><br><span class="muted serif" style="font-size:14px">${esc(x.excerpt || '（尚未發言）')}</span></span><span class="small" style="text-align:right;color:${x.who === '' ? '#9A3F2C' : '#3F5868'}">${esc(nameOf(x.who))}<br>${esc(x.status)}</span></button>
      ${open ? `<div style="padding:0 18px 18px;display:flex;flex-direction:column;gap:12px"><div class="small">${x.detail ? '入口細節：' + esc(x.detail) + '・' : ''}${x.requested ? '使用者主動要求真人・' : ''}關鍵字：${x.keywords.length ? x.keywords.map(esc).join('、') : '（尚無）'}</div>
      <div class="row">${STAFF.filter((p) => p.state !== 'offline').map((p) => `<button class="pill ${x.who === p.id ? 'on' : ''}" type="button" data-assign="${esc(x.id)}" data-p="${p.id}">指派給 ${esc(p.name)}</button>`).join('')}</div>
      <div class="row">${x.status === '等待確認' ? `<button class="btn-l" type="button" data-st="${esc(x.id)}" data-v="對談中">心理師已接手</button><button class="btn-l" type="button" data-cancel="${esc(x.id)}">取消指派</button>` : ''}<button class="btn-l" type="button" data-st="${esc(x.id)}" data-v="已結束">結案</button></div></div>` : ''}</div>`; }).join('') : `<div class="panel stage"><p class="muted">${all.length ? '這個分類目前沒有案件。' : '還沒有測試對話。受測者在「我想聊聊」開始對話後，案件會自動出現在這裡。'}</p></div>`}</section></div>`;
  } else {
    const kc = {}; all.forEach((x) => x.keywords.forEach((w) => { kc[w] = (kc[w] || 0) + 1; }));
    const words = Object.keys(kc).sort((a, b) => kc[b] - kc[a]).slice(0, 10), wmax = kc[words[0]] || 1;
    const hrs = Array(8).fill(0); all.forEach((x) => { hrs[Math.floor(new Date(x.startedAt).getHours() / 3)]++; }); const hmax = Math.max(1, ...hrs);
    const ents = ['塔羅破冰', '直接聊聊', '測驗結果'].map((e) => [e, all.filter((x) => x.entry === e).length]);
    const lv = order.map((l) => [l, all.filter((x) => x.level === l).length]);
    const avg = all.length ? (all.reduce((a, x) => a + x.turns, 0) / all.length).toFixed(1) : '0';
    const tot = Math.max(1, all.length);
    const row = (l, n, w, c) => `<div style="display:grid;grid-template-columns:92px minmax(0,1fr) 40px;gap:10px;align-items:center;font-size:14px"><span>${esc(l)}</span><span class="hbar"><span style="width:${w}%;background:${c}"></span></span><span style="text-align:right">${n}</span></div>`;
    body = all.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;margin-top:20px">
      <div class="panel"><h2 style="font-size:18px;margin-bottom:14px">最常出現的詞</h2>${words.length ? words.map((w) => row(w, kc[w], Math.round(kc[w] / wmax * 100), CRISIS.includes(w) ? '#9A3F2C' : PRO.includes(w) ? '#9FB6C6' : '#6B9E8A')).join('') : '<p class="muted">還沒有抓到關鍵字。</p>'}</div>
      <div class="panel"><h2 style="font-size:18px;margin-bottom:14px">對話入口</h2>${ents.map(([e, n]) => row(e, n, Math.round(n / tot * 100), '#4F6B7C')).join('')}<p class="small" style="margin-top:12px">平均每段對話 ${avg} 輪</p></div>
      <div class="panel"><h2 style="font-size:18px;margin-bottom:14px">分流等級</h2>${lv.map(([l, n]) => row(short[l], n, Math.round(n / tot * 100), theme[l][1])).join('')}</div>
      <div class="panel"><h2 style="font-size:18px;margin-bottom:14px">開始聊天的時段</h2>${hrs.map((n, i) => row((i * 3) + '–' + (i * 3 + 3) + ' 點', n, Math.round(n / hmax * 100), '#D6E1EA')).join('')}</div></div>
      <p class="small" style="margin-top:14px">數據只來自本次測試的真實對話；伺服器重新啟動後會清空。</p>` : '<div class="panel stage" style="margin-top:20px"><p class="muted">還沒有測試資料。</p></div>';
  }
  app.innerHTML = `<section style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px"><div><span class="eyebrow">ADMIN</span><h1 style="font-size:30px">管理後台</h1><p class="small">AI 模型：${esc(ad.model || '—')}${ad.err === 'net' ? '・連線失敗，稍後自動重試' : '・每 4 秒自動更新'}</p></div>
  <div class="seg"><button type="button" class="${ad.tab === 'cases' ? 'on' : ''}" data-tab="cases">案件分派</button><button type="button" class="${ad.tab === 'stats' ? 'on' : ''}" data-tab="stats">數據分析</button></div></section>
  <div class="stats">${stats.map(([v, l, c]) => `<div class="stat"><b style="color:${c}">${v}</b><span class="small">${l}</span></div>`).join('')}</div>${body}`;
  app.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { ad.tab = b.dataset.tab; pageAdmin(true); });
  app.querySelectorAll('[data-who]').forEach((b) => b.onclick = () => { ad.who = b.dataset.who; ad.open = null; pageAdmin(true); });
  app.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => { ad.open = ad.open === b.dataset.open ? null : b.dataset.open; pageAdmin(true); });
  const setOver = (id, patch) => { ad.over[id] = Object.assign({}, ad.over[id] || {}, patch); store.set('st_over', ad.over); pageAdmin(true); };
  app.querySelectorAll('[data-assign]').forEach((b) => b.onclick = () => setOver(b.dataset.assign, { who: b.dataset.p, status: '等待確認' }));
  app.querySelectorAll('[data-st]').forEach((b) => b.onclick = () => setOver(b.dataset.st, { status: b.dataset.v }));
  app.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = () => setOver(b.dataset.cancel, { who: '', status: '待分派' }));
}

// ============ 新手導覽（每個分頁第一次）============
const SLIDES = [
  ['WELCOME', '歡迎來到 Stethoscope', '這裡是給「想找人聊聊，卻還不確定要不要去諮商」的你。不用註冊、完全匿名，往下翻頁，花一分鐘看看你可以在這裡做什麼。', '任何讓你卡住的小事，都值得被好好聽見。', ''],
  ['LET’S TALK', '我想聊聊', '可以直接說說心情、完整算一次塔羅再聊，或帶著測驗結果來。引導者會陪你慢慢把話說清楚，需要時轉給真人心理師。', '就在這個頁面，關掉導覽就能開始抽牌。', ''],
  ['STORIES', '過來人故事', '每一顆漂浮的泡泡，都是有人曾經猶豫、後來真的走進諮商室的經驗。點開泡泡就能讀，也可以匿名吹出你自己的故事。', '點開泡泡就能讀，不用登入。', 'stories'],
  ['SELF CHECK-IN', '心理測驗', '花 1–2 分鐘做一份簡式心理測驗，看看最近的睡眠、焦慮、倦怠或幸福感。結果會建議你先聊聊，或找附近的專業資源。', '結果不是診斷，只是一面小鏡子。', 'check'],
  ['FIND A SAFE PLACE', '安心地圖', '找到離你最近的免費心衛中心與政府補助特約機構，看看收費、心理師的風格，和去過的人怎麼說。', '15–45 歲可使用 3 次免費諮商。', 'map'],
  ['GENTLE ANSWERS', '諮商解惑站', '「我不夠嚴重吧？」「會留紀錄嗎？」「可以換心理師嗎？」那些讓你不敢去諮商的擔心，這裡都有溫柔的解答。', '準備好了，就從任何一個地方開始吧。', 'qa']
];
let guideOpen = false, gi = 0, gPrivacy = false;
const ctaText = { stories: '看看故事', check: '去做測驗', map: '打開地圖', qa: '看看解答' };
function showGuide() {
  guideOpen = true;
  const s = SLIDES[gi];
  layer.innerHTML = `<div class="overlay" style="padding-bottom:100px"><div class="guide" role="dialog" aria-modal="true" aria-label="網站導覽">
    ${gPrivacy ? `<div class="gslide" style="background:#FBFDFE"><h2 style="font-size:24px">你在這裡說的話，我們這樣保護</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">${[['不用註冊', '不需要姓名、電話或 Email，打開就能用。'], ['對話去識別化', '後台只看得到匿名編號、關鍵字和一句摘要，不保存完整對話。'], ['不會通知任何人', '不會聯繫你的家人、學校或公司。'], ['AI 不是心理師', '引導者不做診斷。需要時，會帶你找到真人心理師。']].map(([h, p]) => `<div style="padding:18px;border-radius:16px;background:#F1F5F8"><strong>${h}</strong><p class="muted" style="font-size:14px;margin-top:4px">${p}</p></div>`).join('')}</div>
      <p class="small">若對話中出現可能危及生命安全的內容，我們會優先提供即時的協助資源（1925 安心專線）。</p></div>`
    : `<div class="gslide"><span class="eyebrow">${s[0]}</span><h2 style="font-size:28px">${s[1]}</h2><p class="serif" style="margin:0;line-height:1.95;color:#3F5868">${s[2]}</p><p style="margin:0;font-size:13px;color:#4F6B7C">${s[3]}</p>${s[4] ? `<a class="btn-l" style="align-self:flex-start" href="#${s[4]}" id="gcta">${ctaText[s[4]]} →</a>` : ''}<span style="align-self:flex-end;font-family:Quicksand,sans-serif;color:#6E8796">${gi + 1} / ${SLIDES.length}</span></div>
    <nav class="gnav" aria-label="翻頁"><button class="garrow" type="button" id="gp" ${gi === 0 ? 'disabled' : ''} aria-label="上一頁">↑</button>${SLIDES.map((x, k) => `<button class="vdot ${k === gi ? 'on' : ''}" type="button" data-g="${k}" aria-label="第 ${k + 1} 頁：${x[1]}"></button>`).join('')}<button class="garrow" type="button" id="gn" ${gi === SLIDES.length - 1 ? 'disabled' : ''} aria-label="下一頁">↓</button></nav>`}
  </div></div>
  <div class="gfloat"><button class="ghost" type="button" id="gpriv">${gPrivacy ? '回到網站導覽' : '我的隱私'}</button><button class="solid" type="button" id="gskip">${gi === SLIDES.length - 1 && !gPrivacy ? '開始探索' : '略過導覽'}</button></div>`;
  const go = (k) => { gi = k; showGuide(); };
  const gp = $('#gp'); if (gp) gp.onclick = () => go(gi - 1);
  const gn = $('#gn'); if (gn) gn.onclick = () => go(gi + 1);
  layer.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => go(+b.dataset.g));
  $('#gpriv').onclick = () => { gPrivacy = !gPrivacy; showGuide(); };
  $('#gskip').onclick = closeGuide;
  const c = $('#gcta'); if (c) c.onclick = closeGuide;
}
function closeGuide() { guideOpen = false; store.set('st_onboarded', 1); closeLayer(); }

// ============ 路由 ============
const PAGES = { chat: pageChat, stories: pageStories, check: pageCheck, map: pageMap, qa: pageQA, admin: pageAdmin };
function route() { const r = location.hash.slice(1); return PAGES[r] ? r : 'chat'; }
function render() {
  const r = route();
  if (r !== 'admin') clearInterval(ad.timer);
  document.querySelectorAll('#tabsnav .nl').forEach((a) => { const on = a.dataset.r === r; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  app.style.animation = 'none'; void app.offsetWidth; app.style.animation = '';
  PAGES[r]();
  window.scrollTo(0, 0);
  const hasChat = chat.msgs.some((m) => m.t === 'me');
  mini.hidden = !(hasChat && (r === 'map' || r === 'qa' || r === 'stories' || r === 'check'));
  mini.innerHTML = '<a class="minibtn" href="#chat">回到聊天室</a>';
  document.title = 'Stethoscope・' + { chat: '我想聊聊', stories: '過來人故事', check: '心理測驗', map: '安心地圖', qa: '諮商解惑站', admin: '管理後台' }[r];
}
window.addEventListener('hashchange', () => { if (!guideOpen) closeLayer(); render(); });
$('#humanBtn').onclick = openHelp;
$('#guideBtn').onclick = () => { gi = 0; gPrivacy = false; showGuide(); };
render();
if (!store.get('st_onboarded', 0) && route() !== 'admin') showGuide();
}
