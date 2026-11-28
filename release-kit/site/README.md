# 官网上传说明

`site/` 是纯静态站点，无构建步骤、无外部依赖。当前已部署到 Cloudflare Pages：

```text
https://prompt-atelier-1jg.pages.dev/
https://prompt-atelier-1jg.pages.dev/privacy
https://prompt-atelier-1jg.pages.dev/support
```

Cloudflare Pages 单文件上限 25 MiB，106 MB 安装包不放在 Pages；`site-deploy/downloads/` 只放下载说明与 SHA256，安装包通过商店或邮件提供。

页面：

| 页面 | 用途 | 商店表单字段 |
| --- | --- | --- |
| `index.html` | 产品介绍与下载 | 官网/支持 URL |
| `privacy.html` | 隐私政策 | Privacy policy URL |
| `terms.html` | 服务条款 | 许可/条款 |
| `support.html` | 支持与 FAQ | Support URL |
| `downloads/` | 安装包与 SHA256 | 安装器下载 |

## 部署

1. 选择一个 HTTPS 静态托管：Cloudflare Pages、Netlify、Vercel、对象存储 + CDN、自有 Nginx。
2. 上传整个 `site/` 目录。首页图片已复制到 `site/assets/`，不依赖目录外文件。
3. 确认以下 URL 可访问：
   - `https://你的域名/privacy.html`
   - `https://你的域名/support.html`
   - `https://你的域名/downloads/`（安装包托管说明）
4. 把隐私 URL 填入 Microsoft Store / 国内商店表单。
5. 安装包替换后更新 `downloads/SHA256SUMS-1.2.1.txt`，并在页面标注新版本；Pages 不托管 106 MB 安装包。

## 自包含

首页使用的图标与截图已复制到 `site/assets/`，四个页面都只引用站点内文件；上传整个 `site/` 即可。`downloads/` 中是安装包与校验文件。

## 缓存

静态托管默认缓存 HTML 可能导致旧版本残留。建议：

```text
Cache-Control: public, max-age=300
```

安装包可长缓存，但文件名带版本号，升级时换名。

## 安全头（可选）

```text
Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'none'; object-src 'none'; base-uri 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

页面没有 JavaScript，`script-src 'none'` 可用。

## 外部事项

- 域名、HTTPS 证书、托管账号由发行主体提供。
- 不要把本地 `file://` 路径写进商店表单。
- 当前安装包未签名，下载页保留提示；签名后替换文件并更新哈希。
