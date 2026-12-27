// 断语与复盘提示（原创 · 中性 · 规则层）：五类体用关系 × 六类问事
import type { CastResult } from '../engine/meihua';
import { lookupReading } from './reading-lib';
import { SOURCES } from './sources';
import { ENGINE_VERSION } from '../engine/meihua';
import { filterContent } from '../content/forbidden';

/* 六类问事：工作 / 生活 / 感情 / 学习 / 人际沟通 / 其它 */
export const TOPICS = ['工作','生活','感情','学习','人际沟通','其它'];
export const REL_TEXT: Record<string, Record<string, string>> = {
  '比和': {
    '工作':'手头的事与你的节奏比较同频，适合把已有计划稳步推进。',
    '生活':'日常状态平稳，适合把生活里的小事理顺。',
    '感情':'彼此步调相近，适合坦诚说说各自的想法。',
    '学习':'理解与吸收较顺，适合把知识往深处走一步。',
    '人际沟通':'容易同频，是坦白交流的好时机。',
    '其它':'整体较顺，按既定节奏走即可。'
  },
  '体克用': {
    '工作':'你对局面较有掌控感，能主导进展，但别太用力。',
    '生活':'你能安排好手头的事，适合主动做一个小改变。',
    '感情':'你在关系里更能拿主意，记得给对方留空间。',
    '学习':'你能抓住重点，适合主动输出与练习。',
    '人际沟通':'你在交流中较有主动权，注意分寸与对方感受。',
    '其它':'主控在己，可积极着手。'
  },
  '用生体': {
    '工作':'外部条件与同事的支持较有利，适合求助与合作。',
    '生活':'身边的资源在帮你，适合顺势把事办成。',
    '感情':'对方在释放善意，适合主动表达与回应。',
    '学习':'老师、资料或同伴的帮助较明显，别独自硬啃。',
    '人际沟通':'对方较愿意配合，适合把话说清楚。',
    '其它':'有外力相助，可顺势而为。'
  },
  '体生用': {
    '工作':'眼下偏投入，先把该做的做好，回报会稍后显现。',
    '生活':'你花在事情上的心力较多，记得也照顾自己。',
    '感情':'你付出较多，记得把需要也说出口。',
    '学习':'投入时间会有回报，先别急着看结果。',
    '人际沟通':'你在主动维系这段关系，也照顾好自己的感受。',
    '其它':'宜先耕耘，后言收获。'
  },
  '用克体': {
    '工作':'外部压力较明显，宜先稳住节奏、少做硬碰硬的决定。',
    '生活':'杂事带来的牵扯偏多，适合先减负再安排。',
    '感情':'容易遇到分歧或压力，宜多听少争、先看事实。',
    '学习':'任务或难度偏大，适合放慢一步、拆小目标。',
    '人际沟通':'沟通里阻力偏多，宜先观察、别急着定论。',
    '其它':'外部约束偏多，宜守不宜攻。'
  }
};
export const ADVICE: Record<string, string[]> = {
  '比和':['把想法写成一条今天就能做的小步骤。','保持现在的节奏，不用加码。','找一位信任的人说说你的打算。'],
  '体克用':['动手前先确认：哪一步是你真正能掌控的？','给自己留一点余地，不要把弦绷满。','把注意力放回你能改变的部分。'],
  '用生体':['主动去问、去借力，别独自扛。','把收到的帮助记下来，择日回馈。','顺着已有的势，别另起炉灶。'],
  '体生用':['先确认这份投入是不是你愿意的。','设一个止损或观察的时间点。','照顾好自己，再去照顾事情。'],
  '用克体':['这几天少做重大决定，先观察。','把压力说清楚：具体卡在哪一步？','找一个能给你不同视角的人聊聊。']
};
/** 体用五类关系的「中性色标标签」：只描述力气对比，不判吉凶（原始 P0-5/设计规格 E4 要求） */
export const REL_TAG: Record<string, string> = {
  '比和': '同气 · 节奏相近',
  '体克用': '主导 · 尚需用力',
  '用生体': '外力 · 可借势',
  '体生用': '投入 · 先耕耘',
  '用克体': '承压 · 宜守缓行',
};
export interface Reading { rel: string; p0: string; points: string[]; hash: number; topic: string; sourceId?: string; advice?: string; gist?: string }
export function buildReading(cast: CastResult, topic?: string): Reading {
  const rel = cast.tiYong.rel;
  const b = cast.ben;
  const tp = (topic && REL_TEXT[rel][topic]) ? topic : '其它';
  const p0 = REL_TEXT[rel][tp];
  const hash = (b.no * 7 + cast.moving * 3 + (TOPICS.indexOf(tp)+1)) % 3;
  // 断语库（64 卦 × 5 体用 × 6 话题 = 1920 条）按需动态加载：
  // 已加载时取库中同键条目（与 p0 同源同义，并带来源 id）；未加载时回退到本卦自带的主题句（同一句话）。
  // 来源 id 记录在 Reading 上，供结果页/分享卡标注出处；断语库 sourceId 见 SOURCES.advice.id。
  const hit = lookupReading(b.no, rel, tp);
  const gistLine = hit ? `本卦「${b.name}」：${hit.gist}` : `本卦「${b.name}」：${b.gist}`;
  const adviceText = ADVICE[rel][hash];
  const readingSourceId = hit ? hit.sourceId : SOURCES.advice.id;
  const points = [
    gistLine,
    `${cast.tiYong.rel}（体${cast.tiYong.tiName}${cast.tiYong.tiWx} / 用${cast.tiYong.yongName}${cast.tiYong.yongWx}）：${p0}`,
    `可以试着做：${adviceText}`
  ].map((s) => filterContent(s, 'generated').text);
  const safeP0 = filterContent(p0, 'generated').text;
  const safeAdvice = filterContent(adviceText, 'generated').text;
  const safeGist = filterContent(hit ? hit.gist : b.gist, 'generated').text;
  return {rel, p0: safeP0, points, hash, topic:tp, sourceId: readingSourceId, advice: safeAdvice, gist: safeGist};
}

/** buildReading 自身输出的来源引用闭包（供 scripts/check-sources.mjs 与测试核对：每条解读都能追溯到 sources.ts 登记项）。 */
export const READING_SOURCES = {
  advice: SOURCES.advice.id,
  engine: SOURCES.engine.id,
} as const satisfies Record<string, string>;
export const READING_ENGINE_VERSION: string = ENGINE_VERSION;
