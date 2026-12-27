// BYOK 模型白名单：5 家 OpenAI 兼容端点，演示默认 Agnes AI；任意自定义 URL 一律拒绝。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as LABELS from '../interpreter/labels';
import {
  AI_CONNECT_SRC, AI_PROVIDERS, DEFAULT_PROVIDER_ID, getProvider, isAllowedEndpoint, resolveModel,
} from '../interpreter/providers';

describe('BYOK 模型白名单（5 家 · 演示默认 Agnes AI）', () => {
  it('恰有 5 家白名单；Agnes 为演示默认且排第一；端点均为 https 固定地址', () => {
    expect(AI_PROVIDERS.length).toBe(5);
    expect(DEFAULT_PROVIDER_ID).toBe('agnes');
    expect(AI_PROVIDERS[0].id).toBe('agnes');
    expect(AI_PROVIDERS.map((p) => p.id)).toEqual(['agnes', 'deepseek', 'qwen', 'openai', 'openrouter']);
    for (const p of AI_PROVIDERS) {
      expect(p.endpoint.startsWith('https://')).toBe(true);
      expect(p.endpoint.endsWith('/chat/completions')).toBe(true);
      expect(p.models.length).toBeGreaterThan(0);
      expect(p.models).toContain(p.defaultModel);
      expect(p.endpoint).toContain(p.host);
    }
    const agnes = getProvider('agnes')!;
    expect(agnes.endpoint).toBe('https://apihub.agnes-ai.com/v1/chat/completions');
    expect(agnes.defaultModel).toBe('agnes-2.5-flash');
    expect(agnes.models).toContain('agnes-3.0-pro');
  });

  it('轻量常量（labels.ts）与白名单完全同步：默认服务方、默认模型、模型列表、展示名', () => {
    expect(DEFAULT_PROVIDER_ID).toBe(LABELS.DEFAULT_PROVIDER_ID);
    for (const p of AI_PROVIDERS) {
      expect(LABELS.PROVIDER_LABELS[p.id]).toBe(p.label);
      expect(LABELS.DEFAULT_MODELS[p.id]).toBe(p.defaultModel);
      expect([...LABELS.PROVIDER_MODELS[p.id]]).toEqual([...p.models]);
      expect(p.models).toContain(p.defaultModel);
    }
  });

  it('只允许白名单内端点；任意自定义地址一律拒绝', () => {
    for (const p of AI_PROVIDERS) expect(isAllowedEndpoint(p.endpoint)).toBe(true);
    expect(isAllowedEndpoint('https://evil.example.com/v1/chat/completions')).toBe(false);
    expect(isAllowedEndpoint('http://apihub.agnes-ai.com/v1/chat/completions')).toBe(false);
    expect(isAllowedEndpoint('https://apihub.agnes-ai.com/v1/chat/completions?x=1')).toBe(false);
    expect(isAllowedEndpoint('')).toBe(false);
  });

  it('服务方与模型只能来自白名单配对', () => {
    expect(resolveModel('agnes', 'agnes-2.5-flash')).toBe('agnes-2.5-flash');
    expect(resolveModel('deepseek', 'deepseek-chat')).toBe('deepseek-chat');
    expect(resolveModel('deepseek', 'agnes-2.5-flash')).toBeNull();
    expect(resolveModel('agnes', 'gpt-4o-mini')).toBeNull();
    expect(resolveModel('unknown', 'deepseek-chat')).toBeNull();
    expect(getProvider('unknown')).toBeUndefined();
  });

  it('CSP 的 connect-src 与白名单域名一一对应（index.html 同步，且无其它外域）', () => {
    expect(AI_CONNECT_SRC.length).toBe(5);
    expect([...AI_CONNECT_SRC].sort()).toEqual([
      'https://api.deepseek.com', 'https://api.openai.com', 'https://apihub.agnes-ai.com',
      'https://dashscope.aliyuncs.com', 'https://openrouter.ai',
    ]);
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const m = /content="([^"]*connect-src[^"]*)"/.exec(html);
    expect(m).toBeTruthy();
    const directive = /connect-src ([^;]+);/.exec(m![1])![1];
    const hosts = directive.trim().split(/\s+/).filter((x) => x !== "'self'").sort();
    expect(hosts).toEqual([...AI_CONNECT_SRC].sort());
    expect(html).toContain("default-src 'self'");
    expect(html).toContain("script-src 'self'");
    expect(html).toContain("object-src 'none'");
  });
});
