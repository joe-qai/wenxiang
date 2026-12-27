// 卦象分享卡（E5 / P1-B）：纯本地 Canvas 绘制，不上传、不生成短链。
// 规格（启动包 E5）：卦名 + 一句中性提示 + 「问象」标识 + 一句「仅供传统文化学习」。
// 隐私：卡片只包含卦象与通用提示，**不包含**用户写下的所问之事（matter）、话题与个人记录；
//       站点入口以二维码承载（只含卦序与动爻，不含任何个人信息），卡面与分享文案均不出现站点地址明文。
import qrcode from 'qrcode-generator';
import type { CastResult } from '../engine/meihua';
import { TRI } from '../engine/meihua';
import { buildReading, REL_TAG, type Reading } from '../data/reading';

export const SHARE_CARD_W = 900;
export const SHARE_CARD_H = 1200;
/** 站点地址只用于「编码进二维码」，不再以明文出现在卡面、分享文案或系统分享的 url 字段。 */
export const SHARE_SITE_URL = 'https://joe-qai.github.io/wenxiang/';
export const SHARE_DISCLAIMER = '仅供传统文化学习与自我复盘参考';
export const SHARE_DISCLAIMER_2 = '不构成任何建议 · 图片不含所问之事与个人记录';
export const SHARE_BRAND = '问象 Wenxiang';

const SERIF = '"Noto Serif SC","Songti SC","STSong","SimSun",serif';
const SANS = '"Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Segoe UI",sans-serif';

const METHOD_LABEL: Record<string, string> = { time: '时间起卦', report: '报数起卦', number: '数字起卦', share: '扫码回看' };

export interface ShareCardData {
  no: number;
  benName: string;
  upper: string;
  lower: string;
  moving: number;
  lines: number[];
  rel: string;
  relTag: string;
  gist: string;
  method: string;
}

/** 由一次起卦结果（与可选解读）生成分享卡所需的纯数据；不含所问之事。 */
export function shareCardDataFromCast(c: CastResult, reading?: Reading): ShareCardData {
  const rd = reading ?? buildReading(c, c.topic || '工作');
  return {
    no: c.ben.no,
    benName: c.ben.name,
    upper: `${TRI[c.ben.upper].n}${TRI[c.ben.upper].nat}`,
    lower: `${TRI[c.ben.lower].n}${TRI[c.ben.lower].nat}`,
    moving: c.moving,
    lines: c.ben.lines.slice(),
    rel: c.tiYong.rel,
    relTag: REL_TAG[c.tiYong.rel] || '',
    gist: rd.gist || c.ben.gist || '',
    method: METHOD_LABEL[c.meta.method] || '起卦',
  };
}

/** 分享二维码承载的深链：只含卦序与动爻（无个人信息、无日期、无话题），扫开即回看同一卦。 */
export function shareDeepLink(d: Pick<ShareCardData, 'no' | 'moving'>): string {
  return `${SHARE_SITE_URL}#hex=${d.no}.${d.moving}`;
}

/** 从 hash 解析分享深链（供应用路由与测试共用）；非法返回 null。 */
export function parseShareHash(hash: string): { no: number; moving: number } | null {
  const m = /^#?hex=(\d{1,2})\.([1-6])$/.exec(hash || '');
  if (!m) return null;
  const no = Number(m[1]), moving = Number(m[2]);
  if (!Number.isInteger(no) || no < 1 || no > 64) return null;
  return { no, moving };
}

/** 分享文案（文本版，用于 navigator.share 的 text 字段）；含二维码提示，不含站点地址明文。 */
export function buildShareText(d: ShareCardData): string {
  return `问象 · 梅花易数｜${d.benName}（第 ${d.no} 卦，动第 ${d.moving} 爻）· 体用关系：${d.rel}（${d.relTag}）。${d.gist} ${SHARE_DISCLAIMER}，不构成任何建议。长按或扫码图片右下角二维码可回看同一卦。`;
}

export function shareCardFilename(d: ShareCardData): string {
  return `wenxiang-${String(d.no).padStart(2, '0')}-${d.benName}.png`;
}

