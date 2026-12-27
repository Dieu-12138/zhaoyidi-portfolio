# 部署说明

## 1. 当前的实际状态

| 方式 | 状态 | 地址 / 说明 |
|---|---|---|
| 本机正式服务 | 已启动 | `http://127.0.0.1:4321/` |
| 临时公网预览 | 本次会话中已启动并通过真实浏览器验证 | <https://zfygq6-ip-39-144-103-121.tunnelmole.net/> |
| 永久公网托管 | **尚未创建**：当前环境没有 Render / Cloudflare / Vercel / Railway / GitHub 账号或 API Token | 用下文的 Render Blueprint 或 Docker 部署 |

临时公网预览由 Tunnelmole 免费隧道把本机 `4322` 端口反向代理到公网，普通浏览器无需警告页/密码即可打开；已验证首页、方向页、项目页、简历下载。它依赖本次会话中的隧道进程和本机持续在线，**不是永久托管，进程停止或链接失效后需要重新建立**。不要把临时链接印在正式简历/名片上；正式投递请用 Render 分配的 `https://….onrender.com` 或自己的域名。若当前链接打不开，以本机 `/admin` 或 Render 部署为准。

## 2. 推荐的永久托管：Render Web Service + 持久磁盘

项目根已包含 `Dockerfile` 与 `render.yaml`。

### 为什么是 Render

- 这是一个带 `/admin`、文件上传、Node API 的动态站点；纯静态平台不能直接承载。
- `render.yaml` 声明了 Docker Web Service 与 1GB 持久磁盘（挂载到 `/data`），一次创建 HTTPS 公网地址，重启/重新部署后内容仍在。
- **持久磁盘属于 Render 付费实例能力**（`plan: starter`，以 Render 页面实际计费为准）；Render 免费实例没有持久磁盘，上传内容会在重建后丢失，不建议把免费实例用于正式内容。
- 平台会自动生成 `ADMIN_PASSWORD`、`SESSION_SECRET`；第一次启动由入口脚本自动执行种子初始化，之后持久卷里保留后台修改。

### 操作步骤

1. 登录/注册你的 Render 账号（这一步需要你的账号，无法由本地脚本代做）。
2. 把这个项目目录放进一个私有或公开 Git 仓库（**不要提交** `.env`、`data/`、`docs/LOCAL_ADMIN_CREDENTIALS.md`；`.gitignore` 已覆盖）。也可以把项目打包上传到支持 Git 的仓库。
3. Render 控制台 → **New** → **Blueprint** → 选择该仓库；Render 会读取 `render.yaml`。
4. 确认页面显示的 `plan: starter`、1GB 磁盘、环境变量等配置，点击 **Apply / Deploy**。首次构建是 Docker 构建 + 自动初始化持久卷，通常需要几分钟；可在 **Logs** 查看进度。首次部署完成后 Render 会给出 `https://<service>.onrender.com`。
5. 部署完成打开根地址，确认页面正常；打开 `/admin`，用户名 `admin`，密码在 Render 服务 **Environment** 页的 `ADMIN_PASSWORD`（由 `generateValue` 自动生成）。登录后在「设置与说明」里改成自己的强密码。
6. 在 Render 的 Environment 里查看 `ADMIN_PASSWORD` 和 `SESSION_SECRET` 并妥善保存；不要把截图发到公开渠道。改动 `SESSION_SECRET` 或密码后旧登录会话失效。
7. 应用会在未设置 `SITE_URL` 时自动使用请求来源生成 canonical、Open Graph 与 sitemap，所以 Blueprint 默认不要求填域名。若你绑定了自定义域名并希望固定 canonical，可在 Render **Environment** 手动添加 `SITE_URL=https://你的域名` 并保存；然后检查 `/robots.txt` 的 `Sitemap:` 与页面 `<link rel="canonical">`。

### Render 环境变量

`render.yaml` 已声明：

| Key | 值 / 方式 |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `PORT` | `4321` |
| `DATA_DIR` | `/data` |
| `ADMIN_USERNAME` | `admin` |
| `ADMIN_PASSWORD` | Render `generateValue: true`（在控制台查看） |
| `SESSION_SECRET` | Render `generateValue: true` |
| `SITE_URL` | Blueprint 默认不设置；自动使用请求来源。绑定自定义域名后可选添加固定值 |
| `MAX_IMAGE_MB` / `MAX_VIDEO_MB` / `MAX_PDF_MB` | `20` / `100` / `10` |

### 持久卷与备份

