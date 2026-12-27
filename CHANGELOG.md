# 更新日志（CHANGELOG）

本项目遵循「日期 + 语义化版本」记录；日期均为北京时间。

## v0.6.0 — 2026-12-27

主题：**新增第三模块「岁序观察」（观人 · 问事 · 观时）：用干支与节气看今日、今年与二十四节气，并把「我的记录」按年归档成时间轴；纯历法换算，不评断好坏、不落盘。**

### 新增
- **首页第三张入口卡**「其三 · 观时 · 岁序观察」（赭黄配色，水印「岁」），位于「观人 · 面相观察」「问事 · 起卦推演」之后；点击先过说明页。
- **四屏**（均为二级页：顶栏返回 + 页名 + 回首页，无 tabbar；`src/pages/SuiViews.tsx`，整页懒加载）：
  - `yearIntro` 岁序观察说明页：三格（60 甲子 / 24 节气 / 按年归档）+ 三步（看今日 / 看今年 / 归记录）+ 口径说明 + 主按钮「查看今日岁序」。
  - `yearNow` 今日岁序：深墨主卡（年 / 月 / 日三柱 + 节气已过天数 / 距下一节气天数）、天干地支五行生肖纳音 chips、01 今年说明（立春起止）与出处、02 出生年（可选；四位年份，仅页面内 `useState`，不保存不上传；越界提示 1900–2100；结果给出年柱、属相与「本命年 / 冲太岁 / 六合 / 无特殊关系」，标注「只是传统历法里的说法」）、03 今年的记录与「打开年度复盘」、二十四节气入口、免责。
  - `yearTerms` 二十四节气：当年 24 节气网格（已过淡出、当前节气高亮、十二「节」右上角标「节」）、图例、怎么读这张表、回今日岁序。
  - `yearReview` 年度复盘：按年归档本机记录（年份 pill 倒序、今年标「· 今年」）、年份干支与统计（条数 / 卦象 / 面相）、时间轴（点击进入既有记录回看，返回回到年度复盘）、空态。
- **岁序引擎** `src/engine/sui.ts`（`SUI_ENGINE_VERSION = '1.0.0'`；`ENGINE_VERSION` 仍 `0.2.0`）：立春换岁、十二节换月建 + 五虎遁、日柱锚点 2000-01-01 戊午按日推算、节气区间查询、出生年关系、`beijingToday()` 东八区日历日。
- **节气表** `src/data/solar-terms.json`（1900–2100，每年 24×4 位 MMDD，20.8 KB / gzip 约 1.2 KB）：`scripts/gen-solar-terms.mjs` 用 astronomy-engine（VSOP87，`SearchSunLongitude`，+8h 取日期）生成；支持 `--check`（并入 `npm run verify`）与 `--edge`（距午夜 ≤10 分钟边界条目 64 条）。
- **来源登记 2 条**：`wenxiang.sui.v1`（原创整理）、`wenxiang.sui.engine.v1`（换算规则）；关于页「算法口径」新增「岁序 · 换岁」「岁序 · 日柱」两行。
- **返回去向 `recBack`**（`'records' | 'yearReview'`，不持久化）：从年度复盘点进记录，返回回年度复盘；从「我的记录」点进，返回回「我的记录」。

### 口径与边界
- 换岁 / 换月按日：交节当日 00:00 起算；节气日期为东八区日历日，只到「日」不到「时」。
- 出生年只在本次页面计算：不写 store、不写 localStorage（`partialize` 仍仅 `records / quiz / faceResult / savedCast`）、不写 sessionStorage。
- 文案不出现「吉凶 / 运势 / 化解 / 改运 / 预测未来 / 精准」等词（否定句也不写），统一用「不评断好坏」；`src/data/sui.ts`、`src/pages/SuiViews.tsx` 已纳入内容安全扫描与构建守卫。
- 不新增记录类型、不改既有记录数据结构（老数据零迁移）、不接 AI、不进分享卡与 `#hex=` 深链。

### 交互稿同步
- `design/prototype.html` 重建为 v0.6.0 已实现同步态：岁序 4 屏移入「已实现 · v0.6.0」组（共 23 屏）+ 3 个弹层；`design/build.mjs` 注入 `DATA.TERMS`（节气表单点真源）；原 `design/src/sui.css` 已并入 `src/styles/app.css` 并删除；来源列表去掉「v0.6 新增」小签；交互稿 `recBack` 与实现一致。
- 交互稿无头冒烟 22/22、0 JS 报错；`npm run verify` 含 `proto:check`。

### 验证
- Vitest **18 个文件 236 项**通过（新增 `sui.test.ts` 28 项、`sui-terms.test.ts` 9 项；`p0-build.test.ts` 18 项含 8 项岁序守卫；`content-safety.test.ts` 加 2 个扫描目标）；`tsc --noEmit` 0 错误；`npm run verify` 通过；`npm run build` 成功。
- 构建产物：入口 `index-*.js` 213.11 kB / gzip 75.37 kB；岁序 `SuiViews-*.js` 34.92 kB / gzip 7.90 kB 按需懒加载（实测首屏不加载、进入岁序才加载）。
- 构建产物 CDP 实测 23/23（430×932 / 390×844 / 375×667）：今日三柱与独立复算一致；出生年 1990 庚午·本命年、1984 甲子·冲太岁、1800 越界提示，输入框保持焦点且不写 `localStorage`；节气表 24 格 / 12 节 / 当前高亮；年度复盘 2026·2025 切年与统计、空态；年度复盘 → 记录详情 → 返回年度复盘；我的记录 → 详情 → 返回我的记录；返回链；`#hex=34.5` 深链回归；三视口无横向溢出；控制台 0 报错。
- Lighthouse 移动端本地构建产物 3 次：年龄门态 100/100/100/100（3 次性能 100/100/99，中位 100；LCP 1.7 s、TBT 0 ms、CLS 0）；已确认态 100/100/100/100。

## v0.5.6 — 2026-12-27

主题：**修复 v0.5.5 误删表单基础样式导致的起卦输入框变形（`.field input`、时间输入、pills、readout、三不占卡片等全部恢复为 v0.5.4 原样）。**

