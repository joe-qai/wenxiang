// 从用户级环境变量 GITHUB_TOKEN 读取凭据，用 GitHub Git Data API 把工作区文件作为一次提交推到 main。
// - 不打印、不写入任何文件/日志；
// - 跳过 node_modules / dist / .vite / coverage / 临时 Chrome 配置等；
// - 以本地文件清单为完整目标树（单人维护仓库），会同步删除远端已不存在的文件；
// - 用法：node scripts/push-github.mjs "commit message" [--dry]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const message = args.filter((a) => a !== '--dry').join(' ').trim();
if (!message) {
  console.error('usage: node scripts/push-github.mjs "commit message" [--dry]');
  process.exit(2);
}

const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) { console.error('GITHUB_TOKEN not set in environment'); process.exit(2); }

const OWNER = 'joe-qai', REPO = 'wenxiang', BRANCH = 'main';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const root = resolve(import.meta.dirname, '..');

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'wenxiang-push-script',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${json.message || text}`);
  return json;
}

const SKIP_DIRS = new Set(['node_modules', 'dist', 'dist-ssr', '.git', '.vite', 'coverage']);
const SKIP_PATHS = new Set(['scripts/tmp']);
function walk(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = relative(root, full).replace(/\\/g, '/');
    if (SKIP_PATHS.has(rel)) continue;
    const st = statSync(full);
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(name) || name.startsWith('.chrome-prof') || name.startsWith('.cp-')) continue;
      walk(full, out);
    } else {
      if (name.endsWith('.log') || name.startsWith('.shot-')) continue;
      out.push({ rel, full });
    }
  }
  return out;
}

const localFiles = walk(root);
const ref = await api('GET', `/git/ref/heads/${BRANCH}`).catch(() => null);
const parent = ref?.object?.sha ?? null;
console.log(`local files: ${localFiles.length}, parent: ${parent ?? '(none)'}`);

if (dry) {
  console.log(localFiles.map((f) => f.rel).join('\n'));
  process.exit(0);
}

const tree = [];
for (const f of localFiles) {
  const content = readFileSync(f.full);
  const blob = await api('POST', '/git/blobs', { content: content.toString('base64'), encoding: 'base64' });
  tree.push({ path: f.rel, mode: '100644', type: 'blob', sha: blob.sha });
}
const newTree = await api('POST', '/git/trees', { tree });
const commit = await api('POST', '/git/commits', { message, tree: newTree.sha, parents: parent ? [parent] : [] });
await api('PATCH', `/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false });
console.log(`pushed commit ${commit.sha.slice(0, 12)} (${tree.length} files) -> ${OWNER}/${REPO}@${BRANCH}`);
