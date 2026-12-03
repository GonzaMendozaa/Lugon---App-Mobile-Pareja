"""Genera los íconos de la app a partir de assets/brand/logo-source.webp.

El logo original es un cuadrado con esquinas negras; la app usa un círculo.
Requiere Pillow:  python -m pip install pillow
Uso (desde la raíz del proyecto):  python scripts/make-brand-assets.py
"""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "brand" / "logo-source.webp"
OUT_BRAND = ROOT / "assets" / "brand"
OUT_IMAGES = ROOT / "assets" / "images"

CENTER = 627      # centro del logo original (1254 px)
RADIUS = 604      # radio de recorte: deja afuera las esquinas negras y las salpicaduras
BG_DARK = (20, 8, 31, 255)  # violeta casi negro, para fondos de ícono
SS = 4            # supersampling para bordes suaves


def circle_logo(size: int) -> Image.Image:
    """Logo recortado en círculo, fondo transparente, `size` x `size`."""
    src = Image.open(SRC).convert("RGB")
    box = (CENTER - RADIUS, CENTER - RADIUS, CENTER + RADIUS, CENTER + RADIUS)
    crop = src.crop(box).resize((size * SS, size * SS), Image.LANCZOS)
    mask = Image.new("L", crop.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, crop.size[0] - 1, crop.size[1] - 1), fill=255)
    out = crop.convert("RGBA")
    out.putalpha(mask)
    return out.resize((size, size), Image.LANCZOS)


def on_canvas(logo: Image.Image, canvas: int, scale: float, bg=None) -> Image.Image:
    """Centra el logo (escalado) sobre un lienzo cuadrado."""
    sized = logo.resize((round(canvas * scale), round(canvas * scale)), Image.LANCZOS)
    base = Image.new("RGBA", (canvas, canvas), bg if bg else (0, 0, 0, 0))
    offset = (canvas - sized.width) // 2
    base.alpha_composite(sized, (offset, offset))
    return base


def monochrome(logo: Image.Image, canvas: int, scale: float) -> Image.Image:
    """Silueta blanca (anillo del logo) para íconos temáticos de Android."""
    alpha = logo.getchannel("A")
    w = logo.width
    inner = Image.new("L", logo.size, 0)
    ImageDraw.Draw(inner).ellipse((w * 0.07, w * 0.07, w * 0.93, w * 0.93), fill=255)
    ring = ImageChops.subtract(alpha, inner)
    white = Image.new("RGBA", logo.size, (255, 255, 255, 255))
    white.putalpha(ring)
    return on_canvas(white, canvas, scale)


def main() -> None:
    OUT_BRAND.mkdir(parents=True, exist_ok=True)
    OUT_IMAGES.mkdir(parents=True, exist_ok=True)
    logo = circle_logo(1024)

    logo.save(OUT_BRAND / "logo-circle.png")
    # iOS / ícono general: cuadrado a sangre completa (iOS aplica su propia máscara).
    on_canvas(logo, 1024, 0.86, BG_DARK).convert("RGB").save(OUT_IMAGES / "icon.png")
    # Android adaptativo: primer plano dentro de la zona segura (66 %).
    on_canvas(logo, 1024, 0.62).save(OUT_IMAGES / "android-icon-foreground.png")
    Image.new("RGBA", (1024, 1024), BG_DARK).convert("RGB").save(OUT_IMAGES / "android-icon-background.png")
    monochrome(logo, 1024, 0.62).save(OUT_IMAGES / "android-icon-monochrome.png")
    # Splash y favicon: círculo transparente.
    logo.save(OUT_IMAGES / "splash-icon.png")
    logo.resize((96, 96), Image.LANCZOS).save(OUT_IMAGES / "favicon.png")
    print("Íconos generados en", OUT_IMAGES)


if __name__ == "__main__":
    main()
