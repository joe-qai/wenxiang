// 一次 AI 改写的编排：构造请求体（白名单 + 默认不含所问之事）→ BYOK 请求 → 六步后处理。
import { buildRequestBody } from './prompt';
import { requestByok, type ByokConfig } from './client';
import { processDraft, type ProcessOutcome } from './pipeline';
import type { Reading } from '../data/reading';
import type { CastResult } from './types';

export interface RunAiArgs {
  cast: CastResult;
  reading: Reading;
  topic: string;
  matter: string;
  allowMatter: boolean;
  cfg: ByokConfig;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function runAiRewrite(args: RunAiArgs): Promise<ProcessOutcome> {
  const body = buildRequestBody({
    cast: args.cast, reading: args.reading, topic: args.topic,
    allowMatter: args.allowMatter, matter: args.matter,
  });
  const resp = await requestByok(args.cfg, body, { fetchImpl: args.fetchImpl, timeoutMs: args.timeoutMs, signal: args.signal });
  if (!resp.ok) return { ok: false, reason: resp.reason };
  return processDraft(resp.content, args.cast, { providerId: args.cfg.providerId, model: args.cfg.model });
}
