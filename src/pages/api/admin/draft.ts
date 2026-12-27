import type { APIRoute } from 'astro';
import { readDraftStore, writeDraftStore } from '../../../lib/store';
import { sanitizeStore } from '../../../lib/sanitize';
import { validateStore } from '../../../lib/validate';
import { readJobs } from '../../../lib/jobs';
import type { Store } from '../../../lib/types';

export const GET: APIRoute = async () => {
  try {
    return Response.json({ store: readDraftStore(), jobs: readJobs() });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
};

export const PUT: APIRoute = async ({ request }) => {
  let body: { store?: Store; baseRevision?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请求 JSON 无效' }, { status: 400 });
  }
  if (!body.store || typeof body.store !== 'object') return Response.json({ error: '缺少内容数据' }, { status: 400 });
  try {
    const current = readDraftStore();
    if (body.baseRevision !== undefined && Number(body.baseRevision) !== current.revision) {
      return Response.json(
        { error: '内容已在别处更新，请先刷新后台，避免覆盖新的修改。', revision: current.revision },
        { status: 409 },
      );
    }
    const sanitized = sanitizeStore(body.store);
    // 草稿保存保留同一站点 ID 与工作数据，校验重复 slug / id 等结构问题。
    const errors = validateStore(sanitized, 'draft');
    if (errors.length) return Response.json({ error: '保存校验未通过', details: errors }, { status: 422 });
    const saved = writeDraftStore(sanitized);
    return Response.json({ store: saved, jobs: readJobs() });
  } catch (error) {
    return Response.json({ error: (error as Error).message || '保存失败' }, { status: 500 });
  }
};
