import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scryptSync, randomBytes } from 'node:crypto';
import { buildSeed } from './seed-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, 'data'));
const force = process.argv.includes('--force');
const draftFile = path.join(dataDir, 'drafts', 'store.json');
const publishedFile = path.join(dataDir, 'published', 'current.json');
const authFile = path.join(dataDir, 'auth.json');
const assetsDir = path.join(root, 'seed-assets', 'resumes');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeJson(file, value) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
}

if (fs.existsSync(draftFile) && !force) {
  console.log('数据已经初始化，保留现有内容。如需重置请显式使用 --force。');
  process.exit(0);
}

ensureDir(path.join(dataDir, 'drafts'));
ensureDir(path.join(dataDir, 'published', 'releases'));
ensureDir(path.join(dataDir, 'media', 'resumes'));
ensureDir(path.join(dataDir, 'media', 'images'));
ensureDir(path.join(dataDir, 'media', 'videos'));
ensureDir(path.join(dataDir, 'originals'));

const store = buildSeed();
const now = new Date().toISOString();

// 导入公开版简历 PDF：文件中已移除手机号，只保留邮箱。
for (const id of ['pdf-ai', 'pdf-media', 'pdf-teaching']) {
  const src = path.join(assetsDir, `${id}-v1.pdf`);
  if (!fs.existsSync(src)) throw new Error(`缺少公开版简历素材：${src}`);
  const filename = 'pdf-ai' === id ? '赵一迪_AI应用开发_简历.pdf' : id === 'pdf-media' ? '赵一迪_新媒体运营_简历.pdf' : '赵一迪_教培方向_简历.pdf';
  const targetRel = `resumes/${id}-v1.pdf`;
  const target = path.join(dataDir, 'media', targetRel);
  fs.copyFileSync(src, target);
  const media = store.media.find((m) => m.id === id);
  if (media) {
    media.bytes = fs.statSync(target).size;
    media.originalName = filename;
    media.updatedAt = now;
    media.filePath = targetRel;
  }
}
store.updatedAt = now;
store.publishedAt = now;

// 如果还没有后台凭据，只从环境变量初始化，不在脚本中写死密码。
if (!fs.existsSync(authFile)) {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error('首次初始化需要设置 ADMIN_PASSWORD（至少 8 位）；可通过 .env 或环境变量提供。');
  }
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
  writeJson(authFile, { username, passwordHash: `scrypt$${salt}$${hash}`, updatedAt: now });
  try { fs.chmodSync(authFile, 0o600); } catch { /* Windows may ignore POSIX mode */ }
}

writeJson(draftFile, store);
writeJson(publishedFile, store);
writeJson(path.join(dataDir, 'published', 'releases', `published-initial.json`), store);
if (!fs.existsSync(path.join(dataDir, 'jobs.json'))) writeJson(path.join(dataDir, 'jobs.json'), []);
console.log(`已初始化数据：${draftFile}`);
