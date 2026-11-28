# Windows 代码签名证书获取指南

版本：2026-11-28  
适用：Prompt Atelier 1.2.1，Windows x64，NSIS/Portable，准备提交 Microsoft Store（unpackaged Win32）或国内 PC 商店。

## 0. 先给结论

1. **能直接买到的公开代码签名证书只有两条路**：
   - **IV/OV/EV 证书 + 硬件令牌或云 HSM**（主流 CA 现在都不再给普通 PFX 私钥文件）；
   - **云签名服务**（SSL.com eSigner、DigiCert KeyLocker、Sectigo Signing Manager、Azure Trusted Signing 等）。
2. **Microsoft Store 的 unpackaged Win32 路径接受 IV/OV 证书**，不强制 EV；但安装器和安装出来的所有 PE 都必须由受信任 CA 签名，并带 RFC 3161 时间戳。
3. **证书不能由我代买**：实名核验、付款、私钥介质签收必须由你本人/你的公司完成。我能把申请资料、供应商问题清单、签名脚本和验签流程准备到“证书到手即可执行”。
4. **不要再买“PFX 代码签名证书”**：2023 年 6 月后，公共 CA 的 IV/OV/EV 代码签名私钥必须存放在 FIPS 140-2 Level 2 / Common Criteria EAL4+ 硬件中；商家如果承诺“给你一个 pfx 文件”，要么是旧库存/私有 CA，要么不合规，商店和 Windows 都可能不认。

## 0.1 先判断：你是否真的需要买

| 发行方式 | 是否必须买公共代码签名证书 | 说明 |
|---|---|---|
| Microsoft Store，MSIX/APPX 包 | **不需要** | Store 认证后用 Microsoft 证书重签；本地测试证书只用于自测 |
| Microsoft Store，unpackaged Win32（上传 EXE/MSI） | **需要** | 安装器与安装出来的所有 PE 必须由受信任 CA 签名并带时间戳 |
| 国内 PC 商店（360/腾讯/华为/联想/小米） | **不一定** | 各店规则不同：多数接受未签 EXE 但会降低信任/增加人工审核；部分品类或活动要求签名。软著、实名、隐私 URL 通常更硬 |
| 官网/网盘直接下载 | **不强制** | Windows 可运行未签程序，但 SmartScreen/UAC 会显示未知发布者，下载转化率与信任度下降 |
| 企业内分发 / WDAC / AppLocker | **很可能需要** | 企业策略常要求受信任签名；自签名需域内预置根证书 |
| macOS / Linux | 不适用 | macOS 是 Developer ID + 公证；Linux 包签名是另一套体系 |

结论：**如果只走 Microsoft Store 的 MSIX 通道，可以先不买证书；如果走 EXE 上架或官网直发，证书是信任基础设施，不是可选项。** 国内商店要逐家确认，不能一概而论。

## 1. 选哪种证书

| 类型 | 私钥位置 | 适合谁 | 价格量级（年付） | 核验时间 |
|---|---|---|---|---|
| IV 代码签名（个人） | 硬件令牌 / 云 HSM | 个人开发者、独立软件作者 | 约 US$100–350 | 2–7 个工作日 |
| OV 代码签名（企业） | 硬件令牌 / 云 HSM | 有营业执照的公司/工作室 | 约 US$250–700 | 3–10 个工作日 |
| EV / EV Sole Proprietor | 硬件令牌 / 云 HSM | 企业、个体户、希望更快建立 SmartScreen 信誉 | 约 US$400–1,200 | 5–15 个工作日 |
| 云签名服务 | CA 的 HSM，API/客户端调用 | 不想收令牌、CI 自动签名 | 约 US$10–100/月或按签名次数 | 先完成 OV/EV 核验 |
| Azure Trusted Signing | Microsoft 托管 HSM | 符合组织资格、在 Azure 有订阅的团队 | 按订阅/用量，低成本 | 组织资格审核，个人通常不适用 |

对当前项目：**个人主体优先 IV；公司/个体户优先 OV；如果预算允许且希望减少 SmartScreen 阻力，再考虑 EV。** 不要为了“看起来高级”先买 EV，商店并不强制。

