import type { BiomeId, GeneratedRegion, WorldMapData, WorldRegion } from "@darklands/game-core";
import {
  BIOME_CONFIG,
  UNKNOWN_REGION_COLOR,
  renderRegionThumbnail,
} from "@darklands/world-generator";

export interface ExplorationState {
  /** Hanya region yang pernah dilalui pemain; sisanya Unknown (hitam). */
  visited: Set<string>;
}

export type RegionLookup = (regionId: string) => GeneratedRegion | undefined;

export interface MapViewState {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

/** Ukuran thumbnail tiap region di canvas World Map (pixel internal). */
export const THUMBNAIL_SIZE = 16;

const MIN_ZOOM = 1;
const MAX_ZOOM = 8;
const ZOOM_STEP = 1.25;
/** Zoom awal saat peta dibuka: fokus ke region pemain agar posisinya jelas terlihat. */
const INITIAL_ZOOM = 4;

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

interface RenderArgs {
  world: WorldMapData;
  state: ExplorationState;
  current: WorldRegion;
  lookup: RegionLookup;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startOffsetX: number;
  startOffsetY: number;
}

/**
 * Modal World Map full-screen (tombol M / tombol ×): tiap region yang pernah
 * dikunjungi menampilkan thumbnail mini dari data tile-nya, region lain hitam.
 * Peta dibuka dengan zoom fokus ke pemain, bisa di-zoom (wheel / + -),
 * di-pan dengan drag, dan di-center ulang ke pemain.
 */
export class WorldMapUI {
  private readonly root: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly infoEl: HTMLElement;
  private readonly seedEl: HTMLElement;
  private readonly zoomLabelEl: HTMLElement;
  private readonly zoomOutButton: HTMLButtonElement;
  private readonly zoomInButton: HTMLButtonElement;
  private readonly centerButton: HTMLButtonElement;

  private readonly thumbnailCache = new Map<string, HTMLCanvasElement>();
  private args: RenderArgs | null = null;
  private defaultInfo = "";

  private zoom = INITIAL_ZOOM;
  private offsetX = 0;
  private offsetY = 0;
  private drag: DragState | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "worldmap hidden";

    const panel = document.createElement("div");
    panel.className = "worldmap-panel";

    const header = document.createElement("div");
    header.className = "worldmap-header";
    const title = document.createElement("h1");
    title.textContent = "WORLD MAP";

    const headerRight = document.createElement("div");
    headerRight.className = "worldmap-header-right";
    this.seedEl = document.createElement("span");
    this.seedEl.className = "worldmap-seed";
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "worldmap-close";
    closeButton.textContent = "×";
    closeButton.title = "Close map (Esc)";
    closeButton.setAttribute("aria-label", "Close map");
    closeButton.addEventListener("click", () => this.close());
    headerRight.append(this.seedEl, closeButton);

    header.append(title, headerRight);
    panel.appendChild(header);

    const stage = document.createElement("div");
    stage.className = "worldmap-stage";
    this.canvas = document.createElement("canvas");
    this.canvas.className = "worldmap-canvas";
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context tidak tersedia");
    this.ctx = ctx;
    stage.appendChild(this.canvas);
    panel.appendChild(stage);

    const toolbar = document.createElement("div");
    toolbar.className = "worldmap-toolbar";
    this.zoomOutButton = this.createToolbarButton("−", "Zoom out", () => {
      this.zoomAtCenter(this.zoom / ZOOM_STEP);
    });
    this.zoomLabelEl = document.createElement("span");
    this.zoomLabelEl.className = "worldmap-zoom-label";
    this.zoomInButton = this.createToolbarButton("+", "Zoom in", () => {
      this.zoomAtCenter(this.zoom * ZOOM_STEP);
    });
    this.centerButton = this.createToolbarButton("Center", "Center map on player", () => {
      if (this.args) {
        this.centerOnRegion(this.args.current);
        this.redraw();
      }
    });
    toolbar.append(this.zoomOutButton, this.zoomLabelEl, this.zoomInButton, this.centerButton);
    panel.appendChild(toolbar);

    this.infoEl = document.createElement("div");
    this.infoEl.className = "worldmap-info";
    panel.appendChild(this.infoEl);

