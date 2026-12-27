import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { useStore, countDue, type RecordItem } from './state/store';
import { useUI, toast, openModal } from './state/ui';
import { castByTime, castByNumbers, castByHexNo, TRI } from './engine/meihua';
import { buildReading, REL_TAG, TOPICS } from './data/reading';
import { loadReadingLib, getReadingLib } from './data/reading-lib';
import { SOURCES } from './data/sources';
import { parseShareHash } from './share/shareHash';
import { IC } from './ui/icons';
import { filterContent, NEUTRAL_FALLBACK } from './content/forbidden';
import { useAi } from './state/ai';
import { aiCastKey } from './interpreter/castKey';

// 分享面板（含 qrcode-generator / shareCard）、协议正文、爻辞库、面相三视图与关于页均按需加载：
// 不进入首屏入口包（P0-PF-01）。
const SharePanel = lazy(() => import('./components/SharePanel'));
const LegalSheet = lazy(() => import('./components/LegalSheet'));
const VFaceIntro = lazy(() => import('./pages/FaceViews').then((m) => ({ default: m.VFaceIntro })));
const VFaceQuiz = lazy(() => import('./pages/FaceViews').then((m) => ({ default: m.VFaceQuiz })));
const VFaceResult = lazy(() => import('./pages/FaceViews').then((m) => ({ default: m.VFaceResult })));
const VAbout = lazy(() => import('./pages/AboutView'));
/** 岁序观察四视图（v0.6.0）：含 1900–2100 节气表，按需加载，不进首屏入口包。 */
const VYearIntro = lazy(() => import('./pages/SuiViews').then((m) => ({ default: m.VYearIntro })));
const VYearNow = lazy(() => import('./pages/SuiViews').then((m) => ({ default: m.VYearNow })));
const VYearTerms = lazy(() => import('./pages/SuiViews').then((m) => ({ default: m.VYearTerms })));
const VYearReview = lazy(() => import('./pages/SuiViews').then((m) => ({ default: m.VYearReview })));
/** 结果页「02 AI 辅助表达」卡：进入结果页才加载，并进一步把 BYOK 重模块（prompt/client/pipeline/run）留到点击按钮时再加载。 */
const AiSection = lazy(() => import('./components/AiSection'));

type ViewName = ReturnType<typeof useStore.getState>['view'];

/* ============ 无障碍：弹层焦点管理 ============ */
const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** 键盘可达的「可点击卡片」：Enter / Space 激活（Space 阻止页面滚动）。 */
function onCardKey(fn: () => void) {
  return (e: ReactKeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
  };
}

/** 断语库按需加载状态：加载完成后自动重渲染，使结果页显示完整断语库。 */
let libReady = false;
const libSubs = new Set<() => void>();
function ensureReadingLib() {
  if (libReady) return;
  void loadReadingLib().then(() => { libReady = true; libSubs.forEach((f) => f()); }).catch(() => { /* 回退到卦辞主题句 */ });
}
function subscribeLib(cb: () => void) { libSubs.add(cb); return () => { libSubs.delete(cb); }; }
function useReadingLib() {
  return useSyncExternalStore(subscribeLib, () => getReadingLib(), () => getReadingLib());
}

