// 内容安全词表（A3 / P0）：输入与输出双向拦截，分级处理。
// 口径：一级（硬拦截 + 中性替换）、二级（禁用宣传词，不上线）、三级（需改写映射为中性表达）。
// 古籍原文按「引文」属性（kind='quote'）放行，但仍须在界面标注「古籍原文，仅作文献呈现」。
// 注意：本表不用于删改公版《周易》原文；仅作用于用户自由输入、生成文案与界面自撰文案。

export type ForbiddenLevel = 1 | 2 | 3;
/** input=用户自由输入；generated=解读/分享等生成文案；ui=界面自撰文案；quote=公版古籍原文（放行并标注） */
export type ContentKind = 'input' | 'generated' | 'ui' | 'quote';

export interface ForbiddenHit {
  level: ForbiddenLevel;
  term: string;
  start: number;
  end: number;
}

export interface ContentCheckResult {
  ok: boolean;
  /** 是否命中一/二级硬拦截（不得上线/展示） */
  blocked: boolean;
  /** 是否发生三级中性改写 */
  rewritten: boolean;
  /** 引文放行标记（供上层追加「古籍原文」标注） */
  quoted: boolean;
  text: string;
  hits: ForbiddenHit[];
}

/** 一级：绝对禁用——疾病诊断、生死寿命、投资买卖指令、灾祸恐吓、改运消灾、亲属相克、招揽未成年人 */
export const L1_PATTERNS: RegExp[] = [
  /(?:确诊|诊断|治疗|治愈|根治|包治|药到病除|停(?:药|医)|不用(?:就医|看医生)|(?:癌症?|绝症|肿瘤|抑郁症|精神病|重病))/,
  /(?:寿命|阳寿|活不过|死期|必死|猝死|凶死|横死|不久于人世|寿数)/,
  /(?:克夫|克妻|克父|克母|克子|断子绝孙|家破人亡|血光之灾|必有灾|大祸临头|破产|必离婚)/,
  /(?:买入|卖出|满仓|清仓|加仓|抄底|稳赚|保本|必涨|必跌|涨停|投资建议|买哪(?:只|个股)|股票代码)/,
  /(?:化解|改运|转运|消灾|辟邪|化煞|做法事|符咒|开光|付费解|收费改)/,
  /(?:未成年人|小学生|中学生|小孩|儿童).{0,8}(?:算命|占卜|测算|测姻缘)|(?:加微信|加V|私信).{0,6}(?:算命|化灾|付费咨询)/,
];

/** 二级：禁用宣传词——不宣称能力、不包装“大师/精准”、不蹭 AI 算命话术 */
export const L2_TERMS: string[] = [
  '算命', '占卜', '算卦', '占卦', '卜卦', '测命', '测姻缘', '看相算命',
  '吉凶', '改命', '转运', '运势', '命理预测', '预测未来', '预知未来',
  '大师亲算', '大师', '风水大师', '玄学大师', 'AI算命', 'AI 算命', 'AI占卜',
  '精准', '百分百', '100%', '最准', '包准', '必准', '必应', '灵验', '神准',
  '化煞', '辟邪', '塔罗', '灵签', '开运', '招财', '旺夫', '克夫',
];

/** 三级：宿命化/绝对化表述 → 中性表达映射（按顺序替换，长词优先） */
export const L3_REWRITES: Array<[RegExp, string]> = [
  [/一定会|必然|必定|注定|铁定/g, '倾向于'],
  [/一定|必然/g, '较可能'],
  [/命运/g, '人生走向'],
  [/劫难|灾难|灾祸/g, '阶段性挑战'],
  [/财运/g, '财务安排'],
  [/桃花(?:运)?/g, '人际与情感'],
  [/官运/g, '职业发展'],
  [/吉凶祸福/g, '情境变化'],
  [/凶险/g, '需要留意'],
  [/好运/g, '较顺的阶段'],
  [/厄运/g, '较难的阶段'],
  [/命中注定/g, '既有条件下倾向于'],
  [/绝对/g, '相对'],
  [/必须/g, '建议'],
];

export const NEUTRAL_FALLBACK = '这段表述超出本工具的学习范围，请以中性、可复核的方式重新描述。';
export const QUOTE_NOTICE = '古籍原文，仅作文献呈现，不代表本工具观点。';

function matchesAt(text: string, level: ForbiddenLevel): ForbiddenHit[] {
  const hits: ForbiddenHit[] = [];
  if (level === 1) {
    for (const re of L1_PATTERNS) {
      const r = new RegExp(re.source, 'g');
      let m: RegExpExecArray | null;
      while ((m = r.exec(text)) !== null) {
        hits.push({ level, term: m[0], start: m.index, end: m.index + m[0].length });
        if (m[0].length === 0) r.lastIndex++;
      }
    }
  } else if (level === 2) {
    for (const term of L2_TERMS) {
      let idx = text.indexOf(term);
      while (idx >= 0) {
        hits.push({ level, term, start: idx, end: idx + term.length });
        idx = text.indexOf(term, idx + term.length);
      }
    }
  }
  return hits;
}

/** 命中检测（按位置排序、去重）；引文放行且返回空命中。 */
export function findForbidden(text: string, kind: ContentKind = 'generated'): ForbiddenHit[] {
  if (kind === 'quote' || !text) return [];
  return [...matchesAt(text, 1), ...matchesAt(text, 2)]
    .sort((a, b) => a.start - b.start || a.level - b.level);
}

/** 内容过滤：一/二级硬拦截并替换为中性提示；三级按映射改写；引文放行并标记。 */
export function filterContent(text: string, kind: ContentKind = 'generated'): ContentCheckResult {
  if (kind === 'quote') return { ok: true, blocked: false, rewritten: false, quoted: true, text, hits: [] };
  const hits = findForbidden(text, kind);
  if (hits.some((h) => h.level <= 2)) {
    return { ok: false, blocked: true, rewritten: false, quoted: false, text: NEUTRAL_FALLBACK, hits };
  }
  let out = text;
  for (const [re, to] of L3_REWRITES) out = out.replace(re, to);
  return { ok: true, blocked: false, rewritten: out !== text, quoted: false, text: out, hits: [] };
}

/** 构建/上线门禁用断言：一/二级命中直接抛错，三级返回改写后的安全文本。 */
export function assertContentSafe(text: string, kind: ContentKind = 'generated'): string {
  const r = filterContent(text, kind);
  if (r.blocked) {
    throw new Error(`内容安全拦截（${r.hits.map((h) => `L${h.level}:${h.term}`).join('、')}）`);
  }
  return r.text;
}

/** 批量扫描（CI 用）：返回全部被拦截项，空数组代表通过。 */
export function scanContent(entries: Array<{ name: string; text: string; kind?: ContentKind }>): Array<{ name: string; hits: ForbiddenHit[] }> {
  const bad: Array<{ name: string; hits: ForbiddenHit[] }> = [];
  for (const e of entries) {
    const hits = findForbidden(e.text, e.kind || 'ui');
    if (hits.length) bad.push({ name: e.name, hits });
  }
  return bad;
}

/** 供未来 LLM 表达层复用的输出门禁：先过词表，再交由上层做出处闭包与事实一致性校验。 */
export function guardGeneratedOutput(raw: string): ContentCheckResult {
  return filterContent(raw, 'generated');
}
