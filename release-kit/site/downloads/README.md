# 下载目录

当前文件是 NTFS 硬链接，指向 `../../dist/` 中的最终 1.2.1 产物，不重复占用约 212 MB。压缩/上传站点时会按实际文件内容打包。

| 文件 | 大小 | SHA256 |
| --- | --- | --- |
| `PromptAtelier-Setup-1.2.1-x64.exe` | 111,576,383 B | 见 `SHA256SUMS.txt` |
| `PromptAtelier-Portable-1.2.1-x64.exe` | 111,387,226 B | 见 `SHA256SUMS.txt` |

部署时二选一：

1. 直接上传本目录（硬链接会被压缩工具当作普通文件读取）；
2. 运行 `tools/prepare_site_downloads.ps1` 从 `dist` 重新复制，避免硬链接在跨盘/网盘同步时失效。

注意：当前安装包未签名。公开下载页应保留“未知发布者/SmartScreen”提示，直到完成 Authenticode 签名并替换文件。
