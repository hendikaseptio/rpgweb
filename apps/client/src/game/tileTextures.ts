import { Assets, Texture } from "pixi.js";

export interface TileTextures {
  /** Gambar background satu region (1024 px, di-tile 3x3 menutup region 3072 px). */
  background: Texture;
  grass: Texture[];
  dirt: Texture[];
  path: Texture[];
}

const TILE_URLS = {
  background: "/vegetation/grass/grass-region.jpeg",
  grass: ["01", "02", "03", "04"].map((variant) => `/tiles/grass/grass_${variant}.png`),
  dirt: ["01", "02", "03", "04"].map((variant) => `/tiles/dirt/dirt_${variant}.png`),
  path: ["01", "02"].map((variant) => `/tiles/path/path_${variant}.png`),
};

export async function loadTileTextures(): Promise<TileTextures> {
  const urls = [...TILE_URLS.grass, ...TILE_URLS.dirt, ...TILE_URLS.path, TILE_URLS.background];
  await Assets.load(urls);

  const get = (url: string): Texture => {
    const texture = Assets.get<Texture>(url);
    if (!texture) throw new Error(`Texture tidak ditemukan: ${url}`);
    texture.source.scaleMode = "nearest";
    return texture;
  };

  const background = get(TILE_URLS.background);
  // Background berupa gambar lukis (bukan pixel art), jadi pakai smoothing linear.
  background.source.scaleMode = "linear";

  return {
    background,
    grass: TILE_URLS.grass.map(get),
    dirt: TILE_URLS.dirt.map(get),
    path: TILE_URLS.path.map(get),
  };
}
