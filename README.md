# 赵一迪 · 个人作品网站

面向校招/实习投递的个人作品档案：AI 方向作品已完整上线，新媒体运营与初高中数学教育方向先提供入口卡、简历与教学经历，完整作品首页留待下一阶段补充。

- 技术栈：Astro 5（Node SSR）+ React 管理后台 island + TypeScript + sharp；公开站可导出为 GitHub Pages 纯静态
- 公开页面：`/`、`/ai/`、`/work/`（5 个 AI 项目详情）、`/account/`（个人账号运营成果）、`/experience/`、`/experience/product/`（实习产品图片）、`/about/`、`/resume/`
- 管理后台：`/admin`（需登录）；发布采用「草稿 → 预览 → 发布快照」隔离
- 公开联系方式只显示邮箱 `yd_zhao0916@163.com`；手机号和微信不进入页面、初始数据或公开简历

## 现在就能打开

| 用途 | 地址 |
|---|---|
| 本地正式入口 | <http://127.0.0.1:4321/> |
| 本地后台 | <http://127.0.0.1:4321/admin> |
| GitHub Pages 公开站（首次推送并在仓库启用 Pages 后） | <https://dieu-12138.github.io/zhaoyidi-portfolio/> |

> **已选方案：GitHub Pages 静态公开站 + 本机后台。** 公开站免费、稳定、别人可直接打开；`/admin` 只在本机 127.0.0.1 运行，GitHub Pages 上不存在后台/API/草稿数据。以后修改内容：本机后台发布 → `npm run pages:publish` 一条命令导出并 push，具体见 [GitHub Pages 使用说明](docs/GITHUB_PAGES.md)。本地初始密码在 `.env` 或 [本地管理员凭据](docs/LOCAL_ADMIN_CREDENTIALS.md)（仅本机，已 Git 忽略）。

GitHub Pages 需要你完成两个一次性动作：把本机提交 `git push` 到 GitHub，然后在仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。仓库已包含初始静态产物、导出脚本和自动部署工作流。

![首页桌面端](docs/screenshots/home-desktop.png)

<sub>首页（1440 宽）；另有 [项目详情](docs/screenshots/project-boss-desktop.png)、[手机首页](docs/screenshots/home-mobile.png)、[后台项目列表](docs/screenshots/admin-projects-desktop.png) 的实际截图。</sub>

## 第一阶段范围

- **AI 应用开发**：已完整实现 5 个项目详情，结果数字全部通过指标登记表引用。
  - DSH 校招自动批投插件（旗舰）
  - 明穴智疗——AR 中医穴位交互系统
  - FitETF 交易量化模型开发项目（个人贡献仅数据工程）
  - 「Hello Kitty 易混词库」学习工具
  - 桌面边缘泛光状态灯
- **内容/新媒体**：首页方向入口卡 + 简历 + 实习经历已上线；没有 `/media/` 假作品页。
- **教育/教培**：首页方向入口卡 + 简历 + 教学经历已上线；没有 `/teaching/` 假作品页。
- 首页两张氛围图片来自用户提供的素材，仅作装饰，不充当项目封面。
- **项目封面、图组、视频尚未填充**：由管理员在 `/admin` 上传，初始只含三份公开版简历 PDF。空封面/图组/视频的页面排版已实现空状态隐藏。

## 快速开始（本机 Windows / macOS / Linux）

需要 Node.js 22 或 24（已在 Node 24 验证）与 npm。

```powershell
cd C:\Users\86159\Desktop\简历\zhaoyidi-portfolio
npm install
# 已有 .env 时跳过；否则复制 .env.example 为 .env 并改掉管理员密码、SESSION_SECRET
npm run seed        # 仅当 data/drafts/store.json 不存在时初始化，不会覆盖已有数据
npm run build
npm run start
```

- 打开 <http://127.0.0.1:4321/>。
- 后台 <http://127.0.0.1:4321/admin>，用户名 `admin`，初始密码查看项目根的 `.env` 或 [本地管理员凭据](docs/LOCAL_ADMIN_CREDENTIALS.md)。
- 当前工作区已经构建并运行在 4321 端口，可直接访问。
- `npm run seed -- --force` 会**清空并重建**草稿、发布快照和媒体目录，日常不要执行；如需彻底重置演示数据，先备份 `data/`。

