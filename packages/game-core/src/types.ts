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

/**
 * Layout jalan sebuah region di world map. Ditentukan di level world map
 * (bukan dari tile di dalam region) untuk memilih background environment
 * grassland yang punya jalan sesuai arah koneksinya.
 */
export type RegionRoadLayout =
  | "none"
  | "north-south"
  | "east-west"
  | "north-west"
  | "north-east"
  | "south-west"
  | "south-east";

export interface WorldRegion {
  id: string;
  x: number;
  y: number;
  biome: BiomeId;
  seed: number;
  connections: RegionConnections;
  roadLayout: RegionRoadLayout;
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

export type RegionObjectType = "tree" | "rock";

export interface RegionObject {
  type: RegionObjectType;
  /** Tile anchor (tile kaki/collision). */
  x: number;
  y: number;
}

export interface GeneratedRegion {
  region: WorldRegion;
  width: number;
  height: number;
  hub: TilePoint;
  /** Tile di tepi region tempat jalan melintas, atau null bila tidak ada koneksi. */
  entrances: Record<Direction, TilePoint | null>;
  /** Objek statis region (pohon/batu). */
  objects: RegionObject[];
  /** Lookup collision untuk tile yang diblokir objek (index = y * width + x). */
  blocked: Uint8Array;
}
