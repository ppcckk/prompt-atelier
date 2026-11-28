# Unpackaged Win32 提交清单

适用：Microsoft Store 的“未打包 Win32 应用”路径，提交现有 NSIS 安装器。  
产品：提示词工坊 Prompt Atelier 1.2.1（Windows x64）。

## 1. 文件

| 用途 | 文件 | 备注 |
| --- | --- | --- |
| Store 提交安装器 | `dist/PromptAtelier-Setup-1.2.1-x64.exe` | NSIS，每用户安装，可改目录 |
| 备用/直下载 | `dist/PromptAtelier-Portable-1.2.1-x64.exe` | 便携版；Store 路径通常只提交安装器 |
| 校验 | `dist/SHA256SUMS.txt` | 提交前用最终签名包重算 |
| 图标 | `../store-assets/icons/icon-300.png` | 商店图标 1:1，≥300×300 |
| 截图 | `../store-assets/screenshots/*-1920x1080.png` | 至少 1 张，建议 3 张 |

## 2. 安装器要求

按 Microsoft Store 对 Win32 安装器的要求准备：

- 安装器必须是**离线**的：所有文件在包内，不在安装时联网下载主程序。
- 安装器应只安装本产品，不捆绑其他软件、不修改浏览器主页/搜索、不静默安装附加组件。
- 安装器应有稳定的版本化 URL；提交后不要用同一 URL 悄悄替换成不同产品。
- 安装器需要能被 Store 的提交流程校验；NSIS 的静默安装参数 `/S` 已在本地验证：
  ```powershell
  .\PromptAtelier-Setup-1.2.1-x64.exe /S /D=C:\Temp\pa-install
  ```
- 卸载应删除安装目录与快捷方式；`%APPDATA%\PromptAtelier` 默认保留，需在隐私政策中说明。
- 安装器必须有受信任的 Authenticode 签名；当前包 **NotSigned**，不能直接提交。

## 3. 签名

```powershell
# 示例：证书在证书存储中
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /n "Prompt Atelier" `
  dist\PromptAtelier-Setup-1.2.1-x64.exe
signtool verify /pa /v dist\PromptAtelier-Setup-1.2.1-x64.exe
```

证书主题必须与 Partner Center 的发布者身份一致。EV 证书可缩短 SmartScreen 信誉积累时间，但不保证立即无警告。

## 4. Partner Center 需要填写

| 字段 | 建议值 | 说明 |
| --- | --- | --- |
| 产品名称 | 提示词工坊 / Prompt Atelier | 与安装器显示名一致 |
| 类别 | 效率 / Productivity | 次类别可选开发工具 |
| 年龄分级 | 3+ / 全年龄 | 无用户生成内容、无广告、无社交 |
| 隐私政策 URL | https://prompt-atelier-1jg.pages.dev/privacy | 已公网 HTTPS 验证 |
| 支持 URL | https://prompt-atelier-1jg.pages.dev/support | 已公网 HTTPS 验证 |
| 系统要求 | Windows 10 版本 1809 及以上，x64 | Electron 44 支持 Win10+；实际最低版本以测试为准 |
| 安装器 URL | https://github.com/ppcckk/prompt-atelier/releases/download/v1.2.1/PromptAtelier-Setup-1.2.1-x64.exe | GitHub Releases；稳定版本化路径 |
| 版权 | Copyright © 2026 Prompt Atelier | 与 LICENSE 一致 |
| 定价 | 免费 / 可选付费 | 当前无内购、无广告 |

## 5. 商店文案

- 中文：`listing-zh-CN.md`
- 英文：`listing-en-US.md`
- 年龄分级：`age-rating.md`

## 6. 提交前本地验证

```powershell
cd C:\Users\22714\Desktop\SSS\prompt-optimizer
node tests\engine.test.js
Get-FileHash dist\PromptAtelier-Setup-1.2.1-x64.exe -Algorithm SHA256
Get-AuthenticodeSignature dist\PromptAtelier-Setup-1.2.1-x64.exe | Format-List Status,SignerCertificate
```

预期：15 tests passed；哈希与 `SHA256SUMS.txt` 一致；签名状态 Valid。

## 7. 不能由仓库完成的部分

- Partner Center 账号与主体认证；
- 受信任证书的签发；
- 公网 HTTPS 托管；
- Store 的实际审核结论。

这些不是“待补充文案”，而是发行主体的外部凭据。资料包只负责把可准备的内容准备到可提交状态。