    this.canvas.addEventListener("pointermove", (event) => {
      if (this.drag) {
        this.panTo(event);
        return;
      }
      const region = this.regionAtPointer(event);
      if (region) this.showHoverInfo(region);
    });
    this.canvas.addEventListener("pointerleave", () => {
      if (!this.drag && this.defaultInfo) this.infoEl.textContent = this.defaultInfo;
    });
    this.canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || this.zoom <= MIN_ZOOM) return;
      const point = this.canvasPoint(event);
      this.drag = {
        pointerId: event.pointerId,
        startX: point.x,
        startY: point.y,
        startOffsetX: this.offsetX,
        startOffsetY: this.offsetY,
      };
      try {
        this.canvas.setPointerCapture(event.pointerId);
      } catch {
        // Pointer sintetis / sudah tidak aktif: drag tetap jalan lewat event biasa.
      }
      this.canvas.style.cursor = "grabbing";
    });
    const endDrag = (event: PointerEvent): void => {
      if (!this.drag || this.drag.pointerId !== event.pointerId) return;
      this.drag = null;
      try {
        this.canvas.releasePointerCapture(event.pointerId);
      } catch {
        // abaikan
      }
      this.canvas.style.cursor = this.zoom > MIN_ZOOM ? "grab" : "crosshair";
    };
    this.canvas.addEventListener("pointerup", endDrag);
    this.canvas.addEventListener("pointercancel", endDrag);
    this.canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        if (!this.args) return;
        const point = this.canvasPoint(event);
        const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
        this.setZoomAt(this.zoom * factor, point.x, point.y);
      },
      { passive: false },
    );

    const legend = document.createElement("div");
    legend.className = "worldmap-legend";
    for (const biomeId of BIOME_ORDER) {
      const config = BIOME_CONFIG[biomeId];
      legend.appendChild(this.createLegendItem(config.label, toCssColor(config.mapColor)));
    }
    legend.appendChild(this.createLegendItem("Visited", "#f0e6c8"));
    legend.appendChild(this.createLegendItem("Unknown", toCssColor(UNKNOWN_REGION_COLOR)));
    panel.appendChild(legend);

    const footer = document.createElement("div");
    footer.className = "worldmap-footer";
    footer.textContent =
      "[M] or × Close Map · Wheel: zoom · Drag: pan · Center: focus player · Unexplored regions stay black";
    panel.appendChild(footer);

    this.root.appendChild(panel);
    parent.appendChild(this.root);
  }

  get isOpen(): boolean {
    return !this.root.classList.contains("hidden");
  }

  /** State viewport peta saat ini (zoom & offset), dipakai juga untuk debug. */
  get viewState(): MapViewState {
    return { zoom: this.zoom, offsetX: this.offsetX, offsetY: this.offsetY };
  }

  open(
    world: WorldMapData,
    state: ExplorationState,
    current: WorldRegion,
    lookup: RegionLookup,
  ): void {
    this.root.classList.remove("hidden");
    this.args = { world, state, current, lookup };
    this.canvas.width = world.width * THUMBNAIL_SIZE;
    this.canvas.height = world.height * THUMBNAIL_SIZE;
    this.zoom = INITIAL_ZOOM;
    this.drag = null;
    this.centerOnRegion(current);
    this.redraw();
  }

  close(): void {
    this.drag = null;
    this.root.classList.add("hidden");
  }

  render(
    world: WorldMapData,
    state: ExplorationState,
    current: WorldRegion,
    lookup: RegionLookup,
  ): void {
    this.args = { world, state, current, lookup };
    this.redraw();
  }

  // ---------------------------------------------------------------- viewport

  /** Pusatkan viewport ke region pemain tanpa mengubah level zoom. */
  private centerOnRegion(region: WorldRegion): void {
    const args = this.args;
    if (!args) return;
    const mapSize = args.world.width * THUMBNAIL_SIZE;
    this.offsetX = this.canvas.width / 2 - (region.x + 0.5) * THUMBNAIL_SIZE * this.zoom;
    this.offsetY = this.canvas.height / 2 - (region.y + 0.5) * THUMBNAIL_SIZE * this.zoom;
    // Peta selalu persegi (width == height); clamp memakai ukuran peta aktual.
    const scaled = mapSize * this.zoom;
    this.offsetX = Math.min(0, Math.max(this.canvas.width - scaled, this.offsetX));
    this.offsetY = Math.min(0, Math.max(this.canvas.height - scaled, this.offsetY));
  }

  private setZoomAt(nextZoom: number, anchorX: number, anchorY: number): void {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
    if (clamped === this.zoom) return;

    // Pertahankan titik peta di bawah anchor tetap di posisi layar yang sama.
    const mapX = (anchorX - this.offsetX) / this.zoom;
    const mapY = (anchorY - this.offsetY) / this.zoom;
    this.zoom = clamped;
    this.offsetX = anchorX - mapX * clamped;
    this.offsetY = anchorY - mapY * clamped;
    this.clampOffsets();
    this.redraw();
  }

  private zoomAtCenter(nextZoom: number): void {
    this.setZoomAt(nextZoom, this.canvas.width / 2, this.canvas.height / 2);
  }

  private panTo(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    const point = this.canvasPoint(event);
    this.offsetX = drag.startOffsetX + (point.x - drag.startX);
    this.offsetY = drag.startOffsetY + (point.y - drag.startY);
    this.clampOffsets();
    this.redraw();
  }

  private clampOffsets(): void {
    if (!this.args) return;
    const mapSize = this.args.world.width * THUMBNAIL_SIZE * this.zoom;
    const minX = Math.min(0, this.canvas.width - mapSize);
    const minY = Math.min(0, this.canvas.height - mapSize);
    this.offsetX = Math.min(0, Math.max(minX, this.offsetX));
    this.offsetY = Math.min(0, Math.max(minY, this.offsetY));
  }

  private canvasPoint(event: MouseEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  // ---------------------------------------------------------------- drawing

  private redraw(): void {
    const args = this.args;
    if (!args) return;
    const { world, state, current, lookup } = args;

    const cell = THUMBNAIL_SIZE;
    const width = world.width * cell;
    const height = world.height * cell;
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;

    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.fillStyle = toCssColor(UNKNOWN_REGION_COLOR);
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.zoom, this.zoom);

    // Hanya region yang pernah dilalui yang tampil; sisanya tetap hitam (Unknown).
    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const region = world.regions[y][x];
        if (!state.visited.has(region.id)) continue;

        const thumbnail = this.getThumbnail(region, lookup);
        if (thumbnail) {
          ctx.drawImage(thumbnail, x * cell, y * cell);
        } else {
          // Fallback bila data tile region belum tersedia: warna biome datar.
          ctx.fillStyle = toCssColor(BIOME_CONFIG[region.biome].mapColor);
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }

    // Grid tipis supaya batas antar region tetap terbaca (tebal konstan di layar).
    ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
    ctx.lineWidth = 1 / this.zoom;
    ctx.beginPath();
    for (let i = 0; i <= world.width; i++) {
      const px = i * cell + 0.5 / this.zoom;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    for (let i = 0; i <= world.height; i++) {
      const py = i * cell + 0.5 / this.zoom;
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();

    // Marker posisi pemain (dengan outline gelap agar kontras di thumbnail terang).
    const markerX = current.x * cell;
    const markerY = current.y * cell;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    ctx.lineWidth = 4 / this.zoom;
    ctx.strokeRect(markerX + 2, markerY + 2, cell - 4, cell - 4);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2 / this.zoom;
    ctx.strokeRect(markerX + 2, markerY + 2, cell - 4, cell - 4);

    ctx.restore();

    this.seedEl.textContent = `Seed ${world.seed}`;
    this.zoomLabelEl.textContent = `${Math.round(this.zoom * 100)}%`;
    this.zoomOutButton.disabled = this.zoom <= MIN_ZOOM;
    this.zoomInButton.disabled = this.zoom >= MAX_ZOOM;
    this.canvas.style.cursor = this.drag
      ? "grabbing"
      : this.zoom > MIN_ZOOM
        ? "grab"
        : "crosshair";

    this.defaultInfo =
      `Region (${current.x}, ${current.y}) · ${BIOME_CONFIG[current.biome].label}` +
      ` · Visited ${state.visited.size}`;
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

  private regionAtPointer(event: MouseEvent): WorldRegion | null {
    const args = this.args;
    if (!args) return null;
    const point = this.canvasPoint(event);
    const mapX = (point.x - this.offsetX) / this.zoom;
    const mapY = (point.y - this.offsetY) / this.zoom;
    const cell = THUMBNAIL_SIZE;
    const x = Math.floor(mapX / cell);
    const y = Math.floor(mapY / cell);
    if (x < 0 || y < 0 || x >= args.world.width || y >= args.world.height) return null;
    return args.world.regions[y][x];
  }

  private showHoverInfo(region: WorldRegion): void {
    const state = this.args?.state;
    if (!state) return;

    if (state.visited.has(region.id)) {
      this.infoEl.textContent =
        `Region (${region.x}, ${region.y}) · ${BIOME_CONFIG[region.biome].label} · Visited`;
    } else {
      // Jangan bocorkan biome region yang belum pernah dikunjungi.
      this.infoEl.textContent = `Region (${region.x}, ${region.y}) · Unknown`;
    }
  }

  private createToolbarButton(label: string, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "worldmap-tool";
    button.textContent = label;
    button.title = title;
    button.addEventListener("click", onClick);
    return button;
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
