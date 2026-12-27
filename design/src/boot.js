/* =====================================================================
   boot.js — 交互稿外壳：示例数据 / 屏幕目录 / 复位 / 渲染循环 / 事件委托
   ===================================================================== */

function seedRecords() {
  const now = Date.now();
  const c1 = castByNumbers(36, 17, 'number'); c1.topic = '工作'; c1.matter = '这次要不要换工作？';
  const r1 = buildReading(c1, '工作');
  const c2 = castByNumbers(23, 54, 'report'); c2.topic = '学习'; c2.matter = '下个月的考试怎么准备更稳？';
  const r2 = buildReading(c2, '学习');
  const f1 = computeFace({ 0: 0, 1: 3, 5: 0, 12: 0, 2: -1, 3: -1 });
  const f2 = computeFace({ 0: 1, 1: 0, 12: 3, 2: -1 });
  const sum = (c) => `${c.tiYong.rel} · 体${c.tiYong.tiName}${c.tiYong.tiWx}/用${c.tiYong.yongName}${c.tiYong.yongWx} · 动第${c.moving}爻`;
  return [
    {
      id: 'seed-h1', type: '卦象', title: c1.ben.name, summary: sum(c1), ts: new Date('2026-12-20T21:10:00').getTime(),
      due: now + 7 * 86400000, feedback: null, cast: c1, reading: r1,
      ai: { aiId: 'WX-7K3M9Q2F', providerLabel: 'Agnes AI', model: 'agnes-2.5-flash', text: buildAiDemo(c1, r1).text, label: AI_LABEL },
    },
    {
      id: 'seed-h2', type: '卦象', title: c2.ben.name, summary: sum(c2), ts: new Date('2026-11-18T08:42:00').getTime(),
      due: null, feedback: '更费劲', feedbackNote: '复习节奏有点乱，下次先拆小目标。', cast: c2, reading: r2,
    },
    {
      id: 'seed-f1', type: '面相', title: '面相观察 · 记录', summary: f1.items.slice(0, 2).map((x) => x.lead).join(' '),
      ts: new Date('2026-12-05T10:20:00').getTime(), due: now - 2 * 86400000, feedback: null, face: f1,
    },
    {
      id: 'seed-f2', type: '面相', title: '面相观察 · 记录', summary: f2.items.slice(0, 2).map((x) => x.lead).join(' '),
      ts: new Date('2025-10-02T09:15:00').getTime(), due: null, feedback: '更顺', feedbackNote: '今年再看，状态稳了些。', face: f2,
    },
  ];
}

function resetForScreen() {
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  S.modal = null; S.toast = null;
  S.gateOpen = false; S.gateDenied = false; S.ageAck = true;
  S.openSrc = null; S.savedShow = false; S.shared = false; S.currentRec = null;
  S.filter = '全部'; S.birthYear = ''; S.yearSel = null; S.fbNote = '';
  S.ai = { key: false, provider: 'agnes', model: 'agnes-2.5-flash', allowMatter: false, confirmMatter: false, keyInput: '' };
  S.quiz = { idx: 0, answers: {}, started: false };
  S.faceResult = null; S.faceSaved = false;
  S.cast = { method: null, time: Date.now(), report: [null, null], numbers: [null, null], topic: '工作', matter: '', result: null };
  S.castGateAck = false; S.savedCast = false; S.recBack = 'records';
  S.records = seedRecords();
  S.view = 'home'; S.tab = 'home';
}

const SCREEN_GROUPS = [
  { key: 'impl', label: '已实现 · v0.6.0' },
  { key: 'layer', label: '弹层 / 特殊状态' },
];

function hexResultScreen(matter, topic) {
  const c = castByNumbers(36, 17, 'number');
  c.topic = topic || '工作';
  c.matter = matter === undefined ? '这次要不要换工作？' : matter;
  S.cast = { method: 'number', time: Date.now(), report: [null, null], numbers: [36, 17], topic: c.topic, matter: c.matter, result: c };
  S.view = 'hexResult';
}

