# 发布资料完整度

版本 1.2.1 · 2026-11-25

## 状态定义

- **已完成**：文件已生成并经本地检查，可直接使用或提交。
- **可提交（缺外部凭据）**：材料本身完整，但提交动作依赖账号、证书、域名或法定身份。
- **草稿**：内容结构完整，仍需申请人/发行主体确认具体字段。
- **外部事项**：当前环境无法产出，已说明获取方式与影响。

## 清单

| 类别 | 文件/产物 | 状态 | 说明 |
| --- | --- | --- | --- |
| 执行手册 | `ACTION-PLAN.md` | 已完成 | 按顺序的补齐步骤、命令与验证方法 |
| 提交包 | `outgoing/` | 已完成（预签名） | 1.2.1 安装包硬链接、哈希、一页式清单；GitHub Release 已上传 |
| 签名构建脚本 | `tools/build-signed.ps1` | 已完成 | PFX 一键重建/签名/校验 |
| 发布校验脚本 | `tools/verify-release.ps1` | 已完成 | 签名/哈希/smoke；支持 -AllowUnsigned |
| Windows 安装包 | `dist/PromptAtelier-Setup-1.2.1-x64.exe` | 已完成 | NSIS，每用户安装，x64 |
| Windows 便携版 | `dist/PromptAtelier-Portable-1.2.1-x64.exe` | 已完成 | 单文件便携 |
| 免安装目录 | `dist/win-unpacked/` | 已完成 | 解压即用 |
| MSIX 测试包 | `dist/PromptAtelier-1.2.1-x64.msix` | 已完成（仅本机测试） | 自签名测试证书；商店正式包需 Partner Center 身份与 Store 重签 |
| 哈希 | `dist/SHA256SUMS.txt` | 已完成 | 三件产物 |
| 图标 | `store-assets/icons/icon-*.png` | 已完成 | 32–1024 |
| MSIX 图标 | `build/appx/Assets/` | 已完成 | 44/50/150/310×150 |
| 商店截图 | `store-assets/screenshots/` | 已完成 | 1920×1080、1280×720、800×600 |
| 隐私政策页 | https://prompt-atelier-1jg.pages.dev/privacy | 已部署 | 商店可直接填写 |
| 服务条款 | https://prompt-atelier-1jg.pages.dev/terms | 已部署 | 中文 |
| 支持页 | https://prompt-atelier-1jg.pages.dev/support | 已部署 | 联系方式为项目邮箱 |
| 官网落地页 | https://prompt-atelier-1jg.pages.dev/ | 已部署 | 静态，无外部依赖 |
| Microsoft Store 文案 | `microsoft-store/listing-zh-CN.md` | 已完成 | 中文 |
| Microsoft Store 文案 | `microsoft-store/listing-en-US.md` | 已完成 | 英文 |
| MSIX 清单 | `microsoft-store/msix/Package.appxmanifest` | 草稿 | Identity/Publisher 需与证书一致 |
| 国内商店通用材料 | `china-stores/README.md` | 已完成 | 通用清单与分店入口 |
| 软件信息表 | `china-stores/software-info.md` | 已完成 | 可复制到表单 |
| 软著登记信息 | `china-stores/soft-copyright/登记信息表.md` | 草稿 | 申请人身份需确认 |
| 软著说明书 | `.../软件说明书.docx` | 已完成 | 10 章，含功能/技术/运行 |
| 软著源码 | `.../源代码-60页.docx` | 已完成 | 前后各 30 页，每页 50 行 |
| 软著授权书 | `.../授权书模板.md` | 草稿 | 代理机构信息需确认 |
| macOS 配置 | `macos/entitlements.mac.plist`、`build-mac.sh` | 已完成（配置） | 缺 Mac 构建机/证书 |
| macOS 图标 | `macos/icon.icns`、`icon.iconset/` | 已完成 | 1024 源 |
| Linux 配置 | `linux/prompt-atelier.desktop`、`build-linux.sh` | 已完成（配置） | 缺 Linux 实测 |
| Linux 图标 | `linux/icons/` | 已完成 | 16–512 |
| 签名手册 | `signing/README.md` | 已完成（手册） | 缺证书 |
| 测试矩阵 | `testing/TEST-MATRIX.md` | 已完成 | 实测/未覆盖分列 |
| 代码签名证书 | — | 外部事项 | CA 审核，本地无法生成 |
| 商店账号 | — | 外部事项 | 各平台主体认证 |
| 公开隐私 URL | — | 外部事项 | 部署 `site/` 后获得 |
| 软著证书 | — | 外部事项 | 官方审查 |
| macOS 公证 | — | 外部事项 | Apple Developer 账号 |

## 发布前必须确认的字段

这些字段不是“待补充”产品文案，而是法定/账号绑定信息，提交时由发行主体填写：

- 申请主体名称、统一社会信用代码/身份证号、地址、联系人、电话。
- 软件著作权申请中的开发完成日期、首次发表日期、权利范围。
- Microsoft Partner Center 的 Seller ID、Package/Identity Name、Publisher DN。
- 国内商店的开发者账号、软著证书号、备案/授权文件。
- 自定义域名与 HTTPS 证书（可选；当前使用 Cloudflare Pages 免费域名，隐私/支持页已可用）。

## 已实测

- 引擎测试 15 项通过。
- Windows 解压版/便携版 smoke 通过。
- NSIS 静默安装 `/S`、安装后 smoke、卸载 `/S` 通过。
- 安装包未签名，`Get-AuthenticodeSignature` 返回 NotSigned。

## 未实测

- Windows 10 实机、Windows ARM64、Windows Server。
- 100%/125%/150%/200% DPI、中文/空格长路径、覆盖升级。
- macOS、Linux 实机构建与运行。
- 商店审核本身。
