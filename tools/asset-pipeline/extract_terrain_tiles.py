#!/usr/bin/env python3
"""Extract terrain tiles (grass, dirt, path) from the grass concept sheet.

Source : assets/vegetation/grass/grass.png (1344x756)
Output : assets/tiles/{grass,dirt,path}/*.png (64x64)

Run from repo root:
    python3 tools/asset-pipeline/extract_terrain_tiles.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "vegetation" / "grass" / "grass.png"
OUT = ROOT / "assets" / "tiles"

SOURCE_TILE = 128
TARGET_TILE = 64
ROAD_STRIP_WIDTH = 44

# 128x128 seamless square tiles inside the sheet (top-left corner).
SQUARE_CROPS = {
    "grass/grass_01.png": (462, 117),
    "grass/grass_02.png": (608, 117),
    "grass/grass_03.png": (754, 117),
    "grass/grass_04.png": (900, 117),
    "dirt/dirt_01.png": (462, 342),
    "dirt/dirt_02.png": (608, 342),
    "dirt/dirt_03.png": (754, 342),
    "dirt/dirt_04.png": (900, 342),
}

# Road tiles have grass borders on the left/right; take the center dirt strip.
ROAD_CROPS = {
    "path/path_01.png": (23, 117),
    "path/path_02.png": (170, 117),
}


def save_tile(image: Image.Image, relative_path: str) -> None:
    destination = OUT / relative_path
    destination.parent.mkdir(parents=True, exist_ok=True)
    image.save(destination)
    print(f"wrote {destination.relative_to(ROOT)}")


def main() -> None:
    sheet = Image.open(SRC).convert("RGBA")

    for relative_path, (x, y) in SQUARE_CROPS.items():
        tile = sheet.crop((x, y, x + SOURCE_TILE, y + SOURCE_TILE))
        tile = tile.resize((TARGET_TILE, TARGET_TILE), Image.LANCZOS)
        save_tile(tile, relative_path)

    strip_offset = (SOURCE_TILE - ROAD_STRIP_WIDTH) // 2
    for relative_path, (x, y) in ROAD_CROPS.items():
        strip = sheet.crop(
            (
                x + strip_offset,
                y,
                x + strip_offset + ROAD_STRIP_WIDTH,
                y + SOURCE_TILE,
            )
        )
        strip = strip.resize((TARGET_TILE, TARGET_TILE), Image.LANCZOS)
        save_tile(strip, relative_path)


if __name__ == "__main__":
    main()
