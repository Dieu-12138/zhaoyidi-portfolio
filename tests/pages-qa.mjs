/**
 * GitHub Pages 静态导出的只读浏览器验收。
 * 先执行：
 *   npm run pages:preview
 * 然后另开终端：
 *   npm run qa:pages
 */
import 'dotenv/config';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const preview = (process.env.QA_PAGES_URL || 'http://127.0.0.1:4173/zhaoyidi-portfolio').replace(/\/+$/, '');
const siteUrl = (process.env.PAGES_SITE_URL || 'https://dieu-12138.github.io/zhaoyidi-portfolio').replace(/\/+$/, '');
const basePath = new URL(preview).pathname.replace(/\/+$/, '');
const browser = await chromium.launch({ executablePath: process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
const failedRequests = [];
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
page.on('requestfailed', (request) => failedRequests.push(`${request.url()} ${request.failure()?.errorText || ''}`));

const routeList = ['/', '/ai/', '/work/', '/work/dsh-boss-autopilot/', '/work/mingxue-acupoint-ar/', '/work/fitetf-data-pipeline/', '/work/hello-kitty-wordbook/', '/work/desktop-edge-glow/', '/account/', '/experience/', '/experience/product/', '/about/', '/resume/'];
const widths = [360, 390, 768, 921, 1024, 1440];
let checks = 0;
for (const width of widths) {
  await page.setViewportSize({ width, height: width < 700 ? 844 : 1000 });
  for (const route of routeList) {
    const response = await page.goto(preview + route, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), 200, `${route} @${width} status`);
    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      h1: document.querySelectorAll('h1').length,
      badImages: [...document.images].filter((img) => !img.hasAttribute('alt') || (img.getAttribute('src') && img.complete && img.naturalWidth === 0)).length,
      phoneLeak: /(?<!\d)1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)/.test(document.body.innerText),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      previewRibbon: Boolean(document.querySelector('.preview-ribbon')),
    }));
    assert.equal(state.overflow, false, `${route} @${width} overflow`);
    assert.equal(state.h1, 1, `${route} @${width} h1 count`);
    assert.equal(state.badImages, 0, `${route} @${width} broken images`);
    assert.equal(state.phoneLeak, false, `${route} @${width} phone leak`);
    assert.equal(state.previewRibbon, false, `${route} @${width} admin ribbon leaked`);
    assert.equal(state.canonical, `${siteUrl}${route}`, `${route} canonical`);
    assert.equal(await page.locator('a[href^="mailto:"]').count(), 0, `${route} 不应再有 mailto 链接，应直接打开网易邮箱网页版`);
    if (width === 1440) {
      assert.deepEqual((await page.locator('.main-nav .nav-link').allTextContents()).map((text) => text.trim()), ['首页', '关于我', '实习经历', '个人AI方向作品', '个人账号运营成果', '简历']);
      if (route === '/') {
        assert.equal(await page.locator('.home-hero .hero-actions').count(), 0, '首页首屏两个按钮应已移除');
        assert.equal(await page.locator('.home-hero a.btn').count(), 0, '首页首屏不应再有按钮式链接');
        assert.equal(await page.locator('.hero-float').count(), 0, '首屏白色方向浮层应已移除');
        assert.equal(await page.locator('.directions-section').count(), 0, '首页“三个方向”整块应已移除');
        assert.equal(await page.getByRole('heading', { name: '三个方向，不同的证据。' }).count(), 0, '首页不应再显示“三个方向”标题');
        const artCaption = (await page.locator('.hero-art-caption').innerText()).replace(/\s+/g, ' ').trim();
        assert.ok(artCaption.includes('AI × PRODUCT × OPERATION'), `首页图片英文应已改为 AI × PRODUCT × OPERATION：${artCaption}`);
        assert.ok(!artCaption.includes('站点氛围素材'), '站点氛围素材说明应已删除');
        const sectionClasses = await page.locator('main > section').evaluateAll((els) => els.map((el) => el.className));
        const at = (name) => sectionClasses.findIndex((value) => value.includes(name));
        assert.ok(at('home-about-section') < at('featured-section') && at('featured-section') < at('account-section') && at('account-section') < at('home-resume-section'), `首页区块顺序不对：${sectionClasses.join(' | ')}`);
        assert.equal(await page.locator('#account-section-title').innerText(), '账号运营');
        const allWorksLink = page.locator('.featured-section .section-heading a');
        assert.equal((await allWorksLink.innerText()).replace(/\s+/g, ' ').trim(), '查看全部作品 →');
        assert.equal(await allWorksLink.getAttribute('href'), '/zhaoyidi-portfolio/ai/');
        assert.equal(await page.locator('.account-teaser').count(), 3);
        assert.equal(await page.locator('.account-teaser').first().getAttribute('href'), '/zhaoyidi-portfolio/account/#account-xhs-edu');
        const allAccountLink = page.locator('.account-section .section-heading a');
        assert.equal((await allAccountLink.innerText()).replace(/\s+/g, ' ').trim(), '查看全部账号运营数据 →');
        assert.equal(await allAccountLink.getAttribute('href'), '/zhaoyidi-portfolio/account/');
        const closingPanel = page.locator('.closing-panel');
        assert.equal((await closingPanel.locator('h2').innerText()).trim(), '想为自己争取一份机会，请看看我的简历吧~');
        assert.equal(await closingPanel.locator('.closing-copy p:not(.eyebrow)').count(), 0, '首页简历区说明段应已删除');
        assert.equal((await closingPanel.innerText()).includes('这里是第一阶段的 AI 方向作品档案'), false);
        const closingLink = closingPanel.locator('.closing-copy .text-link');
        assert.equal((await closingLink.innerText()).trim(), '查看实习经历 →');
        assert.equal(await closingLink.getAttribute('href'), '/zhaoyidi-portfolio/experience/');
        assert.equal(await closingPanel.locator('.resume-quicklink').count(), 2, '首页简历区应只保留两份方向简历');
        assert.equal((await closingPanel.locator('.resume-quicklinks').innerText()).includes('初高中数学与教育'), false);
        assert.equal((await page.locator('.home-hero .hero-intro').innerText()).trim(), '我是赵一迪，上海理工大学数据科学与大数据技术专业本科生，大四在读。做过本地 AI 插件、AR手部穴位交互和基金量化建模与回测，也在持续做内容运营。');
        const aboutPanel = page.locator('.about-panel');
        assert.ok((await aboutPanel.innerText()).includes('上海理工大学数据科学与大数据技术本科生，喜欢把想法做成可运行的工具，也在尝试账号和内容运营。'));
        assert.equal(await aboutPanel.locator('.about-quote').count(), 0, '首页关于我引语模块应已删除');
        assert.equal((await aboutPanel.innerText()).includes('把动作、结果和边界都写清楚'), false);
        const aboutMore = aboutPanel.locator('.about-panel-copy .text-link');
        assert.equal((await aboutMore.innerText()).replace(/\s+/g, ' ').trim(), '更多关于我、技能和兴趣特长 →');
        assert.equal(await aboutMore.getAttribute('href'), '/zhaoyidi-portfolio/about/');
        const accountTeasers = await page.locator('.account-teaser').allTextContents();
        assert.ok(accountTeasers[0].includes('数据来自37篇公开作品'));
        assert.ok(accountTeasers[1].includes('数据来自9篇公开作品'));
        assert.ok(accountTeasers[2].includes('数据来自10条公开作品'));
        const cardMoreTexts = await page.locator('.project-grid-home .project-card-more').evaluateAll((items) => items.map((item) => (item.textContent || '').replace(/\s+/g, ' ').trim()));
        assert.ok(cardMoreTexts.length > 0 && cardMoreTexts.every((text) => text === '查看该作品更多内容 →'), `代表作品卡片链接文案不对：${cardMoreTexts.join(' | ')}`);
        assert.equal((await page.locator('.footer-intro').innerText()).trim(), '欢迎查收我的这份 AI 应用开发、内容运营的作品档案');
        assert.ok((await page.locator('.footer-bottom').innerText()).includes('如果对我感兴趣的话，请联系我的邮箱吧~'));
        const footerCols = page.locator('.footer-top .footer-col');
        const footerIndexLabels = (await footerCols.nth(0).locator('a').allTextContents()).map((text) => text.trim());
        assert.deepEqual(footerIndexLabels, ['关于我', '实习经历', 'AI作品档案', '账号运营']);
        assert.deepEqual(await footerCols.nth(0).locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))), ['/zhaoyidi-portfolio/about/', '/zhaoyidi-portfolio/experience/', '/zhaoyidi-portfolio/ai/', '/zhaoyidi-portfolio/account/']);
        const contactColumn = footerCols.nth(1);
        assert.equal((await contactColumn.locator('.footer-contact-label').innerText()).trim(), '邮箱：');
        assert.deepEqual((await contactColumn.locator('a').allTextContents()).map((text) => text.trim()), ['yd_zhao0916@163.com', '简历']);
        const contactLabelBox = await contactColumn.locator('.footer-contact-label').boundingBox();
        const contactEmailBox = await contactColumn.locator('a').first().boundingBox();
        assert.ok(contactLabelBox && contactEmailBox && contactEmailBox.y >= contactLabelBox.y + contactLabelBox.height - 1, '邮箱标签和邮箱地址应分成两行');
      }
    }
    checks += 1;
  }
}
console.log(`✓ 静态站在 ${widths.length} 个宽度下检查 ${checks} 次：页面 200、无横向溢出、单 h1、全部真实图片已加载、canonical 正确`);
assert.deepEqual(failedRequests, [], `有资源请求失败：${failedRequests.join('; ')}`);
console.log('✓ 所有页面资源请求成功（CSS、字体、氛围图等）');

