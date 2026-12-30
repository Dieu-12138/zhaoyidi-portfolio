/**
 * 公开站点无头浏览器验收（只读，不修改内容）。
 * 需要先启动站点：npm run start
 */
import 'dotenv/config';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const base = (process.env.QA_BASE_URL || 'http://127.0.0.1:4321').replace(/\/+$/, '');
const executablePath = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });

const routes = ['/', '/ai/', '/work/', '/work/dsh-boss-autopilot/', '/work/mingxue-acupoint-ar/', '/work/fitetf-data-pipeline/', '/work/hello-kitty-wordbook/', '/work/desktop-edge-glow/', '/account/', '/experience/', '/experience/product/', '/about/', '/resume/', '/admin/login'];
const widths = [360, 390, 768, 1024, 1440];
let checks = 0;
for (const width of widths) {
  await page.setViewportSize({ width, height: width < 700 ? 844 : 1000 });
  for (const route of routes) {
    const response = await page.goto(base + route, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, `${route} @${width} status`);
    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      h1: document.querySelectorAll('h1').length,
      badImages: [...document.images].filter((img) => !img.hasAttribute('alt')).length,
      phoneLeak: /(?<!\d)1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)/.test(document.body.innerText),
    }));
    assert.equal(state.overflow, false, `${route} @${width} horizontal overflow ${state.scrollWidth}/${state.innerWidth}`);
    assert.equal(state.h1, route === '/admin/login' ? 1 : 1, `${route} @${width} h1 count`);
    if (route !== '/admin/login') assert.equal(state.badImages, 0, `${route} @${width} missing alt`);
    assert.equal(state.phoneLeak, false, `${route} @${width} phone leak`);
    checks += 1;
  }
}
console.log(`✓ 响应式 ${routes.length} 个路由 × ${widths.length} 个宽度：无横向溢出、单一 h1、图片 alt 完整、无手机号 (${checks} 次检查)`);

// 移动端菜单：打开、Esc 关闭、焦点回到触发按钮
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + '/', { waitUntil: 'networkidle' });
const menuButton = page.locator('.menu-toggle');
assert.equal(await menuButton.isVisible(), true);
await menuButton.click();
assert.equal(await page.locator('#mobile-menu').evaluate((el) => el.hasAttribute('open')), true);
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.querySelector('#mobile-menu')?.hasAttribute('open'));
const menuFocus = await page.evaluate(() => document.activeElement?.classList.contains('menu-toggle'));
assert.equal(menuFocus, true, '移动菜单关闭后焦点应回到菜单按钮');
console.log('✓ 移动端菜单打开、Esc 关闭、焦点恢复');

// 筛选器：点击 + URL 状态 + 刷新
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(base + '/work/', { waitUntil: 'networkidle' });
const dataFilter = page.locator('[data-filter="data"]');
await dataFilter.click();
await page.waitForFunction(() => (document.getElementById('visible-count')?.textContent || '') === '1');
assert.ok(page.url().includes('field=data'));
assert.equal(await page.locator('.work-item:visible').count(), 1);
await page.reload({ waitUntil: 'networkidle' });
assert.equal(await page.locator('[data-filter="data"]').getAttribute('aria-pressed'), 'true');
assert.equal(await page.locator('.work-item:visible').count(), 1);
await page.locator('[data-filter="all"]').click();
assert.equal(await page.locator('.work-item:visible').count(), 5);
console.log('✓ 作品筛选、URL 状态、刷新保留');

// 项目目录锚点与当前高亮
await page.goto(base + '/work/mingxue-acupoint-ar/', { waitUntil: 'networkidle' });
assert.ok((await page.locator('.project-toc a').count()) >= 5);
await page.locator('.project-toc a[href="#background"]').click();
await page.waitForTimeout(700);
assert.ok(await page.locator('.project-toc a[href="#background"]').evaluate((el) => el.classList.contains('is-active')));
console.log('✓ 项目目录跳转与滚动高亮');

// 内部链接与简历下载可用
const links = new Set();
for (const route of ['/', '/ai/', '/work/', '/about/', '/resume/']) {
  await page.goto(base + route, { waitUntil: 'domcontentloaded' });
  const hrefs = await page.locator('a[href]').evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href') || ''));
  for (const href of hrefs) {
    if (href.startsWith('/') && !href.startsWith('//')) links.add(href.split('#')[0] || '/');
  }
}
for (const href of links) {
  if (href.startsWith('/admin')) continue;
  const response = await page.request.get(base + href);
  assert.ok(response.status() === 200, `internal link ${href} -> ${response.status()}`);
}
console.log(`✓ 内部链接全部 200（${links.size} 个唯一地址）`);

// 两份简历公开版：下载可用、不含手机号文本
const publishedStore = JSON.parse(fs.readFileSync(new URL('../data/published/current.json', import.meta.url), 'utf8'));
const resumeFiles = publishedStore.resumes
  .map((resume) => publishedStore.media.find((media) => media.id === resume.mediaId)?.filePath)
  .filter(Boolean);
assert.equal(resumeFiles.length, 2, '发布快照中应有两份可用简历 PDF');
for (const file of resumeFiles) {
  const response = await page.request.get(`${base}/media/${file}`);
  assert.equal(response.status(), 200);
  const buffer = await response.body();
  assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
}
await page.goto(base + '/resume/', { waitUntil: 'domcontentloaded' });
assert.equal(await page.locator('a.resume-download').count(), 2, '两份简历均应可下载');
assert.equal(await page.locator('a.resume-download').evaluateAll((links) => links.every((link) => (link.getAttribute('href') || '').startsWith('/download/resume/'))), true);
assert.ok(!/(?<!\d)1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)/.test(await page.locator('body').innerText()));
console.log('✓ 两份公开版简历下载与公开联系方式仅邮箱');

// SEO 与 noindex
await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
assert.equal(await page.locator('meta[name="robots"]').count(), 0);
const robots = await (await page.request.get(base + '/robots.txt')).text();
assert.ok(robots.includes('Disallow: /admin'));
assert.ok(robots.includes('Sitemap:'));
const sitemap = await (await page.request.get(base + '/sitemap.xml')).text();
assert.ok(sitemap.includes('/work/dsh-boss-autopilot/'));
assert.ok(!sitemap.includes('/admin'));
const adminLogin = await page.request.get(base + '/admin/login');
assert.equal(adminLogin.headers()['x-robots-tag'], 'noindex, nofollow');
const adminPage = await page.request.get(base + '/admin', { maxRedirects: 0 });
assert.ok([302, 307].includes(adminPage.status()), '未登录 /admin 应重定向');
console.log('✓ robots、sitemap、后台 noindex 与未登录保护');

// 未登录预览参数不能读取草稿；未知项目为 404
const preview = await (await page.request.get(base + '/work/dsh-boss-autopilot/?preview=1')).text();
assert.ok(!preview.includes('草稿预览'));
const unknown = await page.request.get(base + '/work/does-not-exist/');
assert.equal(unknown.status(), 404);
console.log('✓ 未登录不能进入草稿预览；未知项目返回 404');

assert.deepEqual(errors, [], `浏览器错误：${errors.join('; ')}`);
console.log('PUBLIC QA PASSED');
await browser.close();
