# Microsoft Store 提交材料

版本 1.2.1 · 2026-11-25

Microsoft Store 现在有两条 Windows 路径：

1. **Unpackaged Win32**（推荐当前项目先走）：提交现有 `.exe` 安装器，Store 负责产品页与分发，安装器自己处理安装/更新。要求安装器稳定、离线、只安装本产品，不能是下载器。
2. **MSIX/APPX**：把应用打成 Store 包，由 Store 托管、代签、自动更新。需要处理包身份、证书、沙箱与 FullTrust 能力。

两条路都不是“上传 exe 就完事”：账号、签名、隐私 URL、年龄分级、商店素材缺一不可。

## 当前状态

| 项目 | 状态 |
| --- | --- |
| 安装包 | 已有 `dist/PromptAtelier-Setup-1.2.1-x64.exe` |
| 便携版 | 已有 `dist/PromptAtelier-Portable-1.2.1-x64.exe` |
| 代码签名 | **未签名**，`Get-AuthenticodeSignature` = NotSigned |
| 公开隐私 URL | 页面已生成（`../site/privacy.html`），未部署 |
| Partner Center 账号 | 需发行主体注册 |
| 年龄分级 | 已填写建议（`age-rating.md`） |
| 商店文案 | 中英文已备（`listing-zh-CN.md` / `listing-en-US.md`） |
| 截图 | 1920×1080、1280×720、800×600 已生成 |
| MSIX 清单 | 模板已生成，Identity/Publisher 需与证书一致 |

## 先做哪条

- 如果目标是**尽快上架、保留现有 NSIS 安装体验**：走 unpackaged Win32；先解决签名、隐私 URL、账号。
- 如果目标是**Store 托管更新、减少 SmartScreen 摩擦**：走 MSIX；需要重新打包、声明 `runFullTrust`，并接受 Store 的安装/更新模型。
- 两条路可以并存，但不要用同一个产品 ID 重复提交冲突包。

## 官方参考

- Win32 应用分发到 Microsoft Store：  
  https://learn.microsoft.com/en-us/windows/apps/distribute-through-store/how-to-distribute-your-win32-app-through-microsoft-store
- MSIX 打包与 Store：  
  https://learn.microsoft.com/en-us/windows/msix/
- Partner Center：  
  https://partner.microsoft.com/dashboard

## 提交前必须解决

1. 用受信任的 Authenticode 证书签名 Setup 与 Portable，并时间戳；详见 `../signing/README.md`。
2. 把 `../site/` 部署到 HTTPS，得到公开隐私政策 URL；商店表单要求可访问页面。
3. 准备发行主体资料（个人/企业名称、地址、联系方式、税务信息）。
4. 确认安装器不下载额外组件、不修改浏览器主页、不捆绑其他软件。
5. 用最终签名包重跑安装/卸载/smoke，并更新哈希。
