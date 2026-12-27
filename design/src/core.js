/* =====================================================================
   core.js — 交互稿核心：图标 / 图标数据 / 梅花易数引擎 / 断语 / 面相 / 岁序 / 状态
   规则与文案与 src/ 下真实代码逐条对齐（引擎移植自 src/engine/meihua.ts 与 src/engine/face.ts）
   ===================================================================== */
const IC = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21a2 2 0 012-2h13"/><path d="M8 7h7M8 11h5"/></svg>',
  about: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.6" r=".9" fill="currentColor" stroke="none"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- 梅花易数引擎（移植自 src/engine/meihua.ts，规则一致） ---------------- */
const ENGINE_VERSION = '0.2.0';
const TRI = {
  1: { n: '乾', s: '☰', nat: '天', wy: '金', lines: [1, 1, 1] },
  2: { n: '兑', s: '☱', nat: '泽', wy: '金', lines: [1, 1, 0] },
  3: { n: '离', s: '☲', nat: '火', wy: '火', lines: [1, 0, 1] },
  4: { n: '震', s: '☳', nat: '雷', wy: '木', lines: [1, 0, 0] },
  5: { n: '巽', s: '☴', nat: '风', wy: '木', lines: [0, 1, 1] },
  6: { n: '坎', s: '☵', nat: '水', wy: '水', lines: [0, 1, 0] },
  7: { n: '艮', s: '☶', nat: '山', wy: '土', lines: [0, 0, 1] },
  8: { n: '坤', s: '☷', nat: '地', wy: '土', lines: [0, 0, 0] },
};
const TRI_BY_NAME = {};
Object.keys(TRI).forEach((k) => { TRI_BY_NAME[TRI[Number(k)].n] = Number(k); });
const HEX = {}, HEX_BY_LINES = {}, HEX_BY_NO = {};
DATA.HEX_SRC.forEach(([k, no, name, ci]) => {
  const upper = TRI_BY_NAME[k[0]], lower = TRI_BY_NAME[k[1]];
  const lines = TRI[lower].lines.concat(TRI[upper].lines);
  HEX[k] = { no, name, upper, lower, lines, guaCi: ci, gist: DATA.GIST[no] };
  HEX_BY_LINES[lines.join('')] = HEX[k];
  HEX_BY_NO[no] = HEX[k];
});
const SHENG = { 金: '水', 水: '木', 木: '火', 火: '土', 土: '金' };
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const num8 = (n) => { const r = n % 8; return r === 0 ? 8 : r; };
const num6 = (n) => { const r = n % 6; return r === 0 ? 6 : r; };
function hexFromLines(lines) {
  const h = HEX_BY_LINES[lines.join('')];
  return h ? Object.assign({}, h) : { no: 0, name: '未知卦', gist: '', upper: 0, lower: 0, lines: [], guaCi: '' };
}
function tiYongOf(lines, moving) {
  const lowerLines = lines.slice(0, 3), upperLines = lines.slice(3, 6);
  const movingInLower = moving <= 3;
  const yongLines = movingInLower ? lowerLines : upperLines;
  const tiLines = movingInLower ? upperLines : lowerLines;
  const findTri = (ls) => ({ '111': 1, '110': 2, '101': 3, '100': 4, '011': 5, '010': 6, '001': 7 })[ls.join('')] || 8;
  const yong = findTri(yongLines), ti = findTri(tiLines);
  const tiWx = TRI[ti].wy, yongWx = TRI[yong].wy;
  let rel;
  if (tiWx === yongWx) rel = '比和';
  else if (SHENG[yongWx] === tiWx) rel = '用生体';
  else if (SHENG[tiWx] === yongWx) rel = '体生用';
  else if (KE[tiWx] === yongWx) rel = '体克用';
  else rel = '用克体';
  return { ti, yong, tiName: TRI[ti].n, yongName: TRI[yong].n, tiWx, yongWx, rel, movingInLower };
}
function buildCast(lines, moving, meta) {
  const ben = hexFromLines(lines);
  const huLower = lines.slice(1, 4), huUpper = lines.slice(2, 5);
  const hu = Object.assign({}, HEX_BY_LINES[huLower.concat(huUpper).join('')]);
  const bianLines = lines.slice();
  bianLines[moving - 1] = bianLines[moving - 1] ? 0 : 1;
  const bian = Object.assign({}, HEX_BY_LINES[bianLines.join('')]);
  const tiYong = tiYongOf(lines, moving);
  return { engineVersion: ENGINE_VERSION, ben, hu, bian, moving, tiYong, lines: lines.slice(), bianLines, meta, trace: [] };
}
const LUNAR_MONTH = { '正': 1, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '冬': 11, '腊': 12, '十二': 12 };
function lunarOf(date) {
  const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { year: 'numeric', month: 'long', day: 'numeric' }).formatToParts(date);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
  const year = parseInt(get('relatedYear'), 10);
  const monthRaw = get('month');
  const isLeap = monthRaw.indexOf('闰') >= 0;
  const mDigits = monthRaw.match(/\d+/);
  let month;
  if (mDigits) month = parseInt(mDigits[0], 10);
  else month = LUNAR_MONTH[monthRaw.replace('月', '').replace('闰', '')] || 1;
  const day = parseInt(get('day'), 10);
  return { year, month, day, isLeap, monthRaw };
}
const BRANCH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const yearBranch = (lunarYear) => ((lunarYear - 4) % 12 + 12) % 12 + 1;
const hourBranch = (hour) => Math.floor(((hour + 1) % 24) / 2) + 1;
const pad2 = (n) => String(n).padStart(2, '0');
function formatDate(dt) { return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`; }
function castByTime(dt) {
  const lunar = lunarOf(dt);
  const yb = yearBranch(lunar.year);
  const hb = hourBranch(dt.getHours());
  const upperN = num8(yb + lunar.month + lunar.day);
  const lowerN = num8(yb + lunar.month + lunar.day + hb);
  const moving = num6(yb + lunar.month + lunar.day + hb);
  const lines = TRI[lowerN].lines.concat(TRI[upperN].lines);
  const cast = buildCast(lines, moving, {
    method: 'time', when: formatDate(dt),
    lunar: `农历${lunar.year}年${lunar.monthRaw}${lunar.day}日`,
    yearBranch: BRANCH[yb - 1] + '年（' + yb + '）',
    month: lunar.month + '月', day: lunar.day + '日',
    hourBranch: BRANCH[hb - 1] + '时（' + hb + '）',
  });
  cast.trace = [
    `年支 ${BRANCH[yb - 1]}=${yb}，月 ${lunar.month}，日 ${lunar.day}，时支 ${BRANCH[hb - 1]}=${hb}`,
    `上卦 =（年支 ${yb} + 月 ${lunar.month} + 日 ${lunar.day}）÷ 8 余 ${upperN} → ${TRI[upperN].n}${TRI[upperN].nat}`,
    `下卦 =（${yb} + ${lunar.month} + ${lunar.day} + ${hb}）÷ 8 余 ${lowerN} → ${TRI[lowerN].n}${TRI[lowerN].nat}`,
    `动爻 =（${yb} + ${lunar.month} + ${lunar.day} + ${hb}）÷ 6 余 ${moving} → 第 ${moving} 爻`,
    `本卦 ${cast.ben.name} → 互卦 ${cast.hu.name} → 变卦 ${cast.bian.name}；体 ${cast.tiYong.tiName}${cast.tiYong.tiWx}，用 ${cast.tiYong.yongName}${cast.tiYong.yongWx}，${cast.tiYong.rel}`,
  ];
  return cast;
}
function castByNumbers(a, b, method) {
  const upperN = num8(a), lowerN = num8(b), moving = num6(a + b);
  const lines = TRI[lowerN].lines.concat(TRI[upperN].lines);
  const cast = buildCast(lines, moving, { method, a, b });
  cast.trace = [
    `上卦数 ${a} ÷ 8 余 ${upperN} → ${TRI[upperN].n}${TRI[upperN].nat}`,
    `下卦数 ${b} ÷ 8 余 ${lowerN} → ${TRI[lowerN].n}${TRI[lowerN].nat}`,
    `动爻 =（${a} + ${b}）÷ 6 余 ${moving} → 第 ${moving} 爻`,
    `本卦 ${cast.ben.name} → 互卦 ${cast.hu.name} → 变卦 ${cast.bian.name}；体 ${cast.tiYong.tiName}${cast.tiYong.tiWx}，用 ${cast.tiYong.yongName}${cast.tiYong.yongWx}，${cast.tiYong.rel}`,
  ];
  return cast;
}
function castByHexNo(no, moving) {
  const ben = HEX_BY_NO[no];
  if (!ben || !Number.isInteger(moving) || moving < 1 || moving > 6) return null;
  const cast = buildCast(ben.lines, moving, { method: 'share' });
  cast.topic = '其它';
  cast.trace = [
    `由分享二维码还原：本卦 ${cast.ben.name}（第 ${cast.ben.no} 卦），动第 ${moving} 爻；不含所问之事`,
    `本卦 ${cast.ben.name} → 互卦 ${cast.hu.name} → 变卦 ${cast.bian.name}；体 ${cast.tiYong.tiName}${cast.tiYong.tiWx}，用 ${cast.tiYong.yongName}${cast.tiYong.yongWx}，${cast.tiYong.rel}`,
  ];
  return cast;
}

/* ---------------- 断语与 AI 演示文案（移植自 src/data/reading.ts、src/interpreter/demo.ts） ---------------- */
const TOPICS = ['工作', '生活', '感情', '学习', '人际沟通', '其它'];
const REL_TEXT = {
  '比和': {
    '工作': '手头的事与你的节奏比较同频，适合把已有计划稳步推进。', '生活': '日常状态平稳，适合把生活里的小事理顺。', '感情': '彼此步调相近，适合坦诚说说各自的想法。',
    '学习': '理解与吸收较顺，适合把知识往深处走一步。', '人际沟通': '容易同频，是坦白交流的好时机。', '其它': '整体较顺，按既定节奏走即可。',
  },
  '体克用': {
    '工作': '你对局面较有掌控感，能主导进展，但别太用力。', '生活': '你能安排好手头的事，适合主动做一个小改变。', '感情': '你在关系里更能拿主意，记得给对方留空间。',
    '学习': '你能抓住重点，适合主动输出与练习。', '人际沟通': '你在交流中较有主动权，注意分寸与对方感受。', '其它': '主控在己，可积极着手。',
  },
  '用生体': {
    '工作': '外部条件与同事的支持较有利，适合求助与合作。', '生活': '身边的资源在帮你，适合顺势把事办成。', '感情': '对方在释放善意，适合主动表达与回应。',
    '学习': '老师、资料或同伴的帮助较明显，别独自硬啃。', '人际沟通': '对方较愿意配合，适合把话说清楚。', '其它': '有外力相助，可顺势而为。',
  },
  '体生用': {
    '工作': '眼下偏投入，先把该做的做好，回报会稍后显现。', '生活': '你花在事情上的心力较多，记得也照顾自己。', '感情': '你付出较多，记得把需要也说出口。',
    '学习': '投入时间会有回报，先别急着看结果。', '人际沟通': '你在主动维系这段关系，也照顾好自己的感受。', '其它': '宜先耕耘，后言收获。',
  },
  '用克体': {
    '工作': '外部压力较明显，宜先稳住节奏、少做硬碰硬的决定。', '生活': '杂事带来的牵扯偏多，适合先减负再安排。', '感情': '容易遇到分歧或压力，宜多听少争、先看事实。',
    '学习': '任务或难度偏大，适合放慢一步、拆小目标。', '人际沟通': '沟通里阻力偏多，宜先观察、别急着定论。', '其它': '外部约束偏多，宜守不宜攻。',
  },
};
const ADVICE = {
  '比和': ['把想法写成一条今天就能做的小步骤。', '保持现在的节奏，不用加码。', '找一位信任的人说说你的打算。'],
  '体克用': ['动手前先确认：哪一步是你真正能掌控的？', '给自己留一点余地，不要把弦绷满。', '把注意力放回你能改变的部分。'],
  '用生体': ['主动去问、去借力，别独自扛。', '把收到的帮助记下来，择日回馈。', '顺着已有的势，别另起炉灶。'],
  '体生用': ['先确认这份投入是不是你愿意的。', '设一个止损或观察的时间点。', '照顾好自己，再去照顾事情。'],
  '用克体': ['这几天少做重大决定，先观察。', '把压力说清楚：具体卡在哪一步？', '找一个能给你不同视角的人聊聊。'],
};
const REL_TAG = { '比和': '同气 · 节奏相近', '体克用': '主导 · 尚需用力', '用生体': '外力 · 可借势', '体生用': '投入 · 先耕耘', '用克体': '承压 · 宜守缓行' };
function buildReading(cast, topic) {
  const rel = cast.tiYong.rel, b = cast.ben;
  const tp = (topic && REL_TEXT[rel][topic]) ? topic : '其它';
  const p0 = REL_TEXT[rel][tp];
  const hash = (b.no * 7 + cast.moving * 3 + (TOPICS.indexOf(tp) + 1)) % 3;
  const gistLine = `本卦「${b.name}」：${b.gist}`;
  const adviceText = ADVICE[rel][hash];
  const points = [
    gistLine,
    `${cast.tiYong.rel}（体${cast.tiYong.tiName}${cast.tiYong.tiWx} / 用${cast.tiYong.yongName}${cast.tiYong.yongWx}）：${p0}`,
    `可以试着做：${adviceText}`,
  ];
  return { rel, p0, points, hash, topic: tp, sourceId: 'wenxiang.advice.v1', advice: adviceText, gist: b.gist };
}
function buildAiDemo(cast, reading) {
  const rel = cast.tiYong.rel;
  const tag = REL_TAG[rel] || '';
  const gist = reading.gist || cast.ben.gist || '';
  const relPart = tag ? `${rel} · ${tag}` : rel;
  const text = `换一种更口语的说法：这一卦是「${cast.ben.name}」，${gist}（${relPart}）${reading.p0}不妨先从这一小步做起：${reading.advice || ''}`;
  return { text, label: 'AI 辅助表达 · 演示模式', notice: '演示文案：由本机规则模板改写生成，未联网、未调用任何模型、未发送任何数据。', fromModel: false };
}
const AI_LABEL = 'AI 辅助表达 · 内容经规则核对';
const AI_DEMO_BADGE = '演示 · 未调用模型';

/* ---------------- 面相（移植自 src/data/face.ts、src/engine/face.ts） ---------------- */
const QUESTIONS = [
  { k: '三停', dim: '三停比例', q: '照镜平视：发际线到眉、眉到鼻底、鼻底到下巴，哪一段看起来偏长？', o: ['上停（额头一带）偏长', '中停（眉到鼻尖）偏长', '下停（鼻底到下巴）偏长', '三段大致相近'] },
  { k: '三停', dim: '脸型', q: '整体看脸部轮廓，你的脸型更接近？', o: ['圆形 / 脸长宽相近', '方形 / 下颌较宽', '长形 / 脸长明显大于宽', '鹅蛋 / 上宽下窄'] },
  { k: '五岳', dim: '额头', q: '正面看，你的额头形态更接近？', o: ['宽阔饱满', '高低适中', '偏窄或发际线较低'] },
  { k: '五岳', dim: '颧骨', q: '正面看，颧骨的存在感更接近？', o: ['明显、有支撑感', '柔和不突出', '两侧略不对称'] },
  { k: '五岳', dim: '下颌', q: '侧面或正面看，下颌线条更接近？', o: ['圆润有肉', '方圆分明', '偏尖或线条收窄'] },
  { k: '五官', dim: '眉', q: '你的眉毛天然形态更接近？', o: ['清疏分明', '浓密偏粗', '眉形偏弯', '较淡或稀疏'] },
  { k: '五官', dim: '眼', q: '平视镜中，你的眼神状态更接近？', o: ['清亮专注', '平和沉静', '灵动外放', '略显疲惫'] },
  { k: '五官', dim: '鼻', q: '你的鼻部形态更接近？', o: ['鼻梁挺直', '鼻头圆润有肉', '鼻翼较宽', '小巧适中'] },
  { k: '五官', dim: '口唇', q: '静止时，你的唇形更接近？', o: ['唇形分明、厚薄适中', '偏厚', '偏薄', '嘴角自然微垂'] },
  { k: '五官', dim: '耳', q: '正面看，你的耳廓更接近？', o: ['耳廓厚实', '贴脑不显', '向外展开', '偏薄偏小'] },
  { k: '三停', dim: '发际', q: '发际线形态更接近？', o: ['圆弧整齐', '方整', '自然不齐'] },
  { k: '五岳', dim: '气色描述', q: '最近照镜时，面部整体给人的第一感受更接近？（仅作传统描述，不涉及健康判断）', o: ['光泽明润', '略偏黄暗', '偏白清冷', '微微泛红'] },
  { k: '神态', dim: '整体神态', q: '别人初次见你时，最常形容你的神态是？', o: ['从容稳重', '思虑偏多', '明朗活泼', '安静内敛'] },
  { k: '神态', dim: '站姿与气度', q: '走路或站立时，你更习惯？', o: ['抬头挺胸', '平实自然', '微微含胸', '动作轻快'] },
  { k: '神态', dim: '给人的整体印象', q: '用一句话形容你最近常被提起的气质？', o: ['靠谱、能扛事', '温和、好相处', '敏锐、反应快', '安静、有距离感'] },
];
const FACE_RULES = {
  '三停上停': { id: 'F-01', text: '头顶至眉际为上停，传统相学以“天”位拟之，主观察一个人的思虑与抱负之象。', src: '《麻衣神相》卷上 · 天中至印堂（通行本题解）', advice: '把宏大的想法拆成本周可落的一步，会更有力量。' },
  '三停中停': { id: 'F-02', text: '眉至鼻底为中停，传统以“人”位拟之，主行动与人际的气象。', src: '《麻衣神相》卷上 · 中停论（通行本题解）', advice: '多留意身边人的反馈，你的力量常在合作中被放大。' },
  '三停下停': { id: 'F-03', text: '鼻底至下巴为下停，传统以“地”位拟之，主根基与承载之象。', src: '《麻衣神相》卷上 · 下停论（通行本题解）', advice: '把生活节奏与作息稳住，根基自然厚实。' },
  '脸型圆': { id: 'F-04', text: '相书以圆润为柔和、厚实之描述，不做优劣评判。', src: '《冰鉴》形貌章 · 后学整理', advice: '发挥你的亲和力，同时在需要坚持时为自己设边界。' },
  '脸型方': { id: 'F-05', text: '方圆分明者，古书多与“金”“土”之性并论，言其稳重有度。', src: '《冰鉴》形貌章 · 后学整理', advice: '你的定力是长项，偶尔柔软一些，合作会更顺。' },
  '脸型长': { id: 'F-06', text: '脸形修长者，古书多以“木”之性拟之，取舒展、向上之意。', src: '《冰鉴》形貌章 · 后学整理', advice: '给想法搭一个结构，你的思路会走得更远。' },
  '脸型鹅蛋': { id: 'F-07', text: '鹅蛋之形，古称“上下相称”，取中正和谐之象。', src: '《神相全编》形貌部 · 通行本题解', advice: '保持你已有的平衡感，不必迎合单一标准。' },
  '神态从容': { id: 'F-08', text: '《冰鉴》谓“一身精神，具乎两目；一身骨相，具乎面部”，神态之静，古称有“涵养”。', src: '《冰鉴》神骨章', advice: '留出独处与整理的时间，让从容更稳定。' },
  '目光平和': { id: 'F-09', text: '眼神平和沉静，传统描述为“神内敛而不外露”，主内心稳定之态。', src: '《冰鉴》神骨章', advice: '在表达时多给出一点主动，别人更容易接住你的想法。' },
  '眉眼清疏': { id: 'F-10', text: '眉清目秀之象，古书多与“清明”“有条理”相联系，属中性描述。', src: '《神相全编》眉眼部（通行本题解）', advice: '把你观察到的东西记下来，条理是你的优势。' },
};
const SKIP_LABEL = '暂未观察到（跳过本题）';
const GENERIC_ITEM = { lead: '综合观察：', id: 'F-GEN', text: '这次没有命中具体的观察条目——这完全没问题。传统相学重“观其大概”，不妨下次照镜时先看三停是否匀称、神态是否放松。', src: '《冰鉴》神骨章 · 学习提示', advice: '观察本身比结论重要；给自己一点时间。' };
function faceCounts(answers) {
  const answered = QUESTIONS.filter((_, i) => (answers[i] ?? -1) >= 0).length;
  const skipped = Object.values(answers).filter((v) => v === -1).length;
  return { answered, skipped };
}
function computeFace(answers) {
  const picked = (i) => { const v = answers[i]; return v !== undefined && v >= 0 ? v : undefined; };
  const items = [];
  const add = (rule, lead) => { if (rule) items.push(Object.assign({ lead }, rule)); };
  const answerText = (i) => { const p = picked(i); return p !== undefined ? QUESTIONS[i].o[p] : null; };
  const t = picked(0);
  if (t === 0) add(FACE_RULES['三停上停'], `三停以${answerText(0)}为主：`);
  else if (t === 1) add(FACE_RULES['三停中停'], `三停以${answerText(0)}为主：`);
  else if (t === 2) add(FACE_RULES['三停下停'], `三停以${answerText(0)}为主：`);
  const f = picked(1);
  if (f === 0) add(FACE_RULES['脸型圆'], '脸型：');
  else if (f === 1) add(FACE_RULES['脸型方'], '脸型：');
  else if (f === 2) add(FACE_RULES['脸型长'], '脸型：');
  else if (f === 3) add(FACE_RULES['脸型鹅蛋'], '脸型：');
  if (picked(5) === 0) add(FACE_RULES['眉眼清疏'], '眉：');
  if (picked(12) === 0) add(FACE_RULES['神态从容'], '整体神态：');
  else if (picked(12) === 3) add(FACE_RULES['目光平和'], '整体神态：');
  if (items.length === 0) items.push(Object.assign({}, GENERIC_ITEM, { generic: true }));
  const c = faceCounts(answers);
  return { items, answers, skippedCount: c.skipped, answered: c.answered, ts: Date.now() };
}

/* ---------------- 岁序（v0.6.0 新增 · 草案 engine/sui.ts 的逻辑） ---------------- */
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const SX = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const NAYIN = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'];
const GAN_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const ZHI_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const ZHI_MONTH = ['冬月', '腊月', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月'];
/* 二十四节气表：由 build.mjs 从 src/data/solar-terms.json 注入（与产品同一份表，1900–2100，东八区按日） */
const TERMS = DATA.TERMS;
const TERM_NAMES = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
const JIE = { '立春': 2, '惊蛰': 3, '清明': 4, '立夏': 5, '芒种': 6, '小暑': 7, '立秋': 8, '白露': 9, '寒露': 10, '立冬': 11, '大雪': 0, '小寒': 1 };
function termList(year) {
  const row = TERMS[year];
  if (!row || row.length !== 96) return [];
  const out = [];
  for (let i = 0; i < 24; i++) { const md = row.slice(i * 4, i * 4 + 4); out.push({ name: TERM_NAMES[i], date: new Date(year, Number(md.slice(0, 2)) - 1, Number(md.slice(2, 4))) }); }
  return out;
}
function termDate(year, name) { const t = termList(year).find((x) => x.name === name); return t ? t.date : null; }
function gzOfIndex(i) {
  i = ((i % 60) + 60) % 60;
  return { idx: i, gz: GAN[i % 10] + ZHI[i % 12], gan: GAN[i % 10], zhi: ZHI[i % 12], ganIdx: i % 10, zhiIdx: i % 12, sx: SX[i % 12], nayin: NAYIN[Math.floor(i / 2)], ganWx: GAN_WX[i % 10], zhiWx: ZHI_WX[i % 12] };
}
function yearGZ(year) { return gzOfIndex((year - 4 + 60000) % 60); }
function suiYear(date) {
  const y = date.getFullYear();
  const lc = termDate(y, '立春');
  const gy = (lc && date.getTime() < lc.getTime()) ? y - 1 : y;
  return Object.assign({ year: gy, next: yearGZ(gy + 1) }, yearGZ(gy));
}
function suiMonth(date) {
  const y = date.getFullYear();
  const cands = [];
  [y - 1, y].forEach((yy) => termList(yy).forEach((t) => { if (t.name in JIE && t.date.getTime() <= date.getTime()) cands.push(t); }));
  cands.sort((a, b) => b.date - a.date);
  const jie = cands[0];
  const yg = suiYear(date);
  const firstGan = (yg.ganIdx % 5) * 2 + 2;
  const br = JIE[jie.name];
  const off = (br - 2 + 12) % 12;
  const ganIdx = (firstGan + off) % 10;
  return { gz: GAN[ganIdx] + ZHI[br], gan: GAN[ganIdx], zhi: ZHI[br], ganIdx, zhiIdx: br, jie: jie.name, monthName: ZHI_MONTH[br] };
}
function suiDay(date) {
  const t = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((t - Date.UTC(2000, 0, 1)) / 86400000);
  return gzOfIndex(54 + diff); // 锚点：2000-01-01 为戊午日
}
function suiTermNow(date) {
  const y = date.getFullYear();
  const all = [...termList(y - 1), ...termList(y), ...termList(y + 1)];
  const today = new Date(y, date.getMonth(), date.getDate());
  let cur = all[0], next = null;
  for (const t of all) { if (t.date.getTime() <= today.getTime()) cur = t; }
  for (const t of all) { if (t.date.getTime() > today.getTime()) { next = t; break; } }
  return { cur, next, days: next ? Math.round((next.date - today) / 86400000) : 0 };
}
const LIUHE = { 0: 1, 1: 0, 2: 11, 3: 10, 4: 9, 5: 8, 6: 7, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2 };
function birthSui(year, curYearGZ) {
  if (!(year >= 1900 && year <= 2100)) return null;
  const b = yearGZ(year);
  const diff = ((b.zhiIdx - curYearGZ.zhiIdx) % 12 + 12) % 12;
  let rel = '', text = '';
  if (diff === 0) { rel = '本命年'; text = `与今年同为${b.zhi}支，传统称「本命年」，也叫「值太岁」。`; }
  else if (diff === 6) { rel = '冲太岁'; text = `与今年${curYearGZ.zhi}支相差六位（${b.zhi}与${curYearGZ.zhi}相冲），传统称「冲太岁」。`; }
  else if (LIUHE[b.zhiIdx] === curYearGZ.zhiIdx) { rel = '六合'; text = `与今年${curYearGZ.zhi}支为六合（${b.zhi}与${curYearGZ.zhi}相合）。`; }
  else { rel = '无特殊关系'; text = `与今年${curYearGZ.zhi}支没有同支、相冲或六合的关系。`; }
  return Object.assign({ year }, b, { rel, text });
}

/* ---------------- 全局状态 ---------------- */
const S = {
  view: 'home',
  tab: 'home',
  ageAck: true,
  gateOpen: false, gateDenied: false,
  quiz: { idx: 0, answers: {}, started: false },
  faceResult: null,
  cast: { method: null, time: Date.now(), report: [null, null], numbers: [null, null], topic: '工作', matter: '', result: null },
  castGateAck: false, savedCast: false, shared: false, recBack: 'records',
  records: [],
  currentRec: null, filter: '全部',
  modal: null, toast: null,
  openSrc: null, fbNote: '', savedShow: false,
  ai: { key: false, provider: 'agnes', model: 'agnes-2.5-flash', allowMatter: false, confirmMatter: false, keyInput: '' },
  birthYear: '', yearSel: null,
  noteOn: true, recBackup: null,
};
let toastTimer = null;

/* ---------------- 通用工具 ---------------- */
const fmtTs = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const fmtDue = (ts) => { const d = new Date(ts); return `${d.getMonth() + 1}月${d.getDate()}日`; };
const fmtDay = (d) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const dtLocalInput = (dt) => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
const formatWhen = (dt) => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
function sanitizeNum(v) { const n = Number(v); if (!Number.isFinite(n)) return null; const f = Math.floor(n); if (f < 1 || f > 999) return null; return f; }
function randNum() { const b = new Uint32Array(1); crypto.getRandomValues(b); return (b[0] % 999) + 1; }
const methodLabel = (m) => (m === 'time' ? '时间起卦' : m === 'report' ? '报数起卦' : m === 'share' ? '分享回看' : '数字起卦');
const countDue = (records, now = Date.now()) => records.filter((r) => r.due && r.due <= now && !r.feedback).length;
const recById = (id) => S.records.find((r) => r.id === id);
const yaoName = (n) => ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][n - 1];
function drawHex(lines, moving, big) {
  const rows = lines.slice().reverse().map((v, ri) => {
    const idx = lines.length - ri;
    const inner = v ? '<i></i>' : '<i></i><i></i>';
    const mk = moving === idx ? `<span class="mk">动${big ? '·第' + idx + '爻' : ''}</span>` : '';
    return `<div class="yao ${v ? 'yang' : 'yin'}${moving === idx ? ' moving' : ''}">${inner}${mk}</div>`;
  }).join('');
  return `<div class="hexfig">${rows}</div>`;
}
function toast(msg) {
  S.toast = msg;
  if (toastTimer) clearTimeout(toastTimer);
  paint();
  toastTimer = setTimeout(() => { S.toast = null; const t = document.getElementById('toast'); if (t) t.classList.remove('show'); }, 2100);
}
function go(v) {
  S.view = v;
  if (v !== 'recordDetail') S.currentRec = null;
  if (v === 'home' || v === 'records' || v === 'about') S.tab = v;
  if (v !== 'hexResult' && v !== 'recordDetail') { S.openSrc = null; }
  paint();
  const m = document.getElementById('view');
  if (m) m.scrollTop = 0;
}
/** 进入起卦流程：未确认 18 岁则先弹年龄门（与 App 的 enterCastGate 一致） */
function enterCastGate() {
  if (!S.ageAck) S.gateOpen = true;
  S.cast.matter = '';
  S.castGateAck = false;
  go('castGate');
}

/* ---------------- 交互稿动作表（views.js / sui-views.js 里继续挂载） ---------------- */
const ACT = {};
const INP = {};
const CHG = {};
