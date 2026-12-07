# PROMPT CHO CLAUDE CODE — Website giới thiệu sản phẩm lập trình (GitHub Pages + tên miền Hostinger, song ngữ Việt–Anh)

## 1. Vai trò và cách làm việc

Bạn là người hướng dẫn và lập trình web cho tôi. Tôi biết dùng máy tính và Git ở mức cơ bản nhưng chưa từng tự dựng website hay cấu hình DNS.

Quy tắc làm việc:
- Luôn trả lời tôi bằng **tiếng Việt**.
- **Ưu tiên số 1: website lên mạng và truy cập được bằng tên miền của tôi càng sớm càng tốt.** Giai đoạn 1 chỉ làm phần tối thiểu. Phần nào làm đẹp hay bổ sung được để sau thì ghi vào danh sách cho các giai đoạn sau, đừng làm ngay.
- Chỉ làm **Giai đoạn 1**. Các giai đoạn sau chỉ làm khi tôi yêu cầu.
- Trong Giai đoạn 1, dừng lại chờ tôi ở mỗi bước tôi phải tự làm trên trình duyệt (GitHub, Hostinger). Ghi rõ: vào trang nào, bấm vào đâu, điền gì. Chờ tôi báo "xong" rồi mới đi tiếp.
- Bước nào làm được trên máy (tạo file, chạy lệnh, git) thì bạn tự làm, nhưng giải thích ngắn gọn lệnh đó để làm gì.
- **Không bao giờ** hỏi, lưu hay commit mật khẩu, token hoặc khóa bí mật. Việc đăng nhập GitHub để tôi tự làm (qua `gh auth login` hoặc Git Credential Manager).
- **Không bịa** tính năng sản phẩm. Thông tin nào chưa có thì để placeholder `[CẦN BỔ SUNG: ...]`.
- Trước khi bắt đầu, hỏi tôi một lần, gộp chung:
  1. Tên miền chính xác (ví dụ `tenmien.com`)
  2. Tên tài khoản GitHub (nếu chưa có thì hướng dẫn tôi tạo)
  3. Email liên hệ để hiển thị trên trang Support
  4. Tên thương hiệu hoặc tên cá nhân hiển thị trên web

## 2. Bối cảnh

- Tôi đã mua tên miền ở **Hostinger**, **không** mua hosting.
- Mục tiêu: host website **miễn phí bằng GitHub Pages**, trỏ tên miền Hostinger về đó, có HTTPS.
- Thư mục làm việc hiện tại có sẵn thư mục `resources\` gồm:
  - **icon** của các app (file PNG, cần chỉnh lại cho hợp với web)
  - **web preview** (ảnh hoặc bản mẫu giao diện tôi muốn tham khảo)
- Website **song ngữ Việt và Anh** ngay từ đầu, có nút chuyển ngôn ngữ trên menu.
- Sau này website sẽ được mở rộng, nên ngay từ Giai đoạn 1 cấu trúc phải đúng hướng. Website đơn giản nhưng không được làm kiểu "vứt đi rồi viết lại".

## 3. Nội dung website

Đây là trang web giới thiệu các sản phẩm lập trình của tôi: apps, IoT và các sản phẩm khác.

### 3.1. Bốn trang chính (menu điều hướng)
1. **Products / Sản phẩm** (trang chủ): lưới thẻ sản phẩm gồm icon, tên, mô tả một dòng, nền tảng, trạng thái "Đang phát triển / In development".
2. **Documentation / Tài liệu**: tài liệu hướng dẫn, chia theo từng sản phẩm.
3. **Support / Hỗ trợ**: email liên hệ (dạng `mailto:`) và vài câu FAQ chung.
4. **Privacy / Quyền riêng tư**: chính sách quyền riêng tư, có **URL riêng cho từng app** (ví dụ `/privacy/chvault/` và `/en/privacy/chvault/`), vì Google Play và App Store yêu cầu link privacy policy cho mỗi ứng dụng.

### 3.2. Ba sản phẩm hiện tại (đều đang lập trình)

| Sản phẩm | Mô tả | Ghi chú nội dung |
|---|---|---|
| **App Đồng Hành** (Companion app) | Ứng dụng trợ giúp cho trẻ tự kỷ | Giọng văn ấm áp, tôn trọng, không kỳ thị. Phần Privacy phải nói rõ cách xử lý dữ liệu của trẻ em (trẻ vị thành niên). Tính năng: `[CẦN BỔ SUNG]` |
| **CHVault** (điện thoại + máy tính) | Lưu trữ thông tin cá nhân và mật khẩu | Android và Windows trước, iOS/macOS sau. Dữ liệu được mã hóa, mở app bằng PIN, đăng nhập Google, đồng bộ qua Google Drive, lưu và tạo mã xác thực 6 số (TOTP). |
| **Route Video Tracker** | Quay video có lưu lại hành trình (GPS) | Android và Windows trước, iOS/macOS sau. Video hiển thị kèm bản đồ hành trình. Tính năng: `[CẦN BỔ SUNG]` |

---

## 4. GIAI ĐOẠN 1 — Simple Web & Hosting (làm ngay)

**Mục tiêu khi xong giai đoạn:** gõ `https://tenmien.com` thì ra website song ngữ, có 4 trang và 3 sản phẩm, chạy HTTPS.

