// GitHub Pages 单页应用回退：复制 index.html 为 404.html，
// 这样直接访问 /wenxiang/records 等路径时也能回到应用壳（应用本身用内存视图切换）。
import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const dist = resolve(process.cwd(), 'dist');
const index = resolve(dist, 'index.html');
const fallback = resolve(dist, '404.html');

if (existsSync(index)) {
  copyFileSync(index, fallback);
  console.log('[postbuild] dist/404.html created');
} else {
  console.warn('[postbuild] dist/index.html not found, skipped');
}
