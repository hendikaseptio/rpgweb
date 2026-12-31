import { ColorMatrixFilter } from "pixi.js";

export type TimeMode = "auto" | "morning" | "day" | "evening" | "night";

interface LightingKeyframe {
  /** Posisi waktu dalam siklus (0..1). */
  t: number;
  /** Kecerahan dasar (1 = normal). */
  brightness: number;
  /** Pengali kanal RGB untuk tint suasana (1 = normal). */
  r: number;
  g: number;
  b: number;
  /** Saturasi (1 = normal, 0 = abu-abu). */
  saturation: number;
}

const MODE_TIME: Record<Exclude<TimeMode, "auto">, number> = {
  morning: 0.3,
  day: 0.5,
  evening: 0.78,
  night: 0.05,
};

/**
 * Siklus siang-malam berbasis filter ColorMatrix.
 * Fase: malam (dingin/biru), senja-pagi (oranye), siang (terang).
 */
export class DayNightCycle {
  readonly filter = new ColorMatrixFilter();

  /** Durasi satu siklus penuh (detik). */
  readonly cycleDurationSeconds: number;

  /** Waktu berjalan dalam siklus (detik). */
  private elapsed: number;

  private _mode: TimeMode = "auto";

  /**
   * Keyframe warna sepanjang hari.
   * 0.00 tengah malam -> 0.25 fajar -> 0.50 siang -> 0.75 senja -> 1.00 tengah malam
   */
  private readonly keyframes: LightingKeyframe[] = [
    { t: 0.0, brightness: 0.42, r: 0.55, g: 0.68, b: 1.0, saturation: 0.45 }, // tengah malam (dingin)
    { t: 0.18, brightness: 0.45, r: 0.58, g: 0.7, b: 1.0, saturation: 0.5 }, // larut malam
    { t: 0.25, brightness: 0.72, r: 1.0, g: 0.72, b: 0.55, saturation: 0.85 }, // fajar/senja pagi (oranye)
    { t: 0.35, brightness: 0.95, r: 1.0, g: 0.95, b: 0.88, saturation: 1.0 }, // pagi
    { t: 0.5, brightness: 1.08, r: 1.0, g: 1.0, b: 0.96, saturation: 1.05 }, // siang terang
    { t: 0.68, brightness: 0.98, r: 1.0, g: 0.96, b: 0.88, saturation: 1.0 }, // sore
    { t: 0.78, brightness: 0.78, r: 1.0, g: 0.62, b: 0.42, saturation: 0.9 }, // senja (oranye)
    { t: 0.88, brightness: 0.52, r: 0.7, g: 0.72, b: 0.95, saturation: 0.6 }, // senja -> malam
    { t: 1.0, brightness: 0.42, r: 0.55, g: 0.68, b: 1.0, saturation: 0.45 }, // tengah malam
  ];

  constructor(cycleDurationSeconds = 240, startAt = 0.35) {
    this.cycleDurationSeconds = cycleDurationSeconds;
    // startAt 0.35 = pagi menjelang siang, supaya awal main tidak gelap.
    this.elapsed = startAt * cycleDurationSeconds;
    this.apply();
  }

  get mode(): TimeMode {
    return this._mode;
  }

  setMode(mode: TimeMode): void {
    this._mode = mode;
    if (mode !== "auto") {
      this.elapsed = MODE_TIME[mode] * this.cycleDurationSeconds;
    }
    this.apply();
  }

  /** Progress waktu 0..1 dalam satu siklus. */
  get progress(): number {
    return (this.elapsed % this.cycleDurationSeconds) / this.cycleDurationSeconds;
  }

  get elapsedSeconds(): number {
    return this.elapsed;
  }

  /** Nama fase sederhana untuk debug/HUD. */
  get phase(): "night" | "dawn" | "day" | "dusk" {
    const t = this.progress;
    if (t < 0.2 || t >= 0.88) return "night";
    if (t < 0.35) return "dawn";
    if (t < 0.72) return "day";
    return "dusk";
  }

  update(dt: number): void {
    if (this._mode === "auto") {
      this.elapsed += dt;
    }
    this.apply();
  }

  private apply(): void {
    const t = this.progress;
    const k = this.sample(t);
    this.setMatrix(k.brightness, k.r, k.g, k.b, k.saturation);
  }

  private sample(t: number): Omit<LightingKeyframe, "t"> {
    for (let i = 0; i < this.keyframes.length - 1; i++) {
      const a = this.keyframes[i];
      const b = this.keyframes[i + 1];
      if (t >= a.t && t <= b.t) {
        const span = b.t - a.t || 1;
        const p = (t - a.t) / span;
        // Smoothstep agar transisi lebih alami.
        const e = p * p * (3 - 2 * p);
        return {
          brightness: lerp(a.brightness, b.brightness, e),
          r: lerp(a.r, b.r, e),
          g: lerp(a.g, b.g, e),
          b: lerp(a.b, b.b, e),
          saturation: lerp(a.saturation, b.saturation, e),
        };
      }
    }
    const last = this.keyframes[this.keyframes.length - 1];
    return { brightness: last.brightness, r: last.r, g: last.g, b: last.b, saturation: last.saturation };
  }

  /**
   * Set matriks warna: saturasi + tint RGB + brightness.
   * Matriks ditulis langsung (bukan multiply bertumpuk) agar stabil tiap frame.
   */
  private setMatrix(brightness: number, r: number, g: number, b: number, saturation: number): void {
    // Matriks saturasi (luma Rec. 709).
    const rw = 0.2126;
    const gw = 0.7152;
    const bw = 0.0722;
    const sr = (1 - saturation) * rw;
    const sg = (1 - saturation) * gw;
    const sb = (1 - saturation) * bw;

    const m = this.filter.matrix;
    // Row R
    m[0] = (sr + saturation) * r * brightness;
    m[1] = sg * r * brightness;
    m[2] = sb * r * brightness;
    m[3] = 0;
    m[4] = 0;
    // Row G
    m[5] = sr * g * brightness;
    m[6] = (sg + saturation) * g * brightness;
    m[7] = sb * g * brightness;
    m[8] = 0;
    m[9] = 0;
    // Row B
    m[10] = sr * b * brightness;
    m[11] = sg * b * brightness;
    m[12] = (sb + saturation) * b * brightness;
    m[13] = 0;
    m[14] = 0;
    // Row A
    m[15] = 0;
    m[16] = 0;
    m[17] = 0;
    m[18] = 1;
    m[19] = 0;
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
