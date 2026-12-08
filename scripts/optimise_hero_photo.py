"""Optimise a hero photograph for the homepage.

Creates responsive WebP versions (768, 1280, 1920 and 2560 px wide, plus the
source width when smaller) plus a JPEG fallback in assets/images/.

Usage:
    python scripts/optimise_hero_photo.py "path/to/photo.jpg" [output-name]

Default output name: hero-solar-piling-construction
Requires Pillow (pip install pillow).
"""
import os
import sys

from PIL import Image, ImageOps

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")
WIDTHS = (768, 1280, 1920, 2560)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    name = sys.argv[2] if len(sys.argv) > 2 else "hero-solar-piling-construction"
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    print(f"source {im.width}x{im.height}")
    made = []
    widths = sorted({w for w in WIDTHS if w < im.width} | {im.width})
    for w in widths:
        h = round(im.height * w / im.width)
        r = im.resize((w, h), Image.LANCZOS)
        path = os.path.join(OUT, f"{name}-{w}.webp")
        r.save(path, "WEBP", quality=80, method=6)
        made.append((w, h, path))
        print(f"  {os.path.basename(path)}  {w}x{h}  {os.path.getsize(path) // 1024} KB")
    fw = min(1600, im.width)
    fb = im.resize((fw, round(im.height * fw / im.width)), Image.LANCZOS)
    jpg = os.path.join(OUT, f"{name}.jpg")
    fb.save(jpg, "JPEG", quality=80, optimize=True, progressive=True)
    print(f"  {os.path.basename(jpg)}  {fb.width}x{fb.height}  {os.path.getsize(jpg) // 1024} KB (fallback)")


if __name__ == "__main__":
    main()