### 变更
- **恢复被误删的样式区**（`src/styles/app.css`）：v0.5.5 调整面相区块时替换范围过大，连同 `/* forms */` 段一并删除；已从 v0.5.4 精确恢复：`.field{margin-bottom:14px}`、`.field label`、`.field input{height:56px;font-size:24px;serif;...}`、`.field input:focus`、`.field.err`、`.field input[type=datetime-local]` 与 `::-webkit-date-and-time-value`、`.row2`、`.pills/.pill/.pill.on`、`.sectlabel`、`.cta`、`.readout` 系列、`.center`、`.gatecard`、`.gate-item` 系列。起卦方式选择、时间起卦、数字起卦、报数起卦的输入框/胶囊选项/推演读数全部恢复原样式。
- 面相三视图与起卦之前页的 v0.5.5 调整不受影响；版本号 `0.5.6`。
- 新增守卫：`p0-build.test.ts` 新增「起卦表单基础样式守卫」，逐条断言表单输入/时间输入/pills/readout/三不占卡片规则存在，防止后续区间替换误删。

### 验证
- 无头 Chrome（430×932）：数字起卦 `#numA` 计算样式恢复为 `height 56px / font-size 24px / Noto Serif SC / border-radius 15px / card 背景`；时间起卦 `input[type=datetime-local]` 为 `height 48px / font-size 15px / appearance none / 宽度 394px（右缘 412 = 内容右缘）`；截图确认输入框、胶囊标签、读数样式已还原。
- Vitest **16 个文件 191 项**通过；`npm run verify` 通过；`npm run build` 成功；入口 `index-*.js` gzip 74.69 KB、CSS gzip 8.13 KB。
- CDP 回归：v0.5.0 35/35、v0.3.9 28/28、v0.3.6 19/19、v0.3.8 10/10。

## v0.5.5 — 2026-12-27

主题：**「面相观察」三视图恢复常规屏标准字号与间距（不再一律压缩），与其它页面一致；仅矮屏启用紧凑排版；修复上一题按钮图标空白。**

### 变更
- **常规屏恢复标准尺码**（`src/styles/app.css`）：v0.5.4 的面相收紧规则全部移入 `@media (max-height:720px)`；高度大于 720px 的常规手机（iPhone 14 Pro Max 430×932、430×860、390×844、375×812 等）沿用与其他页面一致的标准样式：`pagehead` 14px 顶距 / `h1` 30px、`fact` 17px/11px、`steps` 14px/12.5px、卡片内边距 16px、问卷 `qprompt` 24px、`opt` 15px/内边距 15px、`quiznav` 上距 24px、`quizhint` 上距 12px。
- **左右边距与首页一致**：面相三视图内容盒仍为 `main` 的 18px 左右内边距（430 宽下内容区 x=18–412，与首页入口卡片完全相同），不再叠加压缩后的内缩观感。
- **恢复标准页头结构**：说明页恢复可见「面相观察」`h1`（`k 其一 · 观人` + h1 30px + sub）；结果页恢复「观察结果」kicker，与其他页面的 `pagehead` 一致。
- **矮屏自适应保留**：`max-height:720px`（375×667 / 360×640 等）启用紧凑规则；`max-height:600px`（320×568）再收紧一档；15 题（含跳过项与上一题/下一题）仍全部一屏可答。
- **修复上一题按钮空白**：`.quiznav .prev svg` 此前无宽高（计算为 0×0），补 `width:20px;height:20px;display:block`。
- 版本号 `0.5.5`；入口 `index-*.js` gzip 74.69 KB、CSS gzip 7.70 KB；引擎口径不变（`0.2.0`）。

### 验证
- 六视口实测（430×932 / 430×860 / 390×844 / 375×667 / 360×640 / 320×568）：说明页整页溢出 0、主按钮完整可见（bottom 671 / 671 / 695 / 607 / 607 / 533px）；问卷 15 题逐题溢出 0、导航与跳过项全可见；结果页无横向溢出与越界元素。
- 起卦之前五视口：溢出 0，主按钮完整可见（top 623 / 611 / 478 / 463 / 390px）。
- Vitest **16 个文件 190 项**通过（面相守卫更新为 v0.5.5：常规标准尺码 + 720/600 两档矮屏 + 上一题图标尺寸）；`npm run verify` 通过；`npm run build` 成功。
- CDP 回归：v0.5.0 35/35、v0.3.9 28/28、v0.3.6 19/19、v0.3.8 10/10。

## v0.5.4 — 2026-12-27

主题：**「起卦之前」页内去重标题（顶栏已显示「起卦之前」）；「面相观察」三视图补齐 H5 适配（跳过项修复、说明页与问卷一屏、结果页标题适配）。**

### 变更
- **起卦之前去重标题**（`src/App.tsx` `VCastGate`）：页内不再渲染可见的 `<h1>起卦之前</h1>`（顶栏 `.ttl` 已显示「起卦之前」），仅保留 `<h1 className="sr-only">起卦之前</h1>` 供读屏；副标题与三不占三栏平铺、两侧留白、一屏主按钮、全部逻辑与无障碍关联不变。
- **修复跳过项被隐藏的样式冲突**：全站「跳到主要内容」链接类名 `.skip` 与问卷选项 `.opt.skip` 冲突，导致「暂未观察到（跳过本题）」继承绝对定位（`top:-60px`、宽 100vw）被裁切且横向溢出。现跳转链接改为 `.skiplink`，跳过项恢复正常选项流并完整可见（所有平台受益，H5 尤为明显）。
- **面相说明页 H5 适配**（`src/pages/FaceViews.tsx` `VFaceIntro` + `src/styles/app.css`）：与顶栏标题去重（大标题改 sr-only，保留「其一 · 观人」小标）；收紧页头、三宫格指标、三步说明卡与提示条的间距/字号；「4 类」指标改为「三停 · 五岳 / 五官 · 神态」两行平衡展示；主按钮「开始观察」在五个 H5 视口首屏完整可见。
- **问卷页 H5 适配**：题面 `clamp(20px,5.6vw,24px)`、选项内边距 11px、间距收紧；页尾提示改用 `.quizhint`；`@media (max-height:600px)` 进一步收紧（题面 18px、选项 8px/14px、按钮 46px）。15 题（含 4 选项题 + 跳过项）在五视口全部整页溢出 0，上一题/下一题与跳过项均完整可见。
- **结果页 H5 适配**：去掉与顶栏重复的「观察结果」kicker；`h1` 使用 `clamp(23px,6.8vw,30px)`，320 宽也单行；正文无横向溢出。
- 版本号 `0.5.4`；入口 `index-*.js` gzip 74.69 KB、CSS gzip 8.02 KB；引擎口径不变（`0.2.0`）。

