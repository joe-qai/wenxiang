// 岁序观察（v0.6.0）· 历法常量与对外文案
// - 常量：十天干 / 十二地支 / 生肖 / 六十纳音 / 干支五行 / 月建名 / 二十四节气名 / 十二节与六合表
// - 文案：岁序观察四屏的全部对外文字（集中在此，便于内容安全扫描与单测逐条核对）
// - 口径：只做历法换算与时间归档；不评断好坏、不作预测、不给建议（见 SUI_DISCLAIMER / SUI_INTRO_NOTE）
// 换算规则见 src/engine/sui.ts；节气表见 src/data/solar-terms.json（由 scripts/gen-solar-terms.mjs 生成）

export const GAN = '甲乙丙丁戊己庚辛壬癸';
export const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const SX = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'] as const;

/** 六十甲子纳音（每两个干支共用一个纳音；索引 = floor(甲子序 / 2)） */
export const NAYIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水',
] as const;

/** 天干五行（甲乙木、丙丁火、戊己土、庚辛金、壬癸水） */
export const GAN_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'] as const;
/** 地支五行（子水、丑土、寅木、卯木、辰土、巳火、午火、未土、申金、酉金、戌土、亥水） */
export const ZHI_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'] as const;

/** 月建所在月份的传统叫法（索引 = 月建地支序：子=0 冬月、丑=1 腊月、寅=2 正月 …） */
export const ZHI_MONTH = ['冬月', '腊月', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月'] as const;

/** 二十四节气（顺序固定：小寒起，与 solar-terms.json 每 4 个字符一个节气一一对应） */
export const TERM_NAMES = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至',
] as const;
export type TermName = (typeof TERM_NAMES)[number];

/** 十二「节」（换月建的节点）→ 月建地支序（子=0 … 亥=11）；其余十二个为「中气」 */
export const JIE: Record<string, number> = {
  立春: 2, 惊蛰: 3, 清明: 4, 立夏: 5, 芒种: 6, 小暑: 7,
  立秋: 8, 白露: 9, 寒露: 10, 立冬: 11, 大雪: 0, 小寒: 1,
};

/** 地支六合（子丑、寅亥、卯戌、辰酉、巳申、午未）：地支序 → 相合地支序 */
export const LIUHE: Record<number, number> = { 0: 1, 1: 0, 2: 11, 3: 10, 4: 9, 5: 8, 6: 7, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2 };

/** 岁序支持的公历年份范围（与节气表 solar-terms.json 一致） */
export const SUI_YEAR_MIN = 1900;
export const SUI_YEAR_MAX = 2100;

/** 出生年与今年关系的 4 种说法（传统历法里的说法，只作文化了解，不代表好坏） */
export type BirthRel = '本命年' | '冲太岁' | '六合' | '无特殊关系';

export const SUI_INTRO_NOTE =
  '岁序只讲历法与时间常识：只做日期的历法换算，不评断好坏、不作预测、不给建议，也不含任何付费服务。请以传统文化学习与自我复盘的心态使用。';
export const SUI_NOW_DISCLAIMER = '岁序内容为传统历法与节气常识整理，仅供传统文化学习与自我复盘参考，不构成任何预测或建议。';
export const SUI_TERMS_DISCLAIMER = '节气日期为历法常识整理，仅作传统文化学习参考。';
export const SUI_REVIEW_DISCLAIMER = '年度复盘只作个人时间记录与回看，不评断这一年好坏，也不构成任何建议。';
export const SUI_BIRTH_HINT =
  '只在本次页面计算，不保存、不上传。1–2 月出生的人，年柱要看过立春之后才算；「本命年 / 冲 / 合」只是传统历法里的说法，只作文化了解，不代表好坏。';
export const SUI_BIRTH_INVALID = '请输入 1900–2100 之间的四位年份。';
export const SUI_REVIEW_NOTE = '年度归档只读取本机记录，不上传、不参与任何统计；换设备或清除浏览器数据后会消失。';

/** 岁序四屏的零散固定文案（说明页 / 节气页 / 年度复盘页） */
export const SUI_TEXT = {
  kicker: '其三 · 观时',
  introTitle: '岁序观察',
  introSub: '以干支与节气读时间：看看今天处在这一年的什么位置。',
  introFacts: [
    { b: '60 甲子', s: '天干地支' },
    { b: '24 节气', s: '立春换岁' },
    { b: '按年归档', s: '你的记录' },
  ],
  introStepsTitle: '你会经历',
  introSteps: [
    { t: '看今日', d: '今日的干支、节气与所处的月建，一次看明白。' },
    { t: '看今年', d: '今年的干支、生肖与纳音五行，只讲传统历法里的说法与出处。' },
    { t: '归记录', d: '把你在问象记下的卦象与面相记录，按年归成一条时间轴。' },
  ],
  introCta: '查看今日岁序',
  nowTitle: '今日岁序',
  nowSub: '以立春换岁、节气换月：今天的年、月、日干支与所处的节气。',
  nowYearPara2: '传统历法中，十干与十二支相配成六十甲子，用来纪年、纪月、纪日——「岁序」说的就是这套时间刻度。本页只把时间翻译成干支，不评断好坏。',
  birthTitle: '你的出生年',
  birthLabel: '公历出生年份（可选）',
  birthPlaceholder: '例如 1990',
  recordsTitle: '今年的记录',
  reviewBtn: '打开年度复盘',
  termsTitle: '二十四节气',
  termsHowTitle: '怎么读这张表',
  termsHow1: '节气按太阳在黄道上的位置划分，每 15° 一个；每月有一个「节」与一个「中气」。传统历法里，月建随「节」更替（立春后为寅月、大雪后为子月），干支纪年也在立春换岁。',
  termsHow2: '表中日期为东八区当地日期，只到「日」不到「时」；换月、换岁的时刻以具体交节时间为准。',
  termsBack: '回今日岁序',
  termsLegend: { past: '已过', now: '当前节气', future: '将到' },
  reviewTitle: '年度复盘',
  reviewSub: '把你在问象记下的卦象与面相记录，按年归成一条时间轴。',
  reviewThisYear: '今年',
  reviewStatUnit: ['条记录', '卦象', '面相'],
  reviewEmptyTitle: '这一年还没有记录',
  reviewEmptyText: '从一次面相观察或一卦开始，它们会自动归到对应的年份里。',
  reviewEmptyCta: '回首页开始',
  recordsViewTitle: '记录回看',
} as const;
