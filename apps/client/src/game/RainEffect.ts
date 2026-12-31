export type WeatherMode = "clear" | "rain";

/**
 * Efek hujan sederhana pakai DOM + CSS (tanpa gambar).
 * Dipakai untuk testing suasana.
 */
export class RainEffect {
  readonly element: HTMLDivElement;
  private _mode: WeatherMode = "clear";

  constructor(parent: HTMLElement, dropCount = 90) {
    this.element = document.createElement("div");
    this.element.className = "rain-layer hidden";
    this.element.setAttribute("aria-hidden", "true");

    for (let i = 0; i < dropCount; i++) {
      const drop = document.createElement("div");
      drop.className = "rain-drop";
      const left = Math.random() * 100;
      const delay = Math.random() * 2;
      const duration = 0.7 + Math.random() * 0.8;
      const length = 10 + Math.random() * 18;
      const opacity = 0.18 + Math.random() * 0.35;
      drop.style.left = `${left}%`;
      drop.style.animationDelay = `${delay.toFixed(2)}s`;
      drop.style.animationDuration = `${duration.toFixed(2)}s`;
      drop.style.height = `${length.toFixed(0)}px`;
      drop.style.opacity = opacity.toFixed(2);
      this.element.appendChild(drop);
    }

    parent.appendChild(this.element);
  }

  get mode(): WeatherMode {
    return this._mode;
  }

  setMode(mode: WeatherMode): void {
    this._mode = mode;
    this.element.classList.toggle("hidden", mode !== "rain");
  }
}
