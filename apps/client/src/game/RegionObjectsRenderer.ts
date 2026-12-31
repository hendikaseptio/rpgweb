import { Container, Graphics, Sprite, Texture } from "pixi.js";
import {
  TILE_SIZE,
  type RegionObject,
  type RegionObjectSize,
  type TreeKind,
} from "@darklands/game-core";
import type { VegetationTextures } from "./vegetationTextures";

export interface RenderedRegionObject {
  data: RegionObject;
  view: Container;
  /** Batas visual untuk deteksi overlap transparansi (dalam world px). */
  bounds: { x: number; y: number; width: number; height: number };
}

const ROCK_COLOR = 0x7f7a72;
const ROCK_DARK = 0x5f5b55;
const ROCK_LIGHT = 0x9a948b;

/**
 * Tinggi visual pohon per jenis & ukuran (dalam tile) — ATUR DI SINI.
 * Collision tetap 1 tile anchor, jadi nilai ini murni visual.
 */
const TREE_HEIGHT_TILES: Record<TreeKind, Record<RegionObjectSize, number>> = {
  pine: { normal: 6, large: 10},
  tree: { normal: 9, large: 12 },
  deadtree: { normal: 4, large: 3.0 },
  pinedeadtree: { normal: 3.8, large: 5.2 },
  logtree: { normal: 4, large: 1.4 },
};

/**
 * Render objek statis region (pohon/batu).
 * Pohon memakai aset gambar sesuai jenis (pine/biasa/mati/tumbang) & ukuran;
 * batu masih shape sederhana.
 * Visual pohon lebih tinggi dari 1 tile, tapi collision tetap di tile anchor.
 */
export class RegionObjectsRenderer {
  readonly layer = new Container();
  readonly items: RenderedRegionObject[] = [];

  constructor(private readonly textures: VegetationTextures) {}

  render(objects: RegionObject[]): void {
    this.clear();
    for (const obj of objects) {
      const view = obj.type === "tree"
        ? createTree(this.textures, obj.kind ?? "tree", obj.size ?? "normal")
        : createRock();
      const baseX = (obj.x + 0.5) * TILE_SIZE;
      const baseY = (obj.y + 1) * TILE_SIZE;
      view.position.set(baseX, baseY);
      view.zIndex = baseY;
      this.layer.addChild(view);

      const bounds = obj.type === "tree"
        ? treeBounds(this.textures, obj.kind ?? "tree", obj.size ?? "normal", baseX, baseY)
        : { x: baseX - TILE_SIZE * 0.45, y: baseY - TILE_SIZE * 0.7, width: TILE_SIZE * 0.9, height: TILE_SIZE * 0.8 };

      this.items.push({ data: obj, view, bounds });
    }
  }

  /** Redupkan pohon bila player berada di belakang/tertutup kanopi. */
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

/** Dimensi visual pohon (px dunia) dari tekstur + tinggi per jenis/ukuran. */
function treeDimensions(
  textures: VegetationTextures,
  kind: TreeKind,
  size: RegionObjectSize,
): { width: number; height: number } {
  const texture: Texture = textures.tree[kind][size];
  const height = TILE_SIZE * TREE_HEIGHT_TILES[kind][size];
  const width = height * (texture.width / texture.height);
  return { width, height };
}

function treeBounds(
  textures: VegetationTextures,
  kind: TreeKind,
  size: RegionObjectSize,
  baseX: number,
  baseY: number,
): { x: number; y: number; width: number; height: number } {
  const { width, height } = treeDimensions(textures, kind, size);
  return { x: baseX - width / 2, y: baseY - height, width, height };
}

function createTree(textures: VegetationTextures, kind: TreeKind, size: RegionObjectSize): Container {
  const root = new Container();
  const { width, height } = treeDimensions(textures, kind, size);

  const sprite = new Sprite(textures.tree[kind][size]);
  sprite.anchor.set(0.5, 1);
  sprite.position.set(0, 0);
  sprite.width = width;
  sprite.height = height;

  root.addChild(sprite);
  return root;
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
