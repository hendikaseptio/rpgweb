import {
  DIRECTIONS,
  REGION_HEIGHT,
  REGION_WIDTH,
  TileType,
  type Direction,
  type GeneratedRegion,
  type TilePoint,
  type WorldMapData,
  type WorldRegion,
} from "@darklands/game-core";
import { BIOME_CONFIG } from "./BiomeConfiguration";
import { findPath } from "./pathfinding";
import { fbm2D, hash01, hashInts, valueNoise2D } from "./rng";

/** Jarak anchor jalan dari sudut region supaya jalan tidak menempel di tepi (skala region 21 tile). */
const BORDER_MARGIN = 4;
const HUB_CLEARING_RADIUS = 2;

/**
 * Noise awal disetel untuk region 96 tile; untuk region 21 tile frekuensinya
 * diskalakan supaya variasi rumput/tanah dan kelokan jalan tetap proporsional.
 */
const NOISE_SCALE = 96 / REGION_WIDTH;

/**
 * Posisi Y tempat jalan melintasi border vertikal antara region (borderX, regionY)
 * dan (borderX + 1, regionY). Dipakai oleh kedua region agar jalan menyambung.
 */
export function borderAnchorY(worldSeed: number, borderX: number, regionY: number): number {
  const span = REGION_HEIGHT - BORDER_MARGIN * 2;
  return BORDER_MARGIN + Math.floor(hash01(worldSeed, 0x51ed, borderX, regionY) * span);
}

/**
 * Posisi X tempat jalan melintasi border horizontal antara region (regionX, borderY)
 * dan (regionX, borderY + 1). Dipakai oleh kedua region agar jalan menyambung.
 */
export function borderAnchorX(worldSeed: number, regionX: number, borderY: number): number {
  const span = REGION_WIDTH - BORDER_MARGIN * 2;
  return BORDER_MARGIN + Math.floor(hash01(worldSeed, 0xa11e, regionX, borderY) * span);
}

/** Tile di tepi region tempat jalan keluar/masuk untuk arah tertentu. */
export function entranceTile(world: WorldMapData, region: WorldRegion, direction: Direction): TilePoint | null {
  if (!region.connections[direction]) return null;

  switch (direction) {
    case "north":
      return { x: borderAnchorX(world.seed, region.x, region.y - 1), y: 0 };
    case "south":
      return { x: borderAnchorX(world.seed, region.x, region.y), y: REGION_HEIGHT - 1 };
    case "west":
      return { x: 0, y: borderAnchorY(world.seed, region.x - 1, region.y) };
    case "east":
      return { x: REGION_WIDTH - 1, y: borderAnchorY(world.seed, region.x, region.y) };
  }
}

/**
 * Menghasilkan isi satu region:
 * 1. Jalan (Path) dari tiap entrance menuju hub di tengah region (A* dengan noise cost).
 * 2. Tanah (Dirt) dari noise + area sekitar jalan + clearing hub.
 * 3. Sisanya rumput (Grass).
 */
export function generateRegion(world: WorldMapData, region: WorldRegion): GeneratedRegion {
  const width = REGION_WIDTH;
  const height = REGION_HEIGHT;
  const tiles = new Uint8Array(width * height); // default: TileType.Grass
  const isPath = new Uint8Array(width * height);
  const hub: TilePoint = { x: width >> 1, y: height >> 1 };
  const entrances: Record<Direction, TilePoint | null> = {
    north: null,
    south: null,
    east: null,
    west: null,
  };

  const costSeed = hashInts(region.seed, 0x77);

  for (const direction of DIRECTIONS) {
    const entrance = entranceTile(world, region, direction);
    entrances[direction] = entrance;
    if (!entrance) continue;

    const route = findPath({
      width,
      height,
      start: entrance,
      goal: hub,
      // Noise halus membuat jalan berkelok alami, bukan garis lurus.
      costAt: (x, y) =>
        1 + 3.5 * valueNoise2D(x * 0.11 * NOISE_SCALE, y * 0.11 * NOISE_SCALE, costSeed),
    });
    if (!route) continue;

    for (const point of route) {
      isPath[point.y * width + point.x] = 1;
    }
  }

  for (let i = 0; i < tiles.length; i++) {
    if (isPath[i]) tiles[i] = TileType.Path;
  }

  const biome = BIOME_CONFIG[region.biome];
  const dirtSeed = hashInts(region.seed, 0x99);

  const touchesPath = (x: number, y: number): boolean => {
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;
        const nx = x + ox;
        const ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        if (isPath[ny * width + nx]) return true;
      }
    }
    return false;
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (isPath[index]) continue;

      let threshold = biome.dirtThreshold;
      const hubDistance = Math.max(Math.abs(x - hub.x), Math.abs(y - hub.y));
      if (hubDistance <= HUB_CLEARING_RADIUS) {
        threshold -= 0.6;
      } else if (touchesPath(x, y)) {
        threshold -= 0.2;
      }

      const noise = fbm2D(
        x * 0.085 * NOISE_SCALE + 11.3,
        y * 0.085 * NOISE_SCALE + 5.7,
        dirtSeed,
        3,
      );
      tiles[index] = noise > threshold ? TileType.Dirt : TileType.Grass;
    }
  }

  return { region, width, height, tiles, hub, entrances };
}
