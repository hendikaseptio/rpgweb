import { Container, Sprite } from "pixi.js";
import { TILE_SIZE, type GeneratedRegion, type RegionRoadLayout } from "@darklands/game-core";
import { BIOME_CONFIG, hashInts } from "@darklands/world-generator";
import type { GrasslandBackgroundKey, TileTextures } from "./tileTextures";

type CornerLayout = "north-west" | "north-east" | "south-west" | "south-east";

interface BackgroundPick {
  key: GrasslandBackgroundKey;
  flipX: boolean;
  flipY: boolean;
}

/**
 * Varian sudut memakai grassland-path-left-down (jalan barat + selatan) dan
 * grassland-path-right-down (timur + selatan) yang ujung jalannya berada dekat
 * tengah sisi, lalu di-mirror agar arahnya sesuai layout. Aset top-left /
 * top-right bawaan punya ujung jalan atas di ~64% / ~29% lebar (tidak tengah),
 * sehingga tidak dipakai untuk sudut agar jalan antar region tetap sejajar.
 */
const CORNER_VARIANTS: Record<
  CornerLayout,
  { leftDown: { flipX: boolean; flipY: boolean }; rightDown: { flipX: boolean; flipY: boolean } }
> = {
  "south-west": {
    leftDown: { flipX: false, flipY: false },
    rightDown: { flipX: true, flipY: false },
  },
  "south-east": {
    leftDown: { flipX: true, flipY: false },
    rightDown: { flipX: false, flipY: false },
  },
  "north-west": {
    leftDown: { flipX: false, flipY: true },
    rightDown: { flipX: true, flipY: true },
  },
  "north-east": {
    leftDown: { flipX: true, flipY: true },
    rightDown: { flipX: false, flipY: true },
  },
};

function pickBackground(layout: RegionRoadLayout, seed: number): BackgroundPick {
  switch (layout) {
    case "none":
      return { key: "plain", flipX: false, flipY: false };
    case "north-south":
      return { key: "topDown", flipX: false, flipY: false };
    case "east-west":
      return { key: "leftRight", flipX: false, flipY: false };
    default: {
      const variants = CORNER_VARIANTS[layout];
      const useLeftDown = hashInts(seed, 0xc0a1) % 2 === 0;
      return useLeftDown
        ? { key: "leftDown", ...variants.leftDown }
        : { key: "rightDown", ...variants.rightDown };
    }
  }
}

/**
 * Merender ground satu region dari environment grassland.
 * Background dipilih berdasarkan `region.region.roadLayout` yang ditentukan di
 * world map, sehingga jalan di antar region saling menyambung. Tidak ada lagi
 * tile path/dirt yang digenerate di dalam region.
 */
export class RegionRenderer {
  readonly groundLayer = new Container();
  private readonly textures: TileTextures;

  constructor(textures: TileTextures) {
    this.textures = textures;
  }

  render(region: GeneratedRegion): void {
    this.clear();

    const worldRegion = region.region;
    const biome = BIOME_CONFIG[worldRegion.biome];
    const width = region.width * TILE_SIZE;
    const height = region.height * TILE_SIZE;
    // const width = region.width;
    // const height = region.height;
    const pick = pickBackground(worldRegion.roadLayout, worldRegion.seed);
    const texture = this.textures.grassland[pick.key];

    const background = new Sprite(texture);
    background.anchor.set(0.5);
    background.position.set(width / 2, height / 2);
    // const scaleX = width / texture.width;
    // const scaleY = height / texture.height;
    const scaleX = 1;
    const scaleY = 1;
    background.scale.set(pick.flipX ? -scaleX : scaleX, pick.flipY ? -scaleY : scaleY);
    if (biome.tint !== 0xffffff) background.tint = biome.tint;
    this.groundLayer.addChild(background);
  }

  clear(): void {
    const children = this.groundLayer.removeChildren();
    for (const child of children) {
      child.destroy({ texture: false, textureSource: false });
    }
  }
}
