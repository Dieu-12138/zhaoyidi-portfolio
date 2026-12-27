import { defineMiddleware } from 'astro:middleware';
import { isSameOrigin, sessionFromRequest } from './lib/auth';

function json(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url, locals } = context;
  const pathname = url.pathname;
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase());
  const isAdminApi = pathname.startsWith('/api/admin');
  const isLoginEndpoint = pathname === '/api/admin/login';
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isLoginPage = pathname === '/admin/login';

  if (unsafe && isAdminApi && !isSameOrigin(request, url)) {
    return json({ error: '来源校验失败，请从本站后台操作。' }, 403);
  }

  const session = sessionFromRequest(request);
  if (session) locals.admin = { username: session.username };

  if (isAdminApi && !isLoginEndpoint && !locals.admin) {
    return json({ error: '请先登录后台。' }, 401);
  }
  if (isAdminPage) {
    if (!isLoginPage && !locals.admin) return context.redirect('/admin/login');
    if (isLoginPage && locals.admin) return context.redirect('/admin');
  }

  const response = await next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  const isPreview = url.searchParams.get('preview') === '1';
  if (isAdminApi || isAdminPage || isPreview) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (isAdminApi || isAdminPage) response.headers.set('Cache-Control', 'no-store');
  }
  return response;
});
