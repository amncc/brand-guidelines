// پیکربندی Astro — خروجی کاملاً استاتیک.
// روی GitHub Pages: SITE=https://amncc.github.io و BASE_PATH=/brand-guidelines/ در workflow تنظیم می‌شوند.
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE ?? 'http://localhost:4321',
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
});
