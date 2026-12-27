import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// 仅构建产物保留 index.html 里的严格 CSP（v0.5.0）；开发模式由 Vite 注入内联 HMR 脚本与 ws 连接，去掉 CSP 以免阻断本地开发。
const cspBuildOnly = () => ({
  name: 'wenxiang-csp-build-only',
  transformIndexHtml(html: string, ctx: { server?: unknown }) {
    if (!ctx?.server) return html;
    return html.replace(/\s*<!-- CSP[\s\S]*?-->\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  },
});

// GitHub Pages 项目站点：https://<user>.github.io/wenxiang/
export default defineConfig({
  base: '/wenxiang/',
  plugins: [
    react(),
    cspBuildOnly(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: '问象 Wenxiang',
        short_name: '问象',
        description: '传统文化学习与自我复盘工具：面相观察与梅花易数起卦推演',
        lang: 'zh-CN',
        start_url: '/wenxiang/',
        scope: '/wenxiang/',
        display: 'standalone',
        background_color: '#F5EFE1',
        theme_color: '#F5EFE1',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        navigateFallback: '/wenxiang/index.html'
      }
    })
  ],
  test: {
    environment: 'node',
    setupFiles: ['./src/test/setup.ts']
  }
});
