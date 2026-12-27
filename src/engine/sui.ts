// 岁序换算引擎（确定性算法 · 纯函数 · 无 DOM / 无网络 / 无随机）
// 规则口径（与 docs/plan-sui.md §4.4 一致，页面「关于 → 算法口径」同步注明）：
//   1. 换岁：立春为岁首 —— 立春当日 00:00（东八区日历日）起算新的一年；
//   2. 换月：十二「节」换月建（立春→寅月、惊蛰→卯月 … 大雪→子月、小寒→丑月），月干按五虎遁（甲己之年丙作首）；
//   3. 日柱：以 2000-01-01 = 戊午（甲子序 54）为锚点，按公历日逐日 +1；日界为日历日 00:00；
//   4. 节气：取 src/data/solar-terms.json（1900–2100，东八区日历日，只到「日」不到「时」）；
//   5. 「今日」按东八区（北京时间）日历日取，与节气表同基准（beijingToday）。
// 只做历法换算：不评断好坏、不作预测、不给建议。
// sourceId = "wenxiang.sui.engine.v1"
import TERMS_JSON from '../data/solar-terms.json';
import {
  GAN, ZHI, SX, NAYIN, GAN_WX, ZHI_WX, ZHI_MONTH, TERM_NAMES, JIE, LIUHE,
  SUI_YEAR_MIN, SUI_YEAR_MAX, type TermName, type BirthRel,
} from '../data/sui';

export const SUI_ENGINE_VERSION = '1.0.0';
export const SUI_SOURCE_ID = 'wenxiang.sui.engine.v1';

const TERM_TABLE = TERMS_JSON as Record<string, string>;
const DAY_MS = 86400000;
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** 把日期折算成「日历日序号」（按本地年月日 → UTC 天数，避免夏令时/时区造成的小时误差） */
const dayNum = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
/** 年柱「甲子序」：公元 4 年为甲子年（(year - 4) mod 60） */
const yearIdx = (year: number) => mod(year - 4, 60);

export interface Gz {
  /** 甲子序 0–59（0 = 甲子） */
  idx: number;
  gz: string;
  gan: string;
  zhi: string;
  ganIdx: number;
  zhiIdx: number;
  sx: string;
  nayin: string;
  ganWx: string;
  zhiWx: string;
}

/** 岁年（立春换岁后的年柱）+ 下一年的年柱（用于展示「孰为今年」的对照） */
export interface SuiYear extends Gz {
  year: number;
  next: Gz;
}

/** 月建（十二节换月）：jie 为进入该月的「节」，monthName 为传统月名（正月/二月/…/冬月/腊月） */
export interface SuiMonth {
  gz: string;
  gan: string;
  zhi: string;
  ganIdx: number;
  zhiIdx: number;
  jie: TermName;
  monthName: string;
}

export interface Term {
  name: TermName;
  /** 东八区日历日的本地 00:00（只到日，不到时） */
  date: Date;
}

export interface TermNow {
  cur: Term;
  next: Term;
  /** 距下一节气的天数（节气当日为距下一节气） */
  days: number;
}

/** 出生年与今年的关系（传统历法里的说法，只作文化了解，不代表好坏） */
export interface BirthSui extends Gz {
  year: number;
  rel: BirthRel;
  text: string;
}

/** 六十甲子中第 i 位（0 = 甲子）的干支与属性 */
export function gzOfIndex(i: number): Gz {
  const k = mod(i, 60);
  const gi = k % 10, zi = k % 12;
  return {
    idx: k,
    gz: GAN[gi] + ZHI[zi],
    gan: GAN[gi],
    zhi: ZHI[zi],
    ganIdx: gi,
    zhiIdx: zi,
    sx: SX[zi],
    nayin: NAYIN[Math.floor(k / 2)],
    ganWx: GAN_WX[gi],
    zhiWx: ZHI_WX[zi],
  };
}

/** 公历年号对应的干支（纪年干支，不处理立春边界；需要立春换岁请用 suiYear） */
export function yearGZ(year: number): Gz {
  return gzOfIndex(yearIdx(year));
}

/** 某公历年的二十四节气（东八区日历日，按日期升序）；表外年份（<1900 或 >2100）返回空数组 */
export function termList(year: number): Term[] {
  const row = TERM_TABLE[String(year)];
  if (typeof row !== 'string' || row.length !== TERM_NAMES.length * 4) return [];
  const out: Term[] = [];
  for (let i = 0; i < TERM_NAMES.length; i++) {
    const md = row.slice(i * 4, i * 4 + 4);
    const m = Number(md.slice(0, 2)), d = Number(md.slice(2, 4));
    out.push({ name: TERM_NAMES[i], date: new Date(year, m - 1, d) });
  }
  return out;
}

/** 某年某个节气（表外或名称不符返回 null） */
export function termDate(year: number, name: TermName): Date | null {
  const t = termList(year).find((x) => x.name === name);
  return t ? t.date : null;
}

