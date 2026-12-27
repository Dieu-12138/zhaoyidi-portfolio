# 验收清单与结果

验收日期：2026-12-27。环境：Windows、Node 24.22.3、Astro 5.18.2、真实 Microsoft Edge（Playwright Core 无头驱动）；移动端为 360/390/768 宽视口仿真，不是真机。

## 一页验收表

| 项目 | 结果 | 证据 / 说明 |
|---|---|---|
| 构建 | 通过 | `npm run build` 完成；`tsc --noEmit` 通过 |
| 单元测试 | 10/10 通过 | `npm test`：种子发布校验、5 个 AI 项目、指标引用、账号运营指标引用、经历页单主图与产品详情图媒体登记、核心数字口径、无手机号、富文本清洗、重复 slug、缺图组 alt/caption |
| 只读 HTTP 冒烟 | 通过 | `npm run smoke`；见 `docs/qa/` 与附录 |
| 公开页响应式 | 通过 | 12 个路由 × 5 个宽度（360/390/768/1024/1440）共 60 次：无横向溢出、单 h1、图片 alt 完整、无手机号 |
| 移动菜单 | 通过 | 打开、Esc 关闭、焦点回到菜单按钮 |
| 作品筛选 | 通过 | 点击筛选、`?field=data` URL 状态、刷新保留、恢复全部 5 项 |
| 项目目录 | 通过 | 目录跳转、滚动高亮；无证据区块不生成死锚点 |
| 内部链接 | 通过 | 公开页 19 个唯一站内地址全部 200（不含 mailto 与受保护后台地址） |
| 404 / robots / sitemap / noindex | 通过 | 未知项目 404；robots 禁止 `/admin`、`/api`；sitemap 不含后台；后台/login 带 `X-Robots-Tag: noindex, nofollow` |
| 未登录保护 | 通过 | `/admin` 302→登录；`/api/admin/draft` 401；未登录带 `?preview=1` 只读公开快照 |
| 三份 PDF 公开下载 | 通过 | 三份均 200、为 `%PDF-`；PDF 文本层均含邮箱、不含手机号，元数据标题为「赵一迪｜公开版简历」 |
| 后台登录/保存/发布会话 | 通过 | 真实浏览器完整端到端；日志见 [e2e-admin.log](qa/e2e-admin.log) |
| 新项目草稿/回收站 | 通过 | 新建→保存→刷新仍在；回收站可恢复；公开作品页不出现草稿 |
| 草稿/发布隔离 | 通过 | 保存草稿公开页不变；发布后公开页更新并跨刷新保留 |
| 图片上传/衍生 | 通过 | 多文件 JPEG 上传；生成 3 档 AVIF + WebP；尺寸/字节/状态写入草稿；刷新后仍在 |
| 上传失败 | 通过 | 非图片改名 `.jpg` 返回 422、任务记录为失败并展示，不写入媒体库，刷新后仍可追踪 |
| 未引用素材删除 | 通过 | 删除素材从媒体库移除并清理文件 |
| 图片绑定封面/图组/发布 | 通过 | 选择上传素材→保存→发布；公开详情页输出图片并 200 |
| 灯箱键盘 | 通过 | 点击打开、计数 01/02→02/02、Esc 关闭、焦点回到触发图 |
| 图片替换 | 通过 | 同一素材 ID、版本 +1、默认 alt/caption 保留、项目/首页引用不断，发布后公开页使用新版本 |
| 引用保护 | 通过 | 被引用素材删除返回 409；素材卡片内显示引用位置，不丢失原图 |
| 视频 | 通过 | 上传本地测试 WebM→绑定项目→发布；点击前页面无 `<video>`；点击后 `readyState=4`、`error=0`、src 指向 `/media/videos/…` |
| 简历替换 | 通过 | 上传公开版 PDF 替换 AI 简历→保存→发布；下载路由更新为新文件；版本与内容正常（测试后已恢复初始数据） |
| 简历缺失空状态 | 通过 | 移除 AI 简历并发布：`/resume/` 显示「待上传」、下载按钮为 2 个；头部按钮改 `/resume/#ai` 且无无效 download（测试后已恢复） |
| 公开临时预览 | 通过 | Tunnelmole：普通 Edge 无警告页打开首页，canonical 正确，无资源失败；浏览器 fetch 简历下载返回 232,872 字节 PDF；`web_fetch` 外部抓取首页成功 |
| 内容归零 | 通过 | 端到端测试后从验收前备份恢复：5 个项目、3 份简历、3 个 PDF 媒体；`media/images`、`media/videos` 为空，无测试图/测试视频进入公开内容 |
| GitHub Pages 静态导出（本机子路径仿真） | 通过 | 13 个公开路由 × 6 档宽度共 78 次：200、无溢出、单 h1、canonical 指向 GitHub Pages、图片已加载；移动菜单；筛选刷新保留；目录高亮；账号运营页三账号数据；产品详情页四张图按 01→04 展示；16 个站内链接 200；三份 PDF 正确；无 admin/API；见 [pages-qa.log](qa/pages-qa.log) |

