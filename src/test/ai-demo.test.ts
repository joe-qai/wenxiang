// AI 辅助表达 · 演示模式（BYOK，不请求 LLM）的边界守卫 + v0.5.0 BYOK 模块边界：
// demo.ts 不联网、不读取/保存 Key、不使用代理；演示文案确定、带演示标识、通过 A1 词表；
// Key 仅内存（不写 localStorage / sessionStorage），且只有结果页按钮点击才请求。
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
  it('模式为 BYOK 演示且已开启；演示模块自身不出现网络/存储/密钥原语', () => {
    expect(AI_ENABLED).toBe(true);
    expect(AI_MODE).toBe('byok-demo');
    const dir = resolve(ROOT, 'src/interpreter');
    // v0.5.0：新增 BYOK 真实调用模块（白名单/提示词/客户端/六步后处理/编排/类型）；demo.ts 仍保持零网络零存储
    expect(readdirSync(dir).sort()).toEqual([
      'castKey.ts', 'client.ts', 'demo.ts', 'labels.ts', 'pipeline.ts', 'prompt.ts', 'providers.ts', 'run.ts', 'types.ts',
    ]);
    const code = stripComments(read('src/interpreter/demo.ts'));
    expect(code).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|navigator\.sendBeacon/);
    expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
    expect(code).not.toMatch(/apiKey|api_key|Authorization|Bearer|process\.env|import\.meta\.env/);
  });

  it('关于页的 BYOK 输入为密码框；Key 只进内存 store（state/ai.ts 无持久化）', () => {
    const about = read('src/pages/AboutView.tsx');
    expect(about).toContain('id="byokKey"');
    expect(about).toContain('type="password"');
    expect(about).toContain('仅存内存');
    expect(about).not.toMatch(/(localStorage|sessionStorage)\.(setItem|getItem|removeItem)/);
    const aiState = stripComments(read('src/state/ai.ts'));
    expect(aiState).not.toMatch(/persist\(|localStorage|sessionStorage|indexedDB|document\.cookie/);
    // Key 不落盘：store 的持久化白名单不含 ai/key
    const store = read('src/state/store.ts');
    const partial = store.slice(store.indexOf('partialize:'));
    expect(partial).not.toMatch(/\bai\b|key/);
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

  it('结果页 02 节四态（无 Key 演示 / 有 Key 未生成带按钮 / 加载可取消 / 成功带标识）；不自动请求、不进分享卡', () => {
    const app = read('src/App.tsx');
    const ai = read('src/components/AiSection.tsx');
    expect(ai).toContain('buildAiDemo(c, rd)');
    expect(ai).toContain('AI_DEMO_BADGE');
    expect(ai).toContain('AI 辅助表达');
    expect(ai).toContain('用 AI 改写表达');
    expect(ai).toContain('取消生成');
    expect(ai).toContain('复制带编号文案');
    expect(ai).toContain('AI_LABEL');
    // 只有点击 runAi（按钮 onClick）才调用 runAiRewrite
    expect(ai.match(/runAiRewrite\(/g)?.length).toBe(1);
    expect(ai).toContain('onClick={runAi}');
    // 不自动请求：组件挂载不调用 runAiRewrite/fetch；BYOK 重模块只在点击时动态 import
    expect(ai).not.toMatch(/useEffect\([^)]*runAiRewrite/);
    expect(ai).not.toMatch(/\bfetch\s*\(/);
    expect(ai).toContain("import('../interpreter/run')");
    // 结果页卡本身也懒加载；App 入口不静态 import BYOK 重模块
    expect(app).toContain("import('./components/AiSection')");
    expect(app).not.toMatch(/from '\.\/interpreter\/(run|prompt|client|providers|pipeline|labels|demo)'/);
    const card = read('src/share/shareCard.ts');
    expect(card).not.toContain('AI 辅助');
    expect(card).not.toContain('buildAiDemo');
    expect(card).not.toMatch(/aiId|fromModel/);
  });
});
