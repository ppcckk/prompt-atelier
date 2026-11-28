# macOS 发行说明

状态：配置与图标已备；未在 Mac 实机构建、签名、公证。当前构建机是 Windows。

## 文件

| 文件 | 用途 |
| --- | --- |
| `entitlements.mac.plist` | Developer ID（非 MAS）硬化运行时 entitlements |
| `entitlements.mas.plist` | Mac App Store 沙箱 entitlements |
| `icon.icns` / `icon.iconset/` | 1024 源生成的应用图标 |
| `build-mac.sh` | Developer ID / MAS 构建与可选公证脚本 |
| `../build/icon.icns` | electron-builder 使用的图标 |

## 目标

- `dmg` + `zip`：Developer ID 签名，适合官网/独立分发；需要公证与 staple。
- `mas`：Mac App Store 包；需要 App Sandbox、MAS 证书、Provisioning Profile、App Store Connect 记录。

## 建议 electron-builder 配置

```json
"mac": {
  "target": ["dmg", "zip"],
  "category": "public.app-category.productivity",
  "icon": "build/icon.icns",
  "hardenedRuntime": true,
  "gatekeeperAssess": false,
  "entitlements": "build/entitlements.mac.plist",
  "entitlementsInherit": "build/entitlements.mac.plist",
  "bundleVersion": "1.2.1"
},
"mas": {
  "target": ["mas"],
  "category": "public.app-category.productivity",
  "icon": "build/icon.icns",
  "entitlements": "build/entitlements.mas.plist",
  "entitlementsInherit": "build/entitlements.mas.plist",
  "hardenedRuntime": false
}
```

`appId` 当前为 `com.promptatelier.app`；若要上 Mac App Store，建议固定为反向域名并与 App Store Connect Bundle ID 一致。

## 构建（Developer ID）

```bash
export CSC_LINK=/path/to/developer-id.p12
export CSC_KEY_PASSWORD='...'
export APPLE_ID='...'
export APPLE_APP_SPECIFIC_PASSWORD='...'
export APPLE_TEAM_ID='...'
chmod +x release-kit/macos/build-mac.sh
./release-kit/macos/build-mac.sh
```

脚本会产出 `dmg`/`zip`，并用 `notarytool` 提交、`stapler` 装订（若提供 Apple 凭据）。

## 构建（Mac App Store）

```bash
MAS=1 ./release-kit/macos/build-mac.sh
```

需要：

1. Apple Developer Program 账号；
2. Mac App Store 证书（Apple Distribution / Mac Installer Distribution）；
3. Provisioning Profile（与 Bundle ID 对应）；
4. App Store Connect 应用记录；
5. `com.apple.security.app-sandbox` 与用户选择文件读写 entitlement。

## 沙箱下的行为差异

- `app://atelier` 自定义协议仍可在应用内部加载；不能注册为系统级协议。
- 导出使用系统保存对话框；`user-selected.read-write` 允许写入用户选择的位置。
- 日志/窗口状态在沙箱容器内（`~/Library/Containers/<bundle-id>/Data/Library/...`），不是 `%APPDATA%`；隐私政策需按平台调整路径说明。
- 单实例锁在 MAS 激活模型下需要实测。
- 自动更新交给 App Store；不要打包 Electron 自更新器。

## 未验证

- Mac 上的窗口/菜单/键盘行为；
- Apple Silicon 与 Intel 双架构；
- 公证、staple、Gatekeeper；
- MAS 沙箱下的文件保存、日志、单实例；
- 中文输入法与 Retina 缩放。

## 结论

macOS 是“需适配后发行”，不是现有 Windows 包可直接覆盖的平台。先把 `dmg` 路径跑通，再评估 MAS；MAS 的沙箱与审核成本更高。