const SCREENS = [
  /* ---------- 已实现 · v0.6.0 ---------- */
  {
    id: 'gate', group: 'impl', label: '年龄提示 · 首次进入',
    note: '首次进入必弹的 18 岁提示（不可 Esc 关闭）；点「我未满 18 岁」进入拒绝态；点「我已满 18 岁，进入」回到首页。',
    enter() { S.ageAck = false; S.gateOpen = true; S.gateDenied = false; S.view = 'home'; },
  },
  {
    id: 'gateDenied', group: 'impl', label: '年龄提示 · 未满 18 岁态',
    note: '拒绝态：页面停止、不记录任何内容；只有「返回，重新选择」一个动作。',
    enter() { S.ageAck = false; S.gateOpen = true; S.gateDenied = true; S.view = 'home'; },
  },
  {
    id: 'home', group: 'impl', label: '首页',
    note: 'hero + 可回看提醒条（1 条到期未回填）+ 三张入口卡：其一 · 观人（面相观察）、其二 · 问事（起卦推演）、其三 · 观时「岁序观察」（赭黄配色）+ 页尾免责。示例数据：2 条卦象 + 2 条面相（含 2025 年 1 条，用于年度复盘）。',
    enter() { S.view = 'home'; },
  },
  {
    id: 'faceIntro', group: 'impl', label: '面相观察 · 说明',
    note: '与 v0.5.6 一致：页头「其一 · 观人 / 面相观察」、三格 factrow、三步说明、notebox、主按钮「开始观察」。',
    enter() { S.view = 'faceIntro'; },
  },
  {
    id: 'faceQuiz', group: 'impl', label: '面相观察 · 问卷（第 3 题）',
    note: '第 3 / 15 题（前两题已答）：进度条、题面、选项、跳过项、上一题 / 下一题；可一路答完 15 题进入结果。跳过的题不参与结果。',
    enter() { S.quiz = { idx: 2, answers: { 0: 0, 1: 3 }, started: true }; S.view = 'faceQuiz'; },
  },
  {
    id: 'faceResult', group: 'impl', label: '面相观察 · 结果',
    note: '结果页：命中 4 条规则（本次跳过 2 题）、出处可展开、「可以试试」为去重前 3 条建议；「记入我的记录」→ 弹出回看日期选择；「起一卦对照」→ 起卦之前。',
    enter() { const ans = { 0: 0, 1: 3, 2: -1, 3: -1, 5: 0, 12: 0 }; S.faceResult = computeFace(ans); S.quiz = { idx: 0, answers: ans, started: false }; S.view = 'faceResult'; },
  },
  {
    id: 'castGate', group: 'impl', label: '起卦之前（空态）',
    note: '三不占三栏平铺、页内不渲染可见大标题（标题在顶栏，保留 sr-only h1）、所问之事输入框 + 提示、诚心确认项、主按钮禁用、页尾链接与免责。',
    enter() { S.cast.matter = ''; S.castGateAck = false; S.view = 'castGate'; },
  },
  {
    id: 'castGateFilled', group: 'impl', label: '起卦之前（已填写）',
    note: '已写所问之事并勾选诚心确认：提示变为「已记下这一次要问的事，起卦后不可改」，主按钮可点。',
    enter() { S.cast.matter = '这次要不要换工作？'; S.castGateAck = true; S.view = 'castGate'; },
  },
  {
    id: 'castPick', group: 'impl', label: '起卦方式',
    note: '三张卡：时间起卦（当下）/ 报数起卦（问事）/ 数字起卦（自定），副标题带所问之事。点卡片进入对应起卦页。',
    enter() { S.cast.matter = '这次要不要换工作？'; S.castGateAck = true; S.view = 'castPick'; },
  },
  {
    id: 'castTime', group: 'impl', label: '时间起卦',
    note: 'datetime-local + 「用此刻」+ readout（公历 / 农历 / 年支月日时支 / 预排）+ 话题 pill + notebox + 主按钮。农历由浏览器内置中国历法换算（与 App 同源）。',
    enter() { S.cast = { method: 'time', time: Date.now(), report: [null, null], numbers: [null, null], topic: '工作', matter: '这次要不要换工作？', result: null }; S.view = 'castTime'; },
  },
  {
    id: 'castReport', group: 'impl', label: '报数起卦',
    note: '两个 1–999 输入（带逐字段校验与提示）、随机取数链接、上卦 / 下卦 / 动爻预览、话题 pill；示例已填 23 / 54（山水蒙，动第 5 爻）。',
    enter() { S.cast = { method: 'report', time: Date.now(), report: [23, 54], numbers: [null, null], topic: '工作', matter: '这次要不要换工作？', result: null }; S.view = 'castReport'; },
  },
  {
    id: 'castNumber', group: 'impl', label: '数字起卦',
    note: '上卦数 / 下卦数 + 共用规则提示 + 预览 + 话题 pill；示例已填 36 / 17（雷天大壮，动第 5 爻）。点「起卦」进入结果。',
    enter() { S.cast = { method: 'number', time: Date.now(), report: [null, null], numbers: [36, 17], topic: '工作', matter: '这次要不要换工作？', result: null }; S.view = 'castNumber'; },
  },
  {
    id: 'hexResult', group: 'impl', label: '卦象推演结果',
    note: '卦象大图 + 体用墨底卡 + 所问卡 + 本卦 / 互卦 / 变卦 + 01 复盘提示 + 02 AI 辅助表达（无 Key 为演示卡；在「关于」存一个假 Key 后回来可看有 Key 态，点「用 AI 改写表达」为交互稿模拟）+ 03 原文与出处（卦辞 / 爻辞 / 推演过程）+ 记入记录（→ 回看弹层）+ 分享卡 + 再起一卦。',
    enter() { hexResultScreen('这次要不要换工作？', '工作'); },
  },
  {
    id: 'hexResultShared', group: 'impl', label: '卦象结果 · 分享回看态',
    note: '模拟 #hex=34.5 深链打开：无「记入我的记录」与分享卡，主按钮为「我也起一卦」，带「来自分享卡」说明。',
    enter() { const c = castByHexNo(34, 5); S.cast = { method: null, time: Date.now(), report: [null, null], numbers: [null, null], topic: '其它', matter: '', result: c }; S.shared = true; S.view = 'hexResult'; },
  },
  {
    id: 'records', group: 'impl', label: '我的记录',
    note: '筛选（全部 / 卦象 / 面相）+ 计数「4 条 · 仅本机」+ 记录卡（可回看 / 已回填 / 回看日期 / 未设回看）+ 垃圾桶删除 + 右上「清除全部」。',
    enter() { S.view = 'records'; },
  },
  {
    id: 'recordsEmpty', group: 'impl', label: '我的记录 · 空状态',
    note: '空状态：象字印章圆、说明文案、主按钮「回首页开始」。',
    enter() { S.records = []; S.view = 'records'; },
  },
  {
    id: 'recordDetail', group: 'impl', label: '记录回看 · 卦象记录',
    note: '卦象记录回看：当时所问、体用卡、当时的复盘提示、保存时的 AI 辅助表达（示例记录带 ai）、原文与推演折叠、回填卡（4 档 + 备注）。',
    enter() { S.currentRec = 'seed-h1'; S.fbNote = '回头再看，当时确实想多了。'; S.view = 'recordDetail'; },
  },
  {
    id: 'recordDetailFace', group: 'impl', label: '记录回看 · 面相记录',
    note: '面相记录回看：当时的观察（出处可展开）、回填卡。',
    enter() { S.currentRec = 'seed-f1'; S.fbNote = ''; S.view = 'recordDetail'; },
  },
  {
    id: 'about', group: 'impl', label: '关于问象',
    note: '这是什么 / 不是什么 / 数据说明（删除我的数据）/ AI 辅助表达 BYOK 全部控件 / 隐私与协议 3 篇 / 来源与出处（6 条，含 2 条岁序来源）/ 算法口径（含岁序换岁与日柱两行）。可填入任意 Key 试「有 Key」态（交互稿只记在内存，不发请求）。',
    enter() { S.view = 'about'; },
  },
  /* ---------- 岁序观察（v0.6.0 已实现） ---------- */
  {
    id: 'yearIntro', group: 'impl', label: '岁序观察 · 说明页',
    note: '岁序观察入口页：沿用面相说明页版式（kicker「其三 · 观时」+ h1 + 三格 factrow + 三步「你会经历」+ notebox + 主按钮「看看今天」）。三格为「60 甲子 / 24 节气 / 按年归档」。',
    enter() { S.view = 'yearIntro'; },
  },
  {
    id: 'yearNow', group: 'impl', label: '今日岁序（主页面）',
    note: '按打开当天实时计算：深色主卡（年 / 月 / 日三柱 + 节气已过 / 距下一节气天数）、五行生肖纳音 chips、01 今年说明与出处、02 出生年输入（示例 1990 可试，仅页面内计算）、03 今年的记录 → 年度复盘、二十四节气链接、免责。',
    enter() { S.view = 'yearNow'; S.birthYear = '1990'; },
  },
  {
    id: 'yearTerms', group: 'impl', label: '二十四节气',
    note: '当年 24 节气 4 列网格：当前节气高亮、已过淡出、「节」（换月建节点）右上角标注；下方图例与「怎么读这张表」说明。',
    enter() { S.view = 'yearTerms'; },
  },
  {
    id: 'yearReview', group: 'impl', label: '年度复盘',
    note: '按年归档「我的记录」：年份 pill（示例含 2026 / 2025，可切换）、年份干支与统计条（条数 / 卦象 / 面相）、记录时间轴（点击进入记录回看，记录详情返回键回到年度复盘）、空状态。',
    enter() { S.view = 'yearReview'; },
  },
  /* ---------- 弹层 / 特殊状态 ---------- */
  {
    id: 'modalDue', group: 'layer', label: '弹层 · 回看日期',
    note: '弹层「什么时候回看这条记录？」：7 天后 / 30 天后 / 暂不设置；选择后写入记录并 toast。',
    enter() { hexResultScreen(); S.modal = { kind: 'due', recId: S.records[0].id }; },
  },
  {
    id: 'modalShare', group: 'layer', label: '弹层 · 分享卡面板',
    note: '分享面板：交互稿用 CSS 示意真实 App 的 Canvas 分享卡（卦名 / 体用 / 主题句 / 二维码 / 免责声明要素一致）；「保存」「分享」在交互稿只给 toast。',
    enter() { hexResultScreen(); S.modal = { kind: 'share' }; },
  },
  {
    id: 'modalLegal', group: 'layer', label: '弹层 · 隐私政策短版',
    note: '协议弹层：标题 + 更新日期 + 导语 + 分节正文（与 src/content/legal.ts 同文）+ 底部 pill 切换隐私政策 / 用户协议 / PIPIA。',
    enter() { S.view = 'about'; S.modal = { kind: 'legal', doc: 'privacy' }; },
  },
];

