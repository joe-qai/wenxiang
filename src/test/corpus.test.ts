import { describe, expect, it } from 'vitest';
import { YAO_DB, yaoAt, yaoOf, yaoTitle, yaoText, guaCiOf } from '../data/yao';
import { READING_LIB, lookupReading, readingsOf } from '../data/reading-lib';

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
