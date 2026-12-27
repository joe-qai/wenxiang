// 关于页（按需懒加载）：来源清单、算法口径与隐私协议入口都在这里，首屏不需要（P0-PF-01）。
import { useUI } from '../state/ui';
import { SOURCE_LIST } from '../data/sources';
import { LEGAL_LABELS } from '../content/legalMeta';

/* ============ P12 关于 ============ */
export default function VAbout() {
  const openModalFromUI = useUI((s) => s.openModal);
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
