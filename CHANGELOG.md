# 更新日志（CHANGELOG）

本项目遵循「日期 + 语义化版本」记录；日期均为北京时间。

## v0.3.3 — 2026-12-27

主题：**分享回看底部更克制；分享弹窗关闭入口移到右上角 ×**。

### 变更
- **深链回看底部只留「我也起一卦」**：被分享扫码（`shared`）打开的结果页，不再显示「记入我的记录」按钮；底部仅保留主按钮「我也起一卦」，来源说明同步改为「所问之事与话题没有随分享传递，也不会记入你的记录」。自己正常起卦的结果页仍保留「记入我的记录」「生成分享卡」「再起一卦」，深链用户自己起卦后也全部恢复。
- **分享弹窗去掉行内「关闭」按钮**：按钮行只剩「保存」（支持系统分享时另有「分享」）；改为弹窗右上角一个 × 关闭入口（`button.sheetx`，`aria-label="关闭分享面板"`，40×40 触控区，图标来自 `IC.close`，可 Tab 聚焦、`Enter`/`Space` 触发；Esc、点遮罩、关闭后焦点归还均保留）。
- **弹窗滚动结构**：分享弹窗内容放进 `.sheetbody` 内滚动，× 固定在右上角不随内容滚走；内容不超出时外观与之前一致。
- 无障碍：× 补充 `:focus-visible` 焦点环（圆形）与 `forced-colors` 边框适配。

### 测试
- Vitest 8 个文件 **60 项** 通过（分享逻辑与 store 用例不变）。
- `npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功：`index-*.js` 254.97 KB（gzip 96.65 KB）、`reading-library-*.js` 284.73 KB（gzip 21.03 KB）、CSS 29.86 KB（gzip 6.80 KB）。
- Headless Chrome CDP 实测 **33 项**全过：深链结果页主按钮只有「我也起一卦」（无「记入我的记录」「生成分享卡」「再起一卦」）、点它才弹年龄门；普通结果页三按钮保留；分享面板按钮行只剩「保存」（无「关闭」文字按钮）、右上角 × 位于 `.sheet` 内且 aria-label 正确、Tab 可到达并回绕、点 × 关闭且焦点归还、Esc 仍可关；小视口下内容滚 `.sheetbody` 时 × 固定在右上角；支持 Web Share 时按钮行为「保存 / 分享」，分享载荷仍为 PNG 且无 `url`。

## v0.3.2 — 2026-12-27

主题：**分享卡深链体验：免年龄门回看、不可二次转发、面板更精简**。

### 变更
- **扫码回看免 18 岁提示**：打开分享深链（`#hex=卦序.动爻`）直接进入卦象结果页，不再先弹年龄门；只有用户点「我也起一卦」进入起卦流程时才弹 18 岁提示（`enterCastGate`：所有进入 `castGate` 的入口统一校验）。普通访问首页仍按原逻辑先弹年龄门。
- **深链来源不可二次分享**：`#hex=` 打开的卦象结果页**完全隐藏**「生成分享卡」按钮及下方说明；`store` 新增 `shared` 标记（不持久化；`setCastResult` / `resetAll` 清零）。
- **「我也起一卦」**：深链结果页主按钮文案由「再起一卦」改为「我也起一卦」；顶部标签显示「梅花易数 · 分享回看」，问事标签改为「分享回看 · 未含所问之事」，并加一行说明「这一卦来自分享卡：所问之事与话题没有随分享传递」。
- **分享面板更精简**：取消独占一行的「关闭」按钮，改为一行三个按钮；按钮文案缩短为「保存」「分享」「关闭」（无障碍名称保留完整：aria-label「保存分享图（仅本机生成）」「分享图片到微信等应用」）；不再直接显示「分享到微信等…」字样。
- **自己起卦后恢复正常**：通过深链进入后再自己起一卦，结果页恢复显示「生成分享卡」与「再起一卦」。

