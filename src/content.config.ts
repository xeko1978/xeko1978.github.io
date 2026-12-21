import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
 * Mọi nội dung nằm trong src/content/<collection>/<lang>/<slug>.md
 * Ví dụ: src/content/products/vi/chvault.md và src/content/products/en/chvault.md
 * Entry id có dạng "vi/chvault".
 *
 * Thêm sản phẩm mới:
 *   1. Tạo products/vi/<slug>.md và products/en/<slug>.md
 *   2. (tùy chọn) đặt icon resources/icons/<slug>.png rồi chạy `npm run icons`
 *   3. Tạo docs/<lang>/<slug>.md và privacy/<lang>/<slug>.md
 */

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    name: z.string(),
    summary: z.string(), // mô tả một dòng trên thẻ sản phẩm
    platforms: z.array(z.string()).default([]), // nền tảng làm trước
    plannedPlatforms: z.array(z.string()).default([]), // nền tảng dự kiến sau
    // planned = mới là ý tưởng; in-development = đang làm
    status: z.enum(['planned', 'in-development', 'beta', 'released']).default('in-development'),
    category: z.enum(['app', 'game', 'tool', 'iot']).default('app'),
    icon: z.string().optional(), // tên icon trong public/images/icons, ví dụ "chvault"
    appUrl: z.string().optional(), // đường dẫn mở trực tiếp web app (ví dụ "/nls/")
    order: z.number().default(100),
    // true = ẩn khỏi website (không tạo trang sản phẩm, tài liệu, quyền riêng tư) nhưng vẫn giữ file
    hidden: z.boolean().default(false),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    draft: z.boolean().default(false),
  }),
});

const privacy = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/privacy' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.coerce.date(),
    draft: z.boolean().default(true),
  }),
});

export const collections = { products, docs, privacy };
