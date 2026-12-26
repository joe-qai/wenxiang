import { describe, expect, it } from 'vitest';
import { GENERIC_ITEM, QUESTIONS, SKIP_LABEL, FACE_RULES } from '../data/face';
import { computeFace, faceCounts } from '../engine/face';

const allSkipped = () => Object.fromEntries(QUESTIONS.map((_, i) => [i, -1]));
const allPicked = (pick: (i: number) => number) =>
  Object.fromEntries(QUESTIONS.map((_, i) => [i, pick(i)]));

describe('面相观察题库', () => {
  it('固定 15 题，每题 3–4 个描述选项', () => {
    expect(QUESTIONS).toHaveLength(15);
    for (const q of QUESTIONS) {
      expect(q.o.length).toBeGreaterThanOrEqual(3);
      expect(q.o.length).toBeLessThanOrEqual(4);
      expect(q.q.length).toBeGreaterThan(5);
    }
  });

  it('规则条目 F-01~F-10 与通用提示 F-GEN 都有出处与建议', () => {
    const rules = Object.values(FACE_RULES);
    expect(rules).toHaveLength(10);
    for (const r of rules) {
      expect(r.id).toMatch(/^F-\d{2}$/);
      expect(r.src).toBeTruthy();
      expect(r.advice).toBeTruthy();
    }
    expect(GENERIC_ITEM.id).toBe('F-GEN');
    expect(SKIP_LABEL).toContain('跳过');
  });
});

describe('跳过题不参与结果', () => {
  it('全部跳过：输出中性通用提示 F-GEN，跳过 15 题、作答 0 题', () => {
    const r = computeFace(allSkipped());
    expect(r.items).toHaveLength(1);
    expect(r.items[0].id).toBe('F-GEN');
    expect(r.items[0].generic).toBe(true);
    expect(r.skippedCount).toBe(15);
    expect(r.answered).toBe(0);
  });

  it('空答卷同样回退 F-GEN，不抛错', () => {
    const r = computeFace({});
    expect(r.items).toHaveLength(1);
    expect(r.items[0].id).toBe('F-GEN');
    expect(r.skippedCount).toBe(0);
    expect(r.answered).toBe(0);
  });

  it('被跳过的关键题不产生命中（第 1 题跳过 → 不出现三停条目）', () => {
    const answers = allSkipped();
    answers[0] = 0; // 三停上停
    answers[1] = -1; // 脸型跳过
    const r = computeFace(answers);
    expect(r.items.some((i) => i.id === 'F-01')).toBe(true);
    expect(r.items.some((i) => i.lead === '脸型：')).toBe(false);
    expect(r.skippedCount).toBe(14);
    expect(r.answered).toBe(1);
  });

  it('作答项命中对应规则', () => {
    const r = computeFace(allPicked(() => 0));
    const ids = r.items.map((i) => i.id);
    expect(ids).toContain('F-01'); // 三停上停
    expect(ids).toContain('F-04'); // 脸型圆
    expect(ids).toContain('F-10'); // 眉眼清疏
    expect(ids).toContain('F-08'); // 神态从容
    expect(r.skippedCount).toBe(0);
    expect(r.answered).toBe(15);
    expect(r.items.some((i) => i.generic)).toBe(false);
  });

  it('另一组作答命中不同规则', () => {
    const answers = allSkipped();
    answers[0] = 1; // 三停中停 F-02
    answers[1] = 3; // 鹅蛋 F-07
    answers[12] = 3; // 目光平和 F-09
    const r = computeFace(answers);
    const ids = r.items.map((i) => i.id);
    expect(ids).toEqual(['F-02', 'F-07', 'F-09']);
    expect(r.skippedCount).toBe(12);
    expect(r.answered).toBe(3);
  });

  it('faceCounts 正确统计作答 / 跳过', () => {
    expect(faceCounts({ 0: 0, 1: -1, 2: 2 })).toEqual({ answered: 2, skipped: 1 });
    expect(faceCounts({})).toEqual({ answered: 0, skipped: 0 });
  });
});
