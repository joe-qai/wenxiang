// 岁序引擎单测：干支 / 纳音 / 五行生肖 / 立春换岁 / 十二节换月建（五虎遁）/ 日柱锚点 / 节气 / 出生年关系。
// 向量同时固化在交互稿（design/src/core.js）里，改动规则须双侧同步。
import { describe, expect, it } from 'vitest';
import {
  SUI_ENGINE_VERSION,
  SUI_SOURCE_ID,
  beijingToday,
  birthSui,
  gzOfIndex,
  suiDay,
  suiMonth,
  suiTermNow,
  suiYear,
  termDate,
  termList,
  yearGZ,
} from '../engine/sui';
import { GAN, ZHI, SX, NAYIN, GAN_WX, ZHI_WX, JIE, LIUHE, SUI_YEAR_MIN, SUI_YEAR_MAX } from '../data/sui';

/** 构造本地日历日中午 12 点的 Date（避开夏令时边界；日柱/月建只看日历日） */
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0);

describe('岁序 · 常量表', () => {
  it('十天干 / 十二地支 / 生肖 / 纳音 / 五行表长度与首尾', () => {
    expect(GAN).toHaveLength(10);
    expect(GAN[0]).toBe('甲');
    expect(GAN[9]).toBe('癸');
    expect(ZHI).toHaveLength(12);
    expect(ZHI[0]).toBe('子');
    expect(ZHI[11]).toBe('亥');
    expect(SX).toHaveLength(12);
    expect(SX[0]).toBe('鼠');
    expect(SX[6]).toBe('马');
    expect(NAYIN).toHaveLength(30);
    expect(NAYIN[0]).toBe('海中金');
    expect(NAYIN[29]).toBe('大海水');
    expect(GAN_WX).toHaveLength(10);
    expect(ZHI_WX).toHaveLength(12);
  });

  it('十二「节」各对应一个不同的月建地支（0–11 全覆盖）', () => {
    expect(Object.keys(JIE)).toHaveLength(12);
    expect(new Set(Object.values(JIE)).size).toBe(12);
    expect(JIE['立春']).toBe(2);
    expect(JIE['惊蛰']).toBe(3);
    expect(JIE['大雪']).toBe(0);
    expect(JIE['小寒']).toBe(1);
  });

  it('六合为两两配对：子丑、寅亥、卯戌、辰酉、巳申、午未', () => {
    expect(LIUHE[0]).toBe(1);
    expect(LIUHE[1]).toBe(0);
    expect(LIUHE[2]).toBe(11);
    expect(LIUHE[6]).toBe(7);
    for (let i = 0; i < 12; i++) expect(LIUHE[LIUHE[i]]).toBe(i);
  });

  it('引擎版本与来源 id 已登记', () => {
    expect(SUI_ENGINE_VERSION).toBe('1.0.0');
    expect(SUI_SOURCE_ID).toBe('wenxiang.sui.engine.v1');
  });
});

describe('岁序 · 六十甲子与属性', () => {
  it('甲子序 0 = 甲子，59 = 癸亥，回环取模', () => {
    expect(gzOfIndex(0).gz).toBe('甲子');
    expect(gzOfIndex(59).gz).toBe('癸亥');
    expect(gzOfIndex(60).gz).toBe('甲子');
    expect(gzOfIndex(-1).gz).toBe('癸亥');
    expect(gzOfIndex(60).idx).toBe(0);
  });

  it('甲戌（序 10）：纳音山头火、天干甲属木、地支戌属土', () => {
    const g = gzOfIndex(10);
    expect(g.gz).toBe('甲戌');
    expect(g.nayin).toBe('山头火');
    expect(g.ganWx).toBe('木');
    expect(g.zhiWx).toBe('土');
  });

  it('年干支：1900 庚子 / 1984 甲子 / 2024 甲辰 / 2026 丙午 / 2027 丁未 / 2100 庚申', () => {
    expect(yearGZ(1900).gz).toBe('庚子');
    expect(yearGZ(1984).gz).toBe('甲子');
    expect(yearGZ(2024).gz).toBe('甲辰');
    const y2026 = yearGZ(2026);
    expect(y2026.gz).toBe('丙午');
    expect(y2026.sx).toBe('马');
    expect(y2026.nayin).toBe('天河水');
    expect(y2026.ganWx).toBe('火');
    expect(y2026.zhiWx).toBe('火');
    expect(yearGZ(2027).gz).toBe('丁未');
    expect(yearGZ(2100).gz).toBe('庚申');
  });
});

