import type { GeneratedRegion, RegionObject, RegionObjectSize, RegionObjectType, RegionRoadLayout, TilePoint } from "@darklands/game-core";
import { hash01 } from "./rng";
import { pickTreeKind, treeSetFor } from "./TreeConfiguration";

interface PlacementConfig {
  trees: number;
  rocks: number;
}

/**
 * Biome yang dicek terhadap ground mask (rumput vs tanah) agar pohon
 * tidak spawn di tengah jalan.
 */
const GROUND_MASK_BIOMES = new Set(["grassland", "forest"]);

/** Kepadatan objek per biome. Forest sengaja banyak pohon (base grassland). */
const BIOME_DENSITY: Record<string, PlacementConfig> = {
  grassland: { trees: 28, rocks: 10 },
  forest: { trees: 90, rocks: 10 },
  swamp: { trees: 24, rocks: 8 },
  mountain: { trees: 12, rocks: 28 },
  graveyard: { trees: 26, rocks: 18 },
  ruins: { trees: 10, rocks: 26 },
  city: { trees: 14, rocks: 6 },
};

function densityForBiome(biome: string): PlacementConfig {
  return BIOME_DENSITY[biome] ?? BIOME_DENSITY.grassland;
}

function roadHalfWidth(regionWidth: number): number {
  // Jalan visual ~2 tile; beri sedikit margin aman.
  return Math.max(2, Math.round(regionWidth * 0.06));
}

function isRoadTile(layout: RegionRoadLayout, x: number, y: number, width: number, height: number): boolean {
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  const hw = roadHalfWidth(width);

  const nearVertical = Math.abs(x - cx) <= hw;
  const nearHorizontal = Math.abs(y - cy) <= hw;

  switch (layout) {
    case "none":
      return false;
    case "north-south":
      return nearVertical;
    case "east-west":
      return nearHorizontal;
    case "north-west":
      return (nearVertical && y <= cy) || (nearHorizontal && x <= cx);
    case "north-east":
      return (nearVertical && y <= cy) || (nearHorizontal && x >= cx);
    case "south-west":
      return (nearVertical && y >= cy) || (nearHorizontal && x <= cx);
    case "south-east":
      return (nearVertical && y >= cy) || (nearHorizontal && x >= cx);
  }
}

function key(x: number, y: number): string {
  return `${x},${y}`;
}

function isReserved(
  reserved: Set<string>,
  layout: RegionRoadLayout,
  entrances: GeneratedRegion["entrances"],
  hub: TilePoint,
  width: number,
  height: number,
  x: number,
  y: number,
): boolean {
  const margin = 2;
  if (x < margin || y < margin || x >= width - margin || y >= height - margin) return true;
  if (reserved.has(key(x, y))) return true;

  if (Math.abs(x - hub.x) <= 2 && Math.abs(y - hub.y) <= 2) return true;

  for (const entrance of Object.values(entrances)) {
    if (!entrance) continue;
    if (Math.abs(x - entrance.x) <= 2 && Math.abs(y - entrance.y) <= 2) return true;
  }

  if (isRoadTile(layout, x, y, width, height)) return true;
  return false;
}

/**
 * Tempatkan objek acak deterministik. Hindari jalan, hub, entrance, dan tepi.
 *
 * `groundMask` (opsional, dari sampling background tiap tile) menandai tile
 * yang dominannya tanah/jalan (1) vs rumput (0). Untuk grassland & forest,
 * pohon hanya ditempatkan di tile yang dominan rumput.
 */
export function generateRegionObjects(region: GeneratedRegion, groundMask?: Uint8Array): RegionObject[] {
  const { width, height, hub } = region;
  const objects: RegionObject[] = [];
  const occupied = new Set<string>();
  const config = densityForBiome(region.region.biome);
  const useGroundMask = groundMask != null && GROUND_MASK_BIOMES.has(region.region.biome);
  // Campuran jenis pohon (persen) + peluang large per pool.
  const treeSet = treeSetFor(region.region);

  const isOnDirt = (x: number, y: number): boolean =>
    useGroundMask && groundMask[y * width + x] === 1;

  const tryPlace = (type: RegionObjectType, count: number, salt: number): void => {
    let placed = 0;
    let attempts = 0;
    const maxAttempts = count * 40;
    while (placed < count && attempts < maxAttempts) {
      attempts++;
      const r1 = hash01(region.region.seed, salt, attempts, 1);
      const r2 = hash01(region.region.seed, salt, attempts, 2);
      const x = Math.floor(r1 * width);
      const y = Math.floor(r2 * height);
      if (isReserved(occupied, region.region.roadLayout, region.entrances, hub, width, height, x, y)) continue;
      // Pohon tidak boleh berdiri di tile tanah (berpotensi jalan).
      if (type === "tree" && isOnDirt(x, y)) continue;
      occupied.add(key(x, y));

      if (type === "tree") {
        const kind = pickTreeKind(treeSet, hash01(region.region.seed, salt, attempts, 3));
        const sizeRoll = hash01(region.region.seed, salt, attempts, 4);
        const size: RegionObjectSize = sizeRoll < treeSet.largePercent / 100 ? "large" : "normal";
        objects.push({ type, x, y, kind, size });
      } else {
        objects.push({ type, x, y });
      }
      placed++;
    }
  };

  // Tempatkan pohon dulu, lalu batu.
  tryPlace("tree", config.trees, 0x71ee);
  tryPlace("rock", config.rocks, 0x50cc);

  return objects;
}

/** Bangun grid blocked dari objects saja (jalan/hub tetap walkable). */
export function buildBlockedGrid(width: number, height: number, objects: RegionObject[]): Uint8Array {
  const blocked = new Uint8Array(width * height);
  for (const obj of objects) {
    if (obj.x >= 0 && obj.y >= 0 && obj.x < width && obj.y < height) {
      blocked[obj.y * width + obj.x] = 1;
    }
  }
  return blocked;
}
