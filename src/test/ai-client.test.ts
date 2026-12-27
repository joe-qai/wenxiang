// BYOK 客户端与请求体：白名单端点、Key 只进 Authorization 头、错误归因、超时/取消、所问之事默认不发送。
import { describe, expect, it, beforeEach } from 'vitest';
import { castByNumbers } from '../engine/meihua';
import { buildReading } from '../data/reading';
import { buildRequestBody, MAX_OUTPUT_CHARS, AI_TEMPERATURE, AI_MAX_TOKENS, SYSTEM_PROMPT } from '../interpreter/prompt';
import { requestByok, BYOK_TIMEOUT_MS, type ByokConfig } from '../interpreter/client';
import { runAiRewrite } from '../interpreter/run';
import { useAi } from '../state/ai';
import type { ProviderId } from '../interpreter/types';

function fixture() {
  const cast = castByNumbers(2, 7, 'number');
  cast.topic = '工作';
  cast.matter = '这次要不要换工作？';
  const reading = buildReading(cast, '工作');
  return { cast, reading };
}
const cfg: ByokConfig = { providerId: 'agnes', model: 'agnes-2.5-flash', key: 'sk-test-secret-0001' };
const body = () => {
  const { cast, reading } = fixture();
  return buildRequestBody({ cast, reading, topic: '工作', allowMatter: false, matter: cast.matter });
};
const okJson = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
type FetchArgs = { url: string; init: RequestInit };
function stubFetch(handler: (a: FetchArgs) => Promise<Response>) {
  const calls: FetchArgs[] = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    const a = { url: String(url), init: init || {} };
    calls.push(a);
    return handler(a);
  }) as unknown as typeof fetch;
  return { fn, calls };
}

