#!/usr/bin/env node
// 从维基文库拉取《周易》64 卦（朱熹《周易本义》系统）卦辞+爻辞，生成 src/data/yao-ci.json
//
// 数据来源：维基文库 64 个独立卦页 https://zh.wikisource.org/wiki/周易/<卦名>
//   （通过 MediaWiki API action=parse 的 wikitext 拉取，离线缓存到 scripts/tmp/NN-卦名.wiki）
// 解析：
//   - 卦辞：「易經：」后 **行（首行带卦名）
//   - 爻辞：*# 行（前缀 初九/六二/…/上九），不含「用九/用六」
// 维基原文为繁体+转换标记（-{无}- 等），输出统一转简体。
//
// 用法：
//   node scripts/fetch-zhouyi.mjs          离线解析（读 scripts/tmp/*.wiki 缓存）
//   node scripts/fetch-zhouyi.mjs --fetch  联网补拉缺失卦页后解析
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'src', 'data', 'yao-ci.json');
const CACHE = join(__dirname, 'tmp');

// 64 卦：文王卦序 · [no, 页面用卦名(维基原字形), 输出名]
const GUAS = [
  [1, '乾', '乾为天'],
  [2, '坤', '坤为地'],
  [3, '屯', '水雷屯'],
  [4, '蒙', '山水蒙'],
  [5, '需', '水天需'],
  [6, '訟', '天水讼'],
  [7, '師', '地水师'],
  [8, '比', '水地比'],
  [9, '小畜', '风天小畜'],
  [10, '履', '天泽履'],
  [11, '泰', '地天泰'],
  [12, '否', '天地否'],
  [13, '同人', '天火同人'],
  [14, '大有', '火天大有'],
  [15, '謙', '地山谦'],
  [16, '豫', '雷地豫'],
  [17, '隨', '泽雷随'],
  [18, '蠱', '山风蛊'],
  [19, '臨', '地泽临'],
  [20, '觀', '风地观'],
  [21, '噬嗑', '火雷噬嗑'],
  [22, '賁', '山火贲'],
  [23, '剝', '山地剥'],
  [24, '復', '地雷复'],
  [25, '无妄', '天雷无妄'],
  [26, '大畜', '山天大畜'],
  [27, '頤', '山雷颐'],
  [28, '大過', '泽风大过'],
  [29, '坎', '坎为水'],
  [30, '離', '离为火'],
  [31, '咸', '泽山咸'],
  [32, '恒', '雷风恒'],
  [33, '遯', '天山遁'],
  [34, '大壯', '雷天大壮'],
  [35, '晉', '火地晋'],
  [36, '明夷', '地火明夷'],
  [37, '家人', '风火家人'],
  [38, '睽', '火泽睽'],
  [39, '蹇', '水山蹇'],
  [40, '解', '雷水解'],
  [41, '損', '山泽损'],
  [42, '益', '风雷益'],
  [43, '夬', '泽天夬'],
  [44, '姤', '天风姤'],
  [45, '萃', '泽地萃'],
  [46, '升', '地风升'],
  [47, '困', '泽水困'],
  [48, '井', '水风井'],
  [49, '革', '泽火革'],
  [50, '鼎', '火风鼎'],
  [51, '震', '震为雷'],
  [52, '艮', '艮为山'],
  [53, '漸', '风山渐'],
  [54, '歸妹', '雷泽归妹'],
  [55, '豐', '雷火丰'],
  [56, '旅', '火山旅'],
  [57, '巽', '巽为风'],
  [58, '兌', '兑为泽'],
  [59, '渙', '风水涣'],
  [60, '節', '水泽节'],
  [61, '中孚', '风泽中孚'],
  [62, '小過', '雷山小过'],
  [63, '既濟', '水火既济'],
  [64, '未濟', '火水未济'],
];

