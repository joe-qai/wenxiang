# 岁序观察（天干地支）落地方案 · v0.6.0

> 状态：**已实施并发布 v0.6.0**（2026-12-27；§8 四项均按推荐拍板落地）
> 基线：v0.5.6（13 视图 / 6 弹层 / 16 个测试文件 191 项）→ 实现后：18 个测试文件 236 项
> 交互稿：`design/prototype.html`（双击打开，见 `design/README.md`）
> 目标版本：v0.6.0（引擎 `ENGINE_VERSION` 维持 `0.2.0`，新增 `SUI_ENGINE_VERSION = '1.0.0'`）

---

## 1. 结论与范围

**做什么**：新增第三个入口「其三 · 观时 · 岁序观察」——把日期翻译成干支与节气，并把「我的记录」按年归档成一条时间轴。四个页面：说明页 → 今日岁序（主页面）→ 二十四节气 / 年度复盘。

**为什么是这个名字**：原提法「推测流年」触碰合规红线（「推测」暗示预测，「流年」在民间语境里等同于运势断语）。改成「岁序观察」后，模块只做历法换算与时间归档，与「观人（面相观察）」「问事（起卦推演）」构成「观人 · 问事 · 观时」三支，措辞是学习 / 复盘型。

**不做什么（写进代码注释与测试守卫）**：

| 不做 | 原因 |
| --- | --- |
| 不做吉凶、好坏、运势断语，不给「宜忌」「化解」「改运」「开运」类内容 | 合规红线（`src/content/forbidden.ts` L1/L2） |
| 不做择日、合婚、八字排盘、十神格局 | 超出「历法常识」定位，属另一类产品 |
| 不拿岁序内容去调用任何 AI 接口，不进入 AI 请求体，不出现在分享卡 | 分享卡只承载「一卦」，AI 只服务「一卦的表达」 |
| 不在「我的记录」里新增「岁序」记录类型，不写入 localStorage | 岁序是「读」时间，不是「存」一件事；数据不落盘边界不变 |
| 不采集出生年月日时（姓名、时辰、地点一概不问），只收四位年份，且不保存、不上传 | 最小必要；只用于「与今年的关系」一句文化说明 |
| 不做紫微斗数 | 单独立项（见 §11） |

---

## 2. 文案红线（本模块）

- 允许：「干支」「生肖」「纳音」「节气」「月建」「本命年」「冲」「六合」「太岁」等传统历法名词，出现时一律框定为「传统历法里的说法」。
- 禁用（即使用否定句也不写进对外文案，避免被词表命中）：**吉凶、运势、预测未来、算命、占卜、化解、改运、转运、消灾、辟邪、开运、招财、精准、百分百**。
- 已按此把交付文案里的「不作吉凶判断」改写为「不评断好坏」、「不预测运势…化解、改运」整句改为「只做日期的历法换算，不评断好坏、不作预测、不给建议，也不含任何付费服务」。
- 三处免责必须出现（与交互稿逐字一致）：
  1. 说明页 `.notebox`：「岁序只讲历法与时间常识：只做日期的历法换算，不评断好坏、不作预测、不给建议，也不含任何付费服务。请以传统文化学习与自我复盘的心态使用。」
  2. 今日岁序页脚 `.disclaimerline`：「岁序内容为传统历法与节气常识整理，仅供传统文化学习与自我复盘参考，不构成任何预测或建议。」
  3. 年度复盘页脚：「年度复盘只作个人时间记录与回看，不评断这一年好坏，也不构成任何建议。」
- 出生年结果里的关系词只有 4 种：`本命年`（同支 · 值太岁）/ `冲太岁`（差六位）/ `六合` / `无特殊关系`，并统一补一句「只是传统历法里的说法，只作文化了解，不代表好坏」。
- 关于页新增 2 条来源（`src/data/sources.ts`）：
  - `wenxiang.sui.v1` 原创内容 —「岁序观察：干支与节气常识（原创整理）」
  - `wenxiang.sui.engine.v1` 算法规则 —「岁序换算规则（确定性算法）」
  - 新模块的页面与 `src/data/sui.ts` 同时挂到 `src/test/content-safety.test.ts` 的 `TARGETS`（与 `reading.ts` / `face.ts` 同规格），词表 0 命中才算过。

---

## 3. 页面与交互规格