### 验证
- 无头 Chrome 五视口（430×860 / 390×844 / 375×667 / 360×640 / 320×568）：
  - 起卦之前：整页溢出均 0，主按钮完整可见（top 626 / 614 / 481 / 465 / 393px）。
  - 面相说明：整页溢出均 0，主按钮完整可见（bottom 541 / 565 / 565 / 565 / 502px）。
  - 面相问卷：15 题逐题测量整页溢出均 0，导航按钮与跳过项全可见（跳过项右边界 412 / 372 / 357 / 342 / 302px，均等于内容右缘、不再溢出）；`.opt.skip` 计算定位为 static。
  - 面相结果：无横向溢出、无越界元素；`h1` 单行显示。
- Vitest **16 个文件 190 项**通过（起卦之前守卫更新为 v0.5.4 含 sr-only 标题；新增 1 项「面相观察 H5 适配」守卫：三视图包裹、`.skiplink` 解冲突、问卷裁剪/矮屏规则）；`npm run verify` 通过；`npm run build` 成功。
- CDP 回归：v0.5.0 35/35、v0.3.9 28/28、v0.3.6 19/19、v0.3.8 10/10。

## v0.5.3 — 2026-12-27

主题：**「起卦之前」H5 适配补齐：左右两侧增加少量自适应留白（不贴边），三栏平铺铺满与一屏主按钮保持不变。**

### 变更
- **两侧留白**（`src/styles/app.css` `.gatepage`）：新增 `padding:0 clamp(5px,2vw,8px)`，叠加 `main` 的 18px 后，H5 左右留白约 23–26px（320px 屏约 23px、375px 屏约 25.5px、430px 屏约 26px），内容不再贴边。
- 三不占 `.gate-tiles` 仍三等栏平铺铺满；`h1` 仍 30px；`@media (max-height:600px)` 仅对矮屏（≤600 高）收紧间距并微调副标题/标签/确认项字号与内边距（320×568 保持溢出 0）；逻辑与无障碍关联不变。
- 版本号 `0.5.3`；入口体积与引擎口径（`0.2.0`）不变。

### 验证
- 无头 Chrome 实测五视口：`main` 溢出高度均 0、主按钮完整可见（430×860 639–689px；390×844 627–677px；375×667 494–544px；360×640 478–528px；320×568 402–452px）；三不占标题单行不换行，截图确认左右留白约 23–26px。
- Vitest 16 个文件 189 项通过（`p0-build.test.ts` 守卫断言更新为 v0.5.3 含两侧留白）；`npm run verify` 通过；`npm run build` 成功。
- CDP 回归：v0.5.0 35/35、v0.3.9 28/28、v0.3.6 19/19、v0.3.8 10/10。

## v0.5.2 — 2026-12-27

主题：**「起卦之前」改为按视口自适应：三不占改为三等栏左右平铺铺满，整页纵向分布；不再单独压缩页面/字号（取代 v0.5.1 的紧凑压缩做法），主按钮仍在首屏完整可见。**

### 变更
- **起卦之前页重构**（`src/App.tsx` `VCastGate`）：根容器 `.gatepage`（`display:flex; flex-direction:column; justify-content:space-between`），页头 `.gatehead`（`h1 起卦之前` 恢复 30px + 单行副标题）、三不占 `.gate-tiles`（`role="group" aria-label="三不占"`，3 个 `.gate-tile` 三等栏横向平铺：一 无事不起卦 / 先写下真正想问的事；二 不信不起卦 / 不信这套规则就别勉强；三 心不诚不起卦 / 只是好奇试探，改日再来）、`.gate-form`（`label.gate-label htmlFor="matterInput"` + `#matterInput` + `#matterHint` + `.opt.gate-ack` 复选项「想清楚了，诚心起这一卦，不预设答案。」）、`.gate-actions`（`#gateBtn` 主按钮「三不占已确认，选择起卦方式」+ `.gate-foot` 文字链接「暂不起卦，回首页」）、页脚 `disclaimerline gate-disc`「三不占为传统规约提醒；本工具不提供预测或化解服务。」。
- **样式**（`src/styles/app.css`）：`.gate-tiles` 用 `grid-template-columns:repeat(3,minmax(0,1fr))` 左右平铺铺满；`.gate-tile` 竖排（序号圈 + 标题 + 短注居中，标题与短注用 `clamp()` 随视口微调，不再整页统一缩小字号）；`.opt.gate-ack` 用 `clamp(12.5px,3.8vw,14px)`；`@media (max-height:600px)` 仅收紧间距与极小屏（≤600 高）字号，保证 320×568 一屏；删除 v0.5.1 的 `.gatecard.compact` / `.gate-row` 等压缩规则。
- **逻辑不变**：2 字校验、`filterContent(matter,'input')` 拦截/中性改写、`go('castPick')`；无障碍关联（`aria-required`、`aria-describedby`、`role="checkbox"`、`aria-checked`）全部保留。
- 入口体积 `index-*.js` 211.41 KB / gzip 74.74 KB；CSS 34.49 KB / gzip 7.64 KB；引擎口径不变（`0.2.0`）。

### 验证
- 无头 Chrome 实测（`scripts/tmp/measure-gate.mjs`，本地与线上）：`main` 溢出高度均 **0**、主按钮完整可见——430×860：按钮 639–689px；390×844：627–677px；375×667：494–544px；360×640：473–523px；320×568：417–467px。截图确认三栏平铺左右铺满、文案居中。
- Vitest：**16 个文件 189 项**通过（`p0-build.test.ts` 的起卦之前守卫改为 v0.5.2 断言：`.gatepage`、`gate-tiles`、3 个 `gate-tile`、`h1 30px`、三等栏 grid、`justify-content:space-between`、不含 `.gatecard.compact` 与 `.gate-row`）；`npm run verify` 通过；`npm run build` 成功。
- CDP 回归：v0.5.0 35/35、v0.3.9 28/28、v0.3.6 19/19、v0.3.8 10/10 全过。

