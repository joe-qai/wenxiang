// 逐字节回归：固定样例的真实起卦结果（防止引擎/文案被无意改动）
// 这些值来自原型阶段实测与公开算法手算，属于“黄金样本”。
import { describe, expect, it } from 'vitest';
import { castByNumbers, castByTime } from '../engine/meihua';
import { REL_TEXT, buildReading } from '../data/reading';

describe('黄金样本回归', () => {
  it('时间起卦：2026-12-26 22:49（农历十一月十八 · 亥时）', () => {
    const c = castByTime(new Date(2026, 11, 26, 22, 49));
    expect({
      ben: c.ben.name, hu: c.hu.name, bian: c.bian.name, moving: c.moving,
      rel: c.tiYong.rel, ti: c.tiYong.tiName + c.tiYong.tiWx, yong: c.tiYong.yongName + c.tiYong.yongWx,
    }).toEqual({
      ben: '雷地豫', hu: '水山蹇', bian: '火地晋', moving: 6,
      rel: '用克体', ti: '坤土', yong: '震木',
    });
    const r = buildReading(c, '工作');
    expect(r.rel).toBe('用克体');
    expect(r.topic).toBe('工作');
    expect(r.p0).toBe(REL_TEXT['用克体']['工作']);
    expect(r.points[1]).toContain('体坤土');
    expect(r.points[1]).toContain('用震木');
  });

  it('报数起卦：3 与 5 → 上离下巽（火风鼎），动第 2 爻，互泽天夬，变火山旅，体离火 用巽木 → 用生体', () => {
    const c = castByNumbers(3, 5, 'report');
    expect(c.ben.name).toBe('火风鼎');
    expect(c.moving).toBe(2);
    expect(c.hu.name).toBe('泽天夬');
    expect(c.bian.name).toBe('火山旅');
    expect(c.tiYong.rel).toBe('用生体');
  });

  it('数字起卦：a=2, b=7 → 上兑下艮（泽山咸），动第 3 爻，互天风姤，变泽地萃，体兑金 用艮土 → 用生体', () => {
    const c = castByNumbers(2, 7, 'number');
    expect(c.ben.name).toBe('泽山咸');
    expect(c.moving).toBe(3);
    expect(c.hu.name).toBe('天风姤');
    expect(c.bian.name).toBe('泽地萃');
    expect(c.tiYong.rel).toBe('用生体');
    expect(c.tiYong.tiWx).toBe('金');
    expect(c.tiYong.yongWx).toBe('土');
  });
});
