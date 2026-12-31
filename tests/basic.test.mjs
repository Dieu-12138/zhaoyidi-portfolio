import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeed } from '../scripts/seed-data.mjs';
import { validateStore } from '../src/lib/validate.ts';
import { sanitizeRichHtml } from '../src/lib/sanitize.ts';
import { ACCOUNT_OPERATIONS, accountAnchor } from '../src/lib/account-operations.ts';
import { collectMediaUsage } from '../src/lib/usage.ts';
import { getProjectHeroMediaKind } from '../src/lib/project-hero-media.ts';

const seed = buildSeed();
const text = JSON.stringify(seed);

test('初始内容可以通过发布校验', () => {
  assert.deepEqual(validateStore(seed, 'publish'), []);
});

test('初始项目、经历、方向与简历数量符合第一阶段范围', () => {
  assert.equal(seed.projects.length, 5);
  assert.ok(seed.projects.every((p) => p.status === 'published'));
  assert.equal(seed.experiences.length, 2);
  assert.equal(seed.resumes.length, 2);
  assert.equal(seed.directions.filter((d) => d.available).length, 1);
  assert.equal(seed.directions.find((d) => d.id === 'ai').available, true);
  assert.deepEqual(seed.media.map((m) => m.kind), ['pdf', 'pdf', 'pdf']);
});

test('所有引用都指向已登记的指标', () => {
  const ids = new Set(seed.metrics.map((m) => m.id));
  for (const project of seed.projects) {
    assert.ok(project.metricIds.length >= 2 && project.metricIds.length <= 3, project.title);
    assert.ok(project.metricIds.every((id) => ids.has(id)), project.title);
    assert.ok(project.actions.length >= 2 && project.actions.length <= 4, project.title);
  }
  for (const direction of seed.directions) {
    assert.ok(direction.heroMetricIds.every((id) => ids.has(id)), direction.id);
    assert.ok(ids.has(direction.proofMetricId), direction.id);
  }
  for (const exp of seed.experiences) {
    assert.ok(exp.metricIds.every((id) => ids.has(id)), exp.org);
    assert.ok(exp.cases.every((c) => ids.has(c.metricId)), exp.org);
  }
});

test('账号运营页面的指标与区块引用完整', () => {
  const ids = new Set(seed.metrics.map((m) => m.id));
  const expectedMetricCounts = { 'xhs-edu': 4, 'xhs-interest': 4, douyin: 2 };
  for (const account of ACCOUNT_OPERATIONS) {
    assert.ok(ids.has(account.headlineMetricId), `${account.id} headline metric`);
    assert.equal(account.metricIds.length, expectedMetricCounts[account.id], account.id);
    assert.ok(account.metricIds.every((id) => ids.has(id)), account.id);
    assert.equal(accountAnchor(account.id), `account-${account.id}`);
  }
});

test('实习经历首屏主图与产品详情图会登记到媒体使用', () => {
  const store = structuredClone(seed);
  store.site.experienceHeroMediaId = 'hero-test-media';
  store.site.experienceProductMediaIds = [null, 'gallery-test-media', null, null];
  const usage = collectMediaUsage(store);
  const hero = usage.find((entry) => entry.field === 'site.experienceHeroMediaId');
  assert.ok(hero, '缺少首屏主图的媒体使用登记');
  assert.equal(hero?.id, 'hero-test-media');
  assert.equal(hero?.href, '/experience/');
  const gallery = usage.find((entry) => entry.field === 'site.experienceProductMediaIds.1');
  assert.ok(gallery, '缺少产品详情图的媒体使用登记');
  assert.equal(gallery?.id, 'gallery-test-media');
  assert.equal(gallery?.href, '/experience/product/');
  assert.ok(gallery?.label.includes('02 删除单词'));
});

