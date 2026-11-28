# Windows 代码签名手册

当前安装包：**NotSigned**。没有受信任的 Authenticode 证书，Windows 会显示 Unknown publisher，SmartScreen 可能拦截。签名是发行主体的外部事项，但操作步骤可以在这里准备好。

## 1. 证书类型

| 类型 | 说明 | 适合 |
| --- | --- | --- |
| OV Authenticode | 组织验证；私钥在文件/H优盾 | 独立开发者、官网分发 |
| EV Authenticode | 扩展验证；私钥在硬件令牌/云 HSM | 希望更快积累 SmartScreen 信誉 |
| Azure Trusted Signing | 微软云签名服务，按订阅/用量 | 不想管理硬件令牌的团队 |

证书主题（Subject）必须与发行主体一致。个人申请通常显示个人姓名；企业申请显示企业名称。

## 2. 签名命令

### PFX 文件

```powershell
$env:PFX_PASSWORD = "..."
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /f C:\certs\prompt-atelier.pfx /p $env:PFX_PASSWORD `
  dist\PromptAtelier-Setup-1.2.1-x64.exe
```

### 证书存储（安装到 CurrentUser\My）

```powershell
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /n "Prompt Atelier" `
  dist\PromptAtelier-Setup-1.2.1-x64.exe
```

### 便携版与 exe

对以下文件分别签名：

- `dist\PromptAtelier-Setup-1.2.1-x64.exe`
- `dist\PromptAtelier-Portable-1.2.1-x64.exe`
- `dist\win-unpacked\PromptAtelier.exe`

如果使用 electron-builder，可设置：

```powershell
$env:CSC_LINK="C:\certs\prompt-atelier.pfx"
$env:CSC_KEY_PASSWORD="..."
$env:CSC_IDENTITY_AUTO_DISCOVERY="true"
npx electron-builder --win nsis portable
```

## 3. 验证

```powershell
Get-AuthenticodeSignature dist\PromptAtelier-Setup-1.2.1-x64.exe | Format-List Status,StatusMessage,SignerCertificate
signtool verify /pa /v dist\PromptAtelier-Setup-1.2.1-x64.exe
```

预期：`Status = Valid`，`SignerCertificate.Subject` 与发行主体一致。

## 4. 时间戳

必须带 RFC 3161 时间戳。否则证书到期后，已签名的旧安装包会失效。常用：

- `http://timestamp.digicert.com`
- `http://timestamp.sectigo.com`

## 5. SmartScreen 现实

- 新证书没有信誉积累，前几百/几千次下载仍可能触发警告。
- EV 证书通常比 OV 更快建立信誉，但不保证“立刻无警告”。
- 不要用“自签名证书”冒充受信任证书；自签名在用户机器上仍是不受信任。
- 签名后重新计算 SHA256，并更新 `dist/SHA256SUMS.txt` 与 `site/downloads/SHA256SUMS.txt`。

## 6. 发布检查

- [ ] Setup / Portable / exe 均已签名
- [ ] `Get-AuthenticodeSignature` = Valid
- [ ] 时间戳存在
- [ ] 在干净 Windows 10/11 机器上安装，SmartScreen 行为已记录
- [ ] 哈希已更新
- [ ] 商店表单中的发布者与证书 Subject 一致

## 7. 当前缺口

- 无证书文件、无 HSM/令牌、无 CA 账号。
- 不能在本地伪造受信任签名；本文只提供操作路径。


## 6. 一键构建与验证（推荐）

### OV / 文件型 PFX

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\build-signed.ps1 `
  -PfxPath C:\certs\prompt-atelier.pfx `
  -PfxPassword "证书密码"
```

脚本会清除 `ELECTRON_RUN_AS_NODE`、设置 `CSC_LINK`/`CSC_KEY_PASSWORD`，调用 electron-builder 重建并签名，然后检查三个 exe 的 Authenticode、重算 SHA256、同步站点版本化校验文件。

### EV 硬件令牌

EV 证书通常不能导出 PFX。用 CA 提供的签名工具/云 HSM 对构建产物签名，或让 CA 的签名服务接管 `signtool`，然后运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\verify-release.ps1
```

验证脚本会检查 Authenticode、`dist/SHA256SUMS.txt` 与打包版 smoke；未签名时可用 `-AllowUnsigned` 做预签名 QA，但不能提交商店。

### 刷新提交包

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\refresh-outgoing.ps1
```

签名后必须刷新 `release-kit/outgoing/`，否则提交包仍是旧哈希/旧文件。
