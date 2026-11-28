# Prompt Atelier 上线补齐操作手册

版本 1.2.1 · 2026-11-26  
适用对象：发行主体（个人或企业）、负责打包/签名/提交的人员  
项目目录：`C:\Users\22714\Desktop\SSS\prompt-optimizer`

> 这份手册按“执行顺序”写，不按文件夹分类。每一步都给出：要做什么、在哪里做、具体命令或页面操作、做完如何验证。外部账号、证书、法定身份需由发行主体提供，文中会明确标出。

---

## 0. 先确认：现在到底缺什么

| 缺口 | 当前状态 | 补齐方式 | 影响 |
| --- | --- | --- | --- |
| 公网隐私页 | 已部署 | `https://prompt-atelier-1jg.pages.dev/privacy` | 商店表单可直接填写 |
| 代码签名 | `NotSigned` | 购买 OV/EV 证书，重打包并签名 | 安装包/应用显示未知发布者，商店通常拒收 |
| 软件著作权 | 材料已生成，未登记 | 中国版权保护中心提交申请 | 国内商店通常要求 |
| Microsoft Store 账号 | 无 | Partner Center 注册、实名/企业认证 | 账号就绪前不进入提交 |
| 国内商店账号 | 无 | 各平台开发者中心注册、认证 | 账号就绪前不进入提交 |
| macOS/Linux 实机 | 配置已备，未构建 | Mac/Linux 机器 + 对应证书/工具链 | 不影响 Windows 商店；影响跨平台发行 |
| 兼容性测试 | 仅 Win11 x64 实机 | Win10、ARM64、DPI、长路径、覆盖升级 | 审核可能要求，且影响真实用户体验 |

**建议顺序**：先做第 1 步（公网隐私页）和第 2 步（证书询价/申请），同时启动第 3 步（软著，因为它周期最长）；拿到证书和软著后再提交商店。

> 注意：这里说的“网站”首先是**商店要求的公网隐私政策页**，不是营销官网。最小方案只需要部署 `privacy.html` 和 `support.html`；首页、下载页、品牌介绍都是可选项。只有商店明确要求“官网”或需要直接分发安装包时，才需要完整站点。

> **2026-11-28 已部署（Cloudflare Pages）**：
> - 隐私政策：https://prompt-atelier-1jg.pages.dev/privacy
> - 支持页：https://prompt-atelier-1jg.pages.dev/support
> - 首页：https://prompt-atelier-1jg.pages.dev/
> - 说明：Pages 单文件上限 25 MiB，106 MB 安装包不在此托管；`/downloads/` 提供获取说明与 SHA256。
>
> **2026-11-28 GitHub Release 已发布**：
> - 仓库：https://github.com/ppcckk/prompt-atelier
> - Release：https://github.com/ppcckk/prompt-atelier/releases/tag/v1.2.1
> - 安装版：https://github.com/ppcckk/prompt-atelier/releases/download/v1.2.1/PromptAtelier-Setup-1.2.1-x64.exe
> - 便携版：https://github.com/ppcckk/prompt-atelier/releases/download/v1.2.1/PromptAtelier-Portable-1.2.1-x64.exe
> - 资产当前未签名；商店提交前仍需代码签名证书。

---

## 1. 部署公网隐私页（官网可选）

### 1.0 先分清：必须项 vs 可选项

| 页面 | 是否上架必需 | 用途 | 最小做法 |
| --- | --- | --- | --- |
| `privacy.html` | **是** | 商店隐私政策 URL；审核和用户都要能打开 | 任意 HTTPS 静态托管，免费子域名即可 |
| `support.html` | 多数商店需要/建议 | 支持 URL、联系方式、问题反馈 | 与隐私页同一站点 |
| `index.html` | 否 | 品牌介绍、功能说明、下载入口 | 可选；不做也不影响隐私 URL |
| `downloads/` | 视渠道而定 | 官网直接下载；部分商店要安装包 URL | 若商店接受上传安装包，可暂不公开下载页 |

所以，不想“搞官网”时，只部署前两个页面就够了；不需要买域名、不需要备案、不需要服务器。只有国内平台明确要求“官网/备案”时，才升级为完整站点 + 自定义域名。

### 1.1 选择托管

适合静态站点的免费/低成本方案：

