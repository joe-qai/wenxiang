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
