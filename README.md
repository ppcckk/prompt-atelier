# 提示词工坊 · Prompt Atelier

把随口一句，打磨成能直接执行的提示词。输入原始需求，自动拆出 **核心目标 / 任务范围 / 目标受众 / 约束条件 / 期望输出**，再生成一版结构清晰、可直接投喂给任意大模型的优化提示词。

纯前端引擎、离线可用，同时提供 Windows 桌面版。

---

## Windows 桌面版

已打包好的产物在 `dist/`：

| 文件 | 说明 |
| --- | --- |
| `PromptAtelier-Setup-1.2.1-x64.exe` | NSIS 安装版，按当前用户安装，不要求管理员权限 |
| `PromptAtelier-Portable-1.2.1-x64.exe` | 便携版，双击直接运行，适合放 U 盘或绿色下载 |
| `win-unpacked/PromptAtelier.exe` | 解压目录版，用于调试和排查 |

安装版特性：可选安装目录、许可协议页、桌面/开始菜单快捷方式、标准卸载、保留本地历史（卸载不删除 `%APPDATA%\PromptAtelier`）。应用不联网、不上传提示词；隐私说明见 [PRIVACY.md](PRIVACY.md)。发布校验值见 `dist/SHA256SUMS.txt`。

> 当前构建未做代码签名，Windows SmartScreen 可能提示“未知发布者”。正式分发前请购买 OV/EV 代码签名证书，或走 Microsoft Store 的 MSIX 签名流程。详见 [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)。

---

## 快速开始（源码 / 网页版）

### 方式一：桌面开发模式

```bash
npm install
npm start          # Electron 桌面窗口
```

> 本机若设置了 `ELECTRON_RUN_AS_NODE=1`，启动前需清除，否则 Electron 会按 Node 运行：
> PowerShell：`Remove-Item Env:ELECTRON_RUN_AS_NODE`

### 方式二：双击启动网页版（无需安装）

双击 `start.cmd`。脚本会：

1. 检查本机是否安装 Node.js；
2. 有 Node 时启动本地静态服务器并自动打开浏览器（默认 <http://127.0.0.1:4173>，端口被占用会自动顺延）；
3. 没有 Node 时直接用 `file://` 打开 `index.html`，功能同样可用。

### 方式三：直接打开

双击 `index.html` 即可。所有逻辑都在浏览器本地运行，不需要联网、不需要安装依赖。

### 方式四：命令行

```bash
node server.js            # 默认 127.0.0.1:4173
node server.js --port 8080 --open
npm run start:web         # 等价于 node server.js --open
npm test                  # 运行引擎测试
# Windows PowerShell 若提示禁止运行 npm.ps1，改用 npm.cmd run start:web / npm.cmd test
```

---

## 功能

### 1. 结构化分析

对输入做语言识别、口语清理、句子/分句切分，再抽取五要素：

| 要素 | 说明 |
| --- | --- |
| 核心目标 | 用户真正要完成的事，剥离「帮我」「你好」等引导语 |
| 任务范围 | 主题、需要覆盖的内容、明确排除的内容 |
| 目标受众 | 内容写给谁看；能从「发给 / 面向 / Audience:」等线索识别 |
| 约束条件 | 长度、格式、语气、必须项、禁止项、偏好项，逐条分类 |
| 期望输出 | 输出形式、结构、篇幅、渠道风格（如小红书、周报、JSON） |

每张卡片带 **明确 / 推断 / 建议 / 未提供** 徽标与原文证据，可点击手动校正。

### 2. 质量评分

六维评分（目标清晰、范围明确、受众具体、约束可执行、输出可控、表达精炼）加权得到 0–100 分，并列出可执行的问题与修复建议。优化后会显示分数变化。

### 3. 优化结果

生成带层级的提示词：

```
# 角色
# 任务目标
# 背景与范围
# 目标受众
# 约束条件
# 输出格式
# 质量要求
# 执行步骤
# 自检（深度模式）
---
```

