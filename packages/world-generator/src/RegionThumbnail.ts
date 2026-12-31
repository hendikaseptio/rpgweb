import type { GeneratedRegion, RegionRoadLayout } from "@darklands/game-core";
import { BIOME_CONFIG } from "./BiomeConfiguration";
import { hash01 } from "./rng";
import { roadLayoutSides } from "./RoadNetwork";

export interface RegionThumbnail {
  size: number;
  /** Pixel RGBA row-major (size * size * 4). */
  pixels: Uint8ClampedArray;
}

type Rgb = [number, number, number];

/** Warna dasar ground sebelum tint biome (mendekati rata-rata tile di assets/tiles). */
const GRASS_COLOR: Rgb = [104, 134, 58];
const PATH_COLOR: Rgb = [180, 144, 94];

export const DEFAULT_THUMBNAIL_SIZE = 16;

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function tinted(color: Rgb, tint: number): Rgb {
  const tr = (tint >> 16) & 0xff;
  const tg = (tint >> 8) & 0xff;
  const tb = tint & 0xff;
  return [(color[0] * tr) / 255, (color[1] * tg) / 255, (color[2] * tb) / 255];
}

/**
 * Cek apakah titik ternormalisasi (nx, ny) kena gambar jalan di thumbnail.
 * Jalan digambar lurus dari tengah tiap sisi yang aktif menuju pusat region,
 * mengikuti layout world map sehingga menyambung antar region di World Map.
 */
function isRoadPixel(layout: RegionRoadLayout, nx: number, ny: number): boolean {
  if (layout === "none") return false;
  const sides = roadLayoutSides(layout);
  const halfWidth = 0.07;
  const nearVertical = Math.abs(nx - 0.5) <= halfWidth;
  const nearHorizontal = Math.abs(ny - 0.5) <= halfWidth;

  const verticalPart =
    nearVertical &&
    ((sides.north && ny <= 0.5) || (sides.south && ny >= 0.5));
  const horizontalPart =
    nearHorizontal &&
    ((sides.west && nx <= 0.5) || (sides.east && nx >= 0.5));
  return verticalPart || horizontalPart;
}

/**
 * Merender thumbnail satu region untuk World Map.
 * Ground memakai warna biome, sedangkan jalan mengikuti `roadLayout` region
 * yang ditentukan di world map (bukan data tile di dalam region).
 */
export function renderRegionThumbnail(region: GeneratedRegion, size = DEFAULT_THUMBNAIL_SIZE): RegionThumbnail {
  const pixels = new Uint8ClampedArray(size * size * 4);
  const biome = BIOME_CONFIG[region.region.biome];
  const grass = tinted(GRASS_COLOR, biome.tint);
  const path = tinted(PATH_COLOR, biome.tint);
  const layout = region.region.roadLayout;

  for (let by = 0; by < size; by++) {
    for (let bx = 0; bx < size; bx++) {
      const nx = (bx + 0.5) / size;
      const ny = (by + 0.5) / size;
      const road = isRoadPixel(layout, nx, ny);

      // Variasi halus supaya ground tidak terlihat datar.
      const shade = 0.9 + hash01(region.region.seed, bx, by) * 0.2;
      const base = road ? path : grass;
      const index = (by * size + bx) * 4;
      pixels[index] = clampByte(base[0] * shade);
      pixels[index + 1] = clampByte(base[1] * shade);
      pixels[index + 2] = clampByte(base[2] * shade);
      pixels[index + 3] = 255;
    }
  }

  return { size, pixels };
}
