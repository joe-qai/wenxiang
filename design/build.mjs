// 交互稿构建脚本：把产品真实样式（src/styles/app.css，已含岁序观察样式）+ 交互稿外壳（design/src/shell.css）
// + 交互稿脚本（design/src/*.js）+ 产品数据（HEX_SRC / GIST / LEGAL / YAO / TERMS）打包成单文件 design/prototype.html。
// 用法：node design/build.mjs           生成 design/prototype.html
//       node design/build.mjs --check   只校验 prototype.html 是否与 design/src 一致（CI / 提交前守卫）
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (...p) => readFileSync(join(root, ...p), 'utf8');
const PKG_VERSION = JSON.parse(src('package.json')).version;

/** 从 TS 源码里截取「= [ ... ] / = { ... }」字面量并按 JS 求值（只用于 HEX_SRC / GIST 这类纯数据字面量）。 */
function grabLiteral(code, marker) {
  const i = code.indexOf(marker);
  if (i < 0) throw new Error('未找到标记：' + marker);
  let j = code.indexOf('=', i + marker.length) + 1;
  while (j < code.length && /\s/.test(code[j])) j++;
  const open = code[j];
  if (open !== '[' && open !== '{') throw new Error('标记后不是字面量：' + marker);
  let depth = 0, quote = null, k = j;
  for (; k < code.length; k++) {
    const c = code[k];
    if (quote) {
      if (c === '\\') { k++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { depth--; if (depth === 0) { k++; break; } }
  }
  return Function('return ' + code.slice(j, k))();
}

const meihua = src('src', 'engine', 'meihua.ts');
const legal = src('src', 'content', 'legal.ts');
const DATA = {
  HEX_SRC: grabLiteral(meihua, 'const HEX_SRC'),
  GIST: grabLiteral(meihua, 'const GIST'),
  LEGAL: grabLiteral(legal, 'export const LEGAL_DOCS'),
  YAO: JSON.parse(src('src', 'data', 'yao-ci.json')),
  TERMS: JSON.parse(src('src', 'data', 'solar-terms.json')),
};

const appCss = src('src', 'styles', 'app.css');
const shellCss = src('design', 'src', 'shell.css');
const js = [
  'const DATA = ' + JSON.stringify(DATA) + ';',
  src('design', 'src', 'core.js'),
  src('design', 'src', 'views.js'),
  src('design', 'src', 'sui-views.js'),
  src('design', 'src', 'boot.js'),
].join('\n\n');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<title>问象 · 交互稿（v${PKG_VERSION} · 与实现同步）</title>
<style>
/* ============ 1. 产品真实样式（src/styles/app.css，构建时原样注入；已含岁序观察样式） ============ */
${appCss}
/* ============ 2. 交互稿外壳（不属于产品样式，不要拷贝进 src/） ============ */
${shellCss}
</style>
</head>
<body>
<div class="pbar">
  <span class="pb-brand">问象 · 交互稿</span>
  <span class="pb-ver">交互稿 v${PKG_VERSION} · 与实现同步</span>
  <span class="pb-sp"></span>
  <button type="button" id="pPrev" aria-label="上一屏">‹</button>
  <select id="pSel" aria-label="选择屏幕"></select>
  <button type="button" id="pNext" aria-label="下一屏">›</button>
  <label class="pb-chk"><input type="checkbox" id="pNoteChk" checked /> 标注</label>
</div>
<div class="pnote" id="pNote"></div>
<div class="pstage"><div id="phone"></div></div>
<script>
${js}
</script>
</body>
</html>
`;

const out = join(root, 'design', 'prototype.html');
// --check：不写文件，只校验已提交的 prototype.html 是否与 design/src 一致（用于 CI / 提交前守卫）
if (process.argv.includes('--check')) {
  let cur = '';
  try { cur = readFileSync(out, 'utf8'); } catch { /* 未生成过 */ }
  if (cur !== html) {
    console.error('✗ design/prototype.html 与 design/src 不同步：请运行 node design/build.mjs 并重新提交');
    process.exit(1);
  }
  console.log('✓ 交互稿与 design/src 同步（' + (html.length / 1024).toFixed(1) + ' KB）');
} else {
  writeFileSync(out, html, 'utf8');
  console.log('已生成', out, (html.length / 1024).toFixed(1) + ' KB', '｜HEX', DATA.HEX_SRC.length, '｜GIST', Object.keys(DATA.GIST).length, '｜TERMS', Object.keys(DATA.TERMS).length + ' 年');
}