test('项目右侧展示媒体的类型与使用登记', () => {
  assert.equal(getProjectHeroMediaKind('proj-dsh-boss'), 'video');
  assert.equal(getProjectHeroMediaKind('proj-fit-etf'), 'image');
  const store = structuredClone(seed);
  const project = store.projects.find((item) => item.id === 'proj-dsh-boss');
  assert.ok(project);
  project.heroMediaId = 'hero-media-test';
  const usage = collectMediaUsage(store);
  const item = usage.find((entry) => entry.field === 'heroMediaId');
  assert.ok(item, '缺少项目右侧展示媒体的使用登记');
  assert.equal(item?.id, 'hero-media-test');
  assert.equal(item?.href, '/work/dsh-boss-autopilot/');
});

test('核心数字与 FitETF 归属口径正确', () => {
  const metric = (id) => seed.metrics.find((m) => m.id === id);
  assert.equal(metric('m-boss-confirmed').value, '156 次');
  assert.equal(metric('m-boss-refresh').value, '9 个 · 27 秒');
  assert.equal(metric('m-ar-validation').value, '19/22（86.4%）');
  assert.equal(metric('m-fit-retention').value, '92.0%');
  assert.equal(metric('m-fit-r2').value, '98.52%');
  assert.equal(metric('m-kitty-words').value, '122 组 / 318 条');
  assert.equal(metric('m-glow-backoff').value, '1.5 → 30 秒');
  assert.equal(metric('m-teach-count').value, '20+ 份');
  assert.equal(metric('m-teach-english').value, '约 50→90');
  assert.match(metric('m-fit-r2').note, /该结果来自我构建的模型/);
  assert.doesNotMatch(metric('m-fit-r2').note, /团队|个人独立建模/);
  assert.equal(metric('m-matrix-views').value, '90 万');
  assert.equal(seed.projects.find((p) => p.id === 'proj-fit-etf').role, '项目负责人');
  assert.match(metric('m-ar-validation').note, /在设定像素容差内。$/);
  assert.doesNotMatch(metric('m-ar-validation').note, /教学演示|临床准确率/);
  assert.match(metric('m-teach-english').note, /本人.*自述/);
});

test('初始数据不包含公开手机号', () => {
  assert.ok(!/(?<!\d)1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)/.test(text));
  assert.ok(!/手机号/.test(text));
  assert.equal(seed.site.emailPublic, 'yd_zhao0916@163.com');
});

test('富文本清洗只保留白名单，去除脚本与危险链接', () => {
  const dirty = '<p onclick="x">Hello<script>alert(1)</script><b>world</b><a href="javascript:alert(1)">bad</a><a href="https://example.com">good</a></p>';
  const clean = sanitizeRichHtml(dirty);
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('onclick'));
  assert.ok(!clean.includes('javascript:'));
  assert.ok(clean.includes('<strong>world</strong>'));
  assert.ok(clean.includes('href="https://example.com"'));
  assert.ok(clean.includes('rel="noopener noreferrer"'));
});

test('发布校验能阻止重复 slug 与缺失口径', () => {
  const broken = structuredClone(seed);
  broken.projects[1].slug = broken.projects[0].slug;
  broken.metrics[0].note = '';
  const errors = validateStore(broken, 'publish');
  assert.ok(errors.some((e) => e.message.includes('slug 不唯一')));
  assert.ok(errors.some((e) => e.path === `metrics.${broken.metrics[0].id}.note`));
});

test('有图片/视频时发布校验要求 alt、caption 与可用媒体', () => {
  const broken = structuredClone(seed);
  broken.projects[0].gallery = [{ id: 'gal-test', mediaId: 'missing-media', caption: '', alt: '' }];
  const errors = validateStore(broken, 'publish');
  assert.ok(errors.some((e) => e.message.includes('媒体不可用')));
  assert.ok(errors.some((e) => e.message.includes('caption 不能为空')));
  assert.ok(errors.some((e) => e.message.includes('alt 不能为空')));
});
