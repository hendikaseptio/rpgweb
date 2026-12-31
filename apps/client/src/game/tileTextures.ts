import { Assets, Texture } from "pixi.js";
import type { RegionRoadLayout } from "@darklands/game-core";

export type GrasslandBackgroundKey =
  | "plain"
  | "topDown"
  | "leftRight"
  | "topLeft"
  | "topRight"
  | "leftDown"
  | "rightDown";

export interface TileTextures {
  /** Background region dari assets/environment/grassland (masing-masing 2048 x 2048 px). */
  grassland: Record<GrasslandBackgroundKey, Texture>;
}

export const GRASSLAND_URLS: Record<GrasslandBackgroundKey, string> = {
  plain: "/environment/grassland/grassland.jpeg",
  topDown: "/environment/grassland/grassland-path-top-down.jpeg",
  leftRight: "/environment/grassland/grassland-path-left-right.jpeg",
  topLeft: "/environment/grassland/grassland-path-top-left.jpeg",
  topRight: "/environment/grassland/grassland-path-top-right.jpeg",
  leftDown: "/environment/grassland/grassland-path-left-down.jpeg",
  rightDown: "/environment/grassland/grassland-path-right-down.jpeg",
};

/** Mapping layout world map -> aset environment grassland yang sesuai (tanpa invert/mirror). */
export const BACKGROUND_BY_LAYOUT: Record<RegionRoadLayout, GrasslandBackgroundKey> = {
  none: "plain",
  "north-south": "topDown",
  "east-west": "leftRight",
  "north-west": "topLeft",
  "north-east": "topRight",
  "south-west": "leftDown",
  "south-east": "rightDown",
};

export async function loadTileTextures(): Promise<TileTextures> {
  const entries = Object.entries(GRASSLAND_URLS) as Array<[GrasslandBackgroundKey, string]>;
  const urls = entries.map(([, url]) => url);
  await Assets.load(urls);

  const grassland = {} as Record<GrasslandBackgroundKey, Texture>;
  for (const [key, url] of entries) {
    const texture = Assets.get<Texture>(url);
    if (!texture) throw new Error(`Texture tidak ditemukan: ${url}`);
    // Background berupa gambar lukis (bukan pixel art), jadi pakai smoothing linear.
    texture.source.scaleMode = "linear";
    grassland[key] = texture;
  }

  return { grassland };
}