## v0.5.1 — 2026-12-27（已被 v0.5.2 取代）

主题：**「起卦之前」一屏显示：精简三不占确认内容，主按钮「三不占已确认，选择起卦方式」在常见手机首屏内完整可见（无需滚动）。**

### 变更
- **精简起卦确认**（`src/App.tsx` `VCastGate`）：
  - 去掉与顶栏重复的大 kicker「其二 · 问事」与三行长说明，改为紧凑页头（`h1 起卦之前` + 单行副标题「先确认三不占，再写下这一次要问的事（不会缓存）。」）。
  - 三不占卡片由「序号 + 标题 + 两行解释 ×3」精简为 **3 行单行卡片**：`无事不起卦 · 先写下真正想问的那件事` / `不信不起卦 · 不信这套规则就别勉强` / `心不诚不起卦 · 只是好奇试探，请改日再来`（`role="group" aria-label="三不占"`）。
  - 所问之事：标签保留 `label htmlFor="matterInput"` 与 `aria-describedby="matterHint"`，提示压缩为单行；输入框、maxLength=60、必填与 2 字校验、一级词拦截逻辑不变。
  - 诚心确认：去掉多余小节标题，复选项文案精简为「想清楚所问的事，诚心起这一卦，不预设答案。」（保留 `role="checkbox" aria-checked` 与可访问名称）。
  - 主按钮之后的「暂不起卦，回首页」由大号 ghost 按钮改为居中文字链接；免责声明压缩为单行并收紧间距；移除底部多余留白。
- **样式**（`src/styles/app.css`）：新增 `.gatehead/.gatecard.compact/.gate-row/.gate-label/.gate-hint/.opt.gate-ack/.gate-cta/.gate-foot/.gate-disc`；不涉及其他页面。
- 入口体积 `index-*.js` 211.30 KB / gzip 74.72 KB；CSS 33.83 KB / gzip 7.49 KB；引擎口径不变（`0.2.0`）。

### 验证
- 无头 Chrome 实测（`scripts/tmp/measure-gate.mjs` 临时脚本，可复现）：`main` 溢出高度与主按钮可见性——430×860：溢出 0、按钮 413–463 完整可见（原溢出 82）；390×844：溢出 0（原 137）；375×667：溢出 0、按钮 413–463 完整可见（原溢出 314、按钮在屏外）；360×640：溢出 0、按钮 413–463 完整可见（原溢出 378）；320×568：主按钮 452–502 仍完整可见（仅页脚文字略可滚动）。
- Vitest：**16 个文件 189 项**通过（`p0-build.test.ts` 新增 1 项起卦之前精简结构与无障碍关联守卫）；`npm run verify` 通过；`npm run build` 成功。
- CDP 回归：v0.5.0 35/35、v0.3.9 28/28、v0.3.6 19/19、v0.3.8 10/10 全过（起卦流程 `#matterInput`、`.opt[role=checkbox]`、`#gateBtn`、`暂不起卦，回首页` 均兼容）。

## v0.5.0 — 2026-12-27

主题：**「AI 辅助表达」BYOK 真实调用上线：白名单 5 家（Agnes AI 为演示默认）、Key 只存内存、默认不发送所问之事、CSP 仅放行白名单域、六步后处理失败即降级规则模板**。

### 决策（2026-12-27 用户拍板）
- 第 3–7 项按建议直接定（详见 `deliverables/product-strategy/ai-byok-build-plan-wenxiang-2026-12-27.md`）：所问之事二级开关保留、默认关（开启需二次确认）；显式标识 + 内容编号 `aiId`；备案/法务暂缓不作为开发门禁；AI 不进分享卡。
- 用户补充：**白名单 5 家均支持，演示默认使用 Agnes AI**（新增第 5 家）；**Key 只存内存**（取消「本机记住」，不写任何 Web Storage）。不使用代理、无本站服务器中转。