四屏均为二级页（顶栏 = 返回圆钮 + 居中宋体 16px 页名 + 回首页圆钮；无底部 tabbar；无 URL 路由，不入 `#hex=` 深链）。

### 3.1 首页第三张入口卡（改 `src/App.tsx` `VHome`）

- 位置：现有「其一 · 观人 · 面相观察」「其二 · 问事 · 起卦推演」之后，第三张「其三 · 观时 · 岁序观察」。
- 文案：`其三 · 观时` / `岁序观察` / `以干支与节气读时间：看今日岁序、今年干支与二十四节气，把这一年的记录归成时间轴。`，水印字「岁」。
- 配色：赭黄系（渐变 `#F8EEDA → #EBD9B4`，主色 `#8A5A1E`），与观人（宣纸暖白）、问事（青灰）区分；不抢「问事」主位。
- 点击 → `yearIntro`（与面相一样每次都先过说明页，成本一次点击，换来合规说明必达）。
- 不影响既有「可回看提醒条」（`due > 0`）的位置与逻辑。

### 3.2 `yearIntro` · 岁序观察（说明页）

沿用面相说明页版式（`.yearpage` + `.pagehead` + `.factrow` + `.card` 三步 + `.notebox` + 主按钮）：

- kicker `其三 · 观时`，h1 `岁序观察`，副题 `以干支与节气读时间：看看今天处在这一年的什么位置。`
- 三格 factrow：`60 甲子 / 天干地支`、`24 节气 / 立春换岁`、`按年归档 / 你的记录`
- 三步「你会经历」：`看今日`、`看今年`、`归记录`
- `.notebox`（见 §2）
- 主按钮 `查看今日岁序` → `yearNow`

### 3.3 `yearNow` · 今日岁序（主页面）

| 区块 | 内容 | 边界 / 空态 |
| --- | --- | --- |
| 深色主卡 `.suihero` | 日期 + 星期；三柱 **年 / 月 / 日**（大字干支 + 小字 `年 · 马年` / `月 · 冬月` / `日`）；节气行 `节气 冬至 · 已过 5 天 · 距 小寒（1 月 5 日）还有 9 天` | 全部实时计算；无网络请求 |
| chips | `天干 丙 属火` `地支 午 属火` `生肖 马` `纳音 天河水` | 四个，固定 |
| 01 今年 · 丙午年 | 两段说明（立春起止日期、天干地支五行生肖纳音；六十甲子与纪年纪月纪日）+ 出处行 `wenxiang.sui.v1` / `wenxiang.sui.engine.v1` | 立春起止取当年与次年立春日期 |
| 02 你的出生年 | 四位年份输入（`min=1900 max=2100`，`inputmode=numeric`，可选）；结果卡：`1990 年 · 庚午年 · 属马` + 一句关系说明 + 关系标签；下方口径提示（只在本次页面计算、不保存不上传；1–2 月出生要看过立春；关系只是传统说法） | 非四位数字或越界 → 提示「请输入 1900–2100 之间的四位年份。」；不报错、不弹窗；输入框保持焦点（现项目 `refreshKeepFocus` 同法） |
| 03 今年的记录 | `2026 年，你在问象留下 N 条记录（卦象 x 条 · 面相 y 条）。` + 按钮 `打开年度复盘` | 0 条时改为「2026 年，你还没有在问象记下记录。」按钮仍可进年度复盘（看空态） |
| 页脚 | `查看 2026 年二十四节气 →` 链接按钮；`.disclaimerline` | — |

**不落盘**：出生年份只存组件内 `useState`（离开页面即失）；不写 store、不写 `localStorage`（`wenxiang.v2` 的 `partialize` 不动）、不写 `sessionStorage`。

### 3.4 `yearTerms` · 二十四节气

- 页头：kicker、h1 `二十四节气`、副题 `2026 年：一年二十四个时间节点；标「节」的是换月建的节点，立春是一岁之始。`
- 4 列网格（3 列 × 8 行；430 宽 → 4 列 6 行）：每格 `节气名` + `月 日`；当前节气（最近已过的节气）实线描红高亮 `.now`，已过 `.past` 淡出，未到常态；十二「节」右上角小标 `节`。
- 图例：已过 / 当前节气 / 将到。
- 「怎么读这张表」：太阳黄经每 15° 一个节气；每月一个「节」一个「中气」；月建随「节」更替（立春后为寅月、大雪后为子月）；干支纪年也在立春换岁；日期为东八区当地日期，只到「日」不到「时」，换月换岁以交节时刻为准。
- 底部按钮 `回今日岁序` + 免责。
- 边界：年份超出 1900–2100（设备时钟异常）→ 回退显示当年并提示「节气表仅覆盖 1900–2100 年」，不崩溃。

