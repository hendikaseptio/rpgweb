import type { BiomeId } from "@darklands/game-core";

export interface BiomeConfig {
  id: BiomeId;
  label: string;
  /** Warna region di World Map. */
  mapColor: number;
  /** Ambang noise untuk tile tanah: makin kecil makin banyak tanah. */
  dirtThreshold: number;
  /** Tint sprite ground (0xffffff = tanpa perubahan). */
  tint: number;
}

export const BIOME_CONFIG: Record<BiomeId, BiomeConfig> = {
  grassland: { id: "grassland", label: "Grassland", mapColor: 0x86a84e, dirtThreshold: 0.7, tint: 0xffffff },
  forest: { id: "forest", label: "Forest", mapColor: 0x2f6b3b, dirtThreshold: 0.72, tint: 0xdde8d2 },
  swamp: { id: "swamp", label: "Swamp", mapColor: 0x5e6b3a, dirtThreshold: 0.5, tint: 0xc8b892 },
  mountain: { id: "mountain", label: "Mountain", mapColor: 0x8b8d93, dirtThreshold: 0.55, tint: 0xd6d4cf },
  graveyard: { id: "graveyard", label: "Graveyard", mapColor: 0x6a5a7a, dirtThreshold: 0.58, tint: 0xc4c6d6 },
  ruins: { id: "ruins", label: "Ruins", mapColor: 0xa58b6a, dirtThreshold: 0.56, tint: 0xe6d5b6 },
  city: { id: "city", label: "City", mapColor: 0xd4a94f, dirtThreshold: 0.55, tint: 0xfff3df },
};

/** Warna region yang belum ditemukan di World Map. */
export const UNKNOWN_REGION_COLOR = 0x1b2019;
