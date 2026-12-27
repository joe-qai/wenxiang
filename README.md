# 问象 Wenxiang

> 问象见微，事在人为。

传统文化学习与自我复盘工具：**面相观察**（15 道自述式题目，照镜自查、可跳过）+ **梅花易数起卦推演**（时间 / 报数 / 数字三种起卦，给出本卦、互卦、变卦与体用五类关系）。

- 线上地址（GitHub Pages）：<https://joe-qai.github.io/wenxiang/>
- 技术栈：Vite 5 + React 18 + TypeScript + Zustand + vite-plugin-pwa（纯静态 SPA + PWA）
- 当前版本：v0.5.3（应用 `0.5.3`；引擎 `0.2.0` 算法口径未变）
- 测试：`npm test`（Vitest，16 个文件 189 项：梅花易数规则/42 条引擎向量/体用/时间起卦/六类文案/面相跳过/记录与回看/黄金样本/公版爻辞与断语库/解码库按需加载/分享卡数据与二维码深链/分级敏感词表与上线内容安全扫描/P0 体积与无障碍守卫/AI 演示与 BYOK 边界守卫（白名单与 CSP/客户端与请求体/六步后处理与降级））；数据校验 `npm run verify`（`verify-yao-ci.mjs` + `check-sources.mjs` 来源引用闭包 + `check:sensitive`）；CI 见 `.github/workflows/deploy.yml`
- 合规与文档：代码 `LICENSE`（MIT）、内容授权 `CONTENT-LICENSE.md`、隐私政策 / 用户协议 / PIPIA 摘要见 `docs/` 与「关于 → 隐私与协议」、引擎口径见 `docs/engine-spec.md`

## 定位与边界

- 仅作传统文化学习与自我复盘参考，**不构成**预测、医疗、投资、法律或心理建议；不宣称任何准确率，不做“化解 / 改运”类服务。
- **AI 辅助表达为自带 Key（BYOK）直连**：不使用代理、本站无服务器中转；默认不请求，只有你在结果页主动点击「用 AI 改写表达」时，浏览器才向白名单 5 家（Agnes AI 演示默认 / DeepSeek / 通义千问 DashScope 兼容 / OpenAI / OpenRouter）之一发送一次「卦象事实 + 规则层解读」；**默认不发送所问之事**（开启「一并发送所问之事」需二次确认）；Key 只存页面内存（刷新即失效，不落盘）；生成结果经 Schema/A1 词表/出处闭包/事实一致性核对后带「AI 辅助表达 · 内容经规则核对」标识与 8 位编号展示，失败即降级回规则模板并提示原因码；未填 Key 时只显示本机演示文案。不上传照片、不调摄像头、无支付、无账号体系，数据仅保存在这台设备的浏览器本地存储（`localStorage` key `wenxiang.v2`；只持久化记录、问卷进度、面相结果与已保存标记，**起卦草稿、所问之事与 Key 不落盘**，可随时在「关于 → 删除我的数据」一键清空。
- 「起卦之前」设“三不占”必经页：**无事不起卦、不信不起卦、心不诚不起卦**；须写下所问之事并勾选诚心确认后才能选择起卦方式，所问之事会带入起卦页、结果页与记录详情。
- 首屏年龄提示面向 18 岁以上成年人；拒绝后可在本页内“返回，重新选择”，无需刷新。
- v1 明确**不包含**风水、解梦、紫微斗数、中医望诊；后续版本再评估。

## v0.5.3 改了什么（起卦之前 H5 两侧留白）

- 起卦之前页左右两侧新增少量自适应留白：`.gatepage{padding:0 clamp(5px,2vw,8px)}`（叠加主区域 18px 后 H5 左右约 23–26px），内容不再贴边；三栏平铺铺满、30px 页头、一屏主按钮与全部逻辑保持不变。

## v0.5.2 改了什么（起卦之前自适应 · 三栏平铺铺满）

- 「起卦之前」不再单独压缩页面：三不占改为**三等栏横向平铺铺满整行**（`grid-template-columns:repeat(3,minmax(0,1fr))`），每格「序号圈 + 标题 + 一句短注」竖排居中；页头 `h1` 恢复 30px。
- 整页按视口自适应（`gatepage` flex 纵向 `space-between` 分布，字号用 `clamp()` 随宽度微调），矮屏（高度 ≤600）仅收紧间距；**主按钮「三不占已确认，选择起卦方式」在常见手机一屏完整可见**，实测 430×860 / 390×844 / 375×667 / 360×640 / 320×568 整页溢出均为 0。
- 保留 `#matterInput`、`#gateBtn`、`role=checkbox`、`label htmlFor`、`aria-describedby`、2 字校验与一级词拦截/中性改写逻辑；v0.5.1 的紧凑压缩样式被本版取代。

