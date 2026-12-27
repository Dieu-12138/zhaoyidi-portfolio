import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { AUTH_FILE, DATA_DIR, ensureDataDirs } from './store';

export const SESSION_COOKIE = 'zy_admin_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface AuthFile {
  username: string;
  passwordHash: string;
  updatedAt: string;
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDirs();
  const file = path.join(DATA_DIR, '.session-secret');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  const secret = randomBytes(48).toString('hex');
  fs.writeFileSync(file, secret, { encoding: 'utf8', mode: 0o600 });
  return secret;
}

function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex || randomBytes(16).toString('hex');
  const hash = scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function passwordSessionKey(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 24);
}

function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

export function readAuth(): AuthFile | null {
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as AuthFile;
  } catch {
    return null;
  }
}

export function verifyCredentials(username: string, password: string): boolean {
  const auth = readAuth();
  if (!auth) return false;
  if (username !== auth.username) return false;
  const parts = auth.passwordHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const computed = hashPassword(password, parts[1]);
  const computedHash = computed.split('$')[2];
  return safeEqualHex(computedHash, parts[2]);
}

export function setCredentials(username: string, password: string) {
  ensureDataDirs();
  if (!username.trim()) throw new Error('用户名不能为空');
  if (password.length < 8) throw new Error('密码至少 8 位');
  const value: AuthFile = {
    username: username.trim(),
    passwordHash: hashPassword(password),
    updatedAt: new Date().toISOString(),
  };
  const tmp = `${AUTH_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, AUTH_FILE);
}

export function createSessionToken(username: string): string {
  const auth = readAuth();
  const k = auth ? passwordSessionKey(auth.passwordHash) : '';
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + SESSION_TTL_MS, v: 1, k }),
    'utf8',
  ).toString('base64url');
  const signature = createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): { username: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { u: string; exp: number; v: number; k?: string };
    if (data.v !== 1 || !data.u || !Number.isFinite(data.exp) || data.exp < Date.now()) return null;
    const auth = readAuth();
    if (auth && auth.username !== data.u) return null;
    // 密码或哈希一旦变化，之前签发的会话立即失效。
    if (!auth || data.k !== passwordSessionKey(auth.passwordHash)) return null;
    return { username: data.u };
  } catch {
    return null;
  }
}

export function parseCookies(header: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}

export function sessionFromRequest(request: Request): { username: string } | null {
  const cookies = parseCookies(request.headers.get('cookie'));
  return verifySessionToken(cookies[SESSION_COOKIE]);
}

export function makeSessionCookie(token: string, secure: boolean): string {
  const flags = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) flags.push('Secure');
  return flags.join('; ');
}

export function makeClearCookie(secure: boolean): string {
  const flags = [
    `${SESSION_COOKIE}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) flags.push('Secure');
  return flags.join('; ');
}

export function isSameOrigin(request: Request, requestUrl: URL): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || requestUrl.host;
    return parsed.host === host;
  } catch {
    return false;
  }
}
