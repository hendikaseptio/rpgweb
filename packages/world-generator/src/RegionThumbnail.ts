import { TileType, type GeneratedRegion } from "@darklands/game-core";
import { BIOME_CONFIG } from "./BiomeConfiguration";
import { hash01 } from "./rng";

export interface RegionThumbnail {
  size: number;
  /** Pixel RGBA row-major (size * size * 4). */
  pixels: Uint8ClampedArray;
}

type Rgb = [number, number, number];

/** Warna dasar ground sebelum tint biome (mendekati rata-rata tile di assets/tiles). */
const GRASS_COLOR: Rgb = [104, 134, 58];
const DIRT_COLOR: Rgb = [143, 108, 68];
const PATH_COLOR: Rgb = [180, 144, 94];

export const DEFAULT_THUMBNAIL_SIZE = 16;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function tinted(color: Rgb, tint: number): Rgb {
  const tr = (tint >> 16) & 0xff;
  const tg = (tint >> 8) & 0xff;
  const tb = tint & 0xff;
  return [(color[0] * tr) / 255, (color[1] * tg) / 255, (color[2] * tb) / 255];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Merender thumbnail satu region dari data tile-nya (dipakai di World Map).
 * Setiap pixel thumbnail merangkum satu blok tile: campuran rumput/tanah + jalan,
 * sehingga jalan yang menyambung antar region ikut terlihat di peta dunia.
 */
export function renderRegionThumbnail(region: GeneratedRegion, size = DEFAULT_THUMBNAIL_SIZE): RegionThumbnail {
  const pixels = new Uint8ClampedArray(size * size * 4);
  const biome = BIOME_CONFIG[region.region.biome];
  const grass = tinted(GRASS_COLOR, biome.tint);
  const dirt = tinted(DIRT_COLOR, biome.tint);
  const path = tinted(PATH_COLOR, biome.tint);

  const cellWidth = region.width / size;
  const cellHeight = region.height / size;

  for (let by = 0; by < size; by++) {
    const y0 = Math.floor(by * cellHeight);
    const y1 = Math.max(y0 + 1, Math.min(region.height, Math.floor((by + 1) * cellHeight)));

    for (let bx = 0; bx < size; bx++) {
      const x0 = Math.floor(bx * cellWidth);
      const x1 = Math.max(x0 + 1, Math.min(region.width, Math.floor((bx + 1) * cellWidth)));

      let dirtCount = 0;
      let pathCount = 0;
      let total = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const tile = region.tiles[y * region.width + x];
          if (tile === TileType.Path) pathCount++;
          else if (tile === TileType.Dirt) dirtCount++;
          total++;
        }
      }
      total = Math.max(1, total);

      const dirtFraction = dirtCount / total;
      const pathFraction = pathCount / total;

      let color = mix(grass, dirt, clamp01((dirtFraction - 0.12) / 0.5));
      if (pathCount > 0) {
        color = mix(color, path, clamp01(0.62 + pathFraction * 1.4));
      }

      const shade = 0.9 + hash01(region.region.seed, bx, by) * 0.2;
      const index = (by * size + bx) * 4;
      pixels[index] = clampByte(color[0] * shade);
      pixels[index + 1] = clampByte(color[1] * shade);
      pixels[index + 2] = clampByte(color[2] * shade);
      pixels[index + 3] = 255;
    }
  }

  return { size, pixels };
}