### 测试
- Vitest 8 个文件 **60 项** 通过（新增 store：`shared` 标记置位/清零与不落盘断言）。
- `npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功：`index-*.js` 254.71 KB（gzip 96.57 KB）。
- Headless Chrome CDP 实测 24 项全过：全新会话打开 `#hex=31.3` 无年龄门、隐藏生成分享卡、按钮为「我也起一卦」；点它才弹年龄门且同意后进入起卦页；普通访问仍先弹年龄门；分享面板按钮同一行（保存/分享/关闭，深浅两种能力各验一次）；分享载荷仍为 PNG 且无 url。

## v0.3.1 — 2026-12-27

主题：**分享卡加二维码，不再暴露站点地址，可直接分享到微信**。

### 变更
- **分享卡**：去掉卡面上的站点地址明文（原 `问象 Wenxiang · joe-qai.github.io/wenxiang` 改为仅品牌署名）；右下角新增**扫码回看**二维码（本地用 `qrcode-generator` 编码，不联网、不上传）。
- **二维码深链**：内容为 `https://joe-qai.github.io/wenxiang/#hex=卦序.动爻`，只含卦序与动爻，不含所问之事、话题、日期等任何个人信息；应用启动时解析该 hash 并还原同一卦（本卦、互卦、变卦、体用、动爻均按同一规则重算），进入结果页后清除地址栏 hash。
- **分享文案**：`buildShareText` 不再包含站点地址，改为「长按或扫码图片右下角二维码可回看同一卦」。
- **系统分享**：`navigator.share` 载荷只带 PNG 文件与文案，**不再带 `url` 字段**；按钮文案由「系统分享…」改为「分享到微信等…」（仅浏览器支持 Web Share 且可分享该文件时显示）。支持时点击 → 系统分享面板 → 微信；不支持时保存 PNG，在微信里长按图片即可转发给朋友或保存。
- **结果页与关于页说明**：同步改为「不含所问之事，不上传，卡面不出现站点地址；微信里长按图片即可转发」。
- 新增依赖：`qrcode-generator@2.0.4`（MIT，约 +23 KB 主包，gzip +9 KB）。

### 测试
- Vitest 8 个文件 **59 项** 通过（分享卡用例 4 → 7 项：文案不含站点地址、深链编码/解析、深链还原同卦且不带所问之事、卡面绘制含二维码模块且无 `joe-qai` 明文）。
- `npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功：`index-*.js` 254.22 KB（gzip 96.28 KB）、`reading-library-*.js` 284.73 KB（gzip 21.03 KB）、CSS 29.20 KB。
- Headless Chrome CDP 实测 15 项全过：生成 900×1200 PNG、二维码用 `jsqr` 解码得到 `…/#hex=31.3`、面板与文案无站点地址、无 Web Share 时不显示分享按钮、打开 `#hex=31.3` 还原泽山咸且无痕、模拟 Web Share 时载荷带 PNG 且无 `url`。

## v0.3.0 — 2026-12-27

主题：**分享、无障碍补完、来源可追溯、首屏更轻**。

### 新增
- **卦象分享卡（E5 / P1-B）**：卦象结果页新增「生成分享卡」。纯本地 Canvas 绘制 900×1200 PNG：卦名、六爻（动爻朱砂标注）、上下卦与卦序、体用关系中性色标、一句本卦主题提示、问象标识、免责声明与站点地址。
  - 弹层内预览，可直接「保存分享图」；支持 `navigator.share` 时显示「系统分享…」，不支持时降级为保存。
  - **不含所问之事、话题、个人记录**；不上传、不生成短链。
- **来源登记表**（`src/data/sources.ts`）：4 类来源统一登记 —— `zhouyi.yao`（公版《周易》卦辞与爻辞）、`wenxiang.advice.v1`（原创断语库）、`wenxiang.face.v1`（面相题目与规则条目）、`wenxiang.engine.v1`（梅花易数推演规则）。关于页新增「来源与出处」；结果页与记录详情标注 `sourceId`。
- **来源引用闭包校验** `scripts/check-sources.mjs`：核对全部 `sourceId` 均命中登记表、无未登记、无悬空登记；并入 `npm run verify` 与 CI。
- **关于页**新增「无障碍与分享」说明；版本号由 `src/version.ts` 单一维护。
- **「跳到主要内容」skip link**。

