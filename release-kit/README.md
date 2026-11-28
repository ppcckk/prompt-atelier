# Prompt Atelier / 提示词工坊 — Release Kit

版本：1.2.1  
整理日期：2026-11-25  
应用目录：`C:\Users\22714\Desktop\SSS\prompt-optimizer`

这套资料用于把当前 Windows 构建推进到“可提交应用商店”的状态。它把**能在本地补齐的内容**全部落成文件；不能由代码仓库凭空生成的内容（代码签名证书、商店账号、法定主体信息、公开域名、macOS 公证）单独标注为外部事项，不伪造。

## 先看这里

第一次操作请先读 [`ACTION-PLAN.md`](ACTION-PLAN.md)：按“网站 → 证书 → 软著 → 商店 → 测试”的顺序，每一步都有命令与验证方法。

| 目标 | 当前状态 | 入口 |
| --- | --- | --- |
| Microsoft Store（unpackaged Win32） | 资料已备；缺签名、公开隐私 URL、Partner Center 账号 | [`microsoft-store/unpackaged-win32.md`](microsoft-store/unpackaged-win32.md) |
| Microsoft Store（MSIX） | 清单与图标已备；缺证书/身份 | [`microsoft-store/msix/README.md`](microsoft-store/msix/README.md) |
| 国内 PC 商店（360/腾讯/华为/联想/小米） | 通用材料与软著草稿已备；缺软著证书/账号/签名 | [`china-stores/README.md`](china-stores/README.md) |
| 公开隐私政策页 | 已部署到 Cloudflare Pages | https://prompt-atelier-1jg.pages.dev/privacy |
| 软件著作权申请 | 说明书、登记信息、60 页源码文档已生成 | [`china-stores/soft-copyright/README.md`](china-stores/soft-copyright/README.md) |
| macOS | 构建/签名/公证脚本与 entitlements 已备；缺 Mac 构建机与 Developer ID | [`macos/README.md`](macos/README.md) |
| Linux | desktop 文件、图标、构建脚本已备；缺 Linux 构建机实测 | [`linux/README.md`](linux/README.md) |
| 商店截图 | 1920×1080 / 1280×720 / 800×600 已生成 | [`store-assets/screenshots/`](store-assets/screenshots/) |
| 代码签名 | 获取指南、申请清单、签名/验签脚本已备；缺证书 | [`signing/CERTIFICATE-GUIDE.md`](signing/CERTIFICATE-GUIDE.md) · [`signing/APPLICATION-CHECKLIST.md`](signing/APPLICATION-CHECKLIST.md) |

## 已生成的 Windows 产物

`dist/`：

- `PromptAtelier-Setup-1.2.1-x64.exe`
- `PromptAtelier-Portable-1.2.1-x64.exe`
- `win-unpacked/PromptAtelier.exe`
- `SHA256SUMS.txt`

最终哈希以 `dist/SHA256SUMS.txt` 为准；`release-kit/site/downloads/SHA256SUMS.txt` 是同一份副本。

## 目录

```text
release-kit/
├─ README.md                     本索引与状态
├─ ACTION-PLAN.md                按执行顺序的补齐操作手册
├─ 00-STATUS.md                  完整度/缺口清单
├─ site/                         可直接部署的静态官网与隐私页
├─ store-assets/                 图标、商店截图、截图规范
├─ microsoft-store/              unpackaged Win32 与 MSIX 两套材料
├─ china-stores/                 国内商店通用材料 + 软著 + 分店清单
├─ macos/                        entitlements、iconset/icns、构建脚本
├─ linux/                        .desktop、图标、构建脚本
├─ signing/                      Authenticode 签名操作手册
├─ outgoing/                     可直接提交的安装包/哈希/一页式商店清单
└─ tools/                        资产生成、截图、文档生成、签名/校验脚本
```

## 外部事项（无法在仓库内完成）

1. **受信任代码签名证书**：IV（个人）/ OV（企业）/ EV Authenticode，私钥在硬件令牌或云 HSM；需实名与 CA 审核。没有它，Windows 会显示 Unknown publisher / SmartScreen 警告。
2. **商店开发者账号**：Microsoft Partner Center、360/腾讯/华为/联想/小米开放平台，需主体认证。
3. **公开 HTTPS 域名（已具备）**：已部署 `https://prompt-atelier-1jg.pages.dev/`，隐私 `/privacy`、支持 `/support`；自有域名与备案为可选。
4. **软件著作权证书**：材料已备，但登记需要申请人身份与官方审查周期。
5. **macOS 构建与公证**：需要 macOS 机器、Xcode、Developer ID 证书与 Apple 公证账号；当前环境是 Windows。
6. **Linux 实机验证**：AppImage/deb/rpm 与桌面环境适配必须在 Linux 上跑；当前只生成配置与图标。

## 本地校验

```powershell
cd C:\Users\22714\Desktop\SSS\prompt-optimizer
node tests\engine.test.js
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\verify-release.ps1 -AllowUnsigned
```

预期：15 项引擎测试通过；签名在预签名阶段为 WARN，哈希与 smoke 为 PASS。签名后去掉 `-AllowUnsigned`，三项必须为 Valid。

## 原则

- 不把“待确认/待补充/TBD”写进产品输出；资料中的外部缺口用“外部事项”明示，不伪装成已完成。
- 商店文案不夸大、不承诺未实现的能力；应用是本地规则引擎，不宣称调用云端大模型。
- 隐私说明与代码行为一致：提示词只留在本机 `localStorage`，不上传、无账号、无广告、无分析 SDK。
