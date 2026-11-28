# MSIX / APPX 打包说明

版本 1.2.1 · 本地测试包已生成

MSIX 是 Microsoft Store 的托管包格式：Store 负责签名、分发与更新，应用运行在 MSIX 身份下。Electron 应用可以打 MSIX，但需要处理：

- 包身份（Identity Name / Publisher）与 Partner Center 一致；
- `runFullTrust` 能力（Electron 主进程需要完整桌面权限）；
- 安装路径与 `app://` 协议在包内的兼容性；
- 自动更新交给 Store，不再使用 NSIS 更新器；
- 文件系统/注册表虚拟化对日志、用户数据目录的影响。

## 文件

- `Package.appxmanifest`：清单模板；`Identity Name`、`Publisher`、`PublisherDisplayName` 必须替换为 Partner Center/证书中的实际值。
- `Assets/`：44/50/150/310×150 图标，已生成。
- 2026-11-28 已用 electron-builder + Windows SDK BuildTools 生成 `dist/PromptAtelier-1.2.1-x64.msix`（163,664,722 B），并用自签名测试证书完成本机安装/启动验证。
- 测试包身份为 `PromptAtelier` / `CN=Prompt Atelier Test` / `1.2.1.0` / x64；商店正式包必须换成 Partner Center 分配的 Identity/Publisher，并由 Store 重签。

## 推荐路径

### A. 用 electron-builder 的 appx 目标（实验性）

在 `package.json` 增加：

```json
"build": {
  "appx": {
    "applicationId": "PromptAtelier",
    "identityName": "PromptAtelier",
    "publisher": "CN=Prompt Atelier",
    "publisherDisplayName": "Prompt Atelier",
    "showNameOnTiles": true
  },
  "win": { "target": ["appx"] }
}
```

然后：

```powershell
$env:CSC_LINK="C:\path\to\cert.pfx"
$env:CSC_KEY_PASSWORD="..."
npx electron-builder --win appx
```

注意：electron-builder 的 appx 目标对 Electron 的 `app://` 自定义协议、asar、单实例锁可能需要额外验证；先在 Windows 10/11 干净机器上安装测试。

### B. 手工 MSIX（更可控）

1. 准备一个“已解压”的应用目录（`win-unpacked`）。
2. 把 `Package.appxmanifest` 放到目录根，`Assets/` 放图标。
3. 用 MakeAppx 打包：
   ```powershell
   MakeAppx pack /d .\msix-staging /p .\PromptAtelier-1.2.1-x64.msix
   ```
4. 用 SignTool 签名：
   ```powershell
   SignTool sign /fd SHA256 /a /f cert.pfx /p password .\PromptAtelier-1.2.1-x64.msix
   ```
5. 本地安装测试：
   ```powershell
   Add-AppxPackage .\PromptAtelier-1.2.1-x64.msix
   ```
6. 提交 Partner Center，或走 Store 的 MSIX 提交流程。

## 清单中需要确认的字段

| 字段 | 当前模板值 | 必须改成 |
| --- | --- | --- |
| `Identity Name` | `PromptAtelier` | Partner Center 分配的名称 |
| `Identity Publisher` | `CN=Prompt Atelier` | 商店为 Partner Center Identity 的 Publisher；本机测试为证书 Subject 的完整 DN |
| `PublisherDisplayName` | `Prompt Atelier` | 商店显示名 |
| `Application Id` | `PromptAtelier` | 可保留，需与代码一致 |
| `Executable` | `PromptAtelier.exe` | 实际主 exe 名 |
| `Version` | `1.2.1.0` | 与包版本一致 |

## 已知风险

- **FullTrust**：Electron 需要 `rescap:Capability Name="runFullTrust"`；这不是沙箱应用，商店会按桌面应用审核。
- **协议**：`app://atelier` 是应用内自定义协议，MSIX 不会自动注册为系统协议；应用内部加载不受影响，但外部深链不支持。
- **单实例**：MSIX 激活模型可能绕过 `requestSingleInstanceLock` 的预期行为，需要在打包后验证。
- **日志/用户数据**：MSIX 会虚拟化部分路径；`%APPDATA%` 行为需实测，隐私政策中的路径可能需要按包身份调整。
- **更新**：MSIX 由 Store 更新，不能再让 NSIS 安装器覆盖安装。

## 当前结论

MSIX 清单与图标已备，但**没有可提交的 MSIX 包**，也没有证书。它是“需适配后发行”的路径，不是把现有 exe 改个后缀。若目标是尽快上架，先走 `unpackaged-win32.md`。


## 本机测试结果（2026-11-28）

- `Add-AppxPackage -Path dist\PromptAtelier-1.2.1-x64.msix` 成功；`Get-AppxPackage` 返回 `1.2.1.0`、`Status=Ok`。
- 开始菜单出现「提示词工坊」；启动 AUMID `PromptAtelier_cd882hgw4z1z6!PromptAtelier`，窗口标题「提示词工坊 · Prompt Atelier」。
- 本机安装前需把测试证书加入 **LocalMachine\TrustedPeople / Root**；CurrentUser 不够，否则报 `0x800B0109`。脚本 `release-kit/msix-dev/trust-cert.ps1` 需管理员运行。
- 未签名包 `-AllowUnsigned` 报 `0x80073D2C`；loose layout 注册报 `0x80073CFF`（需开发者模式/旁加载），因此测试走“签名包 + 机器信任根证书”。
- 详细步骤与限制见 `release-kit/msix-dev/README.md`。
