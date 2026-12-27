// 岁序观察四视图（说明 / 今日岁序 / 二十四节气 / 年度复盘）——按需懒加载：首屏不下载节气表与岁序规则。
// 文案集中在 src/data/sui.ts；换算规则见 src/engine/sui.ts；节气表见 src/data/solar-terms.json。
// 边界：出生年只存组件内 state（不写 store / 不落盘）；今日按东八区（北京时间）日历日取。
import { useState } from 'react';
import { useStore, type RecordItem } from '../state/store';
import { SOURCES } from '../data/sources';
import { JIE } from '../data/sui';
import {
  SUI_BIRTH_HINT, SUI_BIRTH_INVALID, SUI_INTRO_NOTE, SUI_NOW_DISCLAIMER, SUI_REVIEW_DISCLAIMER,
  SUI_REVIEW_NOTE, SUI_TERMS_DISCLAIMER, SUI_TEXT, SUI_YEAR_MIN, SUI_YEAR_MAX,
} from '../data/sui';
import {
  beijingToday, birthSui, suiDay, suiMonth, suiTermNow, suiYear, termDate, termList, yearGZ,
} from '../engine/sui';

const go = (v: 'home' | 'yearIntro' | 'yearNow' | 'yearTerms' | 'yearReview' | 'records' | 'recordDetail') => useStore.getState().setView(v);
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const fmtDay = (d: Date) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
const md = (d: Date) => `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
const pad2 = (n: number) => String(n).padStart(2, '0');
const fmtTs = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };

/** 打开一条记录回看，并记住返回目标（年度复盘 → 回看 → 返回年度复盘） */
function openRecFrom(id: string) {
  const st = useStore.getState();
  st.setRecBack('yearReview');
  st.setCurrentRec(id);
  st.setView('recordDetail');
}

/* ============ 岁序观察 · 说明页 ============ */
export function VYearIntro() {
  return (
    <div className="yearpage yearintro">
      <div className="pagehead">
        <div className="k">{SUI_TEXT.kicker}</div>
        <h1>{SUI_TEXT.introTitle}</h1>
        <p className="sub">{SUI_TEXT.introSub}</p>
      </div>
      <div className="factrow">
        {SUI_TEXT.introFacts.map((f) => <div className="fact" key={f.b}><b>{f.b}</b><span>{f.s}</span></div>)}
      </div>
      <div className="card">
        <div className="kicker">{SUI_TEXT.introStepsTitle}</div>
        <ol className="steps">
          {SUI_TEXT.introSteps.map((s, i) => (
            <li key={s.t}><span className="sn">{['一', '二', '三'][i]}</span><div><b>{s.t}</b><span>{s.d}</span></div></li>
          ))}
        </ol>
      </div>
      <div className="notebox">{SUI_INTRO_NOTE}</div>
      <button type="button" className="btn primary" onClick={() => go('yearNow')}>{SUI_TEXT.introCta}</button>
    </div>
  );
}

/* ============ 岁序观察 · 今日岁序 ============ */
export function VYearNow() {
  const records = useStore((s) => s.records);
  const [birth, setBirth] = useState('');
  const today = beijingToday();
  const y = suiYear(today);
  const m = suiMonth(today);
  const d = suiDay(today);
  const t = suiTermNow(today);

  const head = (
    <div className="pagehead">
      <div className="k">{SUI_TEXT.kicker}</div>
      <h1>{SUI_TEXT.nowTitle}</h1>
      <p className="sub">{SUI_TEXT.nowSub}</p>
    </div>
  );
  // 设备时钟超出节气表范围（1900–2100）：不崩，给出说明
  if (!t) {
    return (
      <div className="yearpage yearnow">
        {head}
        <div className="notebox">岁序节气表覆盖 {SUI_YEAR_MIN}–{SUI_YEAR_MAX} 年，当前日期超出范围，无法显示今日岁序。</div>
        <p className="disclaimerline">{SUI_NOW_DISCLAIMER}</p>
      </div>
    );
  }

  const sinceDays = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(t.cur.date.getFullYear(), t.cur.date.getMonth(), t.cur.date.getDate())) / 86400000);
  // 表首（1899 年冬至起）与表尾（2100 年）边界年的立春取近似日兜底：立春只在 2 月 3–5 日
  const lichunStart = termDate(y.year, '立春') ?? termDate(y.year + 1, '立春') ?? new Date(y.year, 1, 4);
  const lichunNext = termDate(y.year + 1, '立春') ?? new Date(y.year + 1, 1, 4);
  const lichunStartOk = termDate(y.year, '立春') !== null;
  const lichunNextOk = termDate(y.year + 1, '立春') !== null;
  const lcStartLabel = lichunStartOk ? `${lichunStart.getFullYear()} 年 ${md(lichunStart)}` : `${y.year} 年 2 月 4 日前后`;
  const lcNextLabel = lichunNextOk ? `${lichunNext.getFullYear()} 年 ${md(lichunNext)}` : `${y.year + 1} 年 2 月 4 日前后`;

  const recsYear = records.filter((r) => new Date(r.ts).getFullYear() === y.year);
  const nHex = recsYear.filter((r) => r.type === '卦象').length;
  const nFace = recsYear.filter((r) => r.type === '面相').length;

  const byRaw = birth.trim();
  const info = /^\d{4}$/.test(byRaw) ? birthSui(Number(byRaw), y) : null;

  return (
    <div className="yearpage yearnow">
      {head}
      <div className="suihero">
        <div className="sk">{fmtDay(today)} · 星期{WEEK[today.getDay()]}</div>
        <div className="sui3">
          <div><b>{y.gz}</b><span>年 · {y.sx}年</span></div>
          <div><b>{m.gz}</b><span>月 · {m.monthName}</span></div>
          <div><b>{d.gz}</b><span>日</span></div>
        </div>
        <div className="suiline">节气 {t.cur.name} · 已过 {sinceDays} 天 · 距 {t.next.name}（{md(t.next.date)}）还有 {t.days} 天</div>
        <span className="rope" aria-hidden="true" />
      </div>
      <div className="chips">
        <span className="chip">天干 <b>{y.gan}</b> 属{y.ganWx}</span>
        <span className="chip">地支 <b>{y.zhi}</b> 属{y.zhiWx}</span>
        <span className="chip">生肖 <b>{y.sx}</b></span>
        <span className="chip">纳音 <b>{y.nayin}</b></span>
      </div>

      <div className="sec">
        <div className="sh"><span className="no">01</span><h3>今年 · {y.gz}年</h3><span className="line" /></div>
        <div className="suibox">
          <p>「岁」按立春更替：{lcStartLabel}立春起为{y.gz}年，至 {lcNextLabel}立春前一日结束。天干{y.gan}属{y.ganWx}，地支{y.zhi}属{y.zhiWx}，生肖属{y.sx}，纳音为「{y.nayin}」。</p>
          <p>{SUI_TEXT.nowYearPara2}</p>
          <p className="srcline">出处 · <code>{SOURCES.sui.id}</code>（原创整理）· 换算规则 <code>{SOURCES.suiEngine.id}</code></p>
        </div>
      </div>

      <div className="sec">
        <div className="sh"><span className="no">02</span><h3>{SUI_TEXT.birthTitle}</h3><span className="line" /></div>
        <div className="suiinput">
          <div className="field">
            <label htmlFor="birthYear">{SUI_TEXT.birthLabel}</label>
            <input id="birthYear" className="suiyear" type="number" inputMode="numeric" min={SUI_YEAR_MIN} max={SUI_YEAR_MAX} placeholder={SUI_TEXT.birthPlaceholder} value={birth} onChange={(e) => setBirth(e.target.value)} />
          </div>
        </div>
        {info ? (
          <div className="suires"><b>{info.year} 年 · {info.gz}年 · 属{info.sx}</b><br />{info.text} <span className="rel">{info.rel}</span></div>
        ) : (byRaw ? <p className="tiny muted" style={{ marginTop: 8 }}>{SUI_BIRTH_INVALID}</p> : null)}
        <p className="tiny muted" style={{ marginTop: 8 }}>{SUI_BIRTH_HINT}</p>
      </div>

      <div className="sec">
        <div className="sh"><span className="no">03</span><h3>{SUI_TEXT.recordsTitle}</h3><span className="line" /></div>
        <div className="suibox">
          <p>{recsYear.length ? `${y.year} 年，你在问象留下 ${recsYear.length} 条记录（卦象 ${nHex} 条 · 面相 ${nFace} 条）。` : `${y.year} 年，你还没有在问象记下记录。`}</p>
          <div className="btnrow"><button type="button" className="btn soft" onClick={() => go('yearReview')}>{SUI_TEXT.reviewBtn}</button></div>
        </div>
      </div>

      <button type="button" className="linkbtn" style={{ display: 'block', margin: '16px auto 0' }} onClick={() => go('yearTerms')}>查看 {today.getFullYear()} 年二十四节气 →</button>
      <p className="disclaimerline">{SUI_NOW_DISCLAIMER}</p>
    </div>
  );
}

/* ============ 岁序观察 · 二十四节气 ============ */
export function VYearTerms() {
  const today = beijingToday();
  const y = today.getFullYear();
  const list = termList(y);
  const head = (
    <div className="pagehead">
      <div className="k">{SUI_TEXT.kicker}</div>
      <h1>{SUI_TEXT.termsTitle}</h1>
      <p className="sub">{y} 年：一年二十四个时间节点；标「节」的是换月建的节点，立春是一岁之始。</p>
    </div>
  );
  if (!list.length) {
    return (
      <div className="yearpage yearterms">
        {head}
        <div className="notebox">节气表覆盖 {SUI_YEAR_MIN}–{SUI_YEAR_MAX} 年，当前年份超出范围，无法显示这一年的节气。</div>
        <button type="button" className="btn ghost" style={{ marginTop: 14 }} onClick={() => go('yearNow')}>{SUI_TEXT.termsBack}</button>
        <p className="disclaimerline">{SUI_TERMS_DISCLAIMER}</p>
      </div>
    );
  }
  const todayN = Math.round(Date.UTC(y, today.getMonth(), today.getDate()) / 86400000);
  let curIdx = 0;
  list.forEach((t, i) => { if (Math.round(Date.UTC(t.date.getFullYear(), t.date.getMonth(), t.date.getDate()) / 86400000) <= todayN) curIdx = i; });
  return (
    <div className="yearpage yearterms">
      {head}
      <div className="termgrid">
        {list.map((t, i) => (
          <div key={t.name} className={`tm ${i < curIdx ? 'past' : ''} ${i === curIdx ? 'now' : ''}`}>
            <b>{t.name}{t.name in JIE ? <i>节</i> : null}</b>
            <span>{md(t.date)}</span>
          </div>
        ))}
      </div>
      <div className="termlegend">
        <span className="past"><i />{SUI_TEXT.termsLegend.past}</span>
        <span className="now"><i />{SUI_TEXT.termsLegend.now}</span>
        <span><i />{SUI_TEXT.termsLegend.future}</span>
      </div>
      <div className="suibox" style={{ marginTop: 14 }}>
        <h4>{SUI_TEXT.termsHowTitle}</h4>
        <p>{SUI_TEXT.termsHow1}</p>
        <p>{SUI_TEXT.termsHow2}</p>
      </div>
      <button type="button" className="btn ghost" style={{ marginTop: 14 }} onClick={() => go('yearNow')}>{SUI_TEXT.termsBack}</button>
      <p className="disclaimerline">{SUI_TERMS_DISCLAIMER}</p>
    </div>
  );
}

/* ============ 岁序观察 · 年度复盘 ============ */
export function VYearReview() {
  const records = useStore((s) => s.records);
  const [sel, setSel] = useState<number | null>(null);
  const nowY = beijingToday().getFullYear();
  const years = Array.from(new Set(records.map((r) => new Date(r.ts).getFullYear())));
  if (!years.includes(nowY)) years.push(nowY);
  years.sort((a, b) => b - a);
  const cur = sel !== null && years.includes(sel) ? sel : years[0];
  const list: RecordItem[] = records.filter((r) => new Date(r.ts).getFullYear() === cur).sort((a, b) => b.ts - a.ts);
  const gz = yearGZ(cur);
  const nHex = list.filter((r) => r.type === '卦象').length;
  const nFace = list.filter((r) => r.type === '面相').length;
  return (
    <div className="yearpage yearreview">
      <div className="pagehead">
        <div className="k">{SUI_TEXT.kicker}</div>
        <h1>{SUI_TEXT.reviewTitle}</h1>
        <p className="sub">{SUI_TEXT.reviewSub}</p>
      </div>
      <div className="pills" role="group" aria-label="选择年份">
        {years.map((yy) => (
          <button type="button" key={yy} aria-pressed={yy === cur} className={`pill ${yy === cur ? 'on' : ''}`} onClick={() => setSel(yy)}>
            {yy} 年{yy === nowY ? ` · ${SUI_TEXT.reviewThisYear}` : ''}
          </button>
        ))}
      </div>
      <div className="suibox" style={{ marginTop: 12 }}>
        <h4>{cur} 年 · {gz.gz}年 · 属{gz.sx}</h4>
        <div className="yearstat">
          <div className="ys"><b>{list.length}</b><span>{SUI_TEXT.reviewStatUnit[0]}</span></div>
          <div className="ys"><b>{nHex}</b><span>{SUI_TEXT.reviewStatUnit[1]}</span></div>
          <div className="ys"><b>{nFace}</b><span>{SUI_TEXT.reviewStatUnit[2]}</span></div>
        </div>
      </div>
      {list.length ? list.map((r) => (
        <button
          type="button"
          key={r.id}
          className="yrow"
          onClick={() => openRecFrom(r.id)}
          aria-label={`打开记录：${r.type === '卦象' ? r.title : '面相观察'}，${fmtTs(r.ts)}`}
        >
          <div className="ytop"><span className={`rkind ${r.type === '面相' ? 'face' : 'hex'}`}>{r.type}</span><span className="ydate">{fmtTs(r.ts)}</span></div>
          <div className="ytitle">{r.type === '卦象' ? r.title : '面相观察'}</div>
          <div className="ysum">{r.summary}{r.feedback ? ` · 回填：${r.feedback}` : ''}</div>
        </button>
      )) : (
        <div className="empty">
          <div className="ic" aria-hidden="true">象</div>
          <b>{SUI_TEXT.reviewEmptyTitle}</b>
          <p>{SUI_TEXT.reviewEmptyText}</p>
          <button type="button" className="btn primary" onClick={() => go('home')}>{SUI_TEXT.reviewEmptyCta}</button>
        </div>
      )}
      <p className="footnote" style={{ textAlign: 'left', marginTop: 20 }}>{SUI_REVIEW_NOTE}</p>
      <p className="disclaimerline">{SUI_REVIEW_DISCLAIMER}</p>
    </div>
  );
}
