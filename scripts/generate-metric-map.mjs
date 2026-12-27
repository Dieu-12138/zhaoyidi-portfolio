import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, 'data'));
const store = JSON.parse(fs.readFileSync(path.join(dataDir, 'drafts', 'store.json'), 'utf8'));
const esc = (value) => String(value ?? '').replaceAll('|', '\\|').replace(/\r?\n/g, ' ');
const usages = (id) => {
  const out = [];
  for (const direction of store.directions) {
    if (direction.heroMetricIds.includes(id)) out.push(`方向首屏：${direction.shortLabel}`);
    if (direction.proofMetricId === id) out.push(`首页入口卡：${direction.shortLabel}`);
  }
  for (const project of store.projects) {
    if (project.metricIds.includes(id)) out.push(`项目数字卡：${project.title}`);
    for (const block of project.blocks) if (block.type === 'stat' && block.metricId === id) out.push(`正文数据卡：${project.title}`);
  }
  for (const exp of store.experiences) {
    if (exp.metricIds.includes(id)) out.push(`经历数字卡：${exp.org}`);
    for (const item of exp.cases) if (item.metricId === id) out.push(`教学案例：${item.title}`);
  }
  return out;
};
const lines = [
  '# 展示数字 → 数据源字段映射',
  '',
  `> 生成时间：${new Date().toISOString()}；来源：\`data/drafts/store.json\` 中的 \`metrics\` 登记表。`,
  '> 每个公开结果数字只在此处维护一次；首页、方向页、卡片、详情页、经历页引用同一个 `metric.id`。如果修改了数据，请重新运行 `node scripts/generate-metric-map.mjs`。',
  '',
  '## 字段对应关系',
  '',
  '| 页面位置 | 读取字段 | 说明 |',
  '|---|---|---|',
  '| 数字卡 / 项目卡片 / 方向首屏 | `metricIds[]` / `heroMetricIds[]` → `metrics[].value`、`label`、`summary`、`note`、`attribution` | 页面不存数字副本 |',
  '| 首页方向入口卡 | `direction.proofMetricId` → 同一条指标 | 与项目卡同源 |',
  '| 教学案例 | `experience.cases[].metricId` → 同一条指标 | 四项原始结果不合并平均 |',
  '| 数据口径说明 | `metrics[]` 全量 + `sourceRef` / `snapshotDate` | 公开于 `/about/#data-notes` |',
  '| 内部复核 | `metrics[].sourceQuote` | 后台可见，不直接展示引文 |',
  '',
  '## 全量数字登记表',
  '',
  '| # | 指标 ID | 页面显示值 | 含义 | 口径 / 样本 / 归属（完整原文） | 来源定位 | 引用位置 |',
  '|---:|---|---|---|---|---|---|',
  ...store.metrics.map((m, i) => `| ${i + 1} | \`${esc(m.id)}\` | ${esc(m.value)} | ${esc(m.label)} | ${esc(m.note)} | ${esc(m.sourceRef)}${m.snapshotDate ? `（记录 ${esc(m.snapshotDate)}）` : ''} | ${esc(usages(m.id).join('；') || '未被页面引用')} |`),
  '',
  '## 归属与口径警示（实现层面）',
  '',
  '- `m-boss-*`：数字来自本地运行台账和测试批次；不是 Offer 数、面试数、录用率或商业化用户数据。',
  '- `m-ar-validation`：19/22 是 3 穴 22 张样本图在设定像素容差内的通过数，不等同临床准确率或泛化率。',
  '- `m-fit-retention`：个人负责数据工程；`m-fit-r2`、`m-fit-days` 是项目/团队模型结果，单基金、样本内，不是个人独立建模或投资收益。',
  '- `m-kitty-*`：为交付物规模与功能覆盖；没有用户测试、提分率或留存率。',
  '- `m-glow-*`：为源码与本地状态序列验证；没有提效百分比、满意度或延迟对照实验。',
  '- `m-matrix-views`、`m-edu-like-view`：2026-12-27 公开主页样本，不是账号全量或后台曝光；B 站 8 万+ 未并入矩阵。',
  '- `m-houzai-*`：实习结果；私域引流不是成交/到岗人数，公开浏览不能与私域累计相除计算转化率。',
  '- 教培四项原始结果满分制不同，不计算四项均值或统一提分率；英语案例与部分教学动作来自本人公开笔记自述，没有课时记录或成绩单原件。',
  '- 计算机等级考试、教师资格等证书状态按原始事实底稿显示，不拔高为“已取得教师资格证”；竞赛未注明的奖项级别不补写。',
  '',
  '> 人工复核路径：三份最新量化终稿简历、`量化成果证据表.md`、`赵一迪_STAR经历素材库.docx`。本映射不改变任何原始数字口径。',
  '',
];
const outDir = path.join(root, 'docs');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'METRIC_MAP.md'), lines.join('\n'), 'utf8');
console.log(`已生成 docs/METRIC_MAP.md：${store.metrics.length} 项指标`);
