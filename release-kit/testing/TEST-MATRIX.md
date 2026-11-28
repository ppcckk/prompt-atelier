# 测试矩阵与发布签核

版本 1.2.1 · 2026-11-25  
构建机：Windows 11 25H2（26200），x64，Node 22.23.2，Electron 44.3.0

## 自动化

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| 引擎单元测试 | `node tests\engine.test.js` | 15 passed, 0 failed |
| 语法检查 | `node --check assets\engine.js` / `app.js` / `electron\main.js` | 通过 |
| 解压版 smoke | `win-unpacked\PromptAtelier.exe --smoke-test` | exit 0, ok:true, version v1.2.1 |
| 便携版 smoke | `PromptAtelier-Portable-1.2.1-x64.exe --smoke-test` | exit 0 |
| 安装后 smoke | `_install-final\PromptAtelier.exe --smoke-test` | exit 0 |
| 静默安装 | `Setup /S /D=...` | exit 0 |
| 静默卸载 | `Uninstall /S` | exit 0，目录/快捷方式删除 |

## 手工矩阵

| 环境/场景 | 状态 | 记录 |
| --- | --- | --- |
| Windows 11 x64 安装版 | 已验证 | 安装、启动、示例、优化、导出、关于、卸载 |
| Windows 11 x64 便携版 | 已验证 | 启动、smoke |
| Windows 11 x64 解压版 | 已验证 | 启动、smoke |
| Windows 11 x64 MSIX（测试证书） | 已验证 | `Add-AppxPackage` 成功、`Status=Ok`、开始菜单启动、主窗口正常；需 LocalMachine 信任测试证书 |
| Windows 11 x64 MSIX（未签名/loose） | 不适用 | `-AllowUnsigned` 0x80073D2C；loose layout 0x80073CFF，需开发者模式 |
| Windows 10 x64（1809+） | 未覆盖 | Electron 官方支持；需实机复测 |
| Windows 10 21H2/22H2 | 未覆盖 | 需实机复测 |
| Windows 11 ARM64 原生 | 未覆盖 | 无 arm64 构建；x64 模拟未验证 |
| Windows Server 2019/2022/2025 Desktop | 未覆盖 | 非目标商店平台 |
| Windows Server Core | 不支持 | 无 GUI |
| Windows 7/8/8.1 | 不支持 | Electron 44 不支持 |
| Windows x86/ia32 | 不支持 | 仅 x64 构建；安装器 stub 为 i386 不代表支持 32 位 |
| 100% DPI | 已验证 | 1440×900 窗口 |
| 125% / 150% / 200% DPI | 未覆盖 | 需检查模糊、裁切 |
| 中文用户名路径 | 未覆盖 | 当前用户路径为英文 |
| 含空格/长路径 | 未覆盖 | 安装目录可改；需验证 asar/日志 |
| 覆盖升级 1.2.0 → 1.2.1 | 未覆盖 | NSIS 每用户安装；需实机 |
| 卸载保留用户数据 | 已验证 | `%APPDATA%\PromptAtelier` 保留 |
| 无网络运行 | 已验证 | 应用不发起网络请求 |
| 深色/浅色主题 | 已验证 | 截图通过 |
| 390px 移动端（网页版） | 已验证 | CDP 390×844，`scrollWidth=390` |
| 键盘 Ctrl+Enter | 已验证 | 生成优化 |
| Esc 关闭弹窗 | 已验证 | 示例/历史/关于/校正 |
| 导出 Markdown/JSON/TXT | 已验证 | 文件内容检查 |
| 打印 | 未覆盖 | 依赖系统打印对话框 |
| 剪贴板复制 | 已验证 | 复制提示词/诊断信息 |
| 摄像头/麦克风权限 | 已验证拒绝 | `getUserMedia` 返回 NotAllowedError |
| macOS 13+ | 未覆盖 | 无 Mac 构建机 |
| macOS 12- | 不支持 | Electron 44 要求 Ventura+ |
| Linux x64（Ubuntu 24.04） | 未覆盖 | 配置已备，未构建 |
| Linux arm64 | 未覆盖 | 未构建 |
| Linux 32 位/armv7 | 不支持 | 无构建 |
| Microsoft Store 审核 | 未提交 | 缺签名/账号/隐私 URL |
| 国内商店审核 | 未提交 | 缺软著/账号/签名 |

## 发布签核（本地）

- [x] 版本号一致：package.json / index.html / about / 安装包 1.2.1
- [x] 引擎默认无占位符
- [x] 产品与商店文案无待替换占位；软著法定字段保留「申请人确认」
- [x] 15 项引擎测试通过
- [x] 安装/卸载/smoke 通过
- [x] 安装包 SHA256 已生成
- [ ] 代码签名 Valid（外部）
- [ ] 公网隐私 URL（外部）
- [ ] 软著证书（外部）
- [ ] Windows 10 / ARM64 / macOS / Linux 实机（外部/未覆盖）

## 已知边界

1. 安装包未签名，SmartScreen 可能拦截。
2. 规则引擎不是大模型；优化质量受输入结构影响。
3. 评分是启发式，不等同于人工评审。
4. 保真模式的“我理解的目标”是单向复述，没有真实用户确认环。
5. 历史记录最多 20 条，存于本地；清浏览器数据会丢失。
6. 桌面版未做自动更新；升级需重新下载安装包。
7. 当前无 PWA Service Worker；网页版可离线打开，但不具备完整安装体验。