## v0.5.1 改了什么（起卦之前一屏显示，已被 v0.5.2 取代）

- 精简「起卦之前」确认页：三不占收起为 3 行单行卡片（无事不起卦 · 先写下真正想问的那件事 / 不信不起卦 · 不信这套规则就别勉强 / 心不诚不起卦 · 只是好奇试探，请改日再来），去掉与顶栏重复的标题装饰与多余小节标题，副标题与输入提示压到单行。
- 主按钮「三不占已确认，选择起卦方式」在 430×860 / 390×844 / 375×667 / 360×640 首屏内完整可见且**整页无需滚动**（360×640 实测溢出 0，原溢出 378）；320×568 主按钮仍完整可见。
- 「暂不起卦，回首页」改为文字链接，免责声明单行；`#matterInput`、`#gateBtn`、`role=checkbox`、`label htmlFor`、`aria-describedby` 等无障碍关联与校验逻辑全部保留。

## v0.5.0 改了什么（AI 辅助表达 · BYOK 真实调用）

- **白名单 5 家 / Agnes 默认**：Agnes AI（`https://apihub.agnes-ai.com/v1/chat/completions`，默认 `agnes-2.5-flash`，另 `agnes-3.0-flash` / `agnes-3.0-pro`）、DeepSeek、通义千问（DashScope 兼容）、OpenAI、OpenRouter；端点写死为产品常量，不支持任意自定义 URL；CSP `connect-src` 只放行这 5 个域名 + `self`。
- **只在你点击时请求**：结果页「02 AI 辅助表达」无 Key 时仍显示演示卡（带「演示 · 未调用模型」徽标）；有 Key 时显示「用 AI 改写表达」按钮——不点击不联网、不预加载；每次点击最多 1 次请求，20 秒超时，不自动重试，可「取消生成」（AbortController）。
- **Key 只存内存**：关于页填 Key →「保存到本次会话」只进内存 store（刷新/关闭页面即失效，不写 localStorage/sessionStorage、不进记录/分享/日志）；切换服务方自动清空 Key；「清除 Key」一键清空。代理一行保持「未开放」。
- **所问之事二级开关**：默认关；关闭时请求体只有 `fact` + `rule`（不含所问之事、问卷答案、复盘文字、日期）；开启需在关于页二次确认，开启后生成按钮旁提示「本次将发送所问之事」，请求体以 `matterForByok` 附带。
- **六步后处理**：Schema → A1 词表 → 出处闭包 → 事实一致性（卦名仅本/互/变、关系词唯一、数字白名单、拒绝绝对化）→ AI 标识（「AI 辅助表达 · 内容经规则核对」+ 8 位编号 `aiId` + 提供方/模型）→ 交付或降级（`provider_blocked / network / timeout / rate_limited / auth / schema_invalid / word_blocked / source_closed / fact_mismatch / cancelled` 非阻断 toast + 保留规则模板与演示文案）。
- **记录与分享**：点「记入我的记录」时 AI 结果随记录保存在本机（`record.ai`），记录详情以「02 AI 辅助表达（生成时）」回看；**分享卡/分享文案/二维码零 AI 内容**（第 7 项）；「复制带编号文案」自动附「（AI 辅助表达 · 内容经规则核对 · 编号 xxxxxxxx）」。
- **性能与隐私**：AI 卡（`components/AiSection.tsx`）懒加载，BYOK 重模块（prompt/client/pipeline/run）点击时才动态加载；入口 gzip 74.91 KB（≤75 KB）；隐私政策、用户协议短版与 PIPIA 同步补充 BYOK 直连、Key 仅内存与默认不发送所问之事的说明。

## v0.4.0 改了什么（AI 辅助表达 · 演示模式）