/** 绘制所需的最小 2D 上下文接口（CanvasRenderingContext2D 结构兼容，便于在 Node 中用假上下文测试）。 */
export interface Ctx2D {
  font: string;
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  arc(x: number, y: number, r: number, s: number, e: number): void;
  fill(): void;
  stroke(): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  save(): void;
  restore(): void;
}

const C = {
  paper: '#F5EFE1', paper2: '#EDE4D0', card: '#FCF8EE', ink: '#1E2B2C', muted: '#6C665A',
  line: '#DCCFB6', cinnabar: '#B23A2A', indigo: '#2F4F4F', cream: '#F6F1E7',
};

function rr(ctx: Ctx2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** 按字符折行（中文为主）；避免行首出现收尾标点。 */
export function wrapLines(ctx: Ctx2D, text: string, maxWidth: number): string[] {
  const chars = [...text];
  const lines: string[] = [];
  let cur = '';
  const closing = '，。、；：！？）》」』”’…';
  for (const ch of chars) {
    const next = cur + ch;
    if (cur && ctx.measureText(next).width > maxWidth) {
      if (closing.includes(ch)) { cur = next; continue; }
      lines.push(cur);
      cur = ch;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** 生成二维码点阵（本地编码，不联网）。 */
function qrOf(text: string): { n: number; dark: (r: number, c: number) => boolean } {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  return { n: qr.getModuleCount(), dark: (r, c) => qr.isDark(r, c) };
}

/** 在 (x,y) 处绘制 size×size 的二维码（白底 + 墨色模块，含静区）；返回左缘 x。 */
function drawQr(ctx: Ctx2D, x: number, y: number, size: number, text: string): void {
  const qr = qrOf(text);
  ctx.fillStyle = '#FFFFFF';
  rr(ctx, x, y, size, size, 10);
  ctx.fill();
  const pad = Math.round(size * 0.075);
  const cell = (size - pad * 2) / qr.n;
  ctx.fillStyle = C.ink;
  for (let r = 0; r < qr.n; r++) {
    for (let c = 0; c < qr.n; c++) {
      if (qr.dark(r, c)) ctx.fillRect(x + pad + c * cell, y + pad + r * cell, cell + 0.35, cell + 0.35);
    }
  }
}

/** 在给定 2D 上下文上绘制 900×1200 的分享卡。 */
export function drawShareCard(ctx: Ctx2D, d: ShareCardData): void {
  const W = SHARE_CARD_W, H = SHARE_CARD_H, CX = W / 2;

  // 背景
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  // 右上角同心圆装饰（与站内视觉一致）
  ctx.save();
  ctx.strokeStyle = 'rgba(47,79,79,0.14)';
  ctx.lineWidth = 2;
  for (const r of [210, 300, 392]) {
    ctx.beginPath();
    ctx.arc(1076, 84, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 左下角淡朱砂圆
  ctx.strokeStyle = 'rgba(178,58,42,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(70, 1010, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 顶部：印章 + 品牌名
  ctx.fillStyle = C.cinnabar;
  rr(ctx, 72, 70, 86, 86, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,239,225,0.55)';
  ctx.lineWidth = 2.4;
  rr(ctx, 84, 82, 62, 62, 12);
  ctx.stroke();
  ctx.fillStyle = C.cream;
  ctx.font = `700 58px "KaiTi","STKaiti",${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('象', 72 + 43, 70 + 46);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.ink;
  ctx.font = `700 46px ${SERIF}`;
  ctx.fillText('问象 Wenxiang', 184, 112);
  ctx.fillStyle = C.muted;
  ctx.font = `400 24px ${SANS}`;
  ctx.fillText('传统文化学习与自我复盘工具', 186, 150);

  // 顶部分隔线
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 192);
  ctx.lineTo(W - 72, 192);
  ctx.stroke();

  // 起卦方式标签
  ctx.fillStyle = C.cinnabar;
  ctx.font = `600 26px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(`梅花易数 · ${d.method}`, 72, 250);

  // 卦象六爻（自上而下：上爻 → 初爻）
  const barW = 360, barH = 22, left = CX - barW / 2, top = 312, gap = 24;
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 6; row++) {
    const idx = 6 - row; // 爻位 1–6
    const yang = !!d.lines[idx - 1];
    const y = top + row * (barH + gap);
    const moving = idx === d.moving;
    ctx.fillStyle = moving ? C.cinnabar : C.ink;
    if (yang) {
      rr(ctx, left, y, barW, barH, 7);
      ctx.fill();
    } else {
      const half = (barW - 44) / 2;
      rr(ctx, left, y, half, barH, 7);
      ctx.fill();
      rr(ctx, left + half + 44, y, half, barH, 7);
      ctx.fill();
    }
    if (moving) {
      ctx.beginPath();
      ctx.arc(left + barW + 44, y + barH / 2, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.font = `600 21px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText('动', left + barW + 44, y + barH / 2 + 1);
      ctx.textAlign = 'left';
    }
  }
  ctx.textBaseline = 'alphabetic';

  // 卦名（2 字卦名用 104px，3 字及以上用 78px，保证视觉重心一致）
  ctx.textAlign = 'center';
  ctx.fillStyle = C.ink;
  const nameLen = [...d.benName].length;
  ctx.font = `700 ${nameLen <= 2 ? 104 : 78}px ${SERIF}`;
  ctx.fillText(d.benName, CX, nameLen <= 2 ? 654 : 646);

  // 上下卦与动爻
  ctx.fillStyle = C.muted;
  ctx.font = `400 28px ${SANS}`;
  ctx.fillText(`上${d.upper} · 下${d.lower} · 第 ${d.no} 卦 · 动第 ${d.moving} 爻`, CX, 706);

  // 体用关系胶囊（黛墨底 + 中性色标）
  const pillText = `体用关系 · ${d.rel}${d.relTag ? ` · ${d.relTag}` : ''}`;
  ctx.font = `600 30px ${SANS}`;
  const pillW = Math.min(760, Math.max(420, ctx.measureText(pillText).width + 76));
  const pillH = 66, pillY = 738;
  ctx.fillStyle = C.ink;
  rr(ctx, CX - pillW / 2, pillY, pillW, pillH, 33);
  ctx.fill();
  ctx.fillStyle = C.cream;
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, CX, pillY + pillH / 2 + 1);
  ctx.textBaseline = 'alphabetic';

  // 一句中性提示（来自本卦主题句）
  ctx.fillStyle = C.ink;
  ctx.font = `500 36px ${SERIF}`;
  const gistLines = wrapLines(ctx, d.gist || '', 740).slice(0, 3);
  const gistTop = 886;
  gistLines.forEach((ln, i) => ctx.fillText(ln, CX, gistTop + i * 54));

  // 底部分隔线
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 1024);
  ctx.lineTo(W - 72, 1024);
  ctx.stroke();

  // 二维码（左下）：只编码「站点 + #hex=卦序.动爻」，不含所问之事；卡面不出现站点地址明文
  // 128px 底 + 右侧留白后，实心码块约 112px（静区 9px）：兼顾观感与微信长按/截图识别的成功率。
  const qrSize = 128, qrX = 76, qrY = 1040;
  drawQr(ctx, qrX, qrY, qrSize, shareDeepLink(d));

  // 二维码右侧：扫码说明 + 免责声明 + 品牌（不写站点地址）
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  ctx.font = `600 27px ${SANS}`;
  ctx.fillText('扫码回看同一卦', qrX + qrSize + 22, qrY + 32);
  ctx.fillStyle = C.muted;
  ctx.font = `400 21px ${SANS}`;
  ctx.fillText('打开后可看互卦、变卦与动爻原文', qrX + qrSize + 22, qrY + 64);
  ctx.fillStyle = '#8A8474';
  ctx.font = `400 20px ${SANS}`;
  ctx.fillText('仅供传统文化学习 · 不含所问之事', qrX + qrSize + 22, qrY + 102);

  // 底部署名（仅品牌，不出现站点地址）
  ctx.textAlign = 'right';
  ctx.fillStyle = C.cinnabar;
  ctx.font = `600 25px ${SANS}`;
  ctx.fillText(SHARE_BRAND, W - 72, 1172);
}
