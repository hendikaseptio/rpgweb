import {
  DIRECTIONS,
  REGION_HEIGHT,
  REGION_WIDTH,
  type Direction,
  type GeneratedRegion,
  type TilePoint,
  type WorldMapData,
  type WorldRegion,
} from "@darklands/game-core";
import { buildBlockedGrid, generateRegionObjects } from "./RegionObjectGenerator";

/**
 * Tile di tepi region tempat jalan keluar/masuk untuk arah tertentu.
 * Jalan di background environment grassland berada di tengah sisi, jadi
 * entrance ditempatkan di tengah sisi yang terhubung.
 */
export function entranceTile(region: WorldRegion, direction: Direction): TilePoint | null {
  if (!region.connections[direction]) return null;

  const width = REGION_WIDTH;
  const height = REGION_HEIGHT;
  switch (direction) {
    case "north":
      return { x: width >> 1, y: 0 };
    case "south":
      return { x: width >> 1, y: height - 1 };
    case "west":
      return { x: 0, y: height >> 1 };
    case "east":
      return { x: width - 1, y: height >> 1 };
  }
}

/**
 * Menghasilkan data navigasi satu region.
 *
 * Jalan tidak lagi ditentukan dari tile di dalam region: layout jalan sudah
 * ditentukan di world map (`region.roadLayout`) dan background dipilih dari
 * environment grassland sesuai layout tersebut. Region hanya menyimpan hub
 * dan tile entrance untuk spawn saat berpindah region.
 */
export function generateRegion(_world: WorldMapData, region: WorldRegion, groundMask?: Uint8Array): GeneratedRegion {
  const width = REGION_WIDTH;
  const height = REGION_HEIGHT;
  const hub: TilePoint = { x: width >> 1, y: height >> 1 };
  const entrances: Record<Direction, TilePoint | null> = {
    north: null,
    south: null,
    east: null,
    west: null,
  };

  for (const direction of DIRECTIONS) {
    entrances[direction] = entranceTile(region, direction);
  }

  const generated: GeneratedRegion = {
    region,
    width,
    height,
    hub,
    entrances,
    objects: [],
    blocked: new Uint8Array(width * height),
  };
  generated.objects = generateRegionObjects(generated, groundMask);
  generated.blocked = buildBlockedGrid(width, height, generated.objects);
  return generated;
}
