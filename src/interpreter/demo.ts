// AI 辅助表达 · 演示模式（BYOK 交互演示）
// 产品决策（2026-12-27）：启动 AI，自带 Key（BYOK）、不使用代理，先做 demo 演示，不实际请求 LLM。
// 合规边界：本模块不发起任何网络请求、不读取不保存 Key、不调用任何模型；
// 演示文案完全由本机规则层（Reading 的 gist / p0 / advice）改写生成，并经 A1 内容安全词表过滤。
import type { CastResult } from '../engine/meihua';
import type { Reading } from '../data/reading';
import { REL_TAG } from '../data/reading';
import { filterContent } from '../content/forbidden';

/** 仅演示模式：BYOK 交互演示，不做代理、不发真实模型请求。 */
export const AI_MODE = 'byok-demo' as const;
export const AI_ENABLED = true;
/** 显式标识：演示模式（非真实模型输出），避免把模板改写误标为 AI 生成内容。 */
export const AI_DEMO_LABEL = 'AI 辅助表达 · 演示模式';
export const AI_DEMO_BADGE = '演示 · 未调用模型';
export const AI_DEMO_NOTICE = '演示文案：由本机规则模板改写生成，未联网、未调用任何模型、未发送任何数据。';
/** About 页 BYOK 输入框旁告知：Key 输入不读取、不保存、不发送。 */
export const AI_BYOK_DEMO_NOTE = '演示环境：自带 Key 仅演示交互，输入内容不会被读取、保存或发送；本版本不使用代理、不调用任何模型。';

export interface AiDemoReading {
  /** 本机生成的演示文案（已过 A1 词表） */
  text: string;
  label: string;
  notice: string;
  /** 恒 false：演示模式没有任何模型输出 */
  fromModel: false;
}

/** 由确定性卦象与规则层解读，生成「AI 辅助表达（演示）」文案；纯函数、可重复、不联网。 */
export function buildAiDemo(cast: CastResult, reading: Reading): AiDemoReading {
  const rel = cast.tiYong.rel;
  const tag = REL_TAG[rel] || '';
  const gist = reading.gist || cast.ben.gist || '';
  const relPart = tag ? `${rel} · ${tag}` : rel;
  const raw = `换一种更口语的说法：这一卦是「${cast.ben.name}」，${gist}（${relPart}）${reading.p0}不妨先从这一小步做起：${reading.advice || ''}`;
  const checked = filterContent(raw, 'generated');
  const text = checked.blocked
    ? filterContent(reading.points.join(' '), 'generated').text
    : checked.text;
  return { text, label: AI_DEMO_LABEL, notice: AI_DEMO_NOTICE, fromModel: false };
}
