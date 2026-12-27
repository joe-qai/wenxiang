import { describe, expect, it } from 'vitest';
import { YAO_DB, yaoAt, yaoOf, yaoTitle, yaoText, guaCiOf } from '../data/yao';
import { getReadingLib, lookupReading, readingsOf, setReadingLibForTest } from '../data/reading-lib';
import RAW_LIB from '../data/reading-library.json';
const READING_LIB = RAW_LIB as import('../data/reading-lib').ReadingEntry[];

// 断语库改为动态加载：测试里显式注入数据（真实浏览器由结果页挂载后 loadReadingLib() 加载）
import { beforeAll } from 'vitest';
beforeAll(() => { setReadingLibForTest(READING_LIB); });

const RELS = ['比和', '体克用', '用生体', '体生用', '用克体'];
const TOPICS = ['工作', '生活', '感情', '学习', '人际沟通', '其它'];

describe('爻辞底本（公版《周易》）', () => {
  it('64 卦 × 6 爻 = 384 条，且每卦卦辞非空', () => {
    expect(YAO_DB).toHaveLength(64);
    for (const h of YAO_DB) {
      expect(h.yao, `${h.no} ${h.name}`).toHaveLength(6);
      for (const y of h.yao) expect(y.length, `${h.no} ${h.name}`).toBeGreaterThan(2);
      expect(h.guaCi.length, `${h.no} ${h.name} 卦辞`).toBeGreaterThan(2);
    }
  });

  it('爻题前缀合法（初/上 + 九/六，或 九/六 + 二三四五）', () => {
    const re = /^(初[六九]|[九六][二三四五]|上[六九])[:：，、]/;
    for (const h of YAO_DB) {
      for (const y of h.yao) expect(re.test(y), `${h.no} ${y}`).toBe(true);
    }
  });

  it('yaoAt / yaoOf / yaoTitle / yaoText / guaCiOf 可用', () => {
    expect(yaoAt(1, 1)).toContain('潜龙勿用');
    expect(yaoAt(1, 6)).toContain('亢龙');
    expect(yaoOf(1)).toHaveLength(6);
    expect(yaoTitle(1, 1)).toBe('初九');
    expect(yaoTitle(2, 1)).toBe('初六');
    expect(yaoText(1, 1)).toBe('潜龙勿用。');
    expect(guaCiOf(1)).toBe('元亨。利贞。');
    expect(yaoAt(1, 99)).toBe('');
    expect(yaoOf(999)).toEqual([]);
  });

  it('无维基标记/繁体残留', () => {
    for (const h of YAO_DB) {
      expect(/-{|\}-|\{\{|\}\}/.test(h.guaCi), `guaCi ${h.no}`).toBe(false);
      for (const y of h.yao) expect(/-{|\}-|\{\{|\}\}/.test(y), `yao ${h.no}`).toBe(false);
    }
  });
});

describe('断语库 64 卦 × 5 体用 × 6 话题 = 1920 条', () => {
  it('总条数与唯一键', () => {
    expect(READING_LIB).toHaveLength(64 * 5 * 6);
    const keys = new Set(READING_LIB.map((e) => `${e.no}|${e.rel}|${e.topic}`));
    expect(keys.size).toBe(1920);
  });

  it('每条字段非空，sourceId 统一', () => {
    for (const e of READING_LIB) {
      expect(e.gist.length, `${e.no}/${e.rel}/${e.topic}`).toBeGreaterThan(4);
      expect(e.relText.length).toBeGreaterThan(8);
      expect(e.advice.length).toBeGreaterThan(6);
      expect(e.sourceId).toBe('wenxiang.advice.v1');
    }
  });

  it('lookupReading / readingsOf 可查', () => {
    expect(lookupReading(1, '比和', '工作')?.relText).toBeTruthy();
    expect(lookupReading(64, '用克体', '其它')?.relText).toBeTruthy();
    expect(readingsOf(1)).toHaveLength(30);
    expect(lookupReading(999, '比和', '工作')).toBeUndefined();
  });
});

describe('断语库动态加载（性能）', () => {
  it('未加载时同步读取为空；loadReadingLib 之后可查且返回缓存', async () => {
    setReadingLibForTest(null);
    expect(getReadingLib()).toEqual([]);
    expect(lookupReading(1, '比和', '工作')).toBeUndefined();
    const p1 = loadLib();
    const p2 = loadLib();
    expect(p1).toBe(p2);
    const lib = await p1;
    expect(lib).toHaveLength(1920);
    expect(getReadingLib()).toBe(lib);
    expect(lookupReading(1, '比和', '工作')?.relText).toBeTruthy();
    setReadingLibForTest(READING_LIB);
  });
});

import { loadReadingLib as loadLib } from '../data/reading-lib';