describe('岁序 · 立春换岁', () => {
  it('2026-02-03 仍属乙巳（岁年 2025），2026-02-04 立春起为丙午（岁年 2026）', () => {
    const a = suiYear(D(2026, 2, 3));
    expect(a.gz).toBe('乙巳');
    expect(a.year).toBe(2025);
    expect(a.next.gz).toBe('丙午');
    const b = suiYear(D(2026, 2, 4));
    expect(b.gz).toBe('丙午');
    expect(b.year).toBe(2026);
    expect(b.next.gz).toBe('丁未');
  });

  it('跨年边界：2026-01-01 与 2025-12-31 均属乙巳岁（2025）', () => {
    expect(suiYear(D(2026, 1, 1))).toMatchObject({ gz: '乙巳', year: 2025 });
    expect(suiYear(D(2025, 12, 31))).toMatchObject({ gz: '乙巳', year: 2025 });
  });

  it('立春前一日 23:59 仍属上一年（按日历日判定）', () => {
    expect(suiYear(new Date(2026, 1, 3, 23, 59)).gz).toBe('乙巳');
    expect(suiYear(new Date(2026, 1, 4, 0, 0)).gz).toBe('丙午');
  });
});

describe('岁序 · 十二节换月建（五虎遁）', () => {
  const m = (y: number, mo: number, d: number) => suiMonth(D(y, mo, d));

  it('2026 年逐节边界：大雪→子月、小寒→丑月、立春→寅月、惊蛰→卯月、芒种→午月、立冬→亥月', () => {
    expect(m(2026, 1, 4)).toMatchObject({ gz: '戊子', monthName: '冬月', jie: '大雪' });
    expect(m(2026, 1, 5)).toMatchObject({ gz: '己丑', monthName: '腊月', jie: '小寒' });
    expect(m(2026, 2, 3)).toMatchObject({ gz: '己丑', monthName: '腊月', jie: '小寒' });
    expect(m(2026, 2, 4)).toMatchObject({ gz: '庚寅', monthName: '正月', jie: '立春' });
    expect(m(2026, 3, 4)).toMatchObject({ gz: '庚寅', monthName: '正月', jie: '立春' });
    expect(m(2026, 3, 5)).toMatchObject({ gz: '辛卯', monthName: '二月', jie: '惊蛰' });
    expect(m(2026, 6, 5)).toMatchObject({ gz: '甲午', monthName: '五月', jie: '芒种' });
    expect(m(2026, 12, 6)).toMatchObject({ gz: '己亥', monthName: '十月', jie: '立冬' });
    expect(m(2026, 12, 7)).toMatchObject({ gz: '庚子', monthName: '冬月', jie: '大雪' });
    expect(m(2026, 12, 27)).toMatchObject({ gz: '庚子', monthName: '冬月', jie: '大雪' });
  });

  it('五虎遁：甲己之年丙作首（2024 甲辰 寅月 = 丙寅）', () => {
    expect(m(2024, 2, 10)).toMatchObject({ gz: '丙寅', monthName: '正月' });
    expect(m(2024, 3, 10)).toMatchObject({ gz: '丁卯', monthName: '二月' });
  });

  it('1 月初仍属上一年大雪起的子月，月干用上一年的年干', () => {
    expect(m(2027, 1, 3)).toMatchObject({ gz: '庚子', monthName: '冬月', jie: '大雪' });
  });
});

describe('岁序 · 日柱（锚点 2000-01-01 戊午）', () => {
  it('锚点与相邻日', () => {
    expect(suiDay(D(2000, 1, 1)).gz).toBe('戊午');
    expect(suiDay(D(2000, 1, 2)).gz).toBe('己未');
  });

  it('已知日期向量', () => {
    expect(suiDay(D(1949, 10, 1)).gz).toBe('甲子');
    expect(suiDay(D(1984, 2, 2)).gz).toBe('丙寅');
    expect(suiDay(D(2026, 1, 1)).gz).toBe('乙亥');
    expect(suiDay(D(2026, 12, 27)).gz).toBe('乙亥');
    expect(suiDay(D(2027, 1, 1)).gz).toBe('庚辰');
  });

  it('相隔 60 日同柱、相隔 360 日同柱，跨闰年 2 月 29 日连续', () => {
    const base = D(2026, 12, 27).getTime();
    const p = (n: number) => { const d = new Date(base + n * 86400000); return suiDay(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)).gz; };
    expect(p(60)).toBe('乙亥');
    expect(p(-360)).toBe('乙亥');
    expect((suiDay(D(2024, 2, 28)).idx + 1) % 60).toBe(suiDay(D(2024, 2, 29)).idx);
    expect((suiDay(D(2024, 2, 29)).idx + 1) % 60).toBe(suiDay(D(2024, 3, 1)).idx);
  });
});