- 按拍板**启动 AI**：接入方式 **自带 Key（BYOK）**、**不使用代理**、**demo 演示**、**不实际请求 LLM**。
- 结果页新增「AI 辅助表达」演示卡片（本机规则模板改写 + 过 A1 词表），带徽标「演示 · 未调用模型」与说明「未联网、未调用任何模型、未发送任何数据」。
- 关于页新增「AI 辅助表达（演示）」节：BYOK 已选、代理未开放；Key 输入为非受控密码框，**不读取、不保存、不发送**，可一键清空。
- 分享卡/分享文案不含 AI 内容；隐私政策与 PIPIA 同步补充演示模式说明。

## v0.3.9 改了什么（Lighthouse 五项 P0）

- **首屏拆包**：分享面板（`SharePanel`）、爻辞库、断语库、协议正文、面相三视图、关于页全部按需懒加载；入口 gzip 101.25 KB → **73.53 KB**。
- **允许缩放**：移除 viewport 的 `maximum-scale=1`。
- **单选语义**：问卷选项与话题单选补 `role="radiogroup"`；记录筛选/回看结果改用 `aria-pressed`。
- **表单标签**：所问之事、起卦时间、报数/数字输入、复盘 textarea 全部关联 label 与描述。
- **语义标题**：首页、结果页、记录详情、问卷题组、关于页以 `h1` 承载标题，每视图恰好 1 个。

## v0.3.8 改了什么（分享兜底恢复）

- **「保存」仍直接存图**；**「分享」优先调起系统分享选择第三方应用**（带 PNG + 文案）。
- **恢复 v0.3.5 的复制文案兜底**：在微信内置浏览器等不支持 `navigator.share` 的环境、或系统分享调用失败时，自动复制分享文案（可粘贴到微信等应用），并提示图片先点「保存」；复制也失败才提示先保存。

## v0.3.7 改了什么（分享弹窗两按钮职责分离）

- **「保存」直接把分享图存到本机**：点击即触发 PNG 下载/存图，不复制文案、不调系统分享。
- **「分享」只调起系统分享选择第三方应用**：支持 Web Share 时带 PNG + 文案调起系统分享面板（不带 `url`）；浏览器不支持或系统分享失败时，明确提示先点「保存」再从相册选择图片发送，不再偷偷复制文案或自动下载。

## v0.3.6 改了什么（合规补齐与关于页精简）

- **关于页精简**：去掉「无障碍与分享」一节；来源出处卡片不再显示右上角来源代码 id 与任何网址链接；「算法口径」卡片与页脚不再显示版本号与引擎号。
- **A1 敏感词表**：新增 `src/content/forbidden.ts`（一级硬拦截+中性替换、二级禁用宣传词、三级中性改写，古籍按引文属性放行），接入所问之事、复盘一句话、解读输出与分享文案；`npm run verify` 增加 `check:sensitive` 上线内容扫描，CI 同步执行。
- **A2 隐私三件套**：`docs/privacy.md`、`docs/terms.md`、`docs/pipia.md`，并在「关于 → 隐私与协议」提供短版弹窗（隐私政策 / 用户协议 / 个人信息影响评估，右上角 × 关闭）。
- **A3 仓库治理**：`LICENSE`（MIT 代码）、`CONTENT-LICENSE.md`（内容授权）、`public/robots.txt`、`public/sitemap.xml`。
- **A4 引擎规格**：`docs/engine-spec.md` + `src/test/engine-vectors.test.ts`（42 条数据驱动向量，覆盖余 0 取 8/6、子时换日、时辰交界、跨年、闰月与极值）。
- 引擎口径不变（`0.2.0`）；v0.4.0 起「AI 辅助表达」以演示模式上线（BYOK 交互演示，不实际请求 LLM）。

## v0.3.5 改了什么（提示条与分享入口）

- **提示条（toast）改浅色半透明**：宣纸色半透明底 + 背景模糊 + 墨色文字，去掉黑底；仍在顶部（顶栏下方），不遮底部按钮。
- **分享弹窗「保存」「分享」两个按钮常在**：「分享」即第三方应用入口——支持 Web Share 时调起系统分享（能带文件就带 PNG，否则仅文字），不支持时复制分享文案到剪贴板（可粘贴到微信等应用），复制失败才退回下载；分享按钮无障碍名称「分享到微信等第三方应用」。

## v0.3.4 改了什么（界面细节打磨）