/** 下载图片数据 URL（a[download]）；失败时提示用户长按保存。 */
function downloadDataUrl(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

const go = (v: ViewName) => useStore.getState().setView(v);
/** 进入起卦（卜卦）流程：此刻才校验是否已确认 18 岁以上；深链回看卦象时不触发。 */
function enterCastGate() {
  const st = useStore.getState();
  let acked = st.ageAck;
  if (!acked) { try { acked = sessionStorage.getItem('wenxiang.ageAck') === '1'; } catch { /* ignore */ } }
  if (!acked) useUI.getState().openGate();
  st.setView('castGate');
}

function fmtTs(ts: number) { const d = new Date(ts); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function fmtDue(ts: number) { const d = new Date(ts); return `${d.getMonth() + 1}月${d.getDate()}日`; }
function dtLocalInput(dt: Date) { const p = (n: number) => String(n).padStart(2, '0'); return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}`; }
function sanitizeNum(v: string): number | null { const n = Number(v); if (!Number.isFinite(n)) return null; const f = Math.floor(n); if (f < 1 || f > 999) return null; return f; }
function formatWhen(dt: Date) { const p = (n: number) => String(n).padStart(2, '0'); return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())} ${p(dt.getHours())}:${p(dt.getMinutes())}`; }
function randNum() { const b = new Uint32Array(1); crypto.getRandomValues(b); return (b[0] % 999) + 1; }
function methodLabel(m: string) { return m === 'time' ? '时间起卦' : m === 'report' ? '报数起卦' : m === 'share' ? '分享回看' : '数字起卦'; }

function goBack(v: ViewName) {
  if (v === 'faceQuiz' || v === 'faceResult' || v === 'faceIntro') { go('home'); return; }
  if (v === 'castGate') { go('home'); return; }
  if (v === 'castPick') { go('castGate'); return; }
  if (v === 'castTime' || v === 'castReport' || v === 'castNumber' || v === 'hexResult') { go('castPick'); return; }
  if (v === 'recordDetail') { go(useStore.getState().recBack); return; }
  if (v === 'yearIntro') { go('home'); return; }
  if (v === 'yearNow') { go('yearIntro'); return; }
  if (v === 'yearTerms' || v === 'yearReview') { go('yearNow'); return; }
  go('home');
}
/* ============ 壳 ============ */
const TITLES: Record<ViewName, string> = {
  home: '问象 Wenxiang', faceIntro: '面相观察', faceQuiz: '面相观察', faceResult: '观察结果',
  castGate: '起卦之前', castPick: '起卦推演', castTime: '时间起卦', castReport: '报数起卦', castNumber: '数字起卦',
  hexResult: '卦象推演结果', records: '我的记录', recordDetail: '记录回看', about: '关于问象',
  yearIntro: '岁序观察', yearNow: '今日岁序', yearTerms: '二十四节气', yearReview: '年度复盘',
};
const TABS: { id: 'home' | 'records' | 'about'; label: string; icon: string }[] = [
  { id: 'home', label: '首页', icon: IC.home }, { id: 'records', label: '记录', icon: IC.book }, { id: 'about', label: '关于', icon: IC.about },
];

export default function App() {
  const view = useStore((s) => s.view);
  const isMain = view === 'home' || view === 'records' || view === 'about';
  const tab = useStore((s) => s.tab);
  const ageAck = useStore((s) => s.ageAck);
  const { gateOpen, gateDenied, acceptGate, denyGate, backFromDeny, openGate } = useUI();

  useEffect(() => {
    // 分享二维码深链（#hex=卦序.动爻）是「回看别人分享的卦」，不是「卜卦」：不先弹 18 岁提示；
    // 只有用户点「我也起一卦」进入起卦流程时才校验年龄（见 enterCastGate）。
    if (parseShareHash(window.location.hash)) return;
    let acked = false;
    try { acked = sessionStorage.getItem('wenxiang.ageAck') === '1'; } catch { /* ignore */ }
    if (!acked && !ageAck) openGate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ageAck) { try { sessionStorage.setItem('wenxiang.ageAck', '1'); } catch { /* ignore */ } }
  }, [ageAck]);

  // 分享二维码深链：#hex=卦序.动爻 → 还原同一卦（只含卦序与动爻，不含所问之事），打开即进入结果页。
  useEffect(() => {
    const apply = () => {
      const hit = parseShareHash(window.location.hash);
      if (!hit) return;
      const c = castByHexNo(hit.no, hit.moving);
      if (!c) return;
      const st = useStore.getState();
      st.setCastResult(c); st.setShared(true); st.setSavedCast(false); st.setMatter(''); st.setView('hexResult');
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* ignore */ }
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, []);

  useEffect(() => {
    document.title = view === 'home' ? '问象 Wenxiang · 传统文化学习与自我复盘' : `${TITLES[view]} · 问象`;
  }, [view]);

  return (
    <div id="phone">
      <a className="skiplink" href="#view">跳到主要内容</a>
      <header className="topbar" role="banner">
        {isMain ? (
          <>
            {/* 主视图顶部只保留左上角 logo（首页）；「我的记录 / 关于」页自身有标题，顶部不再重复标题 */}
            <div className="side">{view === 'home' ? <span className="seal sm">象</span> : null}</div>
            <div className="ttl" aria-hidden="true" />
            <div className="side" />
          </>
        ) : (
          <>
            <div className="side"><button type="button" className="back" aria-label="返回" onClick={() => goBack(view)}><span dangerouslySetInnerHTML={{ __html: IC.back }} /></button></div>
            <div className="ttl">{TITLES[view]}</div>
            <div className="side"><button type="button" className="back home" aria-label="返回首页" title="返回首页" onClick={() => go('home')}><span dangerouslySetInnerHTML={{ __html: IC.home }} /></button></div>
          </>
        )}
      </header>
      <main id="view" key={view} className="fadein" tabIndex={-1} aria-label="主要内容">
        <Suspense fallback={<div className="empty"><b>载入中…</b></div>}><ViewSwitch view={view} /></Suspense>
      </main>
      {isMain ? (
        <nav className="tabbar" aria-label="主导航">
          {TABS.map((t) => (
            <button type="button" key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
              <span dangerouslySetInnerHTML={{ __html: t.icon }} /><span>{t.label}</span>
            </button>
          ))}
        </nav>
      ) : null}
      <GateGate />
      <Toast />
      <Modals />
    </div>
  );
}

function ViewSwitch({ view }: { view: ViewName }) {
  switch (view) {
    case 'home': return <VHome />;
    case 'faceIntro': return <VFaceIntro />;
    case 'faceQuiz': return <VFaceQuiz />;
    case 'faceResult': return <VFaceResult />;
    case 'castGate': return <VCastGate />;
    case 'castPick': return <VCastPick />;
    case 'castTime': return <VCastTime />;
    case 'castReport': return <VCastReport />;
    case 'castNumber': return <VCastNumber />;
    case 'hexResult': return <VHexResult />;
    case 'records': return <VRecords />;
    case 'recordDetail': return <VRecordDetail />;
    case 'about': return <VAbout />;
    case 'yearIntro': return <VYearIntro />;
    case 'yearNow': return <VYearNow />;
    case 'yearTerms': return <VYearTerms />;
    case 'yearReview': return <VYearReview />;
    default: return <VHome />;
  }
}

/* ============ 无障碍：弹层焦点管理（dialog 语义 + 初始聚焦 + 焦点陷阱 + Esc + 焦点归还） ============ */
function useDialog<T extends HTMLElement>(open: boolean, onClose: () => void, resetKey?: unknown) {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useLayoutEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const root = ref.current;
    const items = () => {
      const el = ref.current;
      if (!el) return [] as HTMLElement[];
      return Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.getClientRects().length > 0);
    };
    const first = items()[0];
    (first ?? root)?.focus?.();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) { e.preventDefault(); root?.focus?.(); return; }
      const firstEl = list[0], lastEl = list[list.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (active === firstEl || active === root || !active || !list.includes(active as HTMLElement))) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && (active === lastEl || !list.includes(active as HTMLElement))) { e.preventDefault(); firstEl.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) prev.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resetKey]);
  return ref;
}

/* ============ 年龄提示（首次进入） ============ */
function GateGate() {
  const { gateOpen, gateDenied, acceptGate, denyGate, backFromDeny } = useUI();
  const setAgeAck = useStore((s) => s.setAgeAck);
  const ref = useDialog<HTMLDivElement>(gateOpen, () => { /* 年龄提示必须二选一，不允许 Esc 跳过 */ }, gateDenied ? 'denied' : 'main');
  if (!gateOpen) return null;
  return (
    <div id="gate" className={`open ${gateDenied ? 'denied' : ''}`} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-desc">
      <div className="gmain">
        <div className="gseal seal" aria-hidden="true">象</div>
        <h2 id="gate-title">问象</h2>
        <div className="gtxt" id="gate-desc">本工具面向 <b>18 岁以上成年人</b>，内容为传统文化（《周易》与相术文献）的学习与自我复盘，不含预测、咨询或医疗建议。</div>
        <div className="gbtns">
          <button type="button" className="btn primary" onClick={() => { setAgeAck(true); acceptGate(); }}>我已满 18 岁，进入</button>
          <div className="btnrow" style={{ justifyContent: 'center', marginTop: 12 }}>
            <button type="button" className="gno" onClick={denyGate}>我未满 18 岁，或暂不继续</button>
          </div>
        </div>
      </div>
      <div className="gdeny">
        <div className="gseal seal" aria-hidden="true">象</div>
        <h2>没关系</h2>
        <div className="gtxt">本工具面向 <b>18 岁以上成年人</b>设计。如你是未成年人，请由家长或老师陪同，在适合你的学习渠道了解传统文化。页面已停止，不会记录任何内容。</div>
        <div className="gbtns"><button type="button" className="btn primary" onClick={backFromDeny}>返回，重新选择</button></div>
        <div className="gtxt" style={{ fontSize: 12, marginTop: 12 }}>点「返回」会回到上一个提示页，无需刷新浏览器。</div>
      </div>
    </div>
  );
}

/* ============ Toast / Modal ============ */
function Toast() {
  const toastState = useUI((s) => s.toast);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!toastState) return;
    setShow(true);
    const t = window.setTimeout(() => setShow(false), 2100);
    return () => window.clearTimeout(t);
  }, [toastState]);
  // role=status + aria-live：读屏器在提示出现时礼貌播报；视觉上用透明度显现，读屏始终可读。
  return <div id="toast" className={show ? 'show' : ''} role="status" aria-live="polite" aria-atomic="true">{toastState?.msg || ''}</div>;
}

