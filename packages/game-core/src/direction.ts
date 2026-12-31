import type { Direction, RegionCoords } from "./types";

export const DIRECTIONS: readonly Direction[] = ["north", "south", "east", "west"];

export const DIRECTION_VECTORS: Record<Direction, RegionCoords> = {
  north: { x: 0, y: -1 },
  south: { x: 0, y: 1 },
  east: { x: 1, y: 0 },
  west: { x: -1, y: 0 },
};

export const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  north: "south",
  south: "north",
  east: "west",
  west: "east",
};

export function regionId(x: number, y: number): string {
  return `region_${x}_${y}`;
}
