import { Container, Graphics, Sprite, Texture } from "pixi.js";
import {
  TILE_SIZE,
  type RegionObject,
  type VegetationVariant,
} from "@darklands/game-core";
import type { VegetationTextures } from "./vegetationTextures";
import { addSteppedEllipse } from "./pixelShapes";

export interface RenderedRegionObject {
  data: RegionObject;
  view: Container;
  /** Batas visual untuk deteksi overlap transparansi (dalam world px). */
  bounds: { x: number; y: number; width: number; height: number };
  /** Bayangan komik (hitam, bertepi piksel) — digeser/diregangkan updateSunlight(). */
  shadow: Graphics;
  /** Setengah lebar bayangan (px) — dasar pergeseran saat matahari rendah. */
  shadowRx: number;
}

const ROCK_COLOR = 0x7f7a72;
const ROCK_DARK = 0x5f5b55;
const ROCK_LIGHT = 0x9a948b;

// ---- bayangan komik --------------------------------------------------------
/** Warna bayangan: hitam pebatik seperti panel komik (bukan abu lembut). */
const SHADOW_COLOR = 0x000000;
/** Ukuran blok piksel bayangan (world px) — bikin tepi bertingkat ala pixel art. */
const SHADOW_PIXEL = 4;
/** Opasitas bayangan saat matahari rendah (pagi/senja) .. tinggi (siang). */
const SHADOW_ALPHA_DAY_MIN = 0.3;
const SHADOW_ALPHA_DAY_MAX = 0.55;
/** Opasitas bayangan saat malam (moonlight tetap ada tipis). */
const SHADOW_ALPHA_NIGHT = 0.18;

/**
 * Ukuran visual vegetasi dalam TILE (lebar × tinggi).
 * 1 = satu tile penuh (TILE_SIZE px).
 *
 * INVARIAN: rasio w/h HARUS sama dengan rasio pixel aset PNG-nya, supaya
 * sprite tidak ketarik (distorsi). Nilai di bawah adalah hasil fit aset ke
 * dalam kotak maksimum yang diinginkan (tidak pernah melebihi ukuran rencana),
 * dibulatkan ke 0.05 tile. Kalau mengganti aset atau menambah varian, hitung
 * ulang — di mode dev ada `assertVegetationAspect()` yang memperingatkan kalau
 * rasio meleset > 4%.
 */
export const VEGETATION_SIZE_TILES: Record<VegetationVariant, { w: number; h: number }> = {
  // Oak
  oak: { w: 6.9, h: 5.5 },
  oak2: { w: 6.5, h: 5.5 },
  oakdead: { w: 5.5, h: 4.45 },
  oakroot: { w: 3, h: 2 },
  logoak: { w: 3.5, h: 1.8 },
  logoak2: { w: 2.5, h: 1.5 },
  logtree: { w: 2.25, h: 1.5 },
  logtree2: { w: 2.45, h: 1.25 },
  // Pine
  pine1: { w: 3.95, h: 7 },
  pine2: { w: 4, h: 6.75 },
  pine3: { w: 4, h: 7 },
  pinelarge1: { w: 5, h: 8.8 },
  pinelarge2: { w: 5, h: 8.45 },
  pinelarge3: { w: 5, h: 8.7 },
  pinedead: { w: 3, h: 6.6 },
  pinelargedead: { w: 4, h: 8.8 },
  // Brich (birch)
  brich1: { w: 4, h: 5.05 },
  brich2: { w: 4, h: 5.05 },
  brich3: { w: 4, h: 5.05 },
  deadbrich: { w: 4, h: 5.4 },
  deadbrich2: { w: 4.5, h: 2.4 },
  logbrich: { w: 2.4, h: 1.75 },
  logbrich2: { w: 3, h: 2.45 },
  root: { w: 1.5, h: 1.25 },
  // Bush
  bushes: { w: 1.2, h: 1 },
  bushessmall: { w: 0.9, h: 0.75 },
  busheslarge: { w: 1.9, h: 1.5 },
  // Berry
  berry: { w: 1.5, h: 1.4 },
  berryblue: { w: 1.5, h: 1.4 },
  berryred: { w: 1.5, h: 1.3 },
};

