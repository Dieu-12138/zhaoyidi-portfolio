#!/usr/bin/env node
/**
 * 把已发布的公开站点导出为可直接提交给 GitHub Pages 的静态文件。
 *
 * - 只读取 data/published/current.json 对应的公开快照（不导出草稿/后台/API）
 * - 默认站点地址：https://dieu-12138.github.io/zhaoyidi-portfolio
 * - 输出目录：dist-pages/（可以被 Git 跟踪；assets 与静态 HTML 一并提交）
 *
 * 用法：先启动本地后台并点击“发布站点”，再执行
 *   npm run pages:export
 * 如果仓库名或自定义域名不同，设置 PAGES_SITE_URL 后再执行。
 */
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const root = process.cwd();
const distEntry = path.join(root, 'dist', 'server', 'entry.mjs');
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, 'data'));
const publishedFile = path.join(dataDir, 'published', 'current.json');
const outDir = path.resolve(root, process.env.PAGES_OUT_DIR || 'dist-pages');
const siteUrl = (process.env.PAGES_SITE_URL || 'https://dieu-12138.github.io/zhaoyidi-portfolio').replace(/\/+$/, '');
const site = new URL(siteUrl);
const basePath = site.pathname.replace(/\/+$/, '');
const attrRe = /\b(href|src|poster|data-src|data-poster|data-embed-src|action)="([^"]*)"/g;
const srcsetRe = /\bsrcset="([^"]*)"/g;
const cssUrlRe = /url\(\s*(['"]?)(\/[^'")\s]+)\1\s*\)/g;
const assetQueue = new Set();
const writtenAssets = new Set();
let localOrigin = '';
let serverLog = '';
let serverProcess;

function fail(message) {
  throw new Error(message);
}
if (!fs.existsSync(distEntry)) fail('找不到 dist/server/entry.mjs，请先执行 npm run build。');
if (!fs.existsSync(publishedFile)) fail('找不到 data/published/current.json，请先在后台点击“发布站点”。');
if (outDir === root || !outDir.endsWith('dist-pages')) fail('PAGES_OUT_DIR 必须是项目内名为 dist-pages 的目录。');
const store = JSON.parse(fs.readFileSync(publishedFile, 'utf8'));
const projects = (store.projects || []).filter((project) => project.status === 'published');
const directions = (store.directions || []).filter((direction) => direction.available);
const routes = [...new Set([
  '/', '/work/', '/account/', '/experience/', '/experience/product/', '/about/', '/resume/',
  ...directions.map((direction) => `/${direction.id}/`),
  ...projects.map((project) => `/work/${project.slug}/`),
])];

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
async function getFreePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(0, '127.0.0.1', resolve); });
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}
async function startServer() {
  const port = await getFreePort();
  localOrigin = `http://127.0.0.1:${port}`;
  serverProcess = spawn(process.execPath, [distEntry], {
    cwd: root,
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), DATA_DIR: dataDir, SITE_URL: siteUrl, ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  serverProcess.stdout.on('data', (chunk) => { serverLog = (serverLog + chunk.toString()).slice(-4000); });
  serverProcess.stderr.on('data', (chunk) => { serverLog = (serverLog + chunk.toString()).slice(-4000); });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (serverProcess.exitCode !== null) fail(`临时导出服务启动失败（exit ${serverProcess.exitCode}）：\n${serverLog}`);
    try {
      const response = await fetch(`${localOrigin}/robots.txt`);
      if (response.ok) return;
    } catch { /* 服务还没准备好 */ }
    await sleep(250);
  }
  fail(`临时导出服务 30 秒内未就绪：\n${serverLog}`);
}
async function stopServer() {
  if (!serverProcess || serverProcess.exitCode !== null) return;
  serverProcess.kill();
  await Promise.race([once(serverProcess, 'exit').catch(() => {}), sleep(3000)]);
  if (serverProcess.exitCode === null) serverProcess.kill('SIGKILL');
}
async function localFetch(relativeUrl) {
  const response = await fetch(localOrigin + relativeUrl, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) fail(`抓取失败 ${response.status} ${relativeUrl}`);
  return response;
}
function pathOf(value) {
  return value.split('#')[0].split('?')[0];
}
function isAssetPath(pathname) {
  return pathname.startsWith('/_astro/') || pathname.startsWith('/atmosphere/') || pathname.startsWith('/media/') ||
    pathname === '/favicon.svg' || /\.(?:css|js|mjs|woff2?|ttf|otf|eot|svg|png|jpe?g|webp|avif|gif|ico|mp4|webm|ogg|mp3|wav|pdf)$/i.test(pathname);
}
function addAssetCandidate(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return;
  const pathname = pathOf(value);
  if (pathname.startsWith('/download/resume/') || !isAssetPath(pathname)) return;
  assetQueue.add(value);
}
function discoverHtml(raw) {
  for (const match of raw.matchAll(attrRe)) addAssetCandidate(match[2]);
  for (const match of raw.matchAll(srcsetRe)) {
    for (const part of match[1].split(',')) {
      const url = part.trim().split(/\s+/)[0];
      addAssetCandidate(url);
    }
  }
  for (const match of raw.matchAll(cssUrlRe)) addAssetCandidate(match[2]);
}
function rewriteUrl(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return value;
  const resume = value.match(/^\/download\/resume\/(ai|media|teaching)([?#].*)?$/);
  if (resume) return `${basePath}/resumes/resume-${resume[1]}.pdf${resume[2] || ''}`;
  return `${basePath}${value}`;
}
function rewriteSrcset(value) {
  return value.split(',').map((part) => {
    const trimmed = part.trim();
    if (!trimmed) return '';
    const match = trimmed.match(/^(\S+)(.*)$/);
    return match ? `${rewriteUrl(match[1])}${match[2]}` : trimmed;
  }).join(', ');
}
function rewriteHtml(raw) {
  let html = raw.replace(attrRe, (_all, name, value) => `${name}="${rewriteUrl(value)}"`);
  html = html.replace(srcsetRe, (_all, value) => `srcset="${rewriteSrcset(value)}"`);
  // 内联样式中可能出现的 url(/...)（正文主要由外链 CSS 控制，这里做防御处理）。
  html = html.replace(cssUrlRe, (_all, quote, value) => `url(${quote}${rewriteUrl(value)}${quote})`);
  return html;
}
function rewriteCss(raw) {
  return raw.replace(cssUrlRe, (all, quote, value) => {
    addAssetCandidate(value);
    return `url(${quote}${rewriteUrl(value)}${quote})`;
  });
}
function outputPathFor(urlPath) {
  const decoded = decodeURIComponent(urlPath).replace(/^\/+/, '');
  const target = path.resolve(outDir, decoded);
  if (!target.startsWith(outDir + path.sep)) fail(`拒绝写出到输出目录之外：${urlPath}`);
  return target;
}
function routeFile(route) {
  if (route === '/') return 'index.html';
  if (route.endsWith('/')) return `${route.slice(1)}index.html`;
  return route.slice(1);
}
function writeFile(target, content) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}
async function exportRoutes() {
  const writtenRoutes = [];
  for (const route of routes) {
    const raw = await (await localFetch(route)).text();
    discoverHtml(raw);
    const html = rewriteHtml(raw);
    const target = path.join(outDir, routeFile(route));
    writeFile(target, html);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const expectedCanonical = new URL(route.replace(/^\/+/, ''), `${siteUrl}/`).toString();
    if (canonical !== expectedCanonical) fail(`canonical 不正确：${route} → ${canonical}（期望 ${expectedCanonical}）`);
    writtenRoutes.push(route);
  }
  return writtenRoutes;
}
async function exportAssets() {
  while (assetQueue.size) {
    const relative = assetQueue.values().next().value;
    assetQueue.delete(relative);
    const pathname = pathOf(relative);
    const target = outputPathFor(pathname);
    if (writtenAssets.has(target)) continue;
    const response = await localFetch(relative);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (/\.css$/i.test(pathname)) {
      const rewritten = rewriteCss(buffer.toString('utf8'));
      writeFile(target, rewritten);
    } else {
      writeFile(target, buffer);
    }
    writtenAssets.add(target);
  }
  return writtenAssets.size;
}
function copyResumes() {
  let copied = 0;
  for (const direction of ['ai', 'media', 'teaching']) {
    const resume = store.resumes?.find((item) => item.direction === direction);
    if (!resume?.mediaId) continue;
    const media = store.media?.find((item) => item.id === resume.mediaId);
    if (!media?.filePath) continue;
    const source = path.resolve(dataDir, 'media', media.filePath);
    if (!source.startsWith(path.resolve(dataDir, 'media') + path.sep) || !fs.existsSync(source)) {
      fail(`简历源文件不存在：${media.filePath}`);
    }
    writeFile(path.join(outDir, 'resumes', `resume-${direction}.pdf`), fs.readFileSync(source));
    copied += 1;
  }
  return copied;
}
function copyWordbook() {
  const source = path.join(root, 'public', 'wordbook', 'index.html');
  if (!fs.existsSync(source)) fail('找不到 Hello Kitty 易混词库静态页面：public/wordbook/index.html');
  const html = rewriteHtml(fs.readFileSync(source, 'utf8'));
  writeFile(path.join(outDir, 'wordbook', 'index.html'), html);
}
async function exportMetaAnd404() {
  const sitemap = await (await localFetch('/sitemap.xml')).text();
  if (!sitemap.includes(`${siteUrl}/work/`)) fail('sitemap 未包含站点完整地址，请检查 SITE_URL / Layout 配置。');
  writeFile(path.join(outDir, 'sitemap.xml'), sitemap);
  const robots = await (await localFetch('/robots.txt')).text();
  if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) fail('robots.txt 的 Sitemap 地址不正确。');
  writeFile(path.join(outDir, 'robots.txt'), robots);

  const missing = await fetch(`${localOrigin}/__static_not_found__/`, { signal: AbortSignal.timeout(30000) });
  if (missing.status !== 404) fail(`404 页面抓取异常：HTTP ${missing.status}`);
  const raw404 = await missing.text();
  discoverHtml(raw404);
  writeFile(path.join(outDir, '404.html'), rewriteHtml(raw404));
  writeFile(path.join(outDir, '.nojekyll'), '');
}
function checkOutput() {
  const problems = [];
  const htmlFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  };
  walk(outDir);
  function isPrefixed(value) {
    if (!value.startsWith('/') || value.startsWith('//')) return true;
    if (!basePath) return true;
    return value === basePath || value.startsWith(`${basePath}/`);
  }
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(outDir, file);
    for (const match of html.matchAll(attrRe)) {
      if (!isPrefixed(match[2])) problems.push(`${rel}: ${match[1]} 未加 base → ${match[2].slice(0, 100)}`);
    }
    for (const match of html.matchAll(srcsetRe)) {
      for (const part of match[1].split(',')) {
        const value = part.trim().split(/\s+/)[0];
        if (value && !isPrefixed(value)) problems.push(`${rel}: srcset 未加 base → ${value.slice(0, 100)}`);
      }
    }
    for (const match of html.matchAll(cssUrlRe)) {
      if (!isPrefixed(match[2])) problems.push(`${rel}: CSS url 未加 base → ${match[2].slice(0, 100)}`);
    }
    if (html.includes('/download/resume/')) problems.push(`${rel}: 仍有动态简历下载路径`);
    if (html.includes('草稿预览')) problems.push(`${rel}: 误包含草稿预览`);
    if (html.includes('localhost:4321') || html.includes(localOrigin)) problems.push(`${rel}: 含本地开发地址`);
  }
  if (fs.existsSync(path.join(outDir, 'admin')) || fs.existsSync(path.join(outDir, 'api'))) {
    problems.push('输出目录不应包含 admin/ 或 api/');
  }
  for (const target of (store.resumes || []).map((resume) => `resumes/resume-${resume.direction}.pdf`)) {
    if (!fs.existsSync(path.join(outDir, target))) problems.push(`缺少 ${target}`);
  }
  if (problems.length) fail(`静态导出自检失败：\n${problems.join('\n')}`);
  return htmlFiles.length;
}

try {
  console.log(`[pages] 目标地址 ${siteUrl}/（子路径 ${basePath || '/'}）`);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  await startServer();
  const exportedRoutes = await exportRoutes();
  const resumeCount = copyResumes();
  copyWordbook();
  await exportMetaAnd404();
  const assetCount = await exportAssets();
  const htmlCount = checkOutput();
  console.log(`[pages] 已导出 ${exportedRoutes.length} 个公开页面、${resumeCount} 份 PDF、${assetCount} 个样式/字体/图片/视频资源 → ${path.relative(root, outDir)}`);
  console.log(`[pages] 自检通过：${htmlCount} 个 HTML；未包含 admin/API/草稿，canonical 与 sitemap 使用目标站点地址`);
} catch (error) {
  console.error(`[pages] 导出失败：${error.message}`);
  if (serverLog) console.error(serverLog.slice(-1200));
  process.exitCode = 1;
} finally {
  await stopServer();
}
