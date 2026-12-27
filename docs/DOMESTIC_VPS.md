# 不用国际信用卡：国内云服务器部署

这是 Render 绑卡失败后的替代路线：用支付宝/微信付款购买一台国内厂商的云服务器，在上面用 Docker 运行网站。不需要国际信用卡，不需要 Render 账号。

## 1. 买哪台服务器

推荐配置（都是阿里云、腾讯云等常见“轻量应用服务器”产品）：

- 2 核 / 2GB 内存或更高；Ubuntu 24.04（22.04 也可以）
- 地域选 **中国香港或新加坡**。原因：
  - 大陆地区 80/443 对外提供网站通常需要 ICP 备案；
  - 香港/新加坡通常不需要 ICP 备案，Docker Hub、npm、Caddy 也更容易下载；
  - 仍然可以直接用支付宝/微信付款。
- 流量/带宽最低档通常够用；系统盘 40GB 以上即可。
- 还需要一个域名（在阿里云/腾讯云/其他注册商买，可支付宝付款），把 A 记录指向服务器公网 IP。没有域名就只能 HTTP 访问服务器 IP，后台密码会明文传输，不建议长期这样用。

> 本说明不写具体价格，云厂商价格会变。购买时确认：能选“香港/新加坡”、支持 Ubuntu、控制台有“重置密码/防火墙”。不需要买独立数据库或对象存储。

## 2. 服务器初始化

1. 在云控制台购买并创建实例，选择 Ubuntu 24.04，设置 root 密码或 SSH 密钥。
2. 在控制台“防火墙/安全组”里放行入站端口 **22、80、443**。不要放行 4321。
3. 记下服务器公网 IP。用 Windows PowerShell SSH 登录（把 IP 换成你的）：

```powershell
ssh root@你的服务器公网IP
```

首次连接输入 yes，再输入 root 密码（输入时不显示是正常的）。

4. 更新系统并安装 Git：

```bash
apt update && apt upgrade -y
apt install -y git curl ca-certificates
```

5. 安装 Docker Engine 和 Compose 插件（官方脚本；若服务器上没有 curl 请先按上一步安装）：

```bash
curl -fsSL https://get.docker.com | sh
docker --version
docker compose version
```

6. 如果服务器只有 1GB 内存，建议先加 2GB swap 防止构建时内存不足（2GB 内存可以跳过）：

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
free -h
```

## 3. 拉代码、配置环境变量

```bash
cd /opt
git clone https://github.com/Dieu-12138/zhaoyidi-portfolio.git
cd /opt/zhaoyidi-portfolio
cp .env.example .env
nano .env
```

在 `nano` 里改成：

```dotenv
SITE_URL=https://你的域名
DATA_DIR=./data
HOST=127.0.0.1
PORT=4321
ADMIN_USERNAME=admin
ADMIN_PASSWORD=换成至少12位的字母数字强密码
SESSION_SECRET=换成至少32位随机字符串
MAX_IMAGE_MB=20
MAX_VIDEO_MB=100
MAX_PDF_MB=10
```

- 生成随机串可在本机或服务器运行 `openssl rand -hex 24`；复制结果。
- 密码和随机串里尽量只用字母数字，避免 `$`、引号、空格导致 shell/Compose 解析问题。
- `DATA_DIR`/`HOST`/`PORT` 会被 `docker-compose.yml` 覆盖成容器内正确的值；`.env` 主要提供域名、管理员密码和上传限制。
- 编辑完 `nano` 按 `Ctrl+O` 回车保存，`Ctrl+X` 退出。`.env` 不要发给别人，也不进入 Git。

## 4. 构建并启动网站

```bash
cd /opt/zhaoyidi-portfolio
docker compose up -d --build
docker compose logs -f portfolio
```

- 第一次构建会下载 Node 镜像和依赖，再执行 `npm run build`，几分钟内一般可完成。
- 容器首次启动会自动在持久卷 `/data` 里执行种子初始化（5 个 AI 项目、3 份简历）。
- `docker compose logs` 出现 `Server listening on http://0.0.0.0:4321` 表示应用启动；按 `Ctrl+C` 退出看日志不会停止容器。
- 检查本机是否可用：

