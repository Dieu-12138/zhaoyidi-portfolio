#!/usr/bin/env node
/**
 * 本地预览 dist-pages/ 的静态站点，模拟 GitHub Pages 项目子路径。
 * 用法：npm run pages:export 之后执行 npm run pages:preview
 * 默认：http://127.0.0.1:4173/zhaoyidi-portfolio/
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const publicDir = path.resolve(root, process.env.PAGES_OUT_DIR || 'dist-pages');
const siteUrl = (process.env.PAGES_SITE_URL || 'https://dieu-12138.github.io/zhaoyidi-portfolio').replace(/\/+$/, '');
const basePath = new URL(siteUrl).pathname.replace(/\/+$/, '');
const port = Number(process.env.PAGES_PREVIEW_PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
};
if (!fs.existsSync(publicDir)) {
  console.error('找不到 dist-pages，请先执行 npm run pages:export。');
  process.exit(1);
}
function sendFile(req, res, file, status = 200) {
  const ext = path.extname(file).toLowerCase();
  let stat;
  try { stat = fs.statSync(file); } catch { return send404(req, res); }
  if (!stat.isFile()) return send404(req, res);
  res.writeHead(status, {
    'content-type': mime[ext] || 'application/octet-stream',
    'content-length': stat.size,
    'cache-control': 'no-store',
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}
function send404(req, res) {
  const file = path.join(publicDir, '404.html');
  if (fs.existsSync(file)) sendFile(req, res, file, 404);
  else { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('404 Not Found'); }
}
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  const raw = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  let pathname;
  try { pathname = decodeURIComponent(raw.pathname); } catch { return send404(req, res); }
  if (!basePath) {
    if (pathname === '/') pathname = '/';
  } else if (pathname === '/' || pathname === basePath) {
    res.writeHead(302, { location: `${basePath}/${raw.search}` });
    return res.end();
  } else if (!pathname.startsWith(`${basePath}/`)) {
    return send404(req, res);
  }
  const rel = basePath ? pathname.slice(basePath.length + 1) : pathname.slice(1);
  const candidate = path.resolve(publicDir, rel);
  if (!candidate.startsWith(publicDir + path.sep) && candidate !== publicDir) return send404(req, res);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { location: `${pathname}/${raw.search}` });
      return res.end();
    }
    return sendFile(req, res, path.join(candidate, 'index.html'));
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return sendFile(req, res, candidate);
  if (!pathname.endsWith('/') && fs.existsSync(path.join(publicDir, rel, 'index.html'))) {
    res.writeHead(301, { location: `${pathname}/${raw.search}` });
    return res.end();
  }
  return send404(req, res);
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Static preview: http://127.0.0.1:${port}${basePath}/`);
  console.log('Press Ctrl+C to stop.');
});