// 移动菜单
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(preview + '/', { waitUntil: 'networkidle' });
await page.locator('.menu-toggle').click();
assert.equal(await page.locator('#mobile-menu').evaluate((el) => el.hasAttribute('open')), true);
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.querySelector('#mobile-menu')?.hasAttribute('open'));
assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('menu-toggle')), true);
console.log('✓ 静态站移动菜单、Esc 关闭、焦点恢复');

// 筛选 + URL 状态 + 刷新
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(preview + '/work/', { waitUntil: 'networkidle' });
await page.locator('[data-filter="data"]').click();
await page.waitForFunction(() => (document.getElementById('visible-count')?.textContent || '') === '1');
assert.ok(page.url().includes('field=data'));
assert.equal(await page.locator('.work-item:visible').count(), 1);
await page.reload({ waitUntil: 'networkidle' });
assert.equal(await page.locator('.work-item:visible').count(), 1);
await page.locator('[data-filter="all"]').click();
assert.equal(await page.locator('.work-item:visible').count(), 5);
console.log('✓ 静态站作品筛选、?field=data 状态、刷新保留');

// 账号运营入口与完整页面
await page.goto(preview + '/account/', { waitUntil: 'networkidle' });
assert.equal((await page.locator('h1').innerText()).trim(), '个人账号运营成果');
assert.equal(await page.locator('.account-report').count(), 3);
assert.equal(await page.locator('.account-report .metric-card').count(), 10, '三个账号详情指标卡应只剩 10 张');
const numericStyle = await page.locator('.account-report .metric-value').first().evaluate((el) => ({ variant: getComputedStyle(el).fontVariantNumeric, features: getComputedStyle(el).fontFeatureSettings }));
assert.ok(numericStyle.variant.includes('lining-nums') && numericStyle.variant.includes('tabular-nums'), `数字应使用等高对齐字体：${JSON.stringify(numericStyle)}`);
for (const accountId of ['account-xhs-edu', 'account-xhs-interest', 'account-douyin']) {
  assert.equal(await page.locator('#' + accountId).count(), 1, `缺少账号区块 ${accountId}`);
}
assert.equal((await page.locator('.account-report').first().innerText()).includes('口径与边界'), false, '账号运营页口径与边界模块应已删除');
assert.equal(await page.locator('.account-report .account-insight').count(), 3, '每个账号只保留一个样本观察模块');
assert.equal(await page.locator('.account-report .account-insight-grid').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length), 1, '样本观察模块应横向占满整行');
assert.deepEqual(await page.locator('.account-report').evaluateAll((reports) => reports.map((report) => report.querySelectorAll('.account-observation-list li').length)), [2, 3, 2], '教育号与短视频号各应删掉一条样本观察');
const accountPageText = await page.locator('main').innerText();
for (const removed of [
  '仅为公开主页可见样本，不是账号全量或后台曝光。',
  '主页另显示“获赞与收藏约2万”，为包含收藏的约数，不与样本点赞混用。',
  '是样本观察，不是全量互动率、后台指标或因果提升。',
  '“爆文率”仅为该公开样本的浏览阈值口径，不代表账号全量、平台推荐机制或因果效果。',
  '这里只陈述公开样本中的差异，不把它写成“调整选题后带来增长”的因果实验。',
  '不是账号历史全量，不含私密笔记与未显示完整数据的条目。',
  '主页约 2 万“获赞与收藏”包含收藏，是另一口径，不与样本点赞混用。',
  '是样本内的加权口径，不是账号全量、关注转化或成交率。',
  '是「酒酒酒」9 篇完整样本中的最高单篇浏览；单篇突出不代表整体互动质量，其他样本同样纳入账号数据。',
  '数值按页面约数记录，不是后台精确播放，不含私密作品。',
  '不把约数当精确个位数，也不将抖音与小红书混算互动率。',
  '抖音公开页不展示单条获赞，因此不计算单条赞比，也不与小红书样本混算互动率。',
]) {
  assert.equal(accountPageText.includes(removed), false, `账号页不应再出现：${removed}`);
}
assert.equal(accountPageText.includes('抖音主页获赞'), false, '抖音主页获赞卡片应已删除');
assert.equal(accountPageText.includes('抖音主页粉丝'), false, '抖音主页粉丝卡片应已删除');
assert.equal(await page.locator('#account-douyin .account-metric-grid .metric-card').count(), 2, '短视频号应只保留播放量两张指标卡');
assert.equal(await page.locator('.account-hero .page-lede').count(), 0, '账号页首屏引导段应已删除');
assert.equal(await page.locator('.account-callout').count(), 0, '账号页合计口径模块应已删除');
assert.equal(await page.locator('.account-reports-section .section-aside').count(), 0, '三个账号标题旁的口径说明应已删除');
assert.equal(await page.locator('.account-media-gallery').count(), 3, '三个账号右上角都应新增图片展示模块');
assert.deepEqual(await page.locator('.account-media-gallery').evaluateAll((items) => items.map((el) => el.querySelectorAll('.account-media-slot').length)), [4, 4, 4], '每个账号应留四个图片空位');
assert.deepEqual(await page.locator('.account-media-gallery').evaluateAll((items) => items.map((el) => el.querySelectorAll('img').length)), [4, 4, 2], '三个账号应分别显示 4、4、2 张对应截图，短视频号剩余两个空位');
assert.equal(await page.locator('.account-hero .page-hero-stamp').count(), 0, '账号页旧圆形印章应已替换');
assert.equal(await page.locator('.account-hero .page-hero-art > img').count(), 1, '账号页应使用艺术拼贴背景印章');
assert.equal(await page.locator('.account-hero .page-hero-art-copy').count(), 0, '账号页艺术印章圆心里不应再有文字');
assert.equal((await page.locator('.account-hero .page-hero-art').innerText()).trim(), '', '账号页艺术印章应为纯拼贴图案');
assert.equal(await page.locator('.account-media-gallery a.is-filled[href]').count(), 10);
assert.ok((await page.locator('.account-summary-section').innerText()).includes('90 万'), '账号总览指标应显示 90 万');
assert.equal((await page.locator('.account-summary-section').innerText()).includes('81.3'), false, '账号总览不应再显示旧的 81.3 万');
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(preview + '/account/', { waitUntil: 'networkidle' });
const mobileGallerySize = await page.locator('.account-media-gallery').first().evaluate((el) => ({
  galleryWidth: el.getBoundingClientRect().width,
  slotWidth: el.querySelector('.account-media-slot')?.getBoundingClientRect().width || 0,
  slotHeight: el.querySelector('.account-media-slot')?.getBoundingClientRect().height || 0,
}));
assert.ok(mobileGallerySize.galleryWidth >= 200, `手机端账号图片区宽度异常：${JSON.stringify(mobileGallerySize)}`);
assert.ok(mobileGallerySize.slotWidth >= 45 && mobileGallerySize.slotHeight >= 35, `手机端账号图片缩略图尺寸异常：${JSON.stringify(mobileGallerySize)}`);
for (const accountId of ['account-xhs-edu', 'account-xhs-interest', 'account-douyin']) {
  await page.locator('#' + accountId).scrollIntoViewIfNeeded();
  await page.waitForFunction(
    (selector) => [...document.querySelectorAll(selector)].every((img) => img.complete && img.naturalWidth > 0),
    `#${accountId} .account-media-gallery img`,
    { timeout: 15000 },
  );
}
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(preview + '/about/', { waitUntil: 'networkidle' });
assert.equal((await page.locator('.about-hero .page-lede').innerText()).trim(), '上海理工大学数据科学与大数据技术本科生，喜欢把想法做成可运行的工具，也在尝试账号和内容运营。');
assert.equal((await page.locator('#story h2').innerText()).trim(), '做个简单的自我介绍啦~');
assert.equal((await page.locator('#credentials h2').innerText()).trim(), '资格证书');
assert.equal(await page.locator('#credentials .credential-card').count(), 1);
assert.ok((await page.locator('#credentials').innerText()).includes('C1 驾照'));
assert.equal((await page.locator('#credentials').innerText()).includes('C2 驾照'), false);
assert.equal(await page.locator('.about-contact-panel .btn-primary').getAttribute('href'), 'https://mail.163.com/');
const styleParas = await page.locator('.working-card p').evaluateAll((items) => items.map((item) => ({ whiteSpace: getComputedStyle(item).whiteSpace, text: item.textContent || '' })));
assert.equal(styleParas.length, 3);
assert.ok(styleParas.every((item) => item.whiteSpace === 'pre-line' && item.text.includes('\n\n')), '工作方式应分段显示');
assert.equal((await page.locator('.about-side a[href="#story"]').innerText()).trim(), '自我介绍');
assert.equal((await page.locator('.about-side a[href="#credentials"]').innerText()).trim(), '资格证书');
assert.equal((await page.locator('.about-side').innerText()).includes('证书与竞赛'), false);
assert.equal((await page.locator('#credentials').innerText()).includes('学科竞赛'), false);
assert.equal(await page.locator('#data-notes').count(), 0, '关于页数据口径说明模块应已删除');
assert.equal(await page.locator('.about-side a[href="#data-notes"]').count(), 0, '关于页右侧导航的数据口径项应已删除');
assert.equal(await page.locator('#contact .story-section-lede').count(), 0, '联系与简历的公开联系方式说明应已删除');
assert.equal((await page.locator('#contact').innerText()).includes('不展示手机号'), false);
assert.equal(await page.locator('.about-resume-links a').count(), 2, '联系区应只保留 AI 与内容运营两份简历');
assert.equal((await page.locator('.about-resume-links').innerText()).includes('初高中数学与教育'), false);
assert.equal(await page.locator('.site-footer a').evaluateAll((links) => links.some((link) => (link.getAttribute('href') || '').includes('#data-notes'))), false, '页脚不应再链接到被删除的数据口径说明');
await page.goto(preview + '/experience/', { waitUntil: 'networkidle' });
assert.equal((await page.locator('.experience-hero h1').innerText()).trim(), '从需求出发，到实践落地');
assert.equal(await page.locator('.experience-hero .page-lede').count(), 0, '经历页首屏介绍段应已删除');
assert.equal(await page.locator('.experience-hero .page-hero-stamp').count(), 0, '经历页首屏 Work 图标应已去除');
assert.equal((await page.locator('.experience-hero').innerText()).includes('两段经历'), false);
assert.equal(await page.locator('.anchor-pills a').evaluateAll((links) => links.some((link) => (link.textContent || '').includes('教学方向简历'))), false, '经历页首屏不应再有教学方向简历链接');
assert.equal(await page.locator('.anchor-pills a[href="/zhaoyidi-portfolio/resume/#teaching"]').count(), 0);
assert.equal(await page.locator('main a[href="/zhaoyidi-portfolio/resume/#teaching"]').count(), 0, '经历页不应再有教学方向简历链接');
assert.equal((await page.locator('main').innerText()).includes('教学方向简历'), false);
const firstExperience = page.locator('.experience-case').first();
const firstExperienceText = await firstExperience.innerText();
assert.ok(firstExperienceText.includes('AI 应用开发实习生'), '实习经历应改为 AI 应用开发实习');
assert.ok(firstExperienceText.includes('Hello Kitty 易混词库'), '实习经历应围绕 Hello Kitty 易混词库');
assert.equal(firstExperienceText.includes('独立负责小红书选题'), false, '不应保留旧的新媒体运营实习内容');
assert.equal(firstExperienceText.includes('私域承接'), false);
const experienceTags = await firstExperience.locator('.tag').allTextContents();
assert.deepEqual(experienceTags.map((tag) => tag.trim()), ['HTML / CSS / JavaScript', '交互设计', '学习工具', '本地存储', 'AI 应用开发']);
assert.ok((await page.locator('.anchor-pills').innerText()).replace(/\s+/g, ' ').includes('01 上海厚载 前端开发实习生'));
const contactPanel = page.locator('.contact-panel');
assert.equal((await contactPanel.locator('h2').innerText()).trim(), '想继续看我的完整作品与账号运营成果？');
assert.equal(await contactPanel.locator('p:not(.eyebrow)').count(), 0, '底部引导说明段应已删除');
assert.equal((await contactPanel.innerText()).includes('可以继续查看代表作品，或直接进入简历页选择对应方向的材料。'), false);
assert.equal((await contactPanel.locator('.contact-actions a').last().innerText()).replace(/\s+/g, ' ').trim(), '查看运营成果 →');
assert.equal(await contactPanel.locator('.contact-actions a').last().getAttribute('href'), '/zhaoyidi-portfolio/account/');
assert.equal((await contactPanel.locator('.contact-actions a').first().innerText()).replace(/\s+/g, ' ').trim(), '查看代表作品 →');
assert.equal(await contactPanel.locator('.contact-actions a').first().getAttribute('href'), '/zhaoyidi-portfolio/ai/');
assert.equal((await firstExperience.innerText()).includes('边界与口径'), false, 'AI 实习经历页的边界与口径模块应已删除');
assert.equal((await firstExperience.innerText()).includes('限制与说明'), false, 'AI 实习经历页的限制与说明模块应已删除');
assert.equal(await firstExperience.locator('.boundary-grid-single .boundary-card').count(), 1, '个人贡献模块应保留并占据整行');
assert.ok((await page.locator('.experience-next-section .contact-panel').innerText()).includes('查看运营成果'));
assert.equal(await page.locator('.experience-hero-aside').count(), 1, '经历页首屏应有一张主图');
assert.equal(await page.locator('.experience-hero-image img').count(), 1);
const productLink = page.locator('.experience-hero-link');
assert.equal((await productLink.innerText()).replace(/\s+/g, ' ').trim(), '查看该实习相关的产品图片 →');
assert.equal(await productLink.getAttribute('href'), '/zhaoyidi-portfolio/experience/product/');
await page.goto(preview + '/experience/product/', { waitUntil: 'networkidle' });
assert.equal((await page.locator('h1').innerText()).trim(), 'Hello Kitty 易混词库');
assert.equal(await page.locator('.product-gallery-hero .page-lede').count(), 0, '产品详情页顶部的四图说明应已删除');
assert.equal(await page.locator('.product-slide').count(), 4);
const slideCaptions = await page.locator('.product-slide-caption').evaluateAll((items) => items.map((item) => (item.textContent || '').replace(/\s+/g, '').trim()));
assert.deepEqual(slideCaptions, ['01卡片翻转', '02删除单词', '03添加单词', '04搜索单词']);
assert.equal(await page.locator('.product-slide img').count(), 4, '产品图片详情页应显示四张图片');
assert.equal(await page.locator('.product-slide img').evaluateAll((imgs) => imgs.every((img) => img.complete && img.naturalWidth > 0)), true);
await page.goto(preview + '/ai/', { waitUntil: 'networkidle' });
assert.equal((await page.locator('.direction-hero').innerText()).includes('查看旗舰项目'), false, 'AI 方向首屏不应再有查看旗舰项目链接');
assert.equal(await page.locator('.direction-hero .metric-grid').count(), 0, 'AI 方向首屏的三张指标卡应已移除');
assert.equal(await page.locator('.direction-hero .hero-actions .btn').count(), 1);
assert.ok((await page.locator('.direction-hero .hero-actions').innerText()).includes('下载 AI 方向简历 PDF'));
assert.equal((await page.locator('.direction-hero h1').innerText()).trim(), '把重复流程，做成能运行、可复用、可保存的本地工具。');
assert.deepEqual((await page.locator('.aside-points strong').allTextContents()).map((text) => text.trim()), ['能运行', '可复用', '可保存']);
assert.equal(await page.locator('.flagship-section .section-aside').count(), 0, 'AI 方向旗舰区旁注应已删除');
assert.equal(await page.locator('.contact-section .btn-primary').getAttribute('href'), 'https://mail.163.com/');
assert.equal((await page.locator('.contact-section .contact-panel p:not(.eyebrow)').innerText()).trim(), '可以先看看我的AI作品档案，再下载我的简历。');
assert.equal((await page.locator('.contact-section .contact-panel').innerText()).includes('联系邮箱是唯一公开联系方式'), false);
await page.goto(preview + '/work/dsh-boss-autopilot/', { waitUntil: 'networkidle' });
const dshProjectText = await page.locator('main').innerText();
assert.equal(await page.locator('.story-quote').filter({ hasText: '口径说明' }).count(), 0, 'DSH 项目口径说明引用块应已删除');
assert.equal(dshProjectText.includes('也不是商业化产品的用户数据'), false);
assert.equal(dshProjectText.includes('本地台账累计确认的沟通次数、覆盖企业与招呼语匹配情况'), false, '结果与验证引导段应已删除');
assert.ok(dshProjectText.includes('9 个 · 27 秒'));
assert.ok(dshProjectText.includes('10 个新目标批次中，刷新后 9 个由插件成功确认，共 27 秒、平均 3秒/个。'));
assert.equal(dshProjectText.includes('属于个人项目本地运行记录'), false, '沟通次数指标不应再带本地运行记录免责声明');
assert.equal(dshProjectText.includes('是本地记录口径，不代表平台全量'), false, '招呼语指标不应再带本地记录口径说明');
assert.equal(dshProjectText.includes('个人贡献'), false, 'DSH 项目个人贡献模块应已删除');
assert.equal(dshProjectText.includes('团队边界与归属'), false, 'DSH 项目团队边界模块应已删除');
assert.equal(dshProjectText.includes('复盘与下一步'), false, 'DSH 项目复盘与下一步模块应已删除');
assert.equal(await page.locator('#review').count(), 0);
assert.ok(dshProjectText.includes('如果对我感兴趣的话，请联系我的邮箱吧~'));
assert.equal(await page.locator('.project-contact-panel .btn-primary').getAttribute('href'), 'https://mail.163.com/');
assert.equal((await page.locator('.project-next-card-next strong').innerText()).trim(), '明穴智疗——AR 中医穴位交互系统', 'DSH 的下一个项目应按照项目列表顺序指向 AR 穴位');
await page.goto(preview + '/work/hello-kitty-wordbook/', { waitUntil: 'networkidle' });
assert.ok((await page.locator('.project-meta').innerText()).includes('2026.09-2026.12'));
assert.equal((await page.locator('main').innerText()).includes('2026（实习期间）'), false);
assert.equal((await page.locator('.project-next-card:not(.project-next-card-next) strong').innerText()).trim(), '明穴智疗——AR 中医穴位交互系统', 'Hello Kitty 的上一个项目应是 AR 穴位');
assert.equal((await page.locator('.project-next-card-next strong').innerText()).trim(), '桌面边缘泛光状态灯', 'Hello Kitty 的下一个项目应是桌面边缘泛光状态灯');
assert.equal(await page.locator('.project-hero .project-link-chip').getAttribute('href'), '/zhaoyidi-portfolio/wordbook/');
assert.ok((await page.locator('.project-hero .project-link-chip').innerText()).includes('打开 Hello Kitty 易混词库'));
const kittyProjectText = await page.locator('main').innerText();
assert.equal(kittyProjectText.includes('这些是交互路径事实，不是实测提效百分比。'), false, 'Hello Kitty 项目的交互路径附注应已删除');
assert.equal(kittyProjectText.includes('0.6 秒是过渡参数，不是学习效果。'), false, 'Hello Kitty 项目的范围说明引用块应已删除');
assert.equal(await page.locator('.story-quote').count(), 0);
assert.equal(kittyProjectText.includes('没有真实用户测试或对照实验。'), false, 'Hello Kitty 结果引导中的旧附注应已删除');
assert.equal(kittyProjectText.includes('团队边界与归属'), false, 'Hello Kitty 的团队边界与归属模块应已删除');
assert.equal(kittyProjectText.includes('没有真实用户测试或后端统计；'), false, 'Hello Kitty 的限制与反思旧开头应已删除');
assert.ok(kittyProjectText.includes('不能写用户数、学习提分率、平均提分或留存率。现有实现仅支持新建词组、追加与删除，不支持修改已有词条。'), 'Hello Kitty 的限制与反思应使用新的完整文案');
assert.equal(await page.locator('.boundary-grid-single').count(), 1, '团队边界删除后个人贡献应占满整行');
await page.goto(preview + '/wordbook/', { waitUntil: 'networkidle' });
assert.equal((await page.title()).trim(), 'Hello Kitty 易混词库');
assert.equal(await page.locator('#searchInput').count(), 1, '线上词库应可直接交互使用');
assert.equal(await page.locator('#themeToggle').count(), 1);
await page.goto(preview + '/work/mingxue-acupoint-ar/', { waitUntil: 'networkidle' });
const arProjectText = await page.locator('main').innerText();
assert.equal(arProjectText.includes('验证口径'), false, 'AR 项目的验证口径模块应已删除');
assert.equal(arProjectText.includes('属于该小样本上的教学演示验证，不等同临床准确率或泛化率。'), false, 'AR 验证指标附注应已删除');
assert.equal(arProjectText.includes('项目定位为教学演示，不作临床依据。'), false, 'AR 症状指标附注应已删除');
assert.equal(arProjectText.includes('教学演示，非临床准确率'), false, 'AR 验证指标摘要不应再带旧附注');
assert.ok(arProjectText.includes('合计 19/22（86.4%）在设定像素容差内。'));
assert.ok(arProjectText.includes('并含 12 时辰×12 经络的时钟映射。'));
await page.goto(preview + '/work/desktop-edge-glow/', { waitUntil: 'networkidle' });
const glowProjectText = await page.locator('main').innerText();
assert.ok(glowProjectText.includes('逻辑状态 4 个：运行、完成、异常、空闲；颜色反馈 3 种：运行黄、完成绿、异常红。'));
assert.ok(glowProjectText.includes('model-sign-in-required、agent/request-error。'));
assert.ok(glowProjectText.includes('另有 1 MiB 日志轮转。'));
assert.equal(glowProjectText.includes('由源码和本地 Node 状态序列验证'), false);
assert.equal(glowProjectText.includes('这是功能机制，不是用户满意度或提效结果'), false);
assert.equal(glowProjectText.includes('没有对照实验，不写提效百分比、满意度或延迟改善毫秒数。'), false);
assert.equal(glowProjectText.includes('本地运行日志观察到运行、完成、异常、空闲之间的真实切换'), false, '状态与反馈模块中的本地日志附注应已删除');
assert.equal(glowProjectText.includes('这些是个人插件运行记录，不是外部用户实验或提效证据。'), false);
assert.equal(glowProjectText.includes('团队边界与归属'), false, '桌面泛光项目的团队边界与归属模块应已删除');
await page.goto(preview + '/work/fitetf-data-pipeline/', { waitUntil: 'networkidle' });
const fitProjectText = await page.locator('main').innerText();
assert.ok(fitProjectText.includes('项目负责人'));
assert.ok(fitProjectText.includes('经典回测'));
assert.ok(fitProjectText.includes('该结果来自我构建的模型'));
assert.equal(fitProjectText.includes('项目成员'), false, 'FitETF 不应再显示项目成员身份');
assert.equal(fitProjectText.includes('个人独立建模'), false, 'FitETF 不应再出现非本人建模的表述');
assert.equal(fitProjectText.includes('个人贡献只在数据工程'), false);
assert.equal(fitProjectText.includes('属于项目团队'), false);