> E2E 日志末尾的 422、409 是**故意测试失败上传和删除被引用素材**产生的预期响应；不是未处理错误。测试脚本随后恢复数据、重启服务。

## 1. 公开页布局 / 无障碍基线

- 首页桌面与 390 手机宽度：视觉检查通过；首屏 H1 单一、正文可读、无横向滚动；手机端标题为自然换行。
- 所有公开路由在 5 档宽度均无横向溢出；所有 `<img>` 都有 `alt` 属性（纯装饰图允许空 alt）。
- 页头/页脚/卡片/简历按钮的 HTTP 目标均可达。
- 内容在服务端 HTML 中，不依赖客户端 JS 才能阅读；菜单、筛选、灯箱、目录高亮是增强脚本。
- 交互控件均有可见焦点样式（全局 `:focus-visible`），外链带 `noopener noreferrer`，跳过主内容链接存在。
- 未做完整 WCAG 自动审计/屏幕阅读器实测；上线前如需无障碍声明，建议再做 axe + NVDA/VoiceOver 人工抽检。

## 2. 后台端到端（真实浏览器）验收步骤

1. 登录后台，确认壳与导航正常。
2. 打开「桌面边缘泛光状态灯」，修改一句话：保存草稿→公开页不变；发布→公开页出现；刷新仍保留。
3. 新建「验收草稿项目」，保存并刷新后仍在；删除到回收站并保存。
4. 媒体库同时上传两张测试图，确认 200、草稿记录、衍生 AVIF/WebP、刷新留存。
5. 上传一个内容为文本的假 `.jpg`：返回 422、顶部显示上传失败、任务中有失败项、媒体库不新增；刷新后失败任务仍在。
6. 上传第三张图并从媒体库删除未引用素材（确认对话框→成功）。
7. 给第五项目选择封面、添加两张图组图并填写 alt/caption；保存并发布后公开详情出现图片，图片地址 200。
8. 点击图组打开灯箱，右箭头切到 `02 / 02`，Esc 关闭，焦点返回原图链接。
9. 媒体库给已引用图填默认 alt/caption→保存→替换图片；素材 ID、版本、默认值、引用关系验证通过；发布后公开页使用新版本。
10. 尝试删除被引用图：409，素材仍在，卡片内显示引用位置。
11. 上传本地 ffmpeg 生成的测试图案 WebM（仅测试夹具，非项目内容）→绑定项目并发布→点击前无 video 节点、点击后加载并读到元数据（`readyState=4`）。
12. 替换 AI 简历 PDF→保存→发布→公开下载新版本；测试后从 `data-initial` 备份恢复。
13. 移除 AI 简历→发布→公开显示「待上传」、只有 2 个下载按钮、头部链接回退；测试后恢复。

完整日志：[e2e-admin.log](qa/e2e-admin.log)。测试用素材仅在 `.tools/qa-fixtures`（项目外）与测试会话中存在，不在最终 `data/` 中；公开站当前 `media/images` 与 `media/videos` 均为空，无测试图/测试视频。

## 2.1 GitHub Pages 静态版验收

