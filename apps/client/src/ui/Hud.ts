import {
  DIRECTIONS,
  DIRECTION_VECTORS,
  type Direction,
  type WorldMapData,
  type WorldRegion,
} from "@darklands/game-core";
import { BIOME_CONFIG, getRegion } from "@darklands/world-generator";

export interface HudCallbacks {
  onTravel(direction: Direction): void;
  onToggleMap(): void;
}

const ARROW_GLYPHS: Record<Direction, string> = {
  north: "▲",
  south: "▼",
  west: "◀",
  east: "▶",
};

/** HUD: badge region, bantuan kontrol, tombol World Map, dan panah navigasi region. */
export class Hud {
  private readonly biomeEl: HTMLElement;
  private readonly regionEl: HTMLElement;
  private readonly arrows: Record<Direction, HTMLButtonElement>;

  constructor(parent: HTMLElement, callbacks: HudCallbacks) {
    const root = document.createElement("div");
    root.className = "hud";

    const badge = document.createElement("div");
    badge.className = "hud-badge";
    this.biomeEl = document.createElement("div");
    this.biomeEl.className = "hud-biome";
    this.regionEl = document.createElement("div");
    this.regionEl.className = "hud-region";
    badge.append(this.biomeEl, this.regionEl);
    root.appendChild(badge);

    const help = document.createElement("div");
    help.className = "hud-help";
    help.textContent = "Click tile to move · Arrow keys: step 1 tile · M: World Map";
    root.appendChild(help);

    const mapButton = document.createElement("button");
    mapButton.type = "button";
    mapButton.className = "hud-map-button";
    mapButton.textContent = "WORLD MAP [M]";
    mapButton.addEventListener("click", () => callbacks.onToggleMap());
    root.appendChild(mapButton);

    this.arrows = {} as Record<Direction, HTMLButtonElement>;
    for (const direction of DIRECTIONS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `nav-arrow nav-arrow--${direction}`;
      button.textContent = ARROW_GLYPHS[direction];
      button.addEventListener("click", () => callbacks.onTravel(direction));
      root.appendChild(button);
      this.arrows[direction] = button;
    }

    parent.appendChild(root);
  }

  updateRegion(region: WorldRegion, world: WorldMapData, visitedCount: number, discoveredCount: number): void {
    const config = BIOME_CONFIG[region.biome];
    this.biomeEl.textContent = config.label;
    this.regionEl.textContent = `Region ${region.x}, ${region.y} · Visited ${visitedCount} · Discovered ${discoveredCount}`;

    for (const direction of DIRECTIONS) {
      const button = this.arrows[direction];
      const delta = DIRECTION_VECTORS[direction];
      const neighbor = region.connections[direction]
        ? getRegion(world, region.x + delta.x, region.y + delta.y)
        : null;

      button.classList.toggle("hidden", neighbor === null);
      if (neighbor) {
        button.title = `Travel ${direction}: ${BIOME_CONFIG[neighbor.biome].label} (${neighbor.x}, ${neighbor.y})`;
      }
    }
  }
}
