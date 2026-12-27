// AI 辅助表达（BYOK）内存态：Key 只存内存（不写 localStorage / sessionStorage），刷新即失效。
// 注意：本 store 不使用 persist 中间件；不记录 Key 以外的敏感日志。
import { create } from 'zustand';
// 只依赖轻量常量模块（不引入 providers/客户端/提示词），保证本 store 不把 BYOK 重模块带进首屏入口。
import { DEFAULT_MODELS, DEFAULT_PROVIDER_ID, PROVIDER_LABELS, PROVIDER_MODELS } from '../interpreter/labels';
import type { AiResult, ProviderId, ReasonCode } from '../interpreter/types';

export type AiStatus = 'idle' | 'loading' | 'success' | 'fallback';

interface AiState {
  /** 内存中的 BYOK Key（刷新即失效；不落盘） */
  key: string;
  providerId: ProviderId;
  model: string;
  /** 二级开关：默认关；开启需二次确认（界面负责） */
  allowMatter: boolean;
  status: AiStatus;
  result: AiResult | null;
  /** 结果对应的卦象签名；与当前卦不一致时不显示旧结果 */
  resultFor: string;
  reason: ReasonCode | null;

  setProvider: (id: ProviderId) => void;
  setModel: (m: string) => void;
  saveKey: (k: string) => void;
  clearKey: () => void;
  setAllowMatter: (v: boolean) => void;
  setLoading: (forKey: string) => void;
  setSuccess: (r: AiResult, forKey: string) => void;
  setFailure: (reason: ReasonCode, forKey: string) => void;
  resetResult: () => void;
}

const defaultModel = DEFAULT_MODELS[DEFAULT_PROVIDER_ID] || 'agnes-2.5-flash';

export const useAi = create<AiState>((set) => ({
  key: '',
  providerId: DEFAULT_PROVIDER_ID,
  model: defaultModel,
  allowMatter: false,
  status: 'idle',
  result: null,
  resultFor: '',
  reason: null,

  setProvider: (id) => {
    if (!PROVIDER_LABELS[id]) return;
    // 切换服务方同时清空 Key（Key 与提供方绑定，避免把上一家的 Key 发给另一家）
    set({ providerId: id, model: DEFAULT_MODELS[id], key: '', result: null, resultFor: '', status: 'idle', reason: null });
  },
  setModel: (m) => set((s) => {
    // 模型必须在所选服务方的白名单列表内（与 providers.ts 共用同一常量）
    if (!PROVIDER_MODELS[s.providerId]?.includes(m)) return s;
    return { model: m, result: null, resultFor: '', status: 'idle', reason: null };
  }),
  saveKey: (k) => set({ key: (k || '').trim(), result: null, resultFor: '', status: 'idle', reason: null }),
  clearKey: () => set({ key: '', result: null, resultFor: '', status: 'idle', reason: null }),
  setAllowMatter: (v) => set({ allowMatter: !!v }),
  setLoading: (forKey) => set({ status: 'loading', result: null, resultFor: forKey, reason: null }),
  setSuccess: (r, forKey) => set({ status: 'success', result: r, resultFor: forKey, reason: null }),
  setFailure: (reason, forKey) => set({ status: 'fallback', result: null, resultFor: forKey, reason }),
  resetResult: () => set({ result: null, resultFor: '', status: 'idle', reason: null }),
}));
