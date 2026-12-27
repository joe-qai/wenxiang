#!/usr/bin/env node
// 生成 64 卦 × 5 体用 × 6 话题 = 1920 条断语库（原创 · 中性 · 非古籍）
// 结构：每条 = 卦专属一句（来自 GIST，原创）+ 体用×话题中性句（来自 REL_TEXT）+ 体用专属动作建议（ADVICE）
// 输出：src/data/reading-library.json
// 每条带 sourceId = "wenxiang.advice.v1"（原创中性模板，非古籍原文）
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const TOPICS = ['工作', '生活', '感情', '学习', '人际沟通', '其它'];
const RELS = ['比和', '体克用', '用生体', '体生用', '用克体'];

// 从 reading.ts 抽取 REL_TEXT / ADVICE（保持单一事实源）
const readingSrc = readFileSync(join(ROOT, 'src/data/reading.ts'), 'utf8');
function extractObj(name) {
  const re = new RegExp(`export const ${name}[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`);
  const m = readingSrc.match(re);
  if (!m) throw new Error(`未能从 reading.ts 抽取 ${name}`);
  return m[1];
}
// 用正则抽取 REL_TEXT 各关系×话题
const relBlock = extractObj('REL_TEXT');
const REL_TEXT = {};
for (const rel of RELS) {
  const rm = relBlock.match(new RegExp(`'${rel}':\\s*\\{([\\s\\S]*?)\\n\\s*\\}`));
  if (!rm) throw new Error(`REL_TEXT 缺 ${rel}`);
  REL_TEXT[rel] = {};
  for (const t of TOPICS) {
    const tm = rm[1].match(new RegExp(`'${t}':'([^']*)'`));
    if (!tm) throw new Error(`REL_TEXT[${rel}] 缺 ${t}`);
    REL_TEXT[rel][t] = tm[1];
  }
}
const advBlock = extractObj('ADVICE');
const ADVICE = {};
for (const rel of RELS) {
  const am = advBlock.match(new RegExp(`'${rel}':\\[([^\\]]*)\\]`));
  if (!am) throw new Error(`ADVICE 缺 ${rel}`);
  ADVICE[rel] = [...am[1].matchAll(/'([^']*)'/g)].map((x) => x[1]);
  if (ADVICE[rel].length !== 3) throw new Error(`ADVICE[${rel}] 应 3 条，实 ${ADVICE[rel].length}`);
}

// 从 meihua.ts 抽取 GIST（64 卦一句中性主题，原创）
const meiSrc = readFileSync(join(ROOT, 'src/engine/meihua.ts'), 'utf8');
const gistBlock = meiSrc.match(/const GIST: Record<number, string> = \{([\s\S]*?)\};/);
if (!gistBlock) throw new Error('未能抽取 GIST');
const GIST = {};
for (const mm of gistBlock[1].matchAll(/(\d+):'([^']*)'/g)) GIST[Number(mm[1])] = mm[2];
if (Object.keys(GIST).length !== 64) throw new Error('GIST 应 64 条，实 ' + Object.keys(GIST).length);

// 从 yao-ci.json 取卦名（文王卦序 1–64）
const YAO = JSON.parse(readFileSync(join(ROOT, 'src/data/yao-ci.json'), 'utf8'));
const NAME = {};
for (const h of YAO) NAME[h.no] = h.name;

// ---- 生成 1920 条 ----
const lib = [];
for (let no = 1; no <= 64; no++) {
  for (const rel of RELS) {
    for (const topic of TOPICS) {
      const gist = GIST[no];
      const relText = REL_TEXT[rel][topic];
      const adv = ADVICE[rel][(no * 7 + (TOPICS.indexOf(topic) + 1)) % 3];
      lib.push({
        no,
        name: NAME[no],
        rel,
        topic,
        gist,
        relText,
        advice: adv,
        sourceId: 'wenxiang.advice.v1',
      });
    }
  }
}
if (lib.length !== 64 * 5 * 6) throw new Error('条数不对: ' + lib.length);

writeFileSync(join(ROOT, 'src/data/reading-library.json'), JSON.stringify(lib, null, 2), 'utf8');
console.log(`[OK] 已生成 ${lib.length} 条 = 64 卦 × 5 体用 × 6 话题 → src/data/reading-library.json`);
console.log('    每条字段: no/name/rel/topic/gist/relText/advice/sourceId');
