import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  server: { host: '0.0.0.0', port: Number(process.env.PORT || 4321) },
  security: {
    // 自带中间件只比较 url.origin；在反向代理/本机别名场景可能误判。
    // 后台所有写接口改由 src/middleware.ts 按 Origin 与 Host 精确校验。
    checkOrigin: false,
  },
  vite: {
    resolve: {
      // 在 Windows 的受限运行环境里避免 Vite 为探测网络盘启动 net use 子进程。
      preserveSymlinks: true,
    },
    server: {
      fs: {
        allow: ['.'],
      },
    },
  },
});
