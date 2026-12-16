"""Prepare images for the site. Run after adding or changing screenshots:

    python tools/images.py

- Converts every project screenshot (public/images/projects/<slug>/*.png|jpg) to WebP,
  at most 1600 px wide plus an 800 px copy (<name>.webp, <name>-800.webp).
- Converts the GIFs in public/images/ to animated WebP.
- Writes content/image-sizes.json ({"/images/...webp": [width, height]}) so build.mjs can
  set width/height on every <img> and avoid layout shift.
- Makes favicon.ico from icon-512.png (run `node tools/icons.mjs` first after a logo change) and draws the social preview images (public/og/*.png) from content/projects.mjs
  metadata in content/og.json (written by build.mjs, so run the build once first).

Needs Pillow. Originals are left in place.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
FONT_DIR = Path("C:/Windows/Fonts")
INK = (20, 21, 27)
YELLOW = (255, 212, 71)
PAPER = (250, 250, 247)


def font(size, bold=True):
    for name in (["bahnschrift.ttf"] if bold else []) + ["arialbd.ttf" if bold else "arial.ttf"]:
        p = FONT_DIR / name
        if p.exists():
            f = ImageFont.truetype(str(p), size)
            if name == "bahnschrift.ttf":
                try:
                    f.set_variation_by_name("Bold")
                except Exception:
                    pass
            return f
    return ImageFont.load_default(size)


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


def bordered_card(fill, size):
    """A flat brutalist card: coloured panel with a black border and hard shadow."""
    w, h = size
    img = Image.new("RGB", size, (231, 234, 238))
    d = ImageDraw.Draw(img)
    # dot grid
    for x in range(12, w, 24):
        for y in range(12, h, 24):
            d.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(196, 200, 208))
    d.rounded_rectangle((60, 54, w - 44, h - 38), 28, fill=INK)  # shadow
    d.rounded_rectangle((44, 38, w - 60, h - 54), 28, fill=fill, outline=INK, width=5)
    return img, d


def wrap(d, text, f, width):
    words, lines, line = text.split(), [], ""
    for word in words:
        test = f"{line} {word}".strip()
        if d.textlength(test, font=f) <= width:
            line = test
        else:
            lines.append(line)
            line = word
    lines.append(line)
    return lines


def og_images(sizes):
    meta = json.loads((ROOT / "content" / "og.json").read_text(encoding="utf-8"))
    out_dir = PUBLIC / "og"
    out_dir.mkdir(exist_ok=True)
    colours = {k: tuple(int(v[i : i + 2], 16) for i in (1, 3, 5)) for k, v in meta["colours"].items()}

    # Home / default card
    img, d = bordered_card(YELLOW, (1200, 630))
    d.text((100, 110), "Omkar Mahindrakar", font=font(92), fill=INK)
    d.text((104, 230), "ML / AI and backend engineer", font=font(46, bold=False), fill=INK)
    for i, line in enumerate(wrap(d, meta["tagline"], font(30, bold=False), 900)):
        d.text((104, 320 + i * 42), line, font=font(30, bold=False), fill=(60, 60, 66))
    d.text((104, 500), "omkarmahindrakar.tech", font=font(30), fill=INK)
    img.save(out_dir / "home.png", optimize=True)

    for p in meta["projects"]:
        img, d = bordered_card(colours[p["colour"]], (1200, 630))
        shot = None
        if p.get("image"):
            shot = Image.open(PUBLIC / p["image"].lstrip("/")).convert("RGB")
        text_w = 560 if shot else 960
        title_font = font(78 if len(p["name"]) < 16 else 56)
        y = 100
        for line in wrap(d, p["name"], title_font, text_w):
            d.text((100, y), line, font=title_font, fill=INK)
            y += title_font.size + 10
        y += 20
        for line in wrap(d, p["description"], font(30, bold=False), text_w)[:6]:
            d.text((102, y), line, font=font(30, bold=False), fill=(40, 40, 46))
            y += 42
        d.text((102, 500), "omkarmahindrakar.tech/projects", font=font(26), fill=INK)
        if shot:
            box_w, box_h = 420, 420
            shot.thumbnail((box_w, box_h), Image.LANCZOS)
            x0 = 1200 - 100 - shot.width
            y0 = 315 - shot.height // 2 - 8
            d.rectangle((x0 + 10, y0 + 10, x0 + shot.width + 10, y0 + shot.height + 10), fill=INK)
            img.paste(shot, (x0, y0))
            d.rectangle((x0, y0, x0 + shot.width, y0 + shot.height), outline=INK, width=4)
        img.save(out_dir / f"{p['slug']}.png", optimize=True)


def favicons():
    """favicon.ico from public/icon-512.png, which tools/icons.mjs renders from public/logo.svg."""
    big = Image.open(PUBLIC / "icon-512.png").convert("RGBA")
    big.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])


if __name__ == "__main__":
    sizes = {}
    screenshots(sizes)
    gifs(sizes)
    (ROOT / "content" / "image-sizes.json").write_text(json.dumps(sizes, indent=1, sort_keys=True), encoding="utf-8")
    favicons()
    if (ROOT / "content" / "og.json").exists():
        og_images(sizes)
    else:
        print("content/og.json missing: run `npm run build` once, then this script again for the social images.")
    print(f"{len(sizes)} images processed")
