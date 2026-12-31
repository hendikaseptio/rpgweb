import { Container, Graphics, Sprite, Texture } from "pixi.js";
import { TILE_SIZE, type TilePoint } from "@darklands/game-core";
import { PLAYER_SPEED_TILES_PER_SECOND } from "./config";

/** Ukuran visual karakter dalam satuan tile (footprint/tinggi tampilan). */
const CHARACTER_WIDTH_TILES = 2.5;
const CHARACTER_HEIGHT_TILES = 2.5;

/** Karakter sederhana untuk menguji dunia (berjalan tile per tile). */
export class Player {
  readonly view = new Container();

  /** Tile terakhir yang benar-benar sudah dicapai pemain. */
  readonly tile: TilePoint;
  pixelX: number;
  pixelY: number;

  private path: TilePoint[] = [];
  private readonly sprite: Sprite;
  private walkDistance = 0;

  constructor(startTile: TilePoint) {
    this.tile = { ...startTile };
    this.pixelX = (this.tile.x + 0.5) * TILE_SIZE;
    this.pixelY = (this.tile.y + 0.5) * TILE_SIZE;

    // Bayangan menyesuaikan footprint 2 tile.
    const shadowWidth = TILE_SIZE * CHARACTER_WIDTH_TILES * 0.45;
    const shadowHeight = TILE_SIZE * CHARACTER_WIDTH_TILES * 0.16;
    const shadow = new Graphics()
      .ellipse(0, 0, shadowWidth / 2, shadowHeight / 2)
      .fill({ color: 0x000000, alpha: 0.38 });
    this.sprite = new Sprite(createAdventurerTexture());
    this.sprite.anchor.set(0.5, 1);
    // Skala visual karakter agar menempati ~2 tile (proporsional, patokan tinggi).
    const targetHeight = TILE_SIZE * CHARACTER_HEIGHT_TILES;
    const scale = targetHeight / this.sprite.texture.height;
    this.sprite.scale.set(scale);
    this.view.addChild(shadow, this.sprite);
    this.syncView();
  }

  /** Tile tujuan terakhir (ujung antrean path), atau tile sekarang bila diam. */
  get destinationTile(): TilePoint {
    const last = this.path[this.path.length - 1];
    return last ? { ...last } : { ...this.tile };
  }

  get isMoving(): boolean {
    return this.path.length > 0;
  }

  setPath(points: TilePoint[]): void {
    this.path = points.map((point) => ({ ...point }));
  }

  teleport(target: TilePoint): void {
    this.tile.x = target.x;
    this.tile.y = target.y;
    this.pixelX = (target.x + 0.5) * TILE_SIZE;
    this.pixelY = (target.y + 0.5) * TILE_SIZE;
    this.path = [];
    this.syncView();
  }

  update(dt: number): void {
    const speed = PLAYER_SPEED_TILES_PER_SECOND * TILE_SIZE;
    let remaining = dt;

    while (this.path.length > 0 && remaining > 0) {
      const next = this.path[0];
      const targetX = (next.x + 0.5) * TILE_SIZE;
      const targetY = (next.y + 0.5) * TILE_SIZE;
      const dx = targetX - this.pixelX;
      const dy = targetY - this.pixelY;
      const distance = Math.hypot(dx, dy);
      const step = speed * remaining;

      if (distance <= step) {
        this.pixelX = targetX;
        this.pixelY = targetY;
        this.tile.x = next.x;
        this.tile.y = next.y;
        this.path.shift();
        remaining -= distance / speed;
        this.walkDistance += distance / TILE_SIZE;
      } else {
        this.pixelX += (dx / distance) * step;
        this.pixelY += (dy / distance) * step;
        this.walkDistance += step / TILE_SIZE;
        remaining = 0;
      }
    }

    this.syncView();

    const bob = this.path.length > 0 ? Math.round(Math.abs(Math.sin(this.walkDistance * 6)) * 2) : 0;
    this.sprite.y = -bob;
  }

  private syncView(): void {
    this.view.position.set(this.pixelX, this.pixelY);
    this.view.zIndex = this.pixelY;
  }
}

/** Sprite adventurer sederhana yang digambar di canvas (hood, jubah, syal merah). */
function createAdventurerTexture(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 34;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context tidak tersedia");

  // Jubah
  ctx.fillStyle = "#232b26";
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(20, 29);
  ctx.lineTo(4, 29);
  ctx.closePath();
  ctx.fill();

  // Highlight sisi kanan jubah
  ctx.fillStyle = "#35423a";
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(20, 29);
  ctx.lineTo(14, 29);
  ctx.lineTo(12, 16);
  ctx.closePath();
  ctx.fill();

  // Hood
  ctx.fillStyle = "#2a342e";
  ctx.beginPath();
  ctx.arc(12, 10, 6.5, Math.PI, 0);
  ctx.lineTo(18.5, 13);
  ctx.lineTo(5.5, 13);
  ctx.closePath();
  ctx.fill();

  // Wajah
  ctx.fillStyle = "#d2a47c";
  ctx.fillRect(9, 9, 6, 5);
  ctx.fillStyle = "#1a1411";
  ctx.fillRect(10, 11, 1, 1);
  ctx.fillRect(13, 11, 1, 1);

  // Syal merah
  ctx.fillStyle = "#8a3a32";
  ctx.fillRect(7, 15, 10, 2);

  // Ikat pinggang
  ctx.fillStyle = "#6d5636";
  ctx.fillRect(8, 22, 8, 2);

  // Sepatu
  ctx.fillStyle = "#16130f";
  ctx.fillRect(7, 29, 4, 4);
  ctx.fillRect(13, 29, 4, 4);

  const texture = Texture.from(canvas);
  texture.source.scaleMode = "nearest";
  return texture;
}
