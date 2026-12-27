#!/usr/bin/env node
// 校验 src/data/yao-ci.json：64 卦 × 6 爻 = 384 条爻辞全部非空 + 64 条卦辞非空
// 用法: node scripts/verify-yao-ci.mjs
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'src', 'data', 'yao-ci.json');

if (!existsSync(FILE)) {
  console.error(`[FAIL] ${FILE} 不存在，先运行 node scripts/fetch-zhouyi.mjs`);
  process.exit(1);
}

const data = JSON.parse(readFileSync(FILE, 'utf8'));
const errors = [];

// 基本结构
if (!Array.isArray(data) || data.length !== 64) {
  errors.push(`应有 64 卦，实际 ${Array.isArray(data) ? data.length : '非数组'}`);
}

const seen = new Set();
for (const g of data) {
  const label = g.no !== undefined ? `#${g.no} ${g.name}` : `#${seen.size + 1}`;
  seen.add(g.no);
  // 卦辞
  if (typeof g.guaCi !== 'string' || !g.guaCi.trim()) errors.push(`${label} 卦辞为空`);
  // 爻辞
  const yao = g.yao;
  if (!Array.isArray(yao)) {
    errors.push(`${label} 缺少 yao 数组`);
    continue;
  }
  if (yao.length !== 6) errors.push(`${label} 爻辞 ${yao.length} 条（应 6 条）`);
  yao.forEach((s, k) => {
    if (typeof s !== 'string' || !s.trim()) {
      errors.push(`${label} 第${k + 1}条爻辞为空`);
    } else if (!/^(初[六九]|[九六][二三四五]|上[六九])[:：，、]/.test(s.trim())) {
      errors.push(`${label} 第${k + 1}条爻辞前缀异常: "${s.trim().slice(0, 12)}…"`);
    }
  });
}

if (seen.size !== 64) {
  const missing = [];
  for (let i = 1; i <= 64; i++) if (!seen.has(i)) missing.push(i);
  errors.push(`缺少卦号: ${missing.join(', ')}`);
}

// 统计
let totalYao = 0;
for (const g of data) if (Array.isArray(g.yao)) totalYao += g.yao.length;
const okYao = data.reduce((n, g) => n + (Array.isArray(g.yao) ? g.yao.filter((s) => typeof s === 'string' && s.trim()).length : 0), 0);

console.log(`文件: ${FILE}`);
console.log(`  卦数: ${data.length} / 64`);
console.log(`  爻辞总数: ${totalYao}（有效 ${okYao} / 384）`);
console.log(`  卦辞: ${data.filter((g) => typeof g.guaCi === 'string' && g.guaCi.trim()).length} / 64 非空`);

if (errors.length) {
  console.log(`\n[FAIL] ${errors.length} 项校验未通过：`);
  errors.forEach((e) => console.log('  - ' + e));
  process.exit(1);
}
console.log('\n[PASS] 64×6=384 条爻辞 + 64 条卦辞 全部校验通过');