- 保持原意、语气与语言一致（中文进中文出，英文进英文出）；
- 删除问候、致谢、重复句、冗余标点；
- 补充必要上下文；信息不足时按已有信息完成，不输出占位符或待确认标记；
- 明确输出格式、结构、篇幅；
- 两种模式：标准优化（补角色、结构、自检）与保真改写（只改表达，不新增事实；自动附意图账本、信息缺口与验收清单）。
- 三档力度：保守 / 标准 / 深度；可调语气、语言，以及角色、自检清单、可选补充标记；保真模式下会锁定这些会改变意图强度的选项。

### 4. 对比与迭代

- **优化版 / 对比视图 / 变更说明** 三个标签页；
- 左右双栏逐词 diff，新增绿色、删除红色，滚动同步；
- 版本时间线：原文 → V1 → V2 …，可切换任意版本；
- **基于优化版再次优化**：把当前结果作为新输入继续打磨；
- **校正分析**：手动修改五要素后重新生成，不丢失原版本。

### 5. 导出与历史

- 导出 Markdown / JSON / TXT；
- 一键复制、浏览器打印（含专用打印样式）；
- 本地历史记录（localStorage，最多 20 条），可恢复、可清空；
- 深色 / 浅色主题切换，移动端自适应。

### 6. 快捷键

| 按键 | 作用 |
| --- | --- |
| `Ctrl / Cmd + Enter` | 开始优化 |
| `Esc` | 关闭弹窗、抽屉或菜单 |

---

## 目录结构

```
prompt-optimizer/
├─ index.html              页面结构（含 SVG 图标 sprite）
├─ assets/
│  ├─ styles.css           设计系统、深/浅主题、响应式、打印样式
│  ├─ engine.js            分析 / 优化 / diff 引擎（UMD，可在 Node 中测试）
│  ├─ app.js               UI 状态机、渲染、版本、导出、历史
│  ├─ icon.svg             应用图标
│  ├─ icon.ico             Windows 图标
│  ├─ icon-192.png         PWA / 列表页图标
│  └─ icon-512.png         商店图标源文件
├─ electron/
│  ├─ main.js              主进程：窗口、协议、菜单、日志、单实例、冒烟测试
│  └─ preload.js           contextBridge 安全桥
├─ build/
│  ├─ icon.ico             electron-builder 图标
│  ├─ icon.png             1024 图标
│  └─ license.txt          NSIS 许可页
├─ tests/
│  ├─ engine.test.js       引擎测试（Node assert，15 个用例）
│  └─ _electron_cdp.js     Electron 截图/检查辅助（开发用）
├─ server.js               零依赖静态服务器
├─ start.cmd               一键启动网页版
├─ manifest.webmanifest    PWA manifest
├─ package.json            start / start:web / test / dist
├─ PRIVACY.md              隐私政策（随安装包与应用内页面分发）
├─ THIRD-PARTY-NOTICES.md  第三方组件许可
├─ RELEASE-CHECKLIST.md    Windows 上架检查清单
├─ STORE-LISTING.md        商店文案、截图说明与审核备注
├─ MONETIZATION.md         广告与盈利分析
├─ screenshots/            桌面版、网页版与关于页截图
└─ README.md
```

---

## Windows 打包

```bash
npm install
npm run dist          # NSIS 安装版 + 便携版，输出到 dist/
npm run dist:dir      # 只生成 dist/win-unpacked/，用于快速排查
```

产物：

- `dist/PromptAtelier-Setup-1.2.1-x64.exe`
- `dist/PromptAtelier-Portable-1.2.1-x64.exe`
- `dist/win-unpacked/PromptAtelier.exe`

注意事项：

- 若环境变量存在 `ELECTRON_RUN_AS_NODE=1`，先清除，否则 `electron.exe` 会按 Node 运行。
- 国内网络可设置 `ELECTRON_MIRROR` 与 `ELECTRON_BUILDER_BINARIES_MIRROR` 使用镜像。
- 当前构建未签名；正式发布前配置代码签名证书，或走 Microsoft Store 的 MSIX 签名。
- 冒烟测试：`dist/win-unpacked/PromptAtelier.exe --smoke-test`，成功时退出码 0，并在 `%TEMP%\prompt-atelier-smoke.json` 写入结果。

---

## 引擎 API

`assets/engine.js` 同时支持浏览器全局 `window.PromptEngine` 与 CommonJS：

