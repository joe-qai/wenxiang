# 生成 1200x630 的 og-cover.png（社交平台 Open Graph 分享封面；多数平台不解析 SVG，故输出 PNG）。
# 依赖：Pillow + Windows 系统字体（simkai / msyh / msyhbd）。用法：python scripts/gen-og-cover.py
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, S = 1200, 630, 2  # 2x 超采样后缩小，边缘更干净
FONTS = "C:/Windows/Fonts"
def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size * S)

def hexrgb(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i+2], 16) for i in (0, 2, 4))

img = Image.new('RGB', (W * S, H * S), hexrgb('#F5EFE1'))
d = ImageDraw.Draw(img)

# 右上角同心圆
for r, w in ((210, 2), (300, 1), (392, 1)):
    cx, cy = 1080 * S, 90 * S
    d.ellipse([cx - r*S, cy - r*S, cx + r*S, cy + r*S], outline='#D9D8CC', width=w * S)

# 朱砂印章
d.rounded_rectangle([72*S, 64*S, 164*S, 156*S], radius=20*S, fill='#B23A2A')
d.rounded_rectangle([84*S, 76*S, 152*S, 144*S], radius=13*S, outline='#F5EFE1', width=int(2.4*S))
f_seal = font('simkai.ttf', 66)
d.text((118*S, 106*S), '象', font=f_seal, fill='#F5EFE1', anchor='mm')

# 标题
d.text((200*S, 132*S), '问象 Wenxiang', font=font('msyhbd.ttc', 80), fill='#1E2B2C', anchor='lm')
d.text((202*S, 196*S), '传统文化学习与自我复盘工具', font=font('msyh.ttc', 30), fill='#6C665A', anchor='lm')

# 三条要点
f_body = font('msyh.ttc', 29)
items = [
    '面相观察 · 15 道自述式题目，照镜自查、可跳过',
    '梅花易数 · 时间 / 报数 / 数字起卦，本互变与体用可逐步复核',
    '起卦之前 · 无事不起卦，不信不起卦，心不诚不起卦',
]
for i, t in enumerate(items):
    y = (286 + i * 66) * S
    d.ellipse([209*S, (y - 7*S), 223*S, (y + 7*S)], fill='#B23A2A')
    d.text((244*S, y), t, font=f_body, fill='#1E2B2C', anchor='lm')

# 底部
d.text((202*S, 548*S), '问象见微，事在人为 · 数据只留在你自己的设备', font=font('msyh.ttc', 26), fill='#6C665A', anchor='lm')
d.text((202*S, 592*S), 'joe-qai.github.io/wenxiang', font=font('msyh.ttc', 24), fill='#B23A2A', anchor='lm')

img = img.resize((W, H), Image.LANCZOS)
out = os.path.join(ROOT, 'public', 'og-cover.png')
img.save(out, optimize=True)
print('[OK]', out, os.path.getsize(out), 'bytes')
