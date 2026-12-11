import { defineConfig } from 'astro/config';
// BASE_PATH / SITE_URL are set by the GitHub Pages workflow (e.g. /doorway-listing/); local builds use '/'.
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
});
