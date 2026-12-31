import { Assets, Texture } from "pixi.js";
import type { VegetationVariant } from "@darklands/game-core";

export interface VegetationTextures {
  /** Tekstur per varian vegetasi (dirender sesuai resolusi asli). */
  variant: Record<VegetationVariant, Texture>;
}

/** URL aset per varian — tambah varian baru di sini + VegetationVariant di game-core. */
const VARIANT_URLS: Record<VegetationVariant, string> = {
  // Oak
  oak: "/vegetation/trees/oak/oak.png",
  oak2: "/vegetation/trees/oak/oak2.png",
  oakdead: "/vegetation/trees/oak/oakdead.png",
  oakroot: "/vegetation/trees/oak/oakroot.png",
  logoak: "/vegetation/trees/oak/logoak.png",
  logoak2: "/vegetation/trees/oak/logoak2.png",
  logtree: "/vegetation/trees/oak/logtree.png",
  logtree2: "/vegetation/trees/oak/logtree2.png",
  // Pine
  pine1: "/vegetation/trees/pines/pine1.png",
  pine2: "/vegetation/trees/pines/pine2.png",
  pine3: "/vegetation/trees/pines/pine3.png",
  pinelarge1: "/vegetation/trees/pines/pinelarge1.png",
  pinelarge2: "/vegetation/trees/pines/pinelarge2.png",
  pinelarge3: "/vegetation/trees/pines/pinelarge3.png",
  pinedead: "/vegetation/trees/pines/pinedead.png",
  pinelargedead: "/vegetation/trees/pines/pinelargedead.png",
  // Brich (birch)
  brich1: "/vegetation/trees/brich/brich1.png",
  brich2: "/vegetation/trees/brich/brich2.png",
  brich3: "/vegetation/trees/brich/brich3.png",
  deadbrich: "/vegetation/trees/brich/deadbrich.png",
  deadbrich2: "/vegetation/trees/brich/deadbrich2.png",
  root: "/vegetation/trees/brich/root.png",
  logbrich: "/vegetation/trees/brich/logbrich.png",
  logbrich2: "/vegetation/trees/brich/logbrich2.png",
  // Bush
  bushes: "/vegetation/bushes/bushes.png",
  bushessmall: "/vegetation/bushes/bushessmall.png",
  busheslarge: "/vegetation/bushes/busheslarge.png",
  // Berry
  berry: "/vegetation/bushes/berry.png",
  berryblue: "/vegetation/bushes/berryblue.png",
  berryred: "/vegetation/bushes/berryred.png",
};

export async function loadVegetationTextures(): Promise<VegetationTextures> {
  const entries = Object.entries(VARIANT_URLS) as Array<[VegetationVariant, string]>;
  await Assets.load(entries.map(([, url]) => url));

  const variant = {} as Record<VegetationVariant, Texture>;
  for (const [key, url] of entries) {
    const texture = Assets.get<Texture>(url);
    if (!texture) throw new Error(`Texture tidak ditemukan: ${url}`);
    // Linear supaya halus saat di-zoom kamera (resolusi asli dipertahankan).
    texture.source.scaleMode = "linear";
    variant[key] = texture;
  }

  return { variant };
}
