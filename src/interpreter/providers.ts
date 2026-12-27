// BYOK 模型白名单（产品常量）：5 家 OpenAI 兼容端点，不支持任意自定义 URL。
// 演示默认服务方为 Agnes AI（apihub.agnes-ai.com，OpenAI 兼容）。
// 展示名/模型列表在 labels.ts（轻量常量，首屏 store 可用）；本文件补充端点/域名/控制台。
// 每家是否允许浏览器直连（CORS）以实测为准；本文件同时是 CSP connect-src 的唯一事实源。
import type { ProviderId } from './types';
import { DEFAULT_MODELS, DEFAULT_PROVIDER_ID, PROVIDER_LABELS, PROVIDER_MODELS } from './labels';

export { DEFAULT_PROVIDER_ID };

export interface ProviderDef {
  id: ProviderId;
  label: string;
  /** OpenAI 兼容 chat/completions 完整端点（固定常量，不接受用户输入） */
  endpoint: string;
  host: string;
  models: readonly string[];
  defaultModel: string;
  /** 控制台入口：仅作文字说明展示，页面不请求 */
  consoleHost: string;
  note?: string;
}

export const AI_PROVIDERS: readonly ProviderDef[] = [
  {
    id: 'agnes',
    label: PROVIDER_LABELS.agnes,
    endpoint: 'https://apihub.agnes-ai.com/v1/chat/completions',
    host: 'apihub.agnes-ai.com',
    models: PROVIDER_MODELS.agnes,
    defaultModel: DEFAULT_MODELS.agnes,
    consoleHost: 'platform.agnes-ai.com',
    note: '演示默认服务方',
  },
  {
    id: 'deepseek',
    label: PROVIDER_LABELS.deepseek,
    endpoint: 'https://api.deepseek.com/chat/completions',
    host: 'api.deepseek.com',
    models: PROVIDER_MODELS.deepseek,
    defaultModel: DEFAULT_MODELS.deepseek,
    consoleHost: 'platform.deepseek.com',
  },
  {
    id: 'qwen',
    label: PROVIDER_LABELS.qwen,
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    host: 'dashscope.aliyuncs.com',
    models: PROVIDER_MODELS.qwen,
    defaultModel: DEFAULT_MODELS.qwen,
    consoleHost: 'bailian.console.aliyun.com',
  },
  {
    id: 'openai',
    label: PROVIDER_LABELS.openai,
    endpoint: 'https://api.openai.com/v1/chat/completions',
    host: 'api.openai.com',
    models: PROVIDER_MODELS.openai,
    defaultModel: DEFAULT_MODELS.openai,
    consoleHost: 'platform.openai.com',
  },
  {
    id: 'openrouter',
    label: PROVIDER_LABELS.openrouter,
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    host: 'openrouter.ai',
    models: PROVIDER_MODELS.openrouter,
    defaultModel: DEFAULT_MODELS.openrouter,
    consoleHost: 'openrouter.ai/keys',
  },
];

export function getProvider(id: string): ProviderDef | undefined {
  return AI_PROVIDERS.find((p) => p.id === id);
}

/** 服务方 + 模型必须在白名单内；返回规范化模型名，否则 null。 */
export function resolveModel(providerId: string, model: string): string | null {
  const p = getProvider(providerId);
  if (!p) return null;
  return p.models.includes(model) ? model : null;
}

/** 端点必须是白名单里的固定端点之一。 */
export function isAllowedEndpoint(url: string): boolean {
  return AI_PROVIDERS.some((p) => p.endpoint === url);
}

/** CSP connect-src 允许的源（由白名单派生）。 */
export const AI_CONNECT_SRC: readonly string[] = Array.from(new Set(AI_PROVIDERS.map((p) => `https://${p.host}`)));
