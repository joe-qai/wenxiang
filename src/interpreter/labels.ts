// AI 辅助表达的轻量常量（标签 / 原因码提示 / 服务方展示名）：进首屏入口也不增加体积；
// 重模块（提示词、客户端、六步后处理）按需动态加载，不进入入口包。
import type { ProviderId, ReasonCode } from './types';

export const AI_LABEL = 'AI 辅助表达 · 内容经规则核对';

/** 原因码 → 非阻断提示文案（不含 Key/prompt/原始响应/所问之事）。 */
export const REASON_TEXT: Record<ReasonCode, string> = {
  provider_blocked: '该服务方或模型不在白名单，未发起请求；已保留规则模板',
  network: '网络不可用或该服务无法直连，已保留规则模板',
  timeout: '生成超时，已保留规则模板',
  rate_limited: '模型方限流，请稍后再试；已保留规则模板',
  auth: 'Key 无效或无权限，请到「关于」检查；已保留规则模板',
  schema_invalid: 'AI 返回格式不合规，已保留规则模板',
  word_blocked: 'AI 文案未通过内容校验，已保留规则模板',
  source_closed: 'AI 文案出处无法核对，已保留规则模板',
  fact_mismatch: 'AI 文案与卦象事实不一致，已保留规则模板',
  cancelled: '已取消生成，已保留规则模板',
};
export function reasonText(r: ReasonCode): string { return REASON_TEXT[r] || REASON_TEXT.network; }

/** 演示默认服务方：Agnes AI（与 providers.ts 白名单同步，测试断言）。 */
export const DEFAULT_PROVIDER_ID: ProviderId = 'agnes';
/** 各服务方可选模型（与 providers.ts 白名单共用同一常量）。 */
export const PROVIDER_MODELS: Record<ProviderId, readonly string[]> = {
  agnes: ['agnes-2.5-flash', 'agnes-3.0-flash', 'agnes-3.0-pro'],
  deepseek: ['deepseek-chat'],
  qwen: ['qwen-plus'],
  openai: ['gpt-4o-mini'],
  openrouter: ['openai/gpt-4o-mini'],
};
/** 各服务方默认模型。 */
export const DEFAULT_MODELS: Record<ProviderId, string> = {
  agnes: 'agnes-2.5-flash',
  deepseek: 'deepseek-chat',
  qwen: 'qwen-plus',
  openai: 'gpt-4o-mini',
  openrouter: 'openai/gpt-4o-mini',
};

/** 服务方展示名（与 providers.ts 白名单一致；测试断言两边同步）。 */
export const PROVIDER_LABELS: Record<ProviderId, string> = {
  agnes: 'Agnes AI',
  deepseek: 'DeepSeek',
  qwen: '通义千问（DashScope 兼容）',
  openai: 'OpenAI',
  openrouter: 'OpenRouter',
};