// ---------- 联网补拉（python3 + urllib，绕开 Node undici 在本环境的连接问题）----------
function fetchMissing() {
  const idsFile = join(CACHE, 'ids.json');
  let ids = {};
  if (existsSync(idsFile)) ids = JSON.parse(readFileSync(idsFile, 'utf8'));
  const missing = GUAS.filter(([no, pn]) => !(ids[pn] && existsSync(join(CACHE, `${String(no).padStart(2, '0')}-${pn}.wiki`))));
  if (missing.length === 0) {
    console.log('64 卦缓存齐全，无需联网');
    return;
  }
  console.log(`需联网补拉 ${missing.length} 卦：`, missing.map(([, , n]) => n).join('、'));
  const py = `
import urllib.request, urllib.parse, json, time, os
UA = {'User-Agent': 'wenxiang-zhouyi-fetch/1.0'}
API = 'https://zh.wikisource.org/w/api.php'
def api(p, tries=6):
    for a in range(tries):
        try:
            req = urllib.request.Request(API + '?' + urllib.parse.urlencode(p), headers=UA)
            with urllib.request.urlopen(req, timeout=25) as r:
                d = json.load(r)
                if not d.get('error'): return d
                time.sleep(20)
        except Exception:
            time.sleep(25)
    raise SystemExit('API failed')
out = r'${CACHE.replace(/\\/g, '/').replace(':', '')}'
out = ${JSON.stringify(CACHE)}
ids = ${JSON.stringify(ids)}
guas = ${JSON.stringify(missing.map(([, pn]) => pn))}
d = api({'action':'query','titles':'|'.join('周易/'+t for t in guas),'format':'json','redirects':'1'})
for v in d.get('query',{}).get('pages',{}).values():
    t = v.get('title','')
    if t.startswith('周易/') and v.get('pageid'):
        ids[t[3:]] = v['pageid']
json.dump(ids, open(os.path.join(out,'ids.json'),'w'), ensure_ascii=False, indent=1)
guas_full = ${JSON.stringify(missing)}
for no, pn, nm in guas_full:
    f = os.path.join(out, f'{{no:02d}}-{{pn}}.wiki')
    if os.path.exists(f) and os.path.getsize(f) > 100:
        print(f'[{no:02d}/64] cached  周易/{{pn}}'); continue
    d = api({'action':'parse','pageid':ids[pn],'prop':'wikitext','format':'json'})
    wt = d['parse']['wikitext']['*']
    open(f,'w',encoding='utf-8').write(wt)
    print(f'[{no:02d}/64] fetched 周易/{{pn}} ({{len(wt)}})')
    time.sleep(8)
print('done')
`;
  const pyFile = join(CACHE, 'fetch-missing.py');
  writeFileSync(pyFile, py, 'utf8');
  execSync(`python3 "${pyFile}"`, { stdio: 'inherit', cwd: ROOT });
}

