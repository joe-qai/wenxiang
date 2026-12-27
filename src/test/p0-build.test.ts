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
  it('起卦之前（v0.5.3 自适应 + 两侧留白）：三不占三等栏左右平铺铺满、整页 gatepage 纵向自适应、保留全部无障碍关联', () => {
    const css = read('src/styles/app.css');
    expect(app).toContain('<div className="gatepage">');
    expect(app).toContain('className="gate-tiles" role="group" aria-label="三不占"');
    expect((app.match(/className="gate-tile"/g) || []).length).toBe(3);
    expect(app).toContain('<h1>起卦之前</h1>');
    expect(app).toContain('htmlFor="matterInput"');
    expect(app).toContain('aria-describedby="matterHint"');
    expect(app).toContain('role="checkbox" aria-checked={ack}');
    expect(app).toContain('id="gateBtn"');
    expect(app).toContain('三不占已确认，选择起卦方式');
    // 主按钮之后才是「暂不起卦，回首页」文字链接与精简免责声明（不再用大号 ghost 按钮占高度）
    expect(app.indexOf('id="gateBtn"')).toBeLessThan(app.indexOf('暂不起卦，回首页'));
    expect(app).not.toContain('className="btn ghost" onClick={() => go(\'home\')}>暂不起卦');
    // 不单独压缩字号：页头沿用 30px h1；三栏等宽 grid 平铺；整页按高度纵向分布（space-between）
    expect(css).toContain('.gatehead h1{font-size:30px');
    expect(css).toContain('.gate-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}');
    expect(css).toContain('.gatepage{min-height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:0 clamp(5px,2vw,8px)}');
    // H5 左右两侧留白：gatepage 自带宽度自适应内边距（叠加 main 的 18px 后约 23–26px），不贴边
    expect(css).not.toMatch(/\.gatepage\{[^}]*padding:0(?![^}]*clamp)/);
    expect(css).not.toContain('.gatecard.compact');
    expect(css).not.toContain('.gate-row');
    for (const cls of ['.gate-tile', '.opt.gate-ack', '.gate-actions', '.gate-foot']) expect(css).toContain(cls);
  });
  it('关键视图以 h1 承载标题：首页 / 结果页 / 记录详情 / 问卷题组 / 关于页', () => {
    expect(app).toContain('<h1 className="bigname">问象</h1>');
    expect(app).toContain('<h1 className="hn">');
    expect(face).toContain('<h1 className="qtitle">');
    expect(about).toContain('<h1>问象</h1>');
  });
});