### 3.5 `yearReview` · 年度复盘

- 页头：kicker、h1 `年度复盘`、副题 `把你在问象记下的卦象与面相记录，按年归成一条时间轴。`
- 年份 pill（只列「有记录的年份」，倒序，今年加 `· 今年`）；点选切换。
- 年份卡：`2026 年 · 丙午年 · 属马` + 三格统计（条数 / 卦象 / 面相）。
- 时间轴 `.yrow`（倒序）：`卦象 | 面相` 标签 · 日期时间 · 标题（卦名 / `面相观察`）· 摘要（体用·动爻；或面相前三项）。
- 点击行 → 既有 `recordDetail`；**返回目标**：从年度复盘进入的记录，返回时回 `yearReview`（见 §4.2 的 `recBack`）。
- 空态：无任何记录时显示空状态与「回首页开始」。
- 页脚两句：数据只读本机记录、不上传、换设备或清数据消失；只作个人时间记录与回看。

### 3.6 关于页 & 记录页改动

- `VAbout` 来源列表自动多出 2 条（`SOURCES` 追加，`v0.6 新增` 小签待实现后去掉），不改版式。
- 「算法口径」卡新增 2 行：`岁序·换岁` → `立春换岁 · 十二节换月建`；`岁序·日柱` → `锚点 2000-01-01 戊午 · 按日推算`。
- 「我的记录」页不改；年度复盘是只读聚合视图。

---

## 4. 代码设计

### 4.1 新增文件

```
src/data/sui.ts            常量表：GAN / ZHI / SX / NAYIN / GAN_WX / ZHI_WX / ZHI_MONTH / JIE / LIUHE / TERM_NAMES
src/data/solar-terms.json  节气表（生成物）：{ "1900": "01060121…", … "2100": "…" }，每年 24×4 位 MMDD（东八区）
src/engine/sui.ts          纯函数引擎（无 DOM、无 store、无随机、无网络）
src/pages/SuiViews.tsx     四个视图组件（纯展示 + 本地 useState）
scripts/gen-solar-terms.mjs 节气表生成 / 校验脚本（天文算法，见 §5）
src/test/sui.test.ts       引擎单测（向量 + 边界）
src/test/sui-terms.test.ts 节气表结构校验（201 年 × 24、单调、合法日期、抽查向量）
```

### 4.2 改动文件

| 文件 | 改动 |
| --- | --- |
| `src/state/store.ts` | `View` 联合类型加 `'yearIntro' \| 'yearNow' \| 'yearTerms' \| 'yearReview'`；新增临时字段 `recBack: 'records' \| 'yearReview'`（默认 `'records'`，不进 `partialize`）；无其他状态新增 |
| `src/App.tsx` | 顶栏标题表 +4；`goBack()` 映射：`yearNow → yearIntro`、`yearTerms/yearReview → yearNow`、`yearIntro → home`；视图分发 +4；`VHome` 第三张入口卡；`VAbout` 算法口径 2 行；`recordDetail` 返回读 `recBack` |
| `src/data/sources.ts` | 追加 2 条来源（§2） |
| `src/styles/app.css` | 新增样式块（原 `design/src/sui.css`，含矮屏收紧）并入末尾，不改既有规则；`design/src/sui.css` 已删除（交互稿直接注入 app.css） |
| `src/test/content-safety.test.ts` | `TARGETS` 加 `src/data/sui.ts`、`src/pages/SuiViews.tsx`（先去注释再扫） |
| `src/test/p0-build.test.ts` | 守卫：4 个新视图字符串存在、`sources` 含 2 条新 id、`solar-terms.json` 存在、`partialize` 未新增字段 |
| `package.json` | `scripts`：`"gen:terms": "node scripts/gen-solar-terms.mjs"`、`"proto": "node design/build.mjs"`、`"proto:check": "node design/build.mjs --check"`；`verify` 末尾加 `&& npm run proto:check`；版本号 → `0.6.0` |
| `design/build.mjs` | 注入 `DATA.TERMS`（来自 `src/data/solar-terms.json`）；`design/src/core.js` 的 `TERMS` 改为 `DATA.TERMS`，实现「节气表单点真源」；`sui-views.js` 标为已实现（分组从 `new` 移入 `impl`，见 §9 第 5 步） |

