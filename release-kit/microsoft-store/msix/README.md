# MSIX / APPX 打包说明

版本 1.2.1 · 模板状态

MSIX 是 Microsoft Store 的托管包格式：Store 负责签名、分发与更新，应用运行在 MSIX 身份下。Electron 应用可以打 MSIX，但需要处理：

- 包身份（Identity Name / Publisher）与 Partner Center 一致；
- `runFullTrust` 能力（Electron 主进程需要完整桌面权限）；
- 安装路径与 `app://` 协议在包内的兼容性；
- 自动更新交给 Store，不再使用 NSIS 更新器；
- 文件系统/注册表虚拟化对日志、用户数据目录的影响。

## 文件

- `Package.appxmanifest`：清单模板；`Identity Name`、`Publisher`、`PublisherDisplayName` 必须替换为 Partner Center/证书中的实际值。
- `Assets/`：44/50/150/310×150 图标，已生成。
- 当前没有生成 `.msix` 包；需要在 Windows 上使用 MakeAppx / electron-builder appx 目标或 Partner Center 打包。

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
| `Identity Publisher` | `CN=Prompt Atelier` | 证书 Subject 的完整 DN |
| `PublisherDisplayName` | `Prompt Atelier` | 商店显示名 |
| `Application Id` | `App` | 可保留，需与代码一致 |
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