```bash
curl -I http://127.0.0.1:4321/
```

应看到 `HTTP/1.1 200 OK`。

## 5. 域名解析 + Caddy 自动 HTTPS

1. 到域名注册商把 `A` 记录指向服务器公网 IP（例如 `@ → 1.2.3.4`，可再添加 `www`）。
2. 在服务器安装 Caddy：

```bash
apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt update && apt install -y caddy
```

3. 编辑 Caddy 配置（项目里也有 [Caddyfile.example](../deploy/Caddyfile.example)）：

```bash
nano /etc/caddy/Caddyfile
```

如果文件里原本有示例内容，全部替换为（保留你自己的域名）：

```caddyfile
你的域名 {
    encode zstd gzip
    reverse_proxy 127.0.0.1:4321
}
```

4. 保存后重载 Caddy：

```bash
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
systemctl status caddy --no-pager
```

5. 等 DNS 生效后，用浏览器打开 `https://你的域名/`；Caddy 会自动申请并续期 HTTPS 证书。首次申请证书需要域名已正确解析、安全组 80/443 已放行。

> 成功标志：`https://你的域名/` 打开首页，且锁头正常。管理后台：`https://你的域名/admin`，用户名 `admin`，初始密码是服务器上 `/opt/zhaoyidi-portfolio/.env` 里的 `ADMIN_PASSWORD`。登录后立即在「设置与说明」修改密码。

## 6. 更新网站 / 备份 / 重启

**以后改代码并更新**（如果只是后台改内容，不用执行这些）：

```bash
cd /opt/zhaoyidi-portfolio
git pull
docker compose up -d --build
```

**备份数据**（上传的图片、视频、简历、草稿、发布快照都在 Docker 卷里）：

```bash
docker compose stop portfolio
docker volume ls   # 确认卷名，通常是 zhaoyidi-portfolio_portfolio_data
mkdir -p /root/backup
docker run --rm -v zhaoyidi-portfolio_portfolio_data:/data -v /root/backup:/backup alpine tar czf /backup/portfolio-data-$(date +%Y%m%d).tgz -C /data .
docker compose start portfolio
```

将备份文件另行下载保存（例如 `scp root@IP:/root/backup/portfolio-data-xxxx.tgz .`）。

**查看容器状态/日志/重启**：

```bash
docker compose ps
docker compose logs --tail=100 portfolio
docker compose restart portfolio
```

**恢复备份**必须停服务后再替换卷内容；不确定时先保留当前数据副本并请技术同学协助。

## 7. 安全与排错

- 云防火墙只需要开放 22、80、443；**不要在安全组开放 4321**。当前 Compose 只绑定 `127.0.0.1:4321`，外部通过 Caddy 的 HTTPS 进入。
- 不要把 `.env`、`data/`、root 密码、SSH 私钥提交到 GitHub 或发给别人。
- `docker compose logs` 若在构建阶段失败：优先检查内存（1GB 需加 swap）、npm 网络（本机依赖使用 npmmirror；若失败可在服务器 `rm package-lock.json` 后用官方源重新生成，但这会改动依赖版本，建议把日志发给我看再处理）。
- 如果域名打不开：
  1. 服务器上 `curl -I http://127.0.0.1:4321/` 是否 200；
  2. 云安全组 80/443 是否放行；
  3. 域名 A 记录是否已指向服务器 IP（可用 `ping 你的域名` 或在 DNS 面板确认）；
  4. `systemctl status caddy --no-pager` 与 `journalctl -u caddy -n 50 --no-pager` 查看证书申请错误。
- 如果注册的域名指向中国大陆服务器，需先完成 ICP 备案，否则 80/443 无法正常提供网站；这也是推荐香港/新加坡地区的原因。

## 8. 与 Render 方案的关系

- Render 方案是 `render.yaml` + 持久磁盘，适合想要托管平台、可接受国际信用卡的人；
- 这条路线是自己买云服务器，用支付宝/微信可完成购买，配置已经全部在项目的 `docker-compose.yml`、Dockerfile 和本文件里。
- 两者是同一份代码，不用改动网站内容。当前临时 Tunnelmole 链接仍可继续用来预览，直到本次会话进程结束。

