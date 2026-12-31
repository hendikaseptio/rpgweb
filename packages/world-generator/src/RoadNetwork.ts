import type { RegionRoadLayout, TilePoint } from "@darklands/game-core";
import { hashInts, mulberry32 } from "./rng";

/**
 * Bitmask arah jalan per region.
 * Aset environment grassland saat ini hanya menyediakan 0 jalan atau 2 jalan
 * (lurus / belokan), belum ada pertigaan atau perempatan. Karena itu jaringan
 * jalan di world map dibentuk dari loop-loop sederhana (tiap region di jalan
 * punya tepat 2 sisi jalan) sehingga setiap tile bisa memakai salah satu aset
 * yang tersedia dan jalannya menyambung antar region.
 */
const N = 1;
const E = 2;
const S = 4;
const W = 8;

type Grid = Uint8Array;

function index(x: number, y: number, width: number): number {
  return y * width + x;
}

function directionMask(from: TilePoint, to: TilePoint): number {
  if (to.x > from.x) return E;
  if (to.x < from.x) return W;
  if (to.y > from.y) return S;
  return N;
}

function isInside(point: TilePoint, width: number, height: number): boolean {
  return point.x >= 0 && point.y >= 0 && point.x < width && point.y < height;
}

/** Cek apakah point bersebelahan (4 arah) dengan sel loop lain selain yang diizinkan. */
function touchesOtherLoopCell(
  point: TilePoint,
  loopCells: Set<number>,
  allowed: TilePoint,
  width: number,
  height: number,
): boolean {
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;
  for (const [dx, dy] of dirs) {
    const nx = point.x + dx;
    const ny = point.y + dy;
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
    if (nx === allowed.x && ny === allowed.y) continue;
    if (loopCells.has(index(nx, ny, width))) return true;
  }
  return false;
}

/**
 * Tumbuhkan satu loop sederhana (self-avoiding polygon) di grid dengan operasi
 * "detour" satu sisi: sisi A-B diganti A-z-w-B sehingga loop membesar 2 sel.
 */
function buildLoop(
  start: TilePoint,
  targetLength: number,
  width: number,
  height: number,
  used: Grid,
  rng: () => number,
): TilePoint[] | null {
  if (width < 2 || height < 2) return null;

  const x0 = Math.min(Math.max(start.x, 0), width - 2);
  const y0 = Math.min(Math.max(start.y, 0), height - 2);
  const loop: TilePoint[] = [
    { x: x0, y: y0 },
    { x: x0 + 1, y: y0 },
    { x: x0 + 1, y: y0 + 1 },
    { x: x0, y: y0 + 1 },
  ];

  for (const cell of loop) {
    if (used[index(cell.x, cell.y, width)]) return null;
  }

  const loopCells = new Set<number>(loop.map((cell) => index(cell.x, cell.y, width)));
  const maxFails = Math.max(200, targetLength * 40);
  let fails = 0;

  while (loop.length < targetLength && fails < maxFails) {
    const count = loop.length;
    const edgeIndex = Math.floor(rng() * count);
    const a = loop[edgeIndex];
    const b = loop[(edgeIndex + 1) % count];
    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const perpendiculars = [
      { x: -dy, y: dx },
      { x: dy, y: -dx },
    ];
    if (rng() < 0.5) perpendiculars.reverse();

    let inserted = false;
    for (const p of perpendiculars) {
      const z: TilePoint = { x: a.x + p.x, y: a.y + p.y };
      const w: TilePoint = { x: b.x + p.x, y: b.y + p.y };
      if (!isInside(z, width, height) || !isInside(w, width, height)) continue;

      const zi = index(z.x, z.y, width);
      const wi = index(w.x, w.y, width);
      if (loopCells.has(zi) || loopCells.has(wi)) continue;
      if (used[zi] || used[wi]) continue;
      if (touchesOtherLoopCell(z, loopCells, a, width, height)) continue;
      if (touchesOtherLoopCell(w, loopCells, b, width, height)) continue;

      loop.splice(edgeIndex + 1, 0, z, w);
      loopCells.add(zi);
      loopCells.add(wi);
      inserted = true;
      break;
    }

    if (!inserted) fails++;
  }

  return loop.length >= 8 ? loop : null;
}

function commitLoop(loop: TilePoint[], masks: Grid, used: Grid, width: number): void {
  const count = loop.length;
  for (let i = 0; i < count; i++) {
    const current = loop[i];
    const next = loop[(i + 1) % count];
    const currentIndex = index(current.x, current.y, width);
    const nextIndex = index(next.x, next.y, width);
    masks[currentIndex] |= directionMask(current, next);
    masks[nextIndex] |= directionMask(next, current);
    used[currentIndex] = 1;
  }
}

function masksToLayout(mask: number): RegionRoadLayout {
  switch (mask) {
    case 0:
      return "none";
    case N | S:
      return "north-south";
    case E | W:
      return "east-west";
    case N | W:
      return "north-west";
    case N | E:
      return "north-east";
    case S | W:
      return "south-west";
    case S | E:
      return "south-east";
    default:
      // Seharusnya tidak terjadi karena tiap sel loop punya tepat 2 sisi.
      return "none";
  }
}

/**
 * Menghasilkan layout jalan tiap region di world map.
 * Loop utama selalu melewati region start (capital) supaya pemain langsung
 * berada di region berjalan; loop tambahan disebar deterministik di dunia.
 */
export function generateRoadLayouts(
  seed: number,
  width: number,
  height: number,
  capital: TilePoint,
): RegionRoadLayout[][] {
  const masks: Grid = new Uint8Array(width * height);
  const used: Grid = new Uint8Array(width * height);
  const rng = mulberry32(hashInts(seed, 0x0ad5));

  const mainTarget = 190 + Math.floor(rng() * 80);
  const mainLoop = buildLoop(capital, mainTarget, width, height, used, rng);
  if (mainLoop) commitLoop(mainLoop, masks, used, width);

  const extraLoops = 14;
  let created = 0;
  for (let attempt = 0; attempt < 140 && created < extraLoops; attempt++) {
    const center: TilePoint = {
      x: 2 + Math.floor(rng() * Math.max(1, width - 4)),
      y: 2 + Math.floor(rng() * Math.max(1, height - 4)),
    };
    if (used[index(center.x, center.y, width)]) continue;

    const target = 36 + Math.floor(rng() * 84);
    const loop = buildLoop(center, target, width, height, used, rng);
    if (!loop) continue;
    commitLoop(loop, masks, used, width);
    created++;
  }

  const layouts: RegionRoadLayout[][] = [];
  for (let y = 0; y < height; y++) {
    const row: RegionRoadLayout[] = [];
    for (let x = 0; x < width; x++) {
      row.push(masksToLayout(masks[index(x, y, width)]));
    }
    layouts.push(row);
  }
  return layouts;
}

/** Sisi-sisi jalan yang aktif untuk sebuah layout. */
export function roadLayoutSides(layout: RegionRoadLayout): {
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
} {
  return {
    north: layout === "north-south" || layout === "north-west" || layout === "north-east",
    south: layout === "north-south" || layout === "south-west" || layout === "south-east",
    west: layout === "east-west" || layout === "north-west" || layout === "south-west",
    east: layout === "east-west" || layout === "north-east" || layout === "south-east",
  };
}
