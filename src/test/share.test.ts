import { describe, expect, it } from 'vitest';
import { castByNumbers } from '../engine/meihua';
import {
  shareCardDataFromCast, buildShareText, shareCardFilename, wrapLines,
  SHARE_DISCLAIMER, SHARE_URL, SHARE_CARD_W, SHARE_CARD_H, type Ctx2D,
} from '../share/shareCard';

// 最小假 Canvas 2D 上下文：记录文本绘制并模拟 measureText（中文按字宽近似）。
function fakeCtx() {
  const texts: { text: string; x: number; y: number; font: string; align: string }[] = [];
  const ctx: Ctx2D = {
    font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, textAlign: 'left', textBaseline: 'alphabetic',
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, fill() {}, stroke() {}, fillRect() {}, save() {}, restore() {},
    fillText(text, x, y) { texts.push({ text, x, y, font: this.font, align: String(this.textAlign) }); },
    measureText(t) { return { width: [...t].length * 30 }; },
  };
  return { ctx, texts };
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

  it('分享文案带卦名、中性提示、免责声明与站点地址', () => {
    const d = shareCardDataFromCast(castByNumbers(1, 1, 'number'));
    const txt = buildShareText(d);
    expect(txt).toContain('乾为天');
    expect(txt).toContain('第 1 卦');
    expect(txt).toContain(SHARE_DISCLAIMER);
    expect(txt).toContain(SHARE_URL);
    expect(txt).toContain('不构成任何建议');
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
});