- 导出命令：`npm run pages:export`；自检结果：13 个公开页面 + 404、3 份 PDF、261 个样式/字体/图片/视频资源，输出到 `dist-pages/`，未包含 `admin/`、`api/`、草稿或本地地址。
- 静态预览地址：`http://127.0.0.1:4173/zhaoyidi-portfolio/`（`npm run pages:preview`），模拟 GitHub Pages 项目子路径。
- 真实 Edge 检查：78 次页面检查全部通过；所有实际图片加载成功；所有 CSS/字体/氛围图请求成功；移动菜单 Esc 与焦点；筛选 `?field=data` 刷新保留；项目目录高亮；16 个站内链接全部 200；三份静态 PDF 各自正确并返回 `%PDF-`；robots/sitemap 指向 `https://dieu-12138.github.io/zhaoyidi-portfolio/`；不存在 `/admin`（404）。
- `canonical` 已修复为保留 `SITE_URL` 的子路径；`srcset`、图组/灯箱 `href`、视频 `data-src`/`data-poster` 和媒体库文件复制均在导出脚本中处理。
- 当前静态验收基于初始无项目媒体状态；媒体导出逻辑已实现，但新增图片/视频后仍建议先 `npm run pages:export && npm run pages:preview` 检查，再 `pages:publish`。
- **尚未发生**：GitHub 远端 Actions 实际构建/部署；需要你执行 `git push` 并在仓库 Settings → Pages 选择 GitHub Actions。本机无法用你的 GitHub 登录状态代为点击。

## 3. 空状态 / 隐藏 / 存储 / 环境变量

- **空状态**：无封面不渲染破图；无图组/视频不渲染对应模块和目录项；无简历显示「待上传」且不生成失效下载；无指标引用时不会手写结果数字。
- **隐藏内容**：草稿不公开；仅管理员 Cookie 可预览草稿；`sourceQuote` 只后台可见；手机号/微信/二维码不公开。
- **存储**：`data/drafts/store.json`、`data/published/current.json`、`data/published/releases/`、`data/media/`、`data/originals/`、`data/jobs.json`、`data/auth.json`。Docker/Render 必须挂持久卷到 `DATA_DIR`。详细说明见 [README](../README.md#数据与存储) 与 [后台说明](ADMIN_GUIDE.md#9-存储备份恢复)。
- **环境变量**：`SITE_URL`、`DATA_DIR`、`HOST`、`PORT`、`ADMIN_USERNAME`、`ADMIN_PASSWORD`、`SESSION_SECRET`、`MAX_IMAGE_MB=20`、`MAX_VIDEO_MB=100`、`MAX_PDF_MB=10`；见 [README](../README.md#环境变量)。
- **上传失败**：格式/大小/损坏文件都走失败任务并提示；没有把坏图放入公开页。
- **安全**：后台会话 HttpOnly + SameSite=Lax（HTTPS 时 Secure）；密码 scrypt；写接口同源校验（Origin vs Host）；更改密码后旧会话失效（新构建）；富文本白名单；媒体路径防穿越；公开仅邮箱。
- **免责声明/归属**：详情页每个数字卡展示 `note` 与归属；`/about/#data-notes` 列全量口径；`docs/METRIC_MAP.md` 为后端字段映射。

## 4. 本次未做 / 需你后续完成

- [ ] 上传真实项目封面、图组、视频（当前有意空；没有伪造素材）。
- [ ] 推送并启用 GitHub Pages：按 [GitHub Pages 使用说明](GITHUB_PAGES.md) 操作；本机静态子路径验收已通过，远端 Actions 结果以你的 GitHub Actions 页面为准。
- [ ] 正式投递前改掉本地初始管理员密码。
- [ ] 手机 Safari/Firefox 真机、屏幕阅读器、高对比度模式人工抽检（本次只做了 Edge + 多视口仿真）。
- [ ] 若上传视频需要兼容所有浏览器：上传前自行转 H.264/AAC MP4；服务端不转码。
- [x] 已实现“纯静态公开站 + 本机后台”的 GitHub Pages 导出方案；每次内容更新由本机 `npm run pages:publish` 完成导出与 push。
- [ ] Docker / Render / VPS 为保留的在线后台备选，未实际部署；`Dockerfile`、`compose`、`render.yaml` 未在本机实跑容器构建。当前选择 GitHub Pages，不需要完成这些步骤。

## 5. 附：HTML 不公开手机号检查

- 公开页面正文不出现手机号/微信号/二维码；公开 HTML 中邮箱出现为 `yd_zhao0916@163.com`（mailto 与页脚）。
- 三份公开版 PDF 经 PyMuPDF 提取文本核对：均 `phone_digits=False`、`email=True`；文件字节数分别 232,872 / 200,544 / 195,820。
- 初始 `data/drafts/store.json` 与 `data/published/current.json` 中无手机号。
- `tests/basic.test.mjs` 的“初始数据不包含公开手机号”断言为通过。