function Modals() {
  const { modal, closeModal } = useUI();
  const records = useStore((s) => s.records);
  const s = useStore.getState();
  const ref = useDialog<HTMLDivElement>(!!modal, closeModal, modal?.kind || 'none');
  if (!modal) return <div id="modal" />;
  const recId = 'recId' in modal ? modal.recId : null;
  const rec = recId ? records.find((r) => r.id === recId) : null;
  return (
    <div id="modal" className="open">
      <div className="backdrop" onClick={closeModal} aria-hidden="true" />
      <div
        className={`sheet ${modal.kind === 'share' ? 'share' : modal.kind === 'legal' ? 'legal' : ''}`}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby="modal-desc"
        tabIndex={-1}
      >
        <div className="grab" aria-hidden="true" />
        {modal.kind === 'share' ? (
          <Suspense fallback={<div className="sheetbody"><h3 id="modal-title">分享这一卦</h3><p className="msub" id="modal-desc">正在载入分享面板…</p><div className="sharewait">正在本机生成分享卡…</div></div>}>
            <SharePanel />
          </Suspense>
        ) : null}
        {modal.kind === 'share' ? (
          <button type="button" className="sheetx" onClick={closeModal} aria-label="关闭分享面板" dangerouslySetInnerHTML={{ __html: IC.close }} />
        ) : null}
        {modal.kind === 'due' && rec ? (
          <>
            <h3 id="modal-title">什么时候回看这条记录？</h3>
            <p className="msub" id="modal-desc">到期后会在首页提醒你；只在本地留一个日期，不发通知。</p>
            <div className="sheetopts">
              <button type="button" className="sheetopt" onClick={() => { s.setDue(rec.id, 7); closeModal(); toast('已设置 7 天后回看'); }} aria-label="设置 7 天后回看"><div><b>7 天后</b><br /><span>短期的一个节律，看看变化</span></div><span aria-hidden="true">→</span></button>
              <button type="button" className="sheetopt" onClick={() => { s.setDue(rec.id, 30); closeModal(); toast('已设置 30 天后回看'); }} aria-label="设置 30 天后回看"><div><b>30 天后</b><br /><span>中期的回看，适合工作与关系</span></div><span aria-hidden="true">→</span></button>
              <div className="btnrow" style={{ marginTop: 2 }}><button type="button" className="btn soft" onClick={() => { s.setDue(rec.id, 0); closeModal(); toast('已记入，未设回看日期'); }}>暂不设置</button></div>
            </div>
          </>
        ) : null}
        {modal.kind === 'delete' && recId ? (
          <>
            <div className="confirm-t" id="modal-title">删除这条记录？</div>
            <div className="confirm-d" id="modal-desc">删除后无法恢复；只影响本机这一条。</div>
            <div className="btnrow"><button type="button" className="btn ghost" onClick={closeModal}>取消</button><button type="button" className="btn cinnabar" onClick={() => { s.deleteRecord(recId); closeModal(); toast('已删除这一条'); }}>删除</button></div>
          </>
        ) : null}
        {modal.kind === 'clear' ? (
          <>
            <div className="confirm-t" id="modal-title">清除全部记录？</div>
            <div className="confirm-d" id="modal-desc">将删除本机上全部 {records.length} 条记录，无法恢复。</div>
            <div className="btnrow"><button type="button" className="btn ghost" onClick={closeModal}>取消</button><button type="button" className="btn cinnabar" onClick={() => { s.clearRecords(); closeModal(); toast('已清除本机全部记录'); }}>清除全部</button></div>
          </>
        ) : null}
        {modal.kind === 'wipe' ? (
          <>
            <div className="confirm-t" id="modal-title">删除我的数据？</div>
            <div className="confirm-d" id="modal-desc">将清空本机上全部记录（当前 {records.length} 条）以及引导状态，无法恢复。</div>
            <div className="btnrow"><button type="button" className="btn ghost" onClick={closeModal}>取消</button><button type="button" className="btn cinnabar" onClick={() => { s.resetAll(); try { sessionStorage.removeItem('wenxiang.ageAck'); } catch { /* ignore */ } closeModal(); toast('已清除本机全部记录'); }}>确认删除</button></div>
          </>
        ) : null}
        {modal.kind === 'legal' ? (
          <Suspense fallback={<div className="sheetbody legalbody"><h3 id="modal-title">隐私与协议</h3><p className="msub" id="modal-desc">正在载入说明…</p></div>}>
            <LegalSheet doc={modal.doc} onSelect={(k) => useUI.getState().openModal({ kind: 'legal', doc: k })} />
          </Suspense>
        ) : null}
        {modal.kind === 'legal' ? (
          <button type="button" className="sheetx" onClick={closeModal} aria-label="关闭说明" dangerouslySetInnerHTML={{ __html: IC.close }} />
        ) : null}
      </div>
    </div>
  );
}

/* ============ P1 首页 ============ */
function VHome() {
  const records = useStore((s) => s.records);
  const due = countDue(records);
  return (
    <>
      <section className="hero">
        <div className="brandrow"><h1 className="bigname">问象</h1></div>
        <div className="en">Wenxiang · Study Notes</div>
        <p className="slogan">问象见微，事在人为。</p>
        <p className="lede">传统文化学习与自我复盘工具 · 数据只留在这台设备</p>
      </section>
      {due > 0 ? <button type="button" className="remind" aria-label={`有 ${due} 条记录可回看`} onClick={() => go('records')}><span className="dot" aria-hidden="true" /><b>有 {due} 条记录可回看</b><span>· 看看当时想的和现在</span></button> : null}
      <div className="entries">
        <button type="button" className="entry face" onClick={() => go('faceIntro')}>
          <span className="stamp" aria-hidden="true">观</span>
          <div className="num">其一 · 观人</div>
          <div className="etitle">面相观察</div>
          <div className="edesc">15 道自述式题目，引导你观察三停、五官与神态，并附上中性的生活化建议。</div>
          <div className="arrow" aria-hidden="true"><span dangerouslySetInnerHTML={{ __html: IC.arrow }} /></div>
        </button>
        <button type="button" className="entry hex" onClick={() => enterCastGate()}>
          <span className="stamp" aria-hidden="true">易</span>
          <div className="num">其二 · 问事</div>
          <div className="etitle">起卦推演</div>
          <div className="edesc">梅花易数：时间、报数、数字三种起卦，给出本卦、互卦、变卦与体用关系。</div>
          <div className="arrow" aria-hidden="true"><span dangerouslySetInnerHTML={{ __html: IC.arrow }} /></div>
        </button>
        <button type="button" className="entry time" onClick={() => go('yearIntro')}>
          <span className="stamp" aria-hidden="true">岁</span>
          <div className="num">其三 · 观时</div>
          <div className="etitle">岁序观察</div>
          <div className="edesc">以干支与节气读时间：看今日岁序、今年干支与二十四节气，把这一年的记录归成时间轴。</div>
          <div className="arrow" aria-hidden="true"><span dangerouslySetInnerHTML={{ __html: IC.arrow }} /></div>
        </button>
      </div>
      <p className="footnote">仅供传统文化学习与自我复盘参考，不构成任何预测、医疗、投资、法律或心理建议。</p>
    </>
  );
}

