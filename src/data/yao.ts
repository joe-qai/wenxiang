// 64 卦 × 6 爻 = 384 条爻辞 + 64 条卦辞 · 公版《周易》（朱熹《周易本义》系统）
// 数据来自维基文库（zh.wikisource.org/wiki/周易/<卦名>），由 scripts/fetch-zhouyi.mjs 生成；
// 校验脚本：scripts/verify-yao-ci.mjs（断言 64×6=384 条爻辞 + 64 条卦辞非空）。
// sourceId = "zhouyi.yao"
import RAW from './yao-ci.json';

export interface YaoHex {
  no: number;
  name: string;
  guaCi: string;
  yao: string[];
}

export const YAO_DB: YaoHex[] = RAW as YaoHex[];
export const YAO_SOURCE = '《周易》通行本（朱熹《周易本义》系统）· 维基文库';

/** 按文王卦序取一卦全部爻辞（初→上）。越界返回空数组。 */
export function yaoOf(no: number): string[] {
  return YAO_DB[no - 1]?.yao ?? [];
}

/** 取某卦某动爻（1 = 初爻 … 6 = 上爻）的爻辞原文。 */
export function yaoAt(no: number, moving: number): string {
  return yaoOf(no)[moving - 1] ?? '';
}

/** 取某卦卦辞原文。 */
export function guaCiOf(no: number): string {
  return YAO_DB[no - 1]?.guaCi ?? '';
}

/** 爻题：初九/九二/…/上九 或 初六/六二/…/上六（从爻辞前缀提取）。 */
export function yaoTitle(no: number, moving: number): string {
  const s = yaoAt(no, moving);
  const m = s.match(/^(初[六九]|[九六][二三四五]|上[六九])/);
  return m ? m[1] : '';
}

/** 去掉爻题前缀，只留爻辞正文。 */
export function yaoText(no: number, moving: number): string {
  const s = yaoAt(no, moving);
  return s.replace(/^(初[六九]|[九六][二三四五]|上[六九])[:：，、]\s*/, '');
}
