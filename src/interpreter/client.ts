// BYOK 直连客户端（浏览器 → 白名单模型方）：无代理、无服务端、无日志。
// 安全：端点来自白名单常量；Key 只放进本次请求的 Authorization 头；不打印 Key/响应原文。
import { getProvider, resolveModel } from './providers';
import type { ProviderId, ReasonCode } from './types';
import type { RequestBody } from './prompt';

export interface ByokConfig { providerId: ProviderId; model: string; key: string }
export type ClientResult = { ok: true; content: string } | { ok: false; reason: ReasonCode };
export const BYOK_TIMEOUT_MS = 20000;

/**
 * 发起一次 BYOK 请求（每次点击最多 1 次）：
 * - 服务方/模型不在白名单 → provider_blocked（不发请求）
 * - 401/403 → auth；429 → rate_limited；其它非 2xx → network
 * - AbortError → timeout；网络/CORS 抛错 → network
 * - 响应不是 `choices[0].message.content` 字符串 → schema_invalid
 */
export async function requestByok(
  cfg: ByokConfig,
  body: RequestBody,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<ClientResult> {
  const p = getProvider(cfg.providerId);
  const model = resolveModel(cfg.providerId, cfg.model);
  if (!p || !model) return { ok: false, reason: 'provider_blocked' };
  const key = (cfg.key || '').trim();
  if (!key) return { ok: false, reason: 'auth' };
  if (opts.signal?.aborted) return { ok: false, reason: 'cancelled' };

  const fetchImpl = opts.fetchImpl ?? fetch;
  const ctrl = new AbortController();
  let cancelled = false;
  const onCancel = () => { cancelled = true; ctrl.abort(); };
  opts.signal?.addEventListener('abort', onCancel, { once: true });
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? BYOK_TIMEOUT_MS);
  try {
    const res = await fetchImpl(p.endpoint, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ ...body, model }),
    });
    if (res.status === 401 || res.status === 403) return { ok: false, reason: 'auth' };
    if (res.status === 429) return { ok: false, reason: 'rate_limited' };
    if (!res.ok) return { ok: false, reason: 'network' };
    let data: unknown;
    try { data = await res.json(); } catch { return { ok: false, reason: 'schema_invalid' }; }
    const content = (data as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) return { ok: false, reason: 'schema_invalid' };
    return { ok: true, content };
  } catch (e) {
    if (cancelled) return { ok: false, reason: 'cancelled' };
    const name = (e as { name?: string } | null)?.name;
    if (name === 'AbortError') return { ok: false, reason: 'timeout' };
    return { ok: false, reason: 'network' };
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onCancel);
  }
}
