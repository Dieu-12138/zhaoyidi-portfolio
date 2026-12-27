import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { MediaAsset, MediaKind, MediaVariant } from './types';
import {
  MEDIA_DIR,
  ORIGINALS_DIR,
  ensureDataDirs,
  getMediaById,
  readDraftStore,
  usageByMedia,
  writeDraftStore,
} from './store';

const MB = 1024 * 1024;
const LIMITS: Record<MediaKind, number> = {
  image: Number(process.env.MAX_IMAGE_MB || 20) * MB,
  video: Number(process.env.MAX_VIDEO_MB || 100) * MB,
  pdf: Number(process.env.MAX_PDF_MB || 10) * MB,
};

const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/jpg': 'jpg',
};

function cleanExt(filename: string): string {
  return path.extname(filename).replace('.', '').toLowerCase() || 'bin';
}

function detectImageMime(buffer: Buffer, filename: string): string {
  const ext = cleanExt(filename);
  const declared = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
  if (['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(declared)) return declared;
  if (buffer.length > 12) {
    if (buffer[0] === 0xff && buffer[1] === 0xd8) return 'image/jpeg';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
    if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  }
  throw new Error('图片仅支持 JPG、PNG、WebP 或 AVIF，不接受 SVG / GIF 等格式');
}

function isMp4(buffer: Buffer): boolean {
  return buffer.length > 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp';
}

function isWebm(buffer: Buffer): boolean {
  return buffer.length > 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
}

function writeOriginal(mediaId: string, version: number, buffer: Buffer, ext: string) {
  ensureDataDirs();
  const dir = path.join(ORIGINALS_DIR, mediaId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `v${version}-original.${ext}`), buffer);
}

function removeOldFiles(record: MediaAsset, keepOriginalVersion?: number) {
  const paths = new Set<string>();
  for (const variant of [...(record.avif || []), ...(record.webp || [])]) paths.add(variant.path);
  if (record.filePath) paths.add(record.filePath);
  for (const rel of paths) {
    const resolved = path.resolve(MEDIA_DIR, rel);
    if (!resolved.startsWith(MEDIA_DIR + path.sep)) continue;
    try {
      if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
    } catch {
      /* 旧版本清理失败不影响新版本 */
    }
  }
  const originalDir = path.join(ORIGINALS_DIR, record.id);
  try {
    if (keepOriginalVersion !== undefined) {
      for (const name of fs.readdirSync(originalDir)) {
        if (!name.startsWith(`v${keepOriginalVersion}-original.`)) {
          fs.rmSync(path.join(originalDir, name), { force: true });
        }
      }
    } else {
      fs.rmSync(originalDir, { recursive: true, force: true });
    }
  } catch {
    /* ignore */
  }
}

async function processImage(
  buffer: Buffer,
  filename: string,
  mediaId: string,
  version: number,
  keep?: Pick<MediaAsset, 'alt' | 'caption' | 'decorative'>,
): Promise<MediaAsset> {
  const mime = detectImageMime(buffer, filename);
  const ext = IMAGE_EXT[mime] || 'jpg';
  const decoder = sharp(buffer, { animated: false, limitInputPixels: 60_000_000, failOn: 'error' });
  const meta = await decoder.metadata();
  if (!meta.width || !meta.height) throw new Error('无法读取图片尺寸');
  if (meta.width > 12000 || meta.height > 12000) throw new Error('图片尺寸超过限制（最长边 12000px）');
  // 归一化方向并去除 EXIF 后，再生成所有衍生版本。
  const normalized = await sharp(buffer, { animated: false, limitInputPixels: 60_000_000 })
    .rotate()
    .toBuffer({ resolveWithObject: true });
  const width = normalized.info.width;
  const height = normalized.info.height;
  const requested = [480, 960, 1600, 2400].filter((w) => w < width);
  const widths = [...new Set([...requested, width])].sort((a, b) => a - b);
  const avif: MediaVariant[] = [];
  const webp: MediaVariant[] = [];
  ensureDataDirs();
  fs.mkdirSync(path.join(MEDIA_DIR, 'images'), { recursive: true });

  try {
    for (const w of widths) {
      const h = Math.max(1, Math.round((height * w) / width));
      const base = sharp(normalized.data).resize({ width: w, height: h, fit: 'fill', withoutEnlargement: true });
      const avifPath = `images/${mediaId}-v${version}-${w}.avif`;
      const webpPath = `images/${mediaId}-v${version}-${w}.webp`;
      await base.clone().avif({ quality: 52, effort: 4 }).toFile(path.join(MEDIA_DIR, avifPath));
      await base.clone().webp({ quality: 82, effort: 4 }).toFile(path.join(MEDIA_DIR, webpPath));
      avif.push({ width: w, height: h, bytes: fs.statSync(path.join(MEDIA_DIR, avifPath)).size, path: avifPath });
      webp.push({ width: w, height: h, bytes: fs.statSync(path.join(MEDIA_DIR, webpPath)).size, path: webpPath });
    }
  } catch (error) {
    for (const rel of [...avif.map((v) => v.path), ...webp.map((v) => v.path)]) {
      try { fs.rmSync(path.join(MEDIA_DIR, rel), { force: true }); } catch { /* ignore */ }
    }
    throw new Error(`图片处理失败：${(error as Error).message}`);
  }

  writeOriginal(mediaId, version, buffer, ext);
  return {
    id: mediaId,
    kind: 'image',
    originalName: filename,
    mime,
    bytes: buffer.length,
    version,
    status: 'ready',
    width,
    height,
    alt: keep?.alt,
    caption: keep?.caption,
    decorative: keep?.decorative,
    avif,
    webp,
    createdAt: keep ? undefined : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as MediaAsset;
}

async function processVideo(
  buffer: Buffer,
  filename: string,
  mediaId: string,
  version: number,
  keep: MediaAsset | undefined,
): Promise<MediaAsset> {
  const ext = cleanExt(filename);
  let mime = '';
  if (ext === 'mp4' && isMp4(buffer)) mime = 'video/mp4';
  else if (ext === 'webm' && isWebm(buffer)) mime = 'video/webm';
  else throw new Error('视频仅支持有效的 MP4 或 WebM 文件');
  const rel = `videos/${mediaId}-v${version}.${ext}`;
  fs.mkdirSync(path.join(MEDIA_DIR, 'videos'), { recursive: true });
  fs.writeFileSync(path.join(MEDIA_DIR, rel), buffer);
  writeOriginal(mediaId, version, buffer, ext);
  return {
    id: mediaId,
    kind: 'video',
    originalName: filename,
    mime,
    bytes: buffer.length,
    version,
    status: 'ready',
    filePath: rel,
    alt: keep?.alt,
    caption: keep?.caption,
    createdAt: keep?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function processPdf(buffer: Buffer, filename: string, mediaId: string, version: number, keep: MediaAsset | undefined): MediaAsset {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('简历文件不是有效的 PDF');
  }
  const rel = `resumes/${mediaId}-v${version}.pdf`;
  fs.mkdirSync(path.join(MEDIA_DIR, 'resumes'), { recursive: true });
  fs.writeFileSync(path.join(MEDIA_DIR, rel), buffer);
  return {
    id: mediaId,
    kind: 'pdf',
    originalName: filename,
    mime: 'application/pdf',
    bytes: buffer.length,
    version,
    status: 'ready',
    filePath: rel,
    createdAt: keep?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function createOrReplaceMedia(params: {
  kind: MediaKind;
  buffer: Buffer;
  filename: string;
  replaceId?: string;
}): Promise<MediaAsset> {
  const { kind, buffer, filename, replaceId } = params;
  if (!buffer.length) throw new Error('文件为空');
  if (buffer.length > LIMITS[kind]) {
    const limit = Math.round(LIMITS[kind] / MB);
    throw new Error(`文件超过 ${limit} MB 上限`);
  }
  const store = readDraftStore();
  const existing = replaceId ? getMediaById(store, replaceId) : undefined;
  if (replaceId && !existing) throw new Error('要替换的素材不存在');
  if (existing && existing.kind !== kind) throw new Error('不能把不同类型的文件替换到该素材上');
  const id = existing?.id || `${kind}-${randomUUID()}`;
  const version = existing ? existing.version + 1 : 1;
  let next: MediaAsset;
  if (kind === 'image') next = await processImage(buffer, filename, id, version, existing);
  else if (kind === 'video') next = await processVideo(buffer, filename, id, version, existing);
  else next = processPdf(buffer, filename, id, version, existing);
  next.createdAt = existing?.createdAt || new Date().toISOString();
  next.updatedAt = new Date().toISOString();
  if (existing?.alt !== undefined) next.alt = existing.alt;
  if (existing?.caption !== undefined) next.caption = existing.caption;
  if (existing?.decorative !== undefined) next.decorative = existing.decorative;

  // 新版本写入成功后才替换旧记录并清理旧文件。
  if (existing) removeOldFiles(existing, version);
  const media = store.media.filter((m) => m.id !== id);
  media.push(next);
  const saved = writeDraftStore({ ...store, media });
  return saved.media.find((m) => m.id === id)!;
}

export function deleteMediaFromDraft(mediaId: string): { deleted: boolean; usage?: { label: string; href: string }[] } {
  const store = readDraftStore();
  const record = getMediaById(store, mediaId);
  if (!record) throw new Error('素材不存在');
  const usages = usageByMedia(store).get(mediaId) || [];
  if (usages.length) return { deleted: false, usage: usages };
  removeOldFiles(record);
  writeDraftStore({ ...store, media: store.media.filter((m) => m.id !== mediaId) });
  return { deleted: true };
}

export function maxBytesForKind(kind: MediaKind): number {
  return LIMITS[kind];
}