### 变更
- **新增 BYOK 模块**（`src/interpreter/`）：`types.ts`（原因码/事实层/规则层/`AiResult`）；`labels.ts`（轻量常量：标识「AI 辅助表达 · 内容经规则核对」、原因码文案、服务方展示名/模型列表/默认值）；`castKey.ts`（卦象签名）；`providers.ts`（5 家白名单端点：Agnes `https://apihub.agnes-ai.com/v1/chat/completions`（默认 `agnes-2.5-flash`，另 `agnes-3.0-flash` / `agnes-3.0-pro`）、DeepSeek、通义千问 DashScope 兼容、OpenAI、OpenRouter；`isAllowedEndpoint`、`AI_CONNECT_SRC`）；`prompt.ts`（系统提示 + 请求体构造：只含 `fact` + `rule`，开关开启时 `matterForByok` 过 A1 词表）；`client.ts`（`fetch` 直连 + 20s 超时 + 外部取消 `signal`；401/403→auth、429→rate_limited、非 2xx→network、非 JSON/缺 content→schema_invalid、AbortError→timeout、用户取消→cancelled；Key 只进 `Authorization` 头）；`pipeline.ts`（六步：Schema → A1 `guardGeneratedOutput` → 出处闭包（仅 `wenxiang.advice.v1`）→ 事实一致性（卦名仅本/互/变、关系词唯一、数字白名单、拒绝绝对化）→ 注入 `aiId`（FNV-1a 8 位十六进制）与标识 → 交付或降级）；`run.ts`（一次改写编排）；`demo.ts` 保留作无 Key/未生成时的演示文案（v0.4.0 行为）。
- **内存态 `src/state/ai.ts`**：Zustand 纯内存 store（**无 persist**）：`key`、`providerId`（默认 `agnes`）、`model`（默认 `agnes-2.5-flash`）、`allowMatter`（默认 `false`）、`status`、`result`/`resultFor`/`reason`；`setProvider` 重置模型并清空 Key；`setModel` 只接受白名单模型。
- **结果页 02 节**（新增懒加载组件 `src/components/AiSection.tsx`）：无 Key → 演示卡（徽标「演示 · 未调用模型」）；有 Key 未生成 → 说明 + 「用 AI 改写表达」按钮；生成中 → 「取消生成」；成功 → 徽标 + 8 位编号 + 提供方/模型 + 文案 + 「复制带编号文案」（自动附「（AI 辅助表达 · 内容经规则核对 · 编号 xxxxxxxx）」）+ 「重新生成」；失败 → 非阻断 toast + 保留规则模板与演示文案 + 原因说明。**不自动请求**：只有点击按钮才动态 `import('./interpreter/run')` 并最多发 1 次请求。
- **关于页**（`src/pages/AboutView.tsx`）：重写「AI 辅助表达（自带 Key · BYOK）」节：服务方下拉（5 家，Agnes 标注演示默认）、模型下拉（随服务方切换）、密码框 +「保存到本次会话」（仅内存）+「清除 Key」、当前 Key 状态、「生成时一并发送所问之事」复选框（默认关；开启前弹 `alertdialog` 二次确认，可取消）、代理保持「未开放」、说明端点固定白名单与 CORS 失败会降级。
- **记录**：`RecordItem` 新增可选 `ai?: AiResult`；「记入我的记录」时若当前卦已有成功结果则随记录保存；记录详情显示「02 AI 辅助表达（生成时）」同标识与编号，「原文与推演」顺延 03；Key 永不进入记录、localStorage、sessionStorage、分享卡、分享文案或二维码。
- **CSP**（`index.html`，仅构建产物保留；`vite.config.ts` 在 dev server 下自动去掉以免阻断 HMR）：`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' + 5 个白名单域; worker-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`。
- **体积**：`AiSection`（2.48 KB gzip）懒加载、`run` 重模块 chunk 3.13 KB gzip 仅点击时加载、`providers` 0.52 KB gzip；入口 `index-*.js` 211.52 KB / **gzip 74.91 KB**（≤75 KB）；CSS 32.65 KB / gzip 7.30 KB。
- **样式**：`.byokselect`、`.switchrow`、`.confirmbox`、`.aiid`。
- **文案同步**：`docs/privacy.md`、`docs/pipia.md`、`src/content/legal.ts`（隐私政策/PIPIA 短版）补充 BYOK 直连、Key 仅内存、默认不发送所问之事与降级说明。
- 引擎口径不变（`0.2.0`）。

### 测试
- `npx tsc --noEmit` 0 错；Vitest **16 个文件 188 项**通过：新增 `ai-providers.test.ts`（5 项：白名单/Agnes 默认/端点拒绝/模型配对/CSP 与 labels 同步）、`ai-client.test.ts`（15 项：请求体不含/含所问之事、白名单拦截、401/403/429/5xx、非 JSON、网络错误、超时、取消、`runAiRewrite` 编排、内存态默认值与切换清空）、`ai-pipeline.test.ts`（9 项：Schema 围栏与非法结构、A1 拦截与 L3 改写、出处闭包、事实一致性、成功标识与稳定编号、原因码文案）；更新 `ai-demo.test.ts`（4 项，含入口不静态引入 BYOK 重模块、组件不自动请求）与 `content-safety.test.ts`（纳入 7 个 interpreter 模块与 `AiSection.tsx`）。
- `npm run verify` 通过（爻辞/卦辞、来源闭包、A3 内容扫描）；`npm run build` 成功。
- Headless Chrome CDP 实测 **35 项**全过（`scripts/tmp/verify-v050.mjs`，`fetch` 测试桩不发真实请求）：未配 Key 演示卡 + 0 请求；CSP 就位且无违规；关于页 5 家/Agnes 默认/3 模型/开关默认关/代理未开放；Key 输入与保存不落盘；二次确认取消/开启；配 Key 后不点击不请求、点击仅 1 次请求 POST Agnes 端点带 Bearer 与 `agnes-2.5-flash`；默认请求体无 `matterForByok`、开启后附带所问之事；成功徽标/编号/提供方模型/复制带编号；分享面板无 AI 字样/编号/Key；记录保存与详情回看（02 AI / 03 原文）；401、429、超时、非 JSON、事实不一致降级 toast 且保留模板；取消生成；刷新后 Key 清除、开关复位、记录仍在且无 Key；切换服务方模型跟随；全程无外部资源请求与未捕获异常。
- 往期回归：v0.3.9（28/28）、v0.3.6（19/19）、v0.3.8（10/10）全过；v0.4.0 脚本因关于页演示输入改为 BYOK 设置（预期变更，8/10，旧断言已由 v0.5.0 覆盖）。

## v0.4.0 — 2026-12-27

主题：**「AI 辅助表达」演示模式上线：自带 Key（BYOK）交互演示、不使用代理、不实际请求 LLM**。

### 决策（2026-12-27 用户拍板）
- **启动 AI**：选择 **BYOK（用户自带 Key）**，**不使用代理**；本阶段为 **demo 演示**，**不实际请求 LLM**（不联网、不调用任何模型）。

### 变更
- **新增 `src/interpreter/demo.ts`**：`AI_ENABLED = true`、`AI_MODE = 'byok-demo'`；`buildAiDemo(cast, reading)` 用规则层 `gist / p0 / advice` 在本机改写为演示文案，并经 A1 `filterContent` 过滤；模块无网络原语、无 Key 读写、无 localStorage/sessionStorage。
- **显式标识**：徽标「演示 · 未调用模型」、标签「AI 辅助表达 · 演示模式」、说明「演示文案：由本机规则模板改写生成，未联网、未调用任何模型、未发送任何数据。」——不把模板改写冒充为真实 AI 生成内容。
- **结果页**：新增「02 AI 辅助表达」卡片（演示徽标 + 演示文案 + 说明），原「原文与出处」顺延为 03。
- **关于页**：新增「AI 辅助表达（演示）」节——BYOK 已选、代理标注未开放；模型服务 Key 为非受控密码框（**不读取、不保存、不发送**）+「清空输入」按钮；并说明真实接入前仍需确认主体、完成备案/登记与标识评估。
- **隐私与协议同步**：`docs/privacy.md`、`docs/pipia.md` 与关于页协议短版补充 AI 演示模式说明（不联网、不调用模型、Key 不读取不保存不发送）。
- **分享卡/分享文案不含 AI 内容**：演示模式不生成真实 AI 文案，故不加 AI 标识；真实接入后按拍板项 7 另行处理。
- 新增样式 `.llmcard / .llmrow / .llmbadge / .llmtext / .llmnote / .byokkey`。
- 引擎口径不变（`0.2.0`）。

