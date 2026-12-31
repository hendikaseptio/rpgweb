import { Container, Graphics } from "pixi.js";
import { TILE_SIZE, type RegionObject } from "@darklands/game-core";

export interface RenderedRegionObject {
  data: RegionObject;
  view: Container;
  /** Batas visual untuk deteksi overlap transparansi (dalam world px). */
  bounds: { x: number; y: number; width: number; height: number };
}

const TREE_TRUNK_COLOR = 0x6a4a2d;
const TREE_TRUNK_DARK = 0x4a331f;
const TREE_LEAF_COLOR = 0x3f7a3a;
const TREE_LEAF_DARK = 0x2f5f2d;
const ROCK_COLOR = 0x7f7a72;
const ROCK_DARK = 0x5f5b55;
const ROCK_LIGHT = 0x9a948b;

/**
 * Render objek statis region (pohon/batu) sebagai shape sederhana.
 * Visual pohon lebih tinggi dari 1 tile, tapi collision tetap di tile anchor.
 */
export class RegionObjectsRenderer {
  readonly layer = new Container();
  readonly items: RenderedRegionObject[] = [];

  render(objects: RegionObject[]): void {
    this.clear();
    for (const obj of objects) {
      const view = obj.type === "tree" ? createTree() : createRock();
      const baseX = (obj.x + 0.5) * TILE_SIZE;
      const baseY = (obj.y + 1) * TILE_SIZE;
      view.position.set(baseX, baseY);
      view.zIndex = baseY;
      this.layer.addChild(view);

      const bounds = obj.type === "tree"
        ? { x: baseX - TILE_SIZE * 0.8, y: baseY - TILE_SIZE * 2.6, width: TILE_SIZE * 1.6, height: TILE_SIZE * 2.6 }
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

function createTree(): Container {
  const root = new Container();

  // Bayangan kecil di tanah.
  const shadow = new Graphics()
    .ellipse(0, -2, TILE_SIZE * 0.28, TILE_SIZE * 0.12)
    .fill({ color: 0x000000, alpha: 0.22 });

  // Batang (anchor di bawah, di tile collision).
  const trunkW = TILE_SIZE * 0.28;
  const trunkH = TILE_SIZE * 0.9;
  const trunk = new Graphics()
    .roundRect(-trunkW / 2, -trunkH, trunkW, trunkH, 2)
    .fill(TREE_TRUNK_COLOR);
  trunk
    .roundRect(-trunkW / 2, -trunkH, trunkW * 0.4, trunkH, 2)
    .fill(TREE_TRUNK_DARK);

  // Kanopi bertumpuk (sederhana).
  const canopy = new Graphics();
  canopy
    .ellipse(0, -TILE_SIZE * 1.55, TILE_SIZE * 0.72, TILE_SIZE * 0.55)
    .fill(TREE_LEAF_COLOR);
  canopy
    .ellipse(-TILE_SIZE * 0.22, -TILE_SIZE * 1.75, TILE_SIZE * 0.45, TILE_SIZE * 0.36)
    .fill(TREE_LEAF_DARK);
  canopy
    .ellipse(TILE_SIZE * 0.2, -TILE_SIZE * 1.35, TILE_SIZE * 0.42, TILE_SIZE * 0.34)
    .fill(0x4e8d45);
  canopy
    .ellipse(0, -TILE_SIZE * 1.15, TILE_SIZE * 0.55, TILE_SIZE * 0.35)
    .fill(TREE_LEAF_COLOR);

  root.addChild(shadow, trunk, canopy);
  return root;
}

function createRock(): Container {
  const root = new Container();
  const shadow = new Graphics()
    .ellipse(0, -2, TILE_SIZE * 0.32, TILE_SIZE * 0.12)
    .fill({ color: 0x000000, alpha: 0.2 });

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

  root.addChild(shadow, rock);
  return root;
}
