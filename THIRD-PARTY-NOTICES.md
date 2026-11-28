# 第三方组件与许可

提示词工坊桌面版基于以下开源组件构建。完整许可文本随 Electron 分发包提供（安装目录 `resources/` 下的 `LICENSE.electron.txt`、`LICENSES.chromium.html` 等文件），也可在对应项目仓库查看。

## Electron

- 项目：https://github.com/electron/electron
- 版本：44.3.0（以 `package-lock.json` 锁定为准）
- 许可：MIT License
- 版权：Copyright (c) Electron contributors; Copyright (c) 2013-2020 GitHub Inc.

## Chromium

- 项目：https://www.chromium.org/
- 许可：BSD 3-Clause 及若干第三方许可
- 说明：Electron 内置 Chromium；其完整第三方许可清单见 `LICENSES.chromium.html`。

## Node.js

- 项目：https://nodejs.org/
- 许可：MIT License
- 说明：Electron 内置 Node.js 运行时；其许可文本随 Electron 分发。

## 字体

应用界面使用系统字体栈（Windows 上为 Segoe UI、Microsoft YaHei 等），不嵌入、不分发第三方字体文件。

## 应用自身代码

- 许可：MIT License，见 `LICENSE`。
- 版权：Copyright (c) 2026 Prompt Atelier。

---

如你重新分发本应用，请保留上述许可与版权声明，并遵守各组件许可条款。
