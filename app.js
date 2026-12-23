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

const TAROT_ART = ["data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Ccircle%20cx%3D%2246%22%20cy%3D%2216%22%20r%3D%226%22%20fill%3D%22%23C9A24E%22%20stroke%3D%22none%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M6%2054%20L26%2054%20L34%2046%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M22%2050%20L36%2018%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2238%22%20cy%3D%2215%22%20r%3D%224.5%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M40%2054%20L58%2054%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M20%2015C20%209%2027%209%2032%2015C37%2021%2044%2021%2044%2015C44%209%2037%209%2032%2015C27%2021%2020%2021%2020%2015Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M32%2024%20L32%2046%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M30%2022h4v4h-4z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M14%2050%20L50%2050%20M18%2050%20L18%2058%20M46%2050%20L46%2058%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M12%2012%20L12%2056%20M20%2012%20L20%2056%20M44%2012%20L44%2056%20M52%2012%20L52%2056%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M10%2012h12%20M42%2012h12%20M10%2056h12%20M42%2056h12%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M36%2022A10%2010%200%201%200%2036%2042A13%2013%200%200%201%2036%2022Z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2224%22%20r%3D%2210%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M32%2034%20L32%2054%20M24%2046%20L40%2046%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M32%2021L32.84%2023.16L35%2024L32.84%2024.84L32%2027L31.16%2024.84L29%2024L31.16%2023.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M12%2054c0-10%202-16%204-22%20M52%2054c0-10-2-16-4-22%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.3%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M16%2030%20L20%2016%20L26%2024%20L32%2012%20L38%2024%20L44%2016%20L48%2030%20Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M30%2018h4v4h-4z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M18%2034%20L46%2034%20L46%2054%20L18%2054%20Z%20M24%2034%20L24%2054%20M40%2034%20L40%2054%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M32%208%20L32%2056%20M24%2016%20L40%2016%20M22%2024%20L42%2024%20M20%2032%20L44%2032%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M14%2048%20L24%2056%20M50%2048%20L40%2056%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2213%22%20cy%3D%2247%22%20r%3D%223%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Ccircle%20cx%3D%2251%22%20cy%3D%2247%22%20r%3D%223%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2212%22%20r%3D%225%22%20fill%3D%22%23C9A24E%22%20stroke%3D%22none%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M24%2030c-6-6-14%200-8%208l8%208%208-8c6-8-2-14-8-8Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M40%2030c-6-6-14%200-8%208l8%208%208-8c6-8-2-14-8-8Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M16%2014%20L48%2014%20L44%2022%20L20%2022%20Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M20%2022%20L20%2042%20L44%2042%20L44%2022%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M32%2027L33.12%2029.88L36%2031L33.12%2032.12L32%2035L30.88%2032.12L28%2031L30.88%2029.88Z%22%20fill%3D%22%23C9A24E%22/%3E%3Ccircle%20cx%3D%2222%22%20cy%3D%2248%22%20r%3D%226%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Ccircle%20cx%3D%2242%22%20cy%3D%2248%22%20r%3D%226%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M22%2013C22%208%2028%208%2032%2013C36%2018%2042%2018%2042%2013C42%208%2036%208%2032%2013C28%2018%2022%2018%2022%2013Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2238%22%20r%3D%2214%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M26%2036c2%202%204%202%206%200%202%202%204%202%206%200%20M28%2044c2%202%206%202%208%200%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M27%2032h3v3h-3zM34%2032h3v3h-3z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M44%208%20L44%2058%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M22%2022%20L34%2022%20L36%2040%20L20%2040%20Z%20M26%2018%20L30%2018%20L30%2022%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M28%2026L29.4%2029.6L33%2031L29.4%2032.4L28%2036L26.6%2032.4L23%2031L26.6%2029.6Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M28%2040%20L28%2046%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2220%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%228%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M32%2012%20L32%2052%20M12%2032%20L52%2032%20M18%2018%20L46%2046%20M46%2018%20L18%2046%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.2%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%222%22%20fill%3D%22%23C9A24E%22%20stroke%3D%22none%22%20stroke-width%3D%221.6%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M32%2010%20L32%2054%20M20%2054%20L44%2054%20M14%2020%20L50%2020%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M14%2020%20L8%2034%20L20%2034%20Z%20M50%2020%20L44%2034%20L56%2034%20Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M30%208h4v4h-4z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M12%2010%20L52%2010%20M20%2010%20L20%2014%20M44%2010%20L44%2014%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M32%2010%20L32%2034%20M32%2026%20L24%2020%20M32%2026%20L40%2020%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2240%22%20r%3D%226%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M29%2050h6l-3%206z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M18%2010%20L18%2058%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M18%2012%20L50%2012%20L46%2022%20L50%2032%20L18%2032%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2234%22%20cy%3D%2222%22%20r%3D%225%22%20fill%3D%22%23C9A24E%22%20stroke%3D%22none%22%20stroke-width%3D%221.6%22/%3E%3Ccircle%20cx%3D%2234%22%20cy%3D%2222%22%20r%3D%222%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M30%2044c-4%204-4%2010%202%2012%206-2%206-8%202-12%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.3%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M12%2018%20L24%2018%20L22%2030%20L14%2030%20Z%20M40%2034%20L52%2034%20L50%2046%20L42%2046%20Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M24%2022c8%200%2014%206%2016%2014%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.3%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M32%2048L33.12%2050.88L36%2052L33.12%2053.12L32%2056L30.88%2053.12L28%2052L30.88%2050.88Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M32%207L32.84%209.16L35%2010L32.84%2010.84L32%2013L31.16%2010.84L29%2010L31.16%209.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M18%2014c4%206%2010%208%2014%208s10-2%2014-8%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Ccircle%20cx%3D%2224%22%20cy%3D%2240%22%20r%3D%228%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Ccircle%20cx%3D%2240%22%20cy%3D%2240%22%20r%3D%228%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M30%2022h4v4h-4z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M24%2056%20L26%2022%20L38%2022%20L40%2056%20Z%20M24%2022%20L22%2014%20L42%2014%20L40%2022%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M30%2030h4v6h-4z%20M30%2042h4v6h-4z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.2%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M44%204%20L36%2016%20L42%2016%20L34%2028%20L48%2012%20L42%2012%20Z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M32%208%20L35%2023%20L48%2016%20L41%2029%20L56%2032%20L41%2035%20L48%2048%20L35%2041%20L32%2056%20L29%2041%20L16%2048%20L23%2035%20L8%2032%20L23%2029%20L16%2016%20L29%2023%20Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M12%209L12.84%2011.16L15%2012L12.84%2012.84L12%2015L11.16%2012.84L9%2012L11.16%2011.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M52%209L52.84%2011.16L55%2012L52.84%2012.84L52%2015L51.16%2012.84L49%2012L51.16%2011.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M52%2049L52.84%2051.16L55%2052L52.84%2052.84L52%2055L51.16%2052.84L49%2052L51.16%2051.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M12%2049L12.84%2051.16L15%2052L12.84%2052.84L12%2055L11.16%2052.84L9%2052L11.16%2051.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M38%2010a16%2016%200%201%200%200%2030a12%2012%200%201%201%200-30Z%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M28%2044l2%204-2%202-2-2zM36%2046l2%204-2%202-2-2z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M10%2058%20L10%2044%20L16%2044%20L16%2058%20M48%2058%20L48%2044%20L54%2044%20L54%2058%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2210%22%20fill%3D%22%23C9A24E%22%20stroke%3D%22none%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M32%208%20L32%2016%20M32%2048%20L32%2056%20M8%2032%20L16%2032%20M48%2032%20L56%2032%20M15%2015%20L20%2020%20M44%2044%20L49%2049%20M49%2015%20L44%2020%20M20%2044%20L15%2049%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpath%20d%3D%22M14%2030%20L40%2018%20L44%2026%20L18%2038%20Z%20M40%2018c4-2%2010%200%2012%206%20M44%2026c4%200%208%202%208-2%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M10%2050c4-6%2010-6%2014%200%204-6%2010-6%2014%200%204-6%2010-6%2014%200%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.3%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M50%209L50.84%2011.16L53%2012L50.84%2012.84L50%2015L49.16%2012.84L47%2012L49.16%2011.16Z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E", "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cellipse%20cx%3D%2232%22%20cy%3D%2232%22%20rx%3D%2216%22%20ry%3D%2222%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.6%22/%3E%3Cpath%20d%3D%22M18%2020l-4-2%20M46%2020l4-2%20M18%2044l-4%202%20M46%2044l4%202%22%20fill%3D%22none%22%20stroke%3D%22%231F2A44%22%20stroke-width%3D%221.3%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M32%2024L34.24%2029.759999999999998L40%2032L34.24%2034.24L32%2040L29.759999999999998%2034.24L24%2032L29.759999999999998%2029.759999999999998Z%22%20fill%3D%22%23C9A24E%22/%3E%3Cpath%20d%3D%22M30%208h4v4h-4zM30%2052h4v4h-4z%22%20fill%3D%22%23C9A24E%22/%3E%3C/svg%3E"];
// 仿真實塔羅的牌面：編號、圖像窗格、底部名稱條；逆位時圖像倒轉，文字保持正向好閱讀
const tface = (c, rev, small) => `<div class="rcard rc${DECK.indexOf(c)}${small ? ' sm' : ''}${rev ? ' rc-rev' : ''}" role="img" aria-label="${esc(c.name)}${rev ? '逆位' : '正位'}"></div>`;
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
if (chat.mode === 'quiz') Object.assign(chat, newChat('tarot')); // 心理測驗已移除，舊的測驗對話改回塔羅
function newChat(mode) { return { mode, stage: mode === 'tarot' ? 'ask' : 'chat', q: '', card: null, rev: false, quiz: null, msgs: [], userTurns: 0, crisis: false, offered: false, wrapped: false, transferred: false, session: null, ended: false, endRec: null }; }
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
  const lastU = [...body.messages].reverse().find((m) => m.role === 'user');
  if (lastU) {
    const c = body.card, notes = [];
    if (chat.mode === 'tarot' && c && !chat.transferred) notes.push('對方抽到的是「' + c.name + '」' + (c.rev ? '逆位' : '正位') + '，牌義：' + c.meaning + '。回覆時用一兩句自然地連回這張牌想對他說的話（每次換個說法，不要只重複牌名），再接著聊他剛說的事。');
    if (chat.mode === 'tarot' && chat.q && !chat.transferred) notes.push('對方一開始問的問題是「' + chat.q + '」。每次回覆都要扣回這個問題：先回應他剛說的話，再說明牌義放在這個問題上可以怎麼看；如果他問「怎麼辦」，就針對這個問題給一個具體、今天做得到的小行動。如果是「要不要／該不該」的決定題，不要替他決定，而是幫他看清自己的考量。');
    notes.push('網站現在只有三個頁面：我想聊聊、解惑泡泡（常見的諮商疑問）、安心地圖。不要推薦「過來人故事」，那個頁面已經拿掉了。');
    notes.push('用口語、白話的中文回覆，像朋友聊天，不要用比喻或詩意、抽象的句子（例如「一盞燈」「照見」「落在這裡」這類說法都不要）。牌名直接寫成「星星牌」這樣，不要加引號；整段回覆最多用一組「」引號。回覆控制在三句以內，最後只問一個簡單、具體的問題。');
    if (chat.turn3) notes.push('這是第三輪，請收尾：先用一句話回應他剛說的，' + (c ? '再用一句白話說' + c.name + '牌對他一開始的問題的建議，' : '') + '最後一句固定寫「這週可以先從下面這件小事開始。」不要再問問題，也不要自己列出行動建議（畫面會另外顯示）。');
    lastU.content += '\n\n（以下是系統給你的提醒，不要在回覆中提到或引用：' + notes.join(' ') + '）';
  }
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok || (r.headers.get('content-type') || '').includes('json')) { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || '連線失敗'); onText(d.text || ''); return d.text || ''; }
  const reader = r.body.getReader(); const dec = new TextDecoder(); let full = '';
  for (;;) { const { value, done } = await reader.read(); if (done) break; full += dec.decode(value, { stream: true }); onText(full); }
  return full;
}
// 捲到最新一則，並讓它停在下方輸入框的上面（輸入框固定在底部，會蓋住最後一則）
function fitChat() {
  const on = document.documentElement.classList.contains('chatmode'); const log = $('#log'); if (!on || !log) return;
  window.scrollTo(0, 0);
  const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const dk = document.querySelector('.dock'); const note = document.querySelector('.chat-note');
  const h = vh - log.getBoundingClientRect().top - (dk ? dk.offsetHeight : 0) - (note ? note.offsetHeight + 6 : 0) - 78;
  log.style.height = Math.max(180, Math.round(h)) + 'px';
}
window.addEventListener('resize', fitChat); if (window.visualViewport) window.visualViewport.addEventListener('resize', fitChat);
function scrollToEnd(smooth) {
  const log = $('#log'); const last = log && log.lastElementChild; if (!last) return;
  if (document.documentElement.classList.contains('chatmode')) { fitChat(); log.scrollTo({ top: log.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); return; }
  const comp = document.querySelector('.composer'); const dk = document.querySelector('.dock');
  const room = dk ? Math.min(window.innerHeight - 24, dk.getBoundingClientRect().top - 14) : window.innerHeight - (comp ? comp.offsetHeight + 28 : 24);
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
// ============ 結束對話＋Email 紀錄（存在這台裝置的瀏覽器）============
const local = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const account = () => local.get('st_email', '');
const histKey = (em) => 'st_hist_' + em.toLowerCase();
function saveHist(em, rec) { const h = local.get(histKey(em), []); h.unshift(rec); local.set(histKey(em), h.slice(0, 30)); }
function openLogin() {
  openSheet(`<strong class="serif" style="font-size:18px;font-weight:500">用 Email 登入</strong>
    <p class="small" style="margin:0;line-height:1.75">登入後，每次結束對話都會存下完整對話，下次回來可以再看。不登入也能照常使用。</p>
    <form class="qline" id="loginForm" novalidate><label for="em" class="sr">Email</label><input id="em" type="email" autocomplete="email" placeholder="you@example.com"></form>
    <span id="emErr" class="qerr" role="alert" hidden>Email 格式好像不太對</span>
    <button class="demo-btn" type="button" id="emDemo">✦ 一鍵帶入示範帳號</button>
    <button class="btn" type="button" id="emGo">登入</button>
    <p class="small" style="margin:0;text-align:center;font-size:11px">測試版：紀錄只存在這台裝置的瀏覽器。</p>`);
  const go = () => {
    const v = $('#em').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { $('#emErr').hidden = false; $('#loginForm').classList.add('err'); return; }
    local.set('st_email', v);
    if (!local.get(histKey(v), []).length) local.set(histKey(v), DEMO_HIST);
    if (chat.ended && chat.endRec && !chat.endRec.saved) { chat.endRec.saved = true; saveHist(v, chat.endRec); saveChat(); }
    closeSheet(); updateHeader();
    if (route() === 'chat' && chat.ended) renderChatArea(); else openHistory();
  };
  $('#emGo').onclick = go;
  $('#emDemo').onclick = () => { $('#em').value = 'demo@stethoscope.tw'; go(); }; $('#loginForm').onsubmit = (e) => { e.preventDefault(); go(); };
  $('#em').oninput = () => { $('#emErr').hidden = true; $('#loginForm').classList.remove('err'); };
  setTimeout(() => $('#em').focus(), 50);
}
function openSheet(inner) {
  closeSheet();
  const w = document.createElement('div'); w.className = 'msheet-wrap acct-sheet';
  w.innerHTML = `<button class="msheet-bg" type="button" aria-label="關閉"></button><div class="msheet qsheet" role="dialog" aria-modal="true"><div class="msheet-top"><span></span></div>${inner}</div>`;
  document.body.appendChild(w); w.querySelector('.msheet-bg').onclick = closeSheet;
}
function closeSheet() { document.querySelectorAll('.acct-sheet').forEach((e) => e.remove()); }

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

function qLens(qText) {
    const q = qText || '';
    const T = [
      ['work', /工作|上班|老闆|主管|同事|加班|職場|離職|面試|轉職/, { lens: '工作這件事', read: '放到工作上，可以想想：讓你累的是工作量太多，還是一直要求自己要做到最好？', ask: '最近工作裡，哪個時刻讓你最想逃開？', tip: '先挑一件今天可以放下、或交給別人做的小事' }],
      ['school', /考試|課業|作業|報告|成績|學校|讀書|論文|升學|研究所|科系|轉系|系上/, { lens: '課業', read: '放到課業上，意思是：成績不代表你這個人的全部。', ask: '課業裡，最讓你喘不過氣的是哪一塊？', tip: '把最大的那份作業拆成一個今天 20 分鐘做得完的小步驟' }],
      ['love', /感情|喜歡|曖昧|分手|男友|女友|伴侶|另一半|告白|復合|對象|還有可能|在一起/, { lens: '這段感情', read: '放到感情上，意思是：先弄清楚自己想要什麼，比猜對方的想法更重要。', ask: '在這段關係裡，你最希望被對方理解的是什麼？', tip: '試著把「我希望……」寫下來，而不是「他應該……」' }],
      ['family', /家人|爸|媽|父母|家裡|兄弟|姊妹|姐妹|家庭/, { lens: '家裡的事', read: '放到家人關係上，意思是：你可以在乎家人，也可以保留自己的空間。', ask: '跟家人相處時，什麼時候最讓你覺得累？', tip: '先找一段只屬於自己的時間，不用跟任何人解釋' }],
      ['people', /朋友|人際|社交|被排擠|合不來|群組|室友/, { lens: '人際關係', read: '放到人際上，意思是：不需要讓每個人都喜歡你。', ask: '什麼樣的時刻，最讓你在人群裡不自在？', tip: '這週先跟一個讓你覺得安心的人見個面或傳個訊息' }],
      ['tired', /累|疲|睏|睡|休息|沒力|倦/, { lens: '你的累', read: '你的累可能不只是身體累，而是一直撐著、不敢休息。', ask: '這種累，大概是從什麼時候開始的？', tip: '今晚先試著提早半小時放下手機，給自己一段不用回應任何人的時間' }],
      ['future', /未來|方向|迷惘|不知道|選擇|夢想|人生|意義|適合/, { lens: '未來的方向', read: '放到未來方向上，意思是：不用一次想清楚全部，先決定下一步就好。', ask: '先不管別人怎麼想，你自己比較想做什麼？', tip: '寫下三件做了會讓你開心的小事' }],
      ['mood', /難過|焦慮|不安|害怕|心情|情緒|低落|煩|壓力|崩潰|想哭/, { lens: '這些情緒', read: '放到這些情緒上，意思是：先承認自己有這些感覺，不用急著讓它消失。', ask: '這種感覺，通常在什麼時候最強烈？', tip: '情緒很滿的時候，試著用一句話寫下「我現在覺得……」' }]
    ];
    let hit = null; for (const t of T) if (t[1].test(q)) { hit = t; break; }
    const decide = /要不要|該不該|會不會|能不能|適不適合|好嗎|嗎[？?]?$/.test(q);
    const why = /為什麼|為何|怎麼會/.test(q);
    const base = hit ? hit[2] : { lens: '你問的事', read: '', ask: '這讓你想到最近的哪件事？', tip: '先做一件讓自己舒服一點的小事' };
    return Object.assign({ key: hit ? hit[0] : 'other', decide, why }, base);
}
function suggestReplies(topic, lastQ, turn, transferred, wrapped) {
    const A = {
      work: { when: ['大概從這學期換部門開始', '最近一個月特別嚴重'], moment: ['每天下班回家都只想躺著', '主管一直丟新的事給我的時候'], event: ['這週又加班到快十點', '今天開會又被主管當眾點名'], feel: ['很累，也有點委屈', '很怕自己做不好'], wish: ['希望下班後能有自己的時間', '希望可以不要一直被追著跑'], decide: ['其實我比較想離開', '我還想再撐一陣子看看'], who: ['沒有，我不太敢跟家人說', '只有跟一個同事抱怨過'] },
      school: { when: ['大概從這學期開始的', '期中考前後特別嚴重'], moment: ['上課聽不太懂的時候', '看到同學都很有方向的時候'], event: ['最近報告和考試全擠在一起', '這學期有一科快被當了'], feel: ['很焦慮，也很迷惘', '覺得自己好像選錯了'], wish: ['希望能找到真的有興趣的東西', '希望不要每天都這麼焦慮'], decide: ['其實我有點想轉系', '我還想再讀讀看'], who: ['爸媽不知道，我不敢說', '只有室友知道一點'] },
      love: { when: ['大概從上個月開始', '分開之後一直是這樣'], moment: ['他已讀不回的時候', '看到他跟別人聊天的時候'], event: ['我們最近吵了一架', '他說需要一點空間'], feel: ['很難過，也很不甘心', '很怕他就這樣走了'], wish: ['希望他能好好跟我說清楚', '希望自己可以不要這麼在意'], decide: ['我其實還想再試一次', '我好像該放下了'], who: ['只有跟好朋友說過', '沒有，我不想讓別人知道'] },
      family: { when: ['從小就一直是這樣', '最近回家特別明顯'], moment: ['爸媽一直問我未來的時候', '回家吃飯的時候'], event: ['昨天又跟媽媽吵架了', '爸媽一直拿我跟別人比'], feel: ['很壓迫，喘不過氣', '很想被理解'], wish: ['希望他們可以尊重我的決定', '希望家裡氣氛輕鬆一點'], decide: ['我想搬出去住', '我還是想好好跟他們談'], who: ['沒有，家裡的事很難說', '只跟兄弟姊妹說過'] },
      people: { when: ['大概開學之後', '最近一陣子'], moment: ['在群組裡沒人回我的時候', '大家一起出去的時候'], event: ['朋友聚會都沒有找我', '跟室友有點摩擦'], feel: ['覺得自己很多餘', '很孤單'], wish: ['希望有一兩個真正聊得來的人', '希望不要那麼在意別人怎麼看'], decide: ['我想主動找他們聊聊', '我想先保持一點距離'], who: ['沒有人知道', '只跟家人說過'] },
      tired: { when: ['大概兩三個禮拜了', '這學期一直都這樣'], moment: ['早上起床的時候最難', '一整天都覺得沒力'], event: ['最近每天都睡不好', '連放假都覺得很累'], feel: ['很累，什麼都不想做', '有點麻木'], wish: ['希望可以好好睡一覺', '希望能有一點力氣'], decide: ['我想先讓自己休息一下', '我還想再撐一下'], who: ['沒有人知道', '室友有發現我怪怪的'] },
      future: { when: ['快畢業之後越來越明顯', '最近一直在想'], moment: ['看到別人都很確定的時候', '晚上睡前的時候'], event: ['最近在想要不要考研究所', '投了幾份工作都沒消息'], feel: ['很迷惘，也很怕選錯', '有點焦慮'], wish: ['希望能找到自己真正想做的事', '希望不要再那麼慌'], decide: ['我比較想先試試看工作', '我想再多探索一下'], who: ['沒有，怕被說想太多', '只跟學長姐聊過'] },
      mood: { when: ['大概一個月了', '最近特別明顯'], moment: ['晚上一個人的時候', '早上醒來的時候'], event: ['最近常常莫名想哭', '一點小事就很煩躁'], feel: ['很不安，說不上來', '很低落'], wish: ['希望心情可以穩定一點', '希望有人能懂我'], decide: ['我想試著找人聊聊', '我想先自己整理看看'], who: ['沒有人知道', '有跟一個朋友說過'] },
      other: { when: ['大概最近一個月', '好一陣子了'], moment: ['晚上一個人的時候', '忙完一整天之後'], event: ['最近事情有點多', '說不太上來，就是很悶'], feel: ['有點累，也有點煩', '說不上來，就是很悶'], wish: ['希望可以輕鬆一點', '希望有人能聽我說'], decide: ['我想試試看', '我還在想'], who: ['沒有人知道', '有跟朋友說過一點'] }
    };
    const a = A[topic] || A.other; const q = lastQ || '';
    if (transferred) {
      if (/幾分|0 到 10|0到10/.test(q)) return ['大概 7 分吧', '有時候會到 8、9 分'];
      if (/好過一點|比較好/.test(q)) return ['跟朋友吃飯的時候', '好像沒有'];
      if (/初談|資源|你覺得呢/.test(q)) return ['好，我想預約初談', '我想先想一想'];
      if (/情境|什麼時候/.test(q)) return [a.moment[0], a.moment[1]];
      if (/感覺怎麼樣|從哪裡開始/.test(q)) return [a.event[0], a.feel[0]];
      return [a.event[0], a.feel[0]];
    }
    if (wrapped && !q) return ['我想再多聊一點', '__human', '__end'];
    let r;
    if (/做得到|試試|可以嗎/.test(q)) r = ['應該可以，我試試看', '好像有點難'];
    else if (/喘口氣|好過一點|比較好|放鬆/.test(q)) r = ['跟朋友吃飯的時候會好一點', '好像沒有，一直都很緊繃'];
    else if (/兩件事|有點關係/.test(q)) r = ['好像真的有關', '我覺得是兩回事'];
    else if (/對得上|狀況像嗎/.test(q)) r = ['有，蠻像我現在的狀況', '好像沒有很對得上'];
    else if (/0 到 10|幾分/.test(q)) r = ['大概 5 分吧', '大概 7、8 分'];
    else if (/你覺得呢|不用馬上決定/.test(q)) r = ['好，我想試試看', '我想先想一想'];
    else if (/持續多久|影響你的一天/.test(q)) r = a.when.slice();
    else if (/往哪裡走|比較想做什麼|傾向|哪個選擇/.test(q)) r = a.decide.slice();
    else if (/理解/.test(q)) r = a.wish.slice();
    else if (/放在心上|冒出來|最近的哪件事|從哪裡繼續|從哪裡說起|從哪裡開始/.test(q)) r = a.event.slice();
    else if (/偏向|哪一邊|決定/.test(q)) r = a.decide.slice();
    else if (/多久|什麼時候開始|從什麼時候/.test(q)) r = a.when.slice();
    else if (/哪個時刻|什麼時候最|通常在什麼|情境|最想逃|想逃開|最明顯|不自在|什麼時候最讓/.test(q)) r = a.moment.slice();
    else if (/身邊|有人知道|跟誰/.test(q)) r = a.who.slice();
    else if (/希望|變成什麼樣/.test(q)) r = a.wish.slice();
    else if (/感受|感覺|心裡|心情/.test(q)) r = a.feel.slice();
    else if (/卡住|哪一部分|哪個部分|哪一塊|最難受/.test(q)) r = [a.moment[1], a.feel[1]];
    else if (/發生了什麼|多說|想到|哪件事|從哪裡說起/.test(q)) r = a.event.slice();
    else r = [a.event[0], a.feel[0]];
    if (turn >= 3) r = r.concat(['__human', '__end']);
    return r;
}
const MIRRORS = { '職場': '工作的事好像一直跟著你，連休息的時候都放不下。', '家庭': '跟家人之間的事，常常是最難說出口的。', '感情': '感情裡的這些起伏，真的很耗心力。', '人際': '和身邊的人相處，有時候比想像中累。', '學業': '課業的壓力一層層疊上來，難怪會喘不過氣。', '自我價值': '你對自己好像特別嚴格，這些聲音聽起來很沉重。', '疲憊': '這份累聽起來已經跟著你一段時間了。' };
function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }
function casual(text, d, s, mirrors) {
    const seed = s.turn * 7 + text.length;
    const clean = text.replace(/[\s。，！？!?.…~～]/g, '');
    const feel = [
      [/累|疲|沒力|撐|好睏/, ['聽起來你真的很累了。', '聽起來不是休息一下就能恢復的累。', '一直撐著，一定很耗力氣。']],
      [/煩|壓力|好多事|忙/, ['事情一件件疊上來，難怪會覺得煩。', '這麼多事壓在一起，換作是誰都會喘不過氣。']],
      [/難過|想哭|傷心|委屈|失落/, ['這份難過，聽起來放在心裡很久了。', '會覺得委屈，是因為你很在乎。', '想哭的時候，其實也可以哭沒關係。']],
      [/生氣|火大|不爽|討厭|氣/, ['會生氣很正常，那代表有些事情讓你覺得不公平。', '聽得出來你真的很不舒服。']],
      [/緊張|擔心|害怕|怕|不安/, ['一直擔心著，真的很難受。', '擔心的事一直在腦中轉，會讓人很難放鬆。']],
      [/孤單|寂寞|沒人|一個人/, ['一個人扛著這些，一定很孤單。', '覺得沒人懂的時候，最難熬了。']],
      [/不知道|迷惘|茫然|亂|說不上/, ['說不清楚也沒關係，很多感受本來就是混在一起的。', '不知道從哪說起也很正常，我們可以慢慢來。']],
      [/還好|不錯|開心|好多了|輕鬆/, ['聽到你這樣說，我也替你鬆一口氣。', '有好一點的時刻，很值得記下來。']]
    ];
    if (clean.length <= 3 && !feel.some((f) => f[0].test(text))) {
      const shortReplies = { text: pick(['嗯，我在這裡。', '沒關係，不用急。', '好，我聽著。'], seed), q: pick(['想到什麼都可以說，一個詞也行。', '現在腦中最先冒出來的是什麼？', '最近有什麼事一直放在心上嗎？'], seed + 1) };
      return shortReplies;
    }
    const ec = "";
    let lead = '';
    for (const f of feel) if (f[0].test(text)) { lead = pick(f[1], seed); break; }
    if (!lead && d.topics.length) lead = mirrors[d.topics[0]] || '';
    const openers = ['', '嗯，', '', ''];
    let body = pick(openers, seed + 2) + (lead || pick(['我有聽到。', '謝謝你願意說出來。', '這聽起來對你很重要。', '我想多懂一點。'], seed + 3));
    const prev = (s.session && s.session.topics) || [];
    const older = prev.filter((x) => d.topics.indexOf(x) < 0);
    if (older.length && d.topics.length && s.turn % 2 === 0) body += '剛剛你也提到' + older[0] + '的事，這兩件事會不會有點關係？';
    const qsFeel = ['那時候你心裡最強烈的感受是什麼？', '這種感覺通常什麼時候最明顯？', '身邊有人知道你這樣嗎？', '你希望事情變成什麼樣子？', '這件事裡，最讓你困擾的是哪個部分？', '最近有沒有什麼時候，會覺得比較放鬆？', '願意多說一點發生了什麼嗎？'];
    const used = s.msgs.filter((m) => m.t === 'ai').map((m) => m.q);
    const fresh = qsFeel.filter((q) => used.indexOf(q) < 0);
    let q = pick(fresh.length ? fresh : qsFeel, seed + 5);
    if (body.indexOf('？') >= 0 || (s.turn % 4 === 3)) q = s.turn % 4 === 3 && body.indexOf('？') < 0 ? '想繼續說，或想換個話題都可以。' : '';
    return { text: body, q };
}
function proReply(text, d) {
    const n = chat.proTurn || 0;
    if (d.crisis) return { t: 'ai', pro: true, text: '謝謝你告訴我，我很在意你現在的安全。我們先一起確認一下：你現在身邊有沒有可能傷害自己的東西？', q: '如果現在很危險，請直接撥 119 或 1925，我會一直在這裡。' };
    const lines = [
      { text: '嗯，我聽到了。聽起來這件事已經在你心裡放了好一陣子。', q: '當這種感覺出現的時候，通常是什麼樣的情境？' },
      { text: '能把這些說出來很不容易。我注意到你提到的那個部分，好像特別讓你卡住。', q: '如果用 0 到 10 分來說，這陣子的辛苦大概是幾分？' },
      { text: '謝謝你這麼具體地說。很多人在這個階段都會有類似的感受，這不代表你不夠好。', q: '這陣子有沒有什麼時候，是稍微好過一點的？' },
      { text: '我們今天聊到的，其實很適合在正式的諮商裡慢慢整理。如果你願意，我可以幫你看看附近的免費諮商資源，或安排一次初談。', q: '你覺得呢？不用馬上決定。' }
    ];
    const r = lines[Math.min(n, lines.length - 1)];
    chat.proTurn = n + 1;
    return { t: 'ai', pro: true, text: r.text, q: r.q };
}

// ============ v7：跟原型同步（白話用語、三種分流提示詞、第三輪一小步、對話紀錄全文、撥號確認）============
const CARD_PLAIN = {'愚者':['可以試試新的事，不用等到完全準備好','想做新的嘗試，但擔心自己還沒準備好'],'魔術師':['你其實已經有能用的資源和能力','有想法卻做不出來，開始懷疑自己'],'女祭司':['先聽聽自己真正的想法','心裡其實有想法，但一直沒有好好正視'],'皇后':['你需要被照顧，也需要好好休息','一直在照顧別人，忘了照顧自己'],'皇帝':['幫自己訂一些規律和界線','對自己或別人要求太高，所以很累'],'教皇':['可以找信任的人或專業的人聊聊','被很多應該做的事綁住，不敢照自己的意思'],'戀人':['你正面對一個需要認真考慮的選擇','在關係或選擇裡，有些話一直沒說出口'],'戰車':['一步一步往前，會慢慢有進展','很努力，但方向可能有點偏了'],'力量':['對自己溫柔一點，也是一種堅強','一直硬撐，快要撐不住了'],'隱者':['你需要一點自己的時間，好好想一想','把自己關起來太久，有點孤單'],'命運之輪':['情況正在改變，可能會出現新機會','同樣的問題一直重複發生'],'正義':['先看清楚事實，再公平地做決定','對自己太嚴格，或覺得事情不公平'],'吊人':['先暫停一下，換個角度看看','卡了很久，卻不知道自己在等什麼'],'死神':['有些事該告一段落了，才有空間開始新的','想放下，但還捨不得'],'節制':['慢慢調整，讓生活回到平衡','生活有些地方太滿，有些地方太空'],'惡魔':['看看是什麼讓你一直放不下','你開始想從困住你的事情裡走出來'],'高塔':['突然的變化，讓原本的狀態被打亂','壓力累積太久，快要撐不住了'],'星星':['雖然很累，事情還是有好轉的可能','現在看不到希望，但不代表沒有'],'月亮':['有些不安說不清楚，還在慢慢摸索','不安慢慢變少，開始看得比較清楚'],'太陽':['做真實的自己，會讓你比較快樂','表面上很開朗，心裡其實很勉強'],'審判':['回頭看看過去，想清楚自己真正想要什麼','還沒辦法原諒過去的自己'],'世界':['一件事告一段落，值得肯定自己','只差最後一步，總覺得還不夠好']};
DECK.forEach((c) => { const p = CARD_PLAIN[c.name]; if (p) { c.up = p[0]; c.rev = p[1]; } });
function curCard() { if (chat.card == null) return null; const c = DECK[chat.card]; return { name: c.name, kw: c.kw, orient: chat.rev ? '逆位' : '正位', text: chat.rev ? c.rev : c.up, pos: '給你的指引' }; }
function qTopic(q) { return qLens(q).key; }
function firstReading() {
  const p = curCard(); const L = qLens(chat.q);
  const lead = L.decide ? '牌不會幫你做決定，只是給你一個參考。' : L.why ? '為什麼會這樣，通常不只一個原因，牌可以給你一個參考。' : '';
  const q = L.decide ? '先不管牌怎麼說，你自己比較傾向哪個選擇？' : L.ask;
  return { text: '你問的是「' + chat.q + '」。' + lead + '你抽到' + p.orient + '的' + p.name + '牌，代表' + p.kw + '，意思是：' + p.text + '。' + (L.read || ''), q };
}
function scriptedReply(text, d, before) {
  const p = chat.mode === 'tarot' ? curCard() : null;
  if (p && text.indexOf(p.name) >= 0) return { text: p.name + '牌放在' + p.pos + '的位置，是' + p.orient + '，代表' + p.kw + '。意思是：' + p.text + '。', q: '這跟你最近的狀況像嗎？' };
  const r = casual(text, d, before, MIRRORS);
  let body = r.text, rq = r.q;
  if (p) {
    const L = qLens(chat.q);
    const asking = /怎麼辦|該怎麼|怎麼做|會好嗎|會變好|然後呢|所以呢|有什麼建議|該不該|要不要|[？?]$/.test(text);
    if (asking) { body = '回到你一開始問的事，' + p.name + '牌的建議是：' + p.text + '。具體來說，' + L.tip + '。'; rq = '這樣的一小步，你覺得做得到嗎？'; }
    else if (before.turn % 2 === 1) body += ['這也跟你一開始問的事有關：' + p.name + '牌的意思是' + p.text + '。', '回到你一開始的問題，' + p.name + '牌提醒你：' + p.text + '。'][Math.floor(before.turn / 2) % 2];
  }
  return { text: body, q: rq };
}
function pushAi(r, pro) { chat.msgs.push({ t: 'ai', text: r.text + (r.q ? '\n' + r.q : ''), q: r.q || '', pro: pro || undefined }); }
async function fakeTyping(ms) { busy = true; renderChatLog(); await new Promise((r) => setTimeout(r, ms)); busy = false; }
async function sendMsg(text, viaChip) {
  if (busy || typing) return;
  const d = detect(text);
  const before = { turn: chat.userTurns, msgs: chat.msgs.slice(), session: { topics: (chat.session && chat.session.topics || []).slice() } };
  chat.msgs.push({ t: 'me', text }); chat.userTurns++;
  const s = chat.session;
  s.turns = chat.userTurns; s.excerpt = text.slice(0, 40);
  s.keywords = [...new Set(s.keywords.concat(d.words))]; s.topics = [...new Set(s.topics.concat(d.topics))];
  const lv = d.crisis ? '危機' : d.pro ? '轉介心理師' : s.topics.length >= 2 ? '建議諮商' : '一般陪伴';
  if (RANK.indexOf(lv) > RANK.indexOf(s.level)) s.level = lv;
  saveChat(); report(); renderChatLog();
  const isTarot = chat.mode === 'tarot' && chat.card != null;
  if (chat.transferred) {
    if (viaChip) { await fakeTyping(900); pushAi(proReply(text, d), true); } else await aiTurn();
  } else if (d.crisis) {
    await fakeTyping(800);
    pushAi({ text: (isTarot ? '我們先把牌放在一旁。' : '') + '謝謝你願意告訴我，這一定很不好受。你的安全對我來說很重要。', q: '此刻的你，感覺怎麼樣？' });
    if (!chat.crisis) { chat.crisis = true; chat.offered = true; chat.msgs.push({ t: 'crisis' }); }
  } else if (d.pro) {
    await fakeTyping(800);
    pushAi({ text: (isTarot ? '聽起來，這已經不只是牌面上的事了。' : '') + '你描述的狀況已經影響到生活，這很值得被好好照顧。', q: '這樣的情形持續多久了？它通常怎麼影響你的一天？' });
    if (!chat.offered && !chat.crisis) { chat.offered = true; chat.msgs.push({ t: 'offer' }); }
  } else if (!chat.wrapped && chat.userTurns >= 3) {
    const L = qLens((chat.q || '') + ' ' + chat.msgs.filter((m) => m.t === 'me').map((m) => m.text).join(' '));
    if (viaChip) {
      await fakeTyping(900);
      const cz = casual(text, d, before, MIRRORS).text.replace(/[^。！]*？/g, '');
      const p = isTarot ? curCard() : null;
      pushAi({ text: cz + (p ? '回到你一開始問的事，' + p.name + '牌的建議是：' + p.text + '。' : '') + '這週可以先從下面這件小事開始。' });
    } else { chat.turn3 = true; await aiTurn(); chat.turn3 = false; }
    chat.wrapped = true; chat.msgs.push({ t: 'wrap', step: L.tip + '。', mapFirst: s.level !== '一般陪伴' });
  } else {
    if (viaChip) { await fakeTyping(900); pushAi(scriptedReply(text, d, before)); } else await aiTurn();
  }
  saveChat(); renderChatLog();
}
function lastQuestion() {
  const lastAi = chat.msgs.filter((m) => m.t === 'ai').slice(-1)[0] || {};
  if (lastAi.q != null && lastAi.q !== '') return lastAi.q;
  const txt = (lastAi.text || '').trim();
  const qs = txt.split(/(?<=[？?])/).filter((x) => /[？?]/.test(x));
  return qs.length ? qs[qs.length - 1].trim() : txt.slice(-40);
}
function renderChips() {
  const el = $('#chips'); if (!el) return;
  if (chat.ended || busy || typing || !chat.msgs.length) { el.innerHTML = ''; return; }
  const key = chat.mode === 'tarot' ? qTopic(chat.q) : 'other';
  const lastM = chat.msgs[chat.msgs.length - 1] || {};
  const lastQ = lastM.t === 'wrap' ? '' : lastQuestion();
  let list = suggestReplies(key, lastQ, chat.userTurns, chat.transferred, chat.wrapped);
  const said = chat.msgs.filter((m) => m.t === 'me').map((m) => m.text);
  if (!chat.transferred) {
    if (lastM.t === 'offer' && !lastM.dismissed) list = ['__transfer', '我想先繼續跟你聊'];
    else if (lastM.t === 'crisis') list = ['謝謝，我現在還好', '__human'];
    else if (lastM.t === 'wrap') list = ['我想再多聊一點', '__human', '__map', '__end'];
    else if (!chat.wrapped) {
      const base = list.filter((x) => x[0] !== '_' && x !== '那我該怎麼辦？');
      const S2 = { work: ['，工作的事加上家裡一直催，兩邊都好累', '，下班回家還要被爸媽念，工作家裡都沒辦法休息', '，工作忙到連跟朋友出去都提不起勁'], school: ['，報告一堆，跟朋友也越來越疏遠', '，回家還要面對爸媽問成績', '，考試加上打工上班，壓力很大'], love: ['，感情的事讓我上班也沒辦法專心', '，感情的事跟家人也不想講，只能自己悶著', '，感情的事讓我連考試都念不下去'], family: ['，家裡的事讓我考試也念不下去', '，家裡氣氛很差，工作也受影響', '，家裡的事也不太想跟朋友講'], people: ['，朋友的事加上報告壓力，有點撐不住', '，朋友的事讓我回家也不想跟家人說話', '，同學之間有距離，上班也跟同事處不來'], tired: ['，工作和家裡兩頭燒', '，報告和打工上班一直追著我', '，工作累到跟朋友出去也覺得很累'], future: ['，報告和家人的期待都壓著我', '，爸媽一直問我之後要做什麼，報告也做不完', '，看到朋友都有方向，家裡又一直問'], mood: ['，工作跟家裡的事都卡在一起', '，考試和家裡的事全疊在一起', '，跟朋友相處也覺得很累，工作也不順'], other: ['，工作跟家裡的事都卡在一起', '，考試和家裡的事全疊在一起', '，跟朋友相處也覺得很累，工作也不順'] };
      const S3 = ['，而且已經好幾個禮拜睡不著了', '，而且最近常常一個人一直哭', '，而且最近吃不下，也常常失眠'];
      const rot = (arr, cut) => { const k = chat.userTurns % arr.length; const r = arr.slice(k).concat(arr.slice(0, k)); return r.filter((x) => !said.some((t) => t.indexOf(x.slice(cut)) >= 0))[0] || r[0]; };
      const strip = (t) => (t || '').replace(/[。！？?!]$/, '');
      const b0 = base[0] || '說不太上來', b1 = base[1] || b0;
      list = ['__L1:' + b0, '__L2:' + strip(b1) + rot(S2[key] || S2.other, 1), '__L3:' + strip(b1) + rot(S3, 3)];
    }
  }
  const mk = (x) => {
    if (x.indexOf('__L') === 0) { const lv = x[3]; return { label: x.slice(5), tag: ['', '一般陪伴', '建議諮商', '轉介心理師'][+lv], cls: 'qchip qchip-l' + lv, send: x.slice(5) }; }
    if (x === '__human') return { label: '我想找真人心理師', tag: '轉介', cls: 'qchip qchip-demo', act: 'human' };
    if (x === '__transfer') return { label: '好，幫我轉接心理師', tag: '模擬', cls: 'qchip qchip-demo', act: 'transfer' };
    if (x === '__end') return { label: '先聊到這裡', cls: 'qchip', act: 'end' };
    if (x === '__map') return { label: '附近有免費諮商嗎？', tag: '地圖', cls: 'qchip qchip-demo', href: '#map' };
    return { label: x, cls: 'qchip', send: x };
  };
  const chips = list.map(mk);
  el.innerHTML = chips.map((c, i) => { const inner = (c.tag ? `<span class="qtag">${c.tag}</span>` : '') + esc(c.label); return c.href ? `<a class="${c.cls}" href="${c.href}">${inner}</a>` : `<button class="${c.cls}" type="button" data-chip="${i}">${inner}</button>`; }).join('');
  el.scrollLeft = 0;
  el.querySelectorAll('[data-chip]').forEach((b) => b.onclick = () => {
    const c = chips[+b.dataset.chip];
    if (c.act === 'end') return endChat();
    if (c.act === 'transfer') return transfer();
    if (c.act === 'human') { if (!chat.offered) { chat.offered = true; chat.msgs.push({ t: 'offer' }); saveChat(); renderChatLog(); } else transfer(); return; }
    if (busy || typing) return; el.innerHTML = ''; sendMsg(c.send, true);
  });
}
function endChat() {
  if (chat.ended || busy || typing) return;
  const c = chat.card != null ? DECK[chat.card] : null;
  const d = new Date();
  const wrap = chat.msgs.filter((m) => m.t === 'wrap').slice(-1)[0];
  const log = chat.msgs.filter((m) => m.t === 'me' || m.t === 'ai').map((m) => ({ w: m.t === 'me' ? 'me' : m.pro ? 'pro' : 'ai', x: m.text || '' }));
  chat.endRec = { date: (d.getMonth() + 1) + '/' + d.getDate(), title: chat.mode === 'tarot' && chat.q ? '「' + chat.q + '」' : '直接聊聊', card: c ? c.name + '・' + (chat.rev ? '逆位' : '正位') : '', turns: chat.userTurns,
    next: chat.transferred ? '和心理師約下一次聊聊' : wrap && wrap.step ? wrap.step : '想到什麼，隨時回來繼續聊', log };
  chat.ended = true; chat.msgs.push({ t: 'end' });
  if (chat.session) { chat.session.status = '已結束'; report(); }
  const em = account(); if (em) saveHist(em, chat.endRec);
  saveChat(); renderChatArea();
}
const DEMO_HIST = [
  { date: '12/14', title: '「最近工作好累，想休息」', card: '隱者・正位', turns: 3, next: '先把睡前的手機時間縮短，試試青壯世代 3 次免費諮商', log: [
    { w: 'ai', x: '你問的是「最近工作好累，想休息」。你抽到正位的隱者牌，代表獨處，意思是：你需要一點自己的時間，好好想一想。\n最近工作裡，哪個時刻讓你最想逃開？' },
    { w: 'me', x: '每天下班回家都只想躺著' },
    { w: 'ai', x: '聽起來你真的很累了。\n這種狀況大概持續多久了？' },
    { w: 'me', x: '大概一個月，睡前都一直滑手機睡不好' },
    { w: 'ai', x: '一直撐著，一定很耗力氣。也跟你一開始問的事有關：隱者牌的意思是你需要一點自己的時間。\n你希望事情變成什麼樣子？' },
    { w: 'me', x: '希望下班後能有自己的時間' },
    { w: 'ai', x: '希望下班後有自己的時間，這個想法很重要。回到你一開始問的事，隱者牌的建議是：你需要一點自己的時間，好好想一想。這週可以先從下面這件小事開始。' }] },
  { date: '12/09', title: '「我跟他還有可能嗎？」', card: '戀人・逆位', turns: 3, next: '把「我希望……」寫下來，而不是「他應該……」', log: [
    { w: 'ai', x: '你問的是「我跟他還有可能嗎？」。你抽到逆位的戀人牌，代表選擇與關係，意思是：在關係或選擇裡，有些話一直沒說出口。\n在這段關係裡，你最希望被對方理解的是什麼？' },
    { w: 'me', x: '希望他能好好跟我說清楚' },
    { w: 'ai', x: '感情裡的這些起伏，真的很耗心力。\n那時候你心裡最強烈的感受是什麼？' },
    { w: 'me', x: '很怕他就這樣走了' },
    { w: 'ai', x: '一直擔心著，真的很難受。\n身邊有人知道你這樣嗎？' },
    { w: 'me', x: '只有跟好朋友說過' },
    { w: 'ai', x: '有一個可以說的人很重要。回到你一開始問的事，戀人牌提醒你：有些話一直沒說出口。這週可以先從下面這件小事開始。' }] }];
function openHistory() {
  const em = account(); if (!em) { openLogin(); return; }
  const h = local.get(histKey(em), []);
  openSheet(`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><strong class="serif" style="font-size:18px;font-weight:500">我的對話紀錄</strong><button class="linkbtn" type="button" id="logout">登出</button></div>
    <span class="small">${esc(em)}</span>
    ${h.length ? h.map((r, i) => `<div class="hcard"><div style="display:flex;justify-content:space-between;gap:8px"><strong style="font-weight:500;font-size:14px">${esc(r.title)}</strong><span class="small">${esc(r.date)}</span></div>${r.card ? `<span class="ochip" style="align-self:flex-start">${esc(r.card)}</span>` : ''}<span class="small" style="line-height:1.7">聊了 ${r.turns || 0} 輪・下一小步：${esc(r.next || '')}</span><button class="logbtn" type="button" data-log="${i}">查看完整對話 ›</button></div>`).join('') : '<p class="small">還沒有紀錄，聊完按「結束對話」就會存在這裡。</p>'}`);
  $('#logout').onclick = () => { try { localStorage.removeItem('st_email'); } catch (e) {} closeSheet(); toast('已登出'); updateHeader(); if (route() === 'chat') renderChatArea(); };
  document.querySelectorAll('[data-log]').forEach((b) => b.onclick = () => openLog(h[+b.dataset.log]));
}
function openLog(r) {
  closeSheet();
  const lines = (r.log || []).map((l) => l.w === 'me' ? `<div class="logme">${esc(l.x)}</div>` : l.w === 'pro' ? `<div class="logpro"><span class="logwho">${THERAPIST.name} ${THERAPIST.title}</span>${esc(l.x)}</div>` : `<div class="logai">${esc(l.x)}</div>`).join('');
  const w = document.createElement('div'); w.className = 'msheet-wrap acct-sheet';
  w.innerHTML = `<button class="msheet-bg" type="button" aria-label="關閉"></button><div class="msheet logsheet" role="dialog" aria-modal="true" aria-label="過去的對話">
    <div class="loghead"><button class="linkbtn" type="button" id="logBack">‹ 紀錄列表</button><div style="flex:1;min-width:0;text-align:right"><strong style="display:block;font-size:14px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.title)}</strong><span class="small">${esc(r.date)}${r.card ? '・' + esc(r.card) : ''}</span></div></div>
    <div class="logbody">${lines || '<p class="small">這筆紀錄只存了摘要，沒有完整對話內容。</p>'}<div class="lognext">那次的下一小步：${esc(r.next || '')}</div></div></div>`;
  document.body.appendChild(w);
  w.querySelector('.msheet-bg').onclick = closeSheet;
  $('#logBack').onclick = () => { closeSheet(); openHistory(); };
}
function phoneOf(p) {
  const c = p.city || mp.city; const area = /臺北|新北|基隆/.test(c) ? '02' : /臺中|彰化|南投/.test(c) ? '04' : /高雄|屏東/.test(c) ? '07' : /臺南|嘉義/.test(c) ? '06' : '03';
  let h = 7; for (const ch of p.name) h = (h * 31 + ch.charCodeAt(0)) % 99991;
  const n = String(20000000 + (h * 7919) % 79999999); return area + '-' + n.slice(0, 4) + '-' + n.slice(4, 8);
}
function openCall(p) {
  document.querySelectorAll('.callbg').forEach((e) => e.remove());
  const w = document.createElement('div'); w.className = 'callbg';
  w.innerHTML = `<div class="callbox" role="alertdialog" aria-modal="true" aria-label="確認撥打電話"><div class="callinfo"><strong>${esc(phoneOf(p))}</strong><span>${esc(p.name)}</span><em>原型模擬・號碼為示意</em></div>
    <div class="callrow"><button class="callbtn" type="button" id="callNo">取消</button><button class="callbtn callbtn-go" type="button" id="callGo"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>撥打</button></div></div>`;
  document.body.appendChild(w);
  $('#callNo').onclick = () => w.remove();
  $('#callGo').onclick = () => { w.querySelector('.callbox').innerHTML = `<div class="callinfo" style="padding:22px 18px"><strong style="font-size:15px;font-weight:500">正在撥打 ${esc(p.name)}…</strong><span style="font-size:12px;color:#CDD3EC">原型模擬，不會真的撥出</span></div>`; setTimeout(() => w.remove(), 1800); };
}

// ============ 頁面：我想聊聊 ============
function pageChat() {
  const tab = (m, l) => `<button type="button" role="tab" class="${chat.mode === m ? 'on' : ''}" aria-selected="${chat.mode === m}" data-mode="${m}">${l}</button>`;
  app.className = '';
  app.innerHTML = `
  <section class="head"><span class="eyebrow chat-hero">CELESTIAL CONVERSATIONS</span><h1 class="chat-hero">我想聊聊</h1>
  <p class="chat-hero">先抽一張塔羅牌，從牌面聊起；也可以直接說說心情。引導者不會給你診斷，只會陪你慢慢把話說清楚。</p>
</section>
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
function toast(t) { const d = document.createElement('div'); d.className = 'sys'; d.style.cssText = 'position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:60;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.22);box-shadow:0 10px 30px rgba(30,34,56,.12)'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }

// 展示用快速回覆

function renderChatArea() {
  const hero = false;
  setTimeout(updateHeader, 0);
  (window.thinkTimers || []).forEach(clearTimeout); window.thinkTimers = [];
  document.querySelectorAll('.chat-hero').forEach((e) => { e.hidden = !hero; });
  document.documentElement.classList.remove('chatmode');
  const a = $('#chatArea'); if (!a) return;
  if (chat.mode === 'quiz' && !chat.quiz) {
    a.innerHTML = `<div class="panel stage"><h2 style="font-size:24px">還沒有測驗結果</h2><p class="muted">先做一份心理測驗，結果會帶進聊天室，引導者會從你的結果開始陪你聊。</p><a class="btn" href="#check">去做心理測驗</a></div>`; return;
  }
  const QL = () => `<p class="tq-line">「${esc(chat.q || '想看看最近的自己')}」</p>`;
  if (chat.mode === 'tarot' && chat.stage === 'ask') {
    a.innerHTML = `<div class="tstep">
      <div class="tvis"><div class="fan" aria-hidden="true"><div class="cb b1">✦</div><div class="cb b2">☾</div><div class="cb b3">✦</div></div></div>
      <p class="tcap">心裡有什麼想問的事？</p>
      <form class="qline" id="askForm" novalidate><label for="q" class="sr">你想問的事</label><input id="q" maxlength="60" autocomplete="off" placeholder="寫下你想問的事" value="${esc(chat.q)}"><button class="send-ic" type="submit" aria-label="送出"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
      <span id="qErr" class="qerr" role="alert" hidden>至少寫 3 個字喔</span>
      <div class="qchips">${['最近工作好累，要不要離職？', '我跟他還有可能嗎？', '我適合現在的科系嗎？'].map((t) => `<button class="qchip" type="button" data-sq="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
    a.querySelectorAll('[data-sq]').forEach((b) => b.onclick = () => { const qi2 = $('#q'); qi2.value = b.dataset.sq; $('#askForm').classList.remove('err'); $('#qErr').hidden = true; });
    updateHeader();
    const qi = $('#q'), qf = $('#askForm');
    qi.oninput = () => { qf.classList.remove('err'); $('#qErr').hidden = true; };
    qf.onsubmit = (e) => { e.preventDefault(); if (qi.value.trim().length < 3) { qf.classList.add('err'); $('#qErr').hidden = false; qi.focus(); return; } chat.q = qi.value.trim(); chat.stage = 'think'; chat.shuf = 0; saveChat(); renderChatArea(); };
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'think') {
    a.innerHTML = `<div class="tstep">${QL()}<div class="tvis thinkdeck" aria-hidden="true"><div class="cb" style="transform:rotate(-6deg)"></div><div class="cb" style="transform:rotate(4deg)"></div><div class="cb think-card"></div></div><p class="tcap">正在整理牌…</p></div>`;
    window.thinkTimers = [setTimeout(() => { if (chat.stage === 'think') { chat.stage = 'shuffle'; saveChat(); renderChatArea(); } }, 2600)];
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'shuffle') {
    a.innerHTML = `<div class="tstep">${QL()}
      <button class="tvis table" id="table" type="button" aria-label="點一下，把牌撥開">${Array.from({ length: 22 }, (_, k) => `<span class="cb sc" style="transform:translate(${((k % 5) - 2) * 0.6}px,${-k * 0.6}px) rotate(${((k * 7) % 9) - 4}deg)"></span>`).join('')}</button>
      <p class="tcap" id="shufHint">想著你的問題，點一下把牌撥開</p>
      <div class="tact"><button class="btn" id="toCut" type="button" hidden>洗好了，切牌</button></div></div>`;
    chat.shuf = 0;
    $('#table').onclick = () => {
      chat.shuf += 1; const n = chat.shuf; const rx = Math.min(140, 60 + n * 28), ry = Math.min(120, 50 + n * 24);
      a.querySelectorAll('.sc').forEach((c) => { c.style.transform = `translate(${Math.round((Math.random() * 2 - 1) * rx)}px,${Math.round((Math.random() * 2 - 1) * ry)}px) rotate(${Math.round(Math.random() * 120 - 60)}deg)`; });
      $('#shufHint').textContent = n < 2 ? '再撥幾下，讓牌散得均勻一點' : '感覺可以了，就收起來切牌';
      if (n >= 2) $('#toCut').hidden = false;
    };
    $('#toCut').onclick = () => { chat.stage = 'cut'; saveChat(); renderChatArea(); };
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'cut') {
    a.innerHTML = `<div class="tstep">${QL()}<div class="tvis" style="gap:14px">${['左', '中', '右'].map((x, k) => `<button class="pile" type="button" data-pile="${k}" aria-label="${x}邊這疊"></button>`).join('')}</div><p class="tcap">憑直覺，選一疊切開</p><div class="tact"></div></div>`;
    a.querySelectorAll('[data-pile]').forEach((b) => b.onclick = () => { chat.stage = 'draw'; saveChat(); renderChatArea(); });
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'draw') {
    const order = DECK.map((_, i) => i).sort(() => Math.random() - 0.5); const n = order.length;
    a.innerHTML = `<div class="tstep">${QL()}<div class="tvis">${order.map((ci, k) => { const ang = -28 + 56 * k / (n - 1), rad = ang * Math.PI / 180; return `<button class="fcard cb" type="button" data-c="${ci}" aria-label="第 ${k + 1} 張" style="transform:translate(${Math.round(Math.sin(rad) * 250)}px,${Math.round((1 - Math.cos(rad)) * 250)}px) rotate(${ang.toFixed(1)}deg)"></button>`; }).join('')}</div><p class="tcap">憑直覺，抽一張牌</p><div class="tact"></div></div>`;
    a.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { chat.card = +b.dataset.c; chat.rev = Math.random() < 0.3; chat.stage = 'reveal'; chat.flipped = false; saveChat(); renderChatArea(); });
    return;
  }
  if (chat.mode === 'tarot' && chat.stage === 'reveal') {
    const c = DECK[chat.card];
    a.innerHTML = `<div class="tstep">${QL()}
      <div class="tvis" style="flex-direction:column;gap:10px">${chat.flipped ? `${tface(c, chat.rev)}<span class="ochip">給你的指引・${chat.rev ? '逆位' : '正位'}</span>` : `<span class="tcap" style="margin:0">給你的指引</span><button class="cb slotb" id="flip" type="button" aria-label="翻開牌"></button>`}</div>
      <div class="tact">${chat.flipped ? '<button class="btn" id="toChat" type="button">進入聊天室看解讀</button>' : '<button class="btn-l" id="flip2" type="button">翻開牌</button>'}</div></div>`;
    const fl = () => { chat.flipped = true; saveChat(); renderChatArea(); };
    if (!chat.flipped) { $('#flip').onclick = fl; $('#flip2').onclick = fl; return; }
    $('#toChat').onclick = () => {
      chat.stage = 'chat';
      chat.session = newSession('塔羅破冰', c.name + (chat.rev ? '（逆位）' : '') + (chat.q ? '・' + chat.q.slice(0, 20) : ''));
      chat.msgs.push({ t: 'reading' });

      const dq = detect(chat.q || '');
      const s = chat.session;
      s.keywords = [...new Set(s.keywords.concat(dq.words))]; s.topics = [...new Set(s.topics.concat(dq.topics))];
      if (dq.crisis) s.level = '危機'; else if (dq.pro) s.level = '轉介心理師';
      if (dq.crisis) { chat.crisis = true; chat.offered = true; s.excerpt = (chat.q || '').slice(0, 40); }
      saveChat(); report(); renderChatArea();
      busy = true; renderChatLog();
      setTimeout(() => { busy = false; pushAi(firstReading()); if (dq.crisis) { chat.msgs.push({ t: 'crisis' }); } else if (dq.pro && !chat.offered) { chat.offered = true; chat.msgs.push({ t: 'offer' }); } saveChat(); renderChatLog(); }, 1100);
    };
    return;
  }
  // 聊天室
  let top = '';
  if (false) {
    top = `<div class="row" style="justify-content:space-between;align-items:center"><span class="small">這次的牌・${esc(DECK[chat.card].name)}（${chat.rev ? '逆位' : '正位'}）</span><button class="btn-l" type="button" id="redraw">重新占卜</button></div>`;
  }
  if (chat.mode === 'quiz' && chat.quiz) top = `<div class="panel" style="padding:18px 22px"><span class="small">帶著測驗結果</span><div class="serif" style="font-weight:500">${esc(chat.quiz.scale)}・${esc(chat.quiz.level)}（${esc(chat.quiz.score)}）</div></div>`;
  a.innerHTML = `${top}<div class="chatbox" id="log" aria-live="polite"></div>
    <div class="dock"><div class="qchips qchips-chat" id="chips"></div>
    <form class="ask composer" id="sendForm" ${chat.ended ? 'hidden' : ''}><label for="msg" hidden>輸入你想說的話</label><input id="msg" autocomplete="off" placeholder="想到什麼就寫什麼，一個詞也可以…"><button class="send-ic" type="submit" id="sendBtn" aria-label="送出"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form></div>
    <p class="chat-note">AI 引導者不是心理師・有立即危險請撥 1925 或 119</p>`;
  const rd = $('#redraw'); if (rd) rd.onclick = () => { if (chat.msgs.length > 2 && !confirmSwitch()) return; resetChat('tarot'); pageChat(); };
  document.documentElement.classList.add('chatmode'); fitChat();
  $('#sendForm').onsubmit = (e) => { e.preventDefault(); const t = $('#msg').value.trim(); if (!t || busy || typing || chat.ended) return; $('#msg').value = ''; sendMsg(t); };
  renderChatLog();
}
function renderChatLog() {
  const log = $('#log'); if (!log) return;
  const links = (first) => (first ? [['找附近資源', '#map'], ['看看解惑泡泡', '#qa']] : [['看看解惑泡泡', '#qa'], ['找附近資源', '#map']]).map(([l, h]) => `<a class="btn-l" href="${h}">${l}</a>`).join('');
  log.innerHTML = chat.msgs.map((m, i) => {
    if (m.t === 'me') return `<div class="msg me">${esc(m.text)}</div>`;
    if (m.t === 'ai' && m.pro) return `<div class="pro-wrap"><span class="pro-name"><i>${THERAPIST.name[0]}</i>${THERAPIST.name}・${THERAPIST.title}<em>模擬</em></span><div class="msg ai pro${m.live ? ' live' : ''}">${esc(m.text)}</div></div>`;
    if (m.t === 'ai') return `<div class="msg ai${m.live ? ' live' : ''}">${esc(m.text)}</div>`;
    if (m.t === 'reading') { const c = DECK[chat.card]; if (!c) return ''; const mean = chat.rev ? c.rev : c.up;
      return `<div class="reading"><div style="display:flex;flex-direction:column;align-items:center;gap:6px">${tface(c, chat.rev, true)}<span class="small">${chat.rev ? '逆位' : '正位'}</span></div>
      <div style="flex:1 1 260px;display:flex;flex-direction:column;gap:8px"><span class="eyebrow">YOUR READING</span><span class="small">關於「${esc(chat.q || '想看看最近的自己')}」・單張指引</span><strong style="font-weight:500">給你的指引・${esc(c.name)}（${chat.rev ? '逆位' : '正位'}）・${esc(c.kw)}</strong><p class="muted">${esc(mean)}</p><p class="small" style="margin:0">牌只是參考，最後怎麼決定還是看你自己。</p></div></div>`; }
    if (m.t === 'sys') return `<div class="sys" role="status">${esc(m.text)}</div>`;
    if (m.t === 'crisis') return `<div class="ccard" role="alert"><strong>你現在不用一個人撐著</strong><p>有受過訓練的心理師可以馬上用文字陪你，不用開口，剛剛說過的話也不用再重講一次。</p>
      ${chat.transferred ? '<p class="sys" style="align-self:stretch">已為你轉給心理師，他會在這段對話裡陪你。</p>' : '<button class="btn" type="button" data-act="transfer">現在跟真人心理師聊</button>'}
      <div class="row"><a class="btn-l" href="tel:1925">撥打 1925 安心專線（24 小時）</a><a class="btn-l" href="#map" data-act="crisismap">附近的免費心衛中心</a></div></div>`;
    if (m.t === 'offer') return chat.transferred || m.dismissed ? '' : `<div class="ccard"><strong>要不要讓專業心理師陪你聊？</strong><p>你提到的狀況，很值得由受過訓練的心理師一起陪你看。轉過去一樣是文字對談，剛剛說過的話${chat.card != null ? '和抽到的牌' : ''}都會一起帶過去。</p>
      <div class="row"><button class="btn" type="button" data-act="transfer">好，轉給心理師</button><button class="btn-l" type="button" data-act="dismiss" data-i="${i}">先繼續聊</button></div></div>`;
    if (m.t === 'end') { const r = chat.endRec || {}; const em = account();
      return `<div class="endcard"><span class="eyebrow">TODAY</span><strong class="serif" style="font-size:16px;font-weight:500">謝謝你今天願意說這麼多</strong>
      <div class="small" style="line-height:1.75">聊了 ${r.turns || 0} 輪${r.card ? '・' + esc(r.card) : ''}<br>下一小步：${esc(r.next || '')}</div>
      ${em ? `<p class="sys" style="margin:0;align-self:stretch">已存到 ${esc(em)} 的對話紀錄</p>` : '<button class="dashbtn" type="button" data-act="login">想留著這段？登入 Email 存起來</button>'}
      <div class="row2"><a class="btn" href="#map">找附近資源</a><button class="btn-l" type="button" data-act="restart">重新開始</button></div></div>`; }
    if (m.t === 'wrap') return `<div class="ccard soft stepcard">${m.step ? `<div class="stepbox"><span>這週可以試試的一小步</span><p>${esc(m.step)}</p></div>` : ''}<p class="steplead">想繼續聊也可以，或者看看這些：</p><div class="row">${links(m.mapFirst)}</div></div>`;
    return '';
  }).join('') + (busy ? '<div class="msg ai" aria-label="引導者正在輸入"><span class="dots"><span></span><span></span><span></span></span></div>' : '');
  log.querySelectorAll('[data-act=transfer]').forEach((b) => b.onclick = transfer);
  renderChips(); updateHeader();
  log.querySelectorAll('[data-act=end]').forEach((b) => b.onclick = endChat);
  log.querySelectorAll('[data-act=login]').forEach((b) => b.onclick = openLogin);
  log.querySelectorAll('[data-act=restart]').forEach((b) => b.onclick = () => { resetChat('tarot'); pageChat(); });
  log.querySelectorAll('[data-act=dismiss]').forEach((b) => b.onclick = () => { chat.msgs[+b.dataset.i].dismissed = true; saveChat(); renderChatLog(); });
  log.querySelectorAll('[data-act=crisismap]').forEach((b) => b.onclick = () => store.set('st_map_free', 1));
  const sb = $('#sendBtn'); if (sb) sb.disabled = busy || typing;
  scrollToEnd(true);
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
    <button type="button" class="hero-card" data-sc="0"><svg width="150" height="130" viewBox="0 0 150 130" fill="none" aria-hidden="true"><circle cx="75" cy="68" r="52" fill="#F1EEF7"></circle><rect x="66" y="22" width="18" height="70" rx="9" fill="#fff" stroke="#4F6B7C" stroke-width="2.4"></rect><circle cx="75" cy="98" r="14" fill="#E2EAF1" stroke="#4F6B7C" stroke-width="2.4"></circle><rect x="71" y="52" width="8" height="40" rx="4" fill="#9FB6C6"></rect><path d="M90 36h6M90 48h6M90 60h6M90 72h6" stroke="#4F6B7C" stroke-width="2" stroke-linecap="round" opacity=".5"></path><path d="M38 40a10 10 0 1 0 12 12 8 8 0 0 1-12-12z" fill="#E2EAF1"></path><circle cx="114" cy="34" r="3" fill="#9FB6C6"></circle><circle cx="122" cy="90" r="2.4" fill="#6FB09A"></circle><circle cx="30" cy="92" r="2" fill="#9FB6C6"></circle></svg><span style="flex:1 1 220px;display:flex;flex-direction:column;gap:6px"><span class="small" style="color:#BFE6EC;font-weight:500">第一次來，從這裡開始</span><strong style="font-weight:500;font-size:22px">心情溫度計</strong><span class="small">6 題・1 分鐘・BSRS-5</span></span><span class="go">開始</span></button>
    <section aria-label="其他測驗" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px">${['gad', 'who5', 'cbi', 'rses'].map((id) => { const k = SCALES.findIndex((x) => x.id === id); const s = SCALES[k];
      return `<button type="button" class="tcard" data-sc="${k}">${ILL[id]}<strong style="font-weight:500;font-size:17px">${s.short}</strong><span style="font-size:14px;line-height:1.6;color:#C9D0EC">${s.ask}</span><span class="small" style="margin-top:auto">${s.items.length} 題・${s.mins} 分鐘</span></button>`; }).join('')}</section>
    <details class="about"><summary>什麼是簡式測驗？</summary><p class="muted" style="margin-top:10px;font-size:14px;line-height:1.85">這裡都是學術上常用的正式篩檢量表，題目少、幾分鐘就能做完，幫你看見最近大概的狀態。結果只是自我覺察的參考，不是診斷；作答紀錄只存在你的瀏覽器裡。</p></details></div>`;
    app.querySelectorAll('[data-sc]').forEach((b) => b.onclick = () => { Object.assign(ck, { view: 'quiz', sid: +b.dataset.sc, qi: 0, ans: [] }); pageCheck(); });
    return;
  }
  const sc = SCALES[ck.sid];
  if (ck.view === 'quiz') {
    const n = sc.items.length;
    app.innerHTML = `<section style="max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:18px"><button class="btn-l" style="align-self:flex-start;border:none;background:none;padding:0" type="button" id="back">← 回到測驗清單</button>
    <div class="panel" style="background:rgba(36,41,96,0.9);display:flex;flex-direction:column;gap:22px"><div><div style="display:flex;justify-content:space-between" class="small"><span>${sc.short}</span><span>${ck.qi + 1} / ${n}</span></div><div class="bar" style="height:4px;margin-top:8px"><span style="width:${Math.round((ck.qi + 1) / n * 100)}%;background:#9FB6C6"></span></div></div>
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
  app.innerHTML = `<section style="max-width:680px;margin:0 auto"><div class="panel" style="background:rgba(36,41,96,0.9);display:flex;flex-direction:column;gap:16px;box-shadow:0 30px 70px rgba(30,34,56,.07)">
    <span class="small">${sc.short}・${sc.sub}</span><div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:14px"><strong class="serif" style="font-size:30px">${band.level}</strong><span style="font-family:Quicksand,sans-serif;font-size:26px;color:#C9D0EC">${score} / ${sc.max}</span></div>
    <div class="bar"><span style="width:${pct}%;background:${col}"></span></div>
    <div style="border-top:1px solid rgba(255,255,255,0.22);padding-top:20px;display:flex;flex-direction:column;gap:10px"><span class="small" style="color:#BFE6EC;font-weight:500">建議的下一步</span><strong class="serif" style="font-size:20px">${recs.title}</strong><p class="muted" style="font-size:14px;line-height:1.85">${recs.body}</p>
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
function placesFor(city) {
  const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = (seed) => { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; };
  const PRE = ['晨光', '微光', '棲木', '霧白', '暖窩', '小森', '月見', '拾光', '星語', '慢慢', '青嵐', '安然', '心橋', '綠蔭', '柚子', '山嵐', '海波', '木棉', '小晴', '覓光', '初芽', '雲朵', '聽風', '藍鯨', '靜好', '向日', '鹿角', '好日', '回聲', '暖陽', '葉隙', '柔光', '燈塔', '小船', '松果', '月河'];
  const SUF_F = ['心理諮商所', '心理治療所', '心理諮商中心'], SUF_P = ['心理諮商所', '心理治療所', '身心診所附設諮商室', '心理工作室'];
  const SUR = ['林', '陳', '張', '吳', '黃', '許', '王', '李', '劉', '蔡', '楊', '鄭', '謝', '郭', '周', '徐'];
  const TAGS = ['#情緒調適 #職場壓力', '#失眠 #焦慮', '#關係議題 #自我價值', '#高敏感 #人際界線', '#伴侶諮商 #失落', '#職涯 #倦怠', '#家庭關係 #溝通', '#學業壓力 #拖延', '#創傷 #安全感', '#自我探索 #情緒覺察'];
  const STY = ['說話很慢、很穩，會先讓你把話說完。', '擅長用具體的小練習，陪你找回生活節奏。', '溫柔但會輕輕挑戰你習慣的想法。', '很重視你的步調，不會勉強你談不想談的事。', '像朋友一樣自然，會分享具體的觀察。', '務實、有條理，適合想把問題拆小的人。', '很會傾聽，常常幫你把模糊的感覺說清楚。'];
  const FEE_F = ['青壯世代心理健康支持方案特約機構：15–45 歲前 3 次免費；之後每次約 NT$1,800–2,200。', '政府補助特約，符合資格可使用 3 次免費諮商；另有學生優惠方案。', '特約機構，3 次免費諮商名額有限，建議先電話詢問。'];
  const FEE_P = ['自費諮商，每次 50 分鐘 NT$2,000–2,500；初談 NT$1,500。', '自費諮商，每次 NT$1,800–2,400；可線上視訊。', '自費諮商，每次 NT$1,600–2,200；平日晚上與週末有時段。'];
  const out = city === '臺北市' ? PLACES.map((p) => ({ ...p, city })) : [];
  const used = new Set(out.map((p) => p.name));
  (TW[city] || []).forEach((d) => {
    const r = rnd(hash(city + d)); const n = 2 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) {
      const free = k === 0 || r() < 0.4; const suf = free ? SUF_F : SUF_P;
      let name = '';
      for (let t = 0; t < 8 && (!name || used.has(name)); t++) name = PRE[Math.floor(r() * PRE.length)] + suf[Math.floor(r() * suf.length)];
      if (used.has(name)) name = d.replace(/[區市鎮鄉]$/, '') + name;
      used.add(name);
      const ang = r() * Math.PI * 2; const dk = Math.round((0.4 + r() * 6.5) * 10) / 10; const rad = 10 + (dk / 6.9) * 36;
      const nt = r() < 0.5 ? 1 : 2; const team = [];
      for (let j = 0; j < nt; j++) { const sur = SUR[Math.floor(r() * SUR.length)]; team.push([sur + '○○', r() < 0.7 ? '諮商心理師' : '臨床心理師', TAGS[Math.floor(r() * TAGS.length)], STY[Math.floor(r() * STY.length)]]); }
      out.push({ name, district: d, city, kind: free ? 'free' : 'paid', dist: dk, x: Math.round(50 + Math.cos(ang) * rad), y: Math.round(55 + Math.sin(ang) * rad * 0.85), fee: (free ? FEE_F : FEE_P)[Math.floor(r() * 3)], team, demo: true });
    }
  });
  return out;
}
const dotCss = (kind, sz, on) => kind === 'free' ? `width:${sz}px;height:${sz}px;border-radius:50%;background:#F2C27B;box-shadow:0 0 0 ${on ? 9 : 4}px rgba(242,194,123,.22),0 0 14px rgba(242,194,123,.55)` : `box-sizing:border-box;width:${sz}px;height:${sz}px;border-radius:50%;background:rgba(195,178,245,.12);border:2.5px solid #C3B2F5;box-shadow:0 0 0 ${on ? 9 : 4}px rgba(195,178,245,.16)`;
const mp = { city: '臺北市', district: '全部', type: 'all', sel: 0, locating: false, located: false };
function pageMap() {
  app.className = 'wide';
  if (store.get('st_map_free', 0)) { mp.type = 'free'; store.set('st_map_free', 0); }
  const PL = placesFor(mp.city);
  const list = PL.map((p, i) => ({ ...p, i })).filter((p) => (mp.type === 'all' || p.kind === mp.type) && (mp.district === '全部' || p.district === mp.district)).sort((a, b) => a.dist - b.dist).slice(0, mp.district === '全部' ? 10 : 99);
  if (!list.some((p) => p.i === mp.sel) && list.length) mp.sel = list[0].i;
  const sel = PL[mp.sel];
  const opt = (arr, v) => arr.map((x) => `<option value="${esc(x[0])}" ${x[0] === v ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
  const col = (k) => k === 'free' ? '#6FB09A' : '#9FB6C6';
  const typeLabel = (k) => k === 'free' ? '免費／政府補助特約' : '自費諮商所';
  const badge = (k) => k === 'free' ? 'color:#F6D9A6;background:rgba(242,194,123,0.16)' : 'color:#D6CBFA;background:rgba(195,178,245,0.16)';
  const ring = (d, b) => `<div aria-hidden="true" style="position:absolute;left:50%;top:55%;width:${d}px;height:${d}px;margin:-${d / 2}px 0 0 -${d / 2}px;border-radius:50%;border:${b}"></div>`;
  app.innerHTML = `<section style="display:flex;flex-direction:column;gap:10px;margin-bottom:24px"><span class="eyebrow">FIND YOUR LIGHT</span><h1 style="font-size:26px;font-weight:500">離你不遠的安心角落</h1><p class="muted" style="max-width:560px;line-height:1.9">看看收費、補助和心理師的風格，也讀讀去過的人怎麼說。準備好了再預約就好。</p></section>
  <div class="mfilter">
    <label class="mf"><span>縣市</span><select class="sel" id="city">${opt(Object.keys(TW).map((c) => [c, c]), mp.city)}</select></label>
    <label class="mf"><span>行政區</span><select class="sel" id="dist">${opt([['全部', '全部行政區'], ...(TW[mp.city] || []).map((d) => [d, d])], mp.district)}</select></label>
    <label class="mf"><span>類型</span><select class="sel" id="type">${opt([['all', '全部機構'], ['free', '免費／政府補助特約'], ['paid', '自費諮商所']], mp.type)}</select></label>
    <button type="button" id="locate" style="justify-content:center;display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 12px;border-radius:999px;border:1px solid rgba(107,158,138,.6);background:rgba(150,220,195,0.16);color:#BEEBD9;font:500 14px 'Noto Sans TC',sans-serif;cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/></svg>${mp.locating ? '定位中…' : mp.located ? '重新定位' : '定位我附近'}</button></div>
  ${mp.located ? '<p role="status" style="margin:8px 0 0 4px;font-size:13px;color:#BEEBD9">已定位在你附近（測試版示意位置），清單依距離由近到遠排列，最近的免費機構已幫你選好。</p>' : ''}
  <div style="display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start;margin-top:20px">
    <div style="flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px">
      <div role="img" aria-label="機構分布星軌圖" style="position:relative;height:340px;border-radius:28px;overflow:hidden;background:radial-gradient(circle at 50% 55%,rgba(255,255,255,0.06) 0%,rgba(36,41,96,0.9) 55%,#2A2E6A 100%);border:1px solid rgba(255,255,255,0.22)">
        ${ring(140, '1px dashed rgba(159,182,198,.5)')}${ring(300, '1px solid rgba(159,182,198,.28)')}${ring(480, '1px solid rgba(107,158,138,.2)')}
        <div aria-hidden="true" style="position:absolute;left:50%;top:55%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#BFE6EC;box-shadow:0 0 0 8px rgba(6,8,28,0.22)"></div>
        <span style="position:absolute;left:calc(50% + 16px);top:calc(55% + 8px);font-size:12px;color:#C9D0EC">你在這裡</span>
        ${list.map((p) => { const on = p.i === mp.sel; return `<button class="pin" type="button" data-p="${p.i}" style="left:${p.x}%;top:${p.y}%" aria-label="${esc(p.name)}"><span style="${dotCss(p.kind, on ? 18 : 12, on)}"></span></button>`; }).join('')}
        <div style="position:absolute;left:20px;bottom:16px;display:flex;gap:16px;font-size:12px;color:#C9D0EC"><span style="display:flex;align-items:center;gap:6px"><span style="width:11px;height:11px;border-radius:50%;background:#F2C27B;box-shadow:0 0 8px rgba(242,194,123,.6)"></span>免費／補助特約</span><span style="display:flex;align-items:center;gap:6px"><span style="box-sizing:border-box;width:11px;height:11px;border-radius:50%;border:2px solid #C3B2F5"></span>自費諮商所</span></div>
      </div>
      ${list.length ? list.map((p) => `<button class="prow ${p.i === mp.sel ? 'on' : ''}" type="button" data-p="${p.i}"><span style="flex:none;${dotCss(p.kind, 12, false).replace(/box-shadow:[^;]*$/, '')}"></span><span style="flex:1;display:flex;flex-direction:column;gap:4px"><strong style="font-size:15px;font-weight:500">${esc(p.name)}</strong><span class="small">${esc(p.district)}・${typeLabel(p.kind)}</span></span><span style="font:500 22px Quicksand,sans-serif;white-space:nowrap">${p.dist} km</span></button>`).join('')
        : `<p style="margin:0;padding:22px 24px;border-radius:20px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.22);font-size:14px;line-height:1.8;color:#C9D0EC">${false ? '' : '這個條件下目前沒有機構，試試其他行政區或機構類型。'}</p>`}
    </div>
    
  </div>`;
  document.querySelectorAll('.msheet-wrap').forEach((e) => e.remove());
  const sheetHtml = sel && list.length && mp.sheet ? `<div class="msheet-wrap"><button class="msheet-bg" type="button" data-close-sheet aria-label="關閉機構資訊"></button><aside class="msheet" role="dialog" aria-modal="true" aria-label="機構詳細資訊"><div class="msheet-top"><span aria-hidden="true"></span><button class="x" type="button" data-close-sheet aria-label="關閉">×</button></div>
      <div style="display:flex;flex-direction:column;gap:8px"><span class="badge" style="align-self:flex-start;${badge(sel.kind)}">${typeLabel(sel.kind)}</span><h2 style="font-size:20px;font-weight:500">${esc(sel.name)}</h2><p class="small" style="margin:0">臺北市${esc(sel.district)}・距離 ${sel.dist} km</p></div>
      <div style="display:flex;flex-direction:column;gap:8px"><h3 style="font-size:13px;font-weight:500;color:#BFE6EC">收費與補助</h3><p style="margin:0;font-size:14px;line-height:1.8;color:#EEF1FB">${esc(sel.fee)}</p></div>
      <div style="display:flex;flex-direction:column;gap:12px"><h3 style="font-size:13px;font-weight:500;color:#BFE6EC">駐診心理師</h3>
        ${sel.team.map((m) => `<div style="display:flex;gap:14px;align-items:flex-start"><span aria-hidden="true" style="flex:none;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-weight:500;color:#BFE6EC">${esc(m[0].slice(0, 1))}</span><div style="display:flex;flex-direction:column;gap:6px"><strong style="font-size:14px;font-weight:500">${esc(m[0])}<span style="font-weight:400;color:#CDD3EC">・${esc(m[1])}</span></strong><span style="font-size:12px;color:#BEEBD9">${esc(m[2])}</span><span style="font-size:13px;line-height:1.7;color:#C9D0EC">${esc(m[3])}</span></div></div>`).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:12px;padding-top:18px;border-top:1px solid rgba(255,255,255,0.22)"><h3 style="font-size:13px;font-weight:500;color:#BFE6EC">來訪者的真實感受</h3>
        <div class="row" style="gap:6px"><span class="badge" style="background:rgba(191,230,236,.12);color:#BFE6EC;font-weight:400">#不會被批判・42</span><span class="badge" style="background:rgba(150,220,195,0.16);color:#BEEBD9;font-weight:400">#環境讓人放鬆・35</span><span class="badge" style="background:rgba(191,230,236,0.07);color:#EEF1FB;font-weight:400">#預約流程簡單・28</span></div>
        <blockquote style="margin:0;padding:14px 16px;border-radius:16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.22);font-size:13px;line-height:1.8;color:#EEF1FB">「第一次去很緊張，櫃台給了我一杯熱茶，心理師也沒有催我說話。」<span style="display:block;margin-top:6px;font-size:11px;color:#CDD3EC">匿名・示意評價</span></blockquote></div>
      <div style="display:flex;gap:10px"><a class="btn-l" style="flex:1;min-height:48px;white-space:nowrap" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((sel.city || mp.city) + sel.district + ' ' + sel.name)}" target="_blank" rel="noopener">開啟 Google 地圖</a><button class="btn" style="flex:1" type="button" data-call>致電預約</button></div>
    </aside></div>` : '';
  if (sheetHtml) { const w = document.createElement('div'); w.innerHTML = sheetHtml; document.body.appendChild(w.firstElementChild); }
  $('#city').onchange = (e) => { mp.city = e.target.value; mp.district = '全部'; pageMap(); };
  $('#locate').onclick = () => { if (mp.locating) return; mp.locating = true; mp.located = false; pageMap(); setTimeout(() => { const near = PL.map((p, i) => ({ ...p, i })).sort((a, b) => a.dist - b.dist).find((p) => p.kind === 'free'); Object.assign(mp, { locating: false, located: true, district: '全部', type: 'all', sel: near ? near.i : 0, sheet: true }); if (route() === 'map') pageMap(); }, 900); };
  $('#dist').onchange = (e) => { mp.district = e.target.value; pageMap(); };
  $('#type').onchange = (e) => { mp.type = e.target.value; pageMap(); };
  app.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { mp.sel = +b.dataset.p; mp.sheet = true; pageMap(); });
  document.querySelectorAll('[data-close-sheet]').forEach((b) => b.onclick = () => { mp.sheet = false; pageMap(); });
  document.querySelectorAll('[data-call]').forEach((b) => b.onclick = () => openCall(sel));
}

// ============ 頁面：解惑泡泡 ============
const QA = [
  { short: '好像\n沒那麼嚴重…', q: '我好像沒那麼嚴重，去諮商會不會浪費資源？', a: '不用等到撐不住才去喔。覺得卡卡的、想把事情理清楚，就很適合找人聊。越早聊，通常越輕鬆。', cta: '先跟 AI 聊聊看', href: '#chat', x: 62, y: 176, d: 104 },
  { short: '會留\n紀錄嗎', q: '去諮商會不會留下紀錄？', a: '去諮商所、或用青壯世代方案都不走健保，不會出現在就醫紀錄。心理師的紀錄也依法保密。', cta: '找附近的諮商所', href: '#map', x: 89, y: 303, d: 90 },
  { short: '諮商\n好貴吧', q: '諮商很貴吧？', a: '有免費的！縣市心衛中心、學校諮商中心都可以，15–45 歲還有 3 次免費諮商。自費一次大約 1,600–3,000 元。', cta: '找免費資源', href: '#map', x: 155, y: 25, d: 96, free: true },
  { short: '哭了\n會丟臉嗎', q: '在諮商室哭出來會不會很丟臉？', a: '完全不會。諮商室裡的衛生紙就是為了這個準備的，哭也是一種整理。', cta: '先跟 AI 聊聊看', href: '#chat', x: 246, y: 373, d: 84 },
  { short: '去諮商\n＝有病？', q: '去諮商是不是代表我「有病」？', a: '不是啦。諮商比較像心理的保養。心理師不會幫你貼標籤，大部分時間是陪你把想法整理好。', cta: '先跟 AI 聊聊看', href: '#chat', x: 269, y: 232, d: 100 },
  { short: '一次\n聊多久', q: '一次諮商大概多久？', a: '一次通常 50 分鐘左右。多久去一次可以跟心理師討論，常見是每週或每兩週一次。', cta: '找附近的諮商所', href: '#map', x: 274, y: 16, d: 88 },
  { short: '家人會\n知道嗎', q: '心理師會告訴我的家人或公司嗎？', a: '不會主動告訴任何人，《心理師法》有規定要保密。只有生命安全有危險才會例外，第一次見面就會先講清楚。', cta: '找附近的諮商所', href: '#map', x: 337, y: 99, d: 92 },
  { short: '說不\n出口', q: '我很怕說不出口怎麼辦？', a: '可以先把想說的寫在手機裡，到時候直接念或拿給心理師看，這樣也完全可以。', cta: '先跟 AI 練習說說看', href: '#chat', x: 424, y: 330, d: 80 },
  { short: '免費\n怎麼申請', q: '3 次免費諮商要怎麼申請？', a: '不用轉介單，也不用證明自己多慘。直接打給特約機構預約，帶健保卡就好。', cta: '找特約機構', href: '#map', x: 492, y: 242, d: 98, free: true },
  { short: '心理師\n和醫生？', q: '心理師跟精神科醫師差在哪？', a: '心理師主要用談話陪你整理；精神科醫師可以診斷、開藥。如果睡不好或低落很久，兩個都可以找。', cta: '找附近的資源', href: '#map', x: 544, y: 114, d: 86 },
  { short: '第一次\n要說什麼', q: '第一次去要說什麼？', a: '不用準備台詞。直接說「我不知道從哪開始」也完全 OK，心理師會帶著你慢慢聊。', cta: '先跟 AI 練習說說看', href: '#chat', x: 646, y: 269, d: 94 },
  { short: '要去\n幾次', q: '要去幾次才會有用？', a: '每個人不一樣，有人幾次就輕鬆很多，有人需要久一點。隨時都可以跟心理師聊聊進度。', cta: '找附近的諮商所', href: '#map', x: 647, y: 97, d: 82 },
  { short: '學校\n能找誰', q: '在學校可以找誰聊？', a: '學校的諮商中心（學生輔導中心）是免費的，很多都可以線上預約，不用怕被同學看到。', cta: '找附近的資源', href: '#map', x: 756, y: 158, d: 90 },
  { short: '不合\n能換人嗎', q: '跟心理師不合，可以換人嗎？', a: '可以換人！合不合真的很重要。跟心理師或櫃台說一聲就好，這很常見，不會失禮。', cta: '找附近的諮商所', href: '#map', x: 837, y: 329, d: 84 },
  { short: '不想見面\n可以嗎', q: '不想見面，可以線上諮商嗎？', a: '可以，有些合格的機構提供視訊諮商，在家裡就能進行，預約時問一下就好。', cta: '找附近的諮商所', href: '#map', x: 876, y: 108, d: 96 }
];
const QDOTS = [[743,59,14],[697,11,10],[781,86,14],[190,233,18],[8,398,10],[576,443,26],[214,186,8],[974,103,8],[17,282,12],[212,296,8],[558,386,26],[805,119,10],[162,292,10],[198,430,18],[240,324,12],[417,415,12],[948,62,22],[80,101,18],[738,37,10],[440,33,14],[98,69,10],[959,302,14],[510,425,22],[42,14,18],[689,441,12],[592,40,8]];
function pageQA() {
  app.className = '';
  app.innerHTML = `<section class="qa-top"><span class="eyebrow">GENTLE ANSWERS</span><p class="qa-lead">不敢去諮商的那些擔心，<br>點一顆泡泡看看</p></section>
  <div class="qfield" id="qfield" aria-label="解惑泡泡，左右滑動探索"><div class="qcanvas">
    ${QDOTS.map((d, i) => `<span class="qdot" style="left:${d[0]}px;top:${d[1]}px;width:${d[2]}px;height:${d[2]}px;animation-delay:-${i * 0.9}s"></span>`).join('')}
    ${QA.map((x, i) => `<button class="qb" type="button" data-q="${i}" style="left:${x.x}px;top:${x.y}px;width:${x.d}px;height:${x.d}px;animation-delay:-${(i * 1.3).toFixed(1)}s"><span class="qb-t">${esc(x.short)}</span></button>`).join('')}
  </div></div>
  <div class="qnav" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
  <p class="qhint" id="qhint">左右滑動，探索更多泡泡</p>
  <p class="small" style="text-align:center;margin:6px 0 0;font-size:11px">內容整理自衛福部與心理師公會公開資訊，實際以各機構說明為準。</p>`;
  app.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => openQA(+b.dataset.q));
  const f = $('#qfield');
  f.onscroll = () => { const k = Math.max(0, Math.min(2, Math.round(f.scrollLeft / Math.max(1, (f.scrollWidth - f.clientWidth) / 2)))); app.querySelectorAll('.qnav i').forEach((e, j) => e.classList.toggle('on', j === k)); $('#qhint').textContent = k === 0 ? '左右滑動，探索更多泡泡' : k === 2 ? '都看完了，點任何一顆泡泡看回答' : '繼續滑，探索其他擔心'; };
}
function openQA(i) {
  document.querySelectorAll('.msheet-wrap').forEach((e) => e.remove());
  const x = QA[i];
  const w = document.createElement('div'); w.className = 'msheet-wrap';
  w.innerHTML = `<button class="msheet-bg" type="button" aria-label="關閉"></button><div class="msheet qsheet qa-sheet" role="dialog" aria-modal="true" aria-label="${esc(x.q)}">
    <div class="msheet-top"><span></span></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><strong style="font-size:18px;font-weight:500;line-height:1.6;letter-spacing:1.08px;color:#EEF1FB">${esc(x.q)}</strong><button type="button" class="qa-x" aria-label="關閉"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <p style="margin:0;font-size:15px;line-height:1.85;color:#EEF1FB">${esc(x.a)}</p></div>`;
  document.body.appendChild(w);
  const close = () => w.remove();
  w.querySelector('.msheet-bg').onclick = close;
  w.querySelector('.qa-x').onclick = close;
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
  const theme = { '危機': ['rgba(255,143,122,0.18)', '#FFB4A3'], '轉介心理師': ['rgba(195,178,245,0.18)', '#D6CBFA'], '建議諮商': ['rgba(158,227,198,0.16)', '#9EE3C6'], '一般陪伴': ['rgba(255,255,255,0.12)', '#C9D0EC'] };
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
    const ents = ['塔羅破冰', '直接聊聊'].map((e) => [e, all.filter((x) => x.entry === e).length]);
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
  ['CHAPTER 1・今晚', '你走進了一片夜空', '不用註冊，也沒有人認識你。\n說不出口的話，可以在這裡慢慢說。', '我是守夜人，陪你走一小段。', ''],
  ['CHAPTER 2・一張牌', '先抽一張牌', '寫下問題，抽一張牌當開場白，\n再陪你把心事聊開。', '太重的話，我幫你找真人心理師。', ''],
  ['CHAPTER 3・泡泡', '夜空裡的泡泡', '每一顆都是別人也有過的擔心，\n點開就有回答。', '原來不是只有你這樣想。', 'qa'],
  ['CHAPTER 4・星星', '可以去的星星', '地圖上發光的點，\n是離你不遠的免費諮商。', '15–45 歲有 3 次免費諮商。', 'map'],
  ['CHAPTER 5・筆記本', '收進筆記本', '用 Email 登入，\n每次聊完都會留一頁摘要。', '不登入也沒關係。我們開始吧。', '']
];
let guideOpen = false, gi = 0, gPrivacy = false;
const ctaText = { map: '先看看地圖', qa: '看看泡泡' };
function showGuide() {
  guideOpen = true;
  const s = SLIDES[gi];
  layer.innerHTML = `<div class="overlay" style="padding-bottom:100px"><div class="guide" role="dialog" aria-modal="true" aria-label="網站導覽">
    ${gPrivacy ? `<div class="gslide" style="background:rgba(36,41,96,0.9)"><h2 style="font-size:24px">你在這裡說的話，我們這樣保護</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">${[['不用註冊', '不需要姓名、電話或 Email，打開就能用。'], ['對話去識別化', '後台只看得到匿名編號、關鍵字和一句摘要，不保存完整對話。'], ['不會通知任何人', '不會聯繫你的家人、學校或公司。'], ['AI 不是心理師', '引導者不做診斷。需要時，會帶你找到真人心理師。']].map(([h, p]) => `<div style="padding:18px;border-radius:16px;background:rgba(36,41,96,0.9)"><strong>${h}</strong><p class="muted" style="font-size:14px;margin-top:4px">${p}</p></div>`).join('')}</div>
      <p class="small">若對話中出現可能危及生命安全的內容，我們會優先提供即時的協助資源（1925 安心專線）。</p></div>`
    : `<div class="gslide"><span class="eyebrow">${s[0]}</span><h2 style="font-size:26px">${s[1]}</h2><p class="serif" style="margin:0;line-height:1.95;color:#EEF1FB;white-space:pre-line">${s[2]}</p><p class="keeper"><span class="moon" aria-hidden="true"></span><span>${s[3]}<small>— 守夜人</small></span></p>${s[4] ? `<a class="btn-l" style="align-self:flex-start" href="#${s[4]}" id="gcta">${ctaText[s[4]]} →</a>` : ''}<span style="align-self:flex-end;font-family:Quicksand,sans-serif;color:#CDD3EC">${gi + 1} / ${SLIDES.length}</span></div>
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
const PAGES = { chat: pageChat, map: pageMap, qa: pageQA };
function route() { let r = location.hash.slice(1); if (r === 'stories') r = 'qa'; return PAGES[r] ? r : 'chat'; }
function render() {
  const r = route();
  if (r !== 'admin') clearInterval(ad.timer);
  document.querySelectorAll('#tabbar .tb').forEach((a) => { const on = a.dataset.r === r; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelectorAll('#tabsnav .nl').forEach((a) => { const on = a.dataset.r === r; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  app.style.animation = 'none'; void app.offsetWidth; app.style.animation = '';
  document.documentElement.classList.remove('chatmode');
  PAGES[r]();
  window.scrollTo(0, 0);
  const hasChat = chat.msgs.some((m) => m.t === 'me');
  mini.hidden = !(hasChat && !chat.ended && (r === 'map' || r === 'qa'));
  mini.innerHTML = '<a class="minibtn" href="#chat">回到聊天室</a>';
  renderFab(); updateHeader();
  document.title = 'Stethoscope・' + { chat: '我想聊聊', map: '安心地圖', qa: '解惑泡泡', admin: '管理後台' }[r];
}
window.addEventListener('hashchange', () => { if (!guideOpen) closeLayer(); document.querySelectorAll('.msheet-wrap').forEach((e) => e.remove()); mp.sheet = false; render(); });
// ============ 泡泡換頁＋頭像 ============
const NAVI = { chat: '<path d="M4 5.5h16v10.5H9.5L4 20z"/>', qa: '<circle cx="9.5" cy="10" r="5.5"/><circle cx="17.5" cy="16" r="3.5"/>', map: '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>' };
let navOpen = false;
function renderFab() {
  const r = route(); const f = $('#fab');
  if (r === 'admin') { f.innerHTML = ''; return; }
  const hint = !navOpen && !local.get('st_navhint', 0) && !(r === 'chat' && (chat.mode !== 'tarot' || chat.stage === 'chat'));
  const big = [['chat', '我想聊聊', 114, -9, 105, 0], ['qa', '解惑泡泡', 83, 65, 74, -74], ['map', '安心地圖', 9, 96, 0, -105]];
  f.innerHTML = (navOpen ? '<button class="fab-scrim" type="button" id="fabScrim" aria-label="收起選單"></button>' : '') + `<div class="fab-in">
    ${navOpen ? `<nav aria-label="切換頁面">${big.map(([k, l, rr, bb, fx, fy], i) => `<a class="nb nb-big ${r === k ? 'nb-on' : ''}" href="#${k}" ${r === k ? 'aria-current="page"' : ''} style="right:${rr}px;bottom:${bb}px;--fx:${fx}px;--fy:${fy}px;animation-delay:${i * 40}ms"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAVI[k]}</svg><span>${l}</span></a>`).join('')}
      <button class="nb nb-sm" type="button" id="nbHelp" style="right:187px;bottom:72px;--fx:166px;--fy:-70px;animation-delay:140ms"><span>真人<br>陪伴</span></button></nav>` : ''}
    ${hint ? '<span class="navhint" aria-hidden="true">點泡泡換頁</span>' : ''}
    <button class="fab" type="button" id="fabBtn" aria-expanded="${navOpen}" aria-label="${navOpen ? '收起選單' : '打開選單：切換頁面'}">${navOpen ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.5c.5 3.9 2.6 6 6.5 6.5-3.9.5-6 2.6-6.5 6.5-.5-3.9-2.6-6-6.5-6.5 3.9-.5 6-2.6 6.5-6.5z"/><circle cx="18.5" cy="17.5" r="1.3"/><circle cx="6" cy="18" r="0.9"/></svg>'}</button></div>`;
  const toggle = () => { navOpen = !navOpen; local.set('st_navhint', 1); renderFab(); };
  $('#fabBtn').onclick = toggle;
  const sc = $('#fabScrim'); if (sc) sc.onclick = toggle;
  f.querySelectorAll('a.nb').forEach((x) => x.onclick = () => { navOpen = false; setTimeout(renderFab, 0); });
  const hp = $('#nbHelp'); if (hp) hp.onclick = () => { navOpen = false; renderFab(); openHelp(); };
}
function updateHeader() {
  const em = account(); const av = $('#avatarBtn');
  av.className = 'avatar' + (em ? ' in' : '');
  av.setAttribute('aria-label', em ? '我的帳號：' + em : '登入');
  av.innerHTML = em ? `<span>${esc(em.charAt(0).toUpperCase())}</span><i class="av-dot"></i>` : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="3.6"/><path d="M5 19.5c1.4-3.3 4-5 7-5s5.6 1.7 7 5"/></svg>';
  const inChat = route() === 'chat' && (chat.mode !== 'tarot' || chat.stage === 'chat');
  $('#hdrEnd').hidden = !(inChat && chat.userTurns >= 3 && !chat.ended && !busy && !typing); $('#hdrEnd').classList.toggle('on', !!chat.wrapped);
  const nh = document.querySelector('.navhint'); if (nh) nh.hidden = inChat;
  document.body.classList.toggle('sky-moon', route() === 'chat' && chat.mode === 'tarot' && chat.stage !== 'chat');
}
$('#avatarBtn').onclick = () => (account() ? openHistory() : openLogin());
$('#hdrEnd').onclick = () => endChat();
render();
// 一進來直接是塔羅問問題，網站導覽已移除
}
