import { Assets, Texture } from "pixi.js";
import type { RegionObjectSize, TreeKind } from "@darklands/game-core";

export interface VegetationTextures {
  /** Aset pohon per jenis (kind) dan ukuran. */
  tree: Record<TreeKind, Record<RegionObjectSize, Texture>>;
}

interface TreeAsset {
  normal: string;
  /**
   * Aset ukuran large; bila kosong, large memakai tekstur normal
   * (hanya beda skala dari renderer).
   */
  large?: string;
}

/** Aset pohon per jenis — tambah jenis baru di sini + TreeKind di game-core. */
const TREE_ASSETS: Record<TreeKind, TreeAsset> = {
  pine: { normal: "/vegetation/trees/pine.png", large: "/vegetation/trees/pinelarge.png" },
  tree: { normal: "/vegetation/trees/tree.png" },
  deadtree: { normal: "/vegetation/trees/deadtree.png", large: "/vegetation/trees/largedeadtree.png" },
  pinedeadtree: { normal: "/vegetation/trees/pinedeadtree.png" },
  logtree: { normal: "/vegetation/trees/logtree.png" },
};

export async function loadVegetationTextures(): Promise<VegetationTextures> {
  const urls = [
    ...new Set(
      Object.values(TREE_ASSETS).flatMap((asset) =>
        asset.large ? [asset.normal, asset.large] : [asset.normal],
      ),
    ),
  ];
  await Assets.load(urls);

  const resolve = (url: string): Texture => {
    const texture = Assets.get<Texture>(url);
    if (!texture) throw new Error(`Texture tidak ditemukan: ${url}`);
    // Aset pohon bergaya lukis/pixel art; linear supaya halus saat diskalakan.
    texture.source.scaleMode = "linear";
    return texture;
  };

  const tree = {} as VegetationTextures["tree"];
  for (const [kind, asset] of Object.entries(TREE_ASSETS) as Array<[TreeKind, TreeAsset]>) {
    const normal = resolve(asset.normal);
    tree[kind] = { normal, large: asset.large ? resolve(asset.large) : normal };
  }

  return { tree };
}
