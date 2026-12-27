import { describe, expect, it } from 'vitest';
import { castByNumbers, castByHexNo } from '../engine/meihua';
import {
  shareCardDataFromCast, buildShareText, shareCardFilename, wrapLines, drawShareCard,
  parseShareHash, shareDeepLink, buildShareText as text,
  SHARE_DISCLAIMER, SHARE_SITE_URL, SHARE_CARD_W, SHARE_CARD_H, type Ctx2D,
} from '../share/shareCard';

// 最小假 Canvas 2D 上下文：记录文本绘制并模拟 measureText（中文按字宽近似）。
function fakeCtx() {
  const texts: { text: string; x: number; y: number; font: string; align: string }[] = [];
  const fills: { x: number; y: number; w: number; h: number; fill: string }[] = [];
  const ctx: Ctx2D = {
    font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, textAlign: 'left', textBaseline: 'alphabetic',
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, fill() {}, stroke() {}, save() {}, restore() {},
    fillRect(x, y, w, h) { fills.push({ x, y, w, h, fill: String(this.fillStyle) }); },
    fillText(text, x, y) { texts.push({ text, x, y, font: this.font, align: String(this.textAlign) }); },
    measureText(t) { return { width: [...t].length * 30 }; },
  };
  return { ctx, texts, fills };
}

describe('分享卡数据（E5 / P1-B）', () => {
  it('数据只含卦象与中性提示，不含所问之事', () => {
    const c = castByNumbers(3, 5, 'report');
    c.topic = '工作'; c.matter = '我要不要换工作';
    const d = shareCardDataFromCast(c);
    expect(d.benName).toBe('火风鼎');
    expect(d.no).toBe(50); // 火风鼎为第 50 卦
    expect(d.moving).toBe(2);
    expect(d.rel).toBe('用生体');
    expect(d.relTag).toContain('外力');
    expect(d.method).toBe('报数起卦');
    expect(d.lines).toHaveLength(6);
    expect(JSON.stringify(d)).not.toContain('换工作');
    expect(Object.keys(d).sort()).toEqual(['benName', 'gist', 'lines', 'lower', 'method', 'moving', 'no', 'rel', 'relTag', 'upper']);
  });

  it('分享文案带卦名、中性提示、免责声明与扫码提示，不出现站点地址明文', () => {
    const d = shareCardDataFromCast(castByNumbers(1, 1, 'number'));
    const txt = buildShareText(d);
    expect(txt).toContain('乾为天');
    expect(txt).toContain('第 1 卦');
    expect(txt).toContain(SHARE_DISCLAIMER);
    expect(txt).toContain('不构成任何建议');
    expect(txt).toContain('二维码');
    expect(txt).not.toContain('joe-qai.github.io');
    expect(txt).not.toContain(SHARE_SITE_URL);
  });

  it('二维码深链只含卦序与动爻，且能被解析回来', () => {
    const d = shareCardDataFromCast(castByNumbers(3, 5, 'report'));
    const link = shareDeepLink(d);
    expect(link).toBe(`${SHARE_SITE_URL}#hex=50.2`);
    expect(parseShareHash('#hex=50.2')).toEqual({ no: 50, moving: 2 });
    expect(parseShareHash('hex=1.6')).toEqual({ no: 1, moving: 6 });
    expect(parseShareHash('#hex=0.1')).toBeNull();
    expect(parseShareHash('#hex=65.1')).toBeNull();
    expect(parseShareHash('#hex=50.7')).toBeNull();
    expect(parseShareHash('#other')).toBeNull();
  });

  it('深链还原出的卦与原始起卦一致（互卦/变卦/体用/动爻），且不带所问之事', () => {
    const c = castByNumbers(3, 5, 'report');
    c.matter = '我要不要换工作'; c.topic = '工作';
    const back = castByHexNo(c.ben.no, c.moving)!;
    expect(back).not.toBeNull();
    expect(back.ben.name).toBe(c.ben.name);
    expect(back.moving).toBe(c.moving);
    expect(back.hu.name).toBe(c.hu.name);
    expect(back.bian.name).toBe(c.bian.name);
    expect(back.tiYong.rel).toBe(c.tiYong.rel);
    expect(JSON.stringify(back)).not.toContain('换工作');
    expect(castByHexNo(0, 1)).toBeNull();
    expect(castByHexNo(50, 7)).toBeNull();
  });

  it('文件名带两位卦序与卦名', () => {
    const d = shareCardDataFromCast(castByNumbers(2, 7, 'number'));
    expect(shareCardFilename(d)).toBe('wenxiang-31-泽山咸.png');
  });

  it('折行按宽度切分且不丢字，行首避开收尾标点', () => {
    const { ctx } = fakeCtx();
    const text = '刚健进取，重在把握节奏、不逞强，也不过于保守。';
    const lines = wrapLines(ctx, text, 300); // 每行 10 字
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(text);
    for (const ln of lines) expect('，。、；：'.includes(ln[0])).toBe(false);
  });

  it('卡面绘制：二维码与文案底部居中、无站点地址明文、品牌只在顶部出现一次', () => {
    const d = shareCardDataFromCast(castByNumbers(3, 5, 'report'));
    const { ctx, texts, fills } = fakeCtx();
    drawShareCard(ctx, d);
    // 二维码由大量墨色小方块组成（落在底部居中区域）
    const qrFills = fills.filter((f) => f.fill === '#1E2B2C' && f.w < 40 && f.x > 380 && f.x < 520 && f.y > 1005 && f.y < 1140);
    expect(qrFills.length).toBeGreaterThan(40);
    // 二维码整体水平居中：模块横向中心接近画布中线 450
    const xs = qrFills.map((f) => f.x + f.w);
    const minX = Math.min(...qrFills.map((f) => f.x)), maxX = Math.max(...xs);
    expect(Math.abs((minX + maxX) / 2 - 450)).toBeLessThan(10);
    // 底部文案全部居中（x=450、align=center），且含扫码提示与免责声明
    const bottomTexts = texts.filter((t) => t.y > 1000);
    expect(bottomTexts.length).toBeGreaterThanOrEqual(2);
    for (const t of bottomTexts) { expect(t.align).toBe('center'); expect(t.x).toBe(450); }
    const bottomJoined = bottomTexts.map((t) => t.text).join(' ');
    expect(bottomJoined).toContain('扫码回看同一卦');
    expect(bottomJoined).toContain('打开后可看互卦、变卦与动爻原文');
    expect(bottomJoined).toContain('仅供传统文化学习');
    expect(bottomJoined).toContain('不含所问之事');
    // 品牌只在顶部出现一次，右下角不再重复
    const brandTexts = texts.filter((t) => t.text === '问象 Wenxiang');
    expect(brandTexts).toHaveLength(1);
    expect(brandTexts[0].y).toBeLessThan(200);
    // 文案里没有站点地址
    expect(texts.map((t) => t.text).join(' ')).not.toContain('joe-qai.github.io');
    expect(texts.map((t) => t.text).join(' ')).not.toContain('https://');
    // 画布尺寸相关常量仍固定
    expect(SHARE_CARD_W).toBe(900);
    expect(SHARE_CARD_H).toBe(1200);
    // 避免未使用导入报错
    expect(text(d)).toContain('二维码');
  });
});
