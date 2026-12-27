// 64 卦 × 5 体用 × 6 话题 = 1920 条断语库（原创 · 中性 · 非古籍）
// 由 scripts/gen-reading-lib.mjs 生成（单一事实源：reading.ts 的 REL_TEXT/ADVICE + meihua.ts 的 GIST）
// 每条携带 sourceId = "wenxiang.advice.v1"，与古籍原文（sourceId = "zhouyi.yao"）区分。
// 性能：断语库 JSON 体积较大，改为按需动态加载（独立 chunk），不进入首屏入口包。
//   同步读取 getReadingLib() 在尚未加载时返回空数组，buildReading 会自然回退到卦辞 GIST；
//   结果页挂载后调用 loadReadingLib()，加载完成触发重渲染即得到完整断语库。
import { SOURCES } from './sources';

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

export const READING_SOURCE_ID = SOURCES.advice.id;

const EMPTY_LIB: ReadingEntry[] = [];
let cache: ReadingEntry[] | null = null;
let loading: Promise<ReadingEntry[]> | null = null;

/** 异步加载断语库（只加载一次，结果缓存）。 */
export function loadReadingLib(): Promise<ReadingEntry[]> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = import('./reading-library.json')
      .then((m) => {
        const mod = m as unknown as { default?: ReadingEntry[] } & ReadingEntry[];
        const lib = (mod.default ?? mod) as ReadingEntry[];
        cache = lib;
        return lib;
      })
      .catch((err) => {
        loading = null;
        throw err;
      });
  }
  return loading;
}

/** 同步获取已加载的断语库；未加载时返回同一个空数组常量（useSyncExternalStore 要求快照引用稳定）。 */
export function getReadingLib(): ReadingEntry[] {
  return cache ?? EMPTY_LIB;
}

/** 仅供测试或预置数据：注入已加载的断语库。 */
export function setReadingLibForTest(entries: ReadingEntry[] | null): void {
  cache = entries;
  loading = entries ? Promise.resolve(entries) : null;
}

/** 查表：按卦序 + 体用 + 话题取一条。找不到（或尚未加载）返回 undefined。 */
export function lookupReading(no: number, rel: string, topic: string): ReadingEntry | undefined {
  return getReadingLib().find((e) => e.no === no && e.rel === rel && e.topic === topic);
}

/** 按卦序取该卦全部 30 条（5 体用 × 6 话题）。 */
export function readingsOf(no: number): ReadingEntry[] {
  return getReadingLib().filter((e) => e.no === no);
}
