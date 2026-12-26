# 问象 Wenxiang

> 问象见微，事在人为。

传统文化学习与自我复盘工具：**面相观察**（15 道自述式题目，照镜自查、可跳过）+ **梅花易数起卦推演**（时间 / 报数 / 数字三种起卦，给出本卦、互卦、变卦与体用五类关系）。

- 线上地址（GitHub Pages）：<https://joe-qai.github.io/wenxiang/>
- 技术栈：Vite 5 + React 18 + TypeScript + Zustand + vite-plugin-pwa（纯静态 SPA + PWA）
- 当前版本：v0.2.0（引擎 `0.2.0`）
- 测试：`npm test`（Vitest，40 项：梅花易数规则/报数/体用/时间起卦/六类文案/面相跳过/记录与回看/黄金样本）；CI 见 `.github/workflows/ci.yml`

## 定位与边界

- 仅作传统文化学习与自我复盘参考，**不构成**预测、医疗、投资、法律或心理建议；不宣称任何准确率，不做“化解 / 改运”类服务。
- **不接 LLM、不上传照片、不调摄像头、无支付、零密钥**；v1 无账号体系，数据仅保存在这台设备的浏览器本地存储（`localStorage` key `wenxiang.v1`），可随时在「关于 → 删除我的数据」一键清空。
- 「起卦之前」设“三不占”必经页：**无事不起卦、不信不起卦、心不诚不起卦**；须写下所问之事并勾选诚心确认后才能选择起卦方式，所问之事会带入起卦页、结果页与记录详情。
- 首屏年龄提示面向 18 岁以上成年人；拒绝后可在本页内“返回，重新选择”，无需刷新。
- v1 明确**不包含**风水、解梦、紫微斗数、中医望诊；后续版本再评估。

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
public/              # favicon.svg 与 PWA 图标（pwa-192/512/maskable）
```

## 合规口径

对外文案避免使用“算命、占卜、预测吉凶、改运、玄学”等作为卖点或标题；统一表述为“传统文化学习与自我复盘”。每条规则与解读均附出处，推演过程可逐步复核。