- Cloudflare Pages（免费额度足够，自带 HTTPS）
- Netlify（拖拽上传，免费额度）
- Vercel（静态部署）
- 自有服务器 + Nginx（需要自己配 HTTPS）

不需要数据库、不需要 Node 运行时，`site/` 是纯 HTML/CSS。

### 1.2 准备上传包

在项目根目录执行：

```powershell
cd C:\Users\22714\Desktop\SSS\prompt-optimizer

# 如果托管商支持直接上传文件夹，可以跳过压缩
Compress-Archive -Path .\release-kit\site\* `
  -DestinationPath .\release-kit\prompt-atelier-site.zip -Force
```

注意：`site/downloads/` 里是 NTFS 硬链接。压缩或上传到其他磁盘时，建议先跑：

```powershell
powershell -ExecutionPolicy Bypass -File .\release-kit\tools\prepare_site_downloads.ps1
```

它会把 `dist/` 里的安装包重新复制到 `site/downloads/`，避免硬链接在 zip/网盘同步中失效。

### 1.3 上传并绑定域名

以 Cloudflare Pages 为例：

1. 登录 Cloudflare Dashboard → Workers & Pages → Create → Pages → Upload assets。
2. 项目名填 `prompt-atelier`，上传 `release-kit/site/` 整个目录（或 zip 解压后的内容）。
3. 部署完成后先得到一个 `*.pages.dev` 地址。
4. 在 Custom domains 绑定自己的域名（例如 `prompt-atelier.example.com`），按提示在 DNS 添加 CNAME。
5. 等待证书状态变成 Active（通常几分钟）。

Netlify 的操作等价：Sites → Add new site → Deploy manually → 拖入 `site/` 文件夹 → Domain settings 绑定域名。

### 1.4 验证 URL

部署后至少要有这两个可公开访问的地址：

```text
https://你的地址/privacy.html
https://你的地址/support.html
```

只有需要官网首页/直接下载时，才再加：

```text
https://你的地址/
https://你的地址/downloads/PromptAtelier-Setup-1.2.1-x64.exe
```

本机验证：

```powershell
$base = "https://你的域名"
$urls = @("$base/", "$base/privacy.html", "$base/support.html",
          "$base/downloads/PromptAtelier-Setup-1.2.1-x64.exe")
foreach ($u in $urls) {
  $r = Invoke-WebRequest $u -UseBasicParsing -Method Head
  "{0}  {1}" -f $r.StatusCode, $u
}
```

预期全部返回 `200`。如果安装包返回 403/404，检查 `site/downloads` 是否真的上传、文件名大小写是否一致。

### 1.5 记录到项目

把最终地址填到：

- `release-kit/microsoft-store/listing-zh-CN.md` 的隐私/支持字段
- `release-kit/microsoft-store/listing-en-US.md`
- `release-kit/china-stores/software-info.md`
- `release-kit/00-STATUS.md` 的“公网隐私 URL”

同时确认 `site/privacy.html` 里的联系邮箱仍为 `promptatelier@outlook.com`；如果要换成企业邮箱，先改页面再重新部署。

**完成标准**：`privacy.html` 与 `support.html` 公网 HTTPS 可访问，隐私页内容与 `PRIVACY.md` 一致；如果把首页/下载页也放上去，再验证安装包链接。

---

## 2. 代码签名（最关键的外部阻断）

### 2.1 选择证书类型

| 类型 | 私钥形式 | 适合 | 现实影响 |
| --- | --- | --- | --- |
| OV Authenticode | PFX 文件或硬件令牌 | 个人/小团队，预算有限 | 可签名；SmartScreen 信誉需要时间积累 |
| EV Authenticode | 硬件令牌/云 HSM | 希望更快建立信誉 | 审核更严，费用更高；不保证立刻无警告 |
| Azure Trusted Signing | 微软云签名 | 不想管硬件令牌 | 需要 Azure 订阅与身份验证，按用量计费 |

购买渠道：DigiCert、Sectigo、GlobalSign、SSL.com 等 CA，或国内有资质的代码签名证书代理商。证书 Subject 必须与发行主体一致：

- 个人：姓名（与身份证一致）
- 企业：营业执照上的企业全称

### 2.2 申请与验证

1. 在 CA 站点选择 “Code Signing Certificate / Authenticode”。
2. 填写主体信息、联系人、电话、地址。
3. 按 CA 要求提交身份证/营业执照、电话回拨验证、域名/企业邮箱验证。
4. 收到证书后，按 CA 指引导入：

   - PFX：保存到 `C:\certs\prompt-atelier.pfx`，设置强密码，离线备份。
   - 硬件令牌：安装厂商驱动（如 SafeNet Authentication Client），确认证书出现在 `CurrentUser\My`。
   - 云签名：按 Azure Trusted Signing 文档配置账户、证书配置文件、签名角色。

> 不要把 PFX、密码、令牌 PIN 提交到代码仓库或网盘公开目录。`release-kit` 里只放操作手册，不放证书。

### 2.3 方式 A：让 electron-builder 打包时签名（推荐）

在**当前 PowerShell 会话**设置环境变量（不要写进 `.ps1` 明文）：

```powershell
cd C:\Users\22714\Desktop\SSS\prompt-optimizer

