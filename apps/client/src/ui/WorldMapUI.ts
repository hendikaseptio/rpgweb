import type { BiomeId, GeneratedRegion, WorldMapData, WorldRegion } from "@darklands/game-core";
import {
  BIOME_CONFIG,
  UNKNOWN_REGION_COLOR,
  renderRegionThumbnail,
} from "@darklands/world-generator";

export interface ExplorationState {
  visited: Set<string>;
  discovered: Set<string>;
}

export type RegionLookup = (regionId: string) => GeneratedRegion | undefined;

/** Ukuran thumbnail tiap region di canvas World Map (pixel internal). */
export const THUMBNAIL_SIZE = 16;

/** Kepekatan thumbnail untuk region yang sudah ditemukan tapi belum dikunjungi. */
const DISCOVERED_ALPHA = 0.55;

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

/**
 * Overlay World Map (tombol M): tiap sel region menampilkan thumbnail mini
 * dari data tile region tersebut, dengan fog of war (Visited / Discovered / Unknown)
 * dan posisi pemain.
 */
export class WorldMapUI {
  private readonly root: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly infoEl: HTMLElement;
  private readonly seedEl: HTMLElement;

  private readonly thumbnailCache = new Map<string, HTMLCanvasElement>();
  private world: WorldMapData | null = null;
  private exploration: ExplorationState | null = null;
  private defaultInfo = "";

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

    this.canvas.addEventListener("pointermove", (event) => {
      const region = this.regionAtPointer(event);
      if (region) this.showHoverInfo(region);
    });
    this.canvas.addEventListener("pointerleave", () => {
      if (this.defaultInfo) this.infoEl.textContent = this.defaultInfo;
    });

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
    footer.textContent =
      "[M] Close Map · World Map is not a teleport — travel by clicking the edge arrows in a region";
    panel.appendChild(footer);

    this.root.appendChild(panel);
    parent.appendChild(this.root);
  }

  get isOpen(): boolean {
    return !this.root.classList.contains("hidden");
  }

  open(
    world: WorldMapData,
    state: ExplorationState,
    current: WorldRegion,
    lookup: RegionLookup,
  ): void {
    this.root.classList.remove("hidden");
    this.render(world, state, current, lookup);
  }

  close(): void {
    this.root.classList.add("hidden");
  }

  render(
    world: WorldMapData,
    state: ExplorationState,
    current: WorldRegion,
    lookup: RegionLookup,
  ): void {
    this.world = world;
    this.exploration = state;

    const cell = THUMBNAIL_SIZE;
    const width = world.width * cell;
    const height = world.height * cell;
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.fillStyle = toCssColor(UNKNOWN_REGION_COLOR);
    ctx.fillRect(0, 0, width, height);

    // Region yang sudah dicapai digambar dengan thumbnail; sisanya tetap gelap (Unknown).
    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const region = world.regions[y][x];
        const isVisited = state.visited.has(region.id);
        const isDiscovered = state.discovered.has(region.id);
        if (!isVisited && !isDiscovered) continue;

        const thumbnail = this.getThumbnail(region, lookup);
        ctx.globalAlpha = isVisited ? 1 : DISCOVERED_ALPHA;
        if (thumbnail) {
          ctx.drawImage(thumbnail, x * cell, y * cell);
        } else {
          // Fallback bila data tile region belum tersedia: warna biome datar.
          ctx.fillStyle = toCssColor(BIOME_CONFIG[region.biome].mapColor);
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }
    ctx.globalAlpha = 1;

    // Grid tipis supaya batas antar region tetap terbaca.
    ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= world.width; i++) {
      const px = i * cell + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    for (let i = 0; i <= world.height; i++) {
      const py = i * cell + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();

    // Marker posisi pemain (dengan outline gelap agar kontras di thumbnail terang).
    const markerX = current.x * cell;
    const markerY = current.y * cell;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    ctx.lineWidth = 4;
    ctx.strokeRect(markerX + 2, markerY + 2, cell - 4, cell - 4);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(markerX + 2, markerY + 2, cell - 4, cell - 4);

    this.seedEl.textContent = `Seed ${world.seed}`;
    this.defaultInfo =
      `Region (${current.x}, ${current.y}) · ${BIOME_CONFIG[current.biome].label}` +
      ` · Visited ${state.visited.size} · Discovered ${state.discovered.size}`;
    this.infoEl.textContent = this.defaultInfo;
  }

  private getThumbnail(region: WorldRegion, lookup: RegionLookup): HTMLCanvasElement | null {
    const cached = this.thumbnailCache.get(region.id);
    if (cached) return cached;

    const generated = lookup(region.id);
    if (!generated) return null;

    const rendered = renderRegionThumbnail(generated, THUMBNAIL_SIZE);
    const canvas = document.createElement("canvas");
    canvas.width = rendered.size;
    canvas.height = rendered.size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const image = ctx.createImageData(rendered.size, rendered.size);
    image.data.set(rendered.pixels);
    ctx.putImageData(image, 0, 0);

    this.thumbnailCache.set(region.id, canvas);
    return canvas;
  }

  private regionAtPointer(event: PointerEvent): WorldRegion | null {
    const world = this.world;
    if (!world) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const x = Math.floor(((event.clientX - rect.left) / rect.width) * world.width);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * world.height);
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return null;
    return world.regions[y][x];
  }

  private showHoverInfo(region: WorldRegion): void {
    const exploration = this.exploration;
    if (!exploration) return;

    const isVisited = exploration.visited.has(region.id);
    const isDiscovered = exploration.discovered.has(region.id);
    if (isVisited || isDiscovered) {
      const status = isVisited ? "Visited" : "Discovered";
      this.infoEl.textContent =
        `Region (${region.x}, ${region.y}) · ${BIOME_CONFIG[region.biome].label} · ${status}`;
    } else {
      // Jangan bocorkan biome region yang belum ditemukan.
      this.infoEl.textContent = `Region (${region.x}, ${region.y}) · Unknown`;
    }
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