### Bước 1.1 — Khảo sát nhanh tài nguyên
- Liệt kê thư mục `resources\`, mô tả ngắn các icon và ảnh web preview.
- Lấy phong cách từ web preview (màu, font, bố cục) và tóm tắt trong 3–4 dòng. Chỉ hỏi tôi nếu preview không rõ ràng.

### Bước 1.2 — Xử lý icon tối thiểu
- **Giữ nguyên file gốc** trong `resources\`.
- Viết một script Python (Pillow), lưu ở `scripts/`, để chạy lại được khi thay icon. Script làm các việc sau:
  - Làm vuông icon, cắt viền thừa, xuất cỡ 256 px và 512 px (PNG và WebP) vào thư mục ảnh của web
  - Tạo favicon cơ bản: `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png` (180 px)
- Để Giai đoạn 2: ảnh Open Graph, `site.webmanifest`, các cỡ icon khác.

### Bước 1.3 — Dựng website song ngữ
- Công nghệ: **Astro** (trang tĩnh, header/footer dùng chung, có sẵn i18n, tài liệu viết bằng Markdown, mở rộng dễ). Kiểm tra Node.js trên máy; nếu chưa có thì hướng dẫn tôi cài bản LTS.
  - Nếu bạn thấy có lý do chính đáng để dùng công nghệ khác thì nêu lý do và hỏi tôi trước.
- Song ngữ:
  - Tiếng Việt là ngôn ngữ mặc định ở `/`, tiếng Anh ở `/en/`
  - Nút chuyển ngôn ngữ đưa người dùng sang **đúng trang tương ứng** ở ngôn ngữ kia, không phải về trang chủ
  - Chữ của giao diện (menu, nút bấm) để trong file dịch riêng; nội dung sản phẩm có bản cho cả hai ngôn ngữ
  - Có thẻ `<html lang>` và `hreflang` đúng chuẩn
- Dữ liệu sản phẩm để ở **một nơi duy nhất** (content collection), sao cho thêm sản phẩm mới chỉ cần thêm file nội dung (VI + EN) và icon.
- Nội dung tối thiểu cho Giai đoạn 1:
  - **Products:** 3 thẻ sản phẩm. Trang chi tiết của từng sản phẩm chỉ cần icon, mô tả ngắn, nền tảng, trạng thái và các link Docs/Support/Privacy
  - **Documentation:** trang mục lục và một trang "Đang soạn / Coming soon" cho mỗi sản phẩm
  - **Support:** email liên hệ và 3–4 câu FAQ chung
  - **Privacy:** một chính sách chung ngắn, trung thực (website không dùng cookie, không tracking) và trang riêng cho từng app. Nội dung riêng của từng app ghi rõ là bản nháp `[CẦN BỔ SUNG]`, riêng App Đồng Hành phải có đoạn về dữ liệu trẻ em
- Yêu cầu kỹ thuật tối thiểu: responsive trên điện thoại, có alt cho ảnh, title và description cho mỗi trang, có trang 404 đơn giản, không dùng cookie hay tracking.
- Chạy `npm run dev` cho tôi xem thử ở localhost và chờ tôi duyệt nhanh.

### Bước 1.4 — Đưa lên GitHub Pages
- Hướng dẫn tôi tạo repository **public** trên GitHub. Đề xuất tên repo và giải thích ngắn sự khác nhau giữa repo `<username>.github.io` và repo thường khi dùng tên miền riêng.
- Tạo `.gitignore` (`node_modules`, `dist`, `.env`...), `git init`, commit, push lên nhánh `main`.
- Thêm workflow **GitHub Actions** chính thức của Astro để mỗi lần push lên `main` thì website tự build và deploy. Hướng dẫn tôi vào Settings → Pages → Source → chọn **GitHub Actions**.
- Kiểm tra website chạy ở địa chỉ tạm của GitHub.

### Bước 1.5 — Trỏ tên miền Hostinger
- Thêm file `public/CNAME` chứa tên miền.
- Hướng dẫn tôi từng bước trong **Hostinger → Domains → Manage → DNS / Nameservers**:
  - **Xóa** các bản ghi A/ALIAS/CNAME mặc định của Hostinger (trang parking) cho `@` và `www`
  - Thêm 4 bản ghi **A** cho `@` và các bản ghi **AAAA** (IPv6). Lấy địa chỉ IP từ tài liệu chính thức của GitHub Pages và kiểm tra lại cho chắc là còn đúng
  - Thêm bản ghi **CNAME** `www` → `<username>.github.io`
- Hướng dẫn **xác minh tên miền** trong GitHub (Settings → Pages → Add a verified domain, rồi thêm bản ghi TXT bên Hostinger) để chống người khác chiếm tên miền.
- Trong Settings → Pages: điền Custom domain, chờ kiểm tra DNS, bật **Enforce HTTPS**.
- Giải thích thời gian chờ DNS cập nhật và cách tự kiểm tra (`nslookup`).
- Kiểm tra cả `https://tenmien.com`, `https://www.tenmien.com` và `https://tenmien.com/en/` đều chạy.

