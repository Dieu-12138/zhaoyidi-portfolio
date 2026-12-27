import type { MediaAsset, MediaVariant, ResumeItem, Store } from './types';

export function largestVariant(media: MediaAsset | undefined, format: 'webp' | 'avif' = 'webp'): MediaVariant | undefined {
  const list = media ? (format === 'avif' ? media.avif : media.webp) : undefined;
  if (!list || !list.length) return undefined;
  return [...list].sort((a, b) => b.width - a.width)[0];
}

export function srcSet(media: MediaAsset, format: 'webp' | 'avif'): string {
  const list = format === 'avif' ? media.avif : media.webp;
  return (list || []).map((v) => `/media/${v.path} ${v.width}w`).join(', ');
}

export function imageUrl(media: MediaAsset | undefined, width?: number, format: 'webp' | 'avif' = 'webp'): string {
  if (!media) return '';
  const list = format === 'avif' ? media.avif : media.webp;
  if (!list || !list.length) return '';
  const chosen = width ? [...list].sort((a, b) => Math.abs(a.width - width) - Math.abs(b.width - width))[0] : largestVariant(media, format);
  return chosen ? `/media/${chosen.path}` : '';
}

export function mediaFileUrl(media: MediaAsset | undefined): string {
  return media?.filePath ? `/media/${media.filePath}` : '';
}

export function estimateSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).replaceAll('/', '-');
}

export function getResumeMedia(store: Store, resume: ResumeItem | undefined): MediaAsset | undefined {
  if (!resume?.mediaId) return undefined;
  return store.media.find((m) => m.id === resume.mediaId);
}
