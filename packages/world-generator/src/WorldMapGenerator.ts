import {
  WORLD_SIZE,
  regionId,
  type BiomeId,
  type WorldMapData,
  type WorldRegion,
} from "@darklands/game-core";
import { fbm2D, hashInts } from "./rng";
import { generateRoadLayouts } from "./RoadNetwork";

/** Region utama (kota) selalu berada di tengah dunia. */
export const CAPITAL_COORDS = { x: WORLD_SIZE >> 1, y: WORLD_SIZE >> 1 };

/**
 * Varian hutan: noise frekuensi rendah supaya hutan pinus terbentuk berkelompok
 * (bukan acak per region). "pine" = hutan pinus, "normal" = hutan biasa.
 */
export function pickForestVariant(x: number, y: number, seed: number): "pine" | "normal" {
  const field = fbm2D(x * 0.1 + 5.3, y * 0.1 + 9.7, seed + 777, 3);
  return field > 0.5 ? "pine" : "normal";
}

/**
 * Menentukan biome dari dua field noise yang halus (elevation + moisture),
 * sehingga batas antar biome menyambung secara alami.
 */
export function pickBiome(x: number, y: number, seed: number): BiomeId {
  const elevation = fbm2D(x * 0.13, y * 0.13, seed + 11, 4);
  const moisture = fbm2D(x * 0.11 + 37.5, y * 0.11 + 17.5, seed + 101, 4);
  const anomaly = fbm2D(x * 0.19 + 91.2, y * 0.19 + 13.7, seed + 555, 3);

  if (elevation > 0.64) {
    return anomaly > 0.66 ? "ruins" : "mountain";
  }
  if (elevation < 0.42 && moisture > 0.55) {
    return "swamp";
  }
  if (moisture > 0.58) {
    return anomaly > 0.74 ? "graveyard" : "forest";
  }
  if (elevation < 0.47 && moisture < 0.42) {
    return "graveyard";
  }
  return "grassland";
}

/** Menghasilkan grid world map 64 x 64 region secara deterministik dari seed. */
export function generateWorldMap(seed: number): WorldMapData {
  const regions: WorldRegion[][] = [];
  const roadLayouts = generateRoadLayouts(seed, WORLD_SIZE, WORLD_SIZE, CAPITAL_COORDS);

  for (let y = 0; y < WORLD_SIZE; y++) {
    const row: WorldRegion[] = [];
    for (let x = 0; x < WORLD_SIZE; x++) {
      const isCapital = x === CAPITAL_COORDS.x && y === CAPITAL_COORDS.y;
      const biome: BiomeId = isCapital ? "city" : pickBiome(x, y, seed);

      row.push({
        id: regionId(x, y),
        x,
        y,
        biome,
        seed: hashInts(seed, x, y),
        connections: {
          north: y > 0,
          south: y < WORLD_SIZE - 1,
          east: x < WORLD_SIZE - 1,
          west: x > 0,
        },
        roadLayout: roadLayouts[y][x],
        forestVariant: pickForestVariant(x, y, seed),
      });
    }
    regions.push(row);
  }

  return { seed, width: WORLD_SIZE, height: WORLD_SIZE, regions };
}

export function getRegion(world: WorldMapData, x: number, y: number): WorldRegion | null {
  if (x < 0 || y < 0 || x >= world.width || y >= world.height) return null;
  return world.regions[y][x];
}
