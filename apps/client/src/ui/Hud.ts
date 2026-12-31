import type { WorldRegion } from "@darklands/game-core";
import { BIOME_CONFIG } from "@darklands/world-generator";
import type { TimeMode } from "../game/DayNightCycle";
import type { WeatherMode } from "../game/RainEffect";

export interface HudCallbacks {
  onToggleMap(): void;
  onTimeChange(mode: TimeMode): void;
  onWeatherChange(mode: WeatherMode): void;
}

interface HudOptions {
  timeMode: TimeMode;
  weatherMode: WeatherMode;
}

/** HUD: badge region, bantuan kontrol, tombol World Map, dan panel setting testing. */
export class Hud {
  private readonly biomeEl: HTMLElement;
  private readonly regionEl: HTMLElement;
  private readonly panelEl: HTMLElement;
  private readonly timeButtons = new Map<TimeMode, HTMLButtonElement>();
  private readonly weatherButtons = new Map<WeatherMode, HTMLButtonElement>();

  constructor(parent: HTMLElement, callbacks: HudCallbacks, options: HudOptions) {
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

    // Tombol setting (testing): cuaca & waktu.
    const settingsButton = document.createElement("button");
    settingsButton.type = "button";
    settingsButton.className = "hud-settings-button";
    settingsButton.title = "Settings";
    settingsButton.setAttribute("aria-label", "Settings");
    settingsButton.textContent = "⚙";
    settingsButton.addEventListener("click", () => {
      this.panelEl.classList.toggle("hidden");
    });
    root.appendChild(settingsButton);

    this.panelEl = document.createElement("div");
    this.panelEl.className = "hud-settings-panel hidden";
    this.panelEl.appendChild(this.makeTitle("Time"));
    this.panelEl.appendChild(
      this.makeChoiceRow<TimeMode>(
        [
          ["auto", "Auto"],
          ["morning", "Pagi"],
          ["day", "Siang"],
          ["evening", "Sore"],
          ["night", "Malam"],
        ],
        options.timeMode,
        this.timeButtons,
        (mode) => {
          this.setActive(this.timeButtons, mode);
          callbacks.onTimeChange(mode);
        },
      ),
    );
    this.panelEl.appendChild(this.makeTitle("Weather"));
    this.panelEl.appendChild(
      this.makeChoiceRow<WeatherMode>(
        [
          ["clear", "Cerah"],
          ["rain", "Hujan"],
        ],
        options.weatherMode,
        this.weatherButtons,
        (mode) => {
          this.setActive(this.weatherButtons, mode);
          callbacks.onWeatherChange(mode);
        },
      ),
    );
    root.appendChild(this.panelEl);

    parent.appendChild(root);
  }

  updateRegion(region: WorldRegion, visitedCount: number): void {
    const config = BIOME_CONFIG[region.biome];
    // Hutan pinus & hutan biasa punya label berbeda biar jelas saat testing.
    this.biomeEl.textContent = region.biome === "forest"
      ? (region.forestVariant === "pine" ? "Pine Forest" : "Forest")
      : config.label;
    this.regionEl.textContent = `Region ${region.x}, ${region.y} · Visited ${visitedCount}`;
  }

  private makeTitle(text: string): HTMLDivElement {
    const el = document.createElement("div");
    el.className = "hud-settings-title";
    el.textContent = text;
    return el;
  }

  private makeChoiceRow<T extends string>(
    items: Array<[T, string]>,
    active: T,
    map: Map<T, HTMLButtonElement>,
    onSelect: (value: T) => void,
  ): HTMLDivElement {
    const row = document.createElement("div");
    row.className = "hud-settings-row";
    for (const [value, label] of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hud-settings-choice";
      btn.textContent = label;
      btn.addEventListener("click", () => onSelect(value));
      map.set(value, btn);
      row.appendChild(btn);
    }
    this.setActive(map, active);
    return row;
  }

  private setActive<T extends string>(map: Map<T, HTMLButtonElement>, active: T): void {
    for (const [value, btn] of map) {
      btn.classList.toggle("active", value === active);
    }
  }
}
