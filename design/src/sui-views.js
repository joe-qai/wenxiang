/* =====================================================================
   sui-views.js — 岁序观察（v0.6.0 已实现）：说明 / 今日岁序 / 二十四节气 / 年度复盘
   说明：日期、干支、节气全部按「打开当天」实时计算（与 src/engine/sui.ts 同一套规则（节气表由 build.mjs 从 src/data/solar-terms.json 注入））。
   ===================================================================== */

function VYearIntro() {
  return `<div class="yearpage yearintro">
    <div class="pagehead">
      <div class="k">其三 · 观时</div>
      <h1>岁序观察</h1>
      <p class="sub">以干支与节气读时间：看看今天处在这一年的什么位置。</p>
    </div>
    <div class="factrow">
      <div class="fact"><b>60 甲子</b><span>天干地支</span></div>
      <div class="fact"><b>24 节气</b><span>立春换岁</span></div>
      <div class="fact"><b>按年归档</b><span>你的记录</span></div>
    </div>
    <div class="card">
      <div class="kicker">你会经历</div>
      <ol class="steps">
        <li><span class="sn">一</span><div><b>看今日</b><span>今日的干支、节气与所处的月建，一次看明白。</span></div></li>
        <li><span class="sn">二</span><div><b>看今年</b><span>今年的干支、生肖与纳音五行，只讲传统历法里的说法与出处。</span></div></li>
        <li><span class="sn">三</span><div><b>归记录</b><span>把你在问象记下的卦象与面相记录，按年归成一条时间轴。</span></div></li>
      </ol>
    </div>
    <div class="notebox">岁序只讲历法与时间常识：只做日期的历法换算，不评断好坏、不作预测、不给建议，也不含任何付费服务。请以传统文化学习与自我复盘的心态使用。</div>
    <button type="button" class="btn primary" data-act="go" data-v="yearNow">查看今日岁序</button>
  </div>`;
}

