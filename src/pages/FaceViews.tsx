// 面相观察三视图（说明 / 问卷 / 结果）——按需懒加载：首屏不下载问卷与面相规则（P0-PF-01）。
import { useState } from 'react';
import { useStore, type RecordItem } from '../state/store';
import { useUI, toast, openModal } from '../state/ui';
import { QUESTIONS, SKIP_LABEL } from '../data/face';
import { computeFace, faceCounts } from '../engine/face';
import { IC } from '../ui/icons';

/** 进入起卦流程：校验是否已确认 18 岁以上（与入口逻辑一致）。 */
function enterCastGate() {
  const st = useStore.getState();
  let acked = st.ageAck;
  if (!acked) { try { acked = sessionStorage.getItem('wenxiang.ageAck') === '1'; } catch { /* ignore */ } }
  if (!acked) useUI.getState().openGate();
  st.setView('castGate');
}

/* ============ P2 面相说明 ============ */
export function VFaceIntro() {
  const quiz = useStore((s) => s.quiz);
  const { startQuiz, resetQuiz } = useStore.getState();
  const answered = Object.keys(quiz.answers).length;
  const hasProgress = quiz.started && answered > 0 && answered < QUESTIONS.length;
  return (
    <div className="facepage faceintro">
      <div className="pagehead">
        <div className="k">其一 · 观人</div>
        <h1>面相观察</h1>
        <p className="sub">一次面向自己的观察练习：照镜对照，凭观察作答。</p>
      </div>
      <div className="factrow">
        <div className="fact"><b>15 题</b><span>约 60–90 秒</span></div>
        <div className="fact"><b>4 类</b><span>三停 · 五岳<br />五官 · 神态</span></div>
        <div className="fact"><b>可跳过</b><span>没观察到的题</span></div>
      </div>
      <div className="card">
        <div className="kicker">你会经历</div>
        <ol className="steps">
          <li><span className="sn">一</span><div><b>看结构</b><span>按三停、五岳、五官、脸型和神态的题目逐项观察自己。</span></div></li>
          <li><span className="sn">二</span><div><b>读描述</b><span>每一段结果都附上传统文献出处；古人的说法与今天的白话对照着看。</span></div></li>
          <li><span className="sn">三</span><div><b>留记录</b><span>可选记入本地记录，回头对照自己的状态。</span></div></li>
        </ol>
      </div>
      <div className="notebox">涉及健康、病理的描述一概不作判断；对外貌、人格与价值不作评价。请以学习与自我观察的心态使用。</div>
      <button type="button" className="btn primary" onClick={() => startQuiz()} aria-label={hasProgress ? `继续上次，第 ${quiz.idx + 1} 题` : '开始观察'}>{hasProgress ? `继续上次 · 第 ${quiz.idx + 1} 题（共 ${QUESTIONS.length} 题）` : '开始观察'}</button>
      {answered > 0 ? <div className="btnrow"><button type="button" className="btn ghost" onClick={() => resetQuiz()}>重新开始</button></div> : null}
    </div>
  );
}

/* ============ P3 问卷 ============ */
export function VFaceQuiz() {
  const quiz = useStore((s) => s.quiz);
  const st = useStore.getState();
  const i = quiz.idx, q = QUESTIONS[i], total = QUESTIONS.length;
  const picked = quiz.answers[i];
  const skipped = picked === -1;
  const pct = Math.round(((i + (picked !== undefined ? 1 : 0)) / total) * 100);
  const { answered: answeredN, skipped: skippedN } = faceCounts(quiz.answers);
  const canNext = picked !== undefined;
  const last = i === total - 1;
  const doNext = () => {
    if (!canNext) return;
    if (last) { st.finishQuiz(computeFace(quiz.answers)); return; }
    st.nextQuestion();
    document.getElementById('view')?.scrollTo(0, 0);
  };
  return (
    <div className="facepage facequiz">
      <div className="qmeta"><span>第 {i + 1} / {total} 题 · {q.k}</span><span>{skipped ? '已跳过（可再答）' : picked === undefined ? '可跳过' : '已选择'}</span></div>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
      <h1 className="qtitle">{q.k} · {q.dim}</h1>
      <div className="qprompt" id="qPrompt">{q.q}</div>
      <div className="opts" role="radiogroup" aria-labelledby="qPrompt">
        {q.o.map((t, oi) => (
          <button type="button" key={oi} role="radio" aria-checked={picked === oi} className={`opt ${picked === oi ? 'on' : ''}`} onClick={() => { st.answerQuestion(oi); document.getElementById('view')?.scrollTo(0, 0); }}><span className="dot" aria-hidden="true" />{t}</button>
        ))}
        {skipped
          ? <button type="button" role="radio" aria-checked={true} className="opt skip on" onClick={() => st.unskipQuestion()}><span className="dot" aria-hidden="true" />{SKIP_LABEL}</button>
          : <button type="button" role="radio" aria-checked={false} className="opt skip" onClick={() => { st.skipQuestion(); document.getElementById('view')?.scrollTo(0, 0); }}><span className="dot" aria-hidden="true" />{SKIP_LABEL}</button>}
      </div>
      <div className="quiznav">
        <button type="button" className="btn ghost prev" disabled={i === 0} aria-label="上一题" onClick={() => { st.prevQuestion(); document.getElementById('view')?.scrollTo(0, 0); }}><span dangerouslySetInnerHTML={{ __html: IC.back }} /></button>
        <button type="button" className="btn primary next" disabled={!canNext} onClick={doNext}>{last ? '查看观察结果' : '下一题'}</button>
      </div>
      <p className="tiny muted quizhint">已答 {answeredN} / {total} 题，已跳过 {skippedN} 题；跳过的题不会带来任何结果，随时可回上一题补答。</p>
    </div>
  );
}

