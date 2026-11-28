# Linux 发行配置

状态：配置已备，未在 Linux 实机构建/运行。当前构建机是 Windows。

## 文件

- `prompt-atelier.desktop`：桌面入口，安装到 `/usr/share/applications/`。
- `icons/16x16.png` … `icons/512x512.png`：安装到 `/usr/share/icons/hicolor/<size>/apps/prompt-atelier.png`。
- `build-linux.sh`：在 Linux 上执行 electron-builder，产出 AppImage / deb / rpm。
- `../build/icons/`：electron-builder 使用的 Linux 图标目录。

## 构建

```bash
cd /path/to/prompt-optimizer
chmod +x release-kit/linux/build-linux.sh
./release-kit/linux/build-linux.sh
```

前置依赖（Debian/Ubuntu 示例）：

```bash
sudo apt-get install -y libgtk-3-0 libnss3 libasound2 libx11-xcb1 libxss1 rpm
```

## 建议的 electron-builder 配置

在 `package.json` 的 `build` 中增加：

```json
"linux": {
  "target": ["AppImage", "deb", "rpm"],
  "category": "Utility",
  "icon": "build/icons",
  "executableName": "prompt-atelier",
  "maintainer": "Prompt Atelier <promptatelier@outlook.com>",
  "synopsis": "Local prompt structuring and optimization tool",
  "description": "Prompt Atelier is a local-first prompt structuring tool. It extracts goal, scope, audience, constraints, and output format, then produces an executable prompt."
}
```

`executableName` 必须与 `.desktop` 的 `Exec=prompt-atelier` 一致；否则菜单启动会找不到可执行文件。

## 桌面集成

安装后：

```bash
sudo install -Dm644 release-kit/linux/prompt-atelier.desktop /usr/share/applications/prompt-atelier.desktop
sudo install -Dm644 release-kit/linux/icons/512x512.png /usr/share/icons/hicolor/512x512/apps/prompt-atelier.png
sudo update-desktop-database
```

AppImage 用户可把 `.desktop` 放到 `~/.local/share/applications/`，`Exec` 指向 AppImage 的绝对路径。

## 已验证 / 未验证

已验证（Windows 侧）：

- 图标源为 512×512 PNG，已生成 16–512 尺寸。
- `.desktop` 字段符合 freedesktop 规范的基本要求。

未验证：

- AppImage/deb/rpm 构建；
- Electron 在目标发行版的依赖与沙箱（`chrome-sandbox` SUID）行为；
- Wayland/X11 缩放、托盘、文件对话框；
- 桌面菜单缓存与图标主题；
- 中文输入法。

## 发行前必须做

1. 在 Ubuntu 24.04 / Fedora 最新稳定版 / Debian 12 各跑一次安装、启动、导出、卸载。
2. 检查 `chrome-sandbox` 权限；AppImage 在部分发行版需要 `--no-sandbox` 或正确 SUID。
3. 检查 `.desktop` 的 `StartupWMClass` 与实际窗口类一致。
4. 为 deb/rpm 填 maintainer、homepage、license；当前 maintainer 为项目邮箱。
5. 如提交 Flathub/Snap，需另写 manifest 并处理沙箱内的文件选择器；现有配置不包含这些。
