import { Application, Container } from "pixi.js";
import {
  DIRECTION_VECTORS,
  OPPOSITE_DIRECTION,
  TILE_SIZE,
  type Direction,
  type GeneratedRegion,
  type TilePoint,
  type WorldMapData,
  type WorldRegion,
} from "@darklands/game-core";
import { generateRegion, generateWorldMap, getRegion } from "@darklands/world-generator";
import { Hud } from "../ui/Hud";
import { WorldMapUI } from "../ui/WorldMapUI";
import { CAMERA_LERP, CAMERA_ZOOM, START_REGION, WORLD_SEED } from "./config";
import { CloudLayer } from "./CloudLayer";
import { DayNightCycle } from "./DayNightCycle";
import { EdgeArrows } from "./EdgeArrows";
import { PathPreview } from "./PathPreview";
import { Player } from "./Player";
import { RainEffect } from "./RainEffect";
import { RegionObjectsRenderer } from "./RegionObjectsRenderer";
import { RegionRenderer } from "./RegionRenderer";
import { buildGroundMasks, type GroundMasks } from "./groundMask";
import { BACKGROUND_BY_LAYOUT, loadTileTextures } from "./tileTextures";
import { loadVegetationTextures } from "./vegetationTextures";

const KEY_TO_DIRECTION: Record<string, Direction> = {
  arrowup: "north",
  arrowdown: "south",
  arrowleft: "west",
  arrowright: "east",
};