/* ============ P4 面相结果 ============ */
export function VFaceResult() {
  const fr = useStore((s) => s.faceResult);
  const addFaceRecord = useStore((s) => s.addFaceRecord);
  const [openSrc, setOpenSrc] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (!fr) return <div className="empty"><b>还没有观察结果</b></div>;
  const uniqAdvices = [...new Set(fr.items.map((x) => x.advice).filter(Boolean))].slice(0, 3);
  const saveFace = () => {
    if (saved) { toast('这条已经在记录里了'); return; }
    const id = 'f' + Date.now();
    const rec: RecordItem = { id, type: '面相', title: '面相观察 · 记录', summary: fr.items.slice(0, 2).map((x) => x.lead).join(' '), ts: Date.now(), due: null, feedback: null, face: fr };
    addFaceRecord(rec); setSaved(true);
    toast('已记入我的记录（仅存本机）');
    openModal({ kind: 'due', recId: id });
  };
  return (
    <div className="facepage faceresult">
      <div className="pagehead">
        <div className="k">观察结果</div>
        <h1>这是你此刻看到的“象”</h1>
        <p className="sub">基于你的自述观察整理，不是对你的评价。{fr.skippedCount ? `（本次跳过 ${fr.skippedCount} 题，不参与结果）` : ''}</p>
      </div>
      <div className="sec">
        <div className="sh"><span className="no">01</span><h3>结构与特征</h3><span className="line" /></div>
        <div className="card" style={{ padding: '4px 16px' }}>
          {fr.items.map((it, idx) => (
            <div className="itemrow" key={it.id + idx}>
              <div className="t"><b>{it.lead}</b>{it.text}</div>
              <div className="meta">
                <span className="qtag">{it.id}</span>
                <button type="button" className="srcbtn" aria-expanded={openSrc === it.id + idx} aria-label={`出处 · ${it.src.split('·')[0].trim()}`} onClick={() => setOpenSrc(openSrc === it.id + idx ? null : it.id + idx)}>出处 · {it.src.split('·')[0].trim()}</button>
              </div>
              <div className={`srcnote ${openSrc === it.id + idx ? 'open' : ''}`}>{it.src}　｜　规则条目 {it.id}（原创白话转述，非古籍原文）</div>
            </div>
          ))}
        </div>
      </div>
      <div className="sec">
        <div className="sh"><span className="no">02</span><h3>可以试试</h3><span className="line" /></div>
        <ul className="points">{uniqAdvices.map((x, k) => <li key={k}><span className="bull" /><span>{x}</span></li>)}</ul>
      </div>
      <div className="disclaimerline">本页基于你的自述按规则模板整理，仅作传统文化学习与自我观察参考，不构成医疗、心理或任何决策建议；不对你的外貌、人格与价值作评价。</div>
      <div className="btnrow" style={{ marginTop: 18 }}>
        <button type="button" className="btn ghost" onClick={saveFace}>记入我的记录</button>
        <button type="button" className="btn primary" onClick={() => enterCastGate()}>起一卦对照</button>
      </div>
    </div>
  );
}