### 测试
- `npx tsc --noEmit` 0 错；Vitest **13 个文件 159 项**通过（新增 `src/test/ai-demo.test.ts` 4 项：仅 BYOK 演示、源码无网络/存储/密钥原语、BYOK 输入非受控、演示文案确定且过 A1 词表与上线扫描、结果页带标识且不进分享卡）；`content-safety` 扫描纳入 `src/interpreter/demo.ts`；`npm run verify` 通过；`npm run build` 成功（入口 `index-*.js` 209.23 KB / **gzip 74.01 KB**，仍 ≤75 KB；`AboutView` chunk 4.21 KB / gzip 2.24 KB）。

## v0.3.9 — 2026-12-27

主题：**Lighthouse 五项 P0 补齐：首屏入口拆包（gzip 101.25 → 73.53 KB）、viewport 允许缩放、单选组 radiogroup、表单 label 关联、语义 h1**。

### 变更
- **P0-PF-01 首屏拆包**：
  - `parseShareHash` 抽到无依赖的 `src/share/shareHash.ts`（`shareCard.ts` 再导出兼容旧引用）；入口不再静态引入 `shareCard` / `qrcode-generator`。
  - 分享面板移至 `src/components/SharePanel.tsx`，由 `React.lazy` 按需加载（含 `qrcode-generator` 与绘制逻辑，独立 chunk gzip 11.82 KB）；保留「保存直接存图 / 分享调系统分享 / 不可用时复制文案」的 v0.3.8 行为。
  - 爻辞库 `yao-ci.json` 改为结果页挂载后动态 `import('./data/yao')`（独立 chunk gzip 8.94 KB）；未加载时爻辞显示「（暂缺）」，加载完成自动重渲染。
  - 隐私与协议正文移至 `src/components/LegalSheet.tsx` 懒加载（gzip 3.21 KB），标签元数据拆到 `src/content/legalMeta.ts`。
  - 面相三视图（说明 / 问卷 / 结果）移至 `src/pages/FaceViews.tsx`、关于页移至 `src/pages/AboutView.tsx`，均按需懒加载；主内容区用 `Suspense` 兜底「载入中…」。
  - 入口 JS：`index-*.js` 208.34 KB / **gzip 73.53 KB**（清单基线 101.25 KB）；首屏只加载入口 + CSS，不请求分享面板、断语库、爻辞库、面相、关于、协议任一懒加载块。
- **P0-AC-01 允许缩放**：`index.html` viewport 删除 `maximum-scale=1`，保留 `width=device-width,initial-scale=1,viewport-fit=cover`；系统 200% 缩放不再被禁。
- **P0-AC-02 单选组语义**：
  - 面相问卷 `.opts` 补 `role="radiogroup"` + `aria-labelledby="qPrompt"`（题面作组名）；`TopicPills` 补 `role="radiogroup"` + `aria-label="这件事更接近哪一类？"`；所有 `role="radio"` 均在 radiogroup 内。
  - 记录筛选与「后来怎样了」回看结果由 `role="tablist"/"tab"` 降级为 `role="group"` + `aria-pressed`（本来就不是页签，不带来 tabpanel 负担）。
- **P0-AC-03 表单 label**：
  - `#matterInput` 关联 `<label htmlFor="matterInput">` + `aria-describedby="matterHint"` + `aria-required`；`#timeInput` 补 `<label htmlFor="timeInput">起卦时间</label>`。
  - 报数起卦 `#repA/#repB`、数字起卦 `#numA/#numB` 补唯一 id、`label htmlFor`、`aria-describedby`（`repAHint` / `repBHint` / `numHint`）与 `aria-invalid`。
  - 复盘一句话 textarea `#fbNote` 补 `.sr-only` 关联 label（新增工具类）。每个视图的输入控件均有可访问名称。
- **P0-SE-03 语义 h1**：首页 `.bigname`、结果页与记录详情 `.hn`（卦名）、问卷 `.qtitle` 改为 `<h1>`；CSS 类样式与行高保持，视觉零变化；每个视图恰好 1 个 `h1`（首页「问象」/ 结果页「泽山咸」/ 关于页「问象」等）。
- **守卫测试**：新增 `src/test/p0-build.test.ts`（7 项）：viewport 不含 `maximum-scale`/`user-scalable`、入口不静态 import `shareCard` 与 `data/yao`、四个懒加载模块存在、`radiogroup` 与无 `tablist/tab`、label 关联、h1 语义。
- 引擎口径不变（`0.2.0`）；LLM 仍关闭（设计稿待拍板）。

### 测试
- `npx tsc --noEmit` 0 错；Vitest **12 个文件 155 项**通过；`npm run verify` 通过；`npm run build` 成功：
  - `index-*.js` 208.34 KB（gzip 73.53 KB）、`index-*.css` 31.23 KB（gzip 7.06 KB）
  - 懒加载块：`SharePanel` gzip 11.82 KB、`reading-library` gzip 21.03 KB、`yao` gzip 8.94 KB、`FaceViews` gzip 5.71 KB、`LegalSheet` gzip 3.21 KB、`AboutView` gzip 1.55 KB、`legalMeta` gzip 0.15 KB
- Headless Chrome CDP 实测 **28 项**全过（`verify-v039`）：构建产物无 `maximum-scale`；首页/年龄门首屏不请求任何懒加载块；首页、面相三视图、起卦五页、结果页、记录列表、记录详情、关于页、深链回看均恰好 1 个 `h1`；问卷与话题单选均有 `radiogroup`；6 个输入 + 1 个 textarea 均有可访问名称与描述关联；无 `tablist/tab` 孤立角色；分享面板懒加载后「保存直接下载」、协议弹窗打开/切换/Esc、深链 `#hex=31.3` 爻辞加载等回归通过。v0.3.6（19 项）与 v0.3.8（10 项）回归全部通过。
- Lighthouse 四项分数**仍待实测回填**（本机无 `lighthouse` CLI，不虚构分数；命令见清单 §4）。

