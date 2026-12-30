# MBTI 人格倾向测评 Demo（Vite + React · 中文版）

[![Deploy to GitHub Pages](https://github.com/wy-data-30/mbti-quiz-demo/actions/workflows/deploy.yml/badge.svg)](https://github.com/wy-data-30/mbti-quiz-demo/actions/workflows/deploy.yml)

一个纯前端、数据与逻辑完全分离的中文 MBTI 人格倾向测评 Demo，内置完整可用的 **80 题 5 点量表中文题库** 与 **16 型人格结果解读**，支持快捷键流畅作答、本地续测、边界倾向识别与一键导出。

- **在线预览（GitHub Pages）**：[https://wy-data-30.github.io/mbti-quiz-demo/](https://wy-data-30.github.io/mbti-quiz-demo/)
- **源码仓库（GitHub）**：[https://github.com/wy-data-30/mbti-quiz-demo](https://github.com/wy-data-30/mbti-quiz-demo)
- **在线数据文件**：[questions.json](https://wy-data-30.github.io/mbti-quiz-demo/questions.json) · [results.json](https://wy-data-30.github.io/mbti-quiz-demo/results.json)

---

## 核心功能

- **题库与解读完全分离**
  - `public/questions.json`：80 道中文 5 点量表题，`E/I`、`S/N`、`T/F`、`J/P` 四个维度各 20 题，正反向题严格各 10 题、交叉排布；可直接替换为自定义 JSON。
  - `public/results.json`：完整 16 型人格说明，涵盖 `title`、`summary`、`strengths`、`blindspots`、`workStyle`、`advice`。
- **流畅的答题交互**
  - 键盘数字键 `1`–`5` 快速选答并自动进入下一题，`←` / `Backspace` 返回上一题修改，`→` / `Enter` 前进或提交。
  - **题号总览**：随时展开全部 80 题状态并点击跳转修改。
  - **分段进度条**：每 20 题划分一个阶段，达成阶段节点时自动给出进度鼓励提示。
  - **自动刷新续测**：作答进度、当前题号与结果页状态实时写入 `localStorage`；若替换题库文件会自动识别签名并重置不兼容缓存。
- **透明的计分与边界倾向分析**
  - 5 点量表按 `centered = answer - 3`（`-2` 到 `+2`）乘以题目方向 `direction`（`+1` / `-1`）累加维度净分并折算百分比。
  - 任意维度落入 **45%–55%** 区间时，明确标记为 **边界倾向**，展示维度对照标签，并推导出 **最接近的另一种可能类型**（支持原地展开对照解读及多边界相邻类型切换）。
- **结果页与导出**
  - 四维倾向对比条（含 45%–55% 虚线边界参考带与中线刻度）、核心优势与潜在盲点、工作与协作风格、成长建议。
  - 支持 **一键复制结果摘要**、**导出结构化结果 JSON**、**返回修改答案** 与 **重新测试**。
- **自动题库自检**
  - 应用启动时自动在浏览器控制台输出 `[MBTI 题库自检]` 表格报告（若发现题量不均或正反向不对称会在页面顶部提示）。
  - 提供独立 CLI 脚本 `npm run validate`，同时用于本地核查与 GitHub Actions 构建前校验。

---

## 目录结构

```text
├── .github/
│   └── workflows/
│       └── deploy.yml           # GitHub Pages 自动校验、构建与部署工作流
├── public/
│   ├── questions.json           # 80 题中文题库（可独立替换）
│   └── results.json             # 16 型人格结果说明（可独立替换）
├── scripts/
│   └── validate-questions.mjs   # 独立题库与结果配置校验脚本
├── src/
│   ├── components/
│   │   ├── IntroView.jsx        # 首页与断点续测入口
│   │   ├── SegmentedProgress.jsx # 每 20 题分段进度条与阶段提示
│   │   ├── QuizView.jsx         # 答题卡片（1–5 快捷键、上一题修改、题号总览）
│   │   └── ResultView.jsx       # 结果页（四维对比条、边界倾向、复制摘要、导出 JSON）
│   ├── utils/
│   │   ├── validateQuestions.js # 题库/结果校验逻辑与浏览器启动控制台自检
│   │   ├── scoring.js           # 净分累加、百分比折算、边界倾向与相近类型计算
│   │   └── storage.js           # localStorage 自动保存与题库签名校验
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── index.html
├── package.json
└── vite.config.js               # 配置 base: './'，兼容子路径静态托管
```

---

## 快速开始

环境要求：Node.js 18+（推荐 Node.js 22+）。

```bash
# 1. 克隆仓库
git clone https://github.com/wy-data-30/mbti-quiz-demo.git
cd mbti-quiz-demo

# 2. 安装依赖
npm install

# 3. 校验题库分布与 16 型结果配置
npm run validate

# 4. 启动本地开发服务器
npm run dev

# 5. 构建生产静态包并本地预览
npm run build
npm run preview
```

> 提示：在 Windows PowerShell 若因执行策略限制无法直接调用 `npm.ps1`，请改用 `npm.cmd install`、`npm.cmd run dev`、`npm.cmd run validate`。

---

## 替换自定义题库或结果解读

### 1. 自定义题库（`public/questions.json`）

每道题为如下 JSON 对象组成的数组：

```json
{
  "id": "Q01",
  "dimension": "EI",
  "pole": "E",
  "direction": 1,
  "text": "在多人聚会或行业交流活动中，主动开启新话题通常会让我越来越有精神。"
}
```

- `dimension`：必须为 `EI`、`SN`、`TF`、`JP` 之一。
- `direction`：`1` 表示正向（越同意越偏向 E/S/T/J），`-1` 表示反向（越同意越偏向 I/N/F/P）。
- `pole`：可选字段，若填写会与 `dimension + direction` 做一致性校验。

替换后运行 `npm run validate`，即可自动检查四维题量是否均等、每维度正反向题是否对称以及题目 ID 是否重复。

### 2. 自定义结果解读（`public/results.json`）

以 16 种人格代码（`ISTJ`、`ISFJ`、…、`ENTJ`）为键，每型包含：
- `title`：类型称号（字符串）
- `summary`：类型概览（字符串）
- `strengths`：核心优势（字符串数组）
- `blindspots`：潜在盲点（字符串数组）
- `workStyle`：工作与协作风格（字符串或字符串数组）
- `advice`：成长建议（字符串数组或字符串）

---

## 静态部署说明

- 项目已在 `vite.config.js` 中配置 `base: './'`，并在 `src/App.jsx` 中基于 `import.meta.env.BASE_URL` 读取 `questions.json` 与 `results.json`，可直接部署到 GitHub Pages 子路径或任意静态托管服务而不出现 404。
- 推送到 `main` 分支后，[.github/workflows/deploy.yml](.github/workflows/deploy.yml) 会自动执行依赖安装、题库校验、静态构建并部署至 GitHub Pages。

> 免责声明：本测评仅用于性格偏好探索与前端项目演示，不构成临床或专业心理诊断依据。
