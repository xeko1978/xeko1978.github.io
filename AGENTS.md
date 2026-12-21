# AGENTS.md — Hướng dẫn cho AI agent làm việc trên dự án này

> Dành cho Antigravity, Claude Code, Codex, Cursor… Đọc hết file này trước khi sửa bất cứ thứ gì.
> Tài liệu cho người: [README.md](README.md). Việc còn lại: [ROADMAP.md](ROADMAP.md).
> Yêu cầu gốc của chủ dự án: [PROMPT-website-github-pages.md](PROMPT-website-github-pages.md).

## 1. Dự án là gì

Website giới thiệu sản phẩm phần mềm của **ZizoLab**: https://zizolab.com

- Trang tĩnh dựng bằng **Astro 7** (`astro@^7.4`), không có backend, không có framework UI.
- Song ngữ **Tiếng Việt (mặc định) / English**.
- Host miễn phí trên **GitHub Pages**, repo `xeko1978/xeko1978.github.io`, nhánh `main`.
- Deploy tự động: push lên `main` → `.github/workflows/deploy.yml` (withastro/action) build và deploy trong 1–2 phút.
- Tên miền mua ở Hostinger, DNS trỏ về GitHub Pages, HTTPS bắt buộc (Let's Encrypt, GitHub tự gia hạn).

## 2. Cách làm việc với chủ dự án

- **Luôn trả lời bằng tiếng Việt.** Chủ dự án biết Git cơ bản, chưa quen web và DNS: giải thích ngắn gọn, nói rõ vào đâu, bấm gì.
- Thao tác trên trình duyệt (GitHub, Hostinger, Google…) do chủ dự án tự làm: hướng dẫn từng bước rồi chờ họ báo "xong".
- **Không bao giờ** hỏi, lưu hay commit mật khẩu, token hay khóa bí mật.
- **Không bịa** tính năng sản phẩm. Thông tin chưa có thì ghi `[CẦN BỔ SUNG: ...]`.
- Commit và push chỉ khi được yêu cầu, hoặc khi chủ dự án đã đồng ý với một thay đổi.

## 3. Lệnh

```powershell
npm install          # lần đầu (Node >= 22.23.4)
npm run dev          # http://localhost:4321
npm run build        # build ra dist/, PHẢI chạy pass trước khi push
npm run preview      # xem bản build
npm run icons        # xử lý icon (Python + pillow + numpy)
```

Không có test tự động. Kiểm tra bằng `npm run build` (không lỗi, không cảnh báo) và xem trang ở cả `/vi/` lẫn `/en/`.

## 4. Cấu trúc đường dẫn (bắt buộc giữ)

Mọi trang có dạng **`/<mục>/<vi|en>/<slug>/`**, luôn có dấu `/` ở cuối (`trailingSlash: 'always'`):

```
/products/vi/                 /products/en/route-video-tracker/
/docs/vi/<slug>/              /support/en/
/privacy/vi/                  /privacy/en/<slug>/
```

- `/`, `/vi/`, `/en/` chỉ là trang chuyển hướng (cấu hình `redirects` trong `astro.config.mjs`).
- **Không** dùng tùy chọn `i18n` có sẵn của Astro: nó chỉ hỗ trợ ngôn ngữ ở đầu đường dẫn. Song ngữ do `src/i18n/` tự xử lý.
- **Không đổi slug hay URL đã có**, nhất là `/privacy/en/<slug>/`: các link này sẽ được nộp cho Google Play và App Store.
- Nút chuyển ngôn ngữ phải đưa sang **đúng trang tương ứng** (hàm `switchLang`). Mỗi trang có `<html lang>`, `canonical`, `hreflang` vi/en/x-default (trong `BaseLayout.astro`).

## 5. Bản đồ mã nguồn

```
astro.config.mjs            site, trailingSlash, redirects
src/content.config.ts       schema 3 collection: products, docs, privacy
src/content/<collection>/<vi|en>/<slug>.md   TOÀN BỘ nội dung (id dạng "vi/chvault")
src/i18n/ui.ts              chữ giao diện VI/EN, email liên hệ, FAQ
src/i18n/utils.ts           url(section, lang, slug), switchLang, sectionOf, splitId, useTranslations
src/lib/content.ts          getProducts (lọc hidden, sắp theo order), pathsFor, hasPage, langPaths
src/layouts/BaseLayout.astro  <head>, hreflang, header/footer
src/components/             Header, Footer, ProductIcon, ProductMeta
src/pages/<mục>/[lang]/...  route; dùng getStaticPaths từ src/lib/content.ts
src/pages/404.astro         404 song ngữ (GitHub Pages chỉ có 1 trang 404)
src/styles/global.css       toàn bộ CSS, biến màu ở :root
scripts/process_icons.py    resources/icons/* → public/images/icons/*-{256,512}.{png,webp} + favicon
public/CNAME                "zizolab.com" — KHÔNG xóa
resources/                  ảnh gốc (logo, web preview) — không sửa file gốc
```

### Quy tắc nội dung
- Dữ liệu sản phẩm chỉ có **một nguồn**: `src/content/products/<vi|en>/<slug>.md`. Không hard-code sản phẩm trong `.astro`.
- Mỗi sản phẩm phải có **cả bản VI và EN** với cùng slug.
- Các trường của sản phẩm: `name`, `summary`, `category` (app|game|tool|iot), `platforms`, `plannedPlatforms`, `status` (planned|in-development|beta|released), `icon?`, `order`, `hidden`.
- `hidden: true` → không tạo trang sản phẩm, tài liệu hay quyền riêng tư (xử lý trong `src/lib/content.ts`).
- Nút Tài liệu và Quyền riêng tư chỉ hiện khi có file `docs/` hoặc `privacy/` tương ứng (`hasPage`).
- `privacy/<lang>/website.md` là chính sách chung, hiện ở `/privacy/<lang>/`, không có trang riêng.
- Chữ giao diện thêm vào `src/i18n/ui.ts` cho **cả hai** ngôn ngữ (key của `en` phải trùng `vi`).

## 6. Ràng buộc kỹ thuật (không được phá)

- **Không cookie, không tracking, không analytics, không tải font hay script từ bên thứ ba.** Trang Quyền riêng tư đang cam kết điều này. Muốn thêm gì gửi request ra ngoài thì phải hỏi chủ dự án trước và cập nhật chính sách.
- Website phải dùng tốt trên điện thoại. Ảnh phải có `alt`. Mỗi trang có `title` và `description`.
- Giữ trang tĩnh (`output: static`). Không thêm adapter hay server.
- Không đặt `base` trong `astro.config.mjs` (đang dùng tên miền riêng ở gốc).
- Giao diện tối: nền `#0b1220`, nhấn `#4cc9f0`, màu thương hiệu `#02ffd0` (lấy từ `resources/web preview.png` và logo).

## 7. Git

- Repo này dùng email **ẩn danh** `144983714+xeko1978@users.noreply.github.com` (cấu hình riêng trong repo). Giữ nguyên, không commit bằng email cá nhân.
- `.gitignore` đã loại `node_modules/`, `dist/`, `.astro/`, `.env*`, `.claude/`.
- Line ending: LF (`.gitattributes`).

## 8. Hạ tầng — KHÔNG đụng vào nếu không được yêu cầu

- DNS ở Hostinger: 4 bản ghi A `185.199.108-111.153`, 4 bản ghi AAAA `2606:50c0:8000-8003::153`, CNAME `www` → `xeko1978.github.io`, TXT `_github-pages-challenge-xeko1978` (xác minh tên miền, **không xóa**). Các bản ghi email (`reach-*._domainkey`, `_dmarc`, SPF) cũng giữ nguyên.
- GitHub Settings → Pages: Source = GitHub Actions, Custom domain = `zizolab.com`, Enforce HTTPS = bật.

## 9. Trạng thái hiện tại (cập nhật 2026-12)

- **Giai đoạn 1 đã xong:** website chạy ở https://zizolab.com.
- Sản phẩm đang hiện: **Route Video Tracker** (đang phát triển) và 4 ý tưởng `status: planned`: Zizo Logic (game), Zizo Focus, Zizo QR, Zizo Home Sensor (IoT).
- **CHVault** và **App Đồng Hành** đang `hidden: true`. Chủ dự án tạm dừng 2 app này vì rủi ro quyền riêng tư và pháp lý (dữ liệu mật khẩu; dữ liệu trẻ em và sức khỏe). **Không tự bỏ ẩn.**
- Các trang privacy của app vẫn là **bản nháp** (`draft: true`), còn nhiều `[CẦN BỔ SUNG]`. Chưa được nộp cho store.
- Chưa có icon riêng cho các app: đang hiện ô chữ cái đầu (`ProductIcon.astro`).
- Email liên hệ `zizolab@gmail.com` là tạm thời.
- Việc tiếp theo: xem **ROADMAP.md**, gồm Giai đoạn 2 (giao diện, sáng/tối, OG image, webmanifest), Giai đoạn 3 (nội dung, privacy chính thức), Giai đoạn 4 (sitemap, robots, SEO), Giai đoạn 5 (form liên hệ, trang tải app…). **Chỉ làm giai đoạn nào khi chủ dự án yêu cầu.**
