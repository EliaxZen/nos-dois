from pathlib import Path

from PIL import Image, ImageOps

SRC = Path("assets/icon-source.jpg")
OUT = Path("assets")
RES = Path("android/app/src/main/res")
CREAM = (248, 239, 232, 255)

# legacy launcher + round
LEGACY = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
# adaptive layers
ADAPTIVE = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}


def fit_on_canvas(img, size, pad_ratio=0.12, bg=CREAM):
    canvas = Image.new("RGBA", (size, size), bg)
    max_side = int(size * (1 - 2 * pad_ratio))
    fitted = ImageOps.contain(img, (max_side, max_side), Image.Resampling.LANCZOS)
    x = (size - fitted.width) // 2
    y = (size - fitted.height) // 2
    canvas.paste(fitted, (x, y), fitted)
    return canvas


def contain_centered(img, size, max_ratio=0.66):
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    max_side = int(size * max_ratio)
    fitted = ImageOps.contain(img, (max_side, max_side), Image.Resampling.LANCZOS)
    x = (size - fitted.width) // 2
    y = (size - fitted.height) // 2
    canvas.paste(fitted, (x, y), fitted)
    return canvas


def to_mono(img):
    mono = ImageOps.autocontrast(img.convert("L"))
    mono = mono.point(lambda p: 0 if p < 160 else 255)
    mono_rgba = Image.new("RGBA", mono.size)
    pixels = mono.load()
    out_px = mono_rgba.load()
    for px in range(mono.width):
        for py in range(mono.height):
            v = pixels[px, py]
            out_px[px, py] = (0, 0, 0, 255 - v)
    return mono_rgba


def save_webp(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "WEBP", quality=90, method=6)


def main():
    src = Image.open(SRC).convert("RGBA")
    bbox = src.getbbox()
    if bbox:
        src = src.crop(bbox)

    icon = fit_on_canvas(src, 1024, pad_ratio=0.08)
    icon.convert("RGB").save(OUT / "icon.png", "PNG", optimize=True)

    fg = contain_centered(src, 1024, 0.66)
    fg.save(OUT / "android-icon-foreground.png", "PNG", optimize=True)

    Image.new("RGBA", (1024, 1024), CREAM).save(OUT / "android-icon-background.png", "PNG", optimize=True)

    mono_src = to_mono(src)
    mono_canvas = contain_centered(mono_src, 1024, 0.66)
    mono_canvas.save(OUT / "android-icon-monochrome.png", "PNG", optimize=True)

    splash = fit_on_canvas(src, 1024, pad_ratio=0.18)
    splash.convert("RGB").save(OUT / "splash-icon.png", "PNG", optimize=True)

    fit_on_canvas(src, 48, pad_ratio=0.06).convert("RGB").save(OUT / "favicon.png", "PNG", optimize=True)

    for folder, size in LEGACY.items():
        legacy = fit_on_canvas(src, size, pad_ratio=0.08)
        save_webp(legacy, RES / folder / "ic_launcher.webp")
        save_webp(legacy, RES / folder / "ic_launcher_round.webp")

    for folder, size in ADAPTIVE.items():
        save_webp(contain_centered(src, size, 0.66), RES / folder / "ic_launcher_foreground.webp")
        save_webp(Image.new("RGBA", (size, size), CREAM), RES / folder / "ic_launcher_background.webp")
        save_webp(contain_centered(mono_src, size, 0.66), RES / folder / "ic_launcher_monochrome.webp")

    # splash drawable if present
    for name in ("splashscreen_logo.png", "splashscreen_logo.webp"):
        for density in ("drawable", "drawable-hdpi", "drawable-mdpi", "drawable-xhdpi", "drawable-xxhdpi", "drawable-xxxhdpi"):
            path = RES / density / name
            if path.exists() or density == "drawable-xxhdpi":
                size = {"drawable": 288, "drawable-mdpi": 192, "drawable-hdpi": 288, "drawable-xhdpi": 384, "drawable-xxhdpi": 576, "drawable-xxxhdpi": 768}.get(density, 288)
                fit_on_canvas(src, size, pad_ratio=0.2).convert("RGB").save(path.with_suffix(".png"), "PNG", optimize=True)

    print("icons + android mipmaps ok")


if __name__ == "__main__":
    main()
