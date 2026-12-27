import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import type {
  DirectionConfig,
  DirectionKey,
  Experience,
  MediaAsset,
  Metric,
  Project,
  ResumeItem,
  Store,
} from './types';
import { validateStore } from './validate';
import { collectMediaUsage, collectUsedMediaIds, usageByMedia } from './usage';

export { collectMediaUsage, collectUsedMediaIds, usageByMedia };

export const PROJECT_ROOT = process.cwd();
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(PROJECT_ROOT, 'data'));
export const DRAFT_FILE = path.join(DATA_DIR, 'drafts', 'store.json');
export const PUBLISHED_FILE = path.join(DATA_DIR, 'published', 'current.json');
export const RELEASES_DIR = path.join(DATA_DIR, 'published', 'releases');
export const MEDIA_DIR = path.join(DATA_DIR, 'media');
export const ORIGINALS_DIR = path.join(DATA_DIR, 'originals');
export const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');
export const AUTH_FILE = path.join(DATA_DIR, 'auth.json');

export function ensureDataDirs() {
  for (const dir of [
    DATA_DIR,
    path.dirname(DRAFT_FILE),
    path.dirname(PUBLISHED_FILE),
    RELEASES_DIR,
    MEDIA_DIR,
    path.join(MEDIA_DIR, 'images'),
    path.join(MEDIA_DIR, 'videos'),
    path.join(MEDIA_DIR, 'resumes'),
    ORIGINALS_DIR,
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readJsonFile<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

export function atomicWriteJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

export function readDraftStore(): Store {
  if (!fs.existsSync(DRAFT_FILE)) {
    throw new Error('尚未初始化内容数据，请先运行 npm run seed。');
  }
  return readJsonFile<Store>(DRAFT_FILE);
}

export function readPublishedStore(): Store {
  if (fs.existsSync(PUBLISHED_FILE)) return readJsonFile<Store>(PUBLISHED_FILE);
  // 在尚未发布但已经初始化草稿时，用一个空站运行，避免直接报错。
  const draft = readDraftStore();
  return {
    ...draft,
    projects: [],
    media: draft.media.filter((m) => m.kind === 'pdf'),
  };
}

export function writeDraftStore(store: Store): Store {
  ensureDataDirs();
  const next = {
    ...store,
    revision: Number(store.revision || 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  atomicWriteJson(DRAFT_FILE, next);
  return next;
}

export function makePublishedSnapshot(draft: Store): Store {
  const snapshot: Store = structuredClone(draft);
  snapshot.projects = snapshot.projects.filter((project) => project.status === 'published');
  snapshot.trash = { projects: [] };
  const used = collectUsedMediaIds(snapshot);
  snapshot.media = snapshot.media.filter((item) => used.has(item.id));
  snapshot.publishedAt = new Date().toISOString();
  snapshot.updatedAt = snapshot.publishedAt;
  return snapshot;
}

export function publishDraftStore(draft: Store): Store {
  ensureDataDirs();
  const errors = validateStore(draft, 'publish');
  if (errors.length) {
    const error: Error & { details?: unknown } = new Error('发布校验未通过');
    error.details = errors;
    throw error;
  }
  const snapshot = makePublishedSnapshot(draft);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  atomicWriteJson(path.join(RELEASES_DIR, `published-${stamp}.json`), snapshot);
  atomicWriteJson(PUBLISHED_FILE, snapshot);
  return snapshot;
}

export function getMediaById(store: Store, id: string | undefined | null): MediaAsset | undefined {
  if (!id) return undefined;
  return store.media.find((media) => media.id === id);
}

export function getMetric(store: Store, id: string | undefined | null): Metric | undefined {
  if (!id) return undefined;
  return store.metrics.find((metric) => metric.id === id);
}

export function getDirection(store: Store, key: DirectionKey): DirectionConfig | undefined {
  return store.directions.find((direction) => direction.id === key);
}

export function getResume(store: Store, id: string): ResumeItem | undefined {
  return store.resumes.find((resume) => resume.id === id);
}

export function getProjectBySlug(store: Store, slug: string): Project | undefined {
  return store.projects.find((project) => project.slug === slug);
}

export function getExperienceBySlug(store: Store, slug: string): Experience | undefined {
  return store.experiences.find((exp) => exp.slug === slug);
}

export function sortedProjectsByWork(store: Store): Project[] {
  return [...store.projects].sort((a, b) => a.workOrder - b.workOrder);
}

export function projectsForDirection(store: Store, direction: DirectionKey, tier?: string): Project[] {
  return [...store.projects]
    .filter((project) => project.placements.some((p) => p.direction === direction && (!tier || p.tier === tier)))
    .sort((a, b) => {
      const ao = a.placements.find((p) => p.direction === direction)?.order ?? 9999;
      const bo = b.placements.find((p) => p.direction === direction)?.order ?? 9999;
      return ao - bo;
    });
}

export function neighborsForProject(
  store: Store,
  project: Project,
  fromDirection?: DirectionKey | null,
): { previous?: Project; next?: Project } {
  const list = fromDirection && project.placements.some((p) => p.direction === fromDirection)
    ? projectsForDirection(store, fromDirection)
    : sortedProjectsByWork(store);
  const index = list.findIndex((item) => item.id === project.id);
  return {
    previous: index > 0 ? list[index - 1] : undefined,
    next: index >= 0 && index < list.length - 1 ? list[index + 1] : undefined,
  };
}

export function uniqueId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
