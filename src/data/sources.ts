// 来源登记表（source registry）：全站每一类文本/规则的出处、性质与引用 id 的唯一登记处。
// - 古籍原文（zhouyi.yao）：公版《周易》卦辞与爻辞，来自维基文库，逐字保留（仅做繁转简与维基标记清理）。
// - 原创内容（wenxiang.*）：问象自行编写的题目、规则、断语与建议，均为中性描述，不是古籍原文，也不宣称准确率。
// 引用闭包校验脚本：scripts/check-sources.mjs（数据文件中的每个 sourceId 都必须能在本表找到）。
export interface SourceEntry {
  id: string;
  title: string;
  kind: '古籍原文' | '原创内容' | '算法规则';
  license: string;
  origin: string;
  url?: string;
  note: string;
}

export const SOURCES = {
  yao: {
    id: 'zhouyi.yao',
    title: '《周易》卦辞与爻辞（通行本）',
    kind: '古籍原文',
    license: '公版（作者逝世逾两千年）',
    origin: '维基文库 · 朱熹《周易本义》系统通行本',
    url: 'https://zh.wikisource.org/wiki/周易',
    note: '64 卦卦辞 + 384 条爻辞（每卦 6 爻）。仅做繁转简、清理维基标记与剥离“用九/用六”尾缀，不增删原文。',
  },
  advice: {
    id: 'wenxiang.advice.v1',
    title: '问象断语库（原创 · 中性）',
    kind: '原创内容',
    license: '原创，随本站代码一同发布',
    origin: '问象编辑部',
    note: '64 卦 × 5 体用关系 × 6 类问事 = 1920 条。由「卦专属主题句 + 体用×话题中性句 + 体用动作建议」组成；不是古籍原文，不预测吉凶，不宣称准确率。',
  },
  face: {
    id: 'wenxiang.face.v1',
    title: '面相观察题目与规则条目（原创白话转述）',
    kind: '原创内容',
    license: '原创，随本站代码一同发布',
    origin: '问象编辑部',
    note: '15 道自述式题目 + 10 条规则条目（F-01–F-10）+ 1 条兜底（F-GEN）。条目内容为传统相学文献的白话转述与学习提示，出处栏标注所参照的文献篇章。',
  },
  engine: {
    id: 'wenxiang.engine.v1',
    title: '梅花易数推演规则（确定性算法）',
    kind: '算法规则',
    license: '原创实现',
    origin: '问象推演规则 engine/meihua.ts',
    note: '先天八卦数 1–8、余 0 取 8 / 6；时间起卦取农历年月日时数，报数 / 数字起卦取两数；本卦 → 互卦 → 变卦，体用按动爻所在上下卦划分；每一步在 trace 中可复核。',
  },
  sui: {
    id: 'wenxiang.sui.v1',
    title: '岁序观察：干支与节气常识（原创整理）',
    kind: '原创内容',
    license: '原创，随本站代码一同发布',
    origin: '问象编辑部',
    note: '干支纪年 / 纪月 / 纪日、生肖、纳音与二十四节气的通俗整理；只讲历法常识与时间记录方法，不评断好坏，不宣称准确率。',
  },
  suiEngine: {
    id: 'wenxiang.sui.engine.v1',
    title: '岁序换算规则（确定性算法）',
    kind: '算法规则',
    license: '原创实现',
    origin: '问象岁序规则 engine/sui.ts',
    note: '日干支以 2000-01-01 戊午为锚点按日历日推算；年干支以立春换岁；月建按十二节令（五虎遁定月干）；节气日期取自内置 1900–2100 节气表（东八区，按日）。',
  },
} as const satisfies Record<string, SourceEntry>;

export type SourceKey = keyof typeof SOURCES;
export const SOURCE_LIST: SourceEntry[] = Object.values(SOURCES);
export const SOURCE_IDS: string[] = SOURCE_LIST.map((s) => s.id);
