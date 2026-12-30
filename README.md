# MBTI 人格倾向测评 Demo（纯前端 · Vite + React）

一个数据与逻辑完全分离的中文 MBTI 测评 Demo，内置 80 题 5 点量表题库与完整 16 型人格结果解读。

## 目录结构

```text
├── public/
│   ├── questions.json         # 80 题中文题库（E/I、S/N、T/F、J/P 各 20 题，正反向各 10 题）
│   └── results.json           # 16 型人格说明（title / summary / strengths / blindspots / workStyle / advice）
├── scripts/
│   └── validate-questions.mjs # 独立题库校验脚本（检查四维题量均等、正反向对称及结果完整性）
├── src/
│   ├── utils/
│   │   ├── validateQuestions.js # 题库与结果校验 + 浏览器启动控制台自检
│   │   ├── scoring.js           # 净分累加、百分比折算、45%–55% 边界倾向与相近类型计算
│   │   └── storage.js           # localStorage 自动保存与刷新续测
│   ├── components/
│   │   ├── IntroView.jsx        # 首页与断点续测入口
│   │   ├── SegmentedProgress.jsx # 每 20 题分段进度条与阶段提示
│   │   ├── QuizView.jsx         # 答题界面（1–5 快捷键、上一题修改、题号总览）
│   │   └── ResultView.jsx       # 结果页（四维对比条、边界倾向、复制摘要、导出 JSON）
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
```

## 快速启动

```bash
npm install
npm run validate   # 校验题库分布与 16 型结果配置
npm run dev        # 启动本地开发服务
npm run build      # 构建生产静态包
```

> Windows PowerShell 若限制 `npm.ps1`，可直接运行 `npm.cmd run dev`、`npm.cmd run validate`。

## 替换自己的题库或结果说明

1. 直接编辑或替换 `public/questions.json`，每道题需满足如下格式：
   ```json
   {
     "id": "Q01",
     "dimension": "EI",
     "pole": "E",
     "direction": 1,
     "text": "你的中文题干"
   }
   ```
   - `dimension`：`EI`、`SN`、`TF`、`JP`
   - `direction`：`1` 表示正向（同意偏向 E/S/T/J），`-1` 表示反向（同意偏向 I/N/F/P）
   - `pole`：可选，若提供则会与 `dimension + direction` 交叉校验
2. 替换后运行 `npm run validate`，或在打开页面时查看浏览器控制台的 `[MBTI 题库自检]` 输出，即可自动验证四维题量是否均等、正反向题是否对称。
