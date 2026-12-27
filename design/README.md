# design/ — 问象交互稿（设计真源）

单文件、双击即开的交互稿：`prototype.html`。它把**全部已实现页面（v0.6.0）**放在同一个「430×860 圆角手机」里，顶部一条工具栏可切换 26 屏，底部标注条说明这一屏在做什么。

> 文件包含两类内容，`prototype.html` 里按注释分了两段：
> 1. 产品真实样式（构建时从 `src/styles/app.css` 原样注入，已含岁序观察样式；改 `app.css` 后重建即同步）
> 2. 交互稿外壳（工具栏、标注条、圆角手机、CSS 示意分享卡）——**不属于产品样式，不要拷进 `src/`**

## 打开方式

直接用浏览器打开 `design/prototype.html`（`file://` 可用，无需服务器、无外链、离线可用）。

- 顶部工具栏：`‹` / 下拉选屏 / `›` 逐屏翻；`标注` 复选框可收起标注条。
- 宽屏（≥560px）显示为 430×860 圆角手机；窄窗（手机直接打开）自动铺满。
- 屏幕分两组：**已实现 · v0.6.0**（23 屏：既有 19 屏 + 岁序观察 4 屏）、**弹层 / 特殊状态**（3 屏）。
- 新功能出稿时，待确认的屏临时放进 `new` 组（下拉里显示「新增 · 待确认」），确认并实现后回写为 `impl` 组。

## 源文件

```
design/
  build.mjs          构建脚本：拼 CSS + JS + 数据 → prototype.html；--check 只校验是否同步
  prototype.html     产物（提交进仓库，供直接打开；不参与 vite 打包）
  src/
    core.js          图标、梅花易数引擎、断语、面相规则、岁序算法（节气表来自 DATA.TERMS）、全局状态 S、动作表 ACT/INP/CHG
    views.js         既有 13 视图 + 6 弹层 + 壳（顶栏 / tabbar / 年龄门 / 弹层）+ 来源登记（6 条）
    sui-views.js     岁序观察 4 屏（说明 / 今日岁序 / 二十四节气 / 年度复盘）
    boot.js          屏幕目录 SCREENS（每屏 enter() 造状态 + 一句标注）、渲染 paint()、示例记录 seedRecords()、事件委托
    shell.css        交互稿外壳样式（标注条、圆角手机、分享卡示意图）
```

约定：
- `core.js / views.js` 的规则与文案尽量与 `src/` **逐条对齐**；数据从 `src/` 注入：`HEX_SRC / GIST`（`src/engine/meihua.ts`）、`LEGAL`（`src/content/legal.ts`）、`YAO`（`src/data/yao-ci.json`）、`TERMS`（`src/data/solar-terms.json`，201 年 × 24 节气）。改了这些文件或 `src/engine/sui.ts`，重建交互稿即同步。
- 交互稿的 `S` 是内存态，刷新即回到首页；示例记录在每次切屏时重置（`resetForScreen()`），保证任意一屏都能单独打开看；`S.recBack` 模拟产品里的返回去向（记录详情返回「我的记录」或「年度复盘」）。
- 交互稿里模拟的东西（不调模型、不发请求、保存分享图只 toast）在 `SCREENS[].note` 里写明；AI 有 Key 态可在「关于」填任意字符串后回结果页查看。

## 命令

```bash
node design/build.mjs          # 重建 design/prototype.html
node design/build.mjs --check  # 校验 prototype.html 与 design/src 一致（CI / 提交前）
```

`npm run verify` 已包含 `node design/build.mjs --check`：改了 `design/src/*` 却忘了重建，会直接失败。

## 工作流（自 v0.6.0 起生效）

**默认顺序：先交互稿，后代码。**

1. **出稿**：新功能 / 修复先在 `design/src/*` 里改或加屏（每屏在 `SCREENS` 注册 `label` / `note` / `enter()`；新屏先放 `new` 组，并在 `SCREEN_GROUPS` 临时加 `{ key: 'new', label: '新增 · 待确认' }`），`node design/build.mjs`，把 `prototype.html` 给用户过目。
2. **确认**：文案、版式、边界态（空态、越界输入、弹层）以交互稿为准；待确认的屏标在「新增 · 待确认」组，文案/配色有争议的地方写进 note。
3. **实现**：按交互稿改 `src/`（`src/styles/app.css` 吃进交互稿确认的 CSS，逐字对齐文案）。
4. **回写**：实现完成后回到交互稿——把该屏从 `new` 组移到 `impl` 组、标注改「已实现 · vX.Y.Z」、把 `enter()` 里写死的示例数据换成与实现一致的口径、去掉「新增」小签；若新增数据源，在 `design/build.mjs` 的 `DATA` 里从 `src/` 注入；再 `node design/build.mjs` 重建并提交。
5. **守卫**：`node design/build.mjs --check` 必须在 `npm run verify` 里通过；`prototype.html` 更新与代码改动放在同一个提交里。

**例外**：紧急小修（错别字、样式 1px、线上热修）可以先改代码，但同一个提交里必须补上第 4 步的回写；不能只改代码不改交互稿。

### 新增一屏的检查表

- [ ] `SCREENS` 里加一项：`id`、`group: 'new'`、`label`、`note`（一句话说清这屏做什么 + 哪些是新增/待确认）、`enter()` 造好该屏需要的状态；如有需要，在 `resetForScreen()` 里补清理。
- [ ] `VIEWS` 表注册渲染函数；`TITLES` 加顶栏页名；`goBack()` 加返回映射；主/二级页判断 `isMainView()` 是否需要变化。
- [ ] 文案过一遍 `docs/plan-sui.md` §2 的文案红线；不出现「吉凶 / 运势 / 化解 / 改运 / 预测未来 / 精准」等词（否定句也不写）。
- [ ] 结构 / 尺寸沿用既有类（`.pagehead / .factrow / .card / .notebox / .btn / .sec .sh / .pw`）；新类先写进 `src/styles/app.css`（或临时 `design/src/sui.css` 并在实现时并入 `app.css`）。
- [ ] `node design/build.mjs` 后用无头浏览器过一遍：无控制台报错、无横向溢出（430×860 与 375×667）、主按钮首屏可见。

## 无头冒烟（可选）

`scripts/tmp/check-prototype.mjs` 是一次性验证脚本（不进仓库主线）：用本机 Chrome 的 CDP 打开 `prototype.html`，逐屏测量溢出、跑关键流程（起卦全流程、年度复盘切年、出生年 1990/1984/越界、弹层、年龄门），并截图到系统临时目录。改动交互稿后可跑：

```bash
node scripts/tmp/check-prototype.mjs
```

最近一次结果：**22/22 通过，0 条 JS 报错/警告**（2026-12-27，v0.6.0 已实现同步态交互稿）。
