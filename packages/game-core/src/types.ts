export type Direction = "north" | "south" | "east" | "west";

export interface RegionCoords {
  x: number;
  y: number;
}

export interface TilePoint {
  x: number;
  y: number;
}

export type BiomeId =
  | "grassland"
  | "forest"
  | "swamp"
  | "mountain"
  | "graveyard"
  | "ruins"
  | "city";

export interface RegionConnections {
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
}

export interface WorldRegion {
  id: string;
  x: number;
  y: number;
  biome: BiomeId;
  seed: number;
  connections: RegionConnections;
}

export interface WorldMapData {
  seed: number;
  width: number;
  height: number;
  /** regions[y][x] */
  regions: WorldRegion[][];
}

/** Tipe tile ground untuk prototype dunia (vegetation di layer terpisah nanti). */
export const TileType = {
  Grass: 0,
  Dirt: 1,
  Path: 2,
} as const;

export type TileType = (typeof TileType)[keyof typeof TileType];

export interface GeneratedRegion {
  region: WorldRegion;
  width: number;
  height: number;
  /** Row-major tile types (index = y * width + x). */
  tiles: Uint8Array;
  hub: TilePoint;
  /** Tile di tepi region tempat jalan melintas, atau null bila tidak ada koneksi. */
  entrances: Record<Direction, TilePoint | null>;
}
