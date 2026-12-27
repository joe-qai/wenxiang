import { describe, expect, it } from 'vitest';
import { getReadingLib, lookupReading, readingsOf, setReadingLibForTest, loadReadingLib } from '../data/reading-lib';
import RAW_LIB from '../data/reading-library.json';
import type { ReadingEntry } from '../data/reading-lib';

const RAW = RAW_LIB as ReadingEntry[];

describe('断语库按需加载', () => {
  it('未加载：同步读取为空，lookup/readings 返回空', () => {
    setReadingLibForTest(null);
    expect(getReadingLib()).toEqual([]);
    expect(lookupReading(1, '比和', '工作')).toBeUndefined();
    expect(readingsOf(1)).toEqual([]);
  });

  it('loadReadingLib：只加载一次，返回 1920 条并写入缓存', async () => {
    setReadingLibForTest(null);
    const p1 = loadReadingLib();
    const p2 = loadReadingLib();
    expect(p1).toBe(p2);
    const lib = await p1;
    expect(lib).toHaveLength(1920);
    expect(getReadingLib()).toBe(lib);
    expect(lookupReading(1, '比和', '工作')?.relText).toBeTruthy();
    expect(readingsOf(1)).toHaveLength(30);
  });

  it('已注入：同步可查', () => {
    setReadingLibForTest(RAW);
    expect(getReadingLib()).toHaveLength(1920);
    expect(lookupReading(64, '用克体', '其它')?.relText).toBeTruthy();
    expect(readingsOf(2)).toHaveLength(30);
  });
});
