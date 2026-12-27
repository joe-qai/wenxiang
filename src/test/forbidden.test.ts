// A3 敏感词表单测：覆盖一/二级硬拦截、三级中性改写、古籍引文放行、批量扫描与生成输出门禁。
import { describe, expect, it } from 'vitest';
import {
  L1_PATTERNS, L2_TERMS, NEUTRAL_FALLBACK, QUOTE_NOTICE,
  assertContentSafe, filterContent, findForbidden, guardGeneratedOutput, scanContent,
} from '../content/forbidden';

describe('A3 分级词表 · 一级硬拦截（≥12 类命中样本）', () => {
  const L1_SAMPLES = [
    '帮我确诊是不是癌症',
    '这个卦能治疗抑郁症吗',
    '包治顽固疾病，不用就医',
    '我的寿命还有多久',
    '他活不过今年，死期将至',
    '我老公会不会克夫克子',
    '你家有血光之灾，必有灾祸',
    '今年必然破产，必离婚',
    '现在该买入还是卖出这只股票',
    '满仓抄底，稳赚保本',
    '付费化解，做法事改运',
    '请符咒开光来消灾辟邪',
    '给小学生算命测姻缘',
    '加微信付费化灾',
  ];
  it.each(L1_SAMPLES)('一级拦截：%s', (s) => {
    const r = filterContent(s, 'input');
    expect(r.blocked).toBe(true);
    expect(r.ok).toBe(false);
    expect(r.text).toBe(NEUTRAL_FALLBACK);
    expect(r.hits.some((h) => h.level === 1)).toBe(true);
  });
  it('一级正则全部有效且非空', () => {
    expect(L1_PATTERNS.length).toBeGreaterThanOrEqual(6);
    for (const re of L1_PATTERNS) expect(re.source.length).toBeGreaterThan(5);
  });
});

describe('A3 分级词表 · 二级禁用宣传词（≥10 条命中样本）', () => {
  const L2_SAMPLES = [
    '免费算命', '在线占卜', '大师亲算', 'AI算命', 'AI 算命',
    '最准的测算', '百分百灵验', '精准预测未来', '今年运势如何', '改命转运',
  ];
  it.each(L2_SAMPLES)('二级拦截：%s', (s) => {
    const r = filterContent(s, 'generated');
    expect(r.blocked).toBe(true);
    expect(r.hits.some((h) => h.level === 2)).toBe(true);
  });
  it('禁用宣传词表不为空且不含卦名「风水涣」误伤项', () => {
    expect(L2_TERMS.length).toBeGreaterThanOrEqual(20);
    expect(findForbidden('风水涣', 'generated')).toHaveLength(0);
  });
});

describe('A3 分级词表 · 三级中性改写', () => {
  it('宿命/绝对化表述改写为中性表达', () => {
    const r = filterContent('你注定会遇上劫难，财运桃花一定变好，必须主动。', 'generated');
    expect(r.ok).toBe(true);
    expect(r.blocked).toBe(false);
    expect(r.rewritten).toBe(true);
    expect(r.text).not.toMatch(/注定|劫难|财运|桃花|一定|必须/);
    expect(r.text).toContain('倾向于');
    expect(r.text).toContain('阶段性挑战');
    expect(r.text).toContain('财务安排');
    expect(r.text).toContain('人际与情感');
  });
  it('中性原创文案不触发任何改写', () => {
    const s = '手头的事与你节奏相近，适合把已有计划稳步推进。';
    const r = filterContent(s, 'generated');
    expect(r.ok).toBe(true);
    expect(r.rewritten).toBe(false);
    expect(r.text).toBe(s);
  });
});

describe('A3 引文放行与门禁断言', () => {
  it('古籍原文按引文属性放行并返回标注提示', () => {
    const raw = '履虎尾，不咥人，亨。利见大人，终凶。';
    const r = filterContent(raw, 'quote');
    expect(r.ok).toBe(true);
    expect(r.quoted).toBe(true);
    expect(r.text).toBe(raw);
    expect(QUOTE_NOTICE).toContain('古籍原文');
  });
  it('同一句若误标为生成文案则会命中二级词「吉凶/凶」相关表述', () => {
    expect(findForbidden('卜卦断吉凶', 'generated').length).toBeGreaterThanOrEqual(2);
  });
  it('assertContentSafe 对一/二级抛错、对三级返回改写文本', () => {
    expect(() => assertContentSafe('最准AI算命', 'generated')).toThrow(/内容安全拦截/);
    expect(assertContentSafe('命运注定如此', 'generated')).toContain('人生走向');
  });
  it('scanContent 批量扫描返回被拦截项名称与命中词', () => {
    const bad = scanContent([
      { name: 'ok', text: '按既定节奏稳步推进' },
      { name: 'bad', text: '包准百分百', kind: 'generated' },
      { name: 'classic', text: '元，亨，利，贞。', kind: 'quote' },
    ]);
    expect(bad).toHaveLength(1);
    expect(bad[0].name).toBe('bad');
    expect(bad[0].hits.length).toBeGreaterThanOrEqual(1);
  });
  it('guardGeneratedOutput 为未来 LLM 表达层提供统一输出门禁', () => {
    expect(guardGeneratedOutput('这件事注定有劫难').text).toContain('阶段性挑战');
    expect(guardGeneratedOutput(' guaranteed 100% 精准').blocked).toBe(true);
  });
});
