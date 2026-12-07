"""Xử lý icon cho website ZizoLab.

Chạy lại mỗi khi thêm hoặc thay icon trong resources/icons/:

    python scripts/process_icons.py

- File gốc trong resources/ được giữ nguyên, không bị ghi đè.
- Cần: pip install pillow numpy
- Mỗi ảnh trong resources/icons/ được: xóa nền thành trong suốt (xem REMOVE_BACKGROUND), cắt viền thừa (nền một màu hoặc trong suốt),
  đệm lại cho vuông, rồi xuất cỡ 256 và 512 px (PNG + WebP) vào public/images/icons/.
- Tên file xuất ra = tên file gốc dạng "slug" (chữ thường, gạch ngang),
  hoặc theo bảng NAME_MAP bên dưới. Icon của app nên đặt tên đúng slug sản phẩm
  (ví dụ resources/icons/chvault.png -> public/images/icons/chvault-256.png).
- Favicon được tạo từ icon thương hiệu (BRAND_ICON).
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "resources" / "icons"
OUT_DIR = ROOT / "public" / "images" / "icons"
PUBLIC_DIR = ROOT / "public"

# Đổi tên file gốc -> tên dùng trên web
NAME_MAP = {
    "Letter Z icon": "zizolab",
}
# Icon dùng để tạo favicon (tên sau khi đổi)
BRAND_ICON = "zizolab"

# Xóa nền một màu, chuyển thành nền trong suốt. Tên nào cần giữ nền thì thêm vào KEEP_BACKGROUND.
REMOVE_BACKGROUND = True
KEEP_BACKGROUND: set[str] = set()
BG_TOLERANCE = 12  # chênh lệch màu (0-255) vẫn coi là nền
BG_SOFT = 60  # khoảng chuyển tiếp để viền mượt (khử răng cưa)

SIZES = (256, 512)
MARGIN = 0.12  # khoảng đệm quanh hình sau khi cắt viền (tỉ lệ theo cạnh)
EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def remove_background(img: Image.Image) -> Image.Image:
    """Biến màu nền (lấy ở góc trên trái) thành trong suốt, giữ viền mượt."""
    arr = np.asarray(img.convert("RGBA")).astype(np.float32)
    rgb, alpha = arr[..., :3], arr[..., 3] / 255.0
    bg = rgb[0, 0]
    if alpha[0, 0] < 0.06:  # đã trong suốt sẵn
        return img.convert("RGBA")
    dist = np.abs(rgb - bg).max(axis=-1)
    a = np.clip((dist - BG_TOLERANCE) / BG_SOFT, 0.0, 1.0)
    # Bỏ phần màu nền đã trộn vào viền: c = bg + (p - bg) / a
    safe = np.where(a > 0, a, 1.0)[..., None]
    fg = np.clip(bg + (rgb - bg) / safe, 0, 255)
    out = np.dstack([fg, a * alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(out)


def trim_and_square(img: Image.Image) -> Image.Image:
    """Cắt viền một màu/trong suốt rồi đệm lại thành hình vuông cùng màu nền."""
    img = img.convert("RGBA")
    corner = img.getpixel((0, 0))
    transparent = corner[3] < 16

    if transparent:
        bbox = img.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox()
        fill = (0, 0, 0, 0)
    else:
        bg = Image.new("RGBA", img.size, corner)
        diff = ImageChops.difference(img, bg).convert("L")
        bbox = diff.point(lambda v: 255 if v > 24 else 0).getbbox()
        fill = corner

    if bbox:
        img = img.crop(bbox)

    side = int(max(img.size) * (1 + 2 * MARGIN))
    canvas = Image.new("RGBA", (side, side), fill)
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2), img)
    return canvas


def save_sizes(img: Image.Image, name: str) -> None:
    for size in SIZES:
        resized = img.resize((size, size), Image.LANCZOS)
        resized.save(OUT_DIR / f"{name}-{size}.png", optimize=True)
        resized.save(OUT_DIR / f"{name}-{size}.webp", quality=90, method=6)


def make_favicons(img: Image.Image) -> None:
    img.resize((32, 32), Image.LANCZOS).save(PUBLIC_DIR / "favicon-32.png", optimize=True)
    img.resize((180, 180), Image.LANCZOS).save(PUBLIC_DIR / "apple-touch-icon.png", optimize=True)
    img.save(PUBLIC_DIR / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])


def main() -> int:
    if not SRC_DIR.is_dir():
        print(f"Không thấy thư mục {SRC_DIR}")
        return 1
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    processed: dict[str, Image.Image] = {}
    for path in sorted(SRC_DIR.iterdir()):
        if path.suffix.lower() not in EXTS:
            continue
        name = NAME_MAP.get(path.stem, slugify(path.stem))
        with Image.open(path) as src:
            img = src.convert("RGBA")
        if REMOVE_BACKGROUND and name not in KEEP_BACKGROUND:
            img = remove_background(img)
        img = trim_and_square(img)
        save_sizes(img, name)
        processed[name] = img
        print(f"  {path.name} -> images/icons/{name}-{{256,512}}.{{png,webp}}")

    if BRAND_ICON in processed:
        make_favicons(processed[BRAND_ICON])
        print("  favicon.ico, favicon-32.png, apple-touch-icon.png")
    else:
        print(f"Cảnh báo: không có icon thương hiệu '{BRAND_ICON}', bỏ qua favicon.")
    print("Xong.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