## v0.3.8 — 2026-12-27

主题：**恢复分享兜底：不支持系统分享或分享失败时复制分享文案，可粘贴到微信等应用**。

### 变更
- 保留 v0.3.7 的两按钮职责：**「保存」直接触发 PNG 存图**；**「分享」优先调起 `navigator.share` 系统分享面板选择第三方应用**（可分享文件时带 PNG + 文案，无 url；仅文字时降级文字系统分享）。
- 恢复 v0.3.5 已验证可用的复制文案兜底：当浏览器不提供 `navigator.share`（微信内置浏览器、部分桌面浏览器、内嵌 WebView 等）或系统分享抛错（非用户取消 AbortError）时，复制 `buildShareText` 文案到剪贴板（Clipboard API → `execCommand` 兜底），toast 提示「已复制分享文案，可粘贴到微信等应用；图片请先点『保存』」；复制也失败才提示先「保存」，不误报已下载、也不自动下载。
- 底部说明随能力切换：支持时「『保存』直接存图；『分享』调起系统分享选择第三方应用」，不支持时「『保存』直接存图；『分享』复制文案，可粘贴到微信等应用，图片请点『保存』」。
- 引擎口径不变（`0.2.0`）。

### 测试
- Vitest 11 个文件 **148 项**通过；`npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功。
- Headless Chrome CDP 实测 **10 项**全过（`verify-v038`）：保存直接下载；系统分享带 PNG 无 url 且不复制；不支持系统分享时复制文案（含卦名/免责/扫码提示、无站点地址）并提示粘贴到微信；系统分享失败降级复制；复制也失败时明确提示先保存；仅文字系统分享仍调系统面板。

## v0.3.7 — 2026-12-27

主题：**分享弹窗两按钮职责明确：「保存」存图、「分享」调系统分享选第三方应用**。

### 变更
- **「保存」**：点击直接触发分享卡 PNG 下载/存图（仅本机生成，不上传），不复制文案、不调系统分享。
- **「分享」**：只负责调起 `navigator.share` 系统分享面板，让用户在第三方应用中选择发送目标；可分享文件时带 PNG + 文案（无 url、无站点地址明文），不支持文件时降级为仅文字系统分享。移除原先「不支持 Web Share → 复制文案」「系统分享失败 → 复制文案/自动下载」的兜底，改为明确 toast 提示「请先点『保存』存图，再到微信等应用选择图片发送」/「系统分享不可用，请点『保存』存图后再从相册分享」；用户主动取消（AbortError）静默处理。
- 底部说明随浏览器能力切换为「『保存』直接存图；『分享』调起系统分享选择第三方应用」或「『保存』直接存图；当前浏览器不支持系统分享，存图后可在相册选择图片发送」；分享卡预览图 alt 由「右下角有回看二维码」修正为「下方有回看二维码」。
- 引擎口径不变（`0.2.0`）；两按钮尺寸与位置保持 v0.3.4 规格。

### 测试
- Vitest 11 个文件 **148 项**通过；`npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功。
- Headless Chrome CDP 实测 **10 项**全过（`verify-v037`）：保存按钮直接触发 PNG 下载且不复制/不调系统分享；系统分享带 PNG + 文案无 url；不支持系统分享与分享失败均不复制、不自动下载而是提示先保存；仅文字系统分享仍调起系统面板；底部说明与 alt 文案对应。

## v0.3.6 — 2026-12-27

主题：**关于页精简；A1–A4 合规补齐（分级词表、隐私三件套、许可证与治理文件、引擎规格与 42 条向量）**。

### 变更
- **关于页精简（按用户要求）**：删除「无障碍与分享」整节；来源与出处卡片去掉右上角来源 id 与网址链接（只留类型、标题、来源机构与说明）；「版本与算法口径」改称「算法口径」，去掉「版本」「引擎」两行，页脚同步去掉 `v0.3.6` 字样，来源卡也不再出现 `ENGINE_VERSION`。
- **A1 输入/输出敏感词表**：新增 `src/content/forbidden.ts`（L1 疾病诊断/生死寿命/投资买卖/灾祸恐吓/改运消灾/亲属相克/招揽未成年人 → 硬拦截并替换中性提示；L2 禁用宣传词 → 拦截不上线；L3 宿命/绝对化表述 → 映射中性表达；古籍原文 `kind='quote'` 放行并附引文标注）。接入「起卦之前」所问之事与「后来怎样了」一句话、`buildReading` 输出、`buildShareText` 与分享卡绘制文案；新增 `check:sensitive` 上线内容扫描并纳入 `npm run verify` 与 CI。
- **A2 隐私与协议短版**：新增 `docs/privacy.md`、`docs/terms.md`、`docs/pipia.md`；页面「关于 → 隐私与协议」提供三份短版弹窗（隐私政策 / 用户协议 / 个人信息影响评估，右上角 × 关闭、Esc 关闭、Tab 切换）。文案与实际存储一致（仅 `localStorage('wenxiang.v2')` 与 `sessionStorage('wenxiang.ageAck')`）。
- **A3 仓库治理文件**：`LICENSE`（MIT，代码）、`CONTENT-LICENSE.md`（原创内容非商业与引文授权口径）、`public/robots.txt`、`public/sitemap.xml`（只收录静态首页，不列 hash 伪路径）。
- **A4 引擎规格与向量**：`docs/engine-spec.md`（输入/输出/历法与时辰口径/边界规则/版本规则）；`src/test/engine-vectors.test.ts` 42 条数据驱动向量（4 组取余 + 18 条时间 + 20 条报数/数字）+ 64×6 结构性不变量断言。
- **分享文案顺手修正**：「图片右下角二维码」改为「图片下方二维码」，与 v0.3.4 居中版一致。
- 引擎口径不变（`0.2.0`）；v1 维持不接 LLM，LLM 接入设计稿待确认后再实现。

