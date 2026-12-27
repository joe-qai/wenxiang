#!/usr/bin/env node
// 来源引用闭包校验：数据文件 / 生成脚本里出现的每一个 sourceId，必须都能在 src/data/sources.ts 的来源登记表中找到；
// 并且各来源的覆盖量要与声明一致（爻辞 64×6、断语库 64×5×6 等）。可在 CI 里主动运行，不依赖编译。
// 用法：node scripts/check-sources.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const oks = [];
const ok = (msg) => oks.push(msg);
const fail = (msg) => fails.push(msg);

// 1) 解析 sources.ts 里登记的 id
const sourcesSrc = readFileSync(join(ROOT, 'src/data/sources.ts'), 'utf8');
const REGISTRY = new Set(sourcesSrc.split('\n').map((l) => { const m = l.match(/^[ \t]*id:[ \t]*'([^']+)'/); return m ? m[1] : null; }).filter(Boolean));
if (REGISTRY.size < 1) fail('sources.ts 未解析到任何来源 id');
ok(`登记来源 ${REGISTRY.size} 条：${[...REGISTRY].join(', ')}`);

// 2) 数据文件：爻辞库
const YAO = JSON.parse(readFileSync(join(ROOT, 'src/data/yao-ci.json'), 'utf8'));
if (!Array.isArray(YAO) || YAO.length !== 64) fail(`yao-ci.json 应为 64 卦，实 ${Array.isArray(YAO) ? YAO.length : typeof YAO}`);
let yaoCount = 0, guaCiCount = 0;
for (const h of YAO) {
  if (!h.guaCi || h.guaCi.length < 2) fail(`第 ${h.no} 卦卦辞为空`);
  else guaCiCount++;
  if (!Array.isArray(h.yao) || h.yao.length !== 6) { fail(`第 ${h.no} 卦爻辞应为 6 条，实 ${h.yao ? h.yao.length : '无'}`); continue; }
  for (const y of h.yao) { if (typeof y !== 'string' || y.length < 3) fail(`第 ${h.no} 卦存在空爻辞`); else yaoCount++; }
}
if (yaoCount === 384 && guaCiCount === 64) ok(`爻辞 ${yaoCount} 条 + 卦辞 ${guaCiCount} 条（64×6=384）`);

// 3) 数据文件：断语库
const LIB = JSON.parse(readFileSync(join(ROOT, 'src/data/reading-library.json'), 'utf8'));
if (!Array.isArray(LIB) || LIB.length !== 1920) fail(`reading-library.json 应为 1920 条，实 ${Array.isArray(LIB) ? LIB.length : typeof LIB}`);
const libIds = new Set(LIB.map((e) => e.sourceId));
for (const id of libIds) if (!REGISTRY.has(id)) fail(`断语库 sourceId「${id}」未在 sources.ts 登记`);
const keys = new Set(LIB.map((e) => e.no + '|' + e.rel + '|' + e.topic));
if (keys.size !== LIB.length) fail(`断语库存在重复键：${LIB.length - keys.size} 组`);
if (libIds.size === 1) ok(`断语库 1920 条，sourceId = ${[...libIds][0]}（已登记）`);

// 4) 源码与脚本中的 sourceId 字面量：都必须是已登记的 id 之一
function walk(dir, out) {
  out = out || [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { if (['node_modules', 'dist', '.git', '.vite', 'tmp', '.cp-verify1'].indexOf(name) >= 0) continue; walk(full, out); }
    else if (/[.](ts|tsx|mjs|js)$/.test(name)) out.push(full);
  }
  return out;
}
// 4) 源码与脚本中的 sourceId 分配：字面量 'xxx' 与经 SOURCES.<key>.id 引用的都必须命中登记表
//    4a. 字面量：sourceId[:=] '...'
const literalRe = /sourceId\s*[:=]\s*'([^']+)'/g;
let literalCount = 0;
//    4b. 解析 SOURCES 的 key -> id 映射
const keyToId = {};
const sourcesLines = sourcesSrc.split('\n');
let curKey = null;
for (const line of sourcesLines) {
  const km = line.match(/^  (\w+): \{/);
  if (km) curKey = km[1];
  const im = line.match(/^\s*id: '([^']+)'/);
  if (im && curKey) keyToId[curKey] = im[1];
}
const keyRe = /SOURCES\.(\w+)\.id/g;
let keyCount = 0;
for (const file of walk(join(ROOT, 'src')).concat(walk(join(ROOT, 'scripts')))) {
  if (file.endsWith('sources.ts')) continue;
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(literalRe)) {
    const id = m[1];
    literalCount++;
    if (!REGISTRY.has(id)) fail(`${relative(ROOT, file)} 中的 sourceId「${id}」未在 sources.ts 登记`);
  }
  for (const m of text.matchAll(keyRe)) {
    keyCount++;
    if (!keyToId[m[1]]) fail(`${relative(ROOT, file)} 引用了 SOURCES.${m[1]}.id，但 sources.ts 中没有该 key`);
  }
}
ok(`源码/脚本中的 sourceId 字面量 ${literalCount} 处、SOURCES.<key>.id 引用 ${keyCount} 处，全部命中登记表`);

// 5) 声明性校验：登记表里的每个 id 都要被「数据/代码」实际引用：
//    - 被数据文件 sourceId 字段使用（断语库），或
//    - 被某个源文件以 SOURCES.<key>.id 引用（其 key 的 id 映射到该 id），或
//    - 被字面量直接写出。
const srcAll = walk(join(ROOT, 'src')).filter((f) => !f.endsWith('sources.ts'));
const srcTexts = srcAll.map((f) => ({ f, t: readFileSync(f, 'utf8') }));
const usedIds = new Set(libIds);
// 字面量使用
for (const { t } of srcTexts) for (const m of t.matchAll(literalRe)) usedIds.add(m[1]);
// SOURCES.<key>.id 使用 → 映射回 id
for (const { t } of srcTexts) for (const m of t.matchAll(keyRe)) if (keyToId[m[1]]) usedIds.add(keyToId[m[1]]);
for (const id of REGISTRY) {
  if (!usedIds.has(id)) fail(`sources.ts 登记的「${id}」没有任何数据或代码引用（悬空登记）`);
}
if (!fails.length) ok('每个登记来源都至少被数据或代码引用一次（无悬空登记）');

// 输出
for (const m of oks) console.log(`  [OK] ${m}`);
for (const m of fails) console.error(`  [FAIL] ${m}`);
if (fails.length) { console.error(`\n来源引用闭包校验未通过：${fails.length} 项失败`); process.exit(1); }
console.log('\n[PASS] 来源引用闭包校验通过');
