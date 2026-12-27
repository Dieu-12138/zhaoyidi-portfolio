import type { APIRoute } from 'astro';
import { makeClearCookie } from '../../../lib/auth';

export const POST: APIRoute = async ({ url, request }) => {
  const secure = url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'set-cookie': makeClearCookie(secure),
    },
  });
};
