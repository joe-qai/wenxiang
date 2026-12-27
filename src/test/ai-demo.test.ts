// AI 辅助表达 · 演示模式（BYOK，不请求 LLM）的边界守卫：
// 不联网、不读取/保存 Key、不使用代理；演示文案确定、带演示标识、通过 A1 词表。
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { castByNumbers } from '../engine/meihua';
import { buildReading } from '../data/reading';
import { scanContent } from '../content/forbidden';
import {
  AI_ENABLED, AI_MODE, AI_DEMO_LABEL, AI_DEMO_BADGE, AI_DEMO_NOTICE, buildAiDemo,
} from '../interpreter/demo';

const ROOT = resolve(process.cwd());
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8');
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

describe('AI 演示模式：只做 BYOK 演示，不请求 LLM', () => {
  it('模式为 BYOK 演示且已开启；不出现代理实现', () => {
    expect(AI_ENABLED).toBe(true);
    expect(AI_MODE).toBe('byok-demo');
    const dir = resolve(ROOT, 'src/interpreter');
    expect(readdirSync(dir)).toEqual(['demo.ts']);
    const code = stripComments(read('src/interpreter/demo.ts'));
    expect(code).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|navigator\.sendBeacon/);
    expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
    expect(code).not.toMatch(/apiKey|api_key|Authorization|Bearer|process\.env|import\.meta\.env/);
  });

  it('关于页的 BYOK 输入为非受控密码框（不读取、不保存）', () => {
    const about = read('src/pages/AboutView.tsx');
    expect(about).toContain('id="byokKey"');
    expect(about).toContain('type="password"');
    expect(about).toMatch(/<input id="byokKey" ref=\{keyRef\}/);
    expect(about).not.toMatch(/localStorage|sessionStorage|\.value\s*[;}?]/);
  });

  it('演示文案确定性生成、带演示标识与未调用模型说明，且通过 A1 词表与上线扫描', () => {
    const c = castByNumbers(2, 7, 'number');
    c.topic = '工作';
    const rd = buildReading(c, '工作');
    const a = buildAiDemo(c, rd);
    const b = buildAiDemo(c, rd);
    expect(a.text).toBe(b.text);
    expect(a.text.length).toBeGreaterThan(30);
    expect(a.text).toContain(c.ben.name);
    expect(a.text).toContain(rd.gist);
    expect(a.label).toBe(AI_DEMO_LABEL);
    expect(a.label).toContain('演示');
    expect(a.notice).toBe(AI_DEMO_NOTICE);
    expect(a.notice).toContain('未调用任何模型');
    expect(a.fromModel).toBe(false);
    expect(scanContent([{ name: 'ai-demo', text: a.text, kind: 'generated' }])).toEqual([]);
  });

  it('结果页渲染 AI 演示区并带「演示 · 未调用模型」标识；不接入分享卡/文案', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('buildAiDemo(c, rd)');
    expect(app).toContain('AI_DEMO_BADGE');
    expect(app).toContain('AI 辅助表达');
    const card = read('src/share/shareCard.ts');
    expect(card).not.toContain('AI 辅助');
    expect(card).not.toContain('buildAiDemo');
  });
});
