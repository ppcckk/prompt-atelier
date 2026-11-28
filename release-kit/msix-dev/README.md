# MSIX 本地测试构建（1.2.1）

本目录只用于本机验证，不要提交测试证书私钥。

## 产物

| 文件 | 大小 | 说明 |
| --- | --- | --- |
| `dist/PromptAtelier-1.2.1-x64.msix` | 163,664,722 B | 已用测试证书签名；与 `PromptAtelier 1.2.1.appx` 为同一文件 |
| `dist/SHA256SUMS-MSIX.txt` | — | `3b458a681063a4780028f1e50396c8f8396e86c4081ec79696818fdd603cab42` |
| `release-kit/msix-dev/PromptAtelier-Test.pfx` | — | 自签名测试证书，密码仅保存在本机，不写入仓库 |
| `release-kit/msix-dev/PromptAtelier-Test.cer` | — | 对应公钥证书 |

包身份：

```text
Name: PromptAtelier
Publisher: CN=Prompt Atelier Test
Version: 1.2.1.0
Architecture: x64
Capability: runFullTrust
Executable: app\PromptAtelier.exe
```

## 构建

先准备 Windows SDK BuildTools（`makeappx.exe`、`makepri.exe`、`signtool.exe`）：

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
$env:ELECTRON_BUILDER_WINDOWS_KITS_PATH = 'C:\Users\22714\Desktop\SSS\tools\sdktools\pkg\bin\10.0.26100.0\x64'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
.\node_modules\.bin\electron-builder.cmd --win appx
```

`package.json` 的 `build.appx` 使用测试身份；提交 Microsoft Store 前必须替换为 Partner Center 分配的 `Identity Name` / `Publisher`，并由 Store 重签。

## 本机安装

本机安装需要把测试证书放入 **LocalMachine** 的受信任存储；CurrentUser 不够，`Add-AppxPackage` 会报 `0x800B0109`。

以管理员身份运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\msix-dev\trust-cert.ps1
```

然后：

```powershell
Add-AppxPackage -Path dist\PromptAtelier-1.2.1-x64.msix
Get-AppxPackage -Name PromptAtelier
Start-Process 'shell:AppsFolder\PromptAtelier_cd882hgw4z1z6!PromptAtelier'
```

已验证：

- `Add-AppxPackage` 成功，`Get-AppxPackage` 显示 `1.2.1.0`、`Status=Ok`；
- 开始菜单出现「提示词工坊」；
- 启动后主窗口标题为「提示词工坊 · Prompt Atelier」，进程路径位于 `C:\Program Files\WindowsApps\PromptAtelier_1.2.1.0_x64__cd882hgw4z1z6\app\`；
- 截图：`release-kit/msix-dev/msix-running.png`。

## 不要混淆

- 这是**自签名测试包**，只在本机可信；其他机器安装需要同样的管理员信任步骤。
- Microsoft Store 的 MSIX 由 Store 认证后重签，开发者不需要公共代码签名证书；但 Partner Center 的 Identity/Publisher 必须与清单一致。
- 当前 `publisher=CN=Prompt Atelier Test` 是测试值，不能直接作为商店正式包提交。
- 本地测试证书私钥 `.pfx` 已被 `.gitignore` 排除，不要上传 GitHub。
