// A4 引擎测试向量（42 条，30–50 区间）：口径见 docs/engine-spec.md。
// 每条向量独立断言本卦/互卦/变卦/动爻/体用关系；覆盖余数 0、子时换日、时辰交界、跨年、闰月与极值。
import { describe, expect, it } from 'vitest';
import {
  ENGINE_VERSION, castByHexNo, castByNumbers, castByTime, hexByLines, num6, num8, tiYongOf,
} from '../engine/meihua';

interface Vec {
  id: string;
  label: string;
  benNo: number;
  ben: string;
  hu: string;
  bian: string;
  moving: number;
  ti: string;
  yong: string;
  rel: string;
}

const NUM8_VEC: Array<[string, number, number]> = [
  ['V-01', 0, 8], ['V-02', 8, 8], ['V-03', 16, 8], ['V-04', 9, 1],
];
const NUM6_VEC: Array<[string, number, number]> = [
  ['V-01', 0, 6], ['V-02', 6, 6], ['V-03', 12, 6], ['V-04', 7, 1],
];

const TIME_VEC: Array<Vec & { dt: [number, number, number, number, number]; lunar?: string }> = [
  { id: 'V-05', label: '黄金样本 2026-12-26 22:49 亥时', dt: [2026, 11, 26, 22, 49], benNo: 16, ben: '雷地豫', hu: '水山蹇', bian: '火地晋', moving: 6, ti: '坤土', yong: '震木', rel: '用克体' },
  { id: 'V-06', label: '23:00 子时换时支（农历日未变）', dt: [2026, 11, 26, 23, 0], benNo: 32, ben: '雷风恒', hu: '泽天夬', bian: '雷天大壮', moving: 1, ti: '震木', yong: '巽木', rel: '比和' },
  { id: 'V-07', label: '00:00 子时换农历日', dt: [2026, 11, 27, 0, 0], benNo: 59, ben: '风水涣', hu: '山雷颐', bian: '风地观', moving: 2, ti: '巽木', yong: '坎水', rel: '用生体' },
  { id: 'V-08', label: '00:59 子时末', dt: [2026, 11, 27, 0, 59], benNo: 59, ben: '风水涣', hu: '山雷颐', bian: '风地观', moving: 2, ti: '巽木', yong: '坎水', rel: '用生体' },
  { id: 'V-09', label: '01:00 丑时交界', dt: [2026, 11, 27, 1, 0], benNo: 53, ben: '风山渐', hu: '火水未济', bian: '风地观', moving: 3, ti: '巽木', yong: '艮土', rel: '体克用' },
  { id: 'V-10', label: '02:59 丑时末', dt: [2026, 11, 27, 2, 59], benNo: 53, ben: '风山渐', hu: '火水未济', bian: '风地观', moving: 3, ti: '巽木', yong: '艮土', rel: '体克用' },
  { id: 'V-11', label: '03:00 寅时交界', dt: [2026, 11, 27, 3, 0], benNo: 20, ben: '风地观', hu: '山地剥', bian: '天地否', moving: 4, ti: '坤土', yong: '巽木', rel: '用克体' },
  { id: 'V-12', label: '11:30 午时', dt: [2026, 11, 27, 11, 30], benNo: 42, ben: '风雷益', hu: '山地剥', bian: '风泽中孚', moving: 2, ti: '巽木', yong: '震木', rel: '比和' },
  { id: 'V-13', label: '12:00 午时中', dt: [2026, 11, 27, 12, 0], benNo: 42, ben: '风雷益', hu: '山地剥', bian: '风泽中孚', moving: 2, ti: '巽木', yong: '震木', rel: '比和' },
  { id: 'V-14', label: '跨年：公历 2025-12-31 23:30 子时', dt: [2025, 11, 31, 23, 30], benNo: 59, ben: '风水涣', hu: '山雷颐', bian: '坎为水', moving: 6, ti: '坎水', yong: '巽木', rel: '体生用' },
  { id: 'V-15', label: '跨年：公历 2026-01-01 00:30 仍属农历上年', dt: [2026, 0, 1, 0, 30], benNo: 39, ben: '水山蹇', hu: '火水未济', bian: '水火既济', moving: 1, ti: '坎水', yong: '艮土', rel: '用克体' },
  { id: 'V-16', label: '2026-01-01 午时', dt: [2026, 0, 1, 12, 0], benNo: 48, ben: '水风井', hu: '火泽睽', bian: '水天需', moving: 1, ti: '坎水', yong: '巽木', rel: '体生用' },
  { id: 'V-17', label: '2026-06-01 巳时', dt: [2026, 5, 1, 9, 0], benNo: 14, ben: '火天大有', hu: '泽天夬', bian: '火泽睽', moving: 3, ti: '离火', yong: '乾金', rel: '体克用' },
  { id: 'V-18', label: '农历正月初一 戌时', dt: [2024, 1, 10, 19, 45], benNo: 41, ben: '山泽损', hu: '地雷复', bian: '地泽临', moving: 6, ti: '兑金', yong: '艮土', rel: '用生体' },
  { id: 'V-19', label: '闰二月 · 2023-03-25 辰时', dt: [2023, 2, 25, 8, 15], benNo: 31, ben: '泽山咸', hu: '天风姤', bian: '泽地萃', moving: 3, ti: '兑金', yong: '艮土', rel: '用生体' },
  { id: 'V-20', label: '闰二月 · 2023-04-01 未时', dt: [2023, 3, 1, 14, 20], benNo: 1, ben: '乾为天', hu: '乾为天', bian: '天风姤', moving: 1, ti: '乾金', yong: '乾金', rel: '比和' },
  { id: 'V-21', label: '闰四月 · 2020-05-25 卯时', dt: [2020, 4, 25, 6, 10], benNo: 24, ben: '地雷复', hu: '坤为地', bian: '山雷颐', moving: 6, ti: '震木', yong: '坤土', rel: '体克用' },
  { id: 'V-22', label: '2026-09-15 戌时', dt: [2026, 8, 15, 20, 0], benNo: 62, ben: '雷山小过', hu: '泽风大过', bian: '雷火丰', moving: 1, ti: '震木', yong: '艮土', rel: '体克用' },
];

