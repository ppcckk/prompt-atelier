# -*- coding: utf-8 -*-
r"""Generate store/icon assets from the app icon.

Run with the DSH bundled Python (Pillow + python-docx are available there):
  "C:\Users\22714\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" release-kit/tools/make_assets.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "icon-512.png"
OUT = ROOT / "release-kit" / "store-assets" / "icons"
BUILD = ROOT / "build"


def save_square(size: int, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.open(SRC).convert("RGBA")
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path, "PNG")


def save_canvas(size: tuple[int, int], path: Path, icon_ratio: float = 0.82) -> None:
    """Place the icon on a transparent canvas, centered."""
    path.parent.mkdir(parents=True, exist_ok=True)
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    side = int(min(size) * icon_ratio)
    icon = Image.open(SRC).convert("RGBA").resize((side, side), Image.LANCZOS)
    canvas.alpha_composite(icon, ((size[0] - side) // 2, (size[1] - side) // 2))
    canvas.save(path, "PNG")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for s in (1024, 512, 300, 256, 128, 64, 32):
        save_square(s, OUT / f"icon-{s}.png")

    # Linux icon theme sizes
    for s in (16, 32, 48, 64, 128, 256, 512):
        save_square(s, BUILD / "icons" / f"{s}x{s}.png")
        save_square(s, ROOT / "release-kit" / "linux" / "icons" / f"{s}x{s}.png")

    # macOS iconset + icns
    iconset = ROOT / "release-kit" / "macos" / "icon.iconset"
    iconset.mkdir(parents=True, exist_ok=True)
    pairs = [(16, "icon_16x16"), (32, "icon_16x16@2x"), (32, "icon_32x32"),
             (64, "icon_32x32@2x"), (128, "icon_128x128"), (256, "icon_128x128@2x"),
             (256, "icon_256x256"), (512, "icon_256x256@2x"), (512, "icon_512x512"),
             (1024, "icon_512x512@2x")]
    for size, name in pairs:
        save_square(size, iconset / f"{name}.png")
    base = Image.open(OUT / "icon-1024.png").convert("RGBA")
    base.save(ROOT / "build" / "icon.icns", format="ICNS")
    base.save(ROOT / "release-kit" / "macos" / "icon.icns", format="ICNS")

    # MSIX tile assets
    appx = BUILD / "appx" / "Assets"
    appx.mkdir(parents=True, exist_ok=True)
    save_square(44, appx / "Square44x44Logo.png")
    save_square(150, appx / "Square150x150Logo.png")
    save_square(50, appx / "StoreLogo.png")
    save_canvas((310, 150), appx / "Wide310x150Logo.png")
    # Release-kit copy for manual MSIX packaging
    msix_assets = ROOT / "release-kit" / "microsoft-store" / "msix" / "Assets"
    msix_assets.mkdir(parents=True, exist_ok=True)
    for name in ("Square44x44Logo.png", "Square150x150Logo.png", "StoreLogo.png", "Wide310x150Logo.png"):
        (msix_assets / name).write_bytes((appx / name).read_bytes())

    print("WROTE", OUT)
    print("WROTE", BUILD / "icon.icns")
    print("WROTE", iconset)
    print("WROTE", appx)


if __name__ == "__main__":
    main()
