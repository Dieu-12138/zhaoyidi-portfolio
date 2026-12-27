import type { APIRoute } from 'astro';
import { appendJob, readJobs } from '../../../lib/jobs';

export const GET: APIRoute = async () => Response.json({ jobs: readJobs() });

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as { kind?: string; filename?: string; message?: string };
    const job = appendJob({
      kind: body.kind || 'unknown',
      filename: body.filename || '未命名文件',
      status: 'failed',
      message: body.message || '浏览器端上传失败',
    });
    return Response.json({ ok: true, job, jobs: readJobs() });
  } catch {
    return Response.json({ error: '请求格式无效' }, { status: 400 });
  }
};
