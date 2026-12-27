import { beforeEach, describe, expect, it } from 'vitest';
import { countDue, useStore, type RecordItem } from '../state/store';
import { castByNumbers } from '../engine/meihua';

const rec = (id: string, due: number | null, feedback?: string | null): RecordItem => ({
  id,
  type: '卦象',
  title: '乾为天',
  summary: '比和',
  ts: 1_700_000_000_000,
  due,
  feedback: feedback ?? null,
});

describe('记录与回看状态', () => {
  beforeEach(() => {
    useStore.getState().resetAll();
  });

  it('新增记录置顶，并可按 id 删除', () => {
    const s = useStore.getState();
    s.addCastRecord(rec('a', null));
    s.addFaceRecord(rec('b', null));
    expect(useStore.getState().records.map((r) => r.id)).toEqual(['b', 'a']);
    useStore.getState().deleteRecord('b');
    expect(useStore.getState().records.map((r) => r.id)).toEqual(['a']);
  });

  it('setDue 写入到期时间；days=0 表示不提醒', () => {
    const s = useStore.getState();
    s.addCastRecord(rec('a', null));
    const before = Date.now();
    useStore.getState().setDue('a', 7);
    const due = useStore.getState().records[0].due!;
    expect(due).toBeGreaterThanOrEqual(before + 7 * 24 * 3600 * 1000 - 1000);
    expect(useStore.getState().records[0].dueDays).toBe(7);
    useStore.getState().setDue('a', 0);
    expect(useStore.getState().records[0].due).toBeNull();
    expect(useStore.getState().records[0].dueDays).toBeUndefined();
  });

  it('setFeedback 后记录带上回填结果，setFeedbackNote 保存备注', () => {
    const s = useStore.getState();
    s.addCastRecord(rec('a', null));
    useStore.getState().setFeedback('a', '更顺');
    useStore.getState().setFeedbackNote('a', '按计划推进了');
    expect(useStore.getState().records[0].feedback).toBe('更顺');
    expect(useStore.getState().records[0].feedbackNote).toBe('按计划推进了');
  });

  it('countDue 只统计到期且未回填的记录', () => {
    const now = 1_800_000_000_000;
    const list = [
      rec('a', now - 1, null), // 到期未回填 → 计入
      rec('b', now - 1, '更顺'), // 已回填 → 不计
      rec('c', now + 1, null), // 未到期 → 不计
      rec('d', null, null), // 未设回看 → 不计
    ];
    expect(countDue(list, now)).toBe(1);
    expect(countDue(list, now)).toBeLessThanOrEqual(1);
  });

  it('clearRecords 清空全部记录；resetAll 恢复初始状态', () => {
    const s = useStore.getState();
    s.addCastRecord(rec('a', null));
    s.setCastGateAck(true);
    s.setMatter('测试所问');
    useStore.getState().clearRecords();
    expect(useStore.getState().records).toHaveLength(0);

    useStore.getState().setCastGateAck(true);
    useStore.getState().setMatter('测试所问');
    useStore.getState().resetAll();
    const after = useStore.getState();
    expect(after.castGateAck).toBe(false);
    expect(after.cast.matter).toBe('');
    expect(after.records).toHaveLength(0);
  });

  it('startQuiz 从第一道未作答题开始，答/跳过自动前进，取消跳过后可再答', () => {
    useStore.getState().startQuiz();
    expect(useStore.getState().quiz.idx).toBe(0);
    useStore.getState().skipQuestion();
    expect(useStore.getState().quiz.idx).toBe(1);
    expect(useStore.getState().quiz.answers[0]).toBe(-1);
    useStore.getState().prevQuestion();
    expect(useStore.getState().quiz.idx).toBe(0);
    useStore.getState().unskipQuestion();
    expect(0 in useStore.getState().quiz.answers).toBe(false);
    useStore.getState().answerQuestion(2);
    expect(useStore.getState().quiz.answers[0]).toBe(2);
    expect(useStore.getState().quiz.idx).toBe(1);
  });

  it('shared 标记：深链打开置 true；重新起卦（setCastResult）或 resetAll 后清为 false', () => {
    const c = castByNumbers(2, 7, 'number');
    useStore.getState().setCastResult(c);
    useStore.getState().setShared(true);
    expect(useStore.getState().shared).toBe(true);
    useStore.getState().setShared(false);
    expect(useStore.getState().shared).toBe(false);
    useStore.getState().setShared(true);
    useStore.getState().setCastResult(c);
    expect(useStore.getState().shared).toBe(false);
    useStore.getState().setShared(true);
    useStore.getState().resetAll();
    expect(useStore.getState().shared).toBe(false);
  });

  it('matter / castGateAck / cast.result 不会进入持久化层（partialize 裁剪）', () => {
    // 走真实 zustand persist 的 storage 写入路径：Node 下 setup.ts 注入了 MemoryStorage 到 globalThis.localStorage
    // zustand persist 包一层：{ state: ..., version: ... }
    const s = useStore.getState();
    s.addCastRecord(rec('probe', null));
    s.setMatter('我要问的事');
    s.setTopic('感情');
    s.setCastNum(0, 12);
    s.setCastGateAck(true);
    s.setShared(true);
    const raw = localStorage.getItem('wenxiang.v2');
    expect(raw).toBeTruthy();
    const envelope = JSON.parse(String(raw));
    const parsed = envelope.state ?? envelope;
    // 起卦草稿整体不再持久化（所问 / 话题 / 输入 / 诚心确认 / 结果 都不落盘）
    expect(parsed.cast).toBeUndefined();
    expect(parsed.castGateAck).toBeUndefined();
    expect(parsed.shared).toBeUndefined();
    expect(parsed.ageAck).toBeUndefined();
    expect(JSON.stringify(parsed)).not.toContain('我要问的事');
    // 业务字段仍在
    expect(Array.isArray(parsed.records)).toBe(true);
    expect(parsed.records.map((r: { id: string }) => r.id)).toContain('probe');
  });
});