/* ---------------- 渲染 ---------------- */
function paint() {
  const phone = document.getElementById('phone');
  if (!phone) return;
  const active = document.activeElement;
  const fid = active && active.id && phone.contains(active) ? active.id : null;
  phone.innerHTML = `<a class="skiplink" href="#view">跳到主要内容</a>
    ${topbarHtml()}
    <main id="view" class="fadein" tabindex="-1" aria-label="主要内容">${(VIEWS[S.view] || VHome)()}</main>
    ${isMainView() ? tabbarHtml() : ''}
    ${gateHtml()}
    <div id="toast" class="${S.toast ? 'show' : ''}" role="status" aria-live="polite" aria-atomic="true">${esc(S.toast || '')}</div>
    ${modalHtml()}`;
  if (fid) {
    const el = document.getElementById(fid);
    if (el) {
      el.focus();
      try { if (el.type && el.type !== 'number' && el.setSelectionRange && el.value !== undefined) el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* ignore */ }
    }
  }
}
function refreshKeepFocus() { paint(); }

/* ---------------- 外壳 ---------------- */
let screenIdx = 0;
function buildSelect() {
  const sel = document.getElementById('pSel');
  SCREEN_GROUPS.forEach((g) => {
    const og = document.createElement('optgroup');
    og.label = g.label;
    SCREENS.forEach((s) => {
      if (s.group !== g.key) return;
      const o = document.createElement('option');
      o.value = s.id; o.textContent = s.label;
      og.appendChild(o);
    });
    sel.appendChild(og);
  });
}
function updateNote() {
  const s = SCREENS[screenIdx];
  const note = document.getElementById('pNote');
  const tagText = s.group === 'layer' ? '弹层 / 特殊状态' : '已实现 · v0.6.0';
  note.innerHTML = `<span class="ptag">${tagText}</span><b>${s.label}</b>　${s.note}`;
  note.classList.toggle('hide', !S.noteOn);
}
function enterScreen(id) {
  const i = SCREENS.findIndex((s) => s.id === id);
  if (i < 0) return;
  screenIdx = i;
  resetForScreen();
  SCREENS[i].enter();
  paint();
  const sel = document.getElementById('pSel');
  if (sel) sel.value = id;
  updateNote();
  const m = document.getElementById('view');
  if (m) m.scrollTop = 0;
}