/** Tetangga A* 8 arah: 4 lurus (biaya 1) + 4 diagonal (biaya akar 2). */
const PATH_NEIGHBORS = [
  { x: 0, y: -1, cost: 1 },
  { x: 1, y: 0, cost: 1 },
  { x: 0, y: 1, cost: 1 },
  { x: -1, y: 0, cost: 1 },
  { x: 1, y: -1, cost: Math.SQRT2 },
  { x: 1, y: 1, cost: Math.SQRT2 },
  { x: -1, y: 1, cost: Math.SQRT2 },
  { x: -1, y: -1, cost: Math.SQRT2 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Orkestrator utama: memuat asset, mengelola region aktif, pemain, kamera, dan input. */
export class Game {
  private readonly app = new Application();
  private readonly world: WorldMapData;
  private readonly regionCache = new Map<string, GeneratedRegion>();
  /** Region yang pernah dilalui pemain; sisanya tetap Unknown (hitam) di World Map. */
  private readonly visited = new Set<string>();

  private renderer!: RegionRenderer;
  private edgeArrows!: EdgeArrows;
  private pathPreview!: PathPreview;
  private clouds!: CloudLayer;
  private objectsRenderer!: RegionObjectsRenderer;
  private worldLayer!: Container;
  private ysortLayer!: Container;
  private player!: Player;
  private hud!: Hud;
  private mapUI!: WorldMapUI;
  private dayNight!: DayNightCycle;
  private rain!: RainEffect;
  private debugTickCount = 0;
  /** Mask rumput/tanah per layout background, dipakai saat generate objek region. */
  private groundMasks!: GroundMasks;

  private currentRegion!: WorldRegion;
  private generated!: GeneratedRegion;
  private camX = 0;
  private camY = 0;

  constructor(private readonly container: HTMLElement) {
    this.world = generateWorldMap(WORLD_SEED);
  }

  async start(): Promise<void> {
    const tileTextures = await loadTileTextures();
    const vegetationTextures = await loadVegetationTextures();
    this.groundMasks = await buildGroundMasks();

    await this.app.init({
      background: 0x0b0e0a,
      resizeTo: window,
      antialias: false,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
    });
    this.container.appendChild(this.app.canvas);

    this.renderer = new RegionRenderer(tileTextures);
    this.edgeArrows = new EdgeArrows();
    this.pathPreview = new PathPreview();
    this.objectsRenderer = new RegionObjectsRenderer(vegetationTextures);
    this.ysortLayer = this.objectsRenderer.layer;
    this.ysortLayer.sortableChildren = true;
    this.worldLayer = new Container();
    // Urutan layer: ground -> panah tile tepi -> preview path -> entity/object (y-sorted) -> awan.
    this.clouds = new CloudLayer();
    this.worldLayer.addChild(
      this.renderer.groundLayer,
      this.edgeArrows.layer,
      this.pathPreview.layer,
      this.ysortLayer,
      this.clouds.layer,
    );
    this.app.stage.addChild(this.worldLayer);

    this.mapUI = new WorldMapUI(this.container);

    // Siklus siang/malam: filter warna pada worldLayer (HUD/World Map DOM tidak terpengaruh).
    this.dayNight = new DayNightCycle();
    this.worldLayer.filters = [this.dayNight.filter];

    // Efek cuaca (testing): hujan DOM/CSS tanpa gambar.
    this.rain = new RainEffect(this.container);

    this.hud = new Hud(this.container, {
      onToggleMap: () => this.toggleMap(),
      onTimeChange: (mode) => this.dayNight.setMode(mode),
      onWeatherChange: (mode) => this.rain.setMode(mode),
    }, { timeMode: this.dayNight.mode, weatherMode: this.rain.mode });

    this.bindInput();
    this.enterRegion(START_REGION.x, START_REGION.y, null);
    this.app.ticker.add((ticker) => this.update(ticker.deltaMS / 1000));

    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__darklands = {
        state: () => ({
          region: {
            x: this.currentRegion.x,
            y: this.currentRegion.y,
            biome: this.currentRegion.biome,
            roadLayout: this.currentRegion.roadLayout,
          },
          playerTile: { ...this.player.tile },
          destination: this.player.destinationTile,
          visited: [...this.visited],
          mapOpen: this.mapUI.isOpen,
          screen: { w: this.app.screen.width, h: this.app.screen.height },
          layer: { x: this.worldLayer.x, y: this.worldLayer.y, scale: this.worldLayer.scale.x },
          camera: { x: this.camX, y: this.camY },
          playerPixel: { x: this.player.pixelX, y: this.player.pixelY },
          size: { w: this.generated.width, h: this.generated.height },
          entrances: this.generated.entrances,
          pathPreviewPoints: this.pathPreviewPoints,
          mapView: this.mapUI.viewState,
          dayNight: {
            progress: this.dayNight.progress,
            phase: this.dayNight.phase,
            elapsed: this.dayNight.elapsedSeconds,
            mode: this.dayNight.mode,
          },
          weather: { mode: this.rain.mode },
          objectCount: this.generated.objects.length,
          // Contoh transform bayangan objek pertama (verifikasi dinamika sunlight).
          shadowSample: (() => {
            const item = this.objectsRenderer.items[0];
            if (!item) return null;
            return {
              x: item.shadow.position.x,
              scaleX: item.shadow.scale.x,
              alpha: item.shadow.alpha,
              rx: item.shadowRx,
            };
          })(),
          // Awan aktif + posisi 3 pertama (verifikasi drift).
          cloudSample: (() => {
            const children = this.clouds.layer.children;
            return {
              count: children.length,
              xs: children.slice(0, 3).map((c) => Math.round(c.x)),
            };
          })(),
          tickCount: this.debugTickCount,
        }),
        dayNight: this.dayNight,
      };
    }
  }

  // ---------------------------------------------------------------- input

  private bindInput(): void {
    window.addEventListener("keydown", (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();

      if (key === "m") {
        event.preventDefault();
        this.toggleMap();
        return;
      }
      if (key === "escape") {
        if (this.mapUI.isOpen) this.mapUI.close();
        return;
      }
      if (this.mapUI.isOpen) return;

      const direction = KEY_TO_DIRECTION[key];
      if (direction) {
        event.preventDefault();
        this.stepPlayer(direction);
      }
    });

    const canvas = this.app.canvas as HTMLCanvasElement;
    canvas.addEventListener("pointerdown", (event) => {
      if (this.mapUI.isOpen || event.button !== 0) return;
      const world = this.screenToWorld(event.offsetX, event.offsetY);
      const tile = this.worldToTile(world.x, world.y);
      if (!tile) return;

      this.pathPreview.hide();
      this.pathPreviewPoints = [];

      // Klik pada tile tepi yang punya panah = langsung pindah region.
      const edgeDirection = this.travelDirectionAt(tile, world.x, world.y);
      if (edgeDirection) {
        this.travel(edgeDirection);
        return;
      }

      const path = this.findPathTo(tile);
      if (path.length > 0) this.player.setPath(path);
    });

    canvas.addEventListener("pointermove", (event) => {
      if (this.mapUI.isOpen) return;
      const world = this.screenToWorld(event.offsetX, event.offsetY);
      const tile = this.worldToTile(world.x, world.y);
      if (!tile) {
        this.clearPathPreview();
        canvas.style.cursor = "";
        return;
      }

      // Di atas panah tile tepi klik = pindah region, jadi tidak ada preview jalan.
      const overArrow = this.travelDirectionAt(tile, world.x, world.y) !== null;
      canvas.style.cursor = overArrow ? "pointer" : "";
      if (overArrow) {
        this.clearPathPreview();
        return;
      }

      const path = this.findPathTo(tile);
      this.pathPreviewPoints = path;
      this.pathPreview.show(path);
    });

    canvas.addEventListener("pointerleave", () => {
      this.clearPathPreview();
      canvas.style.cursor = "";
    });
  }

  /** Titik-titik preview jalur saat hover (disimpan juga untuk debug hook). */
  private pathPreviewPoints: TilePoint[] = [];

  private clearPathPreview(): void {
    this.pathPreviewPoints = [];
    if (this.pathPreview) this.pathPreview.hide();
  }

  private screenToWorld(screenX: number, screenY: number): TilePoint {
    return {
      x: (screenX - this.worldLayer.x) / this.worldLayer.scale.x,
      y: (screenY - this.worldLayer.y) / this.worldLayer.scale.y,
    };
  }

  private worldToTile(worldX: number, worldY: number): TilePoint | null {
    const x = Math.floor(worldX / TILE_SIZE);
    const y = Math.floor(worldY / TILE_SIZE);
    if (x < 0 || y < 0 || x >= this.generated.width || y >= this.generated.height) return null;
    return { x, y };
  }

  /**
   * Bila tile berada di tepi region yang punya koneksi, kembalikan arah koneksi
   * yang tepinya paling dekat dengan titik klik. Di tile sudut bisa ada dua arah.
   */
  private travelDirectionAt(tile: TilePoint, worldX: number, worldY: number): Direction | null {
    const { width, height, entrances } = this.generated;
    const localX = worldX - tile.x * TILE_SIZE;
    const localY = worldY - tile.y * TILE_SIZE;
    const candidates: Array<{ direction: Direction; distance: number }> = [];

    if (tile.x === 0 && entrances.west) {
      candidates.push({ direction: "west", distance: localX });
    }
    if (tile.x === width - 1 && entrances.east) {
      candidates.push({ direction: "east", distance: TILE_SIZE - localX });
    }
    if (tile.y === 0 && entrances.north) {
      candidates.push({ direction: "north", distance: localY });
    }
    if (tile.y === height - 1 && entrances.south) {
      candidates.push({ direction: "south", distance: TILE_SIZE - localY });
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.distance - b.distance);
    return candidates[0].direction;
  }

  /** Tombol panah: satu langkah tile; bila sudah di tepi region, langsung transisi region. */
  private stepPlayer(direction: Direction): void {
    const delta = DIRECTION_VECTORS[direction];
    const base = this.player.destinationTile;
    const next = { x: base.x + delta.x, y: base.y + delta.y };

    if (
      next.x < 0 ||
      next.y < 0 ||
      next.x >= this.generated.width ||
      next.y >= this.generated.height
    ) {
      this.travel(direction);
      return;
    }

    // Cek collision object (pohon/batu).
    const blocked = this.generated.blocked[next.y * this.generated.width + next.x] === 1;
    if (blocked) return;

    this.clearPathPreview();
    this.player.setPath([next]);
  }

  /**
   * Klik tile: A* 8 arah (termasuk diagonal) dengan heuristic jarak octile,
   * supaya jalur pemain efisien dan tidak selalu menyiku.
   * Diagonal hanya diizinkan bila kedua tile ortogonal di sampingnya juga valid
   * (tidak memotong sudut saat nanti ada obstacle).
   */
  private findPathTo(target: TilePoint): TilePoint[] {
    const start = this.player.destinationTile;
    if (start.x === target.x && start.y === target.y) return [];

    const { width, height, blocked } = this.generated;
    const size = width * height;
    const startIndex = start.y * width + start.x;
    const targetIndex = target.y * width + target.x;
    if (blocked[targetIndex] === 1) return [];
    const walkable = (x: number, y: number): boolean =>
      x >= 0 && y >= 0 && x < width && y < height && blocked[y * width + x] === 0;

    const gScore = new Float64Array(size).fill(Infinity);
    const fScore = new Float64Array(size).fill(Infinity);
    const cameFrom = new Int32Array(size).fill(-1);
    const closed = new Uint8Array(size);
    const heap: number[] = [];

    const heuristic = (x: number, y: number): number => {
      const dx = Math.abs(x - target.x);
      const dy = Math.abs(y - target.y);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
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
    fScore[startIndex] = heuristic(start.x, start.y);
    push(startIndex);

    while (heap.length > 0) {
      const current = pop();
      if (current === targetIndex) break;
      if (closed[current]) continue;
      closed[current] = 1;

      const cx = current % width;
      const cy = (current / width) | 0;

      for (const delta of PATH_NEIGHBORS) {
        const nx = cx + delta.x;
        const ny = cy + delta.y;
        if (!walkable(nx, ny)) continue;
        if (delta.x !== 0 && delta.y !== 0) {
          if (!walkable(cx + delta.x, cy) || !walkable(cx, cy + delta.y)) continue;
        }

        const neighbor = ny * width + nx;
        if (closed[neighbor]) continue;

        const tentative = gScore[current] + delta.cost;
        if (tentative < gScore[neighbor]) {
          gScore[neighbor] = tentative;
          cameFrom[neighbor] = current;
          fScore[neighbor] = tentative + heuristic(nx, ny);
          push(neighbor);
        }
      }
    }

    if (cameFrom[targetIndex] === -1) return [];

    const path: TilePoint[] = [];
    let current = targetIndex;
    while (current !== startIndex) {
      path.push({ x: current % width, y: (current / width) | 0 });
      current = cameFrom[current];
    }
    return path.reverse();
  }

  // ---------------------------------------------------------------- region

  /** Ambil region yang sudah pernah di-generate, atau generate lalu simpan di cache. */
  private ensureRegion(region: WorldRegion): GeneratedRegion {
    let generated = this.regionCache.get(region.id);
    if (!generated) {
      const mask = this.groundMasks[BACKGROUND_BY_LAYOUT[region.roadLayout]];
      generated = generateRegion(this.world, region, mask);
      this.regionCache.set(region.id, generated);
    }
    return generated;
  }

  private enterRegion(x: number, y: number, travelDirection: Direction | null): void {
    const region = getRegion(this.world, x, y);
    if (!region) return;

    this.currentRegion = region;
    const generated = this.ensureRegion(region);
    this.generated = generated;
    this.renderer.render(generated);
    this.edgeArrows.render(generated);
    this.objectsRenderer.render(generated.objects);
    this.clearPathPreview();

    // Fog of war: hanya region yang benar-benar dikunjungi yang tercatat.
    // Region tetangga yang belum pernah dilalui tetap Unknown (hitam) di World Map.
    this.visited.add(region.id);

    const spawn = this.resolveSpawn(generated, travelDirection);
    if (!this.player) {
      this.player = new Player(spawn);
      this.ysortLayer.addChild(this.player.view);
    } else {
      this.player.teleport(spawn);
    }

    this.camX = this.player.pixelX;
    this.camY = this.player.pixelY;
    this.applyCamera();
    this.objectsRenderer.updateTransparency(this.player.pixelX, this.player.pixelY);
    this.objectsRenderer.updateSunlight(this.dayNight.progress);

    this.hud.updateRegion(region, this.visited.size);
    if (this.mapUI.isOpen) {
      this.mapUI.render(this.world, { visited: this.visited }, region, (id) =>
        this.regionCache.get(id),
      );
    }
  }

  /** Menentukan tile spawn: hub untuk region awal, atau satu tile ke dalam dari entrance. */
  private resolveSpawn(generated: GeneratedRegion, travelDirection: Direction | null): TilePoint {
    if (!travelDirection) return { ...generated.hub };

    const entrySide = OPPOSITE_DIRECTION[travelDirection];
    const entrance = generated.entrances[entrySide];
    if (!entrance) return { ...generated.hub };

    const inland = DIRECTION_VECTORS[travelDirection];
    return {
      x: clamp(entrance.x + inland.x, 0, generated.width - 1),
      y: clamp(entrance.y + inland.y, 0, generated.height - 1),
    };
  }

  private neighborOf(region: WorldRegion, direction: Direction): WorldRegion | null {
    if (!region.connections[direction]) return null;
    const delta = DIRECTION_VECTORS[direction];
    return getRegion(this.world, region.x + delta.x, region.y + delta.y);
  }

  private travel(direction: Direction): void {
    if (this.mapUI.isOpen) return;
    const neighbor = this.neighborOf(this.currentRegion, direction);
    if (!neighbor) return;
    this.enterRegion(neighbor.x, neighbor.y, direction);
  }

  private toggleMap(): void {
    if (this.mapUI.isOpen) {
      this.mapUI.close();
    } else {
      this.clearPathPreview();
      this.mapUI.open(this.world, { visited: this.visited }, this.currentRegion, (id) =>
        this.regionCache.get(id),
      );
    }
  }

  // ---------------------------------------------------------------- loop

  private update(dt: number): void {
    this.debugTickCount++;
    this.dayNight.update(dt);
    this.clouds.update(dt);
    if (this.mapUI.isOpen) return;
    this.player.update(dt);

    const zoom = CAMERA_ZOOM;
    const mapWidth = this.generated.width * TILE_SIZE;
    const mapHeight = this.generated.height * TILE_SIZE;
    const viewWidth = this.app.screen.width / zoom;
    const viewHeight = this.app.screen.height / zoom;

    let targetX = this.player.pixelX;
    let targetY = this.player.pixelY;
    targetX = mapWidth > viewWidth ? clamp(targetX, viewWidth / 2, mapWidth - viewWidth / 2) : mapWidth / 2;
    targetY = mapHeight > viewHeight ? clamp(targetY, viewHeight / 2, mapHeight - viewHeight / 2) : mapHeight / 2;

    const smoothing = 1 - Math.exp(-CAMERA_LERP * dt);
    this.camX += (targetX - this.camX) * smoothing;
    this.camY += (targetY - this.camY) * smoothing;
    this.applyCamera();
    this.objectsRenderer.updateTransparency(this.player.pixelX, this.player.pixelY);
    this.objectsRenderer.updateSunlight(this.dayNight.progress);
  }

  private applyCamera(): void {
    const zoom = CAMERA_ZOOM;
    this.worldLayer.scale.set(zoom);
    this.worldLayer.position.set(
      Math.round(this.app.screen.width / 2 - this.camX * zoom),
      Math.round(this.app.screen.height / 2 - this.camY * zoom),
    );
  }
}
