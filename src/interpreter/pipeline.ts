// 六步后处理：Schema → A1 词表 → 出处闭包 → 事实一致性 → AI 标识 → 交付/降级。
// 任一步失败返回原因码，由界面提示并保留规则模板；绝不打印 Key / prompt / 原始响应 / 所问之事。
import { guardGeneratedOutput } from '../content/forbidden';
import { HEX_BY_KEY } from '../engine/meihua';
import { AI_LABEL, ALLOWED_SOURCE_IDS, MAX_OUTPUT_CHARS } from './prompt';
import { aiCastKey } from './castKey';
import { REASON_TEXT, reasonText } from './labels';
import { getProvider } from './providers';
import type {
  AiResult, CastResult, InterpreterDraft, InterpreterDraftSegment, ProviderId, ReasonCode,
} from './types';

export { aiCastKey, REASON_TEXT, reasonText };

const ROLES: ReadonlyArray<InterpreterDraftSegment['role']> = ['opening', 'hint', 'advice'];
const REL_TERMS = ['比和', '体克用', '用生体', '体生用', '用克体'];
// 「百分百 / 100%」等 L2 词已在第 2 步 guardGeneratedOutput 拦截；这里补充第 2 步会改写的绝对化说法之外仍可能残留的词。
const ABSOLUTE_TERMS = ['一定', '必然', '绝对', '肯定', '必定', '注定', '铁定', '毫无疑问'];
const ALL_HEX_NAMES: string[] = Array.from(new Set(Object.values(HEX_BY_KEY).map((h) => h.name)));

/** 稳定内容编号（8 位十六进制）：同一卦与文案 → 同一编号，便于核对与复制。 */
export function aiIdOf(text: string, cast: CastResult): string {
  let h = 2166136261;
  const s = `${cast.ben.no}.${cast.moving}.${text}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (`00000000${(h >>> 0).toString(16).toUpperCase()}`).slice(-8);
}

/** 去掉可能的 ```json 围栏与首尾空白。 */
export function stripFences(raw: string): string {
  let s = (raw || '').trim();
  const m = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(s);
  if (m) s = m[1].trim();
  return s;
}

/** 第 1 步 Schema：严格校验草稿结构；失败返回 null。 */
export function parseDraft(raw: string): InterpreterDraft | null {
  let data: unknown;
  try { data = JSON.parse(stripFences(raw)); } catch { return null; }
  const d = data as Partial<InterpreterDraft> | null;
  if (!d || typeof d !== 'object' || d.schemaVersion !== 1 || !Array.isArray(d.segments)) return null;
  if (d.segments.length < 1 || d.segments.length > 3) return null;
  const segs: InterpreterDraftSegment[] = [];
  let total = 0;
  for (const rawSeg of d.segments) {
    const s = rawSeg as Partial<InterpreterDraftSegment> | null;
    if (!s || typeof s !== 'object') return null;
    if (typeof s.text !== 'string') return null;
    const text = s.text.trim();
    if (!text) return null;
    if (/[<>]/.test(text)) return null;
    if (typeof s.sourceId !== 'string') return null;
    if (typeof s.role !== 'string' || !ROLES.includes(s.role as InterpreterDraftSegment['role'])) return null;
    total += text.length;
    if (total > MAX_OUTPUT_CHARS) return null;
    segs.push({ text, sourceId: s.sourceId, role: s.role as InterpreterDraftSegment['role'] });
  }
  return { schemaVersion: 1, segments: segs };
}

/** 第 4 步事实一致性：卦名/关系词/数字/绝对化表述必须与 CastResult 一致。 */
export function factConsistent(text: string, cast: CastResult): boolean {
  if (ABSOLUTE_TERMS.some((w) => text.includes(w))) return false;
  const allowedNames = new Set([cast.ben.name, cast.hu.name, cast.bian.name]);
  for (const name of ALL_HEX_NAMES) {
    if (name.length >= 2 && text.includes(name) && !allowedNames.has(name)) return false;
  }
  const rel = cast.tiYong.rel;
  for (const r of REL_TERMS) {
    if (r !== rel && text.includes(r)) return false;
  }
  const allowedNums = new Set([cast.ben.no, cast.hu.no, cast.bian.no, cast.moving]);
  const nums = text.match(/[0-9]+/g) || [];
  for (const n of nums) {
    if (!allowedNums.has(Number(n))) return false;
  }
  return true;
}

export type ProcessOutcome = { ok: true; result: AiResult } | { ok: false; reason: ReasonCode };

/** 第 1–6 步流水线（除网络/解析外不产生副作用）。 */
export function processDraft(
  raw: string,
  cast: CastResult,
  cfg: { providerId: ProviderId; model: string },
): ProcessOutcome {
  // 1. Schema
  const draft = parseDraft(raw);
  if (!draft) return { ok: false, reason: 'schema_invalid' };

  // 2. A1 词表（保留三级中性改写）
  const joined = draft.segments.map((s) => s.text).join(' ');
  const checked = guardGeneratedOutput(joined);
  if (checked.blocked) return { ok: false, reason: 'word_blocked' };
  const text = checked.text.trim();
  if (!text) return { ok: false, reason: 'schema_invalid' };

  // 3. 出处闭包：每段 sourceId 必须属于输入白名单且已登记
  for (const seg of draft.segments) {
    if (!ALLOWED_SOURCE_IDS.includes(seg.sourceId) || !seg.sourceId.startsWith('wenxiang.')) {
      return { ok: false, reason: 'source_closed' };
    }
  }

  // 4. 事实一致性
  if (!factConsistent(text, cast)) return { ok: false, reason: 'fact_mismatch' };

  // 5–6. AI 标识 + 交付
  const provider = getProvider(cfg.providerId);
  return {
    ok: true,
    result: {
      text,
      aiId: aiIdOf(text, cast),
      label: AI_LABEL,
      providerId: cfg.providerId,
      providerLabel: provider?.label || cfg.providerId,
      model: cfg.model,
      fromModel: true,
    },
  };
}