### 4.3 引擎 API（`src/engine/sui.ts`）

```ts
export const SUI_ENGINE_VERSION = '1.0.0';
export const SUI_YEAR_MIN = 1900, SUI_YEAR_MAX = 2100;

export interface Gz { idx: number; gz: string; gan: string; zhi: string; ganIdx: number; zhiIdx: number;
                      sx: string; nayin: string; ganWx: string; zhiWx: string }
export interface SuiYear extends Gz { year: number; next: Gz }          // 立春换岁后的「岁年」
export interface SuiMonth { gz: string; gan: string; zhi: string; ganIdx: number; zhiIdx: number;
                            jie: TermName; monthName: string }           // 月建（十二节换月）
export interface Term { name: TermName; date: Date }                     // date = 东八区当日 00:00（本地 Date）
export interface BirthSui extends Gz { year: number; rel: '本命年' | '冲太岁' | '六合' | '无特殊关系'; text: string }

export function gzOfIndex(i: number): Gz                                  // 60 甲子，i 取模
export function yearGZ(year: number): Gz                                  // 纪年干支 = gzOfIndex(year - 4)
export function termList(year: number): Term[]                            // 24 条；表外年份返回 []
export function termDate(year: number, name: TermName): Date | null
export function suiYear(date: Date): SuiYear                              // date 早于当年立春 → 上一年
export function suiMonth(date: Date): SuiMonth                            // 五虎遁：firstGan = (年干 % 5) × 2 + 2
export function suiDay(date: Date): Gz                                    // 锚点 2000-01-01 戊午（idx 54）+ UTC 日差
export function suiTermNow(date: Date): { cur: Term; next: Term; days: number }
export function birthSui(year: number, cur: SuiYear): BirthSui | null     // 1900–2100；关系：同支 / 差六位 / 六合 / 无
export function beijingToday(now?: Date): Date                            // 东八区（UTC+8）当日的本地 00:00
```

### 4.4 口径（写进关于页与文档，也是测试的断言）

1. **换岁**：立春为岁首。`立春当日 00:00` 起算新的一年（见 §8 待拍板 #1）。
2. **换月**：十二「节」（立春、惊蛰、清明、立夏、芒种、小暑、立秋、白露、寒露、立冬、大雪、小寒）换月建；`寅` 为正月；月干按五虎遁（甲己之年丙作首…）。
3. **日柱**：以 `2000-01-01 = 戊午` 为锚点，按公历日逐日 +1；日界为东八区 00:00。
4. **节气**：东八区日历日，只到「日」不到「时」；表来自 `solar-terms.json`，不在运行时计算。
5. **今日**：`beijingToday()` 取东八区日历日（海外用户的「今天」以北京时间为准，与节气表同基准）。
6. **纳音**：`NAYIN[floor(idx / 2)]`；天干五行 `GAN_WX`、地支五行 `ZHI_WX`（只作属性展示，不作生克断语）。
7. **六合**：子丑、寅亥、卯戌、辰酉、巳申、午未。

---

## 5. 节气表（1900–2100）生成与校验

- 脚本：`scripts/gen-solar-terms.mjs`，依赖 `devDependencies` 的 `astronomy-engine@^2.1.19`（VSOP87）。
  - 算法：`SearchSunLongitude(15°k, 约月初, 40 天)`（k = 0…23，春分为 0°）求太阳视黄经到达时刻 → UTC + 8h → 取东八区日历日 → `MMDD`。
  - 输出：`src/data/solar-terms.json`，形如 `{ "1900": "01050120…", …, "2100": "…" }`；每年 96 字符，24 个节气顺序固定（小寒、大寒、立春 … 冬至）。实测体积 **20.8 KB raw / gzip 约 1.2 KB**。
  - CLI：默认生成；`--check` 重算并与现有文件比对（不一致退出码 1，已并入 `npm run verify`）；`--edge` 列出距午夜 ≤10 分钟的边界条目（64 条，供人工抽查）。