describe('BYOK 请求体：只含事实层 + 规则层；所问之事默认不附带', () => {
  it('开关关闭时不出现 matterForByok / 所问之事原文；请求体为严格 JSON 结构', () => {
    const b = body();
    const user = JSON.parse(b.messages[1].content);
    expect(b.messages[0].role).toBe('system');
    expect(b.messages[0].content).toBe(SYSTEM_PROMPT);
    expect(Object.keys(user).sort()).toEqual(['fact', 'rule', 'schemaVersion']);
    expect(user.schemaVersion).toBe(1);
    expect(JSON.stringify(user)).not.toContain('换工作');
    expect(JSON.stringify(b)).not.toContain('matterForByok');
    expect(b.temperature).toBe(AI_TEMPERATURE);
    expect(b.temperature).toBeLessThanOrEqual(0.4);
    expect(b.max_tokens).toBe(AI_MAX_TOKENS);
    expect(b.max_tokens).toBeLessThanOrEqual(350);
    expect(b.stream).toBe(false);
    expect(MAX_OUTPUT_CHARS).toBeLessThanOrEqual(260);
  });

  it('开关开启时附带 matterForByok（过 A1 输入词表）；空白所问之事不附带', () => {
    const { cast, reading } = fixture();
    const on = JSON.parse(buildRequestBody({ cast, reading, topic: '工作', allowMatter: true, matter: cast.matter }).messages[1].content);
    expect(on.matterForByok).toBe('这次要不要换工作？');
    const off = JSON.parse(buildRequestBody({ cast, reading, topic: '工作', allowMatter: false, matter: cast.matter }).messages[1].content);
    expect(off.matterForByok).toBeUndefined();
    const blank = JSON.parse(buildRequestBody({ cast, reading, topic: '工作', allowMatter: true, matter: '   ' }).messages[1].content);
    expect(blank.matterForByok).toBeUndefined();
  });

  it('不含日期时间、问卷答案、复盘文本或设备字段', () => {
    const { cast, reading } = fixture();
    const user = JSON.parse(buildRequestBody({ cast, reading, topic: '工作', allowMatter: true, matter: cast.matter }).messages[1].content);
    expect(Object.keys(user.fact).sort()).toEqual(['ben', 'bian', 'engineVersion', 'hu', 'method', 'moving', 'sourceIds', 'tiYong']);
    expect(Object.keys(user.rule).sort()).toEqual(['baseReading', 'relTag', 'ruleSetVersion', 'topic']);
    expect(Object.keys(user.rule.baseReading).sort()).toEqual(['advice', 'gist', 'p0', 'points', 'sourceId']);
    expect(JSON.stringify(user)).not.toMatch(/answers|feedback|device|location|Date\(|timestamp/i);
  });
});

describe('BYOK 客户端：白名单端点 + 错误归因 + 不泄露 Key', () => {
  it('成功：URL 为 Agnes 固定端点、POST、Authorization 只在本请求头、模型来自白名单', async () => {
    const { fn, calls } = stubFetch(async () => okJson('{"schemaVersion":1}'));
    const res = await requestByok(cfg, body(), { fetchImpl: fn });
    expect(res).toEqual({ ok: true, content: '{"schemaVersion":1}' });
    expect(calls.length).toBe(1);
    expect(calls[0].url).toBe('https://apihub.agnes-ai.com/v1/chat/completions');
    expect(calls[0].init.method).toBe('POST');
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers.Authorization).toBe('Bearer sk-test-secret-0001');
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.model).toBe('agnes-2.5-flash');
    expect(sent.stream).toBe(false);
    expect(BYOK_TIMEOUT_MS).toBe(20000);
  });

  it('服务方或模型不在白名单 → provider_blocked，且不发请求', async () => {
    const { fn, calls } = stubFetch(async () => okJson('{}'));
    const r1 = await requestByok({ ...cfg, providerId: 'evil' as ProviderId }, body(), { fetchImpl: fn });
    const r2 = await requestByok({ ...cfg, model: 'gpt-4o-mini' }, body(), { fetchImpl: fn });
    expect(r1).toEqual({ ok: false, reason: 'provider_blocked' });
    expect(r2).toEqual({ ok: false, reason: 'provider_blocked' });
    expect(calls.length).toBe(0);
  });

  it('空 Key → auth，不发请求', async () => {
    const { fn, calls } = stubFetch(async () => okJson('{}'));
    const r = await requestByok({ ...cfg, key: '   ' }, body(), { fetchImpl: fn });
    expect(r).toEqual({ ok: false, reason: 'auth' });
    expect(calls.length).toBe(0);
  });

  it('401/403 → auth；429 → rate_limited；其它非 2xx → network', async () => {
    const mk = (status: number) => stubFetch(async () => new Response('x', { status }));
    expect(await requestByok(cfg, body(), { fetchImpl: mk(401).fn })).toEqual({ ok: false, reason: 'auth' });
    expect(await requestByok(cfg, body(), { fetchImpl: mk(403).fn })).toEqual({ ok: false, reason: 'auth' });
    expect(await requestByok(cfg, body(), { fetchImpl: mk(429).fn })).toEqual({ ok: false, reason: 'rate_limited' });
    expect(await requestByok(cfg, body(), { fetchImpl: mk(500).fn })).toEqual({ ok: false, reason: 'network' });
  });

  it('响应非 JSON、缺 choices、content 非字符串或为空 → schema_invalid', async () => {
    const bad = [
      new Response('not-json', { status: 200 }),
      new Response(JSON.stringify({ choices: [] }), { status: 200 }),
      new Response(JSON.stringify({ choices: [{ message: { content: 123 } }] }), { status: 200 }),
      new Response(JSON.stringify({ choices: [{ message: { content: '   ' } }] }), { status: 200 }),
    ];
    for (const res of bad) {
      const { fn } = stubFetch(async () => res);
      expect(await requestByok(cfg, body(), { fetchImpl: fn })).toEqual({ ok: false, reason: 'schema_invalid' });
    }
  });

  it('网络异常 → network（错误对象不含 Key）', async () => {
    const { fn } = stubFetch(async () => { throw new TypeError('Failed to fetch'); });
    const r = await requestByok(cfg, body(), { fetchImpl: fn });
    expect(r).toEqual({ ok: false, reason: 'network' });
    expect(JSON.stringify(r)).not.toContain('sk-test');
  });

  it('超过超时时间 → timeout（AbortController 触发）', async () => {
    const { fn } = stubFetch(({ init }) => new Promise<Response>((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    }));
    const r = await requestByok(cfg, body(), { fetchImpl: fn, timeoutMs: 20 });
    expect(r).toEqual({ ok: false, reason: 'timeout' });
  });

  it('用户取消 → cancelled', async () => {
    const ctrl = new AbortController();
    const { fn } = stubFetch(({ init }) => new Promise<Response>((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    }));
    setTimeout(() => ctrl.abort(), 10);
    const r = await requestByok(cfg, body(), { fetchImpl: fn, signal: ctrl.signal, timeoutMs: 5000 });
    expect(r).toEqual({ ok: false, reason: 'cancelled' });
  });

  it('runAiRewrite 编排：成功返回过六步的结果；401 直接降级 auth', async () => {
    const { cast, reading } = fixture();
    const text = `这一卦是「${cast.ben.name}」，体用关系为「${cast.tiYong.rel}」。不妨先从记录当下开始。`;
    const content = JSON.stringify({ schemaVersion: 1, segments: [{ text, sourceId: 'wenxiang.advice.v1', role: 'opening' }] });
    const okStub = stubFetch(async () => okJson(content));
    const ok = await runAiRewrite({ cast, reading, topic: '工作', matter: cast.matter || '', allowMatter: false, cfg, fetchImpl: okStub.fn });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.result.text).toBe(text);
      expect(ok.result.aiId).toMatch(/^[0-9A-F]{8}$/);
      expect(ok.result.providerLabel).toBe('Agnes AI');
      expect(ok.result.model).toBe('agnes-2.5-flash');
      expect(ok.result.fromModel).toBe(true);
    }
    expect(JSON.stringify(okStub.calls[0].init.body)).not.toContain('换工作');
    const failStub = stubFetch(async () => new Response('', { status: 401 }));
    const fail = await runAiRewrite({ cast, reading, topic: '工作', matter: cast.matter || '', allowMatter: false, cfg, fetchImpl: failStub.fn });
    expect(fail).toEqual({ ok: false, reason: 'auth' });
  });
});

