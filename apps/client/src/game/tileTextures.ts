import { Assets, Texture } from "pixi.js";

export interface TileTextures {
  grass: Texture[];
  dirt: Texture[];
  path: Texture[];
}

const TILE_URLS = {
  grass: ["01", "02", "03", "04"].map((variant) => `/tiles/grass/grass_${variant}.png`),
  dirt: ["01", "02", "03", "04"].map((variant) => `/tiles/dirt/dirt_${variant}.png`),
  path: ["01", "02"].map((variant) => `/tiles/path/path_${variant}.png`),
};

export async function loadTileTextures(): Promise<TileTextures> {
  const urls = [...TILE_URLS.grass, ...TILE_URLS.dirt, ...TILE_URLS.path];
  await Assets.load(urls);

  const get = (url: string): Texture => {
    const texture = Assets.get<Texture>(url);
    if (!texture) throw new Error(`Texture tidak ditemukan: ${url}`);
    texture.source.scaleMode = "nearest";
    return texture;
  };

  return {
    grass: TILE_URLS.grass.map(get),
    dirt: TILE_URLS.dirt.map(get),
    path: TILE_URLS.path.map(get),
  };
}
