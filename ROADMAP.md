# ROADMAP — ZizoLab website

## ✅ Giai đoạn 1 — Simple Web & Hosting (đã xong)

- Website Astro song ngữ VI/EN, 4 mục (Sản phẩm, Tài liệu, Hỗ trợ, Quyền riêng tư), 3 sản phẩm
- Đường dẫn thống nhất `/<mục>/<vi|en>/<slug>/`, có `hreflang` và `canonical`
- Script xử lý icon và favicon (nền trong suốt)
- Deploy tự động bằng GitHub Actions và GitHub Pages
- Tên miền `zizolab.com` trỏ từ Hostinger, đã xác minh tên miền, HTTPS (Let's Encrypt)

## Trạng thái sản phẩm trên website

| Sản phẩm | Trạng thái | Ghi chú |
|---|---|---|
| Route Video Tracker | Đang phát triển | Đang hiển thị |
| Zizo Logic (game), Zizo Focus, Zizo QR, Zizo Home Sensor (IoT) | Ý tưởng (`status: planned`) | Đang hiển thị, gắn nhãn "Ý tưởng / Concept"; chưa có trang tài liệu và quyền riêng tư |
| CHVault, App Đồng Hành | **Tạm ẩn** (`hidden: true`) | Tạm dừng vì rủi ro về quyền riêng tư và pháp lý (dữ liệu mật khẩu; dữ liệu trẻ em và sức khỏe). File nội dung vẫn giữ; muốn hiện lại thì xóa dòng `hidden: true` |

Khi một ý tưởng bắt đầu làm thật: đổi `status: planned` → `in-development`, thêm file `docs/<lang>/<slug>.md` và `privacy/<lang>/<slug>.md`.

## Nội dung còn thiếu `[CẦN BỔ SUNG]`

*(Các mục của CHVault và App Đồng Hành chỉ cần làm nếu quyết định phát hành lại.)*

### Sản phẩm
| File | Cần bổ sung |
|---|---|
| `src/content/products/vi/dong-hanh.md`, `en/dong-hanh.md` | Danh sách tính năng; nền tảng cụ thể (Android / iOS?) |
| `src/content/products/vi/route-video-tracker.md`, `en/route-video-tracker.md` | Các tính năng khác |
| `src/components/ProductMeta.astro` | Chữ `[CẦN BỔ SUNG]` tự hiện khi một sản phẩm chưa khai báo `platforms` (hiện không còn sản phẩm nào thiếu) |

### Quyền riêng tư (bản nháp, cần hoàn thiện trước khi nộp Google Play / App Store)
| File | Cần bổ sung |
|---|---|
| `src/content/privacy/vi/chvault.md`, `en/chvault.md` | Nơi lưu và cách mã hóa dữ liệu; nhà phát triển có truy cập được dữ liệu không; quyền Google yêu cầu; dữ liệu trên Google Drive; cách lưu khóa TOTP; chia sẻ với bên thứ ba và thống kê; cách xóa dữ liệu |
| `src/content/privacy/vi/route-video-tracker.md`, `en/route-video-tracker.md` | Danh sách quyền (camera, vị trí, micro, bộ nhớ); nơi lưu video và hành trình; ghi vị trí khi chạy nền; dịch vụ bản đồ; bên thứ ba; cách xóa dữ liệu |
| `src/content/privacy/vi/dong-hanh.md`, `en/dong-hanh.md` | **Dữ liệu trẻ em:** dữ liệu thu thập; người quản lý ứng dụng; cách xin đồng ý của cha mẹ hoặc người giám hộ; lưu trữ và bảo vệ; quảng cáo, thống kê, bên thứ ba; cách xem, sửa, xóa dữ liệu; tuân thủ Google Play Families, App Store Kids, COPPA, GDPR, Nghị định 13/2023/NĐ-CP |

### Checklist trước khi nộp link cho Google Play / App Store
- [ ] Đổi `draft: true` → `draft: false`, cập nhật `updated`, không còn `[CẦN BỔ SUNG]`
- [ ] Chính sách ghi đúng tên app và tên nhà phát triển như trên trang store
- [ ] Nội dung khớp với form Data safety (Google Play) và App Privacy (Apple)
- [ ] Trang hướng dẫn xóa tài khoản/dữ liệu (Google Play yêu cầu nếu app có tài khoản), ví dụ `/privacy/en/chvault/delete/`
- [ ] CHVault: xác minh tên miền trên Google Search Console; xác minh OAuth (Google Drive); chính sách nêu việc dùng dữ liệu Google và tuân thủ Google API Services User Data Policy
- [ ] App Đồng Hành: đáp ứng Google Play Families Policy và Apple Kids Category; khớp với khai báo độ tuổi người dùng
- Link nộp store (không đổi sau khi nộp): `https://zizolab.com/privacy/en/<slug>/`; Support URL: `https://zizolab.com/support/en/`

Tìm nhanh mọi chỗ còn thiếu:

```powershell
Get-ChildItem src -Recurse -File | Select-String "CẦN BỔ SUNG"
```

### Khác
- Icon riêng cho 3 app (đang hiện ô chữ cái đầu): đặt vào `resources/icons/<slug>.png` rồi chạy `npm run icons`
- Email liên hệ `zizolab@gmail.com` là tạm thời, đổi trong `src/i18n/ui.ts` và các file `privacy/*.md`

## Giai đoạn 2 — Hoàn thiện giao diện và tài nguyên
- Hoàn thiện giao diện theo web preview, thêm chế độ sáng/tối
- Bộ icon đầy đủ, ảnh Open Graph 1200×630, `site.webmanifest`
- Trang chi tiết sản phẩm đầy đủ: tính năng, ảnh chụp màn hình

## Giai đoạn 3 — Hoàn thiện nội dung
- Tài liệu hướng dẫn đầy đủ cho từng app (VI + EN)
- Chính sách quyền riêng tư chính thức cho từng app, đủ để nộp Google Play / App Store
- FAQ chi tiết cho từng sản phẩm

## Giai đoạn 4 — SEO và chất lượng
- `sitemap.xml`, `robots.txt`, đăng ký Google Search Console
- Kiểm tra khả năng tiếp cận (độ tương phản, dùng bằng bàn phím) và tốc độ tải (Lighthouse)

## Giai đoạn 5 — Mở rộng tính năng
- Form liên hệ (Formspree hoặc dịch vụ tương tự)
- Trang tải app và changelog theo phiên bản
- Thống kê truy cập không dùng cookie
- Thêm sản phẩm IoT và các sản phẩm khác
