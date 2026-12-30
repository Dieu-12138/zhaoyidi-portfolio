import type { MediaUsage, Store } from './types';
import { EXPERIENCE_PRODUCT_SLIDES } from './experience-product.ts';

export function collectMediaUsage(store: Store): MediaUsage[] {
  const usage: MediaUsage[] = [];
  const add = (mediaId: string | undefined, label: string, href: string, field: string) => {
    if (!mediaId) return;
    usage.push({ id: mediaId, label, href, field });
  };

  for (const project of store.projects) {
    const href = `/work/${project.slug}/`;
    add(project.coverMediaId, `项目封面 · ${project.title}`, href, 'coverMediaId');
    add(project.heroMediaId, `项目右侧展示媒体 · ${project.title}`, href, 'heroMediaId');
    for (const action of project.actions) add(action.mediaId, `关键动作 · ${project.title}`, href, `actions.${action.id}.mediaId`);
    for (const block of project.blocks) {
      if (block.type === 'image') add(block.mediaId, `正文单图 · ${project.title}`, href, `blocks.${block.id}.mediaId`);
      if (block.type === 'gallery') {
        block.items.forEach((item, index) => add(item.mediaId, `正文图组 ${index + 1} · ${project.title}`, href, `blocks.${block.id}.items.${item.id}`));
      }
      if (block.type === 'video') {
        add(block.video.mediaId, `正文视频 · ${project.title}`, href, `blocks.${block.id}.video.mediaId`);
        add(block.video.posterMediaId, `正文视频封面 · ${project.title}`, href, `blocks.${block.id}.video.posterMediaId`);
      }
    }
    project.gallery.forEach((item, index) => add(item.mediaId, `证据图组 ${index + 1} · ${project.title}`, href, `gallery.${item.id}`));
    for (const video of project.videos) {
      add(video.mediaId, `项目视频 · ${project.title}`, href, `videos.${video.id}.mediaId`);
      add(video.posterMediaId, `项目视频封面 · ${project.title}`, href, `videos.${video.id}.posterMediaId`);
    }
  }

  for (const exp of store.experiences) {
    for (const action of exp.actions) add(action.mediaId, `经历动作 · ${exp.org}`, `/experience/#${exp.slug}`, `actions.${action.id}.mediaId`);
    exp.gallery.forEach((item, index) => add(item.mediaId, `经历图组 ${index + 1} · ${exp.org}`, `/experience/#${exp.slug}`, `gallery.${item.id}`));
  }

  add(store.profile.avatarMediaId || undefined, '个人头像 / 生活照', '/about/', 'profile.avatarMediaId');
  add(store.site.experienceHeroMediaId || undefined, '实习经历页首屏主图', '/experience/', 'site.experienceHeroMediaId');
  (store.site.experienceProductMediaIds || []).slice(0, EXPERIENCE_PRODUCT_SLIDES.length).forEach((mediaId, index) => {
    const slide = EXPERIENCE_PRODUCT_SLIDES[index];
    add(mediaId || undefined, `实习产品详情图 ${slide.number} ${slide.title}`, '/experience/product/', `site.experienceProductMediaIds.${index}`);
  });
  for (const resume of store.resumes) add(resume.mediaId || undefined, `简历 PDF · ${resume.title}`, `/resume/#${resume.direction}`, `resumes.${resume.id}.mediaId`);
  return usage;
}

export function usageByMedia(store: Store): Map<string, MediaUsage[]> {
  const map = new Map<string, MediaUsage[]>();
  for (const item of collectMediaUsage(store)) {
    const list = map.get(item.id) || [];
    list.push(item);
    map.set(item.id, list);
  }
  return map;
}

export function collectUsedMediaIds(store: Store): Set<string> {
  return new Set(collectMediaUsage(store).map((item) => item.id));
}
