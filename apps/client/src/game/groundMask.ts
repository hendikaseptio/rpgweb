import { REGION_HEIGHT, REGION_WIDTH } from "@darklands/game-core";
import { GRASSLAND_URLS, type GrasslandBackgroundKey } from "./tileTextures";

/**
 * Mask ground per tile untuk satu background: 1 = dominan tanah (coklat,
 * berpotensi jalan), 0 = dominan rumput (hijau). Index = y * REGION_WIDTH + x.
 */
export type GroundMask = Uint8Array;

export type GroundMasks = Record<GrasslandBackgroundKey, GroundMask>;

/** Resolusi sampling per gambar (lebar = tinggi). Cukup untuk ~9 px per tile. */
const SAMPLE_RESOLUTION = 512;

/** Jumlah sampel per sisi tile untuk menentukan dominasi (5 x 5 = 25 titik). */
const SAMPLES_PER_AXIS = 5;

/**
 * Bangun ground mask untuk semua background grassland dengan mengambil
 * rata-rata warna dominan tiap tile: pixel bernilai coklat (r > g) dihitung
 * tanah, selain itu rumput.
 */
export async function buildGroundMasks(): Promise<GroundMasks> {
  const masks = {} as GroundMasks;
  for (const [key, url] of Object.entries(GRASSLAND_URLS) as Array<[GrasslandBackgroundKey, string]>) {
    masks[key] = await classifyGround(await loadImage(url));
  }
  return masks;
}

function classifyGround(image: HTMLImageElement): GroundMask {
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_RESOLUTION;
  canvas.height = SAMPLE_RESOLUTION;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context tidak tersedia.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, SAMPLE_RESOLUTION, SAMPLE_RESOLUTION);
  const { data } = ctx.getImageData(0, 0, SAMPLE_RESOLUTION, SAMPLE_RESOLUTION);

  const mask = new Uint8Array(REGION_WIDTH * REGION_HEIGHT);
  const cellW = SAMPLE_RESOLUTION / REGION_WIDTH;
  const cellH = SAMPLE_RESOLUTION / REGION_HEIGHT;

  for (let ty = 0; ty < REGION_HEIGHT; ty++) {
    for (let tx = 0; tx < REGION_WIDTH; tx++) {
      let dirt = 0;
      let grass = 0;
      for (let sy = 0; sy < SAMPLES_PER_AXIS; sy++) {
        for (let sx = 0; sx < SAMPLES_PER_AXIS; sx++) {
          const px = Math.min(
            SAMPLE_RESOLUTION - 1,
            Math.floor((tx + (sx + 0.5) / SAMPLES_PER_AXIS) * cellW),
          );
          const py = Math.min(
            SAMPLE_RESOLUTION - 1,
            Math.floor((ty + (sy + 0.5) / SAMPLES_PER_AXIS) * cellH),
          );
          const offset = (py * SAMPLE_RESOLUTION + px) * 4;
          // Tanah/jalan = coklat (merah dominan), rumput = hijau (hijau dominan).
          if (data[offset] > data[offset + 1]) dirt++;
          else grass++;
        }
      }
      mask[ty * REGION_WIDTH + tx] = dirt > grass ? 1 : 0;
    }
  }
  return mask;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Gagal memuat gambar: ${url}`));
    image.src = url;
  });
}