describe('AI 内存态（useAi）：Key 只存内存，默认 Agnes', () => {
  const fresh = {
    key: '', providerId: 'agnes' as ProviderId, model: 'agnes-2.5-flash', allowMatter: false,
    status: 'idle' as const, result: null, resultFor: '', reason: null,
  };
  beforeEach(() => { useAi.setState(fresh); });

  it('默认值：provider=agnes、model=agnes-2.5-flash、allowMatter=false、无 Key', () => {
    const s = useAi.getState();
    expect(s.providerId).toBe('agnes');
    expect(s.model).toBe('agnes-2.5-flash');
    expect(s.allowMatter).toBe(false);
    expect(s.key).toBe('');
    expect(s.status).toBe('idle');
  });

  it('保存/清除 Key 仅改内存；切换服务方重置模型并清空 Key 与旧结果', () => {
    useAi.getState().saveKey('  sk-mem-only-1  ');
    expect(useAi.getState().key).toBe('sk-mem-only-1');
    useAi.getState().setSuccess({
      text: 'x', aiId: 'A1B2C3D4', label: 'AI 辅助表达 · 内容经规则核对',
      providerId: 'agnes', providerLabel: 'Agnes AI', model: 'agnes-2.5-flash', fromModel: true,
    }, 'k1');
    expect(useAi.getState().status).toBe('success');
    useAi.getState().setProvider('deepseek');
    expect(useAi.getState().providerId).toBe('deepseek');
    expect(useAi.getState().model).toBe('deepseek-chat');
    expect(useAi.getState().key).toBe('');
    expect(useAi.getState().result).toBeNull();
    useAi.getState().saveKey('sk-ds');
    useAi.getState().clearKey();
    expect(useAi.getState().key).toBe('');
    // 非白名单模型不生效
    useAi.getState().setModel('agnes-2.5-flash');
    expect(useAi.getState().model).toBe('deepseek-chat');
    useAi.getState().setModel('deepseek-chat');
    expect(useAi.getState().model).toBe('deepseek-chat');
  });

  it('allowMatter 默认关；失败记录原因码；resetResult 清结果', () => {
    expect(useAi.getState().allowMatter).toBe(false);
    useAi.getState().setLoading('k1');
    expect(useAi.getState().status).toBe('loading');
    useAi.getState().setFailure('rate_limited', 'k1');
    expect(useAi.getState().status).toBe('fallback');
    expect(useAi.getState().reason).toBe('rate_limited');
    expect(useAi.getState().resultFor).toBe('k1');
    useAi.getState().resetResult();
    expect(useAi.getState().result).toBeNull();
    expect(useAi.getState().status).toBe('idle');
  });
});
