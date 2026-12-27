import type { APIRoute } from 'astro';
import {
  readAuth,
  setCredentials,
  verifyCredentials,
} from '../../../lib/auth';

export const POST: APIRoute = async ({ request }) => {
  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请求格式无效' }, { status: 400 });
  }
  const auth = readAuth();
  if (!auth) return Response.json({ error: '后台账号尚未初始化' }, { status: 500 });
  if (!verifyCredentials(auth.username, String(body.currentPassword || ''))) {
    return Response.json({ error: '当前密码不正确' }, { status: 401 });
  }
  if (String(body.newPassword || '').length < 8) {
    return Response.json({ error: '新密码至少需要 8 位' }, { status: 400 });
  }
  try {
    setCredentials(auth.username, String(body.newPassword));
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
};
