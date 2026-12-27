#!/usr/bin/env node
/**
 * 本地后台改完并点击“发布站点”后，一条命令更新 GitHub Pages：
 *   npm run pages:publish
 * 它只导出 dist-pages、提交 dist-pages 并 push 当前分支，不会提交 .env / data / 其他文件。
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';

function run(command, args, { allowFailure = false } = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', cwd: process.cwd() });
  if (result.error) {
    console.error(`无法执行 ${command}：${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0 && !allowFailure) process.exit(result.status ?? 1);
  return result.status;
}

run(process.execPath, [path.join('scripts', 'export-pages.mjs')]);
run('git', ['add', '--', 'dist-pages']);
const diffStatus = run('git', ['diff', '--cached', '--quiet', '--', 'dist-pages'], { allowFailure: true });
if (diffStatus === 0) {
  console.log('静态站点内容没有变化，不需要提交。');
  process.exit(0);
}
run('git', ['commit', '-m', 'Update static site content']);
run('git', ['push']);
console.log('已推送。GitHub Actions 会自动重新部署 GitHub Pages。');
