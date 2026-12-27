// 结果与当前卦象的匹配签名（轻量纯函数，进首屏入口也无依赖）。
import type { CastResult } from './types';

/** 卦象 + 动爻 + 爻线 + 话题 的签名：AI 结果只在同一签名下展示/保存。 */
export function aiCastKey(cast: CastResult): string {
  return `${cast.ben.no}.${cast.moving}.${cast.ben.lines.join('')}.${cast.topic || ''}`;
}