### 常用命令

| 命令 | 作用 |
|---|---|
| `npm run dev` | 开发模式（127.0.0.1:4321）；同源校验按 Host/Origin 精确比对 |
| `npm run build` | 生产构建，输出 `dist/server/entry.mjs` |
| `npm run start` | 启动生产服务（读取 `.env`） |
| `npm run seed` | 首次初始化；已有草稿时直接退出 |
| `npm test` | 数据校验、数字口径、富文本清洗等 8 项单元测试 |
| `npm run smoke` | 对运行中站点做只读 HTTP 冒烟 |
| `npm run qa:public` | 真实 Edge 的只读公开站验收（需安装 Edge，并先启动站点） |
| `npm run pages:export` | 把已发布内容导出为 GitHub Pages 静态站到 `dist-pages/` |
| `npm run pages:preview` | 在 <http://127.0.0.1:4173/zhaoyidi-portfolio/> 预览静态导出 |
| `npm run qa:pages` | 真实 Edge 验收静态导出版本（子路径、资源、筛选、PDF、canonical） |
| `npm run pages:publish` | 导出 → 只提交 `dist-pages/` → push，GitHub Actions 自动部署 |
| `npm run set-password` | 交互式修改后台密码；`npm run reset-password` 可重置 |
| `npm run docs:metrics` | 从草稿数据重新生成 `docs/METRIC_MAP.md` |

## 环境变量

项目根 `.env` 由 `dotenv` 读取；**`.env`、`data/`、`docs/LOCAL_ADMIN_CREDENTIALS.md` 已加入 `.gitignore`**。

| 变量 | 默认 / 示例 | 说明 |
|---|---|---|
| `SITE_URL` | `http://localhost:4321` | 本机动态站 canonical、sitemap 的地址；GitHub Pages 导出使用 `PAGES_SITE_URL` |
| `DATA_DIR` | `./data` | 草稿、发布快照、媒体、原始上传、任务、管理员哈希的根目录；Docker/Render 用 `/data` |
| `HOST` | `127.0.0.1` | 本地监听地址；容器内为 `0.0.0.0` |
| `PORT` | `4321` | 服务端口 |
| `ADMIN_USERNAME` | `admin` | 初始化登录用户名（已有 `data/auth.json` 时以已存哈希为准） |
| `ADMIN_PASSWORD` | 本机强密码 | 只在首次初始化时写入 `scrypt` 哈希；之后在后台「修改密码」 |
| `SESSION_SECRET` | ≥32 位随机串 | 会话 Cookie 签名密钥；生产必须设置，泄露后要同时改密并重启 |
| `MAX_IMAGE_MB` | `20` | 单张图片上限；超过返回 413/422 并记失败任务 |
| `MAX_VIDEO_MB` | `100` | 单个视频上传上限；目前支持 MP4/WebM，不自动转码 |
| `MAX_PDF_MB` | `10` | 单份简历 PDF 上限；只接受 PDF |

## 数据与存储

```
data/
├── drafts/store.json                 草稿（后台编辑/预览读这里）
├── published/current.json            已发布快照（公开站点只读这里）
├── published/releases/*.json         每次发布的不可变旧快照（可手工回滚）
├── media/images|videos|resumes/      公开衍生文件（图片经 sharp 去 EXIF/转 AVIF+WebP）
├── originals/                        原始上传，仅后台鉴权后可读
├── auth.json                         admin + 密码 scrypt 哈希（不进 Git）
└── jobs.json                         上传任务成功/失败记录
```

- 公开页不会读取草稿；保存草稿不刷新公开页。点击「发布站点」后，`current.json` 先写 release 再原子替换引用，新请求读取新快照。
- 预览模式仅管理员 Cookie 可进入：`/work/<slug>/?preview=1`。
- 图片上传会生成多宽 AVIF/WebP（保留宽高比），不保留 EXIF；原始文件不对公开开放。
- 删除仍被项目/首页/经历引用的媒体会返回 409 并列出引用位置；替换媒体保留 ID、alt/caption、排序与引用。
- 视频不会在详情页初始加载，点击封面后才挂载 `<video>`；`.mp4/.webm` 是否有浏览器可用编码取决于上传文件本身。
- 备份只需完整复制 `data/` 目录；恢复前先停服务。不要把 `data/`、`.env` 提交到 Git 或发送给访客。

