// P0 达标守卫（Lighthouse）：viewport 可缩放、首屏不静态引入分享/爻辞重模块、
// 单选组具备 radiogroup、关键视图使用语义 h1、表单控件有 label。
// 这些是静态源码/入口 HTML 约束，防止后续改动把入口包或无障碍语义悄悄退回去。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseShareHash as parseShareHashLight } from '../share/shareHash';
import { parseShareHash as parseShareHashCard } from '../share/shareCard';

const ROOT = resolve(process.cwd());
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8');

describe('P0-AC-01 viewport 不禁止缩放', () => {
  it('index.html 不含 maximum-scale / user-scalable', () => {
    const html = read('index.html');
    expect(html).not.toContain('maximum-scale');
    expect(html).not.toContain('user-scalable');
    expect(html).toContain('width=device-width,initial-scale=1,viewport-fit=cover');
  });
});

describe('P0-PF-01 入口不静态引入重模块', () => {
  const app = read('src/App.tsx');
  it('shareCard 只经 shareHash 轻量解析，不静态 import', () => {
    expect(app).not.toMatch(/from ['"]\.\/share\/shareCard['"]/);
    expect(app).toContain("from './share/shareHash'");
    expect(parseShareHashLight('#hex=50.2')).toEqual({ no: 50, moving: 2 });
    expect(parseShareHashCard('#hex=50.2')).toEqual({ no: 50, moving: 2 });
    expect(parseShareHashLight('#hex=65.1')).toBeNull();
  });
  it('爻辞库仅动态 import，不静态 import data/yao 的运行值', () => {
    expect(app).not.toMatch(/import\s*\{[^}]*\}\s*from\s*['"]\.\/data\/yao['"]/);
    expect(app).toMatch(/import\(['"]\.\/data\/yao['"]\)/);
  });
  it('面相三视图、关于页、协议正文、分享面板均为 lazy 动态加载', () => {
    for (const p of ['./components/SharePanel', './components/LegalSheet', './pages/FaceViews', './pages/AboutView', './pages/SuiViews']) {
      expect(app).toContain(`import('${p}')`);
    }
  });
});

describe('P0-AC-02 / AC-03 / SE-03 语义结构', () => {
  const app = read('src/App.tsx');
  const face = read('src/pages/FaceViews.tsx');
  const about = read('src/pages/AboutView.tsx');
  it('role=radio 仅出现在 radiogroup 容器内（问卷选项 / 话题单选）', () => {
    expect(face).toContain('role="radiogroup"');
    expect(app).toContain('role="radiogroup"');
    expect(app).not.toContain('role="tablist"');
    expect(app).not.toContain('role="tab"');
  });
  it('表单控件具备 label htmlFor 或 sr-only label 关联', () => {
    for (const id of ['matterInput', 'timeInput', 'repA', 'repB', 'numA', 'numB']) {
      expect(app).toContain(`htmlFor="${id}"`);
      expect(app).toContain(`id="${id}"`);
    }
    expect(app).toContain('htmlFor="fbNote"');
    expect(app).toContain('id="fbNote"');
    expect(app).toContain('aria-describedby="matterHint"');
    expect(app).toContain('aria-describedby="repAHint"');
    expect(app).toContain('aria-describedby="numHint"');
  });
  it('起卦之前（v0.5.4 去重标题 + 两侧留白）：顶栏保留标题、页内大标题去掉（sr-only h1），三不占三等栏平铺铺满，保留全部无障碍关联', () => {
    const css = read('src/styles/app.css');
    expect(app).toContain('<div className="gatepage">');
    expect(app).toContain('className="gate-tiles" role="group" aria-label="三不占"');
    expect((app.match(/className="gate-tile"/g) || []).length).toBe(3);
    // 顶栏 TITLES 仍显示「起卦之前」；页面内不再渲染可见大标题，仅保留读屏用 h1
    expect(app).toContain("castGate: '起卦之前'");
    expect(app).toContain('<h1 className="sr-only">起卦之前</h1>');
    expect(app).not.toContain('<h1>起卦之前</h1>');
    expect(app).toContain('先确认三不占，再写下这一次要问的事（不会缓存）。');
    expect(app).toContain('htmlFor="matterInput"');
    expect(app).toContain('aria-describedby="matterHint"');
    expect(app).toContain('role="checkbox" aria-checked={ack}');
    expect(app).toContain('id="gateBtn"');
    expect(app).toContain('三不占已确认，选择起卦方式');
    // 主按钮之后才是「暂不起卦，回首页」文字链接与精简免责声明（不再用大号 ghost 按钮占高度）
    expect(app.indexOf('id="gateBtn"')).toBeLessThan(app.indexOf('暂不起卦，回首页'));
    expect(app).not.toContain('className="btn ghost" onClick={() => go(\'home\')}>暂不起卦');
    // 三栏等宽 grid 平铺；整页按高度纵向分布（space-between）；两侧留 clamp 留白；不再压缩页面
    expect(css).toContain('.gate-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}');
    expect(css).toContain('.gatepage{min-height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:0 clamp(5px,2vw,8px)}');
    expect(css).not.toContain('.gatecard.compact');
    expect(css).not.toContain('.gate-row');
    for (const cls of ['.gate-tile', '.opt.gate-ack', '.gate-actions', '.gate-foot']) expect(css).toContain(cls);
  });
  it('面相观察 H5 适配（v0.5.5）：常规屏沿用标准字号与间距（与其它页面一致），矮屏才收紧；跳过项不再与跳转链接冲突', () => {
    const css = read('src/styles/app.css');
    const face = read('src/pages/FaceViews.tsx');
    expect(app).toContain('<a className="skiplink" href="#view">跳到主要内容</a>');
    expect(css).toContain('.skiplink{position:absolute');
    expect(css).not.toMatch(/(^|\n)\s*\.skip\{/);
    expect(face).toContain('<div className="facepage faceintro">');
    expect(face).toContain('<div className="facepage facequiz">');
    expect(face).toContain('<div className="facepage faceresult">');
    expect(face).toContain('className={`opt ${picked === oi ? \'on\' : \'\'}`}');
    expect(face).toContain('className="opt skip on"');
    expect(face).toContain('className="opt skip"');
    // 常规屏与其它页面一致：标准 pagehead（k + h1 30px + sub）、标准卡片 16px 内边距、标准 15px 选项
    expect(face).toContain('<h1>面相观察</h1>');
    expect(face).toContain('<div className="k">观察结果</div>');
    expect(face).toContain('<h1>这是你此刻看到的“象”</h1>');
    expect(face).toContain('className="tiny muted quizhint"');
    expect(css).toContain('.pagehead h1{font-size:30px;margin-top:10px;letter-spacing:.05em}');
    expect(css).toContain('.factrow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:18px 0}');
    expect(css).toContain('.fact{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:11px 8px;text-align:center}');
    expect(css).toContain('.fact b{display:block;font-family:var(--serif);font-size:17px;');
    expect(css).toContain('.steps{margin:14px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px}');
    expect(css).toContain('.opt{display:flex;align-items:center;gap:11px;width:100%;');
    expect(css).toContain('padding:15px 15px;font-size:15px;');
    expect(css).toContain('.quiznav{display:flex;gap:10px;margin-top:24px;align-items:center}');
    // 上一题按钮图标补尺寸（此前无 width/height 导致 svg 0×0、按钮空白）
    expect(css).toContain('.quiznav .prev svg{width:20px;height:20px;display:block}');
    expect(css).toContain('.faceintro .card{padding:16px}');
    // 跳过项不再继承跳转链接的绝对定位（曾导致「暂未观察到（跳过本题）」被隐藏且占宽度溢出）
    expect(css).toContain('.opt.skip{color:var(--muted);border-style:dashed;background:transparent}');
    // 矮屏（≤720 高）才启用紧凑排版；更矮（≤600 高）进一步收紧
    expect(css).toContain('@media (max-height:720px)');
    expect(css).toContain('@media (max-height:600px)');
    expect(css).toContain('.faceintro .card{padding:12px 14px}');
    expect(css).toContain('.qprompt{font-size:clamp(20px,5.6vw,24px);line-height:1.4;margin:6px 0 12px}');
    expect(css).toContain('.faceintro .pagehead{padding-top:6px}');
    expect(css).toContain('.quiznav .btn{height:46px}');
  });
  it('起卦表单基础样式守卫（v0.5.6）：表单输入/时间输入/pills/readout/三不占卡片规则齐全，防止样式区间改动误删', () => {
    const css = read('src/styles/app.css');
    for (const rule of [
      '.field{margin-bottom:14px}',
      '.field input{width:100%;height:56px;border-radius:15px;border:1px solid var(--line);background:var(--card);font-size:24px;font-weight:700;padding:0 16px;color:var(--ink);font-family:var(--serif);outline:none;letter-spacing:.04em}',
      '.field input[type=datetime-local]{-webkit-appearance:none;appearance:none;display:block;width:100%;max-width:100%;min-width:0;',
      '.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
      '.pills{display:flex;flex-wrap:wrap;gap:8px}',
      '.pill{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:8px 15px;font-size:13px;cursor:pointer;color:var(--ink);transition:all .15s ease;line-height:1.4}',
      '.pill.on{background:var(--ink);color:#F6F1E7;border-color:var(--ink)}',
      '.sectlabel{font-size:12px;color:var(--muted);letter-spacing:.08em;margin:22px 0 10px;',
      '.cta{margin-top:24px}',
      '.readout{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:4px 16px;margin-top:14px}',
      '.gatecard{padding:6px 16px}',
      '.gate-item{display:flex;gap:11px;align-items:flex-start;padding:12px 0;',
      '.field input.matter{font-size:15px;font-weight:600;font-family:var(--sans);height:48px;letter-spacing:0}',
    ]) expect(css).toContain(rule);
  });
  it('关键视图以 h1 承载标题：首页 / 结果页 / 记录详情 / 问卷题组 / 关于页', () => {
    expect(app).toContain('<h1 className="bigname">问象</h1>');
    expect(app).toContain('<h1 className="hn">');
    expect(face).toContain('<h1 className="qtitle">');
    expect(about).toContain('<h1>问象</h1>');
  });
});

describe('岁序观察 v0.6.0 守卫', () => {
  const app = read('src/App.tsx');
  const sui = read('src/pages/SuiViews.tsx');
  const sources = read('src/data/sources.ts');
  const store = read('src/state/store.ts');
  const css = read('src/styles/app.css');

  it('四个岁序视图已接入：lazy + 分发 + 顶栏标题 + 返回映射', () => {
    for (const name of ['VYearIntro', 'VYearNow', 'VYearTerms', 'VYearReview']) {
      expect(app).toContain(`const ${name} = lazy(() => import('./pages/SuiViews')`);
      expect(app).toContain(`case '${name[1].toLowerCase()}${name.slice(2)}': return <${name} />;`);
      expect(sui).toContain(`export function ${name}()`);
    }
    expect(app).toContain("yearIntro: '岁序观察'");
    expect(app).toContain("yearNow: '今日岁序'");
    expect(app).toContain("yearTerms: '二十四节气'");
    expect(app).toContain("yearReview: '年度复盘'");
    // 返回映射：今日岁序→说明页；节气/年度复盘→今日岁序；说明页→首页
    expect(app).toContain("if (v === 'yearIntro') { go('home'); return; }");
    expect(app).toContain("if (v === 'yearNow') { go('yearIntro'); return; }");
    expect(app).toContain("if (v === 'yearTerms' || v === 'yearReview') { go('yearNow'); return; }");
    // 二级页（不进主视图 tabbar）
    expect(app).toContain("const isMain = view === 'home' || view === 'records' || view === 'about';");
  });

  it('记录回看返回目标：从年度复盘进入则回年度复盘（recBack 不持久化）', () => {
    expect(store).toContain("export type RecBack = 'records' | 'yearReview'");
    expect(store).toContain('recBack: RecBack;');
    expect(store).toContain("recBack: 'records',");
    expect(store).toContain("setRecBack: (v) => set({ recBack: v })");
    expect(sui).toContain("st.setRecBack('yearReview')");
    expect(app).toContain("st.setRecBack('records')");
    expect(app).toContain("if (v === 'recordDetail') { go(useStore.getState().recBack); return; }");
  });

  it('首页第三张入口卡（其三 · 观时 · 岁序观察，赭黄 .entry.time）', () => {
    expect(app).toContain('className="entry time"');
    expect(app).toContain('<div className="num">其三 · 观时</div>');
    expect(app).toContain('<div className="etitle">岁序观察</div>');
    expect(app).toContain('以干支与节气读时间：看今日岁序、今年干支与二十四节气，把这一年的记录归成时间轴。');
    expect(app).toMatch(/className="entry face"[\s\S]*className="entry hex"[\s\S]*className="entry time"/);
    expect(css).toContain('.entry.time{background:linear-gradient(140deg,#F8EEDA 0%,#EBD9B4 100%);color:var(--ink);border-color:#D5BC8B}');
  });

  it('关于页：来源 2 条 + 算法口径 2 行', () => {
    expect(sources).toContain("id: 'wenxiang.sui.v1'");
    expect(sources).toContain("id: 'wenxiang.sui.engine.v1'");
    const about = read('src/pages/AboutView.tsx');
    expect(about).toContain('<span>岁序 · 换岁</span><span>立春换岁 · 十二节换月建</span>');
    expect(about).toContain('<span>岁序 · 日柱</span><span>锚点 2000-01-01 戊午 · 按日推算</span>');
  });

  it('节气表已入库且覆盖 1900–2100（201 年 × 24）', () => {
    const raw = read('src/data/solar-terms.json');
    expect(raw.length).toBeGreaterThan(20000);
    const table = JSON.parse(raw) as Record<string, string>;
    const years = Object.keys(table);
    expect(years.length).toBe(201);
    expect(years[0]).toBe('1900');
    expect(years[200]).toBe('2100');
    expect(table['2026'].slice(0, 4)).toBe('0105');
    expect(table['2026'].slice(92, 96)).toBe('1222');
  });

  it('岁序数据与视图：不落盘、不联网、只读本机记录', () => {
    // partialize 字段集合保持 v0.5.x 的 4 个，未把出生年/记录回跳目标写进本机存储
    expect(store).toMatch(/partialize:[\s\S]*?return \{\s*records: s\.records,\s*quiz: s\.quiz,\s*faceResult: s\.faceResult,\s*savedCast: s\.savedCast,\s*\};/);
    expect(sui).not.toMatch(/fetch\(|XMLHttpRequest|localStorage|sessionStorage/);
    expect(sui).toContain("useStore((s) => s.records)");
    expect(sui).not.toMatch(/addCastRecord|addFaceRecord/);
    // 出生年份只存组件内 state
    expect(sui).toContain("const [birth, setBirth] = useState('');");
    expect(sui).toContain('htmlFor="birthYear"');
    expect(sui).toContain('id="birthYear"');
  });

  it('合规话术：免责三处 + 出生年口径提示 + 不出现禁用词', () => {
    const data = read('src/data/sui.ts');
    for (const s of ['岁序内容为传统历法与节气常识整理', '年度复盘只作个人时间记录与回看', '只做日期的历法换算，不评断好坏', '只作文化了解，不代表好坏']) {
      expect(data + sui).toContain(s);
    }
    const banned = ['吉凶', '运势', '化解', '改运', '转运', '消灾', '辟邪', '开运', '招财', '算命', '占卜', '预测未来', '命理预测', '精准', '百分百', '最准', '灵验'];
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    for (const t of banned) {
      expect(strip(data), `src/data/sui.ts 含禁用词「${t}」`).not.toContain(t);
      expect(strip(sui), `src/pages/SuiViews.tsx 含禁用词「${t}」`).not.toContain(t);
    }
  });

  it('岁序样式：今日主卡 / 节气网格 / 年度复盘 / 矮屏收紧齐备', () => {
    for (const rule of ['.suihero{', '.suihero .sui3{', '.termgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:12px}', '.termgrid .tm.now{', '.yearstat{', '.yrow{', '.field input.suiyear{', '@media (max-height:720px){']) {
      expect(css).toContain(rule);
    }
  });
});
