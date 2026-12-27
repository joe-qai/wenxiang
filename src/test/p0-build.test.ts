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
    for (const p of ['./components/SharePanel', './components/LegalSheet', './pages/FaceViews', './pages/AboutView']) {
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
  it('面相观察 H5 适配（v0.5.4）：三视图包裹、跳过项与跳转链接类名解冲突、矮屏收紧规则', () => {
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
    // 与顶栏标题去重：说明页/结果页不再重复显示同名大标题或 kicker（保留 sr-only h1 语义）
    expect(face).toContain('<h1 className="sr-only">面相观察</h1>');
    expect(face).not.toContain('<h1>面相观察</h1>');
    expect(face).not.toContain('<div className="k">观察结果</div>');
    expect(face).toContain('<h1>这是你此刻看到的“象”</h1>');
    expect(face).toContain('className="tiny muted quizhint"');
    // 跳过项不再继承跳转链接的绝对定位（曾导致「暂未观察到（跳过本题）」被隐藏且占宽度溢出）
    expect(css).toContain('.opt.skip{color:var(--muted);border-style:dashed;background:transparent}');
    expect(css).toContain('.opt{display:flex;align-items:center;gap:11px;width:100%;');
    expect(css).toContain('.qprompt{font-family:var(--serif);font-size:clamp(20px,5.6vw,24px)');
    expect(css).toContain('@media (max-height:600px)');
    expect(css).toContain('.faceintro .pagehead{padding-top:6px}');
    expect(css).toContain('.quiznav .btn{height:46px}');
  });
  it('关键视图以 h1 承载标题：首页 / 结果页 / 记录详情 / 问卷题组 / 关于页', () => {
    expect(app).toContain('<h1 className="bigname">问象</h1>');
    expect(app).toContain('<h1 className="hn">');
    expect(face).toContain('<h1 className="qtitle">');
    expect(about).toContain('<h1>问象</h1>');
  });
});