## 2. 申请主体怎么选

证书 Subject 会显示在 Windows 的“数字签名”详情里，也会被商店/用户看到。**签发后不能随意改名**。

- **个人**：用身份证/护照上的姓名，申请 **IV 代码签名**（不是 OV；OV 是组织验证），地址用可核验的居住/办公地址；发行者显示为个人姓名。
- **公司/工作室**：用营业执照上的法定名称；需要营业执照、法人/经办人身份证明、企业邮箱、电话、地址证明。
- **个人 vs 公司**：如果以后要以公司名义上架、开票、签合同，直接用公司主体申请，避免以后换证书导致发布者名称变化。
- 证书 Subject 必须与 `package.json` 的 `author`、安装包 Publisher、商店后台开发者名称尽量一致；不一致会被审核问询。个人 IV 会显示个人姓名，若要保持“Prompt Atelier 项目组”品牌，建议用个体户/公司主体申请 OV。

## 3. 推荐采购路径

### 路径 A：SSL.com（个人/小团队，支持中文页面与云签名）

- IV 介绍：https://www.ssl.com/products/software-integrity/code-signing/iv/
- OV 介绍：https://www.ssl.com/products/software-integrity/code-signing/ov/
- eSigner 云签名：https://www.ssl.com/products/software-integrity/signing-service/
- 适合：不想等硬件令牌国际快递，直接用云 HSM + eSigner 客户端签名。
- 需要准备：个人身份证/护照、地址证明、电话、邮箱；企业另加营业执照。
- 下单时确认：**私钥是否在 FIPS 140-2 Level 2 硬件/云 HSM 中**、是否支持 `signtool`/eSigner、是否含 RFC 3161 时间戳、是否支持重签发。

### 路径 B：DigiCert / Sectigo / GlobalSign 或其中国区代理

- DigiCert Code Signing：https://www.digicert.com/signing/code-signing-certificates
- Sectigo Code Signing：https://www.sectigo.com/ssl-certificates-tls/code-signing
- GlobalSign Code Signing：https://www.globalsign.com/en/code-signing-certificates
- 适合：企业采购、需要发票/合同、需要 EV。
- 中国区代理通常会协助提交材料、安排令牌邮寄；价格比官网高，但开票和中文支持更顺。

### 路径 C：国内 CA/代理（沃通、天威诚信、上海 CA、广东 CA 等）

- 适合：需要增值税发票、国内对公付款、中文实名核验。
- 下单前问清楚：是否为公共信任 CA 根、是否支持 Authenticode、是否给硬件令牌/云签名、是否能被 Microsoft Store 接受。
- 注意：有些“代码签名证书”实际是私有 CA 或自签名，Windows 默认不信任，不能用于商店。

### 路径 D：Azure Trusted Signing

- 文档：https://learn.microsoft.com/en-us/azure/trusted-signing/
- 适合：已有 Azure 订阅、能通过组织验证的团队。
- 关键限制：通常要求组织有可验证的合法存在历史（常见为 3 年以上）、域名/邮箱与组织一致；个人开发者经常不符合。不要先买订阅再发现资格不够，先做资格预审。

## 4. 申请材料清单

### 个人申请

- 身份证或护照扫描件（姓名、号码、有效期清晰）。
- 可核验的地址证明：近期水电账单、银行对账单、居住证明等（按 CA 要求）。
- 手机号、邮箱（能接收验证码/回访）。
- 申请表格：英文姓名/拼音、地址英文写法、邮编、国家/地区。
- 令牌收件地址与电话（如果选硬件令牌）。
- 有时需要视频核验或电话回访，确保本人接听。

### 企业申请

- 营业执照副本（加盖公章）。
- 法人身份证/护照。
- 经办人身份证/护照与授权书（如非法人办理）。
- 企业邮箱、企业电话、注册地址证明。
- 域名 WHOIS 或官网信息（证明与主体关联）。
- 采购订单/合同、开票信息（增值税专票/普票）。
- EV 可能额外要求：Dun & Bradstreet、律师/会计师证明、银行开户证明等（按 CA）。

