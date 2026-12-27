#!/usr/bin/env node
// 二十四节气表生成器（1900–2100，东八区，按日）
// 算法：用 astronomy-engine（VSOP87 太阳视黄经，SearchSunLongitude）求太阳视黄经到达 15° 整数倍的时刻，
//       换算为东八区（UTC+8）后取 MMDD。测时精度为秒级，与紫金山天文台年历公告一致
//       （例：2014 惊蛰 03-06 00:02、2026 立春 02-04 04:01、2026 冬至 12-22 04:50）。
// 交叉校验记录：与 Meeus 低精度视黄经公式（无第三方依赖版，见 git 历史 / docs/plan-sui.md §5）
//       逐条比对 4824 个节气：4810 条日期一致，14 条不一致的参考时刻全部落在午夜前后 8 分钟内
//       （如 2014 惊蛰 03-06 00:02、2008 小满 05-21 00:00），以本脚本（高精度）为准。
// 用法：
//   node scripts/gen-solar-terms.mjs            重新生成 src/data/solar-terms.json
//   node scripts/gen-solar-terms.mjs --check    只校验现有文件是否与重算结果一致（不一致退出码 1）
//   node scripts/gen-solar-terms.mjs --edge     列出交节时刻落在东八区 23:50–00:10 的边界条目（人工复核用）
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SearchSunLongitude } from 'astronomy-engine';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'data', 'solar-terms.json');
const YEAR_MIN = 1900, YEAR_MAX = 2100;
const CST = 8 * 3600 * 1000;

/** 二十四节气（顺序固定，与 src/data/sui.ts 的 TERM_NAMES 一致）：[名称, 太阳视黄经°, 大致公历月] */
export const TERM_DEFS = [
  ['小寒', 285, 1], ['大寒', 300, 1], ['立春', 315, 2], ['雨水', 330, 2], ['惊蛰', 345, 3], ['春分', 0, 3],
  ['清明', 15, 4], ['谷雨', 30, 4], ['立夏', 45, 5], ['小满', 60, 5], ['芒种', 75, 6], ['夏至', 90, 6],
  ['小暑', 105, 7], ['大暑', 120, 7], ['立秋', 135, 8], ['处暑', 150, 8], ['白露', 165, 9], ['秋分', 180, 9],
  ['寒露', 195, 10], ['霜降', 210, 10], ['立冬', 225, 11], ['小雪', 240, 11], ['大雪', 255, 12], ['冬至', 270, 12],
];

const pad2 = (n) => String(n).padStart(2, '0');

/** 某年某节气（视黄经 = deg）的东八区时刻：{ y, m, d, hh, mm } */
function termCst(deg, approxMonth, year) {
  // 从「大致月份」的 1 日起向后搜索，上限 40 天
  const start = new Date(Date.UTC(year, approxMonth - 1, 1));
  const found = SearchSunLongitude(deg, start, 40);
  if (!found) throw new Error(`未找到节气：${year} ${deg}°`);
  const c = new Date(found.date.getTime() + CST);
  return { y: c.getUTCFullYear(), m: c.getUTCMonth() + 1, d: c.getUTCDate(), hh: c.getUTCHours(), mm: c.getUTCMinutes() };
}

/** 生成整表：{ "1900": "MMDD…"（96 字符 = 24 × 4）, … } */
export function buildTable() {
  const table = {};
  for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
    let s = '';
    for (const [, deg, month] of TERM_DEFS) {
      const t = termCst(deg, month, y);
      if (t.y !== y) throw new Error(`节气跨年异常：${y} 年出现 ${t.y}-${pad2(t.m)}-${pad2(t.d)}`);
      s += pad2(t.m) + pad2(t.d);
    }
    table[y] = s;
  }
  return table;
}

/** 边界条目：交节时刻距东八区午夜 10 分钟以内（历法公告若有修订，优先看这些） */
export function edgeList() {
  const out = [];
  for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
    TERM_DEFS.forEach(([name, deg, month], i) => {
      const t = termCst(deg, month, y);
      const mins = t.hh * 60 + t.mm;
      const dist = Math.min(mins, 1440 - mins);
      if (dist <= 10) out.push({ year: y, i, name, date: `${y}-${pad2(t.m)}-${pad2(t.d)}`, time: `${pad2(t.hh)}:${pad2(t.mm)}`, dist });
    });
  }
  return out;
}

// ---------------- CLI ----------------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args.includes('--edge')) {
    const list = edgeList();
    for (const e of list) console.log(`${e.date} ${e.time}  ${e.name}（距午夜 ${e.dist} 分钟）`);
    console.log(`共 ${list.length} 条边界条目（1900–2100，交节时刻 23:50–00:10 东八区）`);
  } else if (args.includes('--check')) {
    const fresh = JSON.stringify(buildTable());
    let cur = '';
    try { cur = readFileSync(OUT, 'utf8').trim(); } catch { /* 未生成 */ }
    if (cur !== fresh) {
      console.error('✗ src/data/solar-terms.json 与重算结果不一致：请运行 node scripts/gen-solar-terms.mjs');
      process.exit(1);
    }
    console.log('✓ 节气表与重算结果一致（' + (fresh.length / 1024).toFixed(1) + ' KB）');
  } else {
    const table = buildTable();
    const json = JSON.stringify(table);
    writeFileSync(OUT, json + '\n', 'utf8');
    console.log('已生成', OUT, (json.length / 1024).toFixed(1) + ' KB', `｜${Object.keys(table).length} 年 × 24`);
    console.log(`边界条目 ${edgeList().length} 条（--edge 可列出，人工复核用）`);
  }
}