### 测试
- Vitest 11 个文件 **148 项**通过；`npx tsc --noEmit` 0 错；`npm run verify` 全过（含来源闭包与敏感词扫描）；`npm run build` 成功：`index-*.js` 260.02 KB（gzip 101.25 KB）、`reading-library-*.js` 284.73 KB（gzip 21.03 KB）、CSS 31.08 KB（gzip 7.02 KB），`robots.txt` / `sitemap.xml` 进入产物。
- Headless Chrome CDP 实测 **19 项**全过（`verify-v036`）：关于页三处精简、三份协议弹窗打开/切换/Esc、一级词硬拦截、三级词改写放行、`robots.txt` 与 `sitemap.xml` 200；v0.3.5（13 项）、v0.3.4（24 项）、v0.3.3（33 项）回归全部通过。

## v0.3.5 — 2026-12-27

主题：**提示条改浅色半透明；分享面板「保存 + 分享」双按钮常在（分享即第三方应用入口）**。

### 变更
- **提示条（toast）不再黑底**：改为宣纸色半透明底 + 背景模糊（`rgba(245,239,225,.72)` + `backdrop-filter: blur(8px)`）、墨色文字、细描边与轻阴影；位置仍在顶部（顶栏下方 64px），不遮底部按钮。
- **分享面板「保存」「分享」两个按钮始终都在**：不再只在支持 Web Share 可分享文件时显示「分享」。点击「分享」的行为按浏览器能力分级：
  1. 支持 Web Share 且可分享文件 → 调起系统分享，载荷为 PNG 文件 + 文案（不带 `url`，无站点地址）；
  2. 支持 Web Share 但不可分享文件 → 调起系统分享（仅标题 + 文案），并提示图片可点「保存」后再发；
  3. 不支持 Web Share（部分桌面浏览器 / 微信内置浏览器等）→ 复制分享文案到剪贴板（Clipboard API，失败退回 `execCommand`），toast 提示可粘贴到微信等应用；若系统分享抛错（非用户取消）也降级为复制文案，复制也失败才退回下载图片。
- 分享按钮无障碍名称改为「分享到微信等第三方应用」；弹窗底部说明随能力切换（支持时说明可调起系统分享发图片；不支持时说明会复制文案、图片点保存）。
- 两个按钮仍在卡片宽度内并居中，尺寸不变（高 44、最大宽 132）；引擎口径不变（`0.2.0`）。

### 测试
- Vitest 8 个文件 **60 项** 通过；`npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功：`index-*.js` 255.46 KB（gzip 96.92 KB）、`reading-library-*.js` 284.73 KB（gzip 21.03 KB）、CSS 30.32 KB（gzip 6.90 KB）。
- Headless Chrome CDP 实测 **13 项**全过（`verify-v035`）：无 Web Share 时两按钮都在且点「分享」复制文案（含卦名/免责声明/扫码提示、无站点地址、不触发下载）；有 Web Share 可分享文件时系统分享带 PNG 且无 `url`；只能文字分享时降级为纯文字分享并提示；系统分享抛错时降级复制文案；toast 计算样式为浅色半透明 `rgba(245,239,225,·)` + 墨色文字；报数起卦随机取数 toast 位于顶部且不与任何按钮重叠。

## v0.3.4 — 2026-12-27

主题：**细节打磨：按钮/弹窗尺寸、重复标题与 logo、分享卡居中、提示条不再压按钮**。

### 变更
- **年龄门进入按钮按文案收缩**：「我已满 18 岁，进入」不再是通栏大按钮（高 46、左右内边距 30、水平居中）；「返回，重新选择」同理。
- **主视图顶部去掉重复标题**：首页、我的记录、关于三个主视图的顶栏 `.ttl` 不再显示文字（浏览器标签页 `document.title` 保留）；首页左上角保留唯一的「象」logo，hero 里重复的「象」印章去掉（保留「问象」大字）。
- **分享卡**：
  - 去掉右下角「问象 Wenxiang」署名（品牌只在卡面顶部出现一次）。
  - 二维码与说明文案改为底部居中：二维码 112px 居中（`x=394..506, y=1020..1132`），下方两行居中文字「扫码回看同一卦」「打开后可看互卦、变卦与动爻原文 · 仅供传统文化学习 · 不含所问之事」。仍不出现站点地址明文，二维码内容不变（`#hex=卦序.动爻`）。
- **分享弹窗按钮更紧凑且不超出卡片**：预览图宽度统一为 `min(74%, 39vh)`（与 3:4 比例、52vh 高度上限一致），按钮行 `max-width:min(74%,39vh)` 与卡片等宽并居中对齐；按钮高 44、字号 14、最大宽 132（支持系统分享时「保存 / 分享」并排，各自 ≤132）。
- **提示条（toast）移到顶部**：由底部 `bottom:88px` 改为顶部 `top:64px`（顶栏下方），不再遮挡报数起卦页的「起卦」按钮、话题选项或底部标签栏。
- 引擎口径不变（`0.2.0`）。

### 测试
- Vitest 8 个文件 **60 项** 通过（分享卡绘制用例改为断言：二维码底部居中、底部文案居中且含扫码提示与免责声明、品牌只在顶部出现一次）。
- `npx tsc --noEmit` 0 错；`npm run verify` 通过；`npm run build` 成功：`index-*.js` 254.69 KB（gzip 96.60 KB）、`reading-library-*.js` 284.73 KB（gzip 21.03 KB）、CSS 30.17 KB（gzip 6.87 KB）。
- Headless Chrome CDP 实测 **24 项**全过（`verify-v034`）：年龄门按钮尺寸/居中；三主视图顶栏无重复标题、首页仅一个「象」logo；390×860/640/560 三档视口随机取数提示位于顶部且不与任何按钮/选项重叠；分享弹窗按钮行与卡片等宽且居中、保存按钮 132×44、矮视口（430×600）下卡片按 39vh 收缩仍不越界；导出分享卡 PNG 像素校验二维码居中（码块 96px、中心 x≈450/450）、底部文案居中、右下角无朱砂品牌、`jsQR` 解码为 `…/#hex=31.3`；支持系统分享时「保存 / 分享」两按钮同样不越界。v0.3.3 的 33 项回归全部通过。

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
