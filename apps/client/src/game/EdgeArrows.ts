import { Container, Sprite, Texture } from "pixi.js";
import { DIRECTIONS, TILE_SIZE, type Direction, type GeneratedRegion, type TilePoint } from "@darklands/game-core";

/** Rotasi sprite panah (tekstur dasar menghadap ke timur). */
const ARROW_ROTATION: Record<Direction, number> = {
  east: 0,
  south: Math.PI / 2,
  west: Math.PI,
  north: -Math.PI / 2,
};

/** Ukuran panah dalam pixel dunia (jadi 40 px di layar pada zoom 2). */
const ARROW_SIZE = 20;

/** Posisi panah di dalam tile, digeser sedikit ke sisi border masing-masing. */
const ARROW_OFFSET: Record<Direction, { x: number; y: number }> = {
  west: { x: 0.38, y: 0.5 },
  east: { x: 0.62, y: 0.5 },
  north: { x: 0.5, y: 0.38 },
  south: { x: 0.5, y: 0.62 },
};

/**
 * Panah navigasi region yang diposisikan di atas tile-tile tepi region.
 * Satu panah per tile tepi, hanya pada sisi yang punya koneksi:
 * region 21 x 21 tile -> 21 panah di kiri, 21 di kanan, 21 di atas, 21 di bawah.
 */
export class EdgeArrows {
  readonly layer = new Container();
  private readonly texture: Texture;

  constructor() {
    this.texture = createArrowTexture();
  }

  render(region: GeneratedRegion): void {
    for (const child of this.layer.removeChildren()) {
      child.destroy({ texture: false, textureSource: false });
    }

    const sprites: Sprite[] = [];
    for (const direction of DIRECTIONS) {
      if (!region.entrances[direction]) continue;

      const offset = ARROW_OFFSET[direction];
      for (let index = 0; index < edgeTileCount(region, direction); index++) {
        const tile = edgeTile(region, direction, index);
        const sprite = new Sprite(this.texture);
        sprite.anchor.set(0.5);
        sprite.width = ARROW_SIZE;
        sprite.height = ARROW_SIZE;
        sprite.rotation = ARROW_ROTATION[direction];
        sprite.position.set((tile.x + offset.x) * TILE_SIZE, (tile.y + offset.y) * TILE_SIZE);
        sprites.push(sprite);
      }
    }

    this.layer.addChild(...sprites);
  }
}

function edgeTileCount(region: GeneratedRegion, direction: Direction): number {
  return direction === "north" || direction === "south" ? region.width : region.height;
}

function edgeTile(region: GeneratedRegion, direction: Direction, index: number): TilePoint {
  switch (direction) {
    case "north":
      return { x: index, y: 0 };
    case "south":
      return { x: index, y: region.height - 1 };
    case "west":
      return { x: 0, y: index };
    case "east":
      return { x: region.width - 1, y: index };
  }
}

function createArrowTexture(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context tidak tersedia");

  // Lingkaran latar
  ctx.beginPath();
  ctx.arc(24, 24, 20, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(13, 16, 11, 0.72)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(201, 179, 126, 0.9)";
  ctx.stroke();

  // Chevron menghadap kanan (timur)
  ctx.beginPath();
  ctx.moveTo(19, 14);
  ctx.lineTo(30, 24);
  ctx.lineTo(19, 34);
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#f2e6c4";
  ctx.stroke();

  return Texture.from(canvas);
}
