import type { TilePoint } from "@darklands/game-core";

export interface PathOptions {
  width: number;
  height: number;
  start: TilePoint;
  goal: TilePoint;
  /** Biaya masuk ke tile (x, y). Harus >= 1. */
  costAt: (x: number, y: number) => number;
  walkable?: (x: number, y: number) => boolean;
}

const NEIGHBORS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/**
 * A* 4 arah pada grid. Mengembalikan jalur dari start sampai goal (inklusif),
 * atau null bila goal tidak dapat dicapai.
 */
export function findPath({ width, height, start, goal, costAt, walkable }: PathOptions): TilePoint[] | null {
  const size = width * height;
  const startIndex = start.y * width + start.x;
  const goalIndex = goal.y * width + goal.x;
  const isWalkable = walkable ?? (() => true);

  if (!isWalkable(start.x, start.y) || !isWalkable(goal.x, goal.y)) return null;

  const gScore = new Float64Array(size).fill(Infinity);
  const fScore = new Float64Array(size).fill(Infinity);
  const cameFrom = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const heap: number[] = [];

  const heuristic = (index: number): number => {
    const x = index % width;
    const y = (index / width) | 0;
    return Math.abs(x - goal.x) + Math.abs(y - goal.y);
  };

  const push = (index: number): void => {
    heap.push(index);
    let child = heap.length - 1;
    while (child > 0) {
      const parent = (child - 1) >> 1;
      if (fScore[heap[parent]] <= fScore[heap[child]]) break;
      const tmp = heap[parent];
      heap[parent] = heap[child];
      heap[child] = tmp;
      child = parent;
    }
  };

  const pop = (): number => {
    const top = heap[0];
    const last = heap.pop() as number;
    if (heap.length > 0) {
      heap[0] = last;
      let parent = 0;
      for (;;) {
        const left = parent * 2 + 1;
        const right = left + 1;
        let smallest = parent;
        if (left < heap.length && fScore[heap[left]] < fScore[heap[smallest]]) smallest = left;
        if (right < heap.length && fScore[heap[right]] < fScore[heap[smallest]]) smallest = right;
        if (smallest === parent) break;
        const tmp = heap[parent];
        heap[parent] = heap[smallest];
        heap[smallest] = tmp;
        parent = smallest;
      }
    }
    return top;
  };

  gScore[startIndex] = 0;
  fScore[startIndex] = heuristic(startIndex);
  push(startIndex);

  while (heap.length > 0) {
    const current = pop();
    if (current === goalIndex) break;
    if (closed[current]) continue;
    closed[current] = 1;

    const cx = current % width;
    const cy = (current / width) | 0;

    for (const delta of NEIGHBORS) {
      const nx = cx + delta.x;
      const ny = cy + delta.y;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      if (!isWalkable(nx, ny)) continue;

      const neighbor = ny * width + nx;
      if (closed[neighbor]) continue;

      const tentative = gScore[current] + costAt(nx, ny);
      if (tentative < gScore[neighbor]) {
        gScore[neighbor] = tentative;
        cameFrom[neighbor] = current;
        fScore[neighbor] = tentative + heuristic(neighbor);
        push(neighbor);
      }
    }
  }

  if (goalIndex !== startIndex && cameFrom[goalIndex] === -1) return null;

  const path: TilePoint[] = [];
  let current = goalIndex;
  for (;;) {
    path.push({ x: current % width, y: (current / width) | 0 });
    if (current === startIndex) break;
    current = cameFrom[current];
  }
  return path.reverse();
}
