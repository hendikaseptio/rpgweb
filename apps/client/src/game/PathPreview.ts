import { Container, Graphics } from "pixi.js";
import { TILE_SIZE, type TilePoint } from "@darklands/game-core";

const DOT_RADIUS = 2.6;
const DOT_OUTLINE = 4;
const END_RADIUS = 4;
const END_OUTLINE = 5.5;

/**
 * Preview jalur yang akan dilalui pemain saat hover tile:
 * titik-titik di tengah tiap tile sepanjang jalur BFS, dengan penanda lebih besar
 * di tile tujuan.
 */
export class PathPreview {
  readonly layer = new Container();
  private readonly graphics = new Graphics();

  constructor() {
    this.layer.addChild(this.graphics);
  }

  show(path: TilePoint[]): void {
    this.graphics.clear();
    if (path.length === 0) return;

    for (let index = 0; index < path.length; index++) {
      const tile = path[index];
      const x = (tile.x + 0.5) * TILE_SIZE;
      const y = (tile.y + 0.5) * TILE_SIZE;
      const isDestination = index === path.length - 1;

      this.graphics
        .circle(x, y, isDestination ? END_OUTLINE : DOT_OUTLINE)
        .fill({ color: 0x000000, alpha: 0.42 });
      this.graphics
        .circle(x, y, isDestination ? END_RADIUS : DOT_RADIUS)
        .fill({ color: isDestination ? 0xf6e9c3 : 0xd8c28a, alpha: 0.95 });
    }
  }

  hide(): void {
    this.graphics.clear();
  }
}
