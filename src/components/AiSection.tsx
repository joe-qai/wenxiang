// 结果页「02 AI 辅助表达」卡（按需懒加载：只在实际进入卦象结果页时才加载，不进首屏入口包）。
// 状态：无 Key 演示卡 / 有 Key 未生成（按钮）/ 生成中（可取消）/ 成功（标识 + 编号）/ 失败降级（保留演示文案 + 原因提示）。
// 安全边界：Key 只来自内存 store（useAi），只放进本次请求头；不自动请求，只有点击按钮才发一次；不重试。
import { useEffect, useRef } from 'react';
import { toast } from '../state/ui';
import { useAi } from '../state/ai';
import { aiCastKey } from '../interpreter/castKey';
import { AI_LABEL, PROVIDER_LABELS, reasonText } from '../interpreter/labels';
import { buildAiDemo, AI_DEMO_BADGE } from '../interpreter/demo';
import type { CastResult } from '../engine/meihua';
import type { Reading } from '../data/reading';

async function copyPlainText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* 交给调用方提示 */ }
  return false;
}

export default function AiSection({ cast, reading }: { cast: CastResult; reading: Reading }) {
  // Key 与结果只在内存；仅点击按钮时发一次请求，绝不自动发。
  const aiKey = useAi((s) => s.key);
  const aiProviderId = useAi((s) => s.providerId);
  const aiStatus = useAi((s) => s.status);
  const aiResult = useAi((s) => s.result);
  const aiResultFor = useAi((s) => s.resultFor);
  const aiReason = useAi((s) => s.reason);
  const aiAllowMatter = useAi((s) => s.allowMatter);
  const ctrlRef = useRef<AbortController | null>(null);
  useEffect(() => () => { ctrlRef.current?.abort(); }, []);

  const c = cast;
  const rd = reading;
  const aiDemo = buildAiDemo(c, rd);
  const aiFor = aiCastKey(c);
  const curAiStatus = aiResultFor === aiFor ? aiStatus : 'idle';
  const curAiResult = aiResultFor === aiFor ? aiResult : null;
  const curAiReason = aiResultFor === aiFor ? aiReason : null;
  const aiProviderLabel = PROVIDER_LABELS[aiProviderId] || aiProviderId;

  const runAi = () => {
    const st = useAi.getState();
    if (!st.key || (st.status === 'loading' && st.resultFor === aiFor)) return;
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    st.setLoading(aiFor);
    // BYOK 重模块（提示词/客户端/六步后处理/编排）按需加载：只有点击按钮时才请求这段代码。
    void import('../interpreter/run').then((m) => m.runAiRewrite({
      cast: c, reading: rd, topic: c.topic || '工作', matter: c.matter || '',
      allowMatter: st.allowMatter,
      cfg: { providerId: st.providerId, model: st.model, key: st.key },
      signal: ctrl.signal,
    })).then((outcome) => {
      if (ctrlRef.current === ctrl) ctrlRef.current = null;
      const now = useAi.getState();
      if (outcome.ok) { now.setSuccess(outcome.result, aiFor); toast('已生成 AI 改写表达'); }
      else if (outcome.reason === 'cancelled') { now.resetResult(); toast(reasonText('cancelled')); }
      else { now.setFailure(outcome.reason, aiFor); toast(reasonText(outcome.reason)); }
    }).catch(() => {
      if (ctrlRef.current === ctrl) ctrlRef.current = null;
      useAi.getState().setFailure('network', aiFor);
      toast(reasonText('network'));
    });
  };
  const cancelAi = () => { ctrlRef.current?.abort(); };
  const copyAiText = async () => {
    if (!curAiResult) return;
    const ok = await copyPlainText(`${curAiResult.text}（${AI_LABEL} · 编号 ${curAiResult.aiId}）`);
    toast(ok ? '已复制（带 AI 标识与编号）' : '复制失败，请长按文案手动复制');
  };

  return (
    <div className="sec">
      <div className="sh"><span className="no">02</span><h3>AI 辅助表达</h3><span className="line" /><span className="llmbadge">{curAiResult ? AI_LABEL : AI_DEMO_BADGE}</span></div>
      {aiKey ? (
        <div className="llmcard">
          {curAiResult ? (
            <>
              <div className="llmrow"><span>编号 <code className="aiid">{curAiResult.aiId}</code></span><span className="tiny muted">{curAiResult.providerLabel} · {curAiResult.model}</span></div>
              <p className="llmtext">{curAiResult.text}</p>
              <p className="llmnote">表达层由 AI 润色（你的 Key 直连 {curAiResult.providerLabel}，不经过本站服务器）；事实层与出处由引擎确定。随记录保存时只保存在本机，不进入分享卡。</p>
              <div className="btnrow" style={{ marginTop: 10 }}>
                <button type="button" className="btn ghost sm" onClick={copyAiText}>复制带编号文案</button>
                <button type="button" className="btn ghost sm" onClick={runAi}>重新生成</button>
              </div>
            </>
          ) : curAiStatus === 'loading' ? (
            <>
              <p className="llmtext">正在由 {aiProviderLabel} 生成改写表达…（约 20 秒内完成；失败或超时会保留规则模板）</p>
              <p className="tiny muted">本次请求：卦象事实 + 规则层解读{aiAllowMatter && c.matter ? ' + 你开启的所问之事' : '（不含所问之事）'}；不重试、不自动续发。</p>
              <div className="btnrow" style={{ marginTop: 10 }}><button type="button" className="btn ghost sm" onClick={cancelAi}>取消生成</button></div>
            </>
          ) : (
            <>
              <p className="llmnote" style={{ marginBottom: 8 }}>{curAiStatus === 'fallback' && curAiReason ? `上次生成未成功：${reasonText(curAiReason)}。` : `已配置 ${aiProviderLabel}（Key 仅在本次页面内存，刷新即失效）。点击按钮才发一次请求；不点击不会联网。`}</p>
              {curAiStatus === 'fallback' ? <p className="llmtext">{aiDemo.text}</p> : null}
              <p className="tiny muted">将发送：卦象事实 + 规则层解读{aiAllowMatter && c.matter ? ' + 你开启的所问之事' : '（不含所问之事、问卷答案、复盘文字或日期）'}。AI 只改写表达，不改变卦象与出处。</p>
              <div className="btnrow" style={{ marginTop: 10, alignItems: 'center' }}>
                <button type="button" className="btn soft sm" onClick={runAi}>{curAiStatus === 'fallback' ? '再试一次' : '用 AI 改写表达'}</button>
                {aiAllowMatter && c.matter ? <span className="tiny muted">本次将发送所问之事</span> : null}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="llmcard">
          <p className="llmtext">{aiDemo.text}</p>
          <p className="tiny muted">{aiDemo.notice}在「关于 → AI 辅助表达」填入你自己的 Key（仅存内存）后，可在这里点按钮改写一次；不填则一直保留演示文案。</p>
        </div>
      )}
    </div>
  );
}
