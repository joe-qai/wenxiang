// 节气表（src/data/solar-terms.json）结构校验：1900–2100 共 201 年 × 24 节气，东八区日历日。
// 生成脚本：scripts/gen-solar-terms.mjs（astronomy-engine 求太阳视黄经 15° 整数倍时刻）。
import { describe, expect, it } from 'vitest';
import TABLE from '../data/solar-terms.json';
import { TERM_NAMES, SUI_YEAR_MIN, SUI_YEAR_MAX } from '../data/sui';
import { termList } from '../engine/sui';

const table = TABLE as Record<string, string>;
const YEAR_KEYS = Object.keys(table).map(Number).sort((a, b) => a - b);
const mdOf = (year: number, i: number) => table[String(year)].slice(i * 4, i * 4 + 4);

describe('节气表 · 结构', () => {
  it('覆盖 1900–2100 连续 201 年，无缺年多键', () => {
    expect(YEAR_KEYS.length).toBe(SUI_YEAR_MAX - SUI_YEAR_MIN + 1);
    expect(YEAR_KEYS[0]).toBe(SUI_YEAR_MIN);
    expect(YEAR_KEYS[YEAR_KEYS.length - 1]).toBe(SUI_YEAR_MAX);
    for (let y = SUI_YEAR_MIN; y <= SUI_YEAR_MAX; y++) expect(table[String(y)]).toBeTruthy();
  });

  it('每年 96 字符 = 24 节气 × 4 位 MMDD，且仅含数字', () => {
    for (let y = SUI_YEAR_MIN; y <= SUI_YEAR_MAX; y++) {
      const row = table[String(y)];
      expect(row).toMatch(/^\d{96}$/);
    }
  });

  it('每条 MMDD 都是合法日期，且同年内严格递增', () => {
    for (let y = SUI_YEAR_MIN; y <= SUI_YEAR_MAX; y++) {
      let prev = 0;
      for (let i = 0; i < TERM_NAMES.length; i++) {
        const md = mdOf(y, i);
        const m = Number(md.slice(0, 2)), d = Number(md.slice(2, 4));
        expect(m).toBeGreaterThanOrEqual(1);
        expect(m).toBeLessThanOrEqual(12);
        const dim = new Date(y, m, 0).getDate(); // 该月天数（含 2 月闰年）
        expect(d).toBeGreaterThanOrEqual(1);
        expect(d).toBeLessThanOrEqual(dim);
        const key = m * 100 + d;
        expect(key).toBeGreaterThan(prev);
        prev = key;
      }
    }
  });

  it('termList 每年返回 24 条且日期与表一致；表外年份返回空数组', () => {
    const list = termList(2026);
    expect(list).toHaveLength(24);
    expect(list[0].name).toBe('小寒');
    expect(list[23].name).toBe('冬至');
    expect(list[2].date.getMonth()).toBe(1);
    expect(list[2].date.getDate()).toBe(4);
    expect(termList(1899)).toEqual([]);
    expect(termList(2101)).toEqual([]);
    expect(termList(Number.NaN)).toEqual([]);
  });

  it('相邻两年首尾间隔合理（冬至 → 次年小寒 13–17 天）', () => {
    for (let y = SUI_YEAR_MIN; y < SUI_YEAR_MAX; y++) {
      const a = termList(y)[23].date;
      const b = termList(y + 1)[0].date;
      const gap = Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
      expect(gap).toBeGreaterThanOrEqual(13);
      expect(gap).toBeLessThanOrEqual(17);
    }
  });
});

describe('节气表 · 抽查向量（与天文台年历公告一致）', () => {
  const pick = (year: number, name: string) => {
    const t = termList(year).find((x) => x.name === name)!;
    return `${String(t.date.getMonth() + 1).padStart(2, '0')}-${String(t.date.getDate()).padStart(2, '0')}`;
  };

  it('2026 年 24 节气全表', () => {
    const expected = [
      '01-05', '01-20', '02-04', '02-18', '03-05', '03-20', '04-05', '04-20',
      '05-05', '05-21', '06-05', '06-21', '07-07', '07-23', '08-07', '08-23',
      '09-07', '09-23', '10-08', '10-23', '11-07', '11-22', '12-07', '12-22',
    ];
    expect(TERM_NAMES.map((n) => pick(2026, n))).toEqual(expected);
  });

  it('2027 年', () => {
    expect(pick(2027, '立春')).toBe('02-04');
    expect(pick(2027, '雨水')).toBe('02-19');
    expect(pick(2027, '惊蛰')).toBe('03-06');
    expect(pick(2027, '立夏')).toBe('05-06');
    expect(pick(2027, '夏至')).toBe('06-21');
    expect(pick(2027, '立秋')).toBe('08-08');
    expect(pick(2027, '冬至')).toBe('12-22');
  });

  it('跨年抽查：1900 / 2000 / 2014 / 2008 / 2050 / 2100', () => {
    expect(pick(1900, '立春')).toBe('02-04');
    expect(pick(2000, '立春')).toBe('02-04');
    expect(pick(2000, '冬至')).toBe('12-21');
    expect(pick(2014, '惊蛰')).toBe('03-06'); // 2014-03-06 00:02 CST（低精度算法曾算成 03-05）
    expect(pick(2008, '小满')).toBe('05-21'); // 2008-05-21 00:00 CST
    expect(pick(2016, '小暑')).toBe('07-07'); // 2016-07-07 00:03 CST
    expect(pick(2050, '立春')).toBe('02-03');
    expect(pick(2099, '冬至')).toBe('12-21');
    expect(pick(2100, '立春')).toBe('02-04');
  });

  it('每个节气的 201 年日期跨度与当前表一致（防止生成算法漂移）', () => {
    // [最早 MMDD, 最晚 MMDD]，取自 1900–2100 当前表；若换更高精度历表导致日期变化，需同步更新本表
    const span: Record<string, [number, number]> = {
      小寒: [104, 107], 大寒: [119, 121], 立春: [203, 205], 雨水: [218, 220],
      惊蛰: [304, 307], 春分: [319, 322], 清明: [404, 406], 谷雨: [419, 421],
      立夏: [504, 507], 小满: [520, 522], 芒种: [604, 607], 夏至: [620, 622],
      小暑: [706, 708], 大暑: [722, 724], 立秋: [806, 809], 处暑: [822, 824],
      白露: [906, 909], 秋分: [922, 924], 寒露: [1007, 1009], 霜降: [1022, 1024],
      立冬: [1106, 1108], 小雪: [1121, 1123], 大雪: [1206, 1208], 冬至: [1221, 1223],
    };
    TERM_NAMES.forEach((name, i) => {
      let lo = 9999, hi = 0;
      for (let y = SUI_YEAR_MIN; y <= SUI_YEAR_MAX; y++) {
        const md = Number(mdOf(y, i));
        lo = Math.min(lo, md);
        hi = Math.max(hi, md);
      }
      expect([lo, hi]).toEqual(span[name]);
    });
  });
});
