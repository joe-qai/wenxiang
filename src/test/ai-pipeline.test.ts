// 六步后处理：Schema → A1 词表 → 出处闭包 → 事实一致性 → AI 标识 → 交付/降级。
import { describe, expect, it } from 'vitest';
import { castByNumbers, HEX_BY_KEY } from '../engine/meihua';
import { buildReading } from '../data/reading';
import {
  aiCastKey, aiIdOf, factConsistent, parseDraft, processDraft, reasonText, stripFences, REASON_TEXT,
} from '../interpreter/pipeline';
import { AI_LABEL, ALLOWED_SOURCE_IDS } from '../interpreter/prompt';
import { buildRequestBody } from '../interpreter/prompt';
import type { CastResult } from '../interpreter/types';

const cast = (() => {
  const c = castByNumbers(2, 7, 'number');
  c.topic = '工作';
  return c;
})();
const okText = `这一卦是「${cast.ben.name}」，体用关系为「${cast.tiYong.rel}」。不妨先从记录当下开始。`;
const draft = (text: string, sourceId = 'wenxiang.advice.v1', role = 'opening') =>
  JSON.stringify({ schemaVersion: 1, segments: [{ text, sourceId, role }] });
const cfg = { providerId: 'agnes' as const, model: 'agnes-2.5-flash' };
const someOtherHexName = () => Array.from(new Set(Object.values(HEX_BY_KEY).map((h) => h.name)))
  .find((n) => n.length >= 2 && n !== cast.ben.name && n !== cast.hu.name && n !== cast.bian.name) as string;

describe('第 1 步 Schema：严格 JSON 草稿（可剥离代码围栏）', () => {
  it('接受合法草稿与带 ```json 围栏的草稿', () => {
    expect(parseDraft(draft(okText))).not.toBeNull();
    expect(parseDraft('```json\n' + draft(okText) + '\n```')).not.toBeNull();
    expect(parseDraft(stripFences('```\n' + draft(okText) + '\n```'))).not.toBeNull();
  });

  it('拒绝非法结构：非 JSON、schemaVersion 错、段数越界、含 HTML、超长、角色/出处类型错', () => {
    expect(parseDraft('not json')).toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 1, segments: [{ text: okText, sourceId: ['x'].join(''), role: 'opening' }] }))).not.toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 2, segments: [{ text: okText, sourceId: 'wenxiang.advice.v1', role: 'opening' }] }))).toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 1, segments: [] }))).toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 1, segments: Array.from({ length: 4 }, () => ({ text: '好', sourceId: 'wenxiang.advice.v1', role: 'hint' })) }))).toBeNull();
    expect(parseDraft(draft('<b>加粗</b>'))).toBeNull();
    expect(parseDraft(draft('好'.repeat(260)))).toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 1, segments: [{ text: okText, sourceId: 'wenxiang.advice.v1', role: 'other' }] }))).toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 1, segments: [{ text: '  ', sourceId: 'wenxiang.advice.v1', role: 'opening' }] }))).toBeNull();
    expect(parseDraft(JSON.stringify({ schemaVersion: 1, segments: [{ text: okText, role: 'opening' }] }))).toBeNull();
  });
});

