import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { scryptSync, randomBytes } from 'node:crypto';

const root = process.cwd();
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, 'data'));
const authFile = path.join(dataDir, 'auth.json');
const args = process.argv.slice(2).filter((arg) => arg !== '--reset');
const reset = process.argv.includes('--reset');
const username = args[0] || process.env.ADMIN_USERNAME || 'admin';
const password = args[1] || process.env.ADMIN_PASSWORD;
if (!password || password.length < 8) {
  console.error('用法：npm run set-password -- <用户名> <至少8位密码>');
  process.exit(1);
}
if (fs.existsSync(authFile) && !reset) {
  console.error('凭据文件已存在。请加 --reset 重置：npm run set-password -- --reset <用户名> <新密码>');
  process.exit(1);
}
fs.mkdirSync(dataDir, { recursive: true });
const salt = randomBytes(16).toString('hex');
const hash = scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
fs.writeFileSync(authFile, JSON.stringify({ username, passwordHash: `scrypt$${salt}$${hash}`, updatedAt: new Date().toISOString() }, null, 2), { encoding: 'utf8', mode: 0o600 });
console.log(`后台凭据已写入：${authFile}；用户名：${username}`);
