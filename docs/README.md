# docs/ — GitHub Pages 落地页

本目录是 Inkora 的静态介绍页，通过 GitHub Pages 发布到：

https://dzs-embedded.github.io/inkora/

## 一次性配置步骤

1. **开启 GitHub Pages**
   仓库页面 → Settings → Pages → Build and deployment：
   - Source 选择 `Deploy from a branch`
   - Branch 选择 `main`，目录选择 `/docs` → Save
   约 1 分钟后访问 https://dzs-embedded.github.io/inkora/ 确认可打开。

2. **在 Google Search Console 验证站点并提交**
   - 打开 [Google Search Console](https://search.google.com/search-console/)，添加「网址前缀」资源：`https://dzs-embedded.github.io/inkora/`
   - 验证方式选「HTML 标记」：把 Google 给的 `<meta name="google-site-verification" content="...">` 贴到 `docs/index.html` 的 `<head>` 中（已留有注释占位），提交并推送；或选「HTML 文件」，把下载的验证文件放到本目录后推送
   - 验证通过后：左侧「站点地图」→ 输入 `sitemap.xml` → 提交
   - 「网址检查」→ 输入 `https://dzs-embedded.github.io/inkora/` → 请求编入索引

3. **提高仓库本身被搜到的概率**
   仓库页面右侧 About → 编辑，填写：
   - Description：`Inkora — a WYSIWYG Markdown editor for macOS built with TipTap, ProseMirror and Swift/WKWebView (a lightweight Typora alternative).`
   - Website：`https://dzs-embedded.github.io/inkora/`
   - Topics：`markdown-editor` `macos` `markdown` `wysiwyg` `tiptap` `prosemirror` `swift` `webkit` `desktop-app` `typora-alternative` `rich-text-editor` `react`