/** Ukuran varian dalam px world (fallback 1×1 tile bila belum terdaftar). */
function sizePx(variant: VegetationVariant): { w: number; h: number } {
  const size = VEGETATION_SIZE_TILES[variant] ?? { w: 1, h: 1 };
  return { w: size.w * TILE_SIZE, h: size.h * TILE_SIZE };
}

/**
 * Cek di mode dev: rasio w/h tiap varian dibandingkan rasio pixel asetnya.
 * Meleset > 4% berarti sprite ketarik (distorsi) — umumnya terjadi saat aset
 * diganti tanpa menghitung ulang VEGETATION_SIZE_TILES.
 */
function assertVegetationAspect(textures: VegetationTextures): void {
  if (!import.meta.env.DEV) return;
  const bad: string[] = [];
  for (const key of Object.keys(VEGETATION_SIZE_TILES) as VegetationVariant[]) {
    const texture = textures.variant[key];
    const size = VEGETATION_SIZE_TILES[key];
    if (!texture || !texture.width || !texture.height) continue;
    const err = Math.abs(size.w / size.h / (texture.width / texture.height) - 1);
    if (err > 0.04) bad.push(`${key} ${(err * 100).toFixed(1)}%`);
  }
  if (bad.length) {
    console.warn(`[vegetation] rasio ukuran meleset dari aset: ${bad.join(", ")}`);
  }
}

/**
 * Render objek statis region.
 *
 * Vegetasi (oak/pine/brich/semak/berry) di-scale ke ukuran tile dari
 * VEGETATION_SIZE_TILES (anchor kaki di tile).
 * Setiap objek punya bayangan komik hitam bertepi piksel yang DINAMIS:
 * arah/panjang/opasitasnya mengikuti waktu matahari (updateSunlight).
 * Batu masih shape sederhana.
 * Visual bisa lebih besar dari 1 tile, tapi collision tetap di tile anchor.
 */
export class RegionObjectsRenderer {
  readonly layer = new Container();
  readonly items: RenderedRegionObject[] = [];

  constructor(private readonly textures: VegetationTextures) {
    assertVegetationAspect(textures);
  }

  render(objects: RegionObject[]): void {
    this.clear();
    for (const obj of objects) {
      const isVegetation = obj.type === "tree";
      const variant: VegetationVariant = obj.variant ?? "oak";
      const baseX = (obj.x + 0.5) * TILE_SIZE;
      const baseY = (obj.y + 1) * TILE_SIZE;

      let bounds: { x: number; y: number; width: number; height: number };
      if (isVegetation) {
        const size = sizePx(variant);
        bounds = {
          x: baseX - size.w / 2,
          y: baseY - size.h,
          width: size.w,
          height: size.h,
        };
      } else {
        bounds = { x: baseX - TILE_SIZE * 0.45, y: baseY - TILE_SIZE * 0.7, width: TILE_SIZE * 0.9, height: TILE_SIZE * 0.8 };
      }

      // Bayangan komik: lebar ~60% lebar objek, bertepi piksel.
      const shadowRx = bounds.width * 0.3;
      const shadow = createComicShadow(shadowRx, shadowRx * 0.35);

      const view = new Container();
      view.addChild(shadow);
      view.addChild(
        isVegetation ? createVegetation(this.textures, variant) : createRock(),
      );
      view.position.set(baseX, baseY);
      view.zIndex = baseY;
      this.layer.addChild(view);

      this.items.push({ data: obj, view, bounds, shadow, shadowRx });
    }
  }