- 精度与核对：
  - 初版用 Meeus 低精度视黄经公式，4824 条中与高精度有 **14 条**日期不一致，全部落在午夜前后 ±8 分钟内（如 2014 惊蛰 03-06 00:02、2008 小满 05-21 00:00、2016 小暑 07-07 00:03、2082 大寒 01-20 00:05、2097 立夏 05-05 00:07）；已改为 astronomy-engine 并据此重生成全表。
  - 抽查与常见万年历一致：1900 立春 02-04、2000 冬至 12-21、2050 立春 02-03、2100 立春 02-04、2026 全年 24 条、2027 立春 02-04 / 雨水 02-19 / 立夏 05-06。
  - `sui-terms.test.ts` 固化上述向量，并断言每个节气 201 年日期跨度区间（如 小寒 [0104, 0107] … 冬至 [1221, 1223]）防整体漂移。
  - 表跨度说明：`solar-terms.json` 只覆盖 1900–2100；`termList` 表外返回空，`suiTermNow` 表外返回 null，界面走降级提示，不崩。

## 6. 样式

- 新增样式（原 `design/src/sui.css`）已并入 `src/styles/app.css` 末尾（注释 `/* ===== 岁序观察（v0.6.0 实现；原 design/src/sui.css 已并入此处） ===== */`），未改动既有规则；`design/src/sui.css` 已删除，交互稿构建直接注入 `app.css`。
- 新增类：`.entry.time`（赭黄入口卡）、`.yearpage`、`.suihero`（深墨主卡 + `.sk/.sui3/.suiline/.rope`）、`.chips/.chip`、`.suiinput/.field input.suiyear`、`.suires/.rel`、`.suibox`、`.termgrid .tm{,.past,.now}`、`.termlegend`、`.yearstat/.ys`、`.yhead`、`.yrow{,.ytop,.rkind,.ydate,.ytitle,.ysum}`；矮屏收紧 `@media(max-height:720px)` 与 `@media(max-height:600px)`。
- 复用既有：`.pagehead/.factrow/.steps/.notebox/.btn/.btnrow/.linkbtn/.sec .sh/.srcline/.disclaimerline/.pill/.card/.srclist`。
- 已实测：交互稿 430×860、375×667 两档 26 屏全部无横向溢出；构建产物 430×932 / 390×844 / 375×667 岁序四屏（含出生年结果态）无横向溢出，430×932 说明页主按钮与今日岁序主卡首屏可见。
- `prefers-reduced-motion` 沿用 `app.css` 既有全局规则（新类不加新动画，仅颜色过渡）。

---

## 7. 测试计划

### 7.1 引擎单测（`src/test/sui.test.ts`）

以下向量已在交互稿引擎上跑通（同一套规则），实现后须逐条一致：

```
gzOfIndex(0)=甲子  gzOfIndex(59)=癸亥  gzOfIndex(10)=甲戌/山头火
yearGZ: 1900 庚子 · 1984 甲子 · 2024 甲辰 · 2026 丙午/天河水/马 · 2027 丁未 · 2100 庚申
suiYear: 2026-02-03 → 乙巳(year 2025) · 2026-02-04 → 丙午(year 2026) · 2026-01-01 → 乙巳(year 2025)
suiMonth: 2026-01-04 戊子/冬月(大雪) · 01-05 己丑/腊月(小寒) · 02-03 己丑 · 02-04 庚寅/正月(立春)
          03-04 庚寅 · 03-05 辛卯/二月(惊蛰) · 06-05 甲午/五月(芒种) · 12-06 己亥/十月(立冬) · 12-07 庚子/冬月(大雪)
suiDay: 2000-01-01 戊午 · 2000-01-02 己未 · 1949-10-01 甲子 · 1984-02-02 丙寅
        2026-01-01 乙亥 · 2026-12-27 乙亥（相隔 360 日，同柱自洽） · 2027-01-01 庚辰
suiTermNow: 2026-12-27 → 冬至→小寒 9 天 · 2027-02-04 → 立春→雨水 15 天
birthSui(vs 2026 丙午): 1990 庚午/马/本命年 · 2002 壬午/本命年 · 1984 甲子/鼠/冲太岁
                        1991 辛未/羊/六合 · 1985 乙丑/牛/无特殊关系 · 1899 与 2101 → null
```
另加：`suiYear` 跨年 12 月与 1 月、`suiMonth` 1 月初（去年大雪起的子月、五虎遁跨年干支取上一年）、`suiTermNow` 恰在节气当日（days=0 边界）。

