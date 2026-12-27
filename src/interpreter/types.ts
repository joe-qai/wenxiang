// AI 辅助表达（BYOK）类型：仅白名单服务方、事实层+规则层、严格 JSON 草稿、原因码。
import type { CastResult } from '../engine/meihua';
import type { Reading } from '../data/reading';

export type ProviderId = 'agnes' | 'deepseek' | 'qwen' | 'openai' | 'openrouter';

export type ReasonCode =
  | 'provider_blocked'
  | 'network' | 'timeout' | 'rate_limited' | 'auth'
  | 'schema_invalid' | 'word_blocked' | 'source_closed' | 'fact_mismatch'
  /** 用户主动取消（点击「取消生成」） */
  | 'cancelled';

/** 子话题（与规则层一致） */
export type TopicName = '工作' | '生活' | '感情' | '学习' | '人际沟通' | '其它';

/** 事实层：只含确定性卦象，不含所问之事、日期、问卷、设备信息 */
export interface InterpreterFactLayer {
  engineVersion: string;
  method: 'time' | 'report' | 'number' | 'share';
  ben: { no: number; name: string; upper: number; lower: number; lines: number[] };
  hu: { no: number; name: string; upper: number; lower: number };
  bian: { no: number; name: string; upper: number; lower: number };
  moving: number;
  tiYong: { tiName: string; tiWx: string; yongName: string; yongWx: string; rel: string; movingInLower: boolean };
  sourceIds: readonly string[];
}

/** 规则层：只含 buildReading 输出，不含任何用户自由文本 */
export interface InterpreterRuleLayer {
  topic: TopicName;
  baseReading: Pick<Reading, 'p0' | 'points' | 'sourceId' | 'gist' | 'advice'>;
  relTag: string;
  ruleSetVersion: string;
}

export interface InterpreterDraftSegment { text: string; sourceId: string; role: 'opening' | 'hint' | 'advice' }
export interface InterpreterDraft { schemaVersion: 1; segments: InterpreterDraftSegment[] }

/** 通过六步后处理后的 AI 结果（仅表达改写；事实与出处仍以规则/引擎为准） */
export interface AiResult {
  text: string;
  aiId: string;
  label: string;
  providerId: ProviderId;
  providerLabel: string;
  model: string;
  fromModel: true;
}

export type { CastResult, Reading };
