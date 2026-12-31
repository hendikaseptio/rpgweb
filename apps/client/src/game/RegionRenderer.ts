import { Container, Sprite, type Texture } from "pixi.js";
import { TILE_SIZE, TileType, type GeneratedRegion } from "@darklands/game-core";
import { BIOME_CONFIG, hashInts } from "@darklands/world-generator";
import { REGION_BACKGROUND_OVERRIDES, type RegionBackgroundKey } from "./config";
import type { TileTextures } from "./tileTextures";

/**
 * Merender ground satu region ke layer PixiJS:
 * - Background gambar region (1024 px di-fit penuh ke region 672 px; untuk region uji coba
 *   dipakai grass-path-vertical.jpeg agar jalan vertikalnya lewat tengah/hub).
 * - Tile rumput & tanah transparan (tidak digambar) sehingga background yang terlihat.
 * - Hanya tile jalan (Path) yang digambar di atas background.
 */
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
    const width = region.width * TILE_SIZE;
    const height = region.height * TILE_SIZE;
    const backgroundKey: RegionBackgroundKey =
      REGION_BACKGROUND_OVERRIDES[region.region.id] ?? "grass";

    // Background 1024 px di-fit ke region 672 px (downscale): di layar zoom 1.5
    // tampil ~1008 px, jadi praktis 1:1 dan tajam. Jalan vertikal di tengah gambar
    // jatuh tepat di x = 336 px (tile 10,5 = hub).
    const background = new Sprite(this.textures.backgrounds[backgroundKey]);
    background.width = width;
    background.height = height;
    if (tint !== 0xffffff) background.tint = tint;
    this.groundLayer.addChild(background);

    // Tile grass & dirt sengaja transparan; hanya path yang perlu overlay.
    const sprites: Sprite[] = [];
    for (let y = 0; y < region.height; y++) {
      for (let x = 0; x < region.width; x++) {
        const tile = region.tiles[y * region.width + x];
        if (tile !== TileType.Path) continue;

        const sprite = new Sprite(this.pickPathTexture(region, x, y));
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

  private pickPathTexture(region: GeneratedRegion, x: number, y: number): Texture {
    const variant = hashInts(region.region.seed, x, y, TileType.Path);
    const useCobblestone = this.textures.path.length > 1 && variant % 7 === 0;
    return this.textures.path[useCobblestone ? 1 : 0];
  }
}
