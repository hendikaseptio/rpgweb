import type { TreeKind, WorldRegion } from "@darklands/game-core";

export interface TreeKindWeight {
  kind: TreeKind;
  /**
   * Persen dari total pohon. Tidak harus berjumlah 100 —
   * otomatis dinormalisasi terhadap total bobot.
   */
  percent: number;
}

export interface TreeSetConfig {
  label: string;
  /** Campuran jenis pohon untuk pool ini. */
  kinds: TreeKindWeight[];
  /** Persen pohon berukuran large (sisanya normal). */
  largePercent: number;
}

export type TreeSetId = "grassland" | "forest" | "pineForest" | "default";

/**
 * Campuran pohon per pool — ATUR PERSENTASE DI SINI.
 *
 * - grassland : isi grassland (pohon biasa + mati + tumbang)
 * - forest    : hutan biasa (pohon biasa semua + mati + tumbang)
 * - pineForest: hutan pinus (pinus semua + pinus mati + tumbang)
 * - default   : biome lain (swamp, mountain, graveyard, ruins, city)
 */
export const TREE_SETS: Record<TreeSetId, TreeSetConfig> = {
  grassland: {
    label: "Grassland",
    kinds: [
      { kind: "tree", percent: 70 },
      { kind: "deadtree", percent: 20 },
      { kind: "logtree", percent: 10 },
    ],
    largePercent: 25,
  },
  forest: {
    label: "Forest",
    kinds: [
      { kind: "tree", percent: 75 },
      { kind: "deadtree", percent: 20 },
      { kind: "logtree", percent: 5 },
    ],
    largePercent: 30,
  },
  pineForest: {
    label: "Pine Forest",
    kinds: [
      { kind: "pine", percent: 85 },
      { kind: "pinedeadtree", percent: 10 },
      { kind: "logtree", percent: 5 },
    ],
    largePercent: 30,
  },
  default: {
    label: "Default",
    kinds: [
      { kind: "tree", percent: 60 },
      { kind: "deadtree", percent: 30 },
      { kind: "logtree", percent: 10 },
    ],
    largePercent: 20,
  },
};

/** Pilih pool campuran pohon sesuai region. */
export function treeSetIdFor(region: WorldRegion): TreeSetId {
  if (region.biome === "forest") {
    return region.forestVariant === "pine" ? "pineForest" : "forest";
  }
  if (region.biome === "grassland") return "grassland";
  return "default";
}

export function treeSetFor(region: WorldRegion): TreeSetConfig {
  return TREE_SETS[treeSetIdFor(region)];
}

/** Pilih jenis pohon dari bobot persen; `roll` deterministik di [0, 1). */
export function pickTreeKind(set: TreeSetConfig, roll: number): TreeKind {
  const total = set.kinds.reduce((sum, entry) => sum + entry.percent, 0);
  let threshold = roll * total;
  for (const entry of set.kinds) {
    threshold -= entry.percent;
    if (threshold < 0) return entry.kind;
  }
  return set.kinds[set.kinds.length - 1].kind;
}