```js
const E = require('./assets/engine.js');

const analysis = E.analyze('帮我写一个关于智能手表的推广文案，300字左右。');
const prompt = E.optimize(analysis, {
  strength: 'standard',     // conservative | standard | deep
  tone: 'keep',             // keep | formal | casual | neutral
  language: 'auto',         // auto | zh | en
  addRole: true,
  addChecklist: true
});

E.diff(analysis.original, prompt);     // 逐词差异
E.coverage(analysis.original, prompt); // 原意覆盖率 0–100
E.refresh(analysis);                   // 手动校正后重算评分与问题

// 保真模式：适合“只改写、不添加信息”的通知/邮件/声明
const notice = E.analyze('本周五下午三点到五点服务器升级，期间系统可能中断，请提前保存工作。');
const strict = E.optimize(notice, {
  fidelity: true,
  sourceText: '本周五下午三点到五点服务器升级，期间系统可能中断，请提前保存工作。',
  outputForm: '全员通知（标题 + 正文）',
  // 原文没有规定字数时不要替用户加；有明确要求时才写
  outputLength: '不限；按事实需要写，不扩写、不注水',
  understanding: '把已给出的升级事实改写成通知，只保留时间、事件、影响、行动。',
  intentLedger: [
    { requirement: '时间：周五 15:00–17:00', level: '必须', target: '正文第一段' },
    { requirement: '影响：系统可能中断', level: '必须', target: '影响说明' },
    { requirement: '行动：提前保存工作', level: '必须', target: '行动段' }
  ],
  gaps: [
    { gap: '升级目的、影响范围、责任部门、联系方式', action: '原文没有，不补，不写占位符' },
    { gap: '原文没有规定字数', action: '不新增长度约束' }
  ],
  acceptance: ['四项事实齐全', '无占位符、无动机、无范围扩展', '长度由事实决定'],
  mustKeep: ['时间：周五 15:00–17:00', '影响：系统可能中断', '行动：提前保存工作'],
  forbidden: ['添加原文没有的升级目的、影响范围、责任部门或联系方式']
});
```

主要导出：`analyze`、`optimize`、`optimizeText`、`refresh`、`diff`、`coverage`、`sections`、`cleanText`、`detectLanguage`、`detectTone`、`segmentWords`、`defaultFormat`、`resolveDepth`、`labels`、`version`。

`fidelity:true` 时如果不传 `understanding` / `intentLedger` / `gaps` / `acceptance`，引擎会从已解析的五要素自动生成：只采用原文明确给出的范围与受众，推断字段不会被写进账本；原文没有规定字数时输出“不限”，不替用户新增长度约束。也可继续显式传入字段覆盖自动计划。

---

## 测试

```bash
node tests/engine.test.js
```

覆盖：中文五要素、优化结构、英文分句与本地化、角色/受众不串位、周报受众与内容清单、约束分类、口语清理、结构化提示词再解析、diff、空输入、选项开关、fidelity 保真模式、fidelity 自动计划、长度本地化。

桌面版冒烟测试会检查 `window.PromptEngine`、示例渲染、版本号、`window.desktop` 桥；安装版、便携版、解压版均已实测通过。

---

## 隐私

- 所有分析、优化、diff 均在本地完成；
- 不上传任何输入，不调用外部 API，无遥测、无广告 SDK；
- 网页版历史只写入当前浏览器的 localStorage，可随时清空；
- 桌面版额外保存窗口位置与运行日志（不记录提示词正文），位置见 `%APPDATA%\PromptAtelier`；
- 完整说明见 [PRIVACY.md](PRIVACY.md)。

---

## 已知边界

- 规则引擎面向通用写作/办公/代码/营销类提示词，极端领域术语可能需要手动校正；
- 语言识别以中英文为主，混合语言按 CJK 占比判定；
- 评分是启发式指标，用于比较优化前后，不代表模型输出质量；
- 从 `file://` 打开时，复制功能在部分浏览器会回退到 `execCommand`；
- Electron 安装包约 106 MB，首次启动比纯网页慢；后续可评估 Tauri/WebView2 以减小体积；
- 当前安装包未签名，SmartScreen 可能提示未知发布者。
