// 提示词与请求体构造：只允许事实层 + 规则层；所问之事仅在二级开关开启时附带。
import { SOURCES } from '../data/sources';
import { REL_TAG } from '../data/reading';
import { filterContent } from '../content/forbidden';
import type { Reading } from '../data/reading';
import { AI_LABEL } from './labels';
import type {
  CastResult, InterpreterFactLayer, InterpreterRuleLayer, TopicName,
} from './types';

export { AI_LABEL };
export const MAX_OUTPUT_CHARS = 240;
export const ALLOWED_SOURCE_IDS: readonly string[] = [SOURCES.advice.id];
export const RULE_SET_VERSION = 'rules.v1';
export const AI_TEMPERATURE = 0.3;
export const AI_MAX_TOKENS = 350;

export interface ChatMessage { role: 'system' | 'user'; content: string }
export interface RequestBody {
  model?: string;
  messages: ChatMessage[];
  temperature: number;
  max_tokens: number;
  stream: false;
}

/** 系统提示：只改写表达，不新增事实、不做定性推断；严格 JSON。 */
export const SYSTEM_PROMPT = [
  '你是「问象 Wenxiang」的辅助表达助手。你的唯一任务：把输入 JSON 里的规则层解读（rule）改写成更口语、更顺畅的一段中文，便于自我复盘。',
  '必须遵守：',
  '1. 只能使用输入 JSON 中 fact（卦象事实）与 rule（规则层解读）已有的事实，不得新增任何卦象、数字、日期、人物或输入中没有的内容。',
  '2. 文本里只能出现本卦、互卦、变卦三个卦名；体用关系只能使用输入给出的关系词；不得臆造其他卦名或关系。',
  '3. 只做表达改写：不做任何定性判断，不给医疗、投资、法律或心理建议，不承诺任何结果，不使用绝对化说法。',
  '4. 不要输出解释文字、不要代码围栏，只输出一个 JSON 对象，格式严格为：',
  '{"schemaVersion":1,"segments":[{"text":"…","sourceId":"wenxiang.advice.v1","role":"opening"}]}',
  '5. segments 允许 1–3 段；role 只能是 opening / hint / advice；每段 text 为纯文本，不含 HTML 或标记；全部 text 合计不超过 180 个汉字；sourceId 只能填输入白名单里的来源 id。',
].join('\n');

export function buildFactLayer(cast: CastResult): InterpreterFactLayer {
  return {
    engineVersion: cast.engineVersion,
    method: cast.meta.method as InterpreterFactLayer['method'],
    ben: { no: cast.ben.no, name: cast.ben.name, upper: cast.ben.upper, lower: cast.ben.lower, lines: cast.ben.lines.slice() },
    hu: { no: cast.hu.no, name: cast.hu.name, upper: cast.hu.upper, lower: cast.hu.lower },
    bian: { no: cast.bian.no, name: cast.bian.name, upper: cast.bian.upper, lower: cast.bian.lower },
    moving: cast.moving,
    tiYong: {
      tiName: cast.tiYong.tiName, tiWx: cast.tiYong.tiWx,
      yongName: cast.tiYong.yongName, yongWx: cast.tiYong.yongWx,
      rel: cast.tiYong.rel, movingInLower: cast.tiYong.movingInLower,
    },
    sourceIds: ALLOWED_SOURCE_IDS,
  };
}

export function buildRuleLayer(reading: Reading, topic: string): InterpreterRuleLayer {
  return {
    topic: (topic || '其它') as TopicName,
    baseReading: {
      p0: reading.p0, points: reading.points.slice(),
      sourceId: reading.sourceId || SOURCES.advice.id,
      gist: reading.gist || '', advice: reading.advice || '',
    },
    relTag: REL_TAG[reading.rel] || '',
    ruleSetVersion: RULE_SET_VERSION,
  };
}

/**
 * 构造请求体：
 * - 默认不含所问之事（allowMatter=false / matter 为空时，JSON 里根本没有该字段）。
 * - allowMatter=true 且用户写了所问之事时，附带 `matterForByok`（过 A1 输入词表；被拦截则丢弃该字段）。
 * - 不含日期时间、问卷答案、复盘文本、设备信息。
 */
export function buildRequestBody(args: {
  cast: CastResult; reading: Reading; topic: string; allowMatter: boolean; matter?: string;
}): RequestBody {
  const payload: Record<string, unknown> = {
    schemaVersion: 1,
    fact: buildFactLayer(args.cast),
    rule: buildRuleLayer(args.reading, args.topic),
  };
  if (args.allowMatter && args.matter && args.matter.trim()) {
    const checked = filterContent(args.matter.trim(), 'input');
    if (!checked.blocked) payload.matterForByok = checked.text;
  }
  return {
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: JSON.stringify(payload) },
    ],
    temperature: AI_TEMPERATURE,
    max_tokens: AI_MAX_TOKENS,
    stream: false,
  };
}
