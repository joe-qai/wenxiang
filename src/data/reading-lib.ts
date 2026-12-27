// 64 卦 × 5 体用 × 6 话题 = 1920 条断语库（原创 · 中性 · 非古籍）
// 由 scripts/gen-reading-lib.mjs 生成（单一事实源：reading.ts 的 REL_TEXT/ADVICE + meihua.ts 的 GIST）
// 每条携带 sourceId = "wenxiang.advice.v1"，与古籍原文（sourceId = "zhouyi.yao"）区分。
import LIB from './reading-library.json';

export interface ReadingEntry {
  no: number;
  name: string;
  rel: string;
  topic: string;
  gist: string;
  relText: string;
  advice: string;
  sourceId: string;
}

export const READING_LIB: ReadingEntry[] = LIB as ReadingEntry[];
export const READING_SOURCE_ID = 'wenxiang.advice.v1';

/** 查表：按卦序 + 体用 + 话题取一条。找不到返回 undefined。 */
export function lookupReading(no: number, rel: string, topic: string): ReadingEntry | undefined {
  return READING_LIB.find((e) => e.no === no && e.rel === rel && e.topic === topic);
}

/** 按卦序取该卦全部 30 条（5 体用 × 6 话题）。 */
export function readingsOf(no: number): ReadingEntry[] {
  return READING_LIB.filter((e) => e.no === no);
}