### 软件信息

- 软件名称：提示词工坊 / Prompt Atelier
- 版本：1.2.1
- 平台：Windows 10/11 x64
- 安装器：NSIS，每用户安装，可改目录
- 官网：https://prompt-atelier-1jg.pages.dev/
- 隐私：https://prompt-atelier-1jg.pages.dev/privacy
- 支持：https://prompt-atelier-1jg.pages.dev/support
- 发布者名称：与证书 Subject 一致（个人姓名或公司法定名称）

## 5. 下单前必须问供应商的 8 个问题

1. 这是**公共信任**的 Authenticode 证书吗？根证书在 Microsoft Trusted Root 中吗？
2. 私钥是否存放在 **FIPS 140-2 Level 2 或 Common Criteria EAL4+** 硬件令牌/云 HSM 中？
3. 是否**不提供 PFX/私钥导出**？如果提供，是否只是旧库存或私有 CA？
4. 是否支持 Windows `signtool`（`/sha1` 证书指纹、`/tr` RFC3161 时间戳）？
5. 是否支持 cloud HSM/eSigner/KeyLocker？是否支持 CI 非交互签名？
6. 证书有效期、重签发政策、令牌遗失/损坏补办费用？
7. 是否包含时间戳服务？时间戳是否长期可用？
8. 如果 Microsoft Store 拒收，能否提供 CA 根链/OCSP/CRL 证明与技术支持？

## 6. 拿到证书后的验收

1. 安装 CA 中间证书/令牌驱动，把证书放入 `Cert:\CurrentUser\My`（或云签名客户端）。
2. 确认证书：
   ```powershell
   Get-ChildItem Cert:\CurrentUser\My | Where-Object { $_.EnhancedKeyUsageList.ObjectId -contains '1.3.6.1.5.5.7.3.3' } |
     Format-List Subject,Thumbprint,NotBefore,NotAfter,HasPrivateKey
   ```
3. 签一个测试 exe，验证：
   ```powershell
   signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /sha1 <THUMBPRINT> .\test.exe
   Get-AuthenticodeSignature .\test.exe | Format-List Status,StatusMessage,SignerCertificate
   ```
   `Status` 必须是 `Valid`，并且 `TimeStamperCertificate` 存在。
4. 再按 `release-kit/signing/README.md` 的顺序签正式产物：**先签 `win-unpacked\PromptAtelier.exe`，再重建安装器，最后签 Setup/Portable**。
5. 重新生成 SHA256，更新站点和 Release 资产。

## 7. 我能代办与不能代办

我能做：

- 帮你选类型、比价、整理材料清单和供应商问题；
- 生成申请表草稿、授权书模板、签名脚本、验签脚本；
- 证书到手后，按顺序执行签名、验签、重算哈希、更新 Release/站点；
- 处理签名失败、时间戳失败、证书链不完整等工程问题。

不能做：

- 代替你完成实名核验、视频面签、付款；
- 代替你接收硬件令牌或保管私钥/PIN；
- 伪造申请主体、地址、营业执照或发票；
- 绕过 CA 的合规审核。

## 8. 建议的最短路径

如果主体是个人、要最快拿到可提交商店的签名：

1. 选 **SSL.com IV + eSigner 云签名**（或同等云 HSM 服务），避免国际令牌快递。
2. 准备身份证/护照、地址证明、手机号、邮箱；下单时说明“Windows Authenticode for Microsoft Store unpackaged Win32”。
3. 完成核验后，用 eSigner 客户端或 `signtool` 签 `win-unpacked\PromptAtelier.exe`。
4. 用 `electron-builder --prepackaged` 重打包安装器，再签 Setup/Portable。
5. 跑 `release-kit/tools/verify-release.ps1`，更新 GitHub Release 资产与站点哈希。
6. 再提交 Microsoft Store（unpackaged Win32）或国内商店。

如果主体是公司、需要发票和对公付款：走 DigiCert/Sectigo/GlobalSign 中国区代理，直接买 OV 或 EV，让代理协助材料与令牌。
