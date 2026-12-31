import { Container, Sprite, type Texture } from "pixi.js";
import { TILE_SIZE, TileType, type GeneratedRegion } from "@darklands/game-core";
import { BIOME_CONFIG, hashInts } from "@darklands/world-generator";
import type { TileTextures } from "./tileTextures";

/** Merender tile ground satu region ke layer PixiJS. */
export class RegionRenderer {
  readonly groundLayer = new Container();
  private readonly textures: TileTextures;

  constructor(textures: TileTextures) {
    this.textures = textures;
  }

  render(region: GeneratedRegion): void {
    this.clear();

    const biome = BIOME_CONFIG[region.region.biome];
    const tint = biome.tint;
    const sprites: Sprite[] = [];

    for (let y = 0; y < region.height; y++) {
      for (let x = 0; x < region.width; x++) {
        const sprite = new Sprite(this.pickTexture(region, x, y));
        sprite.x = x * TILE_SIZE;
        sprite.y = y * TILE_SIZE;
        sprite.width = TILE_SIZE;
        sprite.height = TILE_SIZE;
        if (tint !== 0xffffff) sprite.tint = tint;
        sprites.push(sprite);
      }
    }

    this.groundLayer.addChild(...sprites);
  }

  clear(): void {
    const children = this.groundLayer.removeChildren();
    for (const child of children) {
      child.destroy({ texture: false, textureSource: false });
    }
  }

  private pickTexture(region: GeneratedRegion, x: number, y: number): Texture {
    const tile = region.tiles[y * region.width + x];
    const variant = hashInts(region.region.seed, x, y, tile);

    if (tile === TileType.Path) {
      const useCobblestone = this.textures.path.length > 1 && variant % 7 === 0;
      return this.textures.path[useCobblestone ? 1 : 0];
    }

    if (tile === TileType.Dirt) {
      return this.textures.dirt[variant % this.textures.dirt.length];
    }

    // Rumput: 3 varian utama + sesekali varian dengan sedikit tanah (indeks 3).
    const roll = variant % 10;
    return this.textures.grass[roll === 9 ? 3 : roll % 3];
  }
}