// 项目目录
await page.goto(preview + '/work/mingxue-acupoint-ar/', { waitUntil: 'networkidle' });
await page.locator('.project-toc a[href="#background"]').click();
await page.waitForTimeout(700);
assert.ok(await page.locator('.project-toc a[href="#background"]').evaluate((el) => el.classList.contains('is-active')));
console.log('✓ 静态站项目目录跳转与滚动高亮');

// 所有站内链接/资源 + 两份 PDF
const visited = new Set();
for (const route of routeList) {
  await page.goto(preview + route, { waitUntil: 'domcontentloaded' });
  const hrefs = await page.locator('a[href]').evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href') || ''));
  for (const href of hrefs) {
    if (href.startsWith('#') || href.startsWith('mailto:') || !href.startsWith(basePath + '/')) continue;
    const target = new URL(href, preview + '/').pathname;
    visited.add(target);
  }
}
for (const target of visited) {
  const response = await page.request.get('http://127.0.0.1:4173' + target);
  assert.equal(response.status(), 200, `static link ${target}`);
}
console.log(`✓ 静态站 ${visited.size} 个站内链接全部 200`);

await page.goto(preview + '/resume/', { waitUntil: 'networkidle' });
assert.equal((await page.locator('.page-hero h1').innerText()).trim(), '对我某方面感兴趣的话，可以下载我对应的简历哦');
assert.equal(await page.locator('.page-hero .page-lede').count(), 0, '简历页旧介绍段应已删除');
assert.equal((await page.locator('main').innerText()).includes('两份简历事实同源'), false);
assert.equal((await page.locator('main').innerText()).includes('关于公开版本'), false, '简历页关于公开版本模块应已删除');
assert.equal(await page.locator('.resume-privacy').count(), 0);
assert.equal(await page.locator('.page-hero .page-hero-stamp').count(), 0, '简历页旧 PDF 圆形印章应已替换');
assert.equal(await page.locator('.page-hero .page-hero-art > img').count(), 1, '简历页应使用艺术拼贴背景印章');
assert.equal(await page.locator('.page-hero .page-hero-art-copy').count(), 0, '简历页艺术印章圆心里不应再有文字');
assert.equal((await page.locator('.page-hero .page-hero-art').innerText()).trim(), '', '简历页艺术印章应为纯拼贴图案');
assert.equal(await page.locator('.resume-card').count(), 2, '简历页应只保留两份简历');
assert.equal(await page.locator('#teaching').count(), 0, '初高中数学教师方向简历应已删除');
const resumeCardTexts = await page.locator('.resume-card').allInnerTexts();
assert.ok(resumeCardTexts[0].includes('赵一迪_AI应用开发_可随时到岗.pdf'));
assert.ok(resumeCardTexts[1].includes('赵一迪_新媒体运营_可随时到岗.pdf'));
assert.equal((await page.locator('main').innerText()).includes('初高中数学教师 / 教育方向'), false);