(function boot() {
  buildSelect();
  const sel = document.getElementById('pSel');
  sel.addEventListener('change', () => enterScreen(sel.value));
  document.getElementById('pPrev').addEventListener('click', () => enterScreen(SCREENS[(screenIdx - 1 + SCREENS.length) % SCREENS.length].id));
  document.getElementById('pNext').addEventListener('click', () => enterScreen(SCREENS[(screenIdx + 1) % SCREENS.length].id));
  const chk = document.getElementById('pNoteChk');
  chk.addEventListener('change', () => { S.noteOn = chk.checked; document.getElementById('pNote').classList.toggle('hide', !S.noteOn); });

  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    const act = el.getAttribute('data-act');
    if (!ACT[act]) return;
    e.preventDefault();
    ACT[act](Object.assign({}, el.dataset));
  });
  document.addEventListener('input', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-inp]') : null;
    if (!el) return;
    const k = el.getAttribute('data-inp');
    if (INP[k]) INP[k](el.value);
  });
  document.addEventListener('change', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-chg]') : null;
    if (!el) return;
    const k = el.getAttribute('data-chg');
    if (CHG[k]) CHG[k](el.type === 'checkbox' ? el.checked : el.value);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.modal) { e.preventDefault(); ACT.closeModal(); return; }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const a = document.activeElement;
    const el = a && a.closest ? a.closest('[data-act][role="button"]') : null;
    if (!el) return;
    e.preventDefault();
    ACT[el.getAttribute('data-act')](Object.assign({}, el.dataset));
  });

  enterScreen('home');
})();
