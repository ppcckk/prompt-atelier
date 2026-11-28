# Windows 代码签名手册

当前安装包：**NotSigned**。没有受信任的 Authenticode 证书时，Windows 会显示 Unknown publisher，SmartScreen 可能拦截。签名是发行主体的外部事项，但申请资料与签名流程已在这里准备好。

**先读：** `CERTIFICATE-GUIDE.md`（证书类型、供应商、材料、报价、坑）与 `APPLICATION-CHECKLIST.md`（可直接提交给 CA 的清单）。

## 1. 证书类型与现实约束

| 类型 | 私钥位置 | 适合 | 备注 |
|---|---|---|---|
| IV Authenticode | 硬件令牌 / 云 HSM | 个人开发者、独立软件 | **主流 CA 不再签发 PFX 私钥**；个人申请用 IV |
| OV Authenticode | 硬件令牌 / 云 HSM | 公司/工作室、商店 unpackaged Win32 | OV 足以提交 Microsoft Store |
| EV Authenticode | 硬件令牌 / 云 HSM | 企业、希望更快积累 SmartScreen 信誉 | 不强制；价格更高 |
| 云签名（SSL.com eSigner / DigiCert KeyLocker / Sectigo Signing Manager） | CA 的 HSM | CI、无令牌 | 仍先完成 OV/EV 核验 |
| Azure Trusted Signing | Microsoft 托管 HSM | 符合组织资格、已有 Azure 订阅 | 个人通常不符合，先做资格预审 |

证书 Subject 必须与发行主体一致。个人申请显示个人姓名；企业申请显示企业法定名称。

## 2. 两种签名工作流

### A. 硬件令牌 / 证书存储（推荐给个人与小团队）

证书装到 `Cert:\CurrentUser\My`，私钥留在令牌中，`signtool` 会弹 PIN。

```powershell
# 1) 先构建未签名的 app 目录
.\node_modules\.bin\electron-builder.cmd --win dir

# 2) 签应用 exe（必须在打包安装器之前）
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /sha1 <THUMBPRINT> dist\win-unpacked\PromptAtelier.exe

# 3) 用已签名的 app 目录重打包安装器
.\node_modules\.bin\electron-builder.cmd --win nsis portable --prepackaged dist\win-unpacked

# 4) 签 Setup 与 Portable
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /sha1 <THUMBPRINT> dist\PromptAtelier-Setup-1.2.1-x64.exe
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /sha1 <THUMBPRINT> dist\PromptAtelier-Portable-1.2.1-x64.exe
```

或者直接运行已封装好的脚本：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File `
  release-kit\tools\build-token.ps1 -Thumbprint <THUMBPRINT>
```

### B. 云 HSM（eSigner / KeyLocker 等）

用供应商客户端或 `signtool` 的云签名插件，按供应商文档设置证书别名/凭据；签名顺序同样是 **应用 exe → 重打包安装器 → 安装器**。不要把云账号密码写进脚本或仓库。

### C. 旧 PFX（仅私有 CA / 旧库存）

公共 CA 的新 OV/EV 不再给 PFX。`build-signed.ps1` 已加 `-LegacyPfx` 保护；仅当你确认证书来自私有 CA/旧库存时才使用：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File `
  release-kit\tools\build-signed.ps1 -PfxPath C:\certs\legacy.pfx -PfxPassword "***" -LegacyPfx
```

## 3. 签名顺序（最容易出错）

**不能只签 Setup/Portable。** NSIS 安装包内已经压缩了 `PromptAtelier.exe`；如果 app exe 未签，安装后仍然是未签名程序，商店会拒收。

正确顺序：

1. `electron-builder --win dir`
2. 签 `dist\win-unpacked\PromptAtelier.exe`
3. `electron-builder --win nsis portable --prepackaged dist\win-unpacked`
4. 签 Setup/Portable
5. 验签、重算哈希、更新 Release/站点

## 4. 验证

```powershell
Get-AuthenticodeSignature dist\PromptAtelier-Setup-1.2.1-x64.exe |
  Format-List Status,StatusMessage,SignerCertificate,TimeStamperCertificate
signtool verify /pa /v dist\PromptAtelier-Setup-1.2.1-x64.exe
```

预期：`Status = Valid`，`SignerCertificate.Subject` 与发行主体一致，`TimeStamperCertificate` 非空。

一键校验：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File `
  release-kit\tools\verify-release.ps1
```

未签名阶段可先用 `-AllowUnsigned` 检查哈希与 smoke；签名后不要加该参数。

## 5. 时间戳

必须带 RFC 3161 时间戳；否则证书到期后，旧安装包会失效。常用：

- `http://timestamp.digicert.com`
- `http://timestamp.sectigo.com`

## 6. SmartScreen 现实

- 新证书没有信誉积累，前几百/几千次下载仍可能警告。
- EV 通常比 OV 更快建立信誉，但不保证“立刻无警告”。
- 自签名证书不能冒充公共信任证书；商店和 Windows 都会识别。
- 签名后重新计算 SHA256，并更新 `dist/SHA256SUMS.txt`、站点与 GitHub Release 资产。

## 7. 发布检查

- [ ] 证书来自公共信任 CA，Subject 与发行主体一致
- [ ] 私钥在硬件令牌/云 HSM 中，未导出 PFX
- [ ] `win-unpacked\PromptAtelier.exe` 已签
- [ ] 用已签名 app 重打包的 Setup/Portable 已签
- [ ] 三个文件 `Get-AuthenticodeSignature` = Valid
- [ ] 时间戳存在
- [ ] 干净 Windows 10/11 安装测试，记录 SmartScreen 行为
- [ ] 哈希、站点校验文件、GitHub Release 资产已更新
