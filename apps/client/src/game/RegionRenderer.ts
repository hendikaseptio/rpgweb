import { Container, Sprite } from "pixi.js";
import { TILE_SIZE, type GeneratedRegion } from "@darklands/game-core";
import { BIOME_CONFIG } from "@darklands/world-generator";
import { BACKGROUND_BY_LAYOUT, type TileTextures } from "./tileTextures";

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
    const key = BACKGROUND_BY_LAYOUT[worldRegion.roadLayout];
    const texture = this.textures.grassland[key];

    const background = new Sprite(texture);
    background.anchor.set(0.5);
    background.position.set(width / 2, height / 2);
    background.width = width;
    background.height = height;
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