- 卷挂载点：`/data`；包含 `drafts/`、`published/`、`media/`、`originals/`、`jobs.json`、`auth.json`。
- Render 的磁盘快照/备份取决于你的实例方案，创建服务后在 Render 页面确认；不要假设免费实例会自动备份。重要内容可在后台下载后另行留档，或在 Docker/VPS 环境按目录备份。
- 清空卷会让下次启动重新执行 `scripts/seed.mjs`（草稿重置为初始演示内容，且管理员密码来自环境）。不要随意 detach/delete 磁盘。

## 3. 自托管（VPS / 本机 Docker Compose）

项目根包含 `docker-compose.yml`、`Dockerfile`、`.dockerignore`。安装 Docker 后：

```bash
cd zhaoyidi-portfolio
cp .env.example .env       # 修改 ADMIN_PASSWORD、SESSION_SECRET、SITE_URL 等
docker compose up -d --build
docker compose logs -f portfolio
```

- Compose 只把应用绑定到 `127.0.0.1:4321`，**不要**在安全组直接向公网暴露 4321 后台。正式上线需要域名 + Caddy/Nginx/Cloudflare 代理自动签发 HTTPS，把 `.env` 的 `SITE_URL` 改为 `https://你的域名`；云厂商安全组只需暴露 443 和 80（以及部署/维护需要的 22）。完整、适合国内支付宝/微信付款的云服务器路线见 [国内云服务器部署说明](DOMESTIC_VPS.md)。
- 数据在命名卷 `portfolio_data` 的 `/data`；首次启动没有 `drafts/store.json` 时会自动 seed。备份/迁移使用 `docker run --rm -v zhaoyidi-portfolio_portfolio_data:/data -v "$PWD":/backup alpine tar czf /backup/portfolio-data.tgz -C /data .`（卷名前缀按 `docker volume ls` 实际名称调整）。
- Compose 会读取 `.env`，但环境块覆盖 `HOST`、`PORT`、`DATA_DIR`；`SITE_URL` 建议写正式 HTTPS 地址。
- 本机直接运行（不走 Docker）见根 [README](../README.md#快速开始本机-windows--macos--linux)。

## 4. 为什么不建议直接选纯静态/Serverless 平台

- 需求包含后台保存、上传原图/视频、替换、回收站、草稿预览和发布快照；这些需要可写磁盘和长驻 Node 进程。Netlify/Vercel 静态站点、GitHub Pages、Cloudflare Pages 纯静态都无法直接承载当前后台。
- 若强行用 Vercel/Netlify Functions，本地文件系统临时/只读，必须把存储改造成对象存储（S3/R2）与数据库；这不是当前实现，不应直接照此部署。
- 后续如果需要免费静态公开站，可以另做“发布时导出静态 + 独立后台”的改造；当前选择单服务 SSR 是为了先让完整后台与公网可打开跑通。

## 5. 上线前检查

- [ ] `.env` 的 `ADMIN_PASSWORD` 已更换（不要沿用初始密码），`SESSION_SECRET` 至少 32 位随机值；
- [ ] `SITE_URL` 是实际的 https 地址；`/robots.txt` 和 sitemap 指向新域名；
- [ ] 使用 `npm test`、`npm run build`、`npm run smoke` 在部署前检查；
- [ ] 打开首页、`/ai/`、作品详情、`/resume/`、三份 PDF 下载和 `/admin/login`；
- [ ] 在无痕窗口确认未登录访问 `/admin` 会重定向、预览参数看不到草稿；
- [ ] 上传一张图片/一份 PDF 测试持久卷在重启后仍保留（仅在测试环境做，测试后清理）；
- [ ] 备份持久卷与 `.env`，不要把 `.env`、`data/` 或后台密码放进 Git/公开页面；
- [ ] 上传真实的项目封面、图组、视频（当前有意留空），并填写 alt/caption；不要把站点氛围图当项目封面；
- [ ] 视频上传前自检编码，确认能在手机/目标浏览器播放；服务端不转码。

## 6. 本次会话的验证记录

- 公网临时链接：通过 Node `fetch` 与真实 Edge 验证；页面 `/`、`/ai/`、项目详情、`/resume/`、`/robots.txt`、`/sitemap.xml`、`/admin/login` 均为 200，canonical 指向该临时地址；浏览器内简历下载路由返回 232,872 字节 PDF；页面无资源失败。外部 `web_fetch` 也抓到了首页正文。
- 该链接是临时预览，**不等于完成了 Render 永久部署**；Render 部署需要在你的账号里执行上面的步骤。
