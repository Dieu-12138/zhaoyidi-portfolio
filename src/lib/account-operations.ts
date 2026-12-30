export interface AccountOperation {
  id: string;
  platform: string;
  handle: string;
  title: string;
  role: string;
  focus: string;
  intro: string;
  headlineMetricId: string;
  metricIds: string[];
  observations: string[];
  boundary: string;
  images?: { src: string; alt: string }[];
}

export const ACCOUNT_OPERATIONS: AccountOperation[] = [
  {
    id: 'xhs-edu',
    platform: '小红书',
    handle: '次元慢奏曲_（上学版）',
    title: '教育号',
    role: '内容创作者',
    focus: '家教、兼职与英语学习',
    intro: '围绕大学生家教、兼职与英语学习持续输出经验型笔记；从公开样本逐篇记录浏览与点赞，用赞比复盘选题和表达。',
    headlineMetricId: 'm-edu-like-view',
    metricIds: ['m-edu-views', 'm-edu-likes', 'm-edu-like-view', 'm-edu-viral-rate'],
    observations: [
      '家教规则与实用经验类笔记在样本中获得更高赞比；高浏览的吐槽类内容不一定获得同等认同。',
      '选题不能只看流量：同样进入高浏览区间的笔记，赞比差异明显，表达方式与内容价值需要一起复盘。',
      '这里只陈述公开样本中的差异，不把它写成“调整选题后带来增长”的因果实验。',
    ],
    boundary: '只统计公开主页里同时可读浏览与点赞的笔记，不是账号历史全量或后台曝光；赞比是点赞÷浏览，不等于收藏率、留资率或成交率。',
    images: [
      { src: '/account-shots/edu-1.jpg', alt: '教育号「次元慢奏曲_（上学版）」小红书主页笔记列表截图' },
      { src: '/account-shots/edu-2.jpg', alt: '小红书笔记《家教清醒：时薪教我别当圣母》截图' },
      { src: '/account-shots/edu-3.jpg', alt: '小红书笔记《家教四年血泪总结：立规矩才是硬道理》截图' },
      { src: '/account-shots/edu-4.jpg', alt: '小红书笔记《备课时间这样分配》截图' },
    ],
  },
  {
    id: 'xhs-interest',
    platform: '小红书',
    handle: '酒酒酒',
    title: '兴趣号',
    role: '内容创作者',
    focus: '电子测评、二次元二创、游戏、绘画',
    intro: '独立运营兴趣向账号，围绕电子测评、影视/二次元二创、绘画与游戏教程持续选题、剪辑和发布。',
    headlineMetricId: 'm-interest-views',
    metricIds: ['m-interest-views', 'm-interest-likes', 'm-interest-like-ratio', 'm-interest-top-views'],
    observations: [
      '测评类作品贡献头部流量；剧情二创、游戏教程、绘画等样本的赞比相对更高。',
      '去掉单篇最高浏览样本后，其余公开样本仍有可观的浏览与互动，表现并非只由一条内容构成。',
      '流量担当与互动担当可以是不同内容：最高浏览的一篇，不代表整个账号的互动质量。',
    ],
    boundary: '仅统计公开主页中同时可读浏览与点赞的笔记，不含私密笔记与未显示完整数据的条目；样本观察不等于关注转化或平台推荐机制的因果结论。',
    images: [
      { src: '/account-shots/interest-1.jpg', alt: '兴趣号「酒酒酒」小红书主页笔记列表截图' },
      { src: '/account-shots/interest-2.jpg', alt: '兴趣号「酒酒酒」小红书主页笔记列表截图，展示影视、绘画与游戏相关内容' },
      { src: '/account-shots/interest-3.jpg', alt: '小红书笔记《真香 小米手环10使用体验》截图' },
      { src: '/account-shots/interest-4.jpg', alt: '小红书视频《旧版低跟楼梯米白色开箱测评》截图' },
    ],
  },
  {
    id: 'douyin',
    platform: '抖音',
    handle: '次元慢奏曲_',
    title: '短视频号',
    role: '内容创作者',
    focus: '影视剧情二创、绘画、Cosplay',
    intro: '把内容创作能力迁移到短视频场景，聚焦影视剧情二创、绘画与 Cosplay 等视觉题材，独立完成选题、剪辑和发布。',
    headlineMetricId: 'm-douyin-play',
    metricIds: ['m-douyin-play', 'm-douyin-top', 'm-douyin-likes', 'm-douyin-fans'],
    observations: [
      '公开作品播放呈头部集中结构：头部单条贡献主要播放，其他作品分布在较低量级。',
      '强情绪剧情切口与视觉冲击是选题、剪辑时重点验证的传播手段。',
      '抖音公开页不展示单条获赞，因此不计算单条赞比，也不与小红书样本混算互动率。',
    ],
    boundary: '只统计公开可见作品的页面约数，不含私密作品或后台播放量；获赞与粉丝为主页当日显示值。“万”为页面约数，不补写精确到个位的播放量。',
    images: [
      { src: '/account-shots/douyin-1.jpg', alt: '抖音「次元慢奏曲_」公开作品列表截图' },
      { src: '/account-shots/douyin-2.jpg', alt: '抖音公开作品《灵笼第二季收官大吉！》截图' },
    ],
  },
];

export function accountAnchor(id: string): string {
  return `account-${id}`;
}