### 7.2 节气表校验（`src/test/sui-terms.test.ts`）

- 年份连续 1900–2100 共 201 个键；每年 96 字符 = 24×4；每条 `MMDD` 合法（含闰年 2 月）。
- 同一年内 24 条严格递增；跨年首尾差（冬至 → 次年小寒）在 13–17 天。
- 抽查向量：2026 全年 24 条（与交互稿一致）、2027 立春 02-04 / 雨水 02-19 / 立夏 05-06、2000 冬至 12-21、2050 立春 02-03、2100 立春 02-04。
- 每个节气的全表日期跨度落在已知区间（如 立春 02-03~02-05、冬至 12-21~12-23）——防生成算法回归时整体漂移。

### 7.3 守卫

- `content-safety.test.ts`：新增 `src/data/sui.ts`、`src/pages/SuiViews.tsx` 进 `TARGETS`，词表 0 命中。
- `p0-build.test.ts`：4 个视图名、2 条来源 id、`solar-terms.json` 存在且 ≥ 20 KB、`partialize` 字段集合仍为 `records/quiz/faceResult/savedCast`（防止把 `birthYear` 误持久化）。
- `scripts/check-sources.mjs`：新增来源要能被扫到（该脚本已解析 `sources.ts` 的 `id:` 列表，无需改动，只需保证 `src/data/sui.ts` / `SuiViews.tsx` 里 `sourceId` 字面量都已登记）。
- 交互稿同步：`npm run proto:check`（`node design/build.mjs --check`）纳入 `npm run verify`；改了 `design/src/*` 忘了重建会直接失败。
- 手工/Lighthouse：`npm run build && npm run preview` 后复测四项（PWA 无新增缓存项，节气表随 bundle 离线可用）。

---

## 8. 拍板结果（4 项，2026-12-27 均按推荐拍板并已落地）

| # | 问题 | 选项 | 推荐 |
| --- | --- | --- | --- |
| 1 | 换岁 / 换月的时间粒度 | **A** 按日：交节日当天 00:00 起算（表 21 KB / gzip 1.2 KB，与交互稿一致）；**B** 到分：按真实交节时刻切换（表 41 KB / gzip 15 KB，立春当天 04:00 前仍算上一年） | **A**。理由：页面已声明「只到日不到时」；口径单点、可测；B 只影响每年约 12 天的边界小时，收益小而状态更复杂。若以后有用户问「立春当天出生算哪年」，再升级到 B 即可（表格式加了 HHmm 字段，向后兼容） |
| 2 | 首页第三张卡 | 赭黄配色 + 「其三 · 观时 / 岁序观察」+ 水印「岁」 | 照交互稿定稿；若想更收敛可换成与问事同系的青灰，但三支会少一层区分 |
| 3 | 出生年结果里的「本命年 / 冲太岁」措辞 | 保留传统词并加「只是传统说法」限定（交互稿现状）；或全部换成中性描述（`同为午支` / `与今年相差六位` / `与今年六合`） | 保留传统词 + 限定句。**若你更保守，我可以只去掉「冲太岁」「值太岁」，保留「本命年」** |
| 4 | 从年度复盘点进记录后的返回目标 | 现状（`recordDetail` 一律回「我的记录」）不动；或加非持久化 `recBack`，从年度复盘进入的返回年度复盘 | 加 `recBack`（1 个字段、不进 `partialize`），否则从年度复盘点进去会「跳走」，操作路径断掉 |

**拍板结果**：#1 按日（交节当日 00:00 起算）；#2 赭黄配色 + 「其三 · 观时 / 岁序观察」+ 水印「岁」；#3 保留「本命年 / 冲太岁」传统词 + 「只是传统说法」限定；#4 加非持久化 `recBack`，从年度复盘点进记录后返回年度复盘。

另：节气表按东八区日历日，海外用户看到的「今日」以北京时间为准（页内已注明）。若要跟随设备时区，需改为按设备本地日期 + 分时区节气表，成本明显上升，不纳入 v0.6.0。

---

## 9. 实施顺序与完成情况