const resumePageResponse = await page.request.get(preview + '/resume/');
const resumeHtml = await resumePageResponse.text();
const pdfHrefs = [...new Set([...resumeHtml.matchAll(/href="([^"]*resumes\/resume-[^"]+\.pdf)"/g)].map((match) => match[1]))];
assert.deepEqual(pdfHrefs.map((href) => href.split('/').pop()).sort(), ['resume-ai.pdf', 'resume-media.pdf']);
for (const href of pdfHrefs) {
  const response = await page.request.get('http://127.0.0.1:4173' + href);
  assert.equal(response.status(), 200);
  assert.equal((await response.body()).subarray(0, 5).toString(), '%PDF-');
}
console.log('✓ 两份静态 PDF 下载地址互不混淆，均可返回有效 PDF');

// sitemap / robots / 404 / 无后台
const robots = await (await page.request.get(preview + '/robots.txt')).text();
assert.ok(robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`));
const sitemap = await (await page.request.get(preview + '/sitemap.xml')).text();
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.ok(locs.length >= 11);
assert.ok(locs.every((url) => url.startsWith(siteUrl + '/')));
assert.ok(locs.every((url) => !url.includes('/admin') && !url.includes('/api')));
const missing = await page.request.get(preview + '/definitely-not-a-page/');
assert.equal(missing.status(), 404);
assert.ok((await missing.text()).includes('页面未找到') || (await missing.text()).includes('404'));
const adminProbe = await page.request.get(preview + '/admin');
assert.equal(adminProbe.status(), 404, '静态站不应包含后台');
console.log('✓ robots/sitemap 指向 GitHub Pages 完整地址；无 admin/API；未知页 404');

assert.deepEqual(errors, [], `浏览器错误：${errors.join('; ')}`);
console.log('PAGES STATIC QA PASSED');
await browser.close();