/* ============ P5 起卦之前：三不占 ============ */
function VCastGate() {
  const ack = useStore((s) => s.castGateAck);
  const matter = useStore((s) => s.cast.matter);
  const { setCastGateAck, setMatter } = useStore.getState();
  const ok = ack && matter.trim().length >= 2;
  // 进入本页时：把上一次起卦的"所问"清空（会话内也不缓存成"永远是这件事"）
  useEffect(() => {
    const s = useStore.getState();
    if (s.cast.matter.trim().length >= 2) {
      s.setMatter('');
      s.setCastGateAck(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="gatepage">
      <div className="pagehead gatehead">
        <h1 className="sr-only">起卦之前</h1>
        <p className="sub">先确认三不占，再写下这一次要问的事（不会缓存）。</p>
      </div>
      {/* 三不占：左右三栏等宽平铺铺满整行（不压缩字号），随视口自适应 */}
      <div className="gate-tiles" role="group" aria-label="三不占">
        <div className="gate-tile"><span className="gi-no" aria-hidden="true">一</span><b>无事不起卦</b><span>先写下真正想问的事</span></div>
        <div className="gate-tile"><span className="gi-no" aria-hidden="true">二</span><b>不信不起卦</b><span>不信这套规则就别勉强</span></div>
        <div className="gate-tile"><span className="gi-no" aria-hidden="true">三</span><b>心不诚不起卦</b><span>只是好奇试探，改日再来</span></div>
      </div>
      <div className="gate-form">
        <label className="sectlabel gate-label" htmlFor="matterInput"><span>我想问的事（一句话，仅存本机）</span><span className="tiny">必填 · 每次重填</span></label>
        <div className="field"><input id="matterInput" className="matter" type="text" maxLength={60} placeholder="例如：这次要不要换工作？" value={matter} onChange={(e) => setMatter(e.target.value)} aria-required="true" aria-describedby="matterHint" /></div>
        <p className="tiny muted gate-hint" id="matterHint">{matter.trim().length >= 2 ? '已记下这一次要问的事，起卦后不可改。' : '至少 2 个字；每次起卦都会清空重来。'}</p>
        <button type="button" role="checkbox" aria-checked={ack} className={`opt gate-ack ${ack ? 'on' : ''}`} onClick={() => setCastGateAck(!ack)}><span className="dot" aria-hidden="true" /><span>想清楚了，诚心起这一卦，不预设答案。</span></button>
      </div>
      <div className="gate-actions">
        <div className="cta gate-cta"><button type="button" className="btn primary" id="gateBtn" disabled={!ok} onClick={() => {
          if (!ok) { toast('请先写下所问之事，并勾选诚心确认'); return; }
          const check = filterContent(matter, 'input');
          if (check.blocked) { toast(NEUTRAL_FALLBACK); return; }
          if (check.rewritten) { setMatter(check.text); toast('已把表述调整为中性说法'); }
          go('castPick');
        }}>三不占已确认，选择起卦方式</button></div>
        <div className="gate-foot"><button type="button" className="linkbtn" onClick={() => go('home')}>暂不起卦，回首页</button></div>
      </div>
      <p className="disclaimerline gate-disc">三不占为传统规约提醒；本工具不提供预测或化解服务。</p>
    </div>
  );
}

/* ============ P6 起卦方式 ============ */
function VCastPick() {
  const matter = useStore((s) => s.cast.matter);
  const { setCastResult, setSavedCast } = useStore.getState();
  const cards = [
    { id: 'time', t: '时间起卦', d: '以此刻（可手改）的农历年、月、日、时起卦；约 20 秒。', tag: '当下', icon: '时' },
    { id: 'report', t: '报数起卦', d: '心里想一件事，随口报两个 1–999 的数；约 20 秒。', tag: '问事', icon: '数' },
    { id: 'number', t: '数字起卦', d: '直接输入两个 1–999 的数字来起卦；约 20 秒。', tag: '自定', icon: '几' },
  ];
  const pick = (id: string) => {
    setCastResult(null); setSavedCast(false);
    if (id === 'time') go('castTime'); else if (id === 'report') go('castReport'); else go('castNumber');
  };
  return (
    <>
      <div className="pagehead">
        <div className="k">其二 · 问事</div>
        <h1>梅花易数</h1>
        <p className="sub">三不占已确认 · 所问「{matter.slice(0, 40)}{matter.length > 40 ? '…' : ''}」。选一种方式起卦，结果会给出本卦、互卦、变卦与体用关系，每一步都可复核。</p>
      </div>
      <div className="entries" style={{ marginTop: 16 }}>
        {cards.map((c) => (
          <button type="button" key={c.id} className="card" aria-label={`选择${c.t}`} style={{ textAlign: 'left', cursor: 'pointer', position: 'relative', padding: '18px 18px 16px' }} onClick={() => pick(c.id)}>
            <div className="num kicker" style={{ opacity: 1 }}>{c.icon} · {c.tag}</div>
            <div className="etitle serif" style={{ fontSize: 21, marginTop: 6, fontWeight: 700 }}>{c.t}</div>
            <div className="small muted" style={{ marginTop: 5, paddingRight: 34 }}>{c.d}</div>
            <div style={{ position: 'absolute', right: 14, bottom: 14, width: 34, height: 34, borderRadius: '50%', background: 'var(--paper2)', display: 'grid', placeItems: 'center', color: 'var(--ink)' }}><span dangerouslySetInnerHTML={{ __html: IC.arrow }} /></div>
          </button>
        ))}
      </div>
      <p className="tiny muted" style={{ textAlign: 'center', marginTop: 18 }}>三种方式同为传统梅花易数起卦法；规则与算例见“关于 → 算法口径”。</p>
    </>
  );
}

function TopicPills() {
  const topic = useStore((s) => s.cast.topic);
  const setTopic = useStore((s) => s.setTopic);
  return (
    <div className="pills" id="topicPills" role="radiogroup" aria-label="这件事更接近哪一类？">
      {TOPICS.map((t) => <button type="button" key={t} role="radio" aria-checked={topic === t} className={`pill ${topic === t ? 'on' : ''}`} onClick={() => setTopic(t)}>{t}</button>)}
    </div>
  );
}

/* ============ P7 时间起卦 ============ */
function VCastTime() {
  const cast = useStore((s) => s.cast);
  const { setCastTime, setCastResult } = useStore.getState();
  const dt = new Date(cast.time);
  let preview: { lunar: string; yearBranch: string; month: string; day: string; hourBranch: string; upper: string; lower: string; moving: number } | null = null;
  let err = false;
  try {
    const c = castByTime(dt);
    preview = { lunar: c.meta.lunar || '', yearBranch: c.meta.yearBranch || '', month: c.meta.month || '', day: c.meta.day || '', hourBranch: c.meta.hourBranch || '', upper: `${TRI[c.ben.upper].n}${TRI[c.ben.upper].nat}`, lower: `${TRI[c.ben.lower].n}${TRI[c.ben.lower].nat}`, moving: c.moving };
  } catch { err = true; }
  const onInput = (v: string) => { const d = new Date(v); if (!isNaN(d.getTime())) setCastTime(d.getTime()); };
  const doCast = () => {
    try {
      const c = castByTime(dt);
      c.topic = useStore.getState().cast.topic; c.matter = useStore.getState().cast.matter || '';
      setCastResult(c); go('hexResult');
    } catch { toast('农历换算不可用，请改用数字起卦'); }
  };
  return (
    <>
      <div className="pagehead"><div className="k">梅花易数 · 时间起卦</div><h1>以此时起卦</h1><p className="sub">默认取你此刻的本地时间，也可以手动改为想问事的时刻。</p></div>
      <div className="sectlabel"><label htmlFor="timeInput">起卦时间</label><button type="button" className="linkbtn" aria-label="用此刻" onClick={() => setCastTime(Date.now())}>用此刻</button></div>
      <div className="field"><input id="timeInput" type="datetime-local" value={dtLocalInput(dt)} onChange={(e) => onInput(e.target.value)} /></div>
      {err || !preview ? (
        <div className="readout"><div className="r"><span>农历换算不可用</span><b>请检查浏览器或改用数字起卦</b></div></div>
      ) : (
        <div className="readout">
          <div className="r"><span>公历</span><b>{formatWhen(dt)}</b></div>
          <div className="r"><span>农历</span><b>{preview.lunar}</b></div>
          <div className="r"><span>年支 / 月 / 日 / 时支</span><b>{preview.yearBranch} · {preview.month} · {preview.day} · {preview.hourBranch}</b></div>
          <div className="r"><span>预排（未定）</span><b style={{ color: 'var(--cinnabar)' }}>上卦 {preview.upper} · 下卦 {preview.lower} · 动爻 第{preview.moving}爻</b></div>
        </div>
      )}
      <div className="sectlabel"><span>这件事更接近哪一类？</span><span className="tiny">影响解读侧重，不影响起卦</span></div>
      <TopicPills />
      <div className="notebox">起卦后结果确定，不可修改；若想重摇，请回到上一步重新选择。</div>
      <div className="cta"><button type="button" className="btn primary" id="timeCastBtn" onClick={doCast}>以此时间起卦</button></div>
    </>
  );
}

/* ============ P8 报数起卦 ============ */
function VCastReport() {
  const cast = useStore((s) => s.cast);
  const { setReportNum, setCastResult, setSavedCast } = useStore.getState();
  const [ra, rb] = cast.report;
  const ok = ra !== null && rb !== null;
  const input = (i: 0 | 1, v: string) => setReportNum(i, v === '' ? null : sanitizeNum(v));
  const preview = ok ? castByNumbers(ra!, rb!, 'report') : null;
  const fillRandom = () => { setReportNum(0, randNum()); setReportNum(1, randNum()); toast('已随机取两个 1–999 的数'); };
  const doCast = () => {
    if (!ok) return;
    const c = castByNumbers(ra!, rb!, 'report'); c.topic = cast.topic; c.matter = cast.matter || '';
    setSavedCast(false); setCastResult(c); go('hexResult');
  };
  const fieldErr = (v: string) => v !== '' && sanitizeNum(v) === null;
  return (
    <>
      <div className="pagehead"><div className="k">梅花易数 · 报数起卦</div><h1>随口报两个数</h1><p className="sub">心里想着一件事，随口说出两个 1–999 的整数，填在下面。</p></div>
      <div className="row2">
        <div className={`field ${fieldErr(String(ra ?? '')) ? 'err' : ''}`}>
          <label htmlFor="repA">第一个数</label>
          <input id="repA" type="number" inputMode="numeric" min={1} max={999} placeholder="1–999" value={ra ?? ''} onChange={(e) => input(0, e.target.value)} aria-describedby="repAHint" aria-invalid={fieldErr(String(ra ?? ''))} />
          <div className="msg" id="repAHint">{ra !== null ? `已输入 ${ra}` : '请输入 1–999 的整数'}</div>
        </div>
        <div className={`field ${fieldErr(String(rb ?? '')) ? 'err' : ''}`}>
          <label htmlFor="repB">第二个数</label>
          <input id="repB" type="number" inputMode="numeric" min={1} max={999} placeholder="1–999" value={rb ?? ''} onChange={(e) => input(1, e.target.value)} aria-describedby="repBHint" aria-invalid={fieldErr(String(rb ?? ''))} />
          <div className="msg" id="repBHint">{rb !== null ? `已输入 ${rb}` : '请输入 1–999 的整数'}</div>
        </div>
      </div>
      <button type="button" className="linkbtn" aria-label="随机取两个数" onClick={fillRandom} style={{ textDecorationThickness: 1 }}>想不出来？让页面帮你随机取两个数（浏览器安全随机源，可手改）</button>
      {preview ? (
        <div className="readout">
          <div className="r"><span>上卦</span><b>{TRI[preview.ben.upper].n}{TRI[preview.ben.upper].nat}</b></div>
          <div className="r"><span>下卦</span><b>{TRI[preview.ben.lower].n}{TRI[preview.ben.lower].nat}</b></div>
          <div className="r"><span>动爻</span><b style={{ color: 'var(--cinnabar)' }}>第 {preview.moving} 爻</b></div>
        </div>
      ) : null}
      <div className="sectlabel"><span>这件事更接近哪一类？</span></div>
      <TopicPills />
      <div className="cta"><button type="button" className="btn primary" id="repBtn" disabled={!ok} onClick={doCast}>起卦</button></div>
    </>
  );
}

/* ============ P7b 数字起卦 ============ */
function VCastNumber() {
  const cast = useStore((s) => s.cast);
  const { setCastNum, setCastResult, setSavedCast } = useStore.getState();
  const [na, nb] = cast.numbers;
  const ok = na !== null && nb !== null;
  const preview = ok ? castByNumbers(na!, nb!, 'number') : null;
  const input = (i: 0 | 1, v: string) => setCastNum(i, v === '' ? null : sanitizeNum(v));
  const doCast = () => { if (!ok) return; const c = castByNumbers(na!, nb!, 'number'); c.topic = cast.topic; c.matter = cast.matter || ''; setSavedCast(false); setCastResult(c); go('hexResult'); };
  const fieldErr = (v: string) => v !== '' && sanitizeNum(v) === null;
  return (
    <>
      <div className="pagehead"><div className="k">梅花易数 · 数字起卦</div><h1>输入两个数字</h1><p className="sub">任意两个 1–999 的整数都可以；它们会按除八、除六的规则化为卦。</p></div>
      <div className="row2">
        <div className={`field ${fieldErr(String(na ?? '')) ? 'err' : ''}`}><label htmlFor="numA">上卦数</label><input id="numA" type="number" inputMode="numeric" min={1} max={999} placeholder="1–999" value={na ?? ''} onChange={(e) => input(0, e.target.value)} aria-describedby="numHint" aria-invalid={fieldErr(String(na ?? ''))} /></div>
        <div className={`field ${fieldErr(String(nb ?? '')) ? 'err' : ''}`}><label htmlFor="numB">下卦数</label><input id="numB" type="number" inputMode="numeric" min={1} max={999} placeholder="1–999" value={nb ?? ''} onChange={(e) => input(1, e.target.value)} aria-describedby="numHint" aria-invalid={fieldErr(String(nb ?? ''))} /></div>
      </div>
      <p className="tiny muted" id="numHint">上卦数 ÷ 8 的余数定上卦，下卦数 ÷ 8 的余数定下卦，两数之和 ÷ 6 的余数定动爻（余 0 取 8 / 6）。</p>
      {preview ? (
        <div className="readout">
          <div className="r"><span>上卦</span><b>{TRI[preview.ben.upper].n}{TRI[preview.ben.upper].nat}</b></div>
          <div className="r"><span>下卦</span><b>{TRI[preview.ben.lower].n}{TRI[preview.ben.lower].nat}</b></div>
          <div className="r"><span>动爻</span><b style={{ color: 'var(--cinnabar)' }}>第 {preview.moving} 爻</b></div>
        </div>
      ) : null}
      <div className="sectlabel"><span>这件事更接近哪一类？</span></div>
      <TopicPills />
      <div className="cta"><button type="button" className="btn primary" id="numBtn" disabled={!ok} onClick={doCast}>起卦</button></div>
    </>
  );
}

/* ============ 卦象绘制 ============ */
function drawHex(lines: number[], moving: number | null, big = false) {
  return (
    <div className="hexfig">
      {lines.slice().reverse().map((v, ri) => {
        const idx = lines.length - ri;
        return (
          <div key={idx} className={`yao ${v ? 'yang' : 'yin'}${moving === idx ? ' moving' : ''}`}>
            {v ? <i /> : <><i /><i /></>}
            {moving === idx ? <span className="mk">{`动·${big ? `第${idx}爻` : ''}`}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

/* ============ P9 卦象结果 ============ */
function VHexResult() {
  const cast = useStore((s) => s.cast);
  const savedCast = useStore((s) => s.savedCast);
  const shared = useStore((s) => s.shared);
  const { addCastRecord, setSavedCast } = useStore.getState();
  useReadingLib();
  useEffect(() => { ensureReadingLib(); }, []);
  // 爻辞库（yao-ci.json，384 条）按需加载：首屏/其它视图不请求，进入结果页后再取（P0-PF-01）。
  const [yao, setYao] = useState<typeof import('./data/yao') | null>(null);
  useEffect(() => {
    let alive = true;
    import('./data/yao').then((m) => { if (alive) setYao(m); }).catch(() => { /* 爻辞暂缺 */ });
    return () => { alive = false; };
  }, []);
  const c = cast.result;
  if (!c) return <div className="empty"><b>还没有卦象</b><div className="btnrow" style={{ justifyContent: 'center' }}><button type="button" className="btn primary" onClick={() => go('castPick')}>去起一卦</button></div></div>;
  const rd = buildReading(c, c.topic || '工作');
  const yaoName = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][c.moving - 1];
  const saveCast = () => {
    if (savedCast) { toast('这条已经在记录里了'); return; }
    const aiNow = useAi.getState();
    const aiForCast = aiNow.status === 'success' && aiNow.result && aiNow.resultFor === aiCastKey(c) ? aiNow.result : undefined;
    const id = 'h' + Date.now();
    const rec: RecordItem = { id, type: '卦象', title: c.ben.name, summary: `${c.tiYong.rel} · 体${c.tiYong.tiName}${c.tiYong.tiWx}/用${c.tiYong.yongName}${c.tiYong.yongWx} · 动第${c.moving}爻`, ts: Date.now(), due: null, feedback: null, cast: c, reading: rd, ...(aiForCast ? { ai: aiForCast } : {}) };
    addCastRecord(rec); setSavedCast(true);
    toast('已记入我的记录（仅存本机）');
    openModal({ kind: 'due', recId: id });
  };
  return (
    <>
      <div className="rhero">
        <div className="rk">梅花易数 · {methodLabel(c.meta.method)}</div>
        <div className="hexbig">{drawHex(c.ben.lines, c.moving, true)}</div>
        <div className="hexcaption"><h1 className="hn">{c.ben.name}</h1><div className="hs">上{TRI[c.ben.upper].n}{TRI[c.ben.upper].nat} · 下{TRI[c.ben.lower].n}{TRI[c.ben.lower].nat}　第 {c.ben.no} 卦</div></div>
      </div>
      <div className="relcard">
        <div className="lab">体用关系 · 本卦</div>
        <div className="rel">{c.tiYong.rel}<small>体 {c.tiYong.tiName}{c.tiYong.tiWx} · 用 {c.tiYong.yongName}{c.tiYong.yongWx}</small></div>
        <div className="onedesc">{rd.p0}</div>
        <div className="reltags"><span className="reltag">{REL_TAG[c.tiYong.rel] || '关系标签'}</span></div>
        <div className="chips"><span className="chip">动爻 · {yaoName}</span>{shared ? <span className="chip">分享回看 · 未含所问之事</span> : <span className="chip">问事 · {c.topic || '工作'}</span>}{c.matter ? <span className="chip">所问 · {c.matter}</span> : null}</div>
        <div className="rope" /><div className="rope2" />
      </div>
      {c.matter ? <div className="card" style={{ padding: '11px 14px', marginTop: 12 }}><span className="tiny muted">你起卦前写下的所问之事 · </span><b style={{ fontFamily: 'var(--serif)', fontSize: 15 }}>{c.matter}</b></div> : null}
      <div className="triad">
        <div className="col"><div className="role">本卦</div>{drawHex(c.ben.lines, c.moving)}<div className="hname">{c.ben.name}</div><div className="hsub">上{TRI[c.ben.upper].n} 下{TRI[c.ben.lower].n}</div></div>
        <div className="col"><div className="role">互卦</div>{drawHex(c.hu.lines, null)}<div className="hname">{c.hu.name}</div><div className="hsub">上{TRI[c.hu.upper].n} 下{TRI[c.hu.lower].n}</div></div>
        <div className="col"><div className="role">变卦</div>{drawHex(c.bian.lines, c.moving)}<div className="hname">{c.bian.name}</div><div className="hsub">上{TRI[c.bian.upper].n} 下{TRI[c.bian.lower].n}</div></div>
      </div>
      <div className="sec">
        <div className="sh"><span className="no">01</span><h3>给你的复盘提示</h3><span className="line" /></div>
        <ul className="points">{rd.points.map((p, k) => <li key={k}><span className="bull" /><span>{p}</span></li>)}</ul>
        <p className="srcline">出处 · 原创中性提示 <code>{rd.sourceId || SOURCES.advice.id}</code>（非古籍原文）；卦辞与爻辞为公版《周易》原文 <code>{SOURCES.yao.id}</code></p>
        <div className="glosstip"><b>怎么读：</b>本卦像“事情的起手式”，互卦像“过程中的内里”，变卦像“变化的去向”；体用关系说的是“自己”与“眼下这件事”的力气对比。</div>
      </div>
      <Suspense fallback={<div className="sec"><div className="sh"><span className="no">02</span><h3>AI 辅助表达</h3><span className="line" /></div><div className="llmcard"><p className="tiny muted">正在载入 AI 辅助表达…</p></div></div>}>
        <AiSection cast={c} reading={rd} />
      </Suspense>
      <div className="sec">
        <div className="sh"><span className="no">03</span><h3>原文与出处</h3><span className="line" /></div>
        <details className="fold">
          <summary>本卦 {c.ben.name} · 卦辞<span className="chev" dangerouslySetInnerHTML={{ __html: IC.chev }} /></summary>
          <div className="fbody"><p className="quote">「{c.ben.guaCi}」</p><p className="tiny muted">《周易·{c.ben.name}》卦辞（公版底本）｜ {c.ben.name}为第 {c.ben.no} 卦</p></div>
        </details>
        <details className="fold">
          <summary>动爻 {yaoName} · 爻辞原文<span className="chev" dangerouslySetInnerHTML={{ __html: IC.chev }} /></summary>
          <div className="fbody"><p className="quote">「{(yao && yao.yaoText(c.ben.no, c.moving)) || '（暂缺）'}」</p><p className="tiny muted">《周易·{c.ben.name}》{(yao && yao.yaoTitle(c.ben.no, c.moving)) || `第 ${c.moving} 爻`}{yao ? `　·　${yao.YAO_SOURCE}` : ''}</p><p className="tiny muted">此爻为本次动爻，是整卦的“变化之眼”；变卦 {c.bian.name} 即由此爻阴阳互变而来。</p></div>
        </details>
        <details className="fold">
          <summary>推演过程 · 每一步都可复核<span className="chev" dangerouslySetInnerHTML={{ __html: IC.chev }} /></summary>
          <div className="fbody"><ol className="trace">{c.trace.map((t, i) => <li key={i} data-i={i + 1} dangerouslySetInnerHTML={{ __html: t }} />)}</ol></div>
        </details>
      </div>
      <div className="disclaimerline">本页为传统文化规则推演与原文引用，仅供学习与自我复盘参考，不构成预测、医疗、投资、法律或心理建议，不构成任何准确率承诺。请勿作为重要决策的唯一依据。</div>
      {shared ? <div className="notebox">这一卦来自分享卡：所问之事与话题没有随分享传递，也不会记入你的记录。想按自己的事问一卦，点下方「我也起一卦」。</div> : null}
      <div className="btnrow" style={{ marginTop: 18 }}>
        {shared ? null : <button type="button" className="btn ghost" onClick={saveCast}>记入我的记录</button>}
        <button type="button" className="btn primary" onClick={() => enterCastGate()}>{shared ? '我也起一卦' : '再起一卦'}</button>
      </div>
      {shared ? null : (
        <>
          <div className="btnrow" style={{ marginTop: 10 }}>
            <button type="button" className="btn soft" onClick={() => openModal({ kind: 'share' })} aria-label="生成分享卡（仅本机，不含所问之事）">
              <span style={{ width: 18, height: 18, display: 'inline-block' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC.share }} />生成分享卡
            </button>
          </div>
          <p className="tiny muted" style={{ textAlign: 'center', marginTop: 8 }}>分享卡在本机生成：只含卦象、二维码（仅卦序与动爻）、一句中性提示与免责声明；不含所问之事，不上传，卡面不出现站点地址。在微信里长按图片即可转发给好友。</p>
        </>
      )}
    </>
  );
}

/* ============ P10 我的记录 ============ */
function VRecords() {
  const records = useStore((s) => s.records);
  const [filter, setFilter] = useState<'全部' | '卦象' | '面相'>('全部');
  const now = Date.now();
  const list = records.filter((r) => filter === '全部' || r.type === filter);
  const openRec = (id: string) => { const st = useStore.getState(); st.setRecBack('records'); st.setCurrentRec(id); go('recordDetail'); };
  return (
    <>
      <div className="rhead"><h1>我的记录</h1><button type="button" className="linkbtn red" aria-label="清除全部记录" onClick={() => { if (records.length === 0) { toast('没有可清除的记录'); return; } openModal({ kind: 'clear' }); }}>清除全部</button></div>
      <div className="filters" role="group" aria-label="记录筛选">
        {(['全部', '卦象', '面相'] as const).map((f) => <button type="button" key={f} aria-pressed={filter === f} className={`pill ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f}</button>)}
        <span className="grow" /><span className="tiny muted">{records.length} 条 · 仅本机</span>
      </div>
      {list.length ? (
        <div className="reclist">
          {list.map((r) => {
            const dueNow = r.due && r.due <= now && !r.feedback;
            const dueSoon = r.due && r.due > now;
            return (
              <div key={r.id} className={`rec ${dueNow ? 'due' : ''}`} onClick={() => openRec(r.id)} onKeyDown={onCardKey(() => openRec(r.id))} role="button" tabIndex={0} aria-label={`打开记录：${r.type === '卦象' ? r.title : '面相观察'}，${fmtTs(r.ts)}，${r.summary}${r.feedback ? `，已回填 ${r.feedback}` : ''}`}>
                <div className="rtop"><span className={`rkind ${r.type === '面相' ? 'face' : 'hex'}`}>{r.type}</span><span className="rdate">{fmtTs(r.ts)}</span></div>
                <div className="rtitle">{r.type === '卦象' ? r.title : '面相观察'}</div>
                <div className="rsum">{r.summary}</div>
                <div className="rfoot">
                  {dueNow ? <span className="dueTag">可回看</span> : null}
                  {r.feedback ? <span className="fbTag">已回填 · {r.feedback}</span> : null}
                  {dueSoon ? <span>{fmtDue(r.due!)} 回看</span> : null}
                  {!r.due ? <span>未设回看</span> : null}
                </div>
                <button type="button" className="del" aria-label={`删除记录：${r.title || r.type}`} onClick={(e) => { e.stopPropagation(); openModal({ kind: 'delete', recId: r.id }); }}><span dangerouslySetInnerHTML={{ __html: IC.trash }} /></button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty"><div className="ic" aria-hidden="true">象</div><b>还没有记录</b><p>从一次面相观察或一卦开始。记录只存在这台设备里，别人看不到。</p><button type="button" className="btn primary" onClick={() => go('home')}>回首页开始</button></div>
      )}
      <p className="footnote" style={{ textAlign: 'left', marginTop: 20 }}>记录保存在你当前浏览器的本地存储中；换设备或清除浏览器数据后会消失。可在“关于 → 删除我的数据”一键清空。</p>
    </>
  );
}

/* ============ P11 记录详情 / 回填 ============ */
function VRecordDetail() {
  const records = useStore((s) => s.records);
  const currentRec = useStore((s) => s.currentRec);
  useReadingLib();
  useEffect(() => { ensureReadingLib(); }, []);
  const { setFeedback, setFeedbackNote } = useStore.getState();
  const r = records.find((x) => x.id === currentRec);
  const [note, setNote] = useState(r?.feedbackNote || '');
  const [savedShow, setSavedShow] = useState(false);
  const [openSrc, setOpenSrc] = useState<string | null>(null);
  if (!r) return <div className="empty"><b>这条记录不存在了</b></div>;
  const fb = ['更顺', '差不多', '更费劲', '无变化'];
  return (
    <>
      {r.type === '卦象' && r.cast && r.reading ? (
        <>
          <div className="rhero">
            <div className="rk">卦象记录 · {methodLabel(r.cast.meta.method)}</div>
            <div className="hexbig">{drawHex(r.cast.ben.lines, r.cast.moving, true)}</div>
            <div className="hexcaption"><h1 className="hn">{r.cast.ben.name}</h1><div className="hs">上{TRI[r.cast.ben.upper].n} 下{TRI[r.cast.ben.lower].n}　第 {r.cast.ben.no} 卦</div></div>
          </div>
          {r.cast.matter ? <div className="card" style={{ padding: '11px 14px', marginTop: 10 }}><span className="tiny muted">当时所问 · </span><b style={{ fontFamily: 'var(--serif)', fontSize: 14 }}>{r.cast.matter}</b></div> : null}
          <div className="relcard"><div className="lab">体用关系 · 本卦</div><div className="rel">{r.cast.tiYong.rel}<small>体 {r.cast.tiYong.tiName}{r.cast.tiYong.tiWx} · 用 {r.cast.tiYong.yongName}{r.cast.tiYong.yongWx}</small></div><div className="onedesc">{r.reading.p0}</div><div className="reltags"><span className="reltag">{REL_TAG[r.cast.tiYong.rel] || '关系标签'}</span></div><div className="rope" /><div className="rope2" /></div>
          <div className="sec"><div className="sh"><span className="no">01</span><h3>当时的复盘提示</h3><span className="line" /></div><ul className="points">{r.reading.points.map((p, k) => <li key={k}><span className="bull" /><span>{p}</span></li>)}</ul>
          <p className="srcline">出处 · 原创中性提示 <code>{r.reading.sourceId || SOURCES.advice.id}</code>（非古籍原文）；卦辞与推演为公版《周易》原文 <code>{SOURCES.yao.id}</code></p></div>
          {r.ai ? (
            <div className="sec"><div className="sh"><span className="no">02</span><h3>AI 辅助表达（生成时）</h3><span className="line" /><span className="llmbadge">{r.ai.label}</span></div>
              <div className="llmcard">
                <div className="llmrow"><span>编号 <code className="aiid">{r.ai.aiId}</code></span><span className="tiny muted">{r.ai.providerLabel} · {r.ai.model}</span></div>
                <p className="llmtext">{r.ai.text}</p>
                <p className="llmnote">表达层由 AI 润色，事实层与出处由引擎确定；该文案为生成当时保存的结果，不进入分享卡，Key 不随记录保存。</p>
              </div>
            </div>
          ) : null}
          <div className="sec"><div className="sh"><span className="no">{r.ai ? '03' : '02'}</span><h3>原文与推演</h3><span className="line" /></div>
            <details className="fold"><summary>本卦 {r.cast.ben.name} · 卦辞<span className="chev" dangerouslySetInnerHTML={{ __html: IC.chev }} /></summary><div className="fbody"><p className="quote">「{r.cast.ben.guaCi}」</p><p className="tiny muted">《周易·{r.cast.ben.name}》卦辞（公版底本）</p></div></details>
            <details className="fold"><summary>推演过程 · 每一步都可复核<span className="chev" dangerouslySetInnerHTML={{ __html: IC.chev }} /></summary><div className="fbody"><ol className="trace">{r.cast.trace.map((t, i) => <li key={i} data-i={i + 1} dangerouslySetInnerHTML={{ __html: t }} />)}</ol></div></details>
          </div>
        </>
      ) : r.face ? (
        <>
          <div className="pagehead"><div className="k">面相记录</div><h1>当时的观察</h1><p className="sub">{fmtTs(r.ts)}{r.face.skippedCount ? ` · 跳过 ${r.face.skippedCount} 题` : ''}</p></div>
          <div className="card" style={{ padding: '4px 16px' }}>
            {r.face.items.map((it, idx) => (
              <div className="itemrow" key={it.id + idx}>
                <div className="t"><b>{it.lead}</b>{it.text}</div>
                <div className="meta"><span className="qtag">{it.id}</span><button type="button" className="srcbtn" aria-expanded={openSrc === it.id + idx} aria-label={`出处 · ${it.src.split('·')[0].trim()}`} onClick={() => setOpenSrc(openSrc === it.id + idx ? null : it.id + idx)}>出处 · {it.src.split('·')[0].trim()}</button></div>
                <div className={`srcnote ${openSrc === it.id + idx ? 'open' : ''}`}>{it.src}　｜　规则条目 {it.id}（原创白话转述，非古籍原文）</div>
              </div>
            ))}
          </div>
        </>
      ) : null}
      <div className="fbcard">
        <h3>后来怎样了？</h3>
        <p className="tiny muted" style={{ marginTop: 4 }}>给未来的自己留一条回看记录（只存本机）。</p>
        <div className="fbopts" role="group" aria-label="回看结果">{fb.map((f) => <button type="button" key={f} aria-pressed={r.feedback === f} className={`pill ${r.feedback === f ? 'on' : ''}`} onClick={() => { setFeedback(r.id, f); setSavedShow(true); toast('已记下“' + f + '”'); }}>{f}</button>)}</div>
        <label className="sr-only" htmlFor="fbNote">想补充一句话吗？（可选，仅本机保存）</label>
        <textarea id="fbNote" className="textarea-note" placeholder="想补充一句话吗？（可选，仅本机保存）" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="btnrow" style={{ marginTop: 10 }}><button type="button" className="btn soft" onClick={() => {
          const check = filterContent(note, 'input');
          if (check.blocked) { toast(NEUTRAL_FALLBACK); return; }
          if (check.rewritten) { setNote(check.text); toast('已把表述调整为中性说法'); }
          setFeedbackNote(r.id, check.text); setSavedShow(true); toast('已在本机保存');
        }}>保存这句话</button></div>
        <div className="fbsaved" style={{ display: savedShow ? 'block' : 'none' }}>已保存在本机</div>
      </div>
      <p className="disclaimerline">回填仅用于你自己的复盘，不用于任何对外统计或准确率宣称。</p>
    </>
  );
}
