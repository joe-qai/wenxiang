import { describe, expect, it } from 'vitest';
import {
  ENGINE_VERSION,
  HEX_BY_KEY,
  TRI,
  castByNumbers,
  castByTime,
  hexByLines,
  hourBranch,
  lunarOf,
  num6,
  num8,
  tiYongOf,
  yearBranch,
} from '../engine/meihua';

describe('梅花易数 · 取余规则', () => {
  it('num8 / num6 整除时取 8 / 6', () => {
    expect(num8(8)).toBe(8);
    expect(num8(16)).toBe(8);
    expect(num8(9)).toBe(1);
    expect(num6(6)).toBe(6);
    expect(num6(12)).toBe(6);
    expect(num6(7)).toBe(1);
  });

  it('先天八卦数 1–8 齐全且五行固定', () => {
    expect(Object.keys(TRI).length).toBe(8);
    expect(TRI[1].n).toBe('乾');
    expect(TRI[2].n).toBe('兑');
    expect(TRI[3].n).toBe('离');
    expect(TRI[4].n).toBe('震');
    expect(TRI[5].n).toBe('巽');
    expect(TRI[6].n).toBe('坎');
    expect(TRI[7].n).toBe('艮');
    expect(TRI[8].n).toBe('坤');
    expect(TRI[1].wy).toBe('金');
    expect(TRI[3].wy).toBe('火');
    expect(TRI[4].wy).toBe('木');
    expect(TRI[6].wy).toBe('水');
    expect(TRI[8].wy).toBe('土');
  });

  it('64 卦收录完整、卦名唯一', () => {
    const all = Object.values(HEX_BY_KEY);
    expect(all.length).toBe(64);
    expect(new Set(all.map((h) => h.name)).size).toBe(64);
    expect(new Set(all.map((h) => h.no)).size).toBe(64);
  });
});

describe('梅花易数 · 报数 / 数字起卦', () => {
  it('1 与 1：乾为天，动第 2 爻，变天火同人，体用比和', () => {
    const c = castByNumbers(1, 1, 'number');
    expect(c.ben.name).toBe('乾为天');
    expect(c.moving).toBe(2);
    expect(c.hu.name).toBe('乾为天');
    expect(c.bian.name).toBe('天火同人');
    expect(c.tiYong.rel).toBe('比和');
    expect(c.tiYong.tiName).toBe('乾');
    expect(c.tiYong.yongName).toBe('乾');
    expect(c.engineVersion).toBe(ENGINE_VERSION);
    expect(c.trace.length).toBe(4);
  });

  it('8 与 8：坤为地，动第 4 爻（上卦初爻），变雷地豫，互坤为地，体用比和', () => {
    const c = castByNumbers(8, 8, 'report');
    expect(c.ben.name).toBe('坤为地');
    expect(c.moving).toBe(4);
    expect(c.hu.name).toBe('坤为地');
    expect(c.bian.name).toBe('雷地豫');
    expect(c.tiYong.rel).toBe('比和');
    expect(c.bianLines[3]).toBe(1);
    expect(c.tiYong.movingInLower).toBe(false);
  });

  it('999 与 1：山天大畜（26）→ 互雷泽归妹（54）→ 变火天大有（14）', () => {
    const c = castByNumbers(999, 1, 'report');
    expect(c.ben.no).toBe(26);
    expect(c.ben.name).toBe('山天大畜');
    expect(c.hu.no).toBe(54);
    expect(c.hu.name).toBe('雷泽归妹');
    expect(c.bian.no).toBe(14);
    expect(c.bian.name).toBe('火天大有');
    expect(c.moving).toBe(4);
  });

  it('trace 记录取余过程，可逐步复核', () => {
    const c = castByNumbers(7, 3, 'number');
    expect(c.trace.join('\n')).toContain('上卦数 7 ÷ 8 余 7 → 艮山');
    expect(c.trace.join('\n')).toContain('下卦数 3 ÷ 8 余 3 → 离火');
    expect(c.trace.join('\n')).toContain('动爻 =（7 + 3）÷ 6 余 4 → 第 4 爻');
  });
});

describe('梅花易数 · 体用五类关系', () => {
  it('比和：体用同五行', () => {
    expect(tiYongOf([1, 1, 1, 1, 1, 1], 1).rel).toBe('比和');
  });

  it('体克用：体金克用木', () => {
    // 上乾金为体（动爻在下），下震木为用
    const ty = tiYongOf([1, 0, 0, 1, 1, 1], 1);
    expect(ty.tiName).toBe('乾');
    expect(ty.yongName).toBe('震');
    expect(ty.rel).toBe('体克用');
  });

  it('用生体：用木生体火', () => {
    // 上离火为体，下震木为用（动爻在下）
    const ty = tiYongOf([1, 0, 0, 1, 0, 1], 1);
    expect(ty.tiName).toBe('离');
    expect(ty.yongName).toBe('震');
    expect(ty.rel).toBe('用生体');
  });

  it('体生用：体火生用土', () => {
    // 上离火为体，下坤土为用（动爻在下）
    const ty = tiYongOf([0, 0, 0, 1, 0, 1], 1);
    expect(ty.tiName).toBe('离');
    expect(ty.yongName).toBe('坤');
    expect(ty.rel).toBe('体生用');
  });

  it('用克体：用木克体土（动爻在上）', () => {
    // 下坤土为体，上震木为用
    const ty = tiYongOf([0, 0, 0, 1, 0, 0], 4);
    expect(ty.tiName).toBe('坤');
    expect(ty.yongName).toBe('震');
    expect(ty.movingInLower).toBe(false);
    expect(ty.rel).toBe('用克体');
  });
});

describe('梅花易数 · 时间起卦与农历换算', () => {
  it('2026-12-26 22:49 → 农历十一月十八、午年亥时 → 雷地豫 → 互水山蹇 → 变火地晋，用克体', () => {
    const dt = new Date(2026, 11, 26, 22, 49);
    const lunar = lunarOf(dt);
    expect(lunar.month).toBe(11);
    expect(lunar.day).toBe(18);
    expect(yearBranch(lunar.year)).toBe(7); // 午
    expect(hourBranch(22)).toBe(12); // 亥

    const c = castByTime(dt);
    expect(c.ben.name).toBe('雷地豫');
    expect(c.moving).toBe(6);
    expect(c.hu.name).toBe('水山蹇');
    expect(c.bian.name).toBe('火地晋');
    expect(c.tiYong.tiName).toBe('坤');
    expect(c.tiYong.tiWx).toBe('土');
    expect(c.tiYong.yongName).toBe('震');
    expect(c.tiYong.yongWx).toBe('木');
    expect(c.tiYong.rel).toBe('用克体');
    expect(c.meta.lunar).toContain('十一月');
  });

  it('时间起卦 trace 含年支/月/日/时支与取余步骤', () => {
    const c = castByTime(new Date(2026, 11, 26, 22, 49));
    expect(c.trace.length).toBe(5);
    expect(c.trace[0]).toContain('午=7');
    expect(c.trace[0]).toContain('月 11');
    expect(c.trace[0]).toContain('日 18');
    expect(c.trace[0]).toContain('亥=12');
    expect(c.trace[3]).toContain('第 6 爻');
  });

  it('hexByLines 对未知输入返回占位卦而不抛错', () => {
    const h = hexByLines([]);
    expect(h.name).toBe('未知卦');
    expect(h.no).toBe(0);
  });
});
