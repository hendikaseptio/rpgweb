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
  /**
   * Varian hutan (hanya bermakna untuk biome forest):
   * "pine" = hutan pinus (isi pinus semua), "normal" = hutan biasa (isi pohon biasa).
   * Ditentukan dari noise frekuensi rendah supaya hutan pinus berkelompok.
   */
  forestVariant: "pine" | "normal";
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

/**
 * Jenis pohon: menentukan aset visual & campuran per hutan.
 * - pine: hutan pinus (pine.png / pinelarge.png)
 * - tree: pohon biasa (tree.png)
 * - deadtree: pohon mati (deadtree.png / largedeadtree.png)
 * - pinedeadtree: pinus mati (pinedeadtree.png)
 * - logtree: pohon tumbang/tumpukan kayu (logtree.png)
 */
export type TreeKind = "pine" | "tree" | "deadtree" | "pinedeadtree" | "logtree";

/** Ukuran visual objek (khusus pohon): normal atau large. */
export type RegionObjectSize = "normal" | "large";

export interface RegionObject {
  type: RegionObjectType;
  /** Tile anchor (tile kaki/collision). */
  x: number;
  y: number;
  /** Hanya untuk pohon: jenis pohon (aset visual). Batu tidak punya ini. */
  kind?: TreeKind;
  /** Hanya untuk pohon: menentukan skala visual. Batu selalu normal. */
  size?: RegionObjectSize;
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
