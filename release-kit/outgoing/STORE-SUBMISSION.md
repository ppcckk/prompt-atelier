# 商店提交一页式（1.2.1）

> 这是提交时照着填的页面，不替代各商店后台的字段校验。当前安装包 **NotSigned**，签名后必须重新构建并刷新本包。

## 基本信息

| 字段 | 值 |
| --- | --- |
| 产品名 | 提示词工坊 / Prompt Atelier |
| 版本 | 1.2.1 |
| 类型 | 效率工具 / 文本处理 / 开发者工具 |
| 价格 | 免费（无内购、无广告） |
| 平台 | Windows 10 1809+ / Windows 11，x64 |
| 安装包 | `PromptAtelier-Setup-1.2.1-x64.exe`，约 106 MB |
| 便携版 | `PromptAtelier-Portable-1.2.1-x64.exe` |
| 开发者 | Prompt Atelier 项目组 |
| 联系邮箱 | promptatelier@outlook.com |
| 官网 | https://prompt-atelier-1jg.pages.dev/ |
| 隐私政策 | https://prompt-atelier-1jg.pages.dev/privacy |
| 支持页 | https://prompt-atelier-1jg.pages.dev/support |
| 服务条款 | https://prompt-atelier-1jg.pages.dev/terms |
| 版权 | Copyright © 2026 Prompt Atelier |
| 许可证 | MIT |

## 商店文案

- 中文短描述、长描述、功能点、关键词：`release-kit/microsoft-store/listing-zh-CN.md`
- 英文：`release-kit/microsoft-store/listing-en-US.md`
- 年龄分级建议：3+ / 全年龄；无社区、无广告、无内购、无生成式模型：`age-rating.md`

## 截图

`release-kit/store-assets/screenshots/`：

- `prompt-atelier-home-{1920x1080,1280x720,800x600}.png`
- `prompt-atelier-analysis-{...}.png`
- `prompt-atelier-result-{...}.png`

## Microsoft Store 两条路径

### A. unpackaged Win32（推荐先走）

需要：

1. 安装包 URL：https://github.com/ppcckk/prompt-atelier/releases/download/v1.2.1/PromptAtelier-Setup-1.2.1-x64.exe（GitHub Releases；106 MB，Pages 25 MiB 限制不适用）。
2. 安装包已用受信任 CA 证书签名，`Get-AuthenticodeSignature` 为 `Valid`。
3. 安装器静默安装/卸载、不捆绑、不改变系统设置。
4. 隐私/支持 URL（上面已部署）。
5. Partner Center 账号与主体信息。

提交入口与字段说明：`release-kit/microsoft-store/unpackaged-win32.md`。

### B. MSIX

需要：

- `release-kit/microsoft-store/msix/Package.appxmanifest` 的 `Identity Name`、`Publisher` 与 Partner Center/证书一致；
- 用 MSIX Packaging Tool 或 electron-builder 生成 `.msix`；
- 说明 FullTrust、协议、单实例与更新方式。

模板已给出，但未生成 `.msix`；当前不作为首选。

## 安装包哈希（当前未签名构建）

以 `SHA256SUMS.txt` 为准。当前值：

```text
843c1a4e96687873c7b8a89f73840f23739fec396deb1b4b79f944e4bf3eaaaa  PromptAtelier-Setup-1.2.1-x64.exe
da3251baea932ffa8a1272bbfb015b5867b1c4080ee001ab7bd2042759cf0d6f  PromptAtelier-Portable-1.2.1-x64.exe
ff4a2e615e9ed5827643210c4fe769acedb940e633795619532601c6ea6c8918  win-unpacked\PromptAtelier.exe
```

签名后这些值会变；重新运行 `build-signed.ps1` 和 `refresh-outgoing.ps1`。

## 提交流程

1. 取得代码签名证书（OV/EV），执行 `release-kit/tools/build-signed.ps1`。
2. 执行 `release-kit/tools/verify-release.ps1`，确认三项 `Valid`、哈希、smoke 全部通过。
3. 签名后把 Setup 重新上传到 GitHub Releases，替换 `v1.2.1` 资产（或发布新 tag）；当前资产未签名。
4. 运行 `release-kit/tools/refresh-outgoing.ps1`，刷新提交包。
5. 在 Partner Center 选择“MSI/EXE 安装包”，填上面字段与安装包 URL。
6. 提交年龄分级、截图、隐私/支持 URL，等待认证。
