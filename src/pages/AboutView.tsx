// 关于页（按需懒加载）：来源清单、算法口径、隐私协议入口与 AI 辅助表达（BYOK）设置都在这里，首屏不需要（P0-PF-01）。
import { useState } from 'react';
import { useUI, toast } from '../state/ui';
import { SOURCE_LIST } from '../data/sources';
import { LEGAL_LABELS } from '../content/legalMeta';
import { AI_PROVIDERS, getProvider } from '../interpreter/providers';
import { useAi } from '../state/ai';
import type { ProviderId } from '../interpreter/types';

/* ============ P12 关于 ============ */
export default function VAbout() {
  const openModalFromUI = useUI((s) => s.openModal);
  // AI 辅助表达（BYOK）：Key 只保存在本次页面内存（useAi，不写 localStorage/sessionStorage），刷新即失效。
  const aiKey = useAi((s) => s.key);
  const providerId = useAi((s) => s.providerId);
  const model = useAi((s) => s.model);
  const allowMatter = useAi((s) => s.allowMatter);
  const [keyInput, setKeyInput] = useState('');
  const [confirmMatter, setConfirmMatter] = useState(false);
  const provider = getProvider(providerId) || AI_PROVIDERS[0];

  const saveKey = () => {
    const k = keyInput.trim();
    if (!k) { toast('请先填入你的模型服务 Key'); return; }
    useAi.getState().saveKey(k);
    setKeyInput('');
    toast('已保存到本次会话（仅内存，刷新页面即失效）');
  };
  const clearKey = () => {
    useAi.getState().clearKey();
    setKeyInput('');
    toast('已清除 Key（内存中不再保留）');
  };
  const onProvider = (id: string) => {
    useAi.getState().setProvider(id as ProviderId);
    toast('已切换服务方（需要重新填入该服务方的 Key）');
  };
  const onToggleMatter = (checked: boolean) => {
    if (checked) { setConfirmMatter(true); return; }
    useAi.getState().setAllowMatter(false);
    setConfirmMatter(false);
    toast('已关闭：生成时不再附带所问之事');
  };
  const confirmMatterOn = () => {
    useAi.getState().setAllowMatter(true);
    setConfirmMatter(false);
    toast('已开启：生成时会一并发送所问之事');
  };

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
        <h3>AI 辅助表达（自带 Key · BYOK）</h3>
        <p>已开启「AI 辅助表达」：<b>自带 Key（BYOK）</b>、<b>不使用代理</b>、<b>不自动请求</b>。只有你在结果页点击按钮时，浏览器才直连你选择的服务方（白名单 {AI_PROVIDERS.length} 家，演示默认 Agnes AI）发送一次请求；不点击不会联网、不会发送任何数据。未填 Key 时结果页只显示本机规则模板改写的演示文案。</p>
        <div className="llmcard">
          <div className="llmrow"><b>接入方式</b><span className="llmbadge">BYOK · 直连模型方</span></div>
          <div className="llmrow" style={{ marginTop: 8 }}><span>本站代理</span><span className="tiny muted">未开放（不使用代理，无本站服务器中转）</span></div>
          <div className="llmrow" style={{ marginTop: 8 }}><span>Key 存储</span><span className="tiny muted">仅本次页面内存（刷新即失效，不落盘）</span></div>

          <div className="field" style={{ marginTop: 12 }}>
            <label htmlFor="byokProvider">模型服务方（仅白名单可选）</label>
            <select id="byokProvider" className="byokselect" value={providerId} onChange={(e) => onProvider(e.target.value)}>
              {AI_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}{p.note ? `（${p.note}）` : ''}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="byokModel">模型</label>
            <select id="byokModel" className="byokselect" value={model} onChange={(e) => useAi.getState().setModel(e.target.value)}>
              {provider.models.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <p className="tiny muted" style={{ marginBottom: 10 }}>端点固定为 <code>{provider.endpoint}</code>，不支持任意自定义地址；白名单以外的地址会被直接拒绝。控制台入口：<code>{provider.consoleHost}</code>。</p>

          <div className="field">
            <label htmlFor="byokKey">模型服务 Key（{provider.label} · 仅存内存）</label>
            <input id="byokKey" className="byokkey" type="password" autoComplete="off" spellCheck={false} placeholder="粘贴你自己的 API Key（仅保存在本次页面内存）" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} />
          </div>
          <div className="btnrow">
            <button type="button" className="btn soft sm" onClick={saveKey} disabled={!keyInput.trim()}>保存到本次会话</button>
            <button type="button" className="btn ghost sm" onClick={clearKey} disabled={!aiKey}>清除 Key</button>
          </div>
          <div className="llmrow" style={{ marginTop: 10 }}><span>当前 Key</span><span className="tiny muted">{aiKey ? '已设置（仅本次会话内存）' : '未设置 · 结果页显示演示文案'}</span></div>
          <div className="llmnote" style={{ marginTop: 6 }}>Key 只保存在当前页面的内存中，刷新或关闭页面即失效；不写入 localStorage / sessionStorage，不进入记录、分享卡、分享文案或日志，也不经过本站服务器。</div>

          <div className="llmrow" style={{ marginTop: 14, alignItems: 'flex-start' }}>
            <label className="switchrow" htmlFor="allowMatter">
              <input id="allowMatter" type="checkbox" checked={allowMatter} onChange={(e) => onToggleMatter(e.target.checked)} />
              <span>生成时一并发送所问之事（默认关）</span>
            </label>
          </div>
          <div className="llmnote" style={{ marginTop: 6 }}>关闭时请求体只含卦象事实与规则层解读，不含所问之事、问卷答案、复盘文字或日期。开启前需二次确认；每次生成前都可以回到本页关闭。</div>
          {confirmMatter ? (
            <div className="confirmbox" role="alertdialog" aria-labelledby="matterConfirmTitle" aria-describedby="matterConfirmDesc">
              <b id="matterConfirmTitle">确认一并发送所问之事？</b>
              <p id="matterConfirmDesc" className="tiny muted">开启后，你在起卦前写下的「所问之事」会随卦象 JSON 一起直接发送给你在 {provider.label} 开通的模型服务方；本站不中转、不保存。确定开启吗？</p>
              <div className="btnrow" style={{ marginTop: 8 }}>
                <button type="button" className="btn ghost sm" onClick={() => { setConfirmMatter(false); toast('已取消，未开启'); }}>取消</button>
                <button type="button" className="btn cinnabar sm" onClick={confirmMatterOn}>确认开启</button>
              </div>
            </div>
          ) : null}
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>本期为个人演示定位：Key 由你自备并直连所选服务方，本站不设代理与服务器；面向公众正式提供服务前，将另行完成主体确认、备案/登记与法务评估。若某服务方在你当前网络下无法直连（CORS 或网络受限），结果页会提示「网络不可用或该服务无法直连」并保留规则模板，不会自动重试。</p>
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
          <div className="verrow"><span>岁序 · 换岁</span><span>立春换岁 · 十二节换月建</span></div>
          <div className="verrow"><span>岁序 · 日柱</span><span>锚点 2000-01-01 戊午 · 按日推算</span></div>
          <div className="verrow" style={{ borderBottom: 0 }}><span>引用</span><span>《周易》公版原文 + 每条出处</span></div>
        </div>
      </div>
      <p className="footnote" style={{ marginTop: 24 }}>问象 Wenxiang · 仅作传统文化学习与自我复盘参考<br />全部内容为学习用途，不构成任何决策依据</p>
    </>
  );
}