  /**
   * Dynamic sunlight: arah, panjang & opasitas bayangan mengikuti waktu.
   * `dayProgress` 0..1 dari DayNightCycle (0.25 fajar, 0.5 siang, 0.75 senja).
   * Pagi/senja bayangan panjang & condong ke sisi berlawanan matahari;
   * siang pendek di bawah objek; malam diganti tipis (cahaya bulan).
   */
  updateSunlight(dayProgress: number): void {
    // Rentang matahari menyala: fajar (0.25) .. setelah senja (0.85),
    // selaras dengan keyframe DayNightCycle (senja di 0.78, malam di 0.88).
    const DAY_START = 0.25;
    const DAY_END = 0.85;
    const inDay = dayProgress >= DAY_START && dayProgress <= DAY_END;
    let elevation = 0; // 0 di horizon .. 1 di zenith
    let azimuth = 0; // +1 fajar .. 0 siang .. -1 senja
    if (inDay) {
      const t = (dayProgress - DAY_START) / (DAY_END - DAY_START);
      elevation = Math.sin(t * Math.PI);
      azimuth = Math.cos(t * Math.PI);
    }

    for (const item of this.items) {
      const shadow = item.shadow;
      if (inDay) {
        // Matahari di timur (kanan) saat fajar → bayangan ke barat (kiri),
        // berbalik arah saat senja. Memanjang saat matahari rendah.
        shadow.position.x = -azimuth * item.shadowRx * 1.1;
        shadow.scale.x = 1 + (1 - elevation) * 1.2;
        shadow.alpha =
          SHADOW_ALPHA_DAY_MIN + elevation * (SHADOW_ALPHA_DAY_MAX - SHADOW_ALPHA_DAY_MIN);
      } else {
        // Malam: pendek, di bawah objek, samar.
        shadow.position.x = 0;
        shadow.scale.x = 1;
        shadow.alpha = SHADOW_ALPHA_NIGHT;
      }
    }
  }

  /** Redupkan vegetasi bila player berada di belakang/tertutup kanopi. */
  updateTransparency(playerPixelX: number, playerPixelY: number): void {
    for (const item of this.items) {
      if (item.data.type !== "tree") continue;
      const b = item.bounds;
      const overlapsX = playerPixelX >= b.x + 6 && playerPixelX <= b.x + b.width - 6;
      const overlapsY = playerPixelY >= b.y + 10 && playerPixelY <= b.y + b.height - 2;
      // Player "di belakang" pohon saat kakinya berada di area kanopi/batang pohon.
      const behind = overlapsX && overlapsY && playerPixelY < b.y + b.height - 4;
      item.view.alpha = behind ? 0.35 : 1;
    }
  }

  clear(): void {
    for (const item of this.items) {
      item.view.removeFromParent();
      item.view.destroy({ children: true });
    }
    this.items.length = 0;
  }
}

/**
 * Bayangan komik: elips HITAM pekat dengan tepi BERTINGKAT (dibangun dari
 * batang-batang piksel), bukan elips halus — supaya kesan pixel tetap ada.
 */
function createComicShadow(rx: number, ry: number): Graphics {
  const g = new Graphics();
  addSteppedEllipse(g, 0, 0, rx, ry, SHADOW_PIXEL);
  g.fill({ color: SHADOW_COLOR, alpha: SHADOW_ALPHA_DAY_MAX });
  return g;
}

/** Vegetasi = sprite di-scale ke ukuran tile, anchor kaki di tile. */
function createVegetation(textures: VegetationTextures, variant: VegetationVariant): Sprite {
  const sprite = new Sprite(textures.variant[variant]);
  sprite.anchor.set(0.5, 1);
  const size = sizePx(variant);
  sprite.setSize(size.w, size.h);
  return sprite;
}

function createRock(): Container {
  const root = new Container();

  const rock = new Graphics();
  rock
    .roundRect(-TILE_SIZE * 0.34, -TILE_SIZE * 0.42, TILE_SIZE * 0.72, TILE_SIZE * 0.42, 5)
    .fill(ROCK_COLOR);
  rock
    .roundRect(-TILE_SIZE * 0.28, -TILE_SIZE * 0.5, TILE_SIZE * 0.4, TILE_SIZE * 0.28, 4)
    .fill(ROCK_LIGHT);
  rock
    .roundRect(TILE_SIZE * 0.02, -TILE_SIZE * 0.36, TILE_SIZE * 0.22, TILE_SIZE * 0.22, 3)
    .fill(ROCK_DARK);

  root.addChild(rock);
  return root;
}