$env:CSC_LINK = "C:\certs\prompt-atelier.pfx"
$env:CSC_KEY_PASSWORD = "<你的PFX密码>"
$env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

.\node_modules\.bin\electron-builder.cmd --win nsis portable
```

构建完成后，electron-builder 应该已经对 `dist\win-unpacked\PromptAtelier.exe`、Setup、Portable 签名。先不要手工改包。

也可以直接用脚本（推荐，避免漏设环境变量）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\build-signed.ps1 `
  -PfxPath C:\certs\prompt-atelier.pfx `
  -PfxPassword "证书密码"
```

脚本会重建、校验三个 exe 的 Authenticode，并重算 `dist/SHA256SUMS.txt`。

如果使用硬件令牌，electron-builder 找不到 PFX 时会走系统证书存储；可在 `package.json` 的 `build.win` 增加 `certificateSubjectName`（或 `certificateSha1`）指向证书 Subject/指纹，再重跑构建。具体字段以 electron-builder 当前文档为准。

### 2.4 方式 B：构建后手工签名（仅用于验证/补救）

手工签名必须注意顺序：**先签 `win-unpacked\PromptAtelier.exe`，再让安装器包含它，最后签 Setup/Portable**。如果只签 Setup，安装出来的应用 exe 仍然是未签名。

```powershell
$env:PFX_PASSWORD = "<你的PFX密码>"
$pfx = "C:\certs\prompt-atelier.pfx"

# 1) 应用主程序
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /f $pfx /p $env:PFX_PASSWORD `
  "dist\win-unpacked\PromptAtelier.exe"

# 2) 用已签名的 unpacked 目录重新生成安装包（如工具链支持）
#    否则直接在构建配置里启用签名，避免这一步。
# 3) 安装包与便携版
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /f $pfx /p $env:PFX_PASSWORD `
  "dist\PromptAtelier-Setup-1.2.1-x64.exe"

signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /f $pfx /p $env:PFX_PASSWORD `
  "dist\PromptAtelier-Portable-1.2.1-x64.exe"
```

如果使用证书存储：

```powershell
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
  /n "你的证书Subject" "dist\PromptAtelier-Setup-1.2.1-x64.exe"
```

### 2.5 验证签名

```powershell
$files = @(
  "dist\PromptAtelier-Setup-1.2.1-x64.exe",
  "dist\PromptAtelier-Portable-1.2.1-x64.exe",
  "dist\win-unpacked\PromptAtelier.exe"
)
foreach ($f in $files) {
  Get-AuthenticodeSignature $f |
    Format-List Path, Status, StatusMessage, SignerCertificate
}
```

预期：`Status = Valid`，`SignerCertificate.Subject` 与发行主体一致，且 `TimeStamperCertificate` 不为空。

一键检查（签名 + 哈希 + 打包版 smoke）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\verify-release.ps1
```

只做预签名 QA 时加 `-AllowUnsigned`；该模式通过也不能提交商店。

再跑：

```powershell
signtool verify /pa /v "dist\PromptAtelier-Setup-1.2.1-x64.exe"
```

### 2.6 重算哈希并更新下载页

