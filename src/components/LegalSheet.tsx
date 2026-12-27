// 隐私与协议弹窗正文（懒加载）：协议全文只在用户打开弹窗时下载（P0-PF-01 入口拆包）。
import { LEGAL_DOCS, LEGAL_LABELS, type LegalDocKey } from '../content/legal';

export default function LegalSheet({ doc, onSelect }: { doc: LegalDocKey; onSelect: (k: LegalDocKey) => void }) {
  const d = LEGAL_DOCS[doc];
  return (
    <div className="sheetbody legalbody">
      <h3 id="modal-title">{d.title}</h3>
      <p className="msub" id="modal-desc">更新于 {d.updated}</p>
      <p className="legallead">{d.lead}</p>
      {d.sections.map((sec) => (
        <div className="legalsec" key={sec.h}>
          <h4>{sec.h}</h4>
          {sec.lines.map((ln) => <p key={ln}>{ln}</p>)}
        </div>
      ))}
      <div className="legaltabs">{LEGAL_LABELS.map((x) => (
        <button type="button" key={x.key} className={`pill ${doc === x.key ? 'on' : ''}`} onClick={() => onSelect(x.key)}>{x.label}</button>
      ))}</div>
    </div>
  );
}
