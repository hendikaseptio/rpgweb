import type { WorldRegion } from "@darklands/game-core";
import { BIOME_CONFIG } from "@darklands/world-generator";

export interface HudCallbacks {
  onToggleMap(): void;
}

/** HUD: badge region, bantuan kontrol, dan tombol World Map. */
export class Hud {
  private readonly biomeEl: HTMLElement;
  private readonly regionEl: HTMLElement;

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
    help.textContent =
      "Click tile to move · Arrow keys: step 1 tile · Edge tile arrows: travel region · M: World Map";
    root.appendChild(help);

    const mapButton = document.createElement("button");
    mapButton.type = "button";
    mapButton.className = "hud-map-button";
    mapButton.textContent = "WORLD MAP [M]";
    mapButton.addEventListener("click", () => callbacks.onToggleMap());
    root.appendChild(mapButton);

    parent.appendChild(root);
  }

  updateRegion(region: WorldRegion, visitedCount: number, discoveredCount: number): void {
    const config = BIOME_CONFIG[region.biome];
    this.biomeEl.textContent = config.label;
    this.regionEl.textContent = `Region ${region.x}, ${region.y} · Visited ${visitedCount} · Discovered ${discoveredCount}`;
  }
}