```powershell
$files = @(
  "dist\PromptAtelier-Setup-1.2.1-x64.exe",
  "dist\PromptAtelier-Portable-1.2.1-x64.exe",
  "dist\win-unpacked\PromptAtelier.exe"
)
$lines = foreach ($f in $files) {
  $h = (Get-FileHash $f -Algorithm SHA256).Hash.ToLower()
  "{0}  {1}" -f $h, [IO.Path]::GetFileName($f)
}
$lines | Set-Content "dist\SHA256SUMS.txt" -Encoding ascii
Copy-Item "dist\SHA256SUMS.txt" "release-kit\site\downloads\SHA256SUMS.txt" -Force
```

再把签名后的安装包复制到 `release-kit/site/downloads/`，重新部署网站。安装包文件名不变时，浏览器/CDN 缓存可能命中旧文件，建议发布后强刷或加版本查询参数。

**完成标准**：三个文件 `Valid`，时间戳存在，下载页文件哈希与 `SHA256SUMS.txt` 一致，干净 Win10/11 机器上安装不再显示 Unknown publisher（SmartScreen 仍可能提示，需积累信誉）。

---

## 3. 软件著作权登记（国内商店的前置）

### 3.1 决定申请主体

- 个人：身份证姓名；著作权人写个人。
- 企业：营业执照全称；著作权人写企业。
- 如果由代理机构代办，准备授权书；`授权书模板.md` 已提供。

软件名称、版本号必须与商店、安装包、关于页一致：

```text
软件名称：提示词工坊
英文名称：Prompt Atelier
版本号：V1.2.1
```

### 3.2 填写登记信息

打开：

- `release-kit/china-stores/soft-copyright/登记信息表.md`
- 需要提交的 `登记信息表.docx` 由脚本生成

把 `【申请人确认】` 字段换成真实信息：

- 申请人名称、证件类型/号码、国籍/注册地、地址、联系人、电话
- 开发完成日期、首次发表日期（未发表选“未发表”）
- 权利取得方式、权利范围
- 代理机构信息（如自行申请则留空）

改完 `.md` 后重新生成 docx：

```powershell
& "C:\Users\22714\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" `
  .\release-kit\tools\make_docs.py
```

不要只改 docx 不改 md，否则下次生成会被覆盖。

### 3.3 检查说明书与源码

- `软件说明书.docx`：10 章，含功能、技术特点、运行环境、操作说明；确认截图是最新 1.2.1 界面，不出现占位文案。
- `源代码-60页.docx`：前 30 页 + 后 30 页，每页 50 行，共 60 页；已剔除 `node_modules`；检查页眉软件名称/版本。
- `源代码-60页.txt`：纯文本备份。

如果代码有更新，重新生成：

```powershell
& "C:\Users\22714\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" `
  .\release-kit\tools\make_docs.py
```

### 3.4 在线提交

入口：中国版权保护中心软件著作权登记系统  
`https://register.ccopyright.com.cn/`

步骤：

1. 注册/登录账号，选择“软件著作权登记”。
2. 填写软件全称、简称、版本号、开发完成日期、发表状态。
3. 上传：登记信息表、软件说明书、源代码文档（按系统要求拆成 PDF/图片或指定格式）。
4. 提交主体证明：身份证正反面或营业执照副本。
5. 如委托代理，上传授权书。
6. 确认无误后提交，记录受理号。
7. 按系统提示缴费（官方是否收费以页面为准；代理服务费另计）。
8. 等待审查；若收到补正通知，按条目修改后重新提交。
9. 取得《计算机软件著作权登记证书》，记录证书号。

> 周期以中心当前公示为准，通常需要数十个工作日；不要向商店提交“正在申请”却填一个不存在的证书号。

### 3.5 在商店中使用

国内商店一般要求：

- 著作权人名称与开发者账号主体一致
- 软件名称、版本与安装包一致
- 上传证书扫描件或填写证书号

把证书号填到 `release-kit/china-stores/software-info.md`，并在各店后台上传证书图片。

**完成标准**：拿到证书；证书上的软件名称/版本与 `PromptAtelier.exe` 的 ProductVersion 一致；商店后台证书号可查。

---

## 4. Microsoft Store 提交

> 当前项目走 **unpackaged Win32** 路线：提交签名的 `.exe` 安装器，不需要先做 MSIX。详见 `release-kit/microsoft-store/unpackaged-win32.md`。

### 4.1 注册开发者账号

1. 用 Microsoft 账号登录 `https://partner.microsoft.com/dashboard`。
2. 选择注册 Windows 应用开发者（Individual 或 Company）。
3. 完成邮箱/电话验证、身份或企业验证。
4. 按页面提示支付注册费用（个人/企业费用可能调整，以 Partner Center 显示为准）。
5. 等待账号审核通过。