/** 岁年：立春当日 00:00 起算新的一年（1–2 月立春前仍属上一年） */
export function suiYear(date: Date): SuiYear {
  const y = date.getFullYear();
  const lc = termDate(y, '立春');
  const gy = lc && dayNum(date) < dayNum(lc) ? y - 1 : y;
  return { year: gy, ...gzOfIndex(yearIdx(gy)), next: gzOfIndex(yearIdx(gy + 1)) };
}

/** 十二「节」对应的月建名（由月建地支序反查） */
const JIE_NAME_BY_BR: Record<number, TermName> = (() => {
  const m: Record<number, TermName> = {};
  for (const [name, br] of Object.entries(JIE)) m[br] = name as TermName;
  return m;
})();

/** 月建：取最近一个已过的「节」定月支，月干按五虎遁（firstGan = 年干 % 5 × 2 + 2） */
export function suiMonth(date: Date): SuiMonth {
  const y = date.getFullYear();
  const dn = dayNum(date);
  const cands: Term[] = [];
  for (const yy of [y - 1, y]) {
    for (const t of termList(yy)) {
      if (t.name in JIE && dayNum(t.date) <= dn) cands.push(t);
    }
  }
  let br: number, jie: TermName;
  if (cands.length) {
    cands.sort((a, b) => dayNum(b.date) - dayNum(a.date));
    jie = cands[0].name;
    br = JIE[jie];
  } else {
    // 表外年份（设备时钟异常）的兜底：按公历月粗估月建（1 月→丑月、2 月→寅月 … 12 月→子月）
    br = (date.getMonth() + 1) % 12;
    jie = JIE_NAME_BY_BR[br];
  }
  const yg = suiYear(date);
  const firstGan = (yg.ganIdx % 5) * 2 + 2;
  const off = mod(br - 2, 12);
  const ganIdx = (firstGan + off) % 10;
  return {
    gz: GAN[ganIdx] + ZHI[br],
    gan: GAN[ganIdx],
    zhi: ZHI[br],
    ganIdx,
    zhiIdx: br,
    jie,
    monthName: ZHI_MONTH[br],
  };
}

/** 日柱：锚点 2000-01-01 为戊午日（甲子序 54），按日历日逐日推算 */
export function suiDay(date: Date): Gz {
  const anchor = Math.round(Date.UTC(2000, 0, 1) / DAY_MS);
  return gzOfIndex(54 + (dayNum(date) - anchor));
}

/** 当前节气 / 下一节气 / 距下一节气的天数（表外年份返回 null） */
export function suiTermNow(date: Date): TermNow | null {
  const y = date.getFullYear();
  if (y < SUI_YEAR_MIN || y > SUI_YEAR_MAX) return null;
  const all = [...termList(y - 1), ...termList(y), ...termList(y + 1)];
  const today = dayNum(date);
  let cur: Term | null = null;
  let next: Term | null = null;
  for (const t of all) {
    if (dayNum(t.date) <= today) cur = t;
    else if (!next) next = t;
  }
  if (!cur) {
    // 表首边界：1900-01-01 ~ 01-05 尚无已过的节气，用上一年冬至（12-22 前后）兜底
    cur = { name: '冬至', date: new Date(y - 1, 11, 22) };
  }
  if (!next) next = { name: '小寒', date: new Date(y + 1, 0, 5) };
  return { cur, next, days: dayNum(next.date) - today };
}

/** 出生年（公历年份）与今年的关系：本命年（同支）/ 冲太岁（差六位）/ 六合 / 无特殊关系；越界返回 null */
export function birthSui(year: number, cur: SuiYear): BirthSui | null {
  if (!Number.isInteger(year) || year < SUI_YEAR_MIN || year > SUI_YEAR_MAX) return null;
  const b = yearGZ(year);
  const diff = mod(b.zhiIdx - cur.zhiIdx, 12);
  let rel: BirthRel;
  let text: string;
  if (diff === 0) {
    rel = '本命年';
    text = `与今年同为${b.zhi}支，传统称「本命年」，也叫「值太岁」。`;
  } else if (diff === 6) {
    rel = '冲太岁';
    text = `与今年${cur.zhi}支相差六位（${b.zhi}与${cur.zhi}相冲），传统称「冲太岁」。`;
  } else if (LIUHE[b.zhiIdx] === cur.zhiIdx) {
    rel = '六合';
    text = `与今年${cur.zhi}支为六合（${b.zhi}与${cur.zhi}相合）。`;
  } else {
    rel = '无特殊关系';
    text = `与今年${cur.zhi}支没有同支、相冲或六合的关系。`;
  }
  return { year, ...b, rel, text };
}

/** 东八区（北京时间）的「今天」，返回本地 00:00 的 Date（其年月日即北京日历日） */
export function beijingToday(now: Date = new Date()): Date {
  const b = new Date(now.getTime() + 8 * 3600 * 1000);
  return new Date(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
}