// ---------- 解析 wikitext ----------
function parseWikitext(wt, pageName) {
  const lines = wt.split('\n');
  let start = -1;
  for (let k = 0; k < lines.length; k++) if (lines[k].includes('易經')) { start = k + 1; break; }
  if (start < 0) throw new Error('未找到「易經」段');
  let end = lines.length;
  for (let k = start; k < lines.length; k++) if (lines[k].includes('彖曰')) { end = k; break; }

  // 清理：去转换标记 / 取 variant 通行字 / 去标签 / 去 * # ; 前缀
  const clean = lines
    .slice(start, end)
    .map((l) =>
      l
        .replace(/-\{([^{}]*)\}-/g, '$1') // 繁简转换标记 -{乾}- → 乾
        .replace(/-\{([^{}]*)\}/g, '$1')   // 无尾 - 的变体
        .replace(/\{\{另\|([^|]+)\|[^}]*\}\}/g, '$1') // variant 取第一写法（通行字）
        .replace(/\{\{[^{}]*\}\}/g, '')  // {{*|一作太和}} 等注释
        .replace(/\[\[File:[^\]]+\]\]/g, '')
        .replace(/<[^>]+>/g, '')
        .replace(/'''/g, '')
        .trim()
    )
    .filter(Boolean);

  // 注意：部分页面（否卦）用「初六，」逗号而非冒号，前缀匹配允许 冒号/逗号/顿号
  const yaoRe = /^(初[六九]|[九六][二三四五]|上[六九])[:：，、]/;
  let guaCi = '';
  const yao = [];
  let inYao = false;
  for (const l of clean) {
    const bare = l.replace(/^[*;#]+/, '').trim();
    if (yaoRe.test(bare)) { inYao = true; yao.push(bare); }
    else if (inYao) yao[yao.length - 1] += bare;
    else guaCi += (guaCi ? '；' : '') + bare.replace(/^[*;#]+/, '').trim();
  }
  // 去掉卦辞开头的「卦名：」（**行首是「屯：…」）
  const esc = pageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  guaCi = guaCi.replace(new RegExp(`^\\*?[;#]*${esc}[:：]`), '').replace(/^[*:;#]/, '').replace(/^[:：]/, '').trim();
  return { guaCi, yao: yao.map((s) => s.replace(/\s+/g, '').replace(/用[九六][:：].*$/, '')) };
}

// ---------- 繁体→简体（覆盖 384 爻 + 64 卦辞实际出现的繁体字）----------
const T2S = {
  '並': '并',
  '亂': '乱',
  '來': '来',
  '係': '系',
  '傾': '倾',
  '僕': '仆',
  '儀': '仪',
  '億': '亿',
  '兌': '兑',
  '內': '内',
  '則': '则',
  '剝': '剥',
  '動': '动',
  '勝': '胜',
  '勞': '劳',
  '厲': '厉',
  '叢': '丛',
  '問': '问',
  '啞': '哑',
  '喪': '丧',
  '國': '国',
  '園': '园',
  '執': '执',
  '堅': '坚',
  '壯': '壮',
  '婦': '妇',
  '宮': '宫',
  '實': '实',
  '寧': '宁',
  '寵': '宠',
  '屨': '屦',
  '帥': '帅',
  '師': '师',
  '帶': '带',
  '幹': '干',
  '幾': '几',
  '廟': '庙',
  '廬': '庐',
  '張': '张',
  '彙': '汇',
  '後': '后',
  '從': '从',
  '復': '复',
  '恆': '恒',
  '惡': '恶',
  '惻': '恻',
  '慍': '愠',
  '慶': '庆',
  '憂': '忧',
  '懷': '怀',
  '戔': '戋',
  '戰': '战',
  '戶': '户',
  '揚': '扬',
  '損': '损',
  '撝': '㧑',
  '擊': '击',
  '據': '据',
  '攣': '挛',
  '敗': '败',
  '敵': '敌',
  '於': '于',
  '時': '时',
  '晉': '晋',
  '晝': '昼',
  '東': '东',
  '棄': '弃',
  '棟': '栋',
  '楊': '杨',
  '橈': '桡',
  '歲': '岁',
  '歸': '归',
  '殺': '杀',
  '決': '决',
  '淵': '渊',
  '渙': '涣',
  '滅': '灭',
  '漣': '涟',
  '漸': '渐',
  '潛': '潜',
  '濟': '济',
  '瀆': '渎',
  '災': '灾',
  '為': '为',
  '無': '无',
  '爾': '尔',
  '牀': '床',
  '牽': '牵',
  '獄': '狱',
  '獨': '独',
  '獲': '获',
  '瑣': '琐',
  '疇': '畴',
  '發': '发',
  '盤': '盘',
  '眾': '众',
  '碩': '硕',
  '禦': '御',
  '穫': '获',
  '窺': '窥',
  '節': '节',
  '約': '约',
  '納': '纳',
  '紛': '纷',
  '紱': '绂',
  '終': '终',
  '經': '经',
  '維': '维',
  '繫': '系',
  '繻': '𦈡',
  '纆': '𬙊',
  '罷': '罢',
  '羣': '群',
  '習': '习',
  '聞': '闻',
  '膚': '肤',
  '臘': '腊',
  '臨': '临',
  '與': '与',
  '興': '兴',
  '舊': '旧',
  '艱': '艰',
  '茲': '兹',
  '莧': '苋',
  '華': '华',
  '薦': '荐',
  '藥': '药',
  '蘇': '苏',
  '處': '处',
  '虛': '虚',
  '號': '号',
  '虧': '亏',
  '蠱': '蛊',
  '衛': '卫',
  '見': '见',
  '視': '视',
  '覿': '觌',
  '觀': '观',
  '觸': '触',
  '訟': '讼',
  '詳': '详',
  '誡': '诫',
  '說': '说',
  '謂': '谓',
  '謙': '谦',
  '譽': '誉',
  '變': '变',
  '豐': '丰',
  '豶': '豮',
  '貝': '贝',
  '貞': '贞',
  '負': '负',
  '貫': '贯',
  '貳': '贰',
  '賁': '贲',
  '資': '资',
  '賓': '宾',
  '賞': '赏',
  '躋': '跻',
  '躍': '跃',
  '車': '车',
  '載': '载',
  '輔': '辅',
  '輪': '轮',
  '輻': '辐',
  '輿': '舆',
  '連': '连',
  '進': '进',
  '過': '过',
  '違': '违',
  '遠': '远',
  '遲': '迟',
  '遷': '迁',
  '遺': '遗',
  '鄰': '邻',
  '醜': '丑',
  '鉉': '铉',
  '錫': '锡',
  '錯': '错',
  '長': '长',
  '門': '门',
  '開': '开',
  '閑': '闲',
  '閽': '阍',
  '闃': '阒',
  '陰': '阴',
  '陸': '陆',
  '階': '阶',
  '隕': '陨',
  '隨': '随',
  '險': '险',
  '雖': '虽',
  '離': '离',
  '雲': '云',
  '靈': '灵',
  '鞏': '巩',
  '頂': '顶',
  '須': '须',
  '頤': '颐',
  '頰': '颊',
  '頻': '频',
  '顒': '颙',
  '顛': '颠',
  '顯': '显',
  '飛': '飞',
  '飲': '饮',
  '餗': '𫗧',
  '饋': '馈',
  '馬': '马',
  '馮': '冯',
  '驅': '驱',
  '驚': '惊',
  '魚': '鱼',
  '鮒': '鲋',
  '鳥': '鸟',
  '鳴': '鸣',
  '鴻': '鸿',
  '鶴': '鹤',
  '黃': '黄',
  '齎': '赍',
  '龍': '龙',
  '龜': '龟'
};

function toSimplified(s) {
  let out = s;
  for (const [t, si] of Object.entries(T2S)) if (t !== si) out = out.split(t).join(si);
  return out;
}

const offline = !process.argv.includes('--fetch');
if (!offline) fetchMissing();

// ---------- 主流程 ----------
const results = new Array(64);
const missing = [];
const usedUrls = [];

for (const [no, pageName, name] of GUAS) {
  const f = join(CACHE, `${String(no).padStart(2, '0')}-${pageName}.wiki`);
  if (!existsSync(f) || readFileSync(f, 'utf8').length < 100) {
    missing.push(`${no} ${name} 缓存缺失（${f}）`);
    continue;
  }
  const wt = readFileSync(f, 'utf8');
  let parsed;
  try {
    parsed = parseWikitext(wt, pageName);
  } catch (e) {
    missing.push(`${no} ${name} 解析失败: ${e.message}`);
    continue;
  }
  const guaCi = toSimplified(parsed.guaCi);
  const yao = parsed.yao.map(toSimplified);
  if (!guaCi) missing.push(`${no} ${name} 卦辞为空`);
  if (yao.length !== 6) missing.push(`${no} ${name} 爻辞 ${yao.length} 条（应 6 条）: ${JSON.stringify(yao)}`);
  yao.forEach((s, k) => {
    if (!s || !/^(初[六九]|[九六][二三四五]|上[六九])[:：，、]/.test(s)) {
      missing.push(`${no} ${name} 第${k + 1}条爻辞异常: "${s}"`);
    }
  });
  results[no - 1] = { no, name, guaCi, yao };
  usedUrls.push(`https://zh.wikisource.org/wiki/${encodeURIComponent('周易/' + pageName)}`);
}

if (results.some((r) => !r) || missing.length) {
  console.error(`\n[FAIL] 校验未通过：成功 ${results.filter(Boolean).length}/64 卦`);
  missing.forEach((m) => console.error('  - ' + m));
  process.exit(1);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(results, null, 2), 'utf8'); // UTF-8 无 BOM
console.log(`\n[OK] 64 卦 × 6 爻 = 384 条，全部通过校验`);
console.log(`[OK] 已写入 ${OUT}`);
console.log(`\n数据来源 URL（共 64 个，示例）：`);
usedUrls.slice(0, 3).forEach((u) => console.log('  ' + u));
console.log('  …（其余 61 个同构：https://zh.wikisource.org/wiki/周易/<卦名>）');