### 4.2 创建产品

1. Partner Center → Apps and games → New product。
2. 选择 **EXE or MSI app**（未打包 Win32）；如果界面叫 “Windows app”，按向导选择安装器类型。
3. 产品名称填 `提示词工坊` / `Prompt Atelier`，先检查名称是否可用。
4. 记录系统生成的 Product identity（如果有）；unpackaged 路线通常不需要 MSIX Identity，但表单会要求产品信息。

### 4.3 填写提交资料

直接使用：

- `release-kit/microsoft-store/listing-zh-CN.md`
- `release-kit/microsoft-store/listing-en-US.md`
- `release-kit/microsoft-store/age-rating.md`

必填项：

| 字段 | 填什么 |
| --- | --- |
| 安装器 URL | 公网可访问的签名 Setup exe；不得要求登录、不得是下载器 |
| 安装器类型 | EXE，x64 |
| 隐私政策 URL | `https://prompt-atelier-1jg.pages.dev/privacy` |
| 支持 URL | `https://prompt-atelier-1jg.pages.dev/support` |
| 支持邮箱 | `promptatelier@outlook.com` |
| 截图 | `release-kit/store-assets/screenshots/` 的 1920×1080 或 1280×720 |
| 图标 | `release-kit/store-assets/icons/icon-300.png` 等 |
| 年龄分级 | 3+ / 全年龄；无社区、广告、内购、生成式模型 |
| 系统要求 | Windows 10 1809+，x64 |
| 版本 | 1.2.1 |

安装器要求（Microsoft Store unpackaged）：

- 受信任的 Authenticode 签名
- 离线安装，不下载额外组件
- 安装器本身稳定、不改变
- 只安装本产品，不捆绑
- 支持静默安装/卸载（当前 NSIS `/S` 已验证）

### 4.4 提交与审核

1. 保存草稿，先跑 “Validate”/预检。
2. 提交 certification。
3. 在 Partner Center 看认证报告；常见问题：签名、隐私 URL、安装器下载失败、截图尺寸。
4. 通过后发布；记录 Store ID 和产品链接。
5. 以后更新版本：递增版本号、重新签名、重新上传安装器，不要复用旧包。

### 4.5 可选：MSIX 路线

只有在需要 Store 托管更新/自动更新时才做：

1. 取得代码签名证书，确认 Subject。
2. 编辑 `release-kit/microsoft-store/msix/Package.appxmanifest`：
   - `Identity Name` 与 Partner Center 一致
   - `Publisher` 与证书 Subject 完全一致
3. 用 MakeAppx 打包，`signtool` 签名，测试安装/卸载。
4. 当前清单是模板，未实机打包；不要把模板 Identity 当成已注册身份。

**完成标准**：Partner Center 显示 Published；Store 页面能下载安装；安装后版本 1.2.1；隐私/支持链接可点。

---

## 5. 国内 PC 商店提交

### 5.1 先准备一套通用包

在 `release-kit/china-stores/` 中已备：

- 软件信息表：`software-info.md`
- 图标：`../store-assets/icons/`
- 截图：`../store-assets/screenshots/`
- 隐私/条款/支持页：`../site/`
- 安装包：签名后的 `dist/PromptAtelier-Setup-1.2.1-x64.exe`
- 软著：证书扫描件 + 说明书/源码（备份，不一定要上传全部）
- 更新说明：1.2.1 首次提交可写“首个公开版本”

通用审核点：

- 安装/卸载可取消、可彻底卸载
- 不捆绑、不静默安装其他软件、不改主页
- 隐私政策可访问，说明本地存储
- 不宣称“AI 大模型/云端生成”，避免额外资质
- 版本号一致

### 5.2 360 软件开放平台

入口：`https://open.soft.360.cn/`

1. 注册开发者账号，完成实名/企业认证。
2. 提交软件：名称、版本、分类、简介、图标、截图。
3. 上传签名安装包、软著证书、隐私 URL。
4. 填写安装/卸载说明；确认无捆绑。
5. 提交审核，按驳回意见修改。
6. 审核通过后获取下载页/上架通知。

参考：`release-kit/china-stores/per-store/360.md`

