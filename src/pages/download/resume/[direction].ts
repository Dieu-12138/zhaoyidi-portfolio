import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { MEDIA_DIR, readDraftStore, readPublishedStore } from '../../../lib/store';
import type { DirectionKey } from '../../../lib/types';

const DIRECTIONS: DirectionKey[] = ['ai', 'media', 'teaching'];

export const GET: APIRoute = async ({ params, locals }) => {
  const direction = params.direction as DirectionKey;
  if (!direction || !DIRECTIONS.includes(direction)) return new Response('Not found', { status: 404 });
  const store = locals.admin ? readDraftStore() : readPublishedStore();
  const resume = store.resumes.find((item) => item.direction === direction);
  const media = resume?.mediaId ? store.media.find((item) => item.id === resume.mediaId) : undefined;
  if (!media || media.kind !== 'pdf' || media.status !== 'ready' || !media.filePath) {
    return new Response('简历尚未上传', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  const file = path.resolve(MEDIA_DIR, media.filePath);
  if (!file.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(file)) {
    return new Response('简历文件不存在', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  const filename = media.originalName || `赵一迪_${direction}_简历.pdf`;
  const asciiFallback = filename.replace(/[^\x20-\x7E]/g, '_').replaceAll('"', '');
  const buffer = fs.readFileSync(file);
  return new Response(buffer, {
    headers: {
      'content-type': 'application/pdf',
      'content-length': String(buffer.length),
      'content-disposition': `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex',
    },
  });
};
