// 关于页（按需懒加载）：来源清单、算法口径与隐私协议入口都在这里，首屏不需要（P0-PF-01）。
import { useRef } from 'react';
import { useUI, toast } from '../state/ui';
import { SOURCE_LIST } from '../data/sources';
import { LEGAL_LABELS } from '../content/legalMeta';
import { AI_BYOK_DEMO_NOTE, AI_DEMO_BADGE } from '../interpreter/demo';

/* ============ P12 关于 ============ */
export default function VAbout() {
  const openModalFromUI = useUI((s) => s.openModal);
  // BYOK 演示输入：非受控、不读取、不保存、不发送；清空仅重置 DOM 值。
  const keyRef = useRef<HTMLInputElement>(null);
  const clearKey = () => { if (keyRef.current) keyRef.current.value = ''; toast('已清空演示输入'); };
  return (
    <>
      <div className="abouthero">
        <span className="seal bigseal">象</span>
        <h1>问象</h1>
        <div className="en">WENXIANG</div>
        <p className="sl">问象见微，事在人为。</p>
      </div>
      <div className="aboutsec">
        <h3>这是什么</h3>
        <p>问象是一个纯本地的传统文化学习与自我复盘工具：以特征问卷引导面相观察，以时间、报数、数字起卦推演梅花易数卦象，并留下可回看的记录。</p>
      </div>
      <div className="aboutsec">
        <h3>这不是什么</h3>
        <ul><li>不是预测服务、咨询服务，不提供任何医疗、投资、法律或心理建议；</li><li>不宣称任何准确率，不做任何“化解”“改运”类服务；</li><li>不对你的外貌、人格或价值做任何评价。</li></ul>
      </div>
      <div className="aboutsec">
        <h3>数据说明</h3>
        <ul><li>账号体系安排在后续版本；当前版本你的问卷答案、卦例与复盘内容只保存在这台设备的浏览器里，不上传；</li><li>本地数据可随时在下方一键清除；</li><li>无第三方追踪、无统计脚本。</li></ul>
        <div className="btnrow"><button type="button" className="btn ghost" aria-label="删除我的数据" onClick={() => openModalFromUI({ kind: 'wipe' })}>删除我的数据</button></div>
      </div>
      <div className="aboutsec">
        <h3>AI 辅助表达（演示）</h3>
        <p>已开启「AI 辅助表达」<b>演示模式</b>：结果页会给出一段由本机规则模板改写生成的示例文案。接入方式为<b>自带 Key（BYOK）</b>，<b>不使用代理</b>，当前<b>不调用任何模型、不联网</b>。</p>
        <div className="llmcard">
          <div className="llmrow"><b>接入方式</b><span className="llmbadge">{AI_DEMO_BADGE}</span></div>
          <div className="llmrow" style={{ marginTop: 8 }}><span>自带 Key（BYOK）</span><span className="tiny muted">已选 · 演示</span></div>
          <div className="llmrow" style={{ marginTop: 6 }}><span className="muted">本站代理</span><span className="tiny muted">未开放（本版本不使用代理）</span></div>
          <div className="llmnote" style={{ marginTop: 10 }}>{AI_BYOK_DEMO_NOTE}</div>
          <div className="field" style={{ marginTop: 8 }}>
            <label htmlFor="byokKey">模型服务密钥（仅演示占位，不会被读取）</label>
            <input id="byokKey" ref={keyRef} className="byokkey" type="password" autoComplete="off" spellCheck={false} placeholder="演示输入：不读取、不保存、不发送" />
          </div>
          <button type="button" className="btn ghost sm" onClick={clearKey}>清空输入</button>
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>真实接入模型前，仍需确认运营主体、完成生成式 AI 备案/登记与 AI 标识评估；本演示不触发上述义务。</p>
      </div>
      <div className="aboutsec">
        <h3>隐私与协议</h3>
        <p>数据只留在本机，不上传、无账号、无第三方追踪。可查看以下短版说明：</p>
        <div className="legallinks">
          {LEGAL_LABELS.map((x) => <button type="button" key={x.key} className="btn soft" onClick={() => openModalFromUI({ kind: 'legal', doc: x.key })}>{x.label}</button>)}
        </div>
      </div>
      <div className="aboutsec">
        <h3>来源与出处</h3>
        <div className="srclist">
          {SOURCE_LIST.map((src) => (
            <div className="srcitem" key={src.id}>
              <div className="srctop"><span className={`srckind ${src.kind === '古籍原文' ? 'classic' : src.kind === '算法规则' ? 'rule' : 'orig'}`}>{src.kind}</span></div>
              <div className="srctitle">{src.title}</div>
              <div className="srcmeta">{src.origin}</div>
              <div className="srcnote2">{src.note}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="aboutsec">
        <h3>算法口径</h3>
        <div className="card" style={{ padding: '6px 14px' }}>
          <div className="verrow"><span>起卦口径</span><span>先天八卦数 1–8 · 余 0 取 8 / 6</span></div>
          <div className="verrow"><span>农历</span><span>浏览器内置中国历法换算</span></div>
          <div className="verrow" style={{ borderBottom: 0 }}><span>引用</span><span>《周易》公版原文 + 每条出处</span></div>
        </div>
      </div>
      <p className="footnote" style={{ marginTop: 24 }}>问象 Wenxiang · 仅作传统文化学习与自我复盘参考<br />全部内容为学习用途，不构成任何决策依据</p>
    </>
  );
}
