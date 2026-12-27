/* =====================================================================
   views.js — 已有视图（与 src/App.tsx / src/pages/* / src/components/* 逐屏对齐）
   ===================================================================== */

const TITLES = {
  home: '问象 Wenxiang', faceIntro: '面相观察', faceQuiz: '面相观察', faceResult: '观察结果',
  castGate: '起卦之前', castPick: '起卦推演', castTime: '时间起卦', castReport: '报数起卦', castNumber: '数字起卦',
  hexResult: '卦象推演结果', records: '我的记录', recordDetail: '记录回看', about: '关于问象',
  yearIntro: '岁序观察', yearNow: '今日岁序', yearTerms: '二十四节气', yearReview: '年度复盘',
};
const TABS = [
  { id: 'home', label: '首页', icon: IC.home },
  { id: 'records', label: '记录', icon: IC.book },
  { id: 'about', label: '关于', icon: IC.about },
];
const LEGAL_TABS = [
  { key: 'privacy', label: '隐私政策' }, { key: 'terms', label: '用户协议' }, { key: 'pipia', label: '个人信息影响评估' },
];
const AI_PROVIDERS = [
  { id: 'agnes', label: 'Agnes AI', endpoint: 'https://apihub.agnes-ai.com/v1/chat/completions', consoleHost: 'platform.agnes-ai.com', note: '演示默认服务方', models: ['agnes-2.5-flash', 'agnes-3.0-flash', 'agnes-3.0-pro'] },
  { id: 'deepseek', label: 'DeepSeek', endpoint: 'https://api.deepseek.com/chat/completions', consoleHost: 'platform.deepseek.com', models: ['deepseek-chat'] },
  { id: 'qwen', label: '通义千问（DashScope 兼容）', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', consoleHost: 'bailian.console.aliyun.com', models: ['qwen-plus'] },
  { id: 'openai', label: 'OpenAI', endpoint: 'https://api.openai.com/v1/chat/completions', consoleHost: 'platform.openai.com', models: ['gpt-4o-mini'] },
  { id: 'openrouter', label: 'OpenRouter', endpoint: 'https://openrouter.ai/api/v1/chat/completions', consoleHost: 'openrouter.ai/keys', models: ['openai/gpt-4o-mini'] },
];
const providerLabel = (id) => (AI_PROVIDERS.find((p) => p.id === id) || AI_PROVIDERS[0]).label;
/* 来源登记：6 条（4 条既有 + 2 条岁序观察，与 src/data/sources.ts 一致） */
const SOURCES = [
  { id: 'zhouyi.yao', title: '《周易》卦辞与爻辞（通行本）', kind: '古籍原文', origin: '维基文库 · 朱熹《周易本义》系统通行本', note: '64 卦卦辞 + 384 条爻辞（每卦 6 爻）。仅做繁转简、清理维基标记与剥离“用九/用六”尾缀，不增删原文。' },
  { id: 'wenxiang.advice.v1', title: '问象断语库（原创 · 中性）', kind: '原创内容', origin: '问象编辑部', note: '64 卦 × 5 体用关系 × 6 类问事 = 1920 条。由「卦专属主题句 + 体用×话题中性句 + 体用动作建议」组成；不是古籍原文，不预测吉凶，不宣称准确率。' },
  { id: 'wenxiang.face.v1', title: '面相观察题目与规则条目（原创白话转述）', kind: '原创内容', origin: '问象编辑部', note: '15 道自述式题目 + 10 条规则条目（F-01–F-10）+ 1 条兜底（F-GEN）。条目内容为传统相学文献的白话转述与学习提示，出处栏标注所参照的文献篇章。' },
  { id: 'wenxiang.engine.v1', title: '梅花易数推演规则（确定性算法）', kind: '算法规则', origin: '问象推演规则 engine/meihua.ts', note: '先天八卦数 1–8、余 0 取 8 / 6；时间起卦取农历年月日时数，报数 / 数字起卦取两数；本卦 → 互卦 → 变卦，体用按动爻所在上下卦划分；每一步在 trace 中可复核。' },
  { id: 'wenxiang.sui.v1', title: '岁序观察：干支与节气常识（原创整理）', kind: '原创内容', origin: '问象编辑部', note: '干支纪年 / 纪月 / 纪日、生肖、纳音与二十四节气的通俗整理；只讲历法常识与时间记录方法，不评断好坏，不宣称准确率。' },
  { id: 'wenxiang.sui.engine.v1', title: '岁序换算规则（确定性算法）', kind: '算法规则', origin: '岁序规则 engine/sui.ts', note: '日干支以 2000-01-01 戊午为锚点按日序推算（公历日 00:00 换日）；年干支以立春换岁；月建按十二节令；节气日期取自内置 1900–2100 节气表（东八区，按日）。' },
];

/* ---------------- 壳 ---------------- */
const isMainView = () => S.view === 'home' || S.view === 'records' || S.view === 'about';
function goBack() {
  const v = S.view;
  if (v === 'faceQuiz' || v === 'faceResult' || v === 'faceIntro') return go('home');
  if (v === 'castGate') return go('home');
  if (v === 'castPick') return go('castGate');
  if (v === 'castTime' || v === 'castReport' || v === 'castNumber' || v === 'hexResult') return go('castPick');
  if (v === 'recordDetail') return go(S.recBack || 'records');
  if (v === 'yearIntro') return go('home');
  if (v === 'yearNow') return go('yearIntro');
  if (v === 'yearTerms' || v === 'yearReview') return go('yearNow');
  return go('home');
}
function topbarHtml() {
  if (isMainView()) {
    const seal = S.view === 'home' ? '<span class="seal sm">象</span>' : '';
    return `<header class="topbar" role="banner"><div class="side">${seal}</div><div class="ttl" aria-hidden="true"></div><div class="side"></div></header>`;
  }
  return `<header class="topbar" role="banner">
    <div class="side"><button type="button" class="back" aria-label="返回" data-act="back">${IC.back}</button></div>
    <div class="ttl">${TITLES[S.view]}</div>
    <div class="side"><button type="button" class="back home" aria-label="返回首页" title="返回首页" data-act="go" data-v="home">${IC.home}</button></div>
  </header>`;
}
function tabbarHtml() {
  return `<nav class="tabbar" aria-label="主导航">${TABS.map((t) => `<button type="button" class="tab ${S.tab === t.id ? 'on' : ''}" aria-current="${S.tab === t.id ? 'page' : 'false'}" data-act="tab" data-v="${t.id}">${t.icon}<span>${t.label}</span></button>`).join('')}</nav>`;
}
function gateHtml() {
  if (!S.gateOpen) return '';
  return `<div id="gate" class="open ${S.gateDenied ? 'denied' : ''}" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-desc">
    <div class="gmain">
      <div class="gseal seal" aria-hidden="true">象</div>
      <h2 id="gate-title">问象</h2>
      <div class="gtxt" id="gate-desc">本工具面向 <b>18 岁以上成年人</b>，内容为传统文化（《周易》与相术文献）的学习与自我复盘，不含预测、咨询或医疗建议。</div>
      <div class="gbtns">
        <button type="button" class="btn primary" data-act="gateAccept">我已满 18 岁，进入</button>
        <div class="btnrow" style="justify-content:center;margin-top:12px"><button type="button" class="gno" data-act="gateDeny">我未满 18 岁，或暂不继续</button></div>
      </div>
    </div>
    <div class="gdeny">
      <div class="gseal seal" aria-hidden="true">象</div>
      <h2>没关系</h2>
      <div class="gtxt">本工具面向 <b>18 岁以上成年人</b>设计。如你是未成年人，请由家长或老师陪同，在适合你的学习渠道了解传统文化。页面已停止，不会记录任何内容。</div>
      <div class="gbtns"><button type="button" class="btn primary" data-act="gateBack">返回，重新选择</button></div>
      <div class="gtxt" style="font-size:12px;margin-top:12px">点「返回」会回到上一个提示页，无需刷新浏览器。</div>
    </div>
  </div>`;
}

/* ---------------- 弹层 ---------------- */
function shareMockHtml(c) {
  return `<div class="sharecard-mock" aria-label="分享卡预览">
    <div class="sc-brand">问象 Wenxiang</div>
    <div class="sc-sub">传统文化学习与自我复盘工具</div>
    <div class="sc-hex">${drawHex(c.ben.lines, null)}</div>
    <div class="sc-name">${c.ben.name}</div>
    <div class="sc-meta">上${TRI[c.ben.upper].n} · 下${TRI[c.ben.lower].n} · 第 ${c.ben.no} 卦 · 动第 ${c.moving} 爻</div>
    <div class="sc-rel">体用关系 · ${c.tiYong.rel} · ${REL_TAG[c.tiYong.rel] || ''}</div>
    <div class="sc-gist">${c.ben.gist}</div>
    <div class="sc-qr" aria-hidden="true"></div>
    <div class="sc-qr-txt">扫码回看同一卦</div>
    <div class="sc-disc">仅供传统文化学习与自我复盘参考</div>
  </div>`;
}
function modalHtml() {
  const m = S.modal;
  if (!m) return '<div id="modal"></div>';
  let sheetCls = 'sheet', inner = '';
  if (m.kind === 'due') {
    sheetCls = 'sheet';
    inner = `<div class="grab" aria-hidden="true"></div>
      <h3 id="modal-title">什么时候回看这条记录？</h3>
      <p class="msub" id="modal-desc">到期后会在首页提醒你；只在本地留一个日期，不发通知。</p>
      <div class="sheetopts">
        <button type="button" class="sheetopt" data-act="dueSet" data-v="7" aria-label="设置 7 天后回看"><div><b>7 天后</b><br><span>短期的一个节律，看看变化</span></div><span aria-hidden="true">→</span></button>
        <button type="button" class="sheetopt" data-act="dueSet" data-v="30" aria-label="设置 30 天后回看"><div><b>30 天后</b><br><span>中期的回看，适合工作与关系</span></div><span aria-hidden="true">→</span></button>
        <div class="btnrow" style="margin-top:2px"><button type="button" class="btn soft" data-act="dueSet" data-v="0">暂不设置</button></div>
      </div>`;
  } else if (m.kind === 'delete') {
    inner = `<div class="grab" aria-hidden="true"></div>
      <div class="confirm-t" id="modal-title">删除这条记录？</div>
      <div class="confirm-d" id="modal-desc">删除后无法恢复；只影响本机这一条。</div>
      <div class="btnrow"><button type="button" class="btn ghost" data-act="closeModal">取消</button><button type="button" class="btn cinnabar" data-act="delConfirm" data-id="${m.recId}">删除</button></div>`;
  } else if (m.kind === 'clear') {
    inner = `<div class="grab" aria-hidden="true"></div>
      <div class="confirm-t" id="modal-title">清除全部记录？</div>
      <div class="confirm-d" id="modal-desc">将删除本机上全部 ${S.records.length} 条记录，无法恢复。</div>
      <div class="btnrow"><button type="button" class="btn ghost" data-act="closeModal">取消</button><button type="button" class="btn cinnabar" data-act="clearConfirm">清除全部</button></div>`;
  } else if (m.kind === 'wipe') {
    inner = `<div class="grab" aria-hidden="true"></div>
      <div class="confirm-t" id="modal-title">删除我的数据？</div>
      <div class="confirm-d" id="modal-desc">将清空本机上全部记录（当前 ${S.records.length} 条）以及引导状态，无法恢复。</div>
      <div class="btnrow"><button type="button" class="btn ghost" data-act="closeModal">取消</button><button type="button" class="btn cinnabar" data-act="wipeConfirm">确认删除</button></div>`;
  } else if (m.kind === 'share') {
    sheetCls = 'sheet share';
    const c = S.cast.result || (recById(m.recId) || {}).cast;
    inner = `<div class="grab" aria-hidden="true"></div>
      <div class="sheetbody">
        <h3 id="modal-title">分享这一卦</h3>
        <p class="msub" id="modal-desc">分享图只含卦象、一句中性提示、二维码与免责声明；<b>不含</b>你写下的所问之事与个人记录，卡面也不出现站点地址。图片在本机生成，不上传、不生成短链。</p>
        <div class="shareprev">${c ? shareMockHtml(c) : '<div class="sharewait">当前浏览器无法生成分享图，可直接使用下方文字分享。</div>'}</div>
        <div class="btnrow"><button type="button" class="btn primary" data-act="shareSave" aria-label="保存分享图（仅本机生成）">保存</button><button type="button" class="btn ghost" data-act="shareNative" aria-label="分享到微信等第三方应用">分享</button></div>
        <p class="tiny muted" style="text-align:center;margin-top:10px">仅供传统文化学习与自我复盘参考 · 「保存」直接存图；「分享」复制文案，可粘贴到微信等应用，图片请点「保存」</p>
      </div>
      <button type="button" class="sheetx" data-act="closeModal" aria-label="关闭分享面板">${IC.close}</button>`;
  } else if (m.kind === 'legal') {
    sheetCls = 'sheet legal';
    const doc = DATA.LEGAL[m.doc];
    inner = `<div class="grab" aria-hidden="true"></div>
      <div class="sheetbody legalbody">
        <h3 id="modal-title">${doc.title}</h3>
        <p class="msub" id="modal-desc">更新于 ${doc.updated}</p>
        <div class="legallead">${doc.lead}</div>
        ${doc.sections.map((s) => `<div class="legalsec"><h4>${s.h}</h4>${s.lines.map((l) => `<p>${l}</p>`).join('')}</div>`).join('')}
        <div class="legaltabs">${LEGAL_TABS.map((x) => `<button type="button" class="pill ${x.key === m.doc ? 'on' : ''}" data-act="legal" data-v="${x.key}">${x.label}</button>`).join('')}</div>
      </div>
      <button type="button" class="sheetx" data-act="closeModal" aria-label="关闭说明">${IC.close}</button>`;
  }
  return `<div id="modal" class="open">
    <div class="backdrop" data-act="closeModal" aria-hidden="true"></div>
    <div class="${sheetCls}" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-desc" tabindex="-1">${inner}</div>
  </div>`;
}

/* ================= 首页 ================= */
function VHome() {
  const due = countDue(S.records);
  return `<section class="hero">
      <div class="brandrow"><h1 class="bigname">问象</h1></div>
      <div class="en">Wenxiang · Study Notes</div>
      <p class="slogan">问象见微，事在人为。</p>
      <p class="lede">传统文化学习与自我复盘工具 · 数据只留在这台设备</p>
    </section>
    ${due > 0 ? `<button type="button" class="remind" aria-label="有 ${due} 条记录可回看" data-act="go" data-v="records"><span class="dot" aria-hidden="true"></span><b>有 ${due} 条记录可回看</b><span>· 看看当时想的和现在</span></button>` : ''}
    <div class="entries">
      <button type="button" class="entry face" data-act="go" data-v="faceIntro">
        <span class="stamp" aria-hidden="true">观</span>
        <div class="num">其一 · 观人</div>
        <div class="etitle">面相观察</div>
        <div class="edesc">15 道自述式题目，引导你观察三停、五官与神态，并附上中性的生活化建议。</div>
        <div class="arrow" aria-hidden="true">${IC.arrow}</div>
      </button>
      <button type="button" class="entry hex" data-act="enterCast">
        <span class="stamp" aria-hidden="true">易</span>
        <div class="num">其二 · 问事</div>
        <div class="etitle">起卦推演</div>
        <div class="edesc">梅花易数：时间、报数、数字三种起卦，给出本卦、互卦、变卦与体用关系。</div>
        <div class="arrow" aria-hidden="true">${IC.arrow}</div>
      </button>
      <button type="button" class="entry time" data-act="go" data-v="yearIntro">
        <span class="stamp" aria-hidden="true">岁</span>
        <div class="num">其三 · 观时</div>
        <div class="etitle">岁序观察</div>
        <div class="edesc">以干支与节气读时间：看今日岁序、今年干支与二十四节气，把这一年的记录归成时间轴。</div>
        <div class="arrow" aria-hidden="true">${IC.arrow}</div>
      </button>
    </div>
    <p class="footnote">仅供传统文化学习与自我复盘参考，不构成任何预测、医疗、投资或法律建议。</p>`;
}

/* ================= 面相观察：说明 / 问卷 / 结果 ================= */
function VFaceIntro() {
  const answered = Object.keys(S.quiz.answers).length;
  const hasProgress = S.quiz.started && answered > 0 && answered < QUESTIONS.length;
  return `<div class="facepage faceintro">
    <div class="pagehead">
      <div class="k">其一 · 观人</div>
      <h1>面相观察</h1>
      <p class="sub">一次面向自己的观察练习：照镜对照，凭观察作答。</p>
    </div>
    <div class="factrow">
      <div class="fact"><b>15 题</b><span>约 60–90 秒</span></div>
      <div class="fact"><b>4 类</b><span>三停 · 五岳<br>五官 · 神态</span></div>
      <div class="fact"><b>可跳过</b><span>没观察到的题</span></div>
    </div>
    <div class="card">
      <div class="kicker">你会经历</div>
      <ol class="steps">
        <li><span class="sn">一</span><div><b>看结构</b><span>按三停、五岳、五官、脸型和神态的题目逐项观察自己。</span></div></li>
        <li><span class="sn">二</span><div><b>读描述</b><span>每一段结果都附上传统文献出处；古人的说法与今天的白话对照着看。</span></div></li>
        <li><span class="sn">三</span><div><b>留记录</b><span>可选记入本地记录，回头对照自己的状态。</span></div></li>
      </ol>
    </div>
    <div class="notebox">涉及健康、病理的描述一概不作判断；对外貌、人格与价值不作评价。请以学习与自我观察的心态使用。</div>
    <button type="button" class="btn primary" data-act="startQuiz" aria-label="${hasProgress ? `继续上次，第 ${S.quiz.idx + 1} 题` : '开始观察'}">${hasProgress ? `继续上次 · 第 ${S.quiz.idx + 1} 题（共 ${QUESTIONS.length} 题）` : '开始观察'}</button>
    ${answered > 0 ? '<div class="btnrow"><button type="button" class="btn ghost" data-act="resetQuiz">重新开始</button></div>' : ''}
  </div>`;
}
function VFaceQuiz() {
  const i = S.quiz.idx, q = QUESTIONS[i], total = QUESTIONS.length;
  const picked = S.quiz.answers[i];
  const skipped = picked === -1;
  const pct = Math.round(((i + (picked !== undefined ? 1 : 0)) / total) * 100);
  const cnt = faceCounts(S.quiz.answers);
  const canNext = picked !== undefined;
  const last = i === total - 1;
  return `<div class="facepage facequiz">
    <div class="qmeta"><span>第 ${i + 1} / ${total} 题 · ${q.k}</span><span>${skipped ? '已跳过（可再答）' : picked === undefined ? '可跳过' : '已选择'}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <h1 class="qtitle">${q.k} · ${q.dim}</h1>
    <div class="qprompt" id="qPrompt">${q.q}</div>
    <div class="opts" role="radiogroup" aria-labelledby="qPrompt">
      ${q.o.map((t, oi) => `<button type="button" role="radio" aria-checked="${picked === oi}" class="opt ${picked === oi ? 'on' : ''}" data-act="ans" data-i="${oi}"><span class="dot" aria-hidden="true"></span>${t}</button>`).join('')}
      ${skipped
        ? `<button type="button" role="radio" aria-checked="true" class="opt skip on" data-act="unskip"><span class="dot" aria-hidden="true"></span>${SKIP_LABEL}</button>`
        : `<button type="button" role="radio" aria-checked="false" class="opt skip" data-act="skip"><span class="dot" aria-hidden="true"></span>${SKIP_LABEL}</button>`}
    </div>
    <div class="quiznav">
      <button type="button" class="btn ghost prev" ${i === 0 ? 'disabled' : ''} aria-label="上一题" data-act="prevQ">${IC.back}</button>
      <button type="button" class="btn primary next" ${canNext ? '' : 'disabled'} data-act="nextQ">${last ? '查看观察结果' : '下一题'}</button>
    </div>
    <p class="tiny muted quizhint">已答 ${cnt.answered} / ${total} 题，已跳过 ${cnt.skipped} 题；跳过的题不会带来任何结果，随时可回上一题补答。</p>
  </div>`;
}
function VFaceResult() {
  const fr = S.faceResult;
  if (!fr) return '<div class="empty"><b>还没有观察结果</b></div>';
  const uniqAdvices = [...new Set(fr.items.map((x) => x.advice).filter(Boolean))].slice(0, 3);
  return `<div class="facepage faceresult">
    <div class="pagehead">
      <div class="k">观察结果</div>
      <h1>这是你此刻看到的“象”</h1>
      <p class="sub">基于你的自述观察整理，不是对你的评价。${fr.skippedCount ? `（本次跳过 ${fr.skippedCount} 题，不参与结果）` : ''}</p>
    </div>
    <div class="sec">
      <div class="sh"><span class="no">01</span><h3>结构与特征</h3><span class="line"></span></div>
      <div class="card" style="padding:4px 16px">
        ${fr.items.map((it, idx) => {
          const key = it.id + idx, open = S.openSrc === key;
          return `<div class="itemrow">
            <div class="t"><b>${it.lead}</b>${it.text}</div>
            <div class="meta"><span class="qtag">${it.id}</span><button type="button" class="srcbtn" aria-expanded="${open}" aria-label="出处 · ${it.src.split('·')[0].trim()}" data-act="src" data-k="${key}">出处 · ${it.src.split('·')[0].trim()}</button></div>
            <div class="srcnote ${open ? 'open' : ''}">${it.src}　｜　规则条目 ${it.id}（原创白话转述，非古籍原文）</div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="sec">
      <div class="sh"><span class="no">02</span><h3>可以试试</h3><span class="line"></span></div>
      <ul class="points">${uniqAdvices.map((x) => `<li><span class="bull"></span><span>${x}</span></li>`).join('')}</ul>
    </div>
    <div class="disclaimerline">本页基于你的自述按规则模板整理，仅作传统文化学习与自我观察参考，不构成医疗、心理或任何决策建议；不对你的外貌、人格与价值作评价。</div>
    <div class="btnrow" style="margin-top:18px">
      <button type="button" class="btn ghost" data-act="saveFace">记入我的记录</button>
      <button type="button" class="btn primary" data-act="enterCast">起一卦对照</button>
    </div>
  </div>`;
}

/* ================= 起卦之前 / 起卦方式 / 三种起卦 ================= */
function VCastGate() {
  const ack = S.castGateAck, matter = S.cast.matter;
  const ok = ack && matter.trim().length >= 2;
  return `<div class="gatepage">
    <div class="pagehead gatehead">
      <h1 class="sr-only">起卦之前</h1>
      <p class="sub">先确认三不占，再写下这一次要问的事（不会缓存）。</p>
    </div>
    <div class="gate-tiles" role="group" aria-label="三不占">
      <div class="gate-tile"><span class="gi-no" aria-hidden="true">一</span><b>无事不起卦</b><span>先写下真正想问的事</span></div>
      <div class="gate-tile"><span class="gi-no" aria-hidden="true">二</span><b>不信不起卦</b><span>不信这套规则就别勉强</span></div>
      <div class="gate-tile"><span class="gi-no" aria-hidden="true">三</span><b>心不诚不起卦</b><span>只是好奇试探，改日再来</span></div>
    </div>
    <div class="gate-form">
      <label class="sectlabel gate-label" for="matterInput"><span>我想问的事（一句话，仅存本机）</span><span class="tiny">必填 · 每次重填</span></label>
      <div class="field"><input id="matterInput" class="matter" type="text" maxlength="60" placeholder="例如：这次要不要换工作？" value="${esc(matter)}" data-inp="matter" aria-required="true" aria-describedby="matterHint" autocomplete="off"></div>
      <p class="tiny muted gate-hint" id="matterHint">${matter.trim().length >= 2 ? '已记下这一次要问的事，起卦后不可改。' : '至少 2 个字；每次起卦都会清空重来。'}</p>
      <button type="button" role="checkbox" aria-checked="${ack}" class="opt gate-ack ${ack ? 'on' : ''}" data-act="gateAck"><span class="dot" aria-hidden="true"></span><span>想清楚了，诚心起这一卦，不预设答案。</span></button>
    </div>
    <div class="gate-actions">
      <div class="cta gate-cta"><button type="button" class="btn primary" id="gateBtn" ${ok ? '' : 'disabled'} data-act="gateProceed">三不占已确认，选择起卦方式</button></div>
      <div class="gate-foot"><button type="button" class="linkbtn" data-act="go" data-v="home">暂不起卦，回首页</button></div>
    </div>
    <p class="disclaimerline gate-disc">三不占为传统规约提醒；本工具不提供预测或化解服务。</p>
  </div>`;
}
function VCastPick() {
  const matter = S.cast.matter;
  const cards = [
    { id: 'time', t: '时间起卦', d: '以此刻（可手改）的农历年、月、日、时起卦；约 20 秒。', tag: '当下', icon: '时' },
    { id: 'report', t: '报数起卦', d: '心里想一件事，随口报两个 1–999 的数；约 20 秒。', tag: '问事', icon: '数' },
    { id: 'number', t: '数字起卦', d: '直接输入两个 1–999 的数字来起卦；约 20 秒。', tag: '自定', icon: '几' },
  ];
  return `<div class="pagehead">
      <div class="k">其二 · 问事</div>
      <h1>梅花易数</h1>
      <p class="sub">三不占已确认 · 所问「${esc(matter.slice(0, 40))}${matter.length > 40 ? '…' : ''}」。选一种方式起卦，结果会给出本卦、互卦、变卦与体用关系，每一步都可复核。</p>
    </div>
    <div class="entries" style="margin-top:16px">
      ${cards.map((c) => `<button type="button" class="card" aria-label="选择${c.t}" style="text-align:left;cursor:pointer;position:relative;padding:18px 18px 16px" data-act="pick" data-v="${c.id}">
        <div class="num kicker" style="opacity:1">${c.icon} · ${c.tag}</div>
        <div class="etitle serif" style="font-size:21px;margin-top:6px;font-weight:700">${c.t}</div>
        <div class="small muted" style="margin-top:5px;padding-right:34px">${c.d}</div>
        <div style="position:absolute;right:14px;bottom:14px;width:34px;height:34px;border-radius:50%;background:var(--paper2);display:grid;place-items:center;color:var(--ink)">${IC.arrow}</div>
      </button>`).join('')}
    </div>
    <p class="tiny muted" style="text-align:center;margin-top:18px">三种方式同为传统梅花易数起卦法；规则与算例见“关于 → 算法口径”。</p>`;
}
function topicPillsHtml() {
  return `<div class="pills" id="topicPills" role="radiogroup" aria-label="这件事更接近哪一类？">${TOPICS.map((t) => `<button type="button" role="radio" aria-checked="${S.cast.topic === t}" class="pill ${S.cast.topic === t ? 'on' : ''}" data-act="topic" data-v="${t}">${t}</button>`).join('')}</div>`;
}
function VCastTime() {
  const dt = new Date(S.cast.time);
  let preview = null, err = false;
  try {
    const c = castByTime(dt);
    preview = {
      lunar: c.meta.lunar || '', yearBranch: c.meta.yearBranch || '', month: c.meta.month || '', day: c.meta.day || '', hourBranch: c.meta.hourBranch || '',
      upper: `${TRI[c.ben.upper].n}${TRI[c.ben.upper].nat}`, lower: `${TRI[c.ben.lower].n}${TRI[c.ben.lower].nat}`, moving: c.moving,
    };
  } catch (e) { err = true; }
  return `<div class="pagehead"><div class="k">梅花易数 · 时间起卦</div><h1>以此时起卦</h1><p class="sub">默认取你此刻的本地时间，也可以手动改为想问事的时刻。</p></div>
    <div class="sectlabel"><label for="timeInput">起卦时间</label><button type="button" class="linkbtn" aria-label="用此刻" data-act="useNow">用此刻</button></div>
    <div class="field"><input id="timeInput" type="datetime-local" value="${dtLocalInput(dt)}" data-inp="castTime"></div>
    ${err || !preview ? `<div class="readout"><div class="r"><span>农历换算不可用</span><b>请检查浏览器或改用数字起卦</b></div></div>` : `<div class="readout">
      <div class="r"><span>公历</span><b>${formatWhen(dt)}</b></div>
      <div class="r"><span>农历</span><b>${preview.lunar}</b></div>
      <div class="r"><span>年支 / 月 / 日 / 时支</span><b>${preview.yearBranch} · ${preview.month} · ${preview.day} · ${preview.hourBranch}</b></div>
      <div class="r"><span>预排（未定）</span><b style="color:var(--cinnabar)">上卦 ${preview.upper} · 下卦 ${preview.lower} · 动爻 第${preview.moving}爻</b></div>
    </div>`}
    <div class="sectlabel"><span>这件事更接近哪一类？</span><span class="tiny">影响解读侧重，不影响起卦</span></div>
    ${topicPillsHtml()}
    <div class="notebox">起卦后结果确定，不可修改；若想重摇，请回到上一步重新选择。</div>
    <div class="cta"><button type="button" class="btn primary" id="timeCastBtn" data-act="doCastTime">以此时间起卦</button></div>`;
}
function VCastReport() {
  const [ra, rb] = S.cast.report;
  const ok = ra !== null && rb !== null;
  const preview = ok ? castByNumbers(ra, rb, 'report') : null;
  const fieldErr = (v) => v !== '' && sanitizeNum(v) === null;
  return `<div class="pagehead"><div class="k">梅花易数 · 报数起卦</div><h1>随口报两个数</h1><p class="sub">心里想着一件事，随口说出两个 1–999 的整数，填在下面。</p></div>
    <div class="row2">
      <div class="field ${fieldErr(String(ra ?? '')) ? 'err' : ''}">
        <label for="repA">第一个数</label>
        <input id="repA" type="number" inputmode="numeric" min="1" max="999" placeholder="1–999" value="${ra ?? ''}" data-inp="repA" aria-describedby="repAHint">
        <div class="msg" id="repAHint">${ra !== null ? `已输入 ${ra}` : '请输入 1–999 的整数'}</div>
      </div>
      <div class="field ${fieldErr(String(rb ?? '')) ? 'err' : ''}">
        <label for="repB">第二个数</label>
        <input id="repB" type="number" inputmode="numeric" min="1" max="999" placeholder="1–999" value="${rb ?? ''}" data-inp="repB" aria-describedby="repBHint">
        <div class="msg" id="repBHint">${rb !== null ? `已输入 ${rb}` : '请输入 1–999 的整数'}</div>
      </div>
    </div>
    <button type="button" class="linkbtn" aria-label="随机取两个数" data-act="randReport" style="text-decoration-thickness:1px">想不出来？让页面帮你随机取两个数（浏览器安全随机源，可手改）</button>
    ${preview ? `<div class="readout">
      <div class="r"><span>上卦</span><b>${TRI[preview.ben.upper].n}${TRI[preview.ben.upper].nat}</b></div>
      <div class="r"><span>下卦</span><b>${TRI[preview.ben.lower].n}${TRI[preview.ben.lower].nat}</b></div>
      <div class="r"><span>动爻</span><b style="color:var(--cinnabar)">第 ${preview.moving} 爻</b></div>
    </div>` : ''}
    <div class="sectlabel"><span>这件事更接近哪一类？</span></div>
    ${topicPillsHtml()}
    <div class="cta"><button type="button" class="btn primary" id="repBtn" ${ok ? '' : 'disabled'} data-act="doCastReport">起卦</button></div>`;
}
function VCastNumber() {
  const [na, nb] = S.cast.numbers;
  const ok = na !== null && nb !== null;
  const preview = ok ? castByNumbers(na, nb, 'number') : null;
  const fieldErr = (v) => v !== '' && sanitizeNum(v) === null;
  return `<div class="pagehead"><div class="k">梅花易数 · 数字起卦</div><h1>输入两个数字</h1><p class="sub">任意两个 1–999 的整数都可以；它们会按除八、除六的规则化为卦。</p></div>
    <div class="row2">
      <div class="field ${fieldErr(String(na ?? '')) ? 'err' : ''}"><label for="numA">上卦数</label><input id="numA" type="number" inputmode="numeric" min="1" max="999" placeholder="1–999" value="${na ?? ''}" data-inp="numA" aria-describedby="numHint"></div>
      <div class="field ${fieldErr(String(nb ?? '')) ? 'err' : ''}"><label for="numB">下卦数</label><input id="numB" type="number" inputmode="numeric" min="1" max="999" placeholder="1–999" value="${nb ?? ''}" data-inp="numB" aria-describedby="numHint"></div>
    </div>
    <p class="tiny muted" id="numHint">上卦数 ÷ 8 的余数定上卦，下卦数 ÷ 8 的余数定下卦，两数之和 ÷ 6 的余数定动爻（余 0 取 8 / 6）。</p>
    ${preview ? `<div class="readout">
      <div class="r"><span>上卦</span><b>${TRI[preview.ben.upper].n}${TRI[preview.ben.upper].nat}</b></div>
      <div class="r"><span>下卦</span><b>${TRI[preview.ben.lower].n}${TRI[preview.ben.lower].nat}</b></div>
      <div class="r"><span>动爻</span><b style="color:var(--cinnabar)">第 ${preview.moving} 爻</b></div>
    </div>` : ''}
    <div class="sectlabel"><span>这件事更接近哪一类？</span></div>
    ${topicPillsHtml()}
    <div class="cta"><button type="button" class="btn primary" id="numBtn" ${ok ? '' : 'disabled'} data-act="doCastNumber">起卦</button></div>`;
}

/* ================= 卦象结果 ================= */
function genAiId() {
  const cs = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = new Uint32Array(8); crypto.getRandomValues(b);
  let s = 'WX-'; for (let i = 0; i < 8; i++) s += cs[b[i] % cs.length];
  return s;
}
function aiSectionHtml(c, rd) {
  const ai = S.ai;
  const demo = buildAiDemo(c, rd);
  const res = S.ai.result;
  const badge = res ? AI_LABEL : AI_DEMO_BADGE;
  let body;
  if (ai.key) {
    if (res) {
      body = `<div class="llmcard">
        <div class="llmrow"><span>编号 <code class="aiid">${res.aiId}</code></span><span class="tiny muted">${res.providerLabel} · ${res.model}</span></div>
        <p class="llmtext">${esc(res.text)}</p>
        <p class="llmnote">表达层由 AI 润色（你的 Key 直连 ${res.providerLabel}，不经过本站服务器）；事实层与出处由引擎确定。随记录保存时只保存在本机，不进入分享卡。</p>
        <div class="btnrow" style="margin-top:10px"><button type="button" class="btn ghost sm" data-act="aiCopy">复制带编号文案</button><button type="button" class="btn ghost sm" data-act="aiRun">重新生成</button></div>
      </div>`;
    } else {
      body = `<div class="llmcard">
        <p class="llmnote" style="margin-bottom:8px">已配置 ${providerLabel(ai.provider)}（Key 仅在本次页面内存，刷新即失效）。点击按钮才发一次请求；不点击不会联网。</p>
        <p class="tiny muted">将发送：卦象事实 + 规则层解读${ai.allowMatter && c.matter ? ' + 你开启的所问之事' : '（不含所问之事、问卷答案、复盘文字或日期）'}。AI 只改写表达，不改变卦象与出处。</p>
        <div class="btnrow" style="margin-top:10px;align-items:center"><button type="button" class="btn soft sm" data-act="aiRun">用 AI 改写表达</button>${ai.allowMatter && c.matter ? '<span class="tiny muted">本次将发送所问之事</span>' : ''}</div>
      </div>`;
    }
  } else {
    body = `<div class="llmcard">
      <p class="llmtext">${esc(demo.text)}</p>
      <p class="tiny muted">${demo.notice}在「关于 → AI 辅助表达」填入你自己的 Key（仅存内存）后，可在这里点按钮改写一次；不填则一直保留演示文案。</p>
    </div>`;
  }
  return `<div class="sec"><div class="sh"><span class="no">02</span><h3>AI 辅助表达</h3><span class="line"></span><span class="llmbadge">${badge}</span></div>${body}</div>`;
}
function relCardHtml(c, rd, chips) {
  return `<div class="relcard">
    <div class="lab">体用关系 · 本卦</div>
    <div class="rel">${c.tiYong.rel}<small>体 ${c.tiYong.tiName}${c.tiYong.tiWx} · 用 ${c.tiYong.yongName}${c.tiYong.yongWx}</small></div>
    <div class="onedesc">${rd.p0}</div>
    <div class="reltags"><span class="reltag">${REL_TAG[c.tiYong.rel] || '关系标签'}</span></div>
    ${chips ? `<div class="chips">${chips}</div>` : ''}
    <div class="rope"></div><div class="rope2"></div>
  </div>`;
}
function VHexResult() {
  const c = S.cast.result;
  if (!c) return `<div class="empty"><b>还没有卦象</b><div class="btnrow" style="justify-content:center"><button type="button" class="btn primary" data-act="go" data-v="castPick">去起一卦</button></div></div>`;
  const rd = buildReading(c, c.topic || '工作');
  const shared = S.shared;
  const chips = `<span class="chip">动爻 · ${yaoName(c.moving)}</span>${shared ? '<span class="chip">分享回看 · 未含所问之事</span>' : `<span class="chip">问事 · ${c.topic || '工作'}</span>`}${c.matter ? `<span class="chip">所问 · ${esc(c.matter)}</span>` : ''}`;
  const yaoRec = DATA.YAO[c.ben.no - 1] || { yao: [] };
  const yaoRaw = yaoRec.yao[c.moving - 1] || '';
  const yaoTitle = (yaoRaw.match(/^(初[六九]|[九六][二三四五]|上[六九])/) || [''])[0];
  const yaoText = yaoRaw.replace(/^(初[六九]|[九六][二三四五]|上[六九])[:：，、]\s*/, '');
  return `<div class="rhero">
      <div class="rk">梅花易数 · ${methodLabel(c.meta.method)}</div>
      <div class="hexbig">${drawHex(c.ben.lines, c.moving, true)}</div>
      <div class="hexcaption"><h1 class="hn">${c.ben.name}</h1><div class="hs">上${TRI[c.ben.upper].n}${TRI[c.ben.upper].nat} · 下${TRI[c.ben.lower].n}${TRI[c.ben.lower].nat}　第 ${c.ben.no} 卦</div></div>
    </div>
    ${relCardHtml(c, rd, chips)}
    ${c.matter ? `<div class="card" style="padding:11px 14px;margin-top:12px"><span class="tiny muted">你起卦前写下的所问之事 · </span><b style="font-family:var(--serif);font-size:15px">${esc(c.matter)}</b></div>` : ''}
    <div class="triad">
      <div class="col"><div class="role">本卦</div>${drawHex(c.ben.lines, c.moving)}<div class="hname">${c.ben.name}</div><div class="hsub">上${TRI[c.ben.upper].n} 下${TRI[c.ben.lower].n}</div></div>
      <div class="col"><div class="role">互卦</div>${drawHex(c.hu.lines, null)}<div class="hname">${c.hu.name}</div><div class="hsub">上${TRI[c.hu.upper].n} 下${TRI[c.hu.lower].n}</div></div>
      <div class="col"><div class="role">变卦</div>${drawHex(c.bian.lines, c.moving)}<div class="hname">${c.bian.name}</div><div class="hsub">上${TRI[c.bian.upper].n} 下${TRI[c.bian.lower].n}</div></div>
    </div>
    <div class="sec">
      <div class="sh"><span class="no">01</span><h3>给你的复盘提示</h3><span class="line"></span></div>
      <ul class="points">${rd.points.map((p) => `<li><span class="bull"></span><span>${p}</span></li>`).join('')}</ul>
      <p class="srcline">出处 · 原创中性提示 <code>${rd.sourceId || 'wenxiang.advice.v1'}</code>（非古籍原文）；卦辞与爻辞为公版《周易》原文 <code>zhouyi.yao</code></p>
      <div class="glosstip"><b>怎么读：</b>本卦像“事情的起手式”，互卦像“过程中的内里”，变卦像“变化的去向”；体用关系说的是“自己”与“眼下这件事”的力气对比。</div>
    </div>
    ${aiSectionHtml(c, rd)}
    <div class="sec">
      <div class="sh"><span class="no">03</span><h3>原文与出处</h3><span class="line"></span></div>
      <details class="fold"><summary>本卦 ${c.ben.name} · 卦辞<span class="chev">${IC.chev}</span></summary><div class="fbody"><p class="quote">「${c.ben.guaCi}」</p><p class="tiny muted">《周易·${c.ben.name}》卦辞（公版底本）｜ ${c.ben.name}为第 ${c.ben.no} 卦</p></div></details>
      <details class="fold"><summary>动爻 ${yaoName(c.moving)} · 爻辞原文<span class="chev">${IC.chev}</span></summary><div class="fbody"><p class="quote">「${yaoText || '（暂缺）'}」</p><p class="tiny muted">《周易·${c.ben.name}》${yaoTitle || `第 ${c.moving} 爻`}　·　《周易》通行本（朱熹《周易本义》系统）· 维基文库</p><p class="tiny muted">此爻为本次动爻，是整卦的“变化之眼”；变卦 ${c.bian.name} 即由此爻阴阳互变而来。</p></div></details>
      <details class="fold"><summary>推演过程 · 每一步都可复核<span class="chev">${IC.chev}</span></summary><div class="fbody"><ol class="trace">${c.trace.map((t, i) => `<li data-i="${i + 1}">${t}</li>`).join('')}</ol></div></details>
    </div>
    <div class="disclaimerline">本页为传统文化规则推演与原文引用，仅供学习与自我复盘参考，不构成预测、医疗、投资、法律或心理建议，不构成任何准确率承诺。请勿作为重要决策的唯一依据。</div>
    ${shared ? '<div class="notebox">这一卦来自分享卡：所问之事与话题没有随分享传递，也不会记入你的记录。想按自己的事问一卦，点下方「我也起一卦」。</div>' : ''}
    <div class="btnrow" style="margin-top:18px">
      ${shared ? '' : '<button type="button" class="btn ghost" data-act="saveCast">记入我的记录</button>'}
      <button type="button" class="btn primary" data-act="enterCast">${shared ? '我也起一卦' : '再起一卦'}</button>
    </div>
    ${shared ? '' : `<div class="btnrow" style="margin-top:10px"><button type="button" class="btn soft" data-act="share" aria-label="生成分享卡（仅本机，不含所问之事）"><span style="width:18px;height:18px;display:inline-block" aria-hidden="true">${IC.share}</span>生成分享卡</button></div>
      <p class="tiny muted" style="text-align:center;margin-top:8px">分享卡在本机生成：只含卦象、二维码（仅卦序与动爻）、一句中性提示与免责声明；不含所问之事，不上传，卡面不出现站点地址。在微信里长按图片即可转发给好友。</p>`}`;
}

/* ================= 我的记录 / 记录回看 ================= */
function VRecords() {
  const recs = S.records;
  const now = Date.now();
  const list = recs.filter((r) => S.filter === '全部' || r.type === S.filter);
  return `<div class="rhead"><h1>我的记录</h1><button type="button" class="linkbtn red" aria-label="清除全部记录" data-act="askClear">清除全部</button></div>
    <div class="filters" role="group" aria-label="记录筛选">
      ${['全部', '卦象', '面相'].map((f) => `<button type="button" aria-pressed="${S.filter === f}" class="pill ${S.filter === f ? 'on' : ''}" data-act="filter" data-v="${f}">${f}</button>`).join('')}
      <span class="grow"></span><span class="tiny muted">${recs.length} 条 · 仅本机</span>
    </div>
    ${list.length ? `<div class="reclist">${list.map((r) => {
      const dueNow = r.due && r.due <= now && !r.feedback;
      const dueSoon = r.due && r.due > now;
      const aria = `打开记录：${r.type === '卦象' ? r.title : '面相观察'}，${fmtTs(r.ts)}，${r.summary}${r.feedback ? `，已回填 ${r.feedback}` : ''}`;
      return `<div class="rec ${dueNow ? 'due' : ''}" data-act="openRec" data-id="${r.id}" role="button" tabindex="0" aria-label="${aria}">
        <div class="rtop"><span class="rkind ${r.type === '面相' ? 'face' : 'hex'}">${r.type}</span><span class="rdate">${fmtTs(r.ts)}</span></div>
        <div class="rtitle">${r.type === '卦象' ? r.title : '面相观察'}</div>
        <div class="rsum">${r.summary}</div>
        <div class="rfoot">
          ${dueNow ? '<span class="dueTag">可回看</span>' : ''}
          ${r.feedback ? `<span class="fbTag">已回填 · ${r.feedback}</span>` : ''}
          ${dueSoon ? `<span>${fmtDue(r.due)} 回看</span>` : ''}
          ${!r.due ? '<span>未设回看</span>' : ''}
        </div>
        <button type="button" class="del" aria-label="删除记录：${r.title || r.type}" data-act="askDelete" data-id="${r.id}">${IC.trash}</button>
      </div>`;
    }).join('')}</div>` : `<div class="empty"><div class="ic" aria-hidden="true">象</div><b>还没有记录</b><p>从一次面相观察或一卦开始。记录只存在这台设备里，别人看不到。</p><button type="button" class="btn primary" data-act="go" data-v="home">回首页开始</button></div>`}
    <p class="footnote" style="text-align:left;margin-top:20px">记录保存在你当前浏览器的本地存储中；换设备或清除浏览器数据后会消失。可在“关于 → 删除我的数据”一键清空。</p>`;
}
function VRecordDetail() {
  const r = recById(S.currentRec);
  if (!r) return '<div class="empty"><b>这条记录不存在了</b></div>';
  const fb = ['更顺', '差不多', '更费劲', '无变化'];
  let body = '';
  if (r.type === '卦象' && r.cast && r.reading) {
    const c = r.cast, rd = r.reading;
    body = `<div class="rhero">
        <div class="rk">卦象记录 · ${methodLabel(c.meta.method)}</div>
        <div class="hexbig">${drawHex(c.ben.lines, c.moving, true)}</div>
        <div class="hexcaption"><h1 class="hn">${c.ben.name}</h1><div class="hs">上${TRI[c.ben.upper].n} 下${TRI[c.ben.lower].n}　第 ${c.ben.no} 卦</div></div>
      </div>
      ${c.matter ? `<div class="card" style="padding:11px 14px;margin-top:10px"><span class="tiny muted">当时所问 · </span><b style="font-family:var(--serif);font-size:14px">${esc(c.matter)}</b></div>` : ''}
      ${relCardHtml(c, rd, '')}
      <div class="sec"><div class="sh"><span class="no">01</span><h3>当时的复盘提示</h3><span class="line"></span></div>
        <ul class="points">${rd.points.map((p) => `<li><span class="bull"></span><span>${p}</span></li>`).join('')}</ul>
        <p class="srcline">出处 · 原创中性提示 <code>${rd.sourceId || 'wenxiang.advice.v1'}</code>（非古籍原文）；卦辞与推演为公版《周易》原文 <code>zhouyi.yao</code></p>
      </div>
      ${r.ai ? `<div class="sec"><div class="sh"><span class="no">02</span><h3>AI 辅助表达（生成时）</h3><span class="line"></span><span class="llmbadge">${r.ai.label}</span></div>
        <div class="llmcard">
          <div class="llmrow"><span>编号 <code class="aiid">${r.ai.aiId}</code></span><span class="tiny muted">${r.ai.providerLabel} · ${r.ai.model}</span></div>
          <p class="llmtext">${esc(r.ai.text)}</p>
          <p class="llmnote">表达层由 AI 润色，事实层与出处由引擎确定；该文案为生成当时保存的结果，不进入分享卡，Key 不随记录保存。</p>
        </div>
      </div>` : ''}
      <div class="sec"><div class="sh"><span class="no">${r.ai ? '03' : '02'}</span><h3>原文与推演</h3><span class="line"></span></div>
        <details class="fold"><summary>本卦 ${c.ben.name} · 卦辞<span class="chev">${IC.chev}</span></summary><div class="fbody"><p class="quote">「${c.ben.guaCi}」</p><p class="tiny muted">《周易·${c.ben.name}》卦辞（公版底本）</p></div></details>
        <details class="fold"><summary>推演过程 · 每一步都可复核<span class="chev">${IC.chev}</span></summary><div class="fbody"><ol class="trace">${c.trace.map((t, i) => `<li data-i="${i + 1}">${t}</li>`).join('')}</ol></div></details>
      </div>`;
  } else if (r.face) {
    body = `<div class="pagehead"><div class="k">面相记录</div><h1>当时的观察</h1><p class="sub">${fmtTs(r.ts)}${r.face.skippedCount ? ` · 跳过 ${r.face.skippedCount} 题` : ''}</p></div>
      <div class="card" style="padding:4px 16px">
        ${r.face.items.map((it, idx) => {
          const key = it.id + idx, open = S.openSrc === key;
          return `<div class="itemrow">
            <div class="t"><b>${it.lead}</b>${it.text}</div>
            <div class="meta"><span class="qtag">${it.id}</span><button type="button" class="srcbtn" aria-expanded="${open}" aria-label="出处 · ${it.src.split('·')[0].trim()}" data-act="src" data-k="${key}">出处 · ${it.src.split('·')[0].trim()}</button></div>
            <div class="srcnote ${open ? 'open' : ''}">${it.src}　｜　规则条目 ${it.id}（原创白话转述，非古籍原文）</div>
          </div>`;
        }).join('')}
      </div>`;
  }
  return `${body}
    <div class="fbcard">
      <h3>后来怎样了？</h3>
      <p class="tiny muted" style="margin-top:4px">给未来的自己留一条回看记录（只存本机）。</p>
      <div class="fbopts" role="group" aria-label="回看结果">${fb.map((f) => `<button type="button" aria-pressed="${r.feedback === f}" class="pill ${r.feedback === f ? 'on' : ''}" data-act="fb" data-v="${f}">${f}</button>`).join('')}</div>
      <label class="sr-only" for="fbNote">想补充一句话吗？（可选，仅本机保存）</label>
      <textarea id="fbNote" class="textarea-note" placeholder="想补充一句话吗？（可选，仅本机保存）" data-inp="fbNote">${esc(S.fbNote)}</textarea>
      <div class="btnrow" style="margin-top:10px"><button type="button" class="btn soft" data-act="saveNote">保存这句话</button></div>
      <div class="fbsaved" style="display:${S.savedShow ? 'block' : 'none'}">已保存在本机</div>
    </div>
    <p class="disclaimerline">回填仅用于你自己的复盘，不用于任何对外统计或准确率宣称。</p>`;
}

/* ================= 关于 ================= */
function VAbout() {
  const ai = S.ai;
  const prov = AI_PROVIDERS.find((p) => p.id === ai.provider) || AI_PROVIDERS[0];
  return `<div class="abouthero">
      <span class="seal bigseal">象</span>
      <h1>问象</h1>
      <div class="en">WENXIANG</div>
      <p class="sl">问象见微，事在人为。</p>
    </div>
    <div class="aboutsec">
      <h3>这是什么</h3>
      <p>问象是一个纯本地的传统文化学习与自我复盘工具：以特征问卷引导面相观察，以时间、报数、数字起卦推演梅花易数卦象，并留下可回看的记录。</p>
    </div>
    <div class="aboutsec">
      <h3>这不是什么</h3>
      <ul><li>不是预测服务、咨询服务，不提供任何医疗、投资、法律或心理建议；</li><li>不宣称任何准确率，不做任何“化解”“改运”类服务；</li><li>不对你的外貌、人格或价值做任何评价。</li></ul>
    </div>
    <div class="aboutsec">
      <h3>数据说明</h3>
      <ul><li>账号体系安排在后续版本；当前版本你的问卷答案、卦例与复盘内容只保存在这台设备的浏览器里，不上传；</li><li>本地数据可随时在下方一键清除；</li><li>无第三方追踪、无统计脚本。</li></ul>
      <div class="btnrow"><button type="button" class="btn ghost" aria-label="删除我的数据" data-act="askWipe">删除我的数据</button></div>
    </div>
    <div class="aboutsec">
      <h3>AI 辅助表达（自带 Key · BYOK）</h3>
      <p>已开启「AI 辅助表达」：<b>自带 Key（BYOK）</b>、<b>不使用代理</b>、<b>不自动请求</b>。只有你在结果页点击按钮时，浏览器才直连你选择的服务方（白名单 ${AI_PROVIDERS.length} 家，演示默认 Agnes AI）发送一次请求；不点击不会联网、不会发送任何数据。未填 Key 时结果页只显示本机规则模板改写的演示文案。</p>
      <div class="llmcard">
        <div class="llmrow"><b>接入方式</b><span class="llmbadge">BYOK · 直连模型方</span></div>
        <div class="llmrow" style="margin-top:8px"><span>本站代理</span><span class="tiny muted">未开放（不使用代理，无本站服务器中转）</span></div>
        <div class="llmrow" style="margin-top:8px"><span>Key 存储</span><span class="tiny muted">仅本次页面内存（刷新即失效，不落盘）</span></div>
        <div class="field" style="margin-top:12px">
          <label for="byokProvider">模型服务方（仅白名单可选）</label>
          <select id="byokProvider" class="byokselect" data-chg="provider">${AI_PROVIDERS.map((p) => `<option value="${p.id}" ${p.id === ai.provider ? 'selected' : ''}>${p.label}${p.note ? `（${p.note}）` : ''}</option>`).join('')}</select>
        </div>
        <div class="field">
          <label for="byokModel">模型</label>
          <select id="byokModel" class="byokselect" data-chg="model">${prov.models.map((m) => `<option value="${m}" ${m === ai.model ? 'selected' : ''}>${m}</option>`).join('')}</select>
        </div>
        <p class="tiny muted" style="margin-bottom:10px">端点固定为 <code>${prov.endpoint}</code>，不支持任意自定义地址；白名单以外的地址会被直接拒绝。控制台入口：<code>${prov.consoleHost}</code>。</p>
        <div class="field">
          <label for="byokKey">模型服务 Key（${prov.label} · 仅存内存）</label>
          <input id="byokKey" class="byokkey" type="password" autocomplete="off" spellcheck="false" placeholder="粘贴你自己的 API Key（仅保存在本次页面内存）" value="${esc(ai.keyInput)}" data-inp="byokKey">
        </div>
        <div class="btnrow">
          <button type="button" class="btn soft sm" data-act="saveKey" ${ai.keyInput.trim() ? '' : 'disabled'}>保存到本次会话</button>
          <button type="button" class="btn ghost sm" data-act="clearKey" ${ai.key ? '' : 'disabled'}>清除 Key</button>
        </div>
        <div class="llmrow" style="margin-top:10px"><span>当前 Key</span><span class="tiny muted">${ai.key ? '已设置（仅本次会话内存）' : '未设置 · 结果页显示演示文案'}</span></div>
        <div class="llmnote" style="margin-top:6px">Key 只保存在当前页面的内存中，刷新或关闭页面即失效；不写入 localStorage / sessionStorage，不进入记录、分享卡、分享文案或日志，也不经过本站服务器。</div>
        <div class="llmrow" style="margin-top:14px;align-items:flex-start">
          <label class="switchrow" for="allowMatter"><input id="allowMatter" type="checkbox" ${ai.allowMatter ? 'checked' : ''} data-chg="allowMatter"><span>生成时一并发送所问之事（默认关）</span></label>
        </div>
        <div class="llmnote" style="margin-top:6px">关闭时请求体只含卦象事实与规则层解读，不含所问之事、问卷答案、复盘文字或日期。开启前需二次确认；每次生成前都可以回到本页关闭。</div>
        ${ai.confirmMatter ? `<div class="confirmbox" role="alertdialog" aria-labelledby="matterConfirmTitle" aria-describedby="matterConfirmDesc">
          <b id="matterConfirmTitle">确认一并发送所问之事？</b>
          <p id="matterConfirmDesc" class="tiny muted">开启后，你在起卦前写下的「所问之事」会随卦象 JSON 一起直接发送给你在 ${prov.label} 开通的模型服务方；本站不中转、不保存。确定开启吗？</p>
          <div class="btnrow" style="margin-top:8px"><button type="button" class="btn ghost sm" data-act="matterCancel">取消</button><button type="button" class="btn cinnabar sm" data-act="matterConfirm">确认开启</button></div>
        </div>` : ''}
      </div>
      <p class="tiny muted" style="margin-top:8px">本期为个人演示定位：Key 由你自备并直连所选服务方，本站不设代理与服务器；面向公众正式提供服务前，将另行完成主体确认、备案/登记与法务评估。若某服务方在你当前网络下无法直连（CORS 或网络受限），结果页会提示「网络不可用或该服务无法直连」并保留规则模板，不会自动重试。</p>
    </div>
    <div class="aboutsec">
      <h3>隐私与协议</h3>
      <p>数据只留在本机，不上传、无账号、无第三方追踪。可查看以下短版说明：</p>
      <div class="legallinks">${LEGAL_TABS.map((x) => `<button type="button" class="btn soft" data-act="legal" data-v="${x.key}">${x.label}</button>`).join('')}</div>
    </div>
    <div class="aboutsec">
      <h3>来源与出处</h3>
      <div class="srclist">${SOURCES.map((s) => `<div class="srcitem">
        <div class="srctop"><span class="srckind ${s.kind === '古籍原文' ? 'classic' : s.kind === '算法规则' ? 'rule' : 'orig'}">${s.kind}</span></div>
        <div class="srctitle">${s.title}</div>
        <div class="srcmeta">${s.origin}</div>
        <div class="srcnote2">${s.note}</div>
      </div>`).join('')}</div>
    </div>
    <div class="aboutsec">
      <h3>算法口径</h3>
      <div class="card" style="padding:6px 14px">
        <div class="verrow"><span>起卦口径</span><span>先天八卦数 1–8 · 余 0 取 8 / 6</span></div>
        <div class="verrow"><span>农历</span><span>浏览器内置中国历法换算</span></div>
        <div class="verrow" style="border-bottom:0"><span>引用</span><span>《周易》公版原文 + 每条出处</span></div>
      </div>
    </div>
    <p class="footnote" style="margin-top:24px">问象 Wenxiang · 仅作传统文化学习与自我复盘参考<br>全部内容为学习用途，不构成任何决策依据</p>`;
}

/* ================= 视图表 ================= */
const VIEWS = {
  home: VHome, faceIntro: VFaceIntro, faceQuiz: VFaceQuiz, faceResult: VFaceResult,
  castGate: VCastGate, castPick: VCastPick, castTime: VCastTime, castReport: VCastReport, castNumber: VCastNumber,
  hexResult: VHexResult, records: VRecords, recordDetail: VRecordDetail, about: VAbout,
};

/* ================= 已有视图的动作 ================= */
Object.assign(ACT, {
  go: (ds) => go(ds.v),
  tab: (ds) => go(ds.v),
  back: () => goBack(),
  enterCast: () => enterCastGate(),
  gateAccept: () => { S.ageAck = true; S.gateOpen = false; S.gateDenied = false; paint(); },
  gateDeny: () => { S.gateDenied = true; paint(); },
  gateBack: () => { S.gateDenied = false; paint(); },
  startQuiz: () => {
    if (Object.keys(S.quiz.answers).length >= QUESTIONS.length) S.quiz = { idx: 0, answers: {}, started: true };
    else S.quiz.started = true;
    let next = 14;
    for (let i = 0; i < QUESTIONS.length; i++) { if (!(i in S.quiz.answers)) { next = i; break; } }
    S.quiz.idx = next;
    go('faceQuiz');
  },
  resetQuiz: () => { S.quiz = { idx: 0, answers: {}, started: false }; paint(); },
  ans: (ds) => {
    S.quiz.answers[S.quiz.idx] = Number(ds.i);
    if (S.quiz.idx < QUESTIONS.length - 1) S.quiz.idx++;
    paint(); const m = document.getElementById('view'); if (m) m.scrollTop = 0;
  },
  skip: () => {
    S.quiz.answers[S.quiz.idx] = -1;
    if (S.quiz.idx < QUESTIONS.length - 1) S.quiz.idx++;
    paint(); const m = document.getElementById('view'); if (m) m.scrollTop = 0;
  },
  unskip: () => { delete S.quiz.answers[S.quiz.idx]; paint(); },
  prevQ: () => { S.quiz.idx = Math.max(0, S.quiz.idx - 1); paint(); const m = document.getElementById('view'); if (m) m.scrollTop = 0; },
  nextQ: () => {
    if (!(S.quiz.idx in S.quiz.answers)) return;
    if (S.quiz.idx < QUESTIONS.length - 1) { S.quiz.idx++; paint(); const m = document.getElementById('view'); if (m) m.scrollTop = 0; return; }
    S.faceResult = computeFace(S.quiz.answers);
    S.faceSaved = false;
    S.quiz.started = false;
    go('faceResult');
  },
  src: (ds) => { S.openSrc = S.openSrc === ds.k ? null : ds.k; paint(); },
  saveFace: () => {
    if (S.faceSaved) { toast('这条已经在记录里了'); return; }
    const fr = S.faceResult;
    const id = 'f' + Date.now();
    const ts = Date.now();
    S.records.unshift({ id, type: '面相', title: '面相观察 · 记录', summary: fr.items.slice(0, 2).map((x) => x.lead).join(' '), ts, due: null, feedback: null, face: Object.assign({}, fr, { ts }) });
    S.faceSaved = true;
    toast('已记入我的记录（仅存本机）');
    S.modal = { kind: 'due', recId: id };
    paint();
  },
  gateAck: () => { S.castGateAck = !S.castGateAck; paint(); },
  gateProceed: () => {
    if (!(S.castGateAck && S.cast.matter.trim().length >= 2)) { toast('请先写下所问之事，并勾选诚心确认'); return; }
    go('castPick');
  },
  pick: (ds) => {
    S.cast.result = null; S.savedCast = false; S.ai.result = null;
    S.cast.method = ds.v;
    go(ds.v === 'time' ? 'castTime' : ds.v === 'report' ? 'castReport' : 'castNumber');
  },
  useNow: () => { S.cast.time = Date.now(); paint(); },
  topic: (ds) => { S.cast.topic = ds.v; paint(); },
  doCastTime: () => {
    try {
      const c = castByTime(new Date(S.cast.time));
      c.topic = S.cast.topic; c.matter = S.cast.matter || '';
      S.savedCast = false; S.shared = false; S.ai.result = null;
      S.cast.result = c; go('hexResult');
    } catch (e) { toast('农历换算不可用，请改用数字起卦'); }
  },
  randReport: () => { S.cast.report = [randNum(), randNum()]; toast('已随机取两个 1–999 的数'); },
  doCastReport: () => {
    const [ra, rb] = S.cast.report;
    if (ra === null || rb === null) return;
    const c = castByNumbers(ra, rb, 'report'); c.topic = S.cast.topic; c.matter = S.cast.matter || '';
    S.savedCast = false; S.shared = false; S.ai.result = null;
    S.cast.result = c; go('hexResult');
  },
  doCastNumber: () => {
    const [na, nb] = S.cast.numbers;
    if (na === null || nb === null) return;
    const c = castByNumbers(na, nb, 'number'); c.topic = S.cast.topic; c.matter = S.cast.matter || '';
    S.savedCast = false; S.shared = false; S.ai.result = null;
    S.cast.result = c; go('hexResult');
  },
  saveCast: () => {
    if (S.savedCast) { toast('这条已经在记录里了'); return; }
    const c = S.cast.result;
    if (!c) return;
    const rd = buildReading(c, c.topic || '工作');
    const id = 'h' + Date.now();
    const rec = { id, type: '卦象', title: c.ben.name, summary: `${c.tiYong.rel} · 体${c.tiYong.tiName}${c.tiYong.tiWx}/用${c.tiYong.yongName}${c.tiYong.yongWx} · 动第${c.moving}爻`, ts: Date.now(), due: null, feedback: null, cast: c, reading: rd };
    if (S.ai.key && S.ai.result) rec.ai = Object.assign({ label: AI_LABEL }, S.ai.result);
    S.records.unshift(rec);
    S.savedCast = true;
    toast('已记入我的记录（仅存本机）');
    S.modal = { kind: 'due', recId: id };
    paint();
  },
  share: () => { S.modal = { kind: 'share' }; paint(); },
  shareSave: () => { toast('已保存分享图（仅本机生成，未上传）'); },
  shareNative: () => { toast('已复制分享文案，可粘贴到微信等应用；图片请先点「保存」'); },
  closeModal: () => { S.modal = null; paint(); },
  dueSet: (ds) => {
    const days = Number(ds.v);
    const rec = S.modal && S.modal.recId ? recById(S.modal.recId) : null;
    if (rec) {
      if (days) { rec.due = Date.now() + days * 86400000; rec.dueDays = days; } else { rec.due = null; delete rec.dueDays; }
    }
    S.modal = null;
    toast(days ? `已设置 ${days} 天后回看` : '已记入，未设回看日期');
  },
  filter: (ds) => { S.filter = ds.v; paint(); },
  openRec: (ds) => {
    const r = recById(ds.id);
    if (!r) return;
    S.recBack = ds.back === 'year' ? 'yearReview' : 'records';
    S.currentRec = ds.id; S.fbNote = r.feedbackNote || ''; S.savedShow = false; S.openSrc = null;
    go('recordDetail');
  },
  askDelete: (ds) => { S.modal = { kind: 'delete', recId: ds.id }; paint(); },
  delConfirm: (ds) => {
    S.records = S.records.filter((r) => r.id !== ds.id);
    S.modal = null; S.currentRec = null;
    toast('已删除这一条');
    if (S.view === 'recordDetail') go('records'); else paint();
  },
  askClear: () => {
    if (S.records.length === 0) { toast('没有可清除的记录'); return; }
    S.modal = { kind: 'clear' }; paint();
  },
  clearConfirm: () => { S.records = []; S.modal = null; toast('已清除本机全部记录'); },
  askWipe: () => { S.modal = { kind: 'wipe' }; paint(); },
  wipeConfirm: () => {
    const n = S.records.length;
    S.records = []; S.quiz = { idx: 0, answers: {}, started: false }; S.faceResult = null; S.faceSaved = false;
    S.cast = { method: null, time: Date.now(), report: [null, null], numbers: [null, null], topic: '工作', matter: '', result: null };
    S.castGateAck = false; S.savedCast = false; S.shared = false; S.currentRec = null;
    S.modal = null; S.ageAck = false;
    toast(`已清除本机全部记录（原 ${n} 条）`);
    go('home');
  },
  fb: (ds) => {
    const r = recById(S.currentRec); if (!r) return;
    r.feedback = ds.v; S.savedShow = true;
    toast('已记下“' + ds.v + '”');
  },
  saveNote: () => {
    const r = recById(S.currentRec); if (!r) return;
    r.feedbackNote = S.fbNote; S.savedShow = true;
    toast('已在本机保存');
  },
  saveKey: () => {
    const k = S.ai.keyInput.trim();
    if (!k) { toast('请先填入你的模型服务 Key'); return; }
    S.ai.key = true; S.ai.keyInput = ''; S.ai.result = null;
    toast('已保存到本次会话（仅内存，刷新页面即失效）');
  },
  clearKey: () => { S.ai.key = false; S.ai.keyInput = ''; S.ai.result = null; toast('已清除 Key（内存中不再保留）'); },
  matterCancel: () => { S.ai.confirmMatter = false; toast('已取消，未开启'); },
  matterConfirm: () => { S.ai.allowMatter = true; S.ai.confirmMatter = false; toast('已开启：生成时会一并发送所问之事'); },
  legal: (ds) => { S.modal = { kind: 'legal', doc: ds.v }; paint(); },
  aiRun: () => {
    const c = S.cast.result; if (!c) return;
    if (!S.ai.key) { toast('未设置 Key，结果页仅显示演示文案'); return; }
    const rd = buildReading(c, c.topic || '工作');
    S.ai.result = { aiId: genAiId(), text: buildAiDemo(c, rd).text, providerLabel: providerLabel(S.ai.provider), model: S.ai.model };
    toast('已生成 AI 改写表达');
  },
  aiCopy: () => {
    if (!S.ai.result) return;
    const text = `${S.ai.result.text}（${AI_LABEL} · 编号 ${S.ai.result.aiId}）`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(() => toast('已复制（带 AI 标识与编号）')).catch(() => toast('复制失败，请长按文案手动复制')); return; }
    } catch (e) { /* ignore */ }
    toast('复制失败，请长按文案手动复制');
  },
});
Object.assign(INP, {
  matter: (v) => { S.cast.matter = v; refreshKeepFocus(); },
  castTime: (v) => { const d = new Date(v); if (!isNaN(d.getTime())) S.cast.time = d.getTime(); refreshKeepFocus(); },
  repA: (v) => { S.cast.report[0] = v === '' ? null : sanitizeNum(v); refreshKeepFocus(); },
  repB: (v) => { S.cast.report[1] = v === '' ? null : sanitizeNum(v); refreshKeepFocus(); },
  numA: (v) => { S.cast.numbers[0] = v === '' ? null : sanitizeNum(v); refreshKeepFocus(); },
  numB: (v) => { S.cast.numbers[1] = v === '' ? null : sanitizeNum(v); refreshKeepFocus(); },
  fbNote: (v) => { S.fbNote = v; },
  byokKey: (v) => { S.ai.keyInput = v; refreshKeepFocus(); },
  birthYear: (v) => { S.birthYear = v; refreshKeepFocus(); },
});
Object.assign(CHG, {
  provider: (v) => { S.ai.provider = v; const p = AI_PROVIDERS.find((x) => x.id === v) || AI_PROVIDERS[0]; S.ai.model = p.models[0]; S.ai.key = false; S.ai.result = null; S.ai.confirmMatter = false; toast('已切换服务方（需要重新填入该服务方的 Key）'); },
  model: (v) => { S.ai.model = v; paint(); },
  allowMatter: (checked) => {
    if (checked) { S.ai.confirmMatter = true; paint(); return; }
    S.ai.allowMatter = false; S.ai.confirmMatter = false; toast('已关闭：生成时不再附带所问之事');
  },
});