## 双模式：本机 SSR 后台 + GitHub Pages 静态公开站

本机保留 **Astro Node 服务端渲染 + 发布快照**，所以编辑、上传、预览、发布仍是完整在线的本机后台；公开站再由 `scripts/export-pages.mjs` 导出：

- 公开页每次按 `data/published/current.json` 渲染；未发布草稿零影响；
- 预览和后台可直接读取草稿，上传、替换、排序、发布都在同一个部署内闭环；
- `npm run pages:export` 只读取本机已发布快照，导出到 `dist-pages/`：公开 HTML、CSS、字体、图片、视频、三份 PDF、sitemap/robots/404，并把根路径改写到 `/zhaoyidi-portfolio/` 子路径；
- GitHub Pages 只部署 `dist-pages/`，不包含后台、草稿、API 或隐私文件；**代价是公网更新需要你本机 push 一次**；
- 仍保留 Render/Docker/VPS 作为需要完整在线后台时的备选（见 [部署说明](docs/DEPLOYMENT.md)）；当前已选不花钱的 GitHub Pages 路线（见 [GitHub Pages 使用说明](docs/GITHUB_PAGES.md)）。

## 目录概览

```
src/pages/             公开页面、后台页面、API、简历下载、robots/sitemap
src/components/        公开页面组件
src/admin/             React 管理后台（项目/区块/媒体/数据口径/设置）
src/lib/               store、auth、validate、sanitize、media、usage、jobs 等
src/middleware.ts      管理员会话、写接口同源校验、后台 noindex
src/styles/            公共视觉样式
public/atmosphere/     用户提供的首页氛围素材（非项目封面）
scripts/               种子、改密码、指标映射、GitHub Pages 导出/预览/发布
.github/workflows/     GitHub Actions → GitHub Pages 自动部署
dist-pages/            已生成的 GitHub Pages 静态产物（Git 跟踪，勿手改）
seed-assets/resumes/   三份已脱敏公开版 PDF 的初始素材
tests/                 basic.test / smoke / public-qa / pages-qa（只读验收）
docs/                  后台说明、验收清单、数字映射、部署说明
```

## 文档

- [后台使用说明（含空状态、隐藏字段、存储、上传失败）](docs/ADMIN_GUIDE.md)
- [验收清单与已通过结果](docs/ACCEPTANCE.md)
- [展示数字 ← 数据源字段映射](docs/METRIC_MAP.md)
- [部署说明（Docker / Render / 临时预览）](docs/DEPLOYMENT.md)
- [GitHub Pages 静态版使用说明（当前方案）](docs/GITHUB_PAGES.md)
- [不用国际信用卡的替代路线：国内云服务器 + Docker + Caddy](docs/DOMESTIC_VPS.md)
- [本地管理员凭据（仅本机）](docs/LOCAL_ADMIN_CREDENTIALS.md)

## 已知边界

- 公开版 PDF 已移除手机号文本、保留邮箱；初始数据与公开 HTML 均不含手机号。
- 项目图片、图组、视频由管理员后续上传；当前没有项目封面/视频是**有意留空**，不是加载失败。
- 视频只校验格式、大小、落盘与浏览器可读，不在服务端转码；如需统一 MP4，上传前自行转码。
- 未做 IE 兼容、未做真实手机 Safari/Firefox 真机测试；已在 Edge 桌面与 390/360 等移动视口完成布局和交互验收。
- 不存在正文编辑器中的任意 HTML/JS：富文本经白名单清洗；链接受协议白名单限制。
- 没有自动云备份、定时发布、版本 diff、多人同时编辑锁；后台单管理员使用。
- GitHub Pages 静态站的每次内容更新需要本机后台点击发布后运行 `npm run pages:publish`；GitHub Pages 本身不运行后台。大量视频会让 Git 仓库持续变大，受 GitHub 单文件 100MB、Pages 推荐总体积 1GB 的限制。
- 本机没有 Docker，`Dockerfile` / `docker-compose.yml` / `render.yaml` 已编写但本次未实跑容器构建；Render 永久部署尚未创建（缺账号授权），已实际验证的是本机服务、构建产物和临时公网隧道。
