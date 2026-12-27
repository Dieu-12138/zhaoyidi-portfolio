import type { APIRoute } from 'astro';
import { createOrReplaceMedia } from '../../../lib/media';
import { appendJob, readJobs } from '../../../lib/jobs';
import { readDraftStore } from '../../../lib/store';
import type { MediaKind } from '../../../lib/types';

const ALLOWED_KINDS: MediaKind[] = ['image', 'video', 'pdf'];

export const POST: APIRoute = async ({ request, url }) => {
  const kind = url.searchParams.get('kind') as MediaKind | null;
  const replaceId = url.searchParams.get('replaceId') || undefined;
  let filename = '未命名文件';
  let bytes = 0;
  try {
    if (!kind || !ALLOWED_KINDS.includes(kind)) throw new Error('上传类型无效');
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') throw new Error('没有收到上传文件');
    filename = file.name || filename;
    const buffer = Buffer.from(await file.arrayBuffer());
    bytes = buffer.length;
    const media = await createOrReplaceMedia({ kind, buffer, filename, replaceId });
    appendJob({ kind, filename, status: 'success', bytes: media.bytes, message: replaceId ? '替换成功' : '上传成功' });
    const store = readDraftStore();
    return Response.json({ ok: true, media, revision: store.revision, updatedAt: store.updatedAt, jobs: readJobs() });
  } catch (error) {
    const message = (error as Error).message || '上传失败';
    const job = appendJob({ kind: kind || 'unknown', filename, status: 'failed', bytes, message });
    return Response.json({ ok: false, error: message, job, jobs: readJobs() }, { status: 422 });
  }
};