const NUM_VEC: Array<Vec & { a: number; b: number; method: 'number' | 'report' }> = [
  { id: 'V-23', label: '1 与 1（最小输入）', a: 1, b: 1, method: 'number', benNo: 1, ben: '乾为天', hu: '乾为天', bian: '天火同人', moving: 2, ti: '乾金', yong: '乾金', rel: '比和' },
  { id: 'V-24', label: '8 与 8（两数均整除 8）', a: 8, b: 8, method: 'report', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '雷地豫', moving: 4, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-25', label: '2 与 7（黄金样本）', a: 2, b: 7, method: 'number', benNo: 31, ben: '泽山咸', hu: '天风姤', bian: '泽地萃', moving: 3, ti: '兑金', yong: '艮土', rel: '用生体' },
  { id: 'V-26', label: '3 与 5（黄金样本）', a: 3, b: 5, method: 'report', benNo: 50, ben: '火风鼎', hu: '泽天夬', bian: '火山旅', moving: 2, ti: '离火', yong: '巽木', rel: '用生体' },
  { id: 'V-27', label: '7 与 3', a: 7, b: 3, method: 'number', benNo: 22, ben: '山火贲', hu: '雷水解', bian: '离为火', moving: 4, ti: '离火', yong: '艮土', rel: '体生用' },
  { id: 'V-28', label: '1 与 999（最大值）', a: 1, b: 999, method: 'report', benNo: 33, ben: '天山遁', hu: '天风姤', bian: '风山渐', moving: 4, ti: '艮土', yong: '乾金', rel: '体生用' },
  { id: 'V-29', label: '999 与 1（最大值）', a: 999, b: 1, method: 'report', benNo: 26, ben: '山天大畜', hu: '雷泽归妹', bian: '火天大有', moving: 4, ti: '乾金', yong: '艮土', rel: '用生体' },
  { id: 'V-30', label: '999 与 999（动爻余 0）', a: 999, b: 999, method: 'number', benNo: 52, ben: '艮为山', hu: '雷水解', bian: '地山谦', moving: 6, ti: '艮土', yong: '艮土', rel: '比和' },
  { id: 'V-31', label: '1000 与 1000（超界面范围仍可算）', a: 1000, b: 1000, method: 'number', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '地水师', moving: 2, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-32', label: '6 与 6（动爻整除 6 取 6）', a: 6, b: 6, method: 'number', benNo: 29, ben: '坎为水', hu: '山雷颐', bian: '风水涣', moving: 6, ti: '坎水', yong: '坎水', rel: '比和' },
  { id: 'V-33', label: '12 与 6（上卦数整除 8）', a: 12, b: 6, method: 'report', benNo: 40, ben: '雷水解', hu: '水火既济', bian: '火水未济', moving: 6, ti: '坎水', yong: '震木', rel: '体生用' },
  { id: 'V-34', label: '24 与 16（上下卦均整除 8）', a: 24, b: 16, method: 'number', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '雷地豫', moving: 4, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-35', label: '48 与 24（上卦余 0、动爻余 0）', a: 48, b: 24, method: 'report', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '山地剥', moving: 6, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-36', label: '8 与 16（下卦余 0、动爻余 0）', a: 8, b: 16, method: 'number', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '山地剥', moving: 6, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-37', label: '16 与 24（上卦余 0、动爻余 0）', a: 16, b: 24, method: 'report', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '雷地豫', moving: 4, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-38', label: '5 与 13', a: 5, b: 13, method: 'number', benNo: 57, ben: '巽为风', hu: '火泽睽', bian: '水风井', moving: 6, ti: '巽木', yong: '巽木', rel: '比和' },
  { id: 'V-39', label: '9 与 1（上卦余 1）', a: 9, b: 1, method: 'number', benNo: 1, ben: '乾为天', hu: '乾为天', bian: '风天小畜', moving: 4, ti: '乾金', yong: '乾金', rel: '比和' },
  { id: 'V-40', label: '31 与 17', a: 31, b: 17, method: 'report', benNo: 26, ben: '山天大畜', hu: '雷泽归妹', bian: '地天泰', moving: 6, ti: '乾金', yong: '艮土', rel: '用生体' },
  { id: 'V-41', label: '64 与 32', a: 64, b: 32, method: 'number', benNo: 2, ben: '坤为地', hu: '坤为地', bian: '山地剥', moving: 6, ti: '坤土', yong: '坤土', rel: '比和' },
  { id: 'V-42', label: '123 与 456', a: 123, b: 456, method: 'report', benNo: 35, ben: '火地晋', hu: '水山蹇', bian: '火山旅', moving: 3, ti: '离火', yong: '坤土', rel: '体生用' },
];

const assertVec = (v: Vec, got: ReturnType<typeof castByNumbers>) => {
  expect(got.ben.no, `${v.id} 本卦序号`).toBe(v.benNo);
  expect(got.ben.name, `${v.id} 本卦`).toBe(v.ben);
  expect(got.hu.name, `${v.id} 互卦`).toBe(v.hu);
  expect(got.bian.name, `${v.id} 变卦`).toBe(v.bian);
  expect(got.moving, `${v.id} 动爻`).toBe(v.moving);
  expect(got.tiYong.tiName + got.tiYong.tiWx, `${v.id} 体`).toBe(v.ti);
  expect(got.tiYong.yongName + got.tiYong.yongWx, `${v.id} 用`).toBe(v.yong);
  expect(got.tiYong.rel, `${v.id} 体用关系`).toBe(v.rel);
  expect(got.engineVersion).toBe(ENGINE_VERSION);
};

describe('A4 引擎向量 · 取余口径（V-01 ~ V-04）', () => {
  it.each(NUM8_VEC)('num8(%i) = %i [%s]', (id, n, want) => expect(num8(n), String(id)).toBe(want));
  it.each(NUM6_VEC)('num6(%i) = %i [%s]', (id, n, want) => expect(num6(n), String(id)).toBe(want));
});

describe('A4 引擎向量 · 时间起卦（V-05 ~ V-22）', () => {
  it.each(TIME_VEC)('$id $label', (v) => {
    assertVec(v, castByTime(new Date(v.dt[0], v.dt[1], v.dt[2], v.dt[3], v.dt[4])));
  });
  it('闰月向量确实落在闰月，保证测试覆盖有效', () => {
    expect(['V-19', 'V-20', 'V-21'].map((id) => TIME_VEC.find((v) => v.id === id)!.dt)
      .every((dt) => {
        const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long' } as Intl.DateTimeFormatOptions)
          .formatToParts(new Date(dt[0], dt[1], dt[2], dt[3], dt[4]));
        return (parts.find((p) => p.type === 'month')?.value || '').includes('闰');
      })).toBe(true);
  });
});

describe('A4 引擎向量 · 报数与数字起卦（V-23 ~ V-42）', () => {
  it.each(NUM_VEC)('$id $label', (v) => assertVec(v, castByNumbers(v.a, v.b, v.method)));
});

describe('A4 引擎结构性不变量', () => {
  it('64 卦 × 6 动爻经分享深链还原，本/互/变卦序号均在 1–64 且动爻 1–6', () => {
    for (let no = 1; no <= 64; no++) {
      for (let moving = 1; moving <= 6; moving++) {
        const c = castByHexNo(no, moving);
        expect(c).not.toBeNull();
        expect(c!.ben.no).toBe(no);
        expect(c!.hu.no).toBeGreaterThanOrEqual(1);
        expect(c!.hu.no).toBeLessThanOrEqual(64);
        expect(c!.bian.no).toBeGreaterThanOrEqual(1);
        expect(c!.bian.no).toBeLessThanOrEqual(64);
        expect(c!.moving).toBe(moving);
        expect(c!.lines.length).toBe(6);
        expect(c!.bianLines.length).toBe(6);
        expect(['比和', '体生用', '体克用', '用生体', '用克体']).toContain(c!.tiYong.rel);
      }
    }
  });
  it('变卦恰好翻转动爻一位，其余五位不变', () => {
    for (let no = 1; no <= 64; no++) {
      for (let moving = 1; moving <= 6; moving++) {
        const c = castByHexNo(no, moving)!;
        const diff = c.lines.map((x, i) => (x === c.bianLines[i] ? 0 : 1));
        expect(diff.reduce<number>((a, b) => a + b, 0)).toBe(1);
        expect(diff[moving - 1]).toBe(1);
        expect(hexByLines(c.bianLines).name).toBe(c.bian.name);
      }
    }
  });
  it('castByHexNo 对非法卦序/动爻返回 null', () => {
    expect(castByHexNo(0, 1)).toBeNull();
    expect(castByHexNo(65, 1)).toBeNull();
    expect(castByHexNo(1, 0)).toBeNull();
    expect(castByHexNo(1, 7)).toBeNull();
    expect(castByHexNo(1.5, 2)).toBeNull();
  });
  it('同输入完全确定性（含 trace）', () => {
    const a = castByNumbers(123, 456, 'report');
    const b = castByNumbers(123, 456, 'report');
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.trace.length).toBe(4);
    expect(castByTime(new Date(2026, 11, 26, 22, 49)).trace.length).toBe(5);
    expect(castByHexNo(31, 3)!.trace.length).toBe(2);
  });
  it('动爻在第 3/4 爻分别切换体用上下归属', () => {
    const lines = [1, 0, 0, 1, 1, 1]; // 下震木 上乾金
    expect(tiYongOf(lines, 3).movingInLower).toBe(true);
    expect(tiYongOf(lines, 3).tiName).toBe('乾');
    expect(tiYongOf(lines, 4).movingInLower).toBe(false);
    expect(tiYongOf(lines, 4).tiName).toBe('震');
  });
});
