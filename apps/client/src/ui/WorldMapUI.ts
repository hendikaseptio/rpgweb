import type { BiomeId, WorldMapData, WorldRegion } from "@darklands/game-core";
import { BIOME_CONFIG, UNKNOWN_REGION_COLOR } from "@darklands/world-generator";

export interface ExplorationState {
  visited: Set<string>;
  discovered: Set<string>;
}

const CELL_SIZE = 8;
const BIOME_ORDER: readonly BiomeId[] = [
  "grassland",
  "forest",
  "swamp",
  "mountain",
  "graveyard",
  "ruins",
  "city",
];

function toCssColor(color: number): string {
  return `#${color.toString(16).padStart(6, "0")}`;
}

/** Overlay World Map (tombol M): grid region, biome, fog of war, dan posisi pemain. */
export class WorldMapUI {
  private readonly root: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly infoEl: HTMLElement;
  private readonly seedEl: HTMLElement;

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "worldmap hidden";

    const panel = document.createElement("div");
    panel.className = "worldmap-panel";

    const header = document.createElement("div");
    header.className = "worldmap-header";
    const title = document.createElement("h1");
    title.textContent = "WORLD MAP";
    this.seedEl = document.createElement("span");
    this.seedEl.className = "worldmap-seed";
    header.append(title, this.seedEl);
    panel.appendChild(header);

    this.canvas = document.createElement("canvas");
    this.canvas.className = "worldmap-canvas";
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context tidak tersedia");
    this.ctx = ctx;
    panel.appendChild(this.canvas);

    this.infoEl = document.createElement("div");
    this.infoEl.className = "worldmap-info";
    panel.appendChild(this.infoEl);

    const legend = document.createElement("div");
    legend.className = "worldmap-legend";
    for (const biomeId of BIOME_ORDER) {
      const config = BIOME_CONFIG[biomeId];
      legend.appendChild(this.createLegendItem(config.label, toCssColor(config.mapColor)));
    }
    legend.appendChild(this.createLegendItem("Visited", "#f0e6c8"));
    legend.appendChild(this.createLegendItem("Discovered", "rgba(240, 230, 200, 0.45)"));
    legend.appendChild(this.createLegendItem("Unknown", toCssColor(UNKNOWN_REGION_COLOR)));
    panel.appendChild(legend);

    const footer = document.createElement("div");
    footer.className = "worldmap-footer";
    footer.textContent = "[M] Close Map · World Map is not a teleport — travel using the region arrows";
    panel.appendChild(footer);

    this.root.appendChild(panel);
    parent.appendChild(this.root);
  }

  get isOpen(): boolean {
    return !this.root.classList.contains("hidden");
  }

  open(world: WorldMapData, state: ExplorationState, current: WorldRegion): void {
    this.root.classList.remove("hidden");
    this.render(world, state, current);
  }

  close(): void {
    this.root.classList.add("hidden");
  }

  render(world: WorldMapData, state: ExplorationState, current: WorldRegion): void {
    const width = world.width * CELL_SIZE;
    const height = world.height * CELL_SIZE;
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#0d100c";
    ctx.fillRect(0, 0, width, height);

    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const region = world.regions[y][x];
        const isVisited = state.visited.has(region.id);
        const isDiscovered = state.discovered.has(region.id);

        // Unknown = gelap, Discovered = biome diredupkan, Visited = warna penuh.
        ctx.globalAlpha = isVisited ? 1 : isDiscovered ? 0.42 : 1;
        ctx.fillStyle =
          isVisited || isDiscovered
            ? toCssColor(BIOME_CONFIG[region.biome].mapColor)
            : toCssColor(UNKNOWN_REGION_COLOR);
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE - 1, CELL_SIZE - 1);
      }
    }
    ctx.globalAlpha = 1;

    // Marker posisi pemain.
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(current.x * CELL_SIZE - 1, current.y * CELL_SIZE - 1, CELL_SIZE + 1, CELL_SIZE + 1);

    this.seedEl.textContent = `Seed ${world.seed}`;
    this.infoEl.textContent =
      `Region (${current.x}, ${current.y}) · ${BIOME_CONFIG[current.biome].label}` +
      ` · Visited ${state.visited.size} · Discovered ${state.discovered.size}`;
  }

  private createLegendItem(label: string, color: string): HTMLElement {
    const item = document.createElement("span");
    item.className = "legend-item";
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = color;
    item.append(swatch, document.createTextNode(label));
    return item;
  }
}
