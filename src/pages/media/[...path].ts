import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { APIRoute } from 'astro';
import { MEDIA_DIR, readPublishedStore } from '../../lib/store';
import type { MediaAsset } from '../../lib/types';

const MIME: Record<string, string> = {
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
};

function publicPaths(media: MediaAsset): string[] {
  const paths = new Set<string>();
  for (const v of [...(media.avif || []), ...(media.webp || [])]) paths.add(v.path);
  if (media.filePath) paths.add(media.filePath);
  return [...paths].map((p) => p.replaceAll('\\', '/'));
}

function notFound(): Response {
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

export const GET: APIRoute = async ({ params, request, locals }) => {
  const raw = decodeURIComponent(params.path || '');
  if (!raw || raw.includes('\0')) return notFound();
  const relative = raw.replaceAll('\\', '/').replace(/^\/+/, '');
  if (relative.split('/').includes('..')) return notFound();
  const resolved = path.resolve(MEDIA_DIR, relative);
  if (!resolved.startsWith(MEDIA_DIR + path.sep)) return notFound();
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return notFound();

  let allowed = Boolean(locals.admin);
  if (!allowed) {
    try {
      const store = readPublishedStore();
      allowed = store.media.some((media) => publicPaths(media).includes(relative));
    } catch {
      allowed = false;
    }
  }
  if (!allowed) return notFound();

  const stat = fs.statSync(resolved);
  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const headers = new Headers({
    'content-type': contentType,
    'accept-ranges': 'bytes',
    'cache-control': locals.admin ? 'private, no-store' : 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  });
  const range = request.headers.get('range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match) {
      let start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : stat.size - 1;
      if (!match[1] && match[2]) {
        start = Math.max(0, stat.size - Number(match[2]));
        end = stat.size - 1;
      }
      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < stat.size) {
        end = Math.min(end, stat.size - 1);
        headers.set('content-range', `bytes ${start}-${end}/${stat.size}`);
        headers.set('content-length', String(end - start + 1));
        const stream = fs.createReadStream(resolved, { start, end });
        return new Response(Readable.toWeb(stream) as unknown as BodyInit, { status: 206, headers });
      }
      return new Response('Range Not Satisfiable', { status: 416, headers: { 'content-range': `bytes */${stat.size}` } });
    }
  }

  headers.set('content-length', String(stat.size));
  const stream = fs.createReadStream(resolved);
  return new Response(Readable.toWeb(stream) as unknown as BodyInit, { status: 200, headers });
};

export const HEAD: APIRoute = async (context) => {
  const response = await GET(context);
  const headers = new Headers(response.headers);
  try { await response.body?.cancel(); } catch { /* ignore */ }
  return new Response(null, { status: response.status, headers });
};