- **年龄门按钮**：「我已满 18 岁，进入」按文案收缩为紧凑按钮（高 46，居中）。
- **去掉重复标题与多余 logo**：首页 / 我的记录 / 关于的顶栏不再重复显示标题（浏览器标签标题保留）；首页只保留左上角「象」logo，hero 里重复的「象」印章去掉。
- **分享卡**：去掉右下角「问象 Wenxiang」署名；二维码与说明文案改为**底部居中**（二维码 112px，下方两行居中文字），仍不含站点地址明文。
- **分享弹窗按钮**：预览卡宽度统一为 `min(74%, 39vh)`，按钮行与卡片等宽居中；「保存 / 分享」更紧凑（高 44、最大宽 132），左右不越出卡片。
- **提示条（toast）**：移到顶部（顶栏下方），不再遮挡报数起卦页的「起卦」按钮、话题选项与底部标签栏。

## v0.3.3 改了什么（分享回看与弹窗收尾）

- **深链回看底部只留「我也起一卦」**：被分享扫码打开的结果页不再显示「记入我的记录」（也不会写入记录），来源说明注明「所问之事与话题没有随分享传递，也不会记入你的记录」；自己起卦的结果页仍保留「记入我的记录 / 生成分享卡 / 再起一卦」。
- **分享弹窗关闭入口移到右上角**：去掉按钮行里的「关闭」文字按钮，按钮行只剩「保存」（支持系统分享时另有「分享」）；弹窗右上角新增 × 关闭按钮（40×40 触控区，`aria-label="关闭分享面板"`，Tab 可聚焦、Esc 与点遮罩仍可关闭、关闭后焦点归还）。内容超出时在弹窗内滚动，× 固定不动。

## v0.3.2 改了什么（深链体验）

- **扫码回看不弹年龄门**：分享深链 `#hex=卦序.动爻` 直接进入卦象结果页；只有点「我也起一卦」进入起卦流程时才弹 18 岁提示（普通访问首页仍先弹）。
- **深链来源不可二次转发**：`#hex=` 打开的结果页完全隐藏「生成分享卡」；`shared` 标记不持久化，重新起卦后恢复。
- **主按钮「我也起一卦」**：深链结果页的「再起一卦」改为「我也起一卦」，并显示「分享回看 · 未含所问之事」与来源说明。
- **分享面板精简**：取消独占一行的「关闭」，一行三按钮「保存 / 分享 / 关闭」（aria-label 保留完整含义）。

## v0.3.1 改了什么（分享卡）

- **分享卡片**：去掉卡面上的站点地址明文；站点入口改为**右下角二维码**（本地用 `qrcode-generator` 编码，不联网）。
- **二维码内容**：`https://joe-qai.github.io/wenxiang/#hex=卦序.动爻` —— 只有卦序与动爻，没有所问之事、话题、日期或任何个人信息；扫开/打开该链接会直接还原同一卦（本卦、互卦、变卦、体用与动爻全部按同一规则重算）。
- **分享文案与系统分享**：`navigator.share` 的载荷只带 PNG 文件 + 文案，**不再带 `url` 字段**，文案也不含站点地址；按钮文案改为「分享到微信等…」（仅浏览器支持 Web Share 时显示）。
- **直接分享到微信**：安卓 Chrome / 移动端浏览器支持 Web Share 时，点「分享到微信等…」→ 系统分享面板 → 微信，图片与文字一起发；不支持时（桌面浏览器、部分内置浏览器）保存 PNG，在微信里长按图片即可转发给朋友或保存。

## 本轮（v0.3.0）做了什么

