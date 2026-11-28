# 商店素材规范与文件

版本 1.2.1

## 图标

| 文件 | 尺寸 | 用途 |
| --- | --- | --- |
| `icons/icon-1024.png` | 1024×1024 | 母版/高清 |
| `icons/icon-512.png` | 512×512 | 通用 |
| `icons/icon-300.png` | 300×300 | Microsoft Store 1:1 |
| `icons/icon-256.png` | 256×256 | 通用 |
| `icons/icon-128.png` | 128×128 | 网站/列表 |
| `icons/icon-64.png` | 64×64 | 列表 |
| `icons/icon-32.png` | 32×32 | 小图标 |

要求：正方形、无圆角外透明边、无文字、无边框；主体在中心安全区（约 80%）。当前图标为渐变圆角方块 + 白色四角星。

## 截图

| 文件 | 尺寸 | 内容 |
| --- | --- | --- |
| `screenshots/prompt-atelier-home-1920x1080.png` | 1920×1080 | 首页：输入 + 模式 + 入口 |
| `screenshots/prompt-atelier-analysis-1920x1080.png` | 1920×1080 | 五要素解析 + 评分 |
| `screenshots/prompt-atelier-result-1920x1080.png` | 1920×1080 | 优化结果 + 版本 |
| `...-1280x720.png` | 1280×720 | 国内商店常用 |
| `...-800x600.png` | 800×600 | 兼容 4:3 |

命名规则：`prompt-atelier-<state>-<width>x<height>.png`。

要求：

- 16:9 或 4:3，无浏览器地址栏、无桌面图标、无鼠标指针；
- 文字清晰；不要用缩放到模糊的截图；
- 不要展示用户隐私/真实姓名/邮箱；
- 不要展示未实现的“云同步/AI 大模型”等文案；
- 至少 3 张，建议 3–5 张；第一张应能说明“这是什么工具”。

当前截图使用 `?demo=1&instant=1&theme=dark` 的演示数据，不含真实用户内容。

## 商店横幅（可选）

Microsoft Store 可另配 1920×1080 Hero/促销图。当前未单独制作；如需要，可用首页截图加标题排版，或从 `site/index.html` 截取。不要伪造不存在的界面。

## 重新生成

```powershell
# 图标
& "C:\Users\22714\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" release-kit\tools\make_assets.py

# 截图（先启动 Edge CDP 9333）
node release-kit\tools\capture_store_screenshots.js
```

截图脚本会输出 9 张：3 个状态 × 3 个尺寸。
