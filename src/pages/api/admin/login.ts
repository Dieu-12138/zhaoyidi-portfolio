import type { APIRoute } from 'astro';
import {
  createSessionToken,
  makeSessionCookie,
  verifyCredentials,
} from '../../../lib/auth';

export const POST: APIRoute = async ({ request, url }) => {
  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请求格式无效' }, { status: 400 });
  }
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  if (!username || !password) return Response.json({ error: '请输入用户名和密码' }, { status: 400 });
  if (!verifyCredentials(username, password)) {
    return Response.json({ error: '用户名或密码不正确' }, { status: 401 });
  }
  const secure = url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  const token = createSessionToken(username);
  return new Response(JSON.stringify({ ok: true, username }), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'set-cookie': makeSessionCookie(token, secure),
    },
  });
};
