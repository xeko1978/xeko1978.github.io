# ZizoLab — zizolab.com

Website giới thiệu sản phẩm của ZizoLab. Làm bằng [Astro](https://astro.build), song ngữ Việt–Anh, host miễn phí trên GitHub Pages.

- Website: https://zizolab.com
- Repo: https://github.com/xeko1978/xeko1978.github.io

## Chạy thử trên máy

Cần Node.js 22.23+ (bản LTS). Lần đầu chạy:

```powershell
npm install
```

Sau đó mỗi lần muốn xem thử:

```powershell
npm run dev
```

Mở http://localhost:4321. Sửa file nào thì trang tự cập nhật. Bấm `Ctrl+C` để dừng.

Muốn kiểm tra bản build giống hệt trên mạng: `npm run build`, rồi `npm run preview`.

## Cấu trúc đường dẫn

Mọi trang có dạng `/<mục>/<vi|en>/<sản phẩm>/`:

| Trang | Tiếng Việt | Tiếng Anh |
|---|---|---|
| Sản phẩm (trang chủ) | `/products/vi/` | `/products/en/` |
| Chi tiết sản phẩm | `/products/vi/chvault/` | `/products/en/chvault/` |
| Tài liệu | `/docs/vi/chvault/` | `/docs/en/chvault/` |
| Hỗ trợ | `/support/vi/` | `/support/en/` |
| Quyền riêng tư của app | `/privacy/vi/chvault/` | `/privacy/en/chvault/` |

`/` tự chuyển sang `/products/vi/`, `/en/` tự chuyển sang `/products/en/`.

## Sửa nội dung

| Muốn sửa | File |
|---|---|
| Thông tin sản phẩm | `src/content/products/vi/<slug>.md` và `src/content/products/en/<slug>.md` |
| Tài liệu hướng dẫn | `src/content/docs/<vi|en>/<slug>.md` (bỏ `draft: true` khi viết xong) |
| Chính sách quyền riêng tư | `src/content/privacy/<vi|en>/<slug>.md`, chính sách chung là `website.md` |
| Chữ trên menu, nút bấm, FAQ, email liên hệ | `src/i18n/ui.ts` |
| Màu sắc, giao diện | `src/styles/global.css` |

Phần đầu mỗi file `.md` (giữa hai dòng `---`) là thông tin cố định như tên, nền tảng, trạng thái. Phần bên dưới là nội dung viết bằng Markdown.

### Các trường trong phần đầu file sản phẩm

- `status`: `planned` (Ý tưởng), `in-development` (Đang phát triển), `beta`, `released` (Đã phát hành)
- `category`: `app`, `game`, `tool`, `iot`
- `hidden: true`: ẩn sản phẩm khỏi website (không tạo trang sản phẩm, tài liệu, quyền riêng tư) nhưng vẫn giữ file
- `order`: số nhỏ thì hiện trước

Nút "Tài liệu" và "Chính sách quyền riêng tư" chỉ hiện khi sản phẩm đã có file tương ứng trong `docs/` hoặc `privacy/`.

### Thêm sản phẩm mới

1. Copy một file có sẵn trong `src/content/products/vi/` và `src/content/products/en/`, đặt tên `<slug>.md`. Slug là chữ thường, không dấu, nối bằng gạch ngang, ví dụ `smart-home`.
2. Tạo file tương ứng trong `src/content/docs/` và `src/content/privacy/`, cả hai thư mục `vi/` và `en/`.
3. (Tùy chọn) Có icon thì đặt vào `resources/icons/<slug>.png`, chạy `npm run icons`, rồi thêm dòng `icon: <slug>` vào phần đầu hai file sản phẩm.

### Icon

Script `scripts/process_icons.py` (cần Python, `pip install pillow numpy`) đọc ảnh trong `resources/icons/`. Nó xóa nền thành trong suốt, cắt viền, làm vuông và xuất ra `public/images/icons/`. Nó cũng tạo favicon từ logo ZizoLab. File gốc không bị sửa.

## Đưa lên mạng (deploy)

Chỉ cần commit rồi push lên nhánh `main`:

```powershell
git add -A
git commit -m "Mô tả thay đổi"
git push
```

GitHub Actions (`.github/workflows/deploy.yml`) sẽ tự build và cập nhật website sau khoảng 1–2 phút. Xem tiến trình ở tab **Actions** của repo.

## Tên miền

Tên miền mua ở Hostinger, DNS trỏ về GitHub Pages:

- `@`: 4 bản ghi A `185.199.108-111.153` và 4 bản ghi AAAA `2606:50c0:8000-8003::153`
- `www`: CNAME trỏ tới `xeko1978.github.io`
- TXT `_github-pages-challenge-xeko1978`: bản ghi xác minh tên miền, **không được xóa**
- File `public/CNAME` chứa `zizolab.com`

Danh sách việc còn lại và các giai đoạn sau: xem [ROADMAP.md](ROADMAP.md).