### 改进
- **无障碍**
  - 弹层（分享 / 回看 / 删除 / 清空 / 删除我的数据）：`role="dialog"`、`aria-modal="true"`、`aria-labelledby`/`aria-describedby`、初始聚焦、Tab 焦点陷阱（含 Shift+Tab 回绕）、Esc 关闭、关闭后焦点归还触发元素；年龄门同样为 dialog，但不允许 Esc 跳过，必须二选一。
  - 记录列表项支持 `Enter` / `Space` 激活，并补 `aria-label`。
  - Toast 加 `role="status" aria-live="polite" aria-atomic="true"`，读屏器可播报。
  - 全站 `:focus-visible` 可见焦点环（鼠标 / 触摸不出现）；输入框与文本域 `outline:none` 仅保留给非键盘焦点，键盘聚焦显示高对比描边；`forced-colors` 下改用系统色。
  - `@media (prefers-reduced-motion: reduce)` 关闭动画与过渡。
- **分享元信息（OG/Twitter）**：`og:*` 由错误的 `name=` 改为 `property=`；`og:image` 改为绝对地址的 `public/og-cover.png`（1200×630，`scripts/gen-og-cover.py` 生成），补 `og:image:type/width/height/alt`、`og:locale`、`canonical`；`twitter:card` 改为 `summary_large_image`。
- **性能**：断语库 `reading-library.json`（1920 条，约 640 KB）由打包进主文件改为**独立 chunk 按需加载**（`reading-library-*.js` ≈ 285 KB / gzip 21 KB）；首屏入口 JS 从约 753 KB 降到约 231 KB（gzip 87 KB）；首屏不请求断语库，进入结果页 / 记录详情后加载并重渲染；未加载时回退到本卦自带主题句（与库中同句）。
- **数据**：持久化范围收窄为 `records / quiz / faceResult / savedCast`。起卦草稿（所问之事、话题、报数/数字输入、诚心确认、结果）**完全不再写入 `localStorage`**（`wenxiang.v2` 中不再出现 `cast`、`castGateAck` 字段）。
- **版本**：`package.json` / 关于页 升至 `0.3.0`；引擎 `ENGINE_VERSION` 仍为 `0.2.0`（算法口径未变）。
- **CI**：新增 `Data checks (yao-ci + source closure)` 步骤（`npm run verify`）。

### 测试
- Vitest 8 个文件 **56 项** 通过（原 48 项 + 断语库按需加载 3 项 + 分享卡数据/折行 4 项 + 断语库动态加载语料 1 项）。
- `npx tsc --noEmit` 0 错；`npm run verify` 通过（爻辞 384 + 卦辞 64；断语库 1920；4 个来源 id 全部命中）。
- Headless Chrome（CDP，430×860 移动视口）对 `dist` 做 31 项交互/无障碍/分享卡冒烟，全部通过（含 dialog 初始焦点、焦点陷阱、Esc 关闭与焦点归还、Enter 打开记录、reduced-motion、focus-visible、分享图 900×1200 生成与下载、无横向滚动）。
- 构建产物：`index-*.js` 231.12 KB（gzip 87.38 KB）、`reading-library-*.js` 284.73 KB（gzip 21.03 KB）、`index-*.css` 29.20 KB（gzip 6.69 KB）。

### 已知限制
- `navigator.share` 仅部分移动端浏览器支持（需 HTTPS）；桌面端与不支持的浏览器只提供「保存分享图」。微信内置浏览器对 `a[download]` 与 Web Share 支持有限，可长按预览图另存。
- 断语库改为独立 chunk 按需加载：首次进入结果页需下载 ≈ 285 KB（gzip 21 KB）；构建时已纳入 Service Worker 预缓存清单，二次访问可离线使用。

## v0.2.0 及之前

见仓库提交记录：`3451740`（首版）、`d316034`（测试 + CI + datetime-local 溢出修复）、`60bb592`（所问不缓存 + a11y 基础 + OG + 一键回首页）、`1c51a2e`（384 条公版爻辞 + 1920 条断语库 + 体用色标）。
