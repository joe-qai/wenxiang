// 分享深链解析（轻量模块，无任何第三方依赖）：
// 入口 App 首屏只需解析 #hex=卦序.动爻，不应因此把 shareCard（qrcode-generator / 断语 / 词表）拉进入口包。
// 规则：只含卦序（1–64）与动爻（1–6）；非法返回 null。

/** 从 hash 解析分享深链（供应用路由与测试共用）；非法返回 null。 */
export function parseShareHash(hash: string): { no: number; moving: number } | null {
  const m = /^#?hex=(\d{1,2})\.([1-6])$/.exec(hash || '');
  if (!m) return null;
  const no = Number(m[1]), moving = Number(m[2]);
  if (!Number.isInteger(no) || no < 1 || no > 64) return null;
  return { no, moving };
}