describe('第 2–4 步：A1 词表 / 出处闭包 / 事实一致性', () => {
  it('第 2 步 A1：一/二级词命中 → word_blocked；三级绝对化按映射改写后通过', () => {
    const blocked = processDraft(draft('这一卦有血光之灾，要小心。'), cast, cfg);
    expect(blocked).toEqual({ ok: false, reason: 'word_blocked' });
    const l3 = processDraft(draft(`这一卦是「${cast.ben.name}」，体用关系为「${cast.tiYong.rel}」，接下来一定会顺利。`), cast, cfg);
    expect(l3.ok).toBe(true);
    if (l3.ok) { expect(l3.result.text).toContain('倾向于'); expect(l3.result.text).not.toContain('一定会'); }
  });

  it('第 3 步 出处闭包：sourceId 必须在登记白名单内（wenxiang.advice.v1）', () => {
    expect(ALLOWED_SOURCE_IDS).toEqual(['wenxiang.advice.v1']);
    expect(processDraft(draft(okText, 'evil.source'), cast, cfg)).toEqual({ ok: false, reason: 'source_closed' });
    expect(processDraft(draft(okText, 'wenxiang.other.v1'), cast, cfg)).toEqual({ ok: false, reason: 'source_closed' });
    expect(processDraft(draft(okText, 'wenxiang.advice.v1'), cast, cfg).ok).toBe(true);
  });

  it('第 4 步 事实一致性：卦名只能本/互/变；关系词唯一；数字白名单；拒绝绝对化', () => {
    expect(factConsistent(okText, cast)).toBe(true);
    expect(processDraft(draft(`这一卦是「${someOtherHexName()}」。`), cast, cfg)).toEqual({ ok: false, reason: 'fact_mismatch' });
    const otherRel = ['比和', '体克用', '用生体', '体生用', '用克体'].find((r) => r !== cast.tiYong.rel)!;
    expect(processDraft(draft(`这一卦体用关系为「${otherRel}」。`), cast, cfg)).toEqual({ ok: false, reason: 'fact_mismatch' });
    expect(processDraft(draft(`这一卦是「${cast.ben.name}」，第 42 天见分晓。`), cast, cfg)).toEqual({ ok: false, reason: 'fact_mismatch' });
    expect(factConsistent(`这一卦是「${cast.ben.name}」，肯定能成。`, cast)).toBe(false);
    expect(factConsistent(`这一卦是「${cast.ben.name}」，毫无疑问。`, cast)).toBe(false);
    // 允许出现本/互/变卦名与动爻数字
    expect(factConsistent(`本卦「${cast.ben.name}」、互卦「${cast.hu.name}」、变卦「${cast.bian.name}」，动第 ${cast.moving} 爻。`, cast)).toBe(true);
  });
});

describe('第 5–6 步：AI 标识 + 交付', () => {
  it('成功：固定标识、8 位编号、提供方/模型、fromModel=true；编号稳定', () => {
    const out = processDraft(draft(okText), cast, cfg);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.text).toBe(okText);
    expect(out.result.label).toBe(AI_LABEL);
    expect(out.result.label).toContain('AI 辅助表达');
    expect(out.result.aiId).toMatch(/^[0-9A-F]{8}$/);
    expect(out.result.aiId).toBe(aiIdOf(okText, cast));
    expect(out.result.providerId).toBe('agnes');
    expect(out.result.providerLabel).toBe('Agnes AI');
    expect(out.result.model).toBe('agnes-2.5-flash');
    expect(out.result.fromModel).toBe(true);
    // 围栏与多段：输出一致（多段拼接以空格连接）
    const fenced = processDraft('```json\n' + draft(okText) + '\n```', cast, cfg);
    expect(fenced.ok && fenced.result.aiId).toBe(out.result.aiId);
    const multi = processDraft(JSON.stringify({ schemaVersion: 1, segments: [
      { text: `这一卦是「${cast.ben.name}」。`, sourceId: 'wenxiang.advice.v1', role: 'opening' },
      { text: `体用关系为「${cast.tiYong.rel}」。`, sourceId: 'wenxiang.advice.v1', role: 'hint' },
    ] }), cast, cfg);
    expect(multi.ok).toBe(true);
    if (multi.ok) expect(multi.result.text).toBe(`这一卦是「${cast.ben.name}」。 体用关系为「${cast.tiYong.rel}」。`);
    // 不同卦象或文案 → 不同编号
    expect(aiIdOf(okText + '！', cast)).not.toBe(out.result.aiId);
  });

  it('每个原因码都有非阻断提示文案，且不含 Key/prompt/原文', () => {
    for (const [code, text] of Object.entries(REASON_TEXT)) {
      expect(text.length).toBeGreaterThan(8);
      expect(text).not.toMatch(/sk-|Bearer|prompt/i);
      expect(reasonText(code as keyof typeof REASON_TEXT)).toBe(text);
    }
    expect(REASON_TEXT.schema_invalid).toContain('格式不合规');
    expect(REASON_TEXT.cancelled).toContain('已取消');
  });

  it('aiCastKey 随本卦/动爻/话题变化', () => {
    expect(aiCastKey(cast)).toBe(aiCastKey(cast));
    expect(aiCastKey(cast)).toMatch(/^31\.\d+\.[01]{6}\.工作$/);
    const other = castByNumbers(3, 5, 'number') as CastResult;
    other.topic = '工作';
    expect(aiCastKey(other)).not.toBe(aiCastKey(cast));
  });

  it('请求体不含日期/时间/问卷：与 buildRequestBody 一致（经 run 传递）', () => {
    const rd = buildReading(cast, '工作');
    const b = buildRequestBody({ cast, reading: rd, topic: '工作', allowMatter: false });
    expect(b.messages[1].content).not.toContain('这次要不要换工作');
  });
});
