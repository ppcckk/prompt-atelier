# 提交包（Windows 1.2.1）

这个目录只放**提交时直接要用**的文件和一页式清单，不放源码、不放设计稿。

| 文件 | 用途 |
| --- | --- |
| `PromptAtelier-Setup-1.2.1-x64.exe` | NSIS 安装包，提交给商店/下载站 |
| `PromptAtelier-Portable-1.2.1-x64.exe` | 便携版，绿色下载站或备用 |
| `SHA256SUMS.txt` | 两个安装包的校验值（解压版校验见 `dist/SHA256SUMS.txt`） |
| `STORE-SUBMISSION.md` | Microsoft Store / 国内商店一页式字段 |
| `CHINA-SUBMISSION.md` | 国内 PC 商店材料对照 |

## 当前状态

- 版本：1.2.1
- 安装包：约 106 MB，x64
- 签名：**NotSigned**。本目录是**预提交包**；签名后重新构建，哈希会变化，必须重新生成本目录。
- 公网隐私/支持：已部署到 Cloudflare Pages，见 `STORE-SUBMISSION.md`。

## 签名后刷新本目录

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\build-signed.ps1 `
  -PfxPath C:\certs\prompt-atelier.pfx `
  -PfxPassword "********"

powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\refresh-outgoing.ps1
```

`refresh-outgoing.ps1` 会重新硬链接已签名的安装包、复制新哈希，并检查 Authenticode 是否为 Valid。