function VYearNow() {
  const today = new Date();
  const y = suiYear(today), m = suiMonth(today), d = suiDay(today), t = suiTermNow(today);
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const sinceDays = Math.round((todayMid.getTime() - t.cur.date.getTime()) / 86400000);
  const lichunStart = termDate(y.year, '立春');
  const lichunNext = termDate(y.year + 1, '立春');
  const recsYear = S.records.filter((r) => new Date(r.ts).getFullYear() === y.year);
  const nHex = recsYear.filter((r) => r.type === '卦象').length;
  const nFace = recsYear.filter((r) => r.type === '面相').length;

  const byRaw = String(S.birthYear || '').trim();
  let info = null;
  if (/^\d{4}$/.test(byRaw)) info = birthSui(Number(byRaw), y);

  return `<div class="yearpage yearnow">
    <div class="pagehead">
      <div class="k">其三 · 观时</div>
      <h1>今日岁序</h1>
      <p class="sub">以立春换岁、节气换月：今天的年、月、日干支与所处的节气。</p>
    </div>
    <div class="suihero">
      <div class="sk">${fmtDay(today)} · 星期${WEEK[today.getDay()]}</div>
      <div class="sui3">
        <div><b>${y.gz}</b><span>年 · ${y.sx}年</span></div>
        <div><b>${m.gz}</b><span>月 · ${m.monthName}</span></div>
        <div><b>${d.gz}</b><span>日</span></div>
      </div>
      <div class="suiline">节气 ${t.cur.name} · 已过 ${sinceDays} 天 · 距 ${t.next.name}（${t.next.date.getMonth() + 1} 月 ${t.next.date.getDate()} 日）还有 ${t.days} 天</div>
      <span class="rope" aria-hidden="true"></span>
    </div>
    <div class="chips">
      <span class="chip">天干 <b>${y.gan}</b> 属${y.ganWx}</span>
      <span class="chip">地支 <b>${y.zhi}</b> 属${y.zhiWx}</span>
      <span class="chip">生肖 <b>${y.sx}</b></span>
      <span class="chip">纳音 <b>${y.nayin}</b></span>
    </div>

    <div class="sec">
      <div class="sh"><span class="no">01</span><h3>今年 · ${y.gz}年</h3><span class="line"></span></div>
      <div class="suibox">
        <p>「岁」按立春更替：${lichunStart.getFullYear()} 年 ${lichunStart.getMonth() + 1} 月 ${lichunStart.getDate()} 日立春起为${y.gz}年，至 ${lichunNext.getFullYear()} 年 ${lichunNext.getMonth() + 1} 月 ${lichunNext.getDate()} 日立春前一日结束。天干${y.gan}属${y.ganWx}，地支${y.zhi}属${y.zhiWx}，生肖属${y.sx}，纳音为「${y.nayin}」。</p>
        <p>传统历法中，十干与十二支相配成六十甲子，用来纪年、纪月、纪日——「岁序」说的就是这套时间刻度。本页只把时间翻译成干支，不评断好坏。</p>
        <div class="srcline">出处 · <code>wenxiang.sui.v1</code>（原创整理）· 换算规则 <code>wenxiang.sui.engine.v1</code></div>
      </div>
    </div>

    <div class="sec">
      <div class="sh"><span class="no">02</span><h3>你的出生年</h3><span class="line"></span></div>
      <div class="suiinput">
        <div class="field"><label for="birthYear">公历出生年份（可选）</label><input id="birthYear" class="suiyear" type="number" inputmode="numeric" min="1900" max="2100" placeholder="例如 1990" value="${esc(S.birthYear)}" data-inp="birthYear"></div>
      </div>
      ${info ? `<div class="suires"><b>${info.year} 年 · ${info.gz}年 · 属${info.sx}</b><br>${info.text} <span class="rel">${info.rel}</span></div>`
        : (byRaw && !info ? '<p class="tiny muted" style="margin-top:8px">请输入 1900–2100 之间的四位年份。</p>' : '')}
      <p class="tiny muted" style="margin-top:8px">只在本次页面计算，不保存、不上传。1–2 月出生的人，年柱要看过立春之后才算；「本命年 / 冲 / 合」只是传统历法里的说法，只作文化了解，不代表好坏。</p>
    </div>

    <div class="sec">
      <div class="sh"><span class="no">03</span><h3>今年的记录</h3><span class="line"></span></div>
      <div class="suibox">
        <p>${recsYear.length ? `${y.year} 年，你在问象留下 ${recsYear.length} 条记录（卦象 ${nHex} 条 · 面相 ${nFace} 条）。` : `${y.year} 年，你还没有在问象记下记录。`}</p>
        <div class="btnrow"><button type="button" class="btn soft" data-act="go" data-v="yearReview">打开年度复盘</button></div>
      </div>
    </div>

    <button type="button" class="linkbtn" style="display:block;margin:16px auto 0" data-act="go" data-v="yearTerms">查看 ${today.getFullYear()} 年二十四节气 →</button>
    <p class="disclaimerline">岁序内容为传统历法与节气常识整理，仅供传统文化学习与自我复盘参考，不构成任何预测或建议。</p>
  </div>`;
}

function VYearTerms() {
  const today = new Date();
  const y = today.getFullYear();
  const list = termList(y);
  const todayMid = new Date(y, today.getMonth(), today.getDate()).getTime();
  let curIdx = 0;
  list.forEach((t, i) => { if (t.date.getTime() <= todayMid) curIdx = i; });
  return `<div class="yearpage yearterms">
    <div class="pagehead">
      <div class="k">其三 · 观时</div>
      <h1>二十四节气</h1>
      <p class="sub">${y} 年：一年二十四个时间节点；标「节」的是换月建的节点，立春是一岁之始。</p>
    </div>
    <div class="termgrid">
      ${list.map((t, i) => `<div class="tm ${i < curIdx ? 'past' : ''} ${i === curIdx ? 'now' : ''}"><b>${t.name}${t.name in JIE ? '<i>节</i>' : ''}</b><span>${t.date.getMonth() + 1} 月 ${t.date.getDate()} 日</span></div>`).join('')}
    </div>
    <div class="termlegend"><span class="past"><i></i>已过</span><span class="now"><i></i>当前节气</span><span><i></i>将到</span></div>
    <div class="suibox" style="margin-top:14px">
      <h4>怎么读这张表</h4>
      <p>节气按太阳在黄道上的位置划分，每 15° 一个；每月有一个「节」与一个「中气」。传统历法里，月建随「节」更替（立春后为寅月、大雪后为子月），干支纪年也在立春换岁。</p>
      <p>表中日期为东八区当地日期，只到「日」不到「时」；换月、换岁的时刻以具体交节时间为准。</p>
    </div>
    <button type="button" class="btn ghost" style="margin-top:14px" data-act="go" data-v="yearNow">回今日岁序</button>
    <p class="disclaimerline">节气日期为历法常识整理，仅作传统文化学习参考。</p>
  </div>`;
}

