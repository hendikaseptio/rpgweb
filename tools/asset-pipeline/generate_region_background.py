"""Generate crisp 3072x3072 region backgrounds from the 1024px source art.

The 1024 source is upscaled to 3072 (Lanczos), then native-resolution detail is
synthesized on top (fine grain, grass blade strokes, specks, dirt grain) so the
result is genuinely detailed at 3072 instead of a plain 3x blurry upscale.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = sys.argv[1]
DST = sys.argv[2]
SIZE = 3072
rng = np.random.default_rng(20261231)


def value_noise(size: int, cell: int, seed_rng) -> np.ndarray:
    grid = max(2, size // cell)
    small = seed_rng.random((grid + 1, grid + 1)).astype(np.float32)
    img = Image.fromarray((small * 255).astype(np.uint8), mode="L")
    full = img.resize((size, size), Image.BICUBIC)
    arr = np.asarray(full, dtype=np.float32) / 255.0
    return arr * 2.0 - 1.0


def fbm(size: int, cell: int, seed_rng, octaves=4) -> np.ndarray:
    total = np.zeros((size, size), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    c = cell
    for _ in range(octaves):
        total += value_noise(size, c, seed_rng) * amp
        norm += amp
        amp *= 0.55
        c = max(2, c // 2)
    return total / norm


def main() -> None:
    base_img = Image.open(SRC).convert("RGB").resize((SIZE, SIZE), Image.LANCZOS)

    # --- gentle unsharp mask to tighten existing painted detail ---
    blur = base_img.filter(ImageFilter.GaussianBlur(radius=2.2))
    base = np.asarray(base_img, dtype=np.float32)
    blurred = np.asarray(blur, dtype=np.float32)
    arr = base + 0.55 * (base - blurred)

    # --- masks: grass vs dirt/soil vs bright (flowers/stones) ---
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    grass_mask = (g > r * 1.015) & (g > b * 1.08)
    dirt_mask = (r >= g * 0.98) & (r > b * 1.05)
    bright_mask = (r > 150) & (g > 140)

    # --- multi-scale native grain ---
    grain = fbm(SIZE, 10, rng, octaves=4)
    dirt_noise = fbm(SIZE, 14, rng, octaves=3)

    lum_scale = np.ones((SIZE, SIZE), dtype=np.float32)
    lum_scale[grass_mask] = 1.0 + 0.105 * grain[grass_mask]
    lum_scale[dirt_mask] = 1.0 + 0.12 * dirt_noise[dirt_mask]
    arr *= lum_scale[..., None]

    # slightly richer greens on grass only
    arr[..., 1][grass_mask] *= 1.015
    arr[..., 0][grass_mask] *= 0.992

    # --- grass blade strokes drawn natively at 3072 ---
    overlay = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    source = np.clip(arr, 0, 255).astype(np.uint8)

    ys, xs = np.where(grass_mask[::2, ::2])
    ys = ys * 2
    xs = xs * 2
    count = len(xs)

    def draw_blades(n: int, light: bool) -> None:
        idx = rng.integers(0, count, size=n)
        px = xs[idx].astype(np.float32)
        py = ys[idx].astype(np.float32)
        angles = rng.uniform(0, np.pi * 2, size=n).astype(np.float32)
        # Features sized for 2x screen scale (zoom 2): 2-3 px wide strokes stay crisp.
        lengths = rng.uniform(5, 13, size=n).astype(np.float32)
        cx = 0.55 * lengths * np.cos(angles)
        cy = 0.55 * lengths * np.sin(angles)
        dx = -0.35 * lengths * np.sin(angles)
        dy = 0.35 * lengths * np.cos(angles)
        factors = rng.uniform(1.24, 1.62, size=n) if light else rng.uniform(0.5, 0.76, size=n)
        alphas = rng.integers(95, 180, size=n) if light else rng.integers(85, 155, size=n)
        int_px = px.astype(np.int32)
        int_py = py.astype(np.int32)
        cols = source[int_py, int_px].astype(np.float32) * factors[:, None]
        if light:
            cols[:, 1] *= 1.07
            cols[:, 0] *= 1.02
        else:
            cols[:, 2] *= 0.9
        cols = np.clip(cols, 0, 255).astype(np.uint8)
        for i in range(n):
            p0 = (px[i], py[i])
            p1 = (px[i] + cx[i], py[i] + cy[i])
            p2 = (px[i] + dx[i], py[i] + dy[i])
            r = rng.random()
            width = 1 if r < 0.15 else (2 if r < 0.75 else 3)
            draw.line([p0, p1, p2], fill=(int(cols[i, 0]), int(cols[i, 1]), int(cols[i, 2]), int(alphas[i])), width=width, joint="curve")

    draw_blades(68000, light=True)
    draw_blades(58000, light=False)

    # --- dirt / soil grain specks ---
    dys, dxs = np.where(dirt_mask[::2, ::2])
    dys = dys * 2
    dxs = dxs * 2
    if len(dxs):
        n = 24000
        idx = rng.integers(0, len(dxs), size=n)
        for i in range(n):
            x = int(dxs[idx[i]])
            y = int(dys[idx[i]])
            if y >= SIZE or x >= SIZE:
                continue
            c = source[y, x].astype(np.float32)
            f = rng.uniform(0.62, 1.42)
            col = np.clip(c * f, 0, 255).astype(np.uint8)
            a = int(rng.integers(90, 170))
            w = 1 if rng.random() < 0.5 else 2
            draw.line([(x, y), (x + int(rng.integers(-3, 4)), y + int(rng.integers(-2, 3)))], fill=(int(col[0]), int(col[1]), int(col[2]), a), width=w)

    # --- tiny crisp flowers / grass tips on grass & bright patches ---
    flower_spots = np.where(bright_mask[::2, ::2])
    fy = flower_spots[0] * 2
    fx = flower_spots[1] * 2
    if len(fx):
        n = min(12000, len(fx) * 2)
        idx = rng.integers(0, len(fx), size=n)
        for i in range(n):
            x = int(fx[idx[i]] + rng.integers(-4, 5))
            y = int(fy[idx[i]] + rng.integers(-4, 5))
            if not (0 <= x < SIZE and 0 <= y < SIZE):
                continue
            if rng.random() < 0.5:
                col = (236, 232, 200)
            elif rng.random() < 0.5:
                col = (230, 208, 92)
            else:
                col = (214, 196, 168)
            a = int(rng.integers(140, 230))
            sz = int(rng.integers(1, 4))
            draw.rectangle([x, y, x + sz, y + sz], fill=(col[0], col[1], col[2], a))

    arr = Image.alpha_composite(Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").convert("RGBA"), overlay).convert("RGB")

    # --- final native crispness ---
    arr = arr.filter(ImageFilter.UnsharpMask(radius=1.4, percent=65, threshold=2))
    arr.save(DST, "JPEG", quality=92, subsampling=1, optimize=True, progressive=True)
    print("wrote", DST, arr.size)


if __name__ == "__main__":
    main()
