import { Assets, Texture } from "pixi.js";
import type { RegionBackgroundKey } from "./config";

export interface TileTextures {
  /** Background region 3072 x 3072 px (satu gambar menutup region 96 x 96 tile = 3072 px logis). */
  backgrounds: Record<RegionBackgroundKey, Texture>;
  grass: Texture[];
  dirt: Texture[];
  path: Texture[];
}

const TILE_URLS = {
  backgrounds: {
    grass: "/vegetation/grass/grass-3072.jpeg",
    grassVerticalPath: "/vegetation/grass/grass-path-vertical-3072.jpeg",
  } satisfies Record<RegionBackgroundKey, string>,
  grass: ["01", "02", "03", "04"].map((variant) => `/tiles/grass/grass_${variant}.png`),
  dirt: ["01", "02", "03", "04"].map((variant) => `/tiles/dirt/dirt_${variant}.png`),
  path: ["01", "02"].map((variant) => `/tiles/path/path_${variant}.png`),
};

export async function loadTileTextures(): Promise<TileTextures> {
  const backgroundUrls = Object.values(TILE_URLS.backgrounds);
  const urls = [...TILE_URLS.grass, ...TILE_URLS.dirt, ...TILE_URLS.path, ...backgroundUrls];
  await Assets.load(urls);

  const get = (url: string): Texture => {
    const texture = Assets.get<Texture>(url);
    if (!texture) throw new Error(`Texture tidak ditemukan: ${url}`);
    texture.source.scaleMode = "nearest";
    return texture;
  };

  const getBackground = (url: string): Texture => {
    const texture = get(url);
    // Background berupa gambar lukis (bukan pixel art), jadi pakai smoothing linear.
    texture.source.scaleMode = "linear";
    return texture;
  };

  return {
    backgrounds: {
      grass: getBackground(TILE_URLS.backgrounds.grass),
      grassVerticalPath: getBackground(TILE_URLS.backgrounds.grassVerticalPath),
    },
    grass: TILE_URLS.grass.map(get),
    dirt: TILE_URLS.dirt.map(get),
    path: TILE_URLS.path.map(get),
  };
}