### Bước 1.6 — Kết thúc Giai đoạn 1
- Viết `README.md` ngắn bằng tiếng Việt: cách chạy thử trên máy, cách sửa nội dung, cách deploy (chỉ cần `git push`).
- Tạo file `ROADMAP.md`, ghi:
  - Toàn bộ placeholder `[CẦN BỔ SUNG]` còn lại, kèm vị trí file
  - Danh sách việc đã hoãn sang các giai đoạn sau (mục 5)
- Báo cáo cho tôi: link website, những gì đã xong, việc tôi cần làm tiếp (nếu có).

---

## 5. CÁC GIAI ĐOẠN SAU (chỉ làm khi tôi yêu cầu)

Ghi các mục này vào `ROADMAP.md`, **không làm** trong Giai đoạn 1.

**Giai đoạn 2 — Hoàn thiện giao diện và tài nguyên**
- Hoàn thiện giao diện theo web preview, thêm chế độ sáng/tối
- Bộ icon đầy đủ, ảnh Open Graph 1200×630, `site.webmanifest`
- Trang chi tiết sản phẩm đầy đủ: tính năng, ảnh chụp màn hình

**Giai đoạn 3 — Hoàn thiện nội dung**
- Tài liệu hướng dẫn đầy đủ cho từng app (VI + EN)
- Chính sách Privacy chính thức cho từng app, đủ để nộp Google Play / App Store
- FAQ chi tiết cho từng sản phẩm

**Giai đoạn 4 — SEO và chất lượng**
- `sitemap.xml`, `robots.txt`, đăng ký Google Search Console
- Kiểm tra tiếp cận (độ tương phản, dùng bằng bàn phím), tốc độ tải (Lighthouse)

**Giai đoạn 5 — Mở rộng tính năng**
- Form liên hệ (Formspree hoặc dịch vụ tương tự)
- Trang tải app và changelog theo phiên bản
- Thống kê truy cập không dùng cookie
- Thêm sản phẩm IoT và các sản phẩm khác

---

## 6. Bắt đầu

Hãy chào ngắn gọn, hỏi tôi 4 thông tin ở mục 1, rồi bắt đầu **Giai đoạn 1, Bước 1.1**.
