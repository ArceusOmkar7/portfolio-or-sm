"""Prepare images for the site. Run after adding or changing screenshots:

    python tools/images.py

- Converts every project screenshot (public/images/projects/<slug>/*.png|jpg) to WebP,
  at most 1600 px wide plus an 800 px copy (<name>.webp, <name>-800.webp).
- Converts the GIFs in public/images/ to animated WebP.
- Writes content/image-sizes.json ({"/images/...webp": [width, height]}) so build.mjs can
  set width/height on every <img> and avoid layout shift.
- Makes favicon.ico from icon-512.png. Icons and social cards are rendered by tools/render.mjs.

Needs Pillow. Originals are left in place.
"""
import json
from pathlib import Path

from PIL import Image, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


def screenshots(sizes):
    for src in sorted((PUBLIC / "images" / "projects").glob("*/*")):
        if src.suffix.lower() not in (".png", ".jpg", ".jpeg") or src.stem.endswith("-800"):
            continue
        im = Image.open(src).convert("RGB")
        for width, suffix in ((1600, ""), (800, "-800")):
            out = src.with_name(f"{src.stem}{suffix}.webp")
            copy = im.copy()
            if copy.width > width:
                copy = copy.resize((width, round(copy.height * width / copy.width)), Image.LANCZOS)
            copy.save(out, "WEBP", quality=82, method=6)
            if not suffix:
                sizes["/" + out.relative_to(PUBLIC).as_posix()] = [copy.width, copy.height]


def gifs(sizes):
    for src in (PUBLIC / "images").glob("*.gif"):
        im = Image.open(src)
        frames, durations = [], []
        for frame in ImageSequence.Iterator(im):
            frames.append(frame.convert("RGBA"))
            durations.append(frame.info.get("duration", 80))
        out = src.with_suffix(".webp")
        frames[0].save(out, "WEBP", save_all=True, append_images=frames[1:], duration=durations, loop=0, quality=70, method=6)
        sizes["/" + out.relative_to(PUBLIC).as_posix()] = [im.width, im.height]


def favicons():
    """favicon.ico from public/icon-512.png, which tools/render.mjs renders from public/logo.svg."""
    big = Image.open(PUBLIC / "icon-512.png").convert("RGBA")
    big.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])


if __name__ == "__main__":
    sizes = {}
    screenshots(sizes)
    gifs(sizes)
    (ROOT / "content" / "image-sizes.json").write_text(json.dumps(sizes, indent=1, sort_keys=True), encoding="utf-8")
    favicons()
    print(f"{len(sizes)} images processed")
