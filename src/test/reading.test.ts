import { describe, expect, it } from 'vitest';
import { ADVICE, REL_TEXT, TOPICS, buildReading } from '../data/reading';
import { castByNumbers } from '../engine/meihua';

const RELS = ['比和', '体克用', '用生体', '体生用', '用克体'];

describe('六类问事与五类关系文案', () => {
  it('六类话题顺序固定', () => {
    expect(TOPICS).toEqual(['工作', '生活', '感情', '学习', '人际沟通', '其它']);
  });

  it('五类关系 × 六类话题全部有非空断语', () => {
    expect(Object.keys(REL_TEXT).sort()).toEqual([...RELS].sort());
    for (const rel of RELS) {
      for (const topic of TOPICS) {
        expect(REL_TEXT[rel][topic], `${rel}/${topic}`).toBeTruthy();
        expect(REL_TEXT[rel][topic].length).toBeGreaterThan(8);
      }
    }
  });

  it('每类关系有 3 条轮换建议', () => {
    for (const rel of RELS) {
      expect(ADVICE[rel]).toHaveLength(3);
      for (const a of ADVICE[rel]) expect(a.length).toBeGreaterThan(6);
    }
  });
});

describe('buildReading 复盘提示生成', () => {
  it('输出 p0 + 3 条要点，并关联本卦与体用', () => {
    const c = castByNumbers(1, 1, 'number'); // 乾为天 · 比和
    const r = buildReading(c, '工作');
    expect(r.rel).toBe('比和');
    expect(r.topic).toBe('工作');
    expect(r.p0).toBe(REL_TEXT['比和']['工作']);
    expect(r.points).toHaveLength(3);
    expect(r.points[0]).toContain('乾为天');
    expect(r.points[1]).toContain('比和');
    expect(r.points[1]).toContain('体乾金');
    expect(r.points[1]).toContain('用乾金');
    expect(r.points[2]).toContain('可以试着做');
    expect(r.points[2]).toContain(ADVICE['比和'][r.hash]);
  });

  it('六类话题各自命中对应文案', () => {
    const c = castByNumbers(1, 1, 'number');
    for (const t of TOPICS) {
      expect(buildReading(c, t).p0).toBe(REL_TEXT['比和'][t]);
    }
  });

  it('未知话题回退到「其它」', () => {
    const c = castByNumbers(1, 1, 'number');
    const r = buildReading(c, '不存在的类别');
    expect(r.topic).toBe('其它');
    expect(r.p0).toBe(REL_TEXT['比和']['其它']);
  });

  it('未传话题默认「其它」', () => {
    const c = castByNumbers(1, 1, 'number');
    expect(buildReading(c).topic).toBe('其它');
  });

  it('hash 只在 0–2 之间，保证建议轮换稳定', () => {
    for (let a = 1; a <= 20; a++) {
      for (let b = 1; b <= 20; b++) {
        const r = buildReading(castByNumbers(a, b, 'number'), '生活');
        expect(r.hash).toBeGreaterThanOrEqual(0);
        expect(r.hash).toBeLessThanOrEqual(2);
        expect(r.points[2]).toContain(ADVICE[r.rel][r.hash]);
      }
    }
  });
});