function VYearReview() {
  const nowY = new Date().getFullYear();
  const years = [...new Set(S.records.map((r) => new Date(r.ts).getFullYear()))];
  if (!years.includes(nowY)) years.push(nowY);
  years.sort((a, b) => b - a);
  const sel = S.yearSel && years.includes(S.yearSel) ? S.yearSel : years[0];
  const list = S.records.filter((r) => new Date(r.ts).getFullYear() === sel).sort((a, b) => b.ts - a.ts);
  const gz = yearGZ(sel);
  const nHex = list.filter((r) => r.type === '卦象').length;
  const nFace = list.filter((r) => r.type === '面相').length;
  return `<div class="yearpage yearreview">
    <div class="pagehead">
      <div class="k">其三 · 观时</div>
      <h1>年度复盘</h1>
      <p class="sub">把你在问象记下的卦象与面相记录，按年归成一条时间轴。</p>
    </div>
    <div class="pills" role="group" aria-label="选择年份">
      ${years.map((yy) => `<button type="button" aria-pressed="${yy === sel}" class="pill ${yy === sel ? 'on' : ''}" data-act="yearSel" data-v="${yy}">${yy} 年${yy === nowY ? ' · 今年' : ''}</button>`).join('')}
    </div>
    <div class="suibox" style="margin-top:12px">
      <h4>${sel} 年 · ${gz.gz}年 · 属${gz.sx}</h4>
      <div class="yearstat">
        <div class="ys"><b>${list.length}</b><span>条记录</span></div>
        <div class="ys"><b>${nHex}</b><span>卦象</span></div>
        <div class="ys"><b>${nFace}</b><span>面相</span></div>
      </div>
    </div>
    ${list.length ? list.map((r) => `<button type="button" class="yrow" data-act="openRec" data-back="year" data-id="${r.id}">
        <div class="ytop"><span class="rkind ${r.type === '面相' ? 'face' : 'hex'}">${r.type}</span><span class="ydate">${fmtTs(r.ts)}</span></div>
        <div class="ytitle">${r.type === '卦象' ? r.title : '面相观察'}</div>
        <div class="ysum">${r.summary}${r.feedback ? ` · 回填：${r.feedback}` : ''}</div>
      </button>`).join('') : `<div class="empty"><div class="ic" aria-hidden="true">象</div><b>这一年还没有记录</b><p>从一次面相观察或一卦开始，它们会自动归到对应的年份里。</p><button type="button" class="btn primary" data-act="go" data-v="home">回首页开始</button></div>`}
    <p class="footnote" style="text-align:left;margin-top:20px">年度归档只读取本机记录，不上传、不参与任何统计；换设备或清除浏览器数据后会消失。</p>
    <p class="disclaimerline">年度复盘只作个人时间记录与回看，不评断这一年好坏，也不构成任何建议。</p>
  </div>`;
}

Object.assign(VIEWS, { yearIntro: VYearIntro, yearNow: VYearNow, yearTerms: VYearTerms, yearReview: VYearReview });
Object.assign(ACT, {
  yearSel: (ds) => { S.yearSel = Number(ds.v); paint(); },
});
