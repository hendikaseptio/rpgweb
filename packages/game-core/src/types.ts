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
 * Spesies vegetasi. Tiap spesies punya banyak varian aset
 * (hidup, mati, tumbang/batu akar, dll) yang dipilih per biome.
 */
export type VegetationSpecies = "oak" | "pine" | "brich" | "bush" | "berry";

/**
 * Varian aset spesifik — menentukan gambar yang dirender.
 * - oak    : oak, oak2 (hidup), oakdead (mati), oakroot (tunggul),
 *            logoak/logoak2/logtree/logtree2 (kayu di tanah)
 * - pine   : pine1-3 (hidup), pinelarge1-3 (besar), pinedead/pinelargedead (mati)
 * - brich  : brich1-3 (hidup), deadbrich/deadbrich2 (mati), root (tunggul),
 *            logbrich/logbrich2 (kayu di tanah)
 * - bush   : bushes, bushessmall, busheslarge
 * - berry  : berry, berryblue, berryred
 */
export type VegetationVariant =
  | "oak"
  | "oak2"
  | "oakdead"
  | "oakroot"
  | "logoak"
  | "logoak2"
  | "logtree"
  | "logtree2"
  | "pine1"
  | "pine2"
  | "pine3"
  | "pinelarge1"
  | "pinelarge2"
  | "pinelarge3"
  | "pinedead"
  | "pinelargedead"
  | "brich1"
  | "brich2"
  | "brich3"
  | "deadbrich"
  | "deadbrich2"
  | "root"
  | "logbrich"
  | "logbrich2"
  | "bushes"
  | "bushessmall"
  | "busheslarge"
  | "berry"
  | "berryblue"
  | "berryred";

export interface RegionObject {
  type: RegionObjectType;
  /** Tile anchor (tile kaki/collision). */
  x: number;
  y: number;
  /**
   * Hanya untuk tipe "tree": varian vegetasi yang dirender
   * (oak, pine mati, semak, berry, kayu tumbang, dst).
   */
  variant?: VegetationVariant;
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
