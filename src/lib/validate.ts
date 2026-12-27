import type { Block, GalleryItem, MediaAsset, Project, Store, VideoItem } from './types';

export interface ValidationError {
  path: string;
  message: string;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function exists(value: unknown): boolean {
  return typeof value === 'string' ? value.trim().length > 0 : value !== null && value !== undefined;
}

function validUrl(url: string, allowRelative = true): boolean {
  if (!url) return false;
  if (allowRelative && url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function mediaById(store: Store, id: string | undefined): MediaAsset | undefined {
  if (!id) return undefined;
  return store.media.find((item) => item.id === id);
}

function duplicateIds<T extends { id: string }>(items: T[], label: string, errors: ValidationError[]) {
  const seen = new Set<string>();
  for (const item of items) {
    if (!item.id) {
      errors.push({ path: label, message: '存在缺少 id 的记录' });
      continue;
    }
    if (seen.has(item.id)) errors.push({ path: `${label}.${item.id}`, message: 'id 重复' });
    seen.add(item.id);
  }
}

export function validateStore(store: Store, mode: 'draft' | 'publish'): ValidationError[] {
  const errors: ValidationError[] = [];

  duplicateIds(store.metrics, 'metrics', errors);
  duplicateIds(store.projects, 'projects', errors);
  duplicateIds(store.experiences, 'experiences', errors);
  duplicateIds(store.resumes, 'resumes', errors);
  duplicateIds(store.media, 'media', errors);

  const slugs = new Set<string>();
  for (const project of store.projects) {
    if (!SLUG_RE.test(project.slug)) {
      errors.push({ path: `projects.${project.id}.slug`, message: 'slug 只能使用小写字母、数字和连字符' });
    }
    if (slugs.has(project.slug)) {
      errors.push({ path: `projects.${project.id}.slug`, message: `slug 不唯一：${project.slug}` });
    }
    slugs.add(project.slug);
    if (!exists(project.title)) errors.push({ path: `projects.${project.id}.title`, message: '项目标题不能为空' });
    if (project.status !== 'draft' && project.status !== 'published') {
      errors.push({ path: `projects.${project.id}.status`, message: '项目状态无效' });
    }
  }

  const expSlugs = new Set<string>();
  for (const exp of store.experiences) {
    if (!SLUG_RE.test(exp.slug)) {
      errors.push({ path: `experiences.${exp.id}.slug`, message: '经历 slug 格式无效' });
    }
    if (expSlugs.has(exp.slug)) {
      errors.push({ path: `experiences.${exp.id}.slug`, message: '经历 slug 重复' });
    }
    expSlugs.add(exp.slug);
  }

  if (mode === 'draft') return errors;

  // ---------- 发布级校验 ----------
  if (!exists(store.site.name)) errors.push({ path: 'site.name', message: '站点姓名不能为空' });
  if (!EMAIL_RE.test(store.site.emailPublic)) errors.push({ path: 'site.emailPublic', message: '公开邮箱格式无效' });
  if (!exists(store.profile.displayName)) errors.push({ path: 'profile.displayName', message: '姓名不能为空' });
  if (!exists(store.profile.shortBio)) errors.push({ path: 'profile.shortBio', message: '个人短介绍不能为空' });
  if (!EMAIL_RE.test(store.profile.contactEmail)) errors.push({ path: 'profile.contactEmail', message: '联系邮箱格式无效' });
  if (store.profile.contactEmail !== store.site.emailPublic) {
    errors.push({ path: 'profile.contactEmail', message: '公开邮箱与个人资料邮箱需保持一致' });
  }

  for (const key of ['heroEyebrow', 'heroTitle', 'heroIntro', 'primaryLabel', 'primaryHref', 'secondaryLabel', 'secondaryHref', 'featuredTitle', 'directionsTitle'] as const) {
    if (!exists(store.site.home[key])) errors.push({ path: `site.home.${key}`, message: '首页文案不能为空' });
  }
  if (store.site.experienceHeroMediaId) {
    validateMediaKind(store, store.site.experienceHeroMediaId, ['image'], 'site.experienceHeroMediaId', errors);
  }
  for (const [index, mediaId] of (store.site.experienceProductMediaIds || []).slice(0, 4).entries()) {
    if (mediaId) validateMediaKind(store, mediaId, ['image'], `site.experienceProductMediaIds.${index}`, errors);
  }

  for (const metric of store.metrics) {
    if (!exists(metric.value)) errors.push({ path: `metrics.${metric.id}.value`, message: '指标值不能为空' });
    if (!exists(metric.label)) errors.push({ path: `metrics.${metric.id}.label`, message: '指标名称不能为空' });
    if (!exists(metric.summary)) errors.push({ path: `metrics.${metric.id}.summary`, message: '短口径不能为空' });
    if (!exists(metric.note)) errors.push({ path: `metrics.${metric.id}.note`, message: '完整口径不能为空' });
    if (!exists(metric.attribution)) errors.push({ path: `metrics.${metric.id}.attribution`, message: '归属不能为空' });
    if (!exists(metric.sourceRef)) errors.push({ path: `metrics.${metric.id}.sourceRef`, message: '来源定位不能为空' });
  }

  for (const direction of store.directions) {
    if (!direction.available) continue;
    if (!exists(direction.heroTitle)) errors.push({ path: `directions.${direction.id}.heroTitle`, message: '方向标题不能为空' });
    if (!exists(direction.heroIntro)) errors.push({ path: `directions.${direction.id}.heroIntro`, message: '方向介绍不能为空' });
    if (direction.heroMetricIds.length > 3) errors.push({ path: `directions.${direction.id}.heroMetricIds`, message: '方向首屏最多 3 个关键指标' });
    for (const id of [...direction.heroMetricIds, direction.proofMetricId]) {
      if (!store.metrics.some((m) => m.id === id)) errors.push({ path: `directions.${direction.id}`, message: `引用了不存在的指标：${id}` });
    }
  }

  for (const project of store.projects.filter((p) => p.status === 'published')) {
    validatePublishedProject(store, project, errors);
  }

  for (const exp of store.experiences) {
    if (!exists(exp.org) || !exists(exp.role) || !exists(exp.date.display)) {
      errors.push({ path: `experiences.${exp.id}`, message: '经历机构、角色、时间不能为空' });
    }
    if (!exists(exp.background) || !exists(exp.tasks)) {
      errors.push({ path: `experiences.${exp.id}`, message: '经历的背景与任务不能为空' });
    }
    for (const id of exp.metricIds) {
      if (!store.metrics.some((m) => m.id === id)) errors.push({ path: `experiences.${exp.id}.metricIds`, message: `引用了不存在的指标：${id}` });
    }
    for (const item of exp.gallery) validateGalleryItem(store, item, `experiences.${exp.id}.gallery`, errors);
    for (const action of exp.actions) {
      if (!exists(action.title) || !exists(action.text)) errors.push({ path: `experiences.${exp.id}.actions`, message: '经历动作标题和正文不能为空' });
      if (action.mediaId) validateMediaKind(store, action.mediaId, ['image', 'video'], `experiences.${exp.id}.actions.${action.id}`, errors);
    }
    for (const c of exp.cases) {
      if (!exists(c.title) || !exists(c.metricId)) errors.push({ path: `experiences.${exp.id}.cases`, message: '教学案例标题和指标不能为空' });
      if (!store.metrics.some((m) => m.id === c.metricId)) errors.push({ path: `experiences.${exp.id}.cases.${c.id}`, message: `引用了不存在的指标：${c.metricId}` });
    }
  }

  for (const item of store.resumes) {
    if (item.mediaId) {
      const media = mediaById(store, item.mediaId);
      if (!media || media.kind !== 'pdf' || media.status !== 'ready') {
        errors.push({ path: `resumes.${item.id}.mediaId`, message: '简历引用的 PDF 不可用' });
      }
    }
  }

  return errors;
}

function validateMediaKind(store: Store, mediaId: string, kinds: string[], path: string, errors: ValidationError[]) {
  const media = mediaById(store, mediaId);
  if (!media || !kinds.includes(media.kind) || media.status !== 'ready') {
    errors.push({ path, message: `媒体不可用或类型不匹配：${mediaId}` });
  }
}

function validateGalleryItem(store: Store, item: GalleryItem, path: string, errors: ValidationError[]) {
  validateMediaKind(store, item.mediaId, ['image'], `${path}.${item.id}`, errors);
  if (!item.decorative && !exists(item.alt)) errors.push({ path: `${path}.${item.id}.alt`, message: '图片 alt 不能为空（纯装饰图请勾选 decorative）' });
  if (!exists(item.caption)) errors.push({ path: `${path}.${item.id}.caption`, message: '图片说明 caption 不能为空' });
}

function validateVideo(store: Store, video: VideoItem, path: string, errors: ValidationError[]) {
  if (!exists(video.caption)) errors.push({ path: `${path}.caption`, message: '视频说明不能为空' });
  if (video.sourceType === 'media') {
    if (!video.mediaId) errors.push({ path: `${path}.mediaId`, message: '选择上传的视频文件' });
    else validateMediaKind(store, video.mediaId, ['video'], path, errors);
  } else {
    if (!video.url || !validUrl(video.url, false)) errors.push({ path: `${path}.url`, message: '外部视频链接必须是有效的 http(s) 地址' });
  }
  if (video.posterMediaId) validateMediaKind(store, video.posterMediaId, ['image'], `${path}.posterMediaId`, errors);
}

function validateBlocks(store: Store, blocks: Block[], projectId: string, errors: ValidationError[]) {
  for (const block of blocks) {
    const path = `projects.${projectId}.blocks.${block.id}`;
    if (block.type === 'richText') {
      if (!exists(block.html.replace(/<[^>]+>/g, ''))) errors.push({ path, message: '文本块不能为空' });
    } else if (block.type === 'image') {
      validateGalleryItem(store, { id: block.id, mediaId: block.mediaId, caption: block.caption, alt: block.alt, decorative: block.decorative }, path, errors);
    } else if (block.type === 'gallery') {
      if (block.items.length === 0) errors.push({ path, message: '图组块至少需要一张图片' });
      for (const item of block.items) validateGalleryItem(store, item, path, errors);
    } else if (block.type === 'video') {
      validateVideo(store, block.video, `${path}.video`, errors);
    } else if (block.type === 'quote') {
      if (!exists(block.text)) errors.push({ path, message: '引用内容不能为空' });
    } else if (block.type === 'stat') {
      if (!store.metrics.some((m) => m.id === block.metricId)) errors.push({ path, message: `引用了不存在的指标：${block.metricId}` });
    }
  }
}

function validatePublishedProject(store: Store, project: Project, errors: ValidationError[]) {
  const path = `projects.${project.id}`;
  if (!exists(project.title)) errors.push({ path: `${path}.title`, message: '项目标题不能为空' });
  if (project.title.length > 48) errors.push({ path: `${path}.title`, message: '项目标题最多 48 个字符' });
  if (!exists(project.role)) errors.push({ path: `${path}.role`, message: '项目角色不能为空' });
  if (!exists(project.date.display)) errors.push({ path: `${path}.date.display`, message: '项目时间不能为空' });
  if (!exists(project.oneLiner)) errors.push({ path: `${path}.oneLiner`, message: '一句话说明不能为空' });
  if (project.oneLiner.length > 96) errors.push({ path: `${path}.oneLiner`, message: '一句话说明最多 96 个字符' });
  if (project.tags.length === 0) errors.push({ path: `${path}.tags`, message: '至少填写 1 个项目标签' });
  if (project.tags.length > 8) errors.push({ path: `${path}.tags`, message: '项目标签最多 8 个' });
  if (project.metricIds.length > 3) errors.push({ path: `${path}.metricIds`, message: '关键结果最多 3 个指标' });
  for (const id of project.metricIds) {
    if (!store.metrics.some((m) => m.id === id)) errors.push({ path: `${path}.metricIds`, message: `引用了不存在的指标：${id}` });
  }
  if (!exists(project.challenge.problem)) errors.push({ path: `${path}.challenge.problem`, message: '背景/问题不能为空' });
  if (!exists(project.challenge.goal)) errors.push({ path: `${path}.challenge.goal`, message: '目标不能为空' });
  if (!exists(project.challenge.responsibility)) errors.push({ path: `${path}.challenge.responsibility`, message: '我的责任不能为空' });
  if (project.actions.length < 2 || project.actions.length > 4) errors.push({ path: `${path}.actions`, message: '关键动作需要 2–4 个' });
  for (const action of project.actions) {
    if (!exists(action.title) || !exists(action.text)) errors.push({ path: `${path}.actions.${action.id}`, message: '动作标题和正文不能为空' });
    if (action.mediaId) validateMediaKind(store, action.mediaId, ['image', 'video'], `${path}.actions.${action.id}`, errors);
  }
  validateBlocks(store, project.blocks, project.id, errors);
  if (project.coverMediaId) validateMediaKind(store, project.coverMediaId, ['image'], `${path}.coverMediaId`, errors);
  for (const item of project.gallery) validateGalleryItem(store, item, `${path}.gallery`, errors);
  for (const video of project.videos) validateVideo(store, video, `${path}.videos.${video.id}`, errors);
  if (!exists(project.resultsText)) errors.push({ path: `${path}.resultsText`, message: '结果与验证说明不能为空' });
  if (!exists(project.personalContribution)) errors.push({ path: `${path}.personalContribution`, message: '个人贡献不能为空' });
  if (!exists(project.teamBoundary)) errors.push({ path: `${path}.teamBoundary`, message: '团队边界/口径不能为空' });
  if (!exists(project.limitations)) errors.push({ path: `${path}.limitations`, message: '局限与边界不能为空' });
  for (const link of project.links) {
    if (!exists(link.label)) errors.push({ path: `${path}.links.${link.id}.label`, message: '链接名称不能为空' });
    if (!validUrl(link.url, true)) errors.push({ path: `${path}.links.${link.id}.url`, message: '链接地址无效' });
    if (link.embed) {
      try {
        const u = new URL(link.embed.src);
        if (u.protocol !== 'https:') throw new Error('https required');
      } catch {
        errors.push({ path: `${path}.links.${link.id}.embed.src`, message: '嵌入地址必须是有效的 https 地址' });
      }
    }
  }
  for (const placement of project.placements) {
    if (!['ai', 'media', 'teaching'].includes(placement.direction)) errors.push({ path: `${path}.placements`, message: '方向配置无效' });
    if (!['flagship', 'secondary', 'supporting'].includes(placement.tier)) errors.push({ path: `${path}.placements`, message: '展示层级无效' });
  }
  for (const id of project.relatedProjectIds) {
    if (!store.projects.some((p) => p.id === id && p.id !== project.id)) errors.push({ path: `${path}.relatedProjectIds`, message: `相关项目不存在：${id}` });
  }
}
