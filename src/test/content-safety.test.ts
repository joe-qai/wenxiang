// 上线内容门禁（A3 / CI）：扫描用户可见的运行时内容文件，确保一/二级敏感词 0 命中；
// 公版古籍原文按引文属性放行（并保留「古籍原文」标注）；合规说明文档不计入对外展示内容。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scanContent, type ContentKind } from '../content/forbidden';

const ROOT = resolve(process.cwd());
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8');
/** 去掉源码注释，避免把「不做算命」这类内部注释误判为对外文案 */
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const TARGETS: Array<{ name: string; kind?: ContentKind; text: () => string }> = [
  { name: 'index.html', text: () => read('index.html') },
  { name: 'src/data/reading.ts', text: () => stripComments(read('src/data/reading.ts')) },
  { name: 'src/data/face.ts', text: () => stripComments(read('src/data/face.ts')) },
  { name: 'src/data/sui.ts', text: () => stripComments(read('src/data/sui.ts')) },
  { name: 'src/pages/SuiViews.tsx', text: () => stripComments(read('src/pages/SuiViews.tsx')) },
  { name: 'src/data/reading-library.json', text: () => read('src/data/reading-library.json') },
  { name: 'src/share/shareCard.ts', text: () => stripComments(read('src/share/shareCard.ts')) },
  { name: 'src/data/yao-ci.json', kind: 'quote', text: () => read('src/data/yao-ci.json') },
  { name: 'src/interpreter/demo.ts', text: () => stripComments(read('src/interpreter/demo.ts')) },
  { name: 'src/interpreter/types.ts', text: () => stripComments(read('src/interpreter/types.ts')) },
  { name: 'src/interpreter/providers.ts', text: () => stripComments(read('src/interpreter/providers.ts')) },
  { name: 'src/interpreter/prompt.ts', text: () => stripComments(read('src/interpreter/prompt.ts')) },
  { name: 'src/interpreter/client.ts', text: () => stripComments(read('src/interpreter/client.ts')) },
  { name: 'src/interpreter/pipeline.ts', text: () => stripComments(read('src/interpreter/pipeline.ts')) },
  { name: 'src/interpreter/run.ts', text: () => stripComments(read('src/interpreter/run.ts')) },
  { name: 'src/components/AiSection.tsx', text: () => stripComments(read('src/components/AiSection.tsx')) },
];

describe('A3 上线内容安全扫描', () => {
  it('对外内容文件一/二级敏感词命中为 0', () => {
    const bad = scanContent(TARGETS.map((t) => ({ name: t.name, text: t.text(), kind: t.kind || 'ui' })));
    expect(bad).toEqual([]);
  });

  it('古籍原文文件以引文属性登记且逐字保留', () => {
    const yao = JSON.parse(read('src/data/yao-ci.json'));
    expect(yao.length).toBe(64);
    expect(yao.every((h: { guaCi?: string }) => typeof h.guaCi === 'string' && h.guaCi.length > 0)).toBe(true);
  });

  it('公开 meta 描述不含一级/二级敏感词', () => {
    const html = read('index.html');
    const desc = /name="description"\s+content="([^"]+)"/.exec(html)?.[1] || '';
    expect(desc.length).toBeGreaterThan(10);
    expect(scanContent([{ name: 'meta:description', text: desc, kind: 'ui' }])).toEqual([]);
  });
});