describe('岁序 · 节气与当前节点', () => {
  it('termDate 命中/未命中', () => {
    expect(termDate(2026, '立春')).toEqual(new Date(2026, 1, 4));
    expect(termDate(2026, '冬至')).toEqual(new Date(2026, 11, 22));
    expect(termDate(1800, '立春')).toBeNull();
  });

  it('2026-12-27：当前冬至、下一小寒、还有 9 天', () => {
    const t = suiTermNow(D(2026, 12, 27))!;
    expect(t.cur.name).toBe('冬至');
    expect(t.next.name).toBe('小寒');
    expect(t.days).toBe(9);
  });

  it('节气当日：距下一节气为 0 时切到下一节气（2027-02-04 立春 → 距雨水 15 天）', () => {
    const t = suiTermNow(D(2027, 2, 4))!;
    expect(t.cur.name).toBe('立春');
    expect(t.next.name).toBe('雨水');
    expect(t.days).toBe(15);
  });

  it('跨年：2027-01-01 当前冬至（2026）、下一小寒（2027-01-05，4 天）', () => {
    const t = suiTermNow(D(2027, 1, 1))!;
    expect(t.cur.name).toBe('冬至');
    expect(t.cur.date.getFullYear()).toBe(2026);
    expect(t.next.name).toBe('小寒');
    expect(t.days).toBe(4);
  });

  it('表外年份返回 null（不崩溃）', () => {
    expect(suiTermNow(D(1899, 6, 1))).toBeNull();
    expect(suiTermNow(D(2101, 6, 1))).toBeNull();
  });
});

describe('岁序 · 出生年与今年的关系', () => {
  const cur2026 = suiYear(D(2026, 12, 27)); // 丙午年

  it('同支 = 本命年（1990 庚午、2002 壬午、1978 戊午）', () => {
    for (const y of [1990, 2002, 1978]) {
      const r = birthSui(y, cur2026)!;
      expect(r.rel).toBe('本命年');
      expect(r.zhi).toBe('午');
      expect(r.text).toContain('值太岁');
    }
    expect(birthSui(1990, cur2026)).toMatchObject({ year: 1990, gz: '庚午', sx: '马', rel: '本命年' });
  });

  it('差六位 = 冲太岁（1984 甲子）', () => {
    const r = birthSui(1984, cur2026)!;
    expect(r.rel).toBe('冲太岁');
    expect(r.gz).toBe('甲子');
    expect(r.text).toContain('相差六位');
  });

  it('六合 = 1991 辛未（午未合）', () => {
    const r = birthSui(1991, cur2026)!;
    expect(r.rel).toBe('六合');
    expect(r.gz).toBe('辛未');
  });

  it('其余 = 无特殊关系（1985 乙丑）', () => {
    expect(birthSui(1985, cur2026)!.rel).toBe('无特殊关系');
  });

  it('范围 1900–2100：越界返回 null', () => {
    expect(SUI_YEAR_MIN).toBe(1900);
    expect(SUI_YEAR_MAX).toBe(2100);
    expect(birthSui(1899, cur2026)).toBeNull();
    expect(birthSui(2101, cur2026)).toBeNull();
    expect(birthSui(1990.5, cur2026)).toBeNull();
    expect(birthSui(1900, cur2026)!.gz).toBe('庚子');
    expect(birthSui(2100, cur2026)!.gz).toBe('庚申');
  });
});

describe('岁序 · 今日（东八区）', () => {
  it('北京时间跨日：UTC 16:30 已是北京次日', () => {
    const utc = new Date(Date.UTC(2026, 11, 26, 16, 30)); // 北京 2026-12-27 00:30
    const t = beijingToday(utc);
    expect([t.getFullYear(), t.getMonth() + 1, t.getDate()]).toEqual([2026, 12, 27]);
  });

  it('UTC 15:59 仍是北京当日', () => {
    const utc = new Date(Date.UTC(2026, 11, 26, 15, 59)); // 北京 2026-12-26 23:59
    const t = beijingToday(utc);
    expect([t.getFullYear(), t.getMonth() + 1, t.getDate()]).toEqual([2026, 12, 26]);
  });
});
