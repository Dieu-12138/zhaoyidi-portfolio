import type { APIRoute } from 'astro';
import { deleteMediaFromDraft } from '../../../../lib/media';
import { readDraftStore } from '../../../../lib/store';

export const DELETE: APIRoute = async ({ params }) => {
  const id = params.id;
  if (!id) return Response.json({ error: '缺少素材 ID' }, { status: 400 });
  try {
    const result = deleteMediaFromDraft(id);
    if (!result.deleted) {
      return Response.json(
        { error: '素材正被使用，不能直接删除。请先替换相关引用。', usage: result.usage || [] },
        { status: 409 },
      );
    }
    const store = readDraftStore();
    return Response.json({ ok: true, revision: store.revision, updatedAt: store.updatedAt });
  } catch (error) {
    return Response.json({ error: (error as Error).message || '删除失败' }, { status: 404 });
  }
};
