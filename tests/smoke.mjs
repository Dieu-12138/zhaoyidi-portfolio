/**
 * 只读 HTTP 冒烟：验证站点已启动、主要路由为 200、后台受保护。
 * 用法：npm run start（另开一个终端），然后 npm run smoke
 */
import 'dotenv/config';
import assert from 'node:assert/strict';

const base = (process.env.QA_BASE_URL || process.env.SITE_URL || 'http://127.0.0.1:4321').replace(/\/+$/, '');
const routes = ['/', '/ai/', '/work/', '/work/dsh-boss-autopilot/', '/account/', '/experience/', '/experience/product/', '/about/', '/resume/', '/admin/login', '/robots.txt', '/sitemap.xml'];
for (const route of routes) {
  const response = await fetch(base + route, { redirect: 'manual' });
  assert.equal(response.status, 200, `${route} -> ${response.status}`);
  console.log('200', route);
}
const admin = await fetch(base + '/admin', { redirect: 'manual' });
assert.ok([302, 307].includes(admin.status), '未登录 /admin 应重定向到登录页');
assert.match(admin.headers.get('location') || '', /\/admin\/login/);
const robots = await (await fetch(base + '/robots.txt')).text();
assert.match(robots, /Disallow: \/admin/);
assert.match(robots, /Sitemap: https?:\/\//);
const login = await fetch(base + '/admin/login');
assert.equal(login.headers.get('x-robots-tag'), 'noindex, nofollow');
console.log('SMOKE PASSED');