### 5.3 腾讯软件开放平台

入口：`https://open.soft.qq.com/`

1. 注册并认证开发者。
2. 新建软件，填写软件信息、分类、运行环境。
3. 上传安装包、图标、截图、软著、隐私 URL。
4. 提交安全扫描；如提示风险，按报告整改后重传。
5. 审核通过后上架。

参考：`release-kit/china-stores/per-store/tencent.md`

### 5.4 华为应用市场（PC）

入口：`https://developer.huawei.com/consumer/cn/`

1. 注册华为开发者账号，完成实名/企业认证。
2. 进入 AppGallery Connect，创建应用，选择 PC/Windows。
3. 填写应用信息、隐私政策、权限说明（本应用不申请敏感权限）。
4. 上传签名安装包、图标、截图、软著。
5. 提交审核；注意华为对隐私政策、权限、签名要求较严。
6. 通过后发布。

参考：`release-kit/china-stores/per-store/huawei.md`

### 5.5 联想应用商店

入口：`https://open.lenovomm.com/`（PC 开发者文档在 `open-ltpc` 路径下）

1. 注册联想开放平台开发者，完成认证。
2. 创建 PC 应用，填写软件信息。
3. 上传安装包、图标、截图、隐私 URL、软著。
4. 提交审核；按邮件/后台反馈补材料。
5. 通过后上架。

参考：`release-kit/china-stores/per-store/lenovo.md`

### 5.6 小米应用商店（PC）

入口：`https://dev.mi.com/`

1. 注册小米开发者账号，完成实名/企业认证。
2. 选择 PC 应用/Windows 应用通道（如当前后台仅移动端，先确认是否有 PC 分类）。
3. 提交软件信息、安装包、图标、截图、隐私 URL、软著。
4. 审核通过后上架。

参考：`release-kit/china-stores/per-store/xiaomi.md`

> 各平台入口和字段会调整；以你登录后的页面为准。资料包里的分店清单列出“通常要什么”，不替代平台审核意见。

**完成标准**：至少 1 家国内商店审核通过；后台版本号 1.2.1；下载安装后关于页版本一致。

---

## 6. 兼容性与实机测试

### 6.1 Windows 10 x64

1. 用 Microsoft 官方 Windows 10 评估镜像建虚拟机（或物理机）。
2. 安装 `PromptAtelier-Setup-1.2.1-x64.exe`。
3. 运行 `PromptAtelier.exe --smoke-test`，确认 exit 0。
4. 打开应用：输入示例 → 生成优化 → 导出 → 关于 → 卸载。
5. 卸载后确认安装目录、快捷方式删除，`%APPDATA%\PromptAtelier` 保留。
6. 记录到 `release-kit/testing/TEST-MATRIX.md`。

### 6.2 DPI 与长路径

