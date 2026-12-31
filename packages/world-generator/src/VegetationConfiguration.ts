import type { VegetationSpecies, VegetationVariant, WorldRegion } from "@darklands/game-core";

export interface VariantWeight {
  variant: VegetationVariant;
  /**
   * Persen dari total varian dalam spesies ini.
   * Tidak harus berjumlah 100 — otomatis dinormalisasi.
   */
  percent: number;
}

export interface SpeciesConfig {
  kind: VegetationSpecies;
  /** Persen dari total vegetasi pool ini (spesies lain ikut dijumlah). */
  percent: number;
  /** Varian yang boleh muncul untuk spesies ini di pool ini. */
  variants: VariantWeight[];
}

export interface VegetationSetConfig {
  label: string;
  /** Campuran spesies + varian per pool — ATUR DI SINI. */
  species: SpeciesConfig[];
}

export type VegetationSetId = "grassland" | "forest" | "pineForest" | "default";

/**
 * Campuran vegetasi per pool.
 *
 * - grassland : pohon hidup saja (oak & brich pilih varian mana saja) + semak/berry
 * - forest    : hutan biasa — oak & brich termasuk yang mati, tunggul, & kayu di tanah
 * - pineForest: pinus semua (hidup, besar, mati)
 * - default   : biome lain (swamp, mountain, graveyard, ruins, city)
 *
 * Contoh atur: ganti `variants` di bawah untuk menentukan oak mana yang
 * muncul di grassland, atau tambah `oakdead`/`logoak` di forest.
 */
export const VEGETATION_SETS: Record<VegetationSetId, VegetationSetConfig> = {
  grassland: {
    label: "Grassland",
    species: [
      {
        kind: "oak",
        percent: 45,
        variants: [
          { variant: "oak", percent: 60 },
          { variant: "oak2", percent: 40 },
        ],
      },
      {
        kind: "brich",
        percent: 30,
        variants: [
          { variant: "brich1", percent: 40 },
          { variant: "brich2", percent: 35 },
          { variant: "brich3", percent: 25 },
        ],
      },
      {
        kind: "bush",
        percent: 15,
        variants: [
          { variant: "bushessmall", percent: 50 },
          { variant: "bushes", percent: 35 },
          { variant: "busheslarge", percent: 15 },
        ],
      },
      {
        kind: "berry",
        percent: 10,
        variants: [
          { variant: "berry", percent: 40 },
          { variant: "berryred", percent: 35 },
          { variant: "berryblue", percent: 25 },
        ],
      },
    ],
  },
  forest: {
    label: "Forest",
    species: [
      {
        kind: "oak",
        percent: 40,
        variants: [
          { variant: "oak", percent: 40 },
          { variant: "oak2", percent: 25 },
          { variant: "oakdead", percent: 12 },
          { variant: "oakroot", percent: 8 },
          { variant: "logoak", percent: 6 },
          { variant: "logoak2", percent: 4 },
          { variant: "logtree", percent: 3 },
          { variant: "logtree2", percent: 2 },
        ],
      },
      {
        kind: "brich",
        percent: 35,
        variants: [
          { variant: "brich1", percent: 32 },
          { variant: "brich2", percent: 28 },
          { variant: "brich3", percent: 20 },
          { variant: "deadbrich", percent: 8 },
          { variant: "deadbrich2", percent: 6 },
          { variant: "root", percent: 2 },
          { variant: "logbrich", percent: 2 },
          { variant: "logbrich2", percent: 2 },
        ],
      },
      {
        kind: "bush",
        percent: 15,
        variants: [
          { variant: "bushes", percent: 45 },
          { variant: "bushessmall", percent: 35 },
          { variant: "busheslarge", percent: 20 },
        ],
      },
      {
        kind: "berry",
        percent: 10,
        variants: [
          { variant: "berryred", percent: 40 },
          { variant: "berry", percent: 35 },
          { variant: "berryblue", percent: 25 },
        ],
      },
    ],
  },
  pineForest: {
    label: "Pine Forest",
    species: [
      {
        kind: "pine",
        percent: 100,
        variants: [
          { variant: "pine1", percent: 22 },
          { variant: "pine2", percent: 22 },
          { variant: "pine3", percent: 21 },
          { variant: "pinelarge1", percent: 12 },
          { variant: "pinelarge2", percent: 11 },
          { variant: "pinelarge3", percent: 12 },
          { variant: "pinedead", percent: 6 },
          { variant: "pinelargedead", percent: 4 },
        ],
      },
    ],
  },
  default: {
    label: "Default",
    species: [
      {
        kind: "oak",
        percent: 40,
        variants: [
          { variant: "oak", percent: 50 },
          { variant: "oak2", percent: 30 },
          { variant: "oakdead", percent: 10 },
          { variant: "oakroot", percent: 10 },
        ],
      },
      {
        kind: "brich",
        percent: 30,
        variants: [
          { variant: "brich1", percent: 40 },
          { variant: "brich2", percent: 35 },
          { variant: "brich3", percent: 25 },
        ],
      },
      {
        kind: "bush",
        percent: 20,
        variants: [
          { variant: "bushes", percent: 50 },
          { variant: "bushessmall", percent: 30 },
          { variant: "busheslarge", percent: 20 },
        ],
      },
      {
        kind: "berry",
        percent: 10,
        variants: [
          { variant: "berry", percent: 50 },
          { variant: "berryred", percent: 30 },
          { variant: "berryblue", percent: 20 },
        ],
      },
    ],
  },
};

/** Pilih pool vegetasi sesuai region. */
export function vegetationSetIdFor(region: WorldRegion): VegetationSetId {
  if (region.biome === "forest") {
    return region.forestVariant === "pine" ? "pineForest" : "forest";
  }
  if (region.biome === "grassland") return "grassland";
  return "default";
}

export function vegetationSetFor(region: WorldRegion): VegetationSetConfig {
  return VEGETATION_SETS[vegetationSetIdFor(region)];
}

function pickByWeight<T extends { percent: number }>(items: T[], roll: number): T {
  const total = items.reduce((sum, item) => sum + item.percent, 0);
  let threshold = roll * total;
  for (const item of items) {
    threshold -= item.percent;
    if (threshold < 0) return item;
  }
  return items[items.length - 1];
}

/**
 * Pilih varian vegetasi: `speciesRoll` menentukan spesies, `variantRoll`
 * menentukan varian di dalam spesies tersebut. Keduanya deterministik [0, 1).
 */
export function pickVariant(
  set: VegetationSetConfig,
  speciesRoll: number,
  variantRoll: number,
): VegetationVariant {
  const species = pickByWeight(set.species, speciesRoll);
  return pickByWeight(species.variants, variantRoll).variant;
}