| 步 | 内容 | 产出 / 验收 |
| --- | --- | --- |
| 1 | `scripts/gen-solar-terms.mjs` + `solar-terms.json` + 边界时刻清单人工比对 + `sui-terms.test.ts` | 脚本 `--check` 通过；表校验测试全绿 |
| 2 | `src/data/sui.ts`、`src/engine/sui.ts`、`src/test/sui.test.ts` | 上表全部向量通过；`npm run typecheck` 通过 |
| 3 | `sui.css` 并入 `app.css`；`SuiViews.tsx` 四屏；`store.ts` 视图与 `recBack`；`App.tsx` 顶栏/返回/分发/入口卡/关于页 2 行/`recordDetail` 返回 | 逐屏手测（430×860、375×667）：无横向溢出、无控制台报错、主按钮首屏可见 |
| 4 | `sources.ts` +2；`content-safety` / `p0-build` 守卫；`package.json` 版本 `0.6.0`、`src/version.ts` 同步、`gen:terms` / `proto` / `proto:check` | `npm run verify` 全绿；全量 `npm test` 通过 |
| 5 | 交互稿回写：`design/src/boot.js` 把 4 屏从 `new` 组移入 `impl` 组、标注改「已实现 · v0.6.0」、`build.mjs` 注入 `DATA.TERMS`、`design/src/core.js` 的 `TERMS` 改用 `DATA.TERMS`、`sui.css` 注明「已并入 app.css」 | `npm run proto` 重建 + `proto:check` 通过 + 无头冒烟 22/22 |
| 6 | `npm run build` + 预览复测（含 Lighthouse 四项）+ 发版 v0.6.0（`release-v060.mjs` 发布到 GitHub Pages） | 线上可见；记录发布结果 |

**落地结果（2026-12-27）**：步 1–5 全部完成——`solar-terms.json` 20.8 KB 由 astronomy-engine 生成并通过 `--check`；`sui.test.ts` 28 项与 `sui-terms.test.ts` 9 项全绿；`SuiViews.tsx` 四屏 + `recBack` 接入；`npm run verify` 全绿（含 `gen-solar-terms --check` 与 `proto:check`）；全量 Vitest **18 个文件 236 项**通过；交互稿重建后无头冒烟 **22/22**、0 JS 报错；构建产物 CDP 实测 **23/23**、0 控制台报错（430×932 / 390×844 / 375×667）；Lighthouse 移动端本地构建产物年龄门态 / 已确认态均 100/100/100/100（3 次性能 100/100/99，中位 100）。步 6 发版见 `CHANGELOG.md` v0.6.0 与 GitHub Release v0.6.0。

---

## 10. 与现有功能的关系（回归面）

- 面相观察、起卦推演、记录、分享卡、AI 辅助表达：**零逻辑改动**；唯一接触点是 `App.tsx` 的视图分发与顶栏标题表、`VHome` 多一张卡、`VAbout` 多 2 条来源与 2 行口径。
- 首页高度：三张卡后在 430×860 首屏内完整可见（已实测）；375×667 需滚动约 130 px，可接受（`due` 提醒条出现时同理）。
- 记录数据结构不变 → 老数据零迁移；`wenxiang.v2` 无版本升级。
- PWA：无新缓存条目；节气表随 JS bundle 打进 precache，离线可用。
- 分享深链 `#hex=` 不受影响；岁序页无深链。

---

## 11. 紫微斗数（仅登记边界，不随本次）

- 单独立项，另出调研与合规评审，不进 v0.6.x。
- 若立项：只做「十四主星 + 十二宫」的科普与命例演示（排盘可视化），**不做**运势解读、不做吉凶断语、不做「解决问题」式建议，不接入 AI 解读；入口独立，不与「问事」合并，避免用户把起卦结果与命盘结果对读。

---

## 12. 交互稿工作流（本次起生效）

详见 `design/README.md`：

1. 任何新功能 / 修复，**先改交互稿**（`design/src/*` → `node design/build.mjs`）→ 给用户看 → 确认后改 `src/`；
2. 改完 `src/` 后必须回写交互稿对应屏的状态标注（`new → impl`、note 改写、交互稿里移植的逻辑与 `src/` 对齐），再 `node design/build.mjs` 重建；
3. `npm run verify` 会跑 `proto:check`：交互稿与 `design/src` 不同步即失败；
4. 交互稿不参与打包，`vite build` 不会带上 `design/`。
