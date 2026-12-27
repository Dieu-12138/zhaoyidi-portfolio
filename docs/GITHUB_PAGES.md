# GitHub Pages 静态版使用说明

公开站使用免费的 GitHub Pages；**内容编辑后台只在本机运行**，不再需要 Render、国际信用卡或云服务器。

- 公开地址（启用后）：`https://dieu-12138.github.io/zhaoyidi-portfolio/`
- 本机后台：`http://127.0.0.1:4321/admin`
- 静态产物目录：`dist-pages/`（由仓库跟踪，GitHub Actions 只部署这个目录）
- 自动部署工作流：`.github/workflows/pages.yml`

> 静态访客只能读到生成时的内容。后台的保存、预览、发布只作用于本机；要更新公网需要再导出并 push。GitHub 上不存在 `/admin`、`/api` 或任何后台数据。

## 一、第一次上线（只需做一次）

### 1. 把本机新增的静态导出配置推到 GitHub

在 PowerShell 中：

```powershell
cd "C:\Users\86159\Desktop\简历\zhaoyidi-portfolio"
git push
```

这次推送包含 `dist-pages/` 初始静态站、导出脚本和 GitHub Actions 工作流。

### 2. 在 GitHub 打开 Pages

1. 打开 `https://github.com/Dieu-12138/zhaoyidi-portfolio`
2. 点仓库顶部的 **Settings**
3. 左侧点 **Pages**
4. 在 **Build and deployment → Source** 选择 **GitHub Actions**，保存
5. 打开仓库顶部的 **Actions**，等待 **Deploy static portfolio to GitHub Pages** 变为绿色

如果第一次 workflow 在开启 Pages 之前已经失败，在 Actions 里点 **Re-run jobs** 即可。

部署成功后的页面：

```text
https://dieu-12138.github.io/zhaoyidi-portfolio/
```

GitHub Pages 自动提供 HTTPS。第一次发布可能需要几分钟，DNS 生效后再打开。

## 二、以后修改内容：本机后台 → 导出 → push

1. 确保本机服务在运行：

```powershell
cd "C:\Users\86159\Desktop\简历\zhaoyidi-portfolio"
npm run start
```

如果已经在运行，就直接打开 <http://127.0.0.1:4321/admin>；若没运行，保持这个 PowerShell 窗口开着即可。

2. 登录后台修改内容，例如换文案、上传封面/图组/视频、替换简历。流程仍是：

```text
编辑 → 保存草稿 → 预览草稿 → 发布站点（本机）
```

「发布站点」只更新本机动态站（127.0.0.1）；此时 GitHub Pages 还是旧内容。

3. 关掉运行 `npm run start` 的窗口（或按 `Ctrl+C`），再执行一条命令：

```powershell
cd "C:\Users\86159\Desktop\简历\zhaoyidi-portfolio"
npm run pages:publish
```

它会自动：

- 读取本机已经发布的快照，重新导出 `dist-pages/`
- 只把 `dist-pages/` 的变化提交到 Git
- push 到 GitHub，触发 Actions 重新部署

约 1–2 分钟后刷新公网页面即可。不要先手动改 `dist-pages` 里的 HTML，下次导出会覆盖它。

### 想先预览导出结果

```powershell
npm run pages:export
npm run pages:preview
```

打开 <http://127.0.0.1:4173/zhaoyidi-portfolio/>。这个本地地址模拟 GitHub Pages 的子路径，建议用它确认样式、图片、筛选和简历下载都正常，再运行 `npm run pages:publish`（同一步会重新导出）。

也可以运行自动验收（需先开着 `pages:preview`）：

```powershell
npm run qa:pages
```

## 三、静态导出包含什么

每次 `pages:export` 会先启动一次临时本机服务（不影响你开着的 4321 后台），只抓取**已发布快照**：

- `/`、`/ai/`、`/work/`、5 个已发布项目详情、`/account/`（个人账号运营成果）、`/experience/`、`/experience/product/`（实习产品图片）、`/about/`、`/resume/`
- `robots.txt`、`sitemap.xml`、`404.html`、`.nojekyll`
- 页面实际引用的 CSS、字体、氛围图、项目图片/图组/海报/视频
- 三份当前公开简历 → `resumes/resume-ai.pdf`、`resume-media.pdf`、`resume-teaching.pdf`

**不会包含：**

- `/admin`、`/api` 或任何后台登录入口
- `data/`、`.env`、管理员密码、草稿、草稿预览
- 未被公开页面引用的媒体

静态页内部链接会被改写到 `/zhaoyidi-portfolio/` 子路径；`canonical`、`sitemap` 指向 `https://dieu-12138.github.io/zhaoyidi-portfolio/…`。

## 四、常用命令

| 命令 | 作用 |
|---|---|
| `npm run start` | 本机后台/动态站 `http://127.0.0.1:4321` |
| `npm run pages:export` | 导出 `dist-pages/`，不改 Git 也不 push |
| `npm run pages:preview` | 本地预览静态站 `/zhaoyidi-portfolio/` 子路径 |
| `npm run qa:pages` | 用 Edge 验收静态导出（页面、资源、筛选、目录、PDF、canonical） |
| `npm run pages:publish` | 导出 → 只提交 `dist-pages/` → push → GitHub Actions 部署 |

如果改了代码（`src/`、依赖等），先执行一次 `npm run build` 再 `npm run pages:export`；只改后台内容/上传媒体不需要 build。

## 五、限制与注意

- GitHub Pages 只能托管静态文件，**不能在线编辑、不能在线保存**。在线后台只在 `127.0.0.1:4321`，供你自己使用。
- 每次更新都由你的电脑 push；别人/手机无法登录后台编辑。其它设备只能看公开站。
- 静态站没有搜索框；作品筛选、项目目录、灯箱、移动菜单由浏览器 JS 在静态页上运行。
- 如果上传了视频，视频也会进入 `dist-pages/` 并占用 Git 仓库空间。GitHub 单文件上限 100MB；GitHub Pages 推荐站点总体积不超过 1GB，每月流量有软限制。少量、压缩后的作品视频可以，长期大量高清视频不建议放 GitHub Pages。
- `dist-pages/` 在 Git 仓库内，所以每次内容更新都会增加一个提交；这是预期行为。
- 如果以后把仓库改名（例如改成 `Dieu-12138.github.io`）或绑定自定义域名，导出地址也要改。在运行 `npm run pages:export` 前设置：

```powershell
$env:PAGES_SITE_URL = "https://你的新地址"
```

不设置时默认就是 `https://dieu-12138.github.io/zhaoyidi-portfolio`。`pages:preview` 和 `qa:pages` 同样读取这个变量。

## 六、排错

| 现象 | 处理 |
|---|---|
| Actions 没有运行 | 确认 Pages 的 Source 选了 GitHub Actions；在 Actions 选 workflow 看日志 |
| Actions 红色失败 | 点开日志，确认 `dist-pages` 存在；重新 push 或 Re-run |
| 打开页面 404 | 到 Settings → Pages 看有没有显示 "Your site is live at…"；等待动作完成 |
| 页面没有样式 | 确认导出脚本自检通过；不要直接改 `dist-pages`；重新 `npm run pages:export` |
| 改了后台但公网没变 | 本机是否点了“发布站点”？之后是否运行了 `npm run pages:publish`？Actions 是否完成？ |
| 后台打不开 | 在本机运行 `npm run start`；只有本机 127.0.0.1:4321 的后台，GitHub Pages 上访问 `/admin` 会是 404 |