- **修复「所问之事被缓存」**：`partialize` 收窄为 `records / quiz / faceResult / savedCast`；`cast` 草稿（所问之事、话题、报数/数字输入、诚心确认、结果）整体不再写入 `localStorage`。
- **公版爻辞 + 断语库**：`src/data/yao-ci.json`（64 卦 × 6 爻 = 384 条爻辞 + 64 条卦辞，公版《周易》，维基文库底本）经 `src/data/yao.ts` 访问；`src/data/reading-library.json`（64 卦 × 5 体用 × 6 话题 = 1920 条）由 `scripts/gen-reading-lib.mjs` 生成；结果页可展开动爻爻辞原文，体用关系带中性色标标签。
- **分享**：`index.html` 使用 `property="og:*"` 元信息 + 1200×630 的 `public/og-cover.png`（`scripts/gen-og-cover.py` 生成）；卦象结果页新增「生成分享卡」（E5 / P1-B）：纯本地 Canvas 绘制 900×1200 分享图（卦名 + 体用 + 一句中性提示 + 问象标识 + 免责声明），可保存 PNG，支持 `navigator.share` 系统分享降级；**不含所问之事、不上传、不生成短链**。
- **无障碍**：弹层 `role="dialog"` + `aria-modal` + `aria-labelledby/describedby`、初始聚焦、Tab 焦点陷阱、Esc 关闭（年龄门除外）、关闭后焦点归还；记录项支持 Enter/Space 激活；toast `role="status" aria-live="polite"`；`:focus-visible` 可见焦点环（鼠标/触摸不打扰）；`prefers-reduced-motion` 关闭动效；「跳到主要内容」skip link；`forced-colors` 适配。
- **来源与出处**：`src/data/sources.ts` 登记 4 类来源（`zhouyi.yao` 古籍原文、`wenxiang.advice.v1` 断语库、`wenxiang.face.v1` 面相规则、`wenxiang.engine.v1` 算法规则），结果页/记录详情标注出处，关于页列出来源表；`scripts/check-sources.mjs` 校验数据与代码中的 `sourceId` 全部命中登记表（无未登记、无悬空登记），已接入 `npm run verify` 与 CI。
- **性能**：断语库改为按需动态加载（独立 chunk `reading-library-*.js` ≈ 285 KB，首屏入口 JS 从 753 KB 降到 ≈ 231 KB）；首屏不请求断语库，进入结果页后加载并触发重渲染。

## 本地开发

```bash
npm install
npm run dev        # 本地开发（注意 base 为 /wenxiang/，访问 http://localhost:5173/wenxiang/）
npm run typecheck  # tsc --noEmit
npm run build      # 类型检查 + 构建 + postbuild（复制 404.html）
npm run preview    # 预览 dist
```

### 推送（需环境变量 GITHUB_TOKEN）

```bash
node scripts/push-github.mjs "commit message"   # 通过 GitHub API 提交当前工作区到 joe-qai/wenxiang@main
```

脚本只从环境变量读取 token，不落盘、不打印；工作区文件清单即目标树（node_modules/dist 等自动忽略）。

## 部署

仓库已内置 GitHub Actions 工作流 `.github/workflows/deploy.yml`：推送到 `main` 后自动构建并发布到 GitHub Pages。

首次启用：仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**，然后等待 Actions 里的 “Deploy to GitHub Pages” 运行完成即可。

## 目录结构

```
src/
  App.tsx            # 壳 + 全部页面（首页/年龄提示/面相/三不占/起卦/结果/记录/关于）
  data/face.ts       # 15 道面相观察题、规则条目、出处
  data/reading.ts    # 六类问事、体用五类关系文案、复盘提示生成
  engine/meihua.ts   # 确定性梅花易数引擎（起卦、互卦、变卦、体用、trace、农历换算）
  engine/face.ts     # 面相规则命中（跳过项不参与）
  state/store.ts     # Zustand + persist（记录/问卷/起卦/引导状态）
  state/ui.ts        # toast / 弹层 / 年龄提示状态
  styles/app.css     # 宣纸 + 黛墨 + 朱砂主题样式
  data/yao-ci.json   # 公版《周易》64 卦爻辞 + 卦辞（384 + 64）
  data/yao.ts        # 爻辞访问层（yaoAt / yaoTitle / yaoText / yaoCiOf）
  data/reading-library.json  # 断语库 1920 条（按需动态加载）
  data/sources.ts    # 来源登记表（sourceId 唯一登记处）
  share/shareCard.ts # E5 分享卡：纯本地 Canvas 绘制（含二维码深链）+ 分享文案
  version.ts         # 应用版本常量
scripts/
  fetch-zhouyi.mjs   # 维基文库拉取 + 清理 + 繁转简 → yao-ci.json
  verify-yao-ci.mjs  # 爻辞完整性校验
  gen-reading-lib.mjs# 生成断语库 JSON
  check-sources.mjs  # sourceId 引用闭包校验（CI）
  gen-og-cover.py    # 生成 public/og-cover.png（Pillow）
  push-github.mjs    # GitHub API 推送脚本
public/              # favicon.svg、og-cover.png（1200×630）与 PWA 图标（pwa-192/512/maskable）
```

## 合规口径

对外文案避免使用“算命、占卜、预测吉凶、改运、玄学”等作为卖点或标题；统一表述为“传统文化学习与自我复盘”。每条规则与解读均附出处，推演过程可逐步复核。