- 显示设置分别切 100%、125%、150%、200%，检查文字是否模糊、按钮是否裁切、弹窗是否超出屏幕。
- 安装到含空格和中文的路径，例如：
  `C:\Users\Public\测试 目录\Prompt Atelier\`
- 检查日志、导出、localStorage 是否正常。

### 6.3 覆盖升级

1. 先安装 1.2.0（如无旧包，用当前 1.2.1 模拟旧版并改版本号）。
2. 再安装 1.2.1 到同一目录。
3. 确认版本变为 1.2.1，历史记录/主题仍保留。
4. 记录安装器是否弹出“已安装”提示、是否需要先卸载。

### 6.4 Windows ARM64（如要发行）

```powershell
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
.\node_modules\.bin\electron-builder.cmd --win nsis portable --arm64
```

在 ARM64 设备上安装测试；如果没有设备，不要宣称支持。

### 6.5 macOS / Linux（可选）

- macOS：需要 Mac、Xcode、Apple Developer Program、Developer ID 证书；按 `release-kit/macos/README.md` 构建、签名、公证。
- Linux：在 Ubuntu 22.04/24.04 上按 `release-kit/linux/build-linux.sh` 构建 AppImage/deb，测试桌面图标、文件权限。
- 当前 Windows 机器需以目标平台实机验证为准；未验证就不要在商店写“支持”。

**完成标准**：`TEST-MATRIX.md` 中目标平台从“未覆盖”改为“已验证”，并附日期/机器/结果。

---

## 7. 最终提交前的总检查

| 检查项 | 通过标准 |
| --- | --- |
| 版本 | `package.json`、`index.html`、关于页、安装包、商店表单全部 1.2.1 |
| 签名 | Setup/Portable/exe 均 `Valid`，时间戳存在 |
| 哈希 | `dist/SHA256SUMS.txt` 与 `site/downloads/SHA256SUMS.txt` 一致 |
| 隐私 URL | 公网 HTTPS 可访问，内容与实现一致 |
| 支持 URL | 可访问，邮箱可收信 |
| 软著 | 证书号/著作权人与商店主体一致 |
| 安装 | 干净 Win10/11 安装、启动、卸载通过 |
| 截图 | 1920×1080 或 1280×720，无隐私信息、无未实现功能 |
| 商店文案 | 不宣称云端大模型、无广告/内购、系统要求准确 |
| 资料保密 | 不上传 PFX、令牌 PIN、身份证原件、未脱敏日志 |

### 建议时间线

| 时间 | 动作 |
| --- | --- |
| D0 | 部署网站；证书询价/下单；软著材料定稿并提交 |
| D1–D3 | 证书验证/签发；签名重建；Win10 实机测试 |
| D4–D10 | 软著受理/补正；准备商店文案与截图 |
| D10–D20 | 提交 Microsoft Store / 国内商店；按驳回整改 |
| 拿到证书后 | 上传软著证书，完成国内商店上架 |

实际周期取决于 CA 审核、软著审查、商店排队；不要用“保证几天过审”对外承诺。

### 预算粗估（以官方/服务商当前报价为准）

| 项目 | 常见范围 | 说明 |
| --- | --- | --- |
| 域名 + HTTPS | ¥50–150/年 | Cloudflare/Netlify 免费托管可省服务器 |
| OV 代码签名证书 | ¥1,000–3,000/年 | 个人/企业、年限、CA 不同 |
| EV 代码签名证书 | ¥3,000–8,000/年 | 含硬件令牌/云签名，审核更严 |
| 软著登记 | 官方费用以系统为准；代理常见数百至数千元 | 自行申请可省代理费，但需自己补正 |
| Microsoft Store 开发者 | 以 Partner Center 显示为准（个人/企业不同） | 可能一次性注册费 |
| 国内商店 | 通常免费入驻 | 部分平台有保证金/推广费，按品类 |
| Apple Developer（如做 macOS） | US$99/年 | 公证与 Developer ID 需要 |
| 测试机器/虚拟机 | ¥0–数千 | Win10 VM 可先用评估镜像 |

建议最小路径：先用免费托管上线隐私页，买 OV 证书，软著自行提交；预算优先给证书和测试机，而不是先投广告。

---

## 8. 不要上传或提交的东西

- `C:\certs\*.pfx`、证书密码、令牌 PIN
- `node_modules/`、`.git/`、构建缓存
- 未签名的安装包（商店审核会退回，用户也会看到安全警告）
- 含真实用户提示词的历史记录/日志（当前日志不含正文，但仍建议清空）
- 带 `【申请人确认】` 的草稿 docx（先填真实信息再提交）
- 模板 MSIX 的 `CN=Prompt Atelier`（必须换成真实证书 Subject）

---

## 9. 文件索引

| 用途 | 文件 |
| --- | --- |
| 总索引/状态 | `release-kit/README.md`、`release-kit/00-STATUS.md` |
| 官网 | `release-kit/site/index.html`、`privacy.html`、`support.html` |
| Microsoft Store | `release-kit/microsoft-store/unpackaged-win32.md`、`listing-zh-CN.md` |
| 国内商店 | `release-kit/china-stores/README.md`、`per-store/*.md` |
| 软著 | `release-kit/china-stores/soft-copyright/` |
| 签名 | `release-kit/signing/README.md` |
| 测试 | `release-kit/testing/TEST-MATRIX.md` |
| 图标/截图 | `release-kit/store-assets/` |
| 安装包 | `dist/PromptAtelier-Setup-1.2.1-x64.exe`、Portable、`win-unpacked/` |

---

**一句话执行顺序**：先让隐私页上线 → 同时买证书、交软著 → 用证书重打包并验证 → 提交 Microsoft Store 和国内商店 → 用证书/软著/测试记录回应审核。外部账号和法定身份必须由发行主体提供，资料包已经把能提前准备的都准备好了。
