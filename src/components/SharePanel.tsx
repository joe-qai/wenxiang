// 结果页「分享这一卦」面板（按需懒加载）：本机 Canvas 绘制分享卡 + 保存/系统分享。
// 拆出入口包的目的：qrcode-generator 与 shareCard 只在用户点「生成分享卡」时才加载（P0-PF-01）。
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { toast } from '../state/ui';
import {
  shareCardDataFromCast, buildShareText, shareCardFilename, drawShareCard,
  SHARE_DISCLAIMER, SHARE_CARD_W, SHARE_CARD_H, type ShareCardData,
} from '../share/shareCard';

/** 下载图片数据 URL（a[download]）；失败时提示用户长按保存。 */
function downloadDataUrl(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

function dataUrlToFile(url: string, name: string): File {
  const [head, body] = url.split(',');
  const mime = (head.match(/data:([^;]+);/) || [])[1] || 'image/png';
  const bin = atob(body || '');
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new File([arr], name, { type: mime });
}

/** 复制文本到剪贴板：优先 Clipboard API，失败/不可用时退回 execCommand；返回是否成功。 */
function copyText(text: string): Promise<boolean> {
  const legacy = (): boolean => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  };
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => legacy());
    }
  } catch { /* ignore */ }
  return Promise.resolve(legacy());
}

export default function SharePanel() {
  const c = useStore((s) => s.cast.result);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [data, setData] = useState<ShareCardData | null>(null);
  const [canNative, setCanNative] = useState(false);
  const [fail, setFail] = useState(false);
  const saveRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (imgUrl) saveRef.current?.focus(); }, [imgUrl]);

  useEffect(() => {
    if (!c) { setFail(true); return; }
    try {
      const d = shareCardDataFromCast(c);
      const canvas = document.createElement('canvas');
      canvas.width = SHARE_CARD_W; canvas.height = SHARE_CARD_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas 2d unavailable');
      drawShareCard(ctx, d);
      const url = canvas.toDataURL('image/png');
      setData(d); setImgUrl(url);
      try {
        const file = dataUrlToFile(url, shareCardFilename(d));
        setCanNative(typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false));
      } catch { setCanNative(false); }
    } catch { setFail(true); }
  }, [c]);

  const onDownload = () => {
    if (!imgUrl || !data) return;
    try { downloadDataUrl(imgUrl, shareCardFilename(data)); toast('已保存分享图（仅本机生成，未上传）'); }
    catch { toast('保存失败，可长按预览图另存'); }
  };
  const onNative = async () => {
    if (!imgUrl || !data) return;
    const text = buildShareText(data);
    const share = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: ShareData) => Promise<void>; canShare?: (d?: ShareData) => boolean }).share : undefined;
    // 浏览器不支持 Web Share（微信内置浏览器 / 部分桌面浏览器等）：复制分享文案，可粘贴到微信等应用；图片请先点「保存」。
    if (typeof share !== 'function') {
      const ok = await copyText(text);
      toast(ok ? '已复制分享文案，可粘贴到微信等应用；图片请先点「保存」' : '当前浏览器不支持系统分享，请先点「保存」再发送图片');
      return;
    }
    try {
      const file = dataUrlToFile(imgUrl, shareCardFilename(data));
      // 只分享图片文件 + 文案：不带 url 字段，也不把站点地址以明文放进分享内容（入口只在图片二维码里）。
      const payload: ShareData = { title: '问象 · 卦象分享', text, files: [file] };
      const canFiles = typeof navigator.canShare === 'function' ? navigator.canShare(payload) : false;
      if (!canFiles) { delete payload.files; }
      // 注意：navigator.share 必须在用户激活（点击）的同步栈内调用；前面不能有 await，
      // 否则浏览器会以 NotAllowedError 拒绝（已实测）。这里直接发起，不再前置异步步骤。
      await share(payload);
      if (!canFiles) { toast('已调起系统分享（仅文字）；图片可点「保存」后再发送'); }
    } catch (e) {
      const err = e as { name?: string };
      if (err && err.name === 'AbortError') return; // 用户取消不算失败
      const ok = await copyText(text);
      toast(ok ? '系统分享不可用，已复制分享文案；图片请先点「保存」' : '系统分享不可用，请先点「保存」再发送图片');
    }
  };

  return (
    <div className="sheetbody">
      <h3 id="modal-title">分享这一卦</h3>
      <p className="msub" id="modal-desc">分享图只含卦象、一句中性提示、二维码与免责声明；<b>不含</b>你写下的所问之事与个人记录，卡面也不出现站点地址。图片在本机生成，不上传、不生成短链。</p>
      <div className="shareprev">
        {imgUrl ? <img src={imgUrl} alt={`分享卡预览：${data?.benName || ''} 第 ${data?.no || ''} 卦，${data?.rel || ''}，下方有回看二维码`} /> : null}
        {!imgUrl && !fail ? <div className="sharewait">正在本机生成分享卡…</div> : null}
        {fail ? <div className="sharewait">当前浏览器无法生成分享图，可直接使用下方文字分享。</div> : null}
      </div>
      <div className="btnrow">
        <button type="button" className="btn primary" ref={saveRef} disabled={!imgUrl} onClick={onDownload} aria-label="保存分享图（仅本机生成）">保存</button>
        <button type="button" className="btn ghost" onClick={onNative} aria-label="分享到微信等第三方应用">分享</button>
      </div>
      <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>{SHARE_DISCLAIMER}{canNative ? ' · 「保存」直接存图；「分享」调起系统分享选择第三方应用' : ' · 「保存」直接存图；「分享」复制文案，可粘贴到微信等应用，图片请点「保存」'}</p>
    </div>
  );
}
