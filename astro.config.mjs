// @ts-check
import { defineConfig } from 'astro/config';

// https://docs.astro.build/en/reference/configuration-reference/
// Song ngữ được xử lý trong src/i18n/ với cấu trúc /<mục>/<vi|en>/... (xem src/i18n/utils.ts).
// Không dùng tùy chọn i18n có sẵn của Astro vì nó chỉ hỗ trợ ngôn ngữ ở đầu đường dẫn (/en/...).
export default defineConfig({
  site: 'https://zizolab.com',
  trailingSlash: 'always',
  redirects: {
    '/': '/products/vi/',
    '/en/': '/products/en/',
    '/vi/': '/products/vi/',
  },
});
