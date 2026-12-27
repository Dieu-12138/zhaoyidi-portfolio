import type { APIRoute } from 'astro';
import { publishDraftStore, readDraftStore, writeDraftStore } from '../../../lib/store';
import { validateStore } from '../../../lib/validate';

export const POST: APIRoute = async ({ request }) => {
  let body: { baseRevision?: number } = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text);
  } catch {
    return Response.json({ error: '请求格式无效' }, { status: 400 });
  }
  try {
    const draft = readDraftStore();
    if (body.baseRevision !== undefined && Number(body.baseRevision) !== draft.revision) {
      return Response.json({ error: '草稿版本已变化，请先刷新再发布。', revision: draft.revision }, { status: 409 });
    }
    const errors = validateStore(draft, 'publish');
    if (errors.length) {
      return Response.json({ error: '发布校验未通过', details: errors }, { status: 422 });
    }
    const published = publishDraftStore(draft);
    const next = writeDraftStore({ ...draft, publishedAt: published.publishedAt });
    return Response.json({ ok: true, publishedAt: published.publishedAt, store: next });
  } catch (error) {
    const details = (error as Error & { details?: unknown }).details;
    return Response.json({ error: (error as Error).message || '发布失败', details }, { status: details ? 422 : 500 });
  }
};
