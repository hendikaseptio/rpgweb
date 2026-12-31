import type { Graphics } from "pixi.js";

/**
 * Tambah elips BERTINGKAT piksel (tepi staircase ala pixel art) ke path
 * Graphics. Dipakai bayangan komik & awan. Tambahkan beberapa blob lalu
 * panggil g.fill() SATU kali supaya overlap tidak menggandakan opasitas.
 *
 * @param px ukuran blok piksel (makin besar makin chunky)
 */
export function addSteppedEllipse(
  g: Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  px: number,
): void {
  const rows = Math.max(1, Math.round((ry * 2) / px));
  const top = -Math.round(rows / 2) * px;
  for (let i = 0; i < rows; i++) {
    const y = top + i * px;
    const t = (y + px / 2) / ry; // -1 .. 1
    const w = rx * Math.sqrt(Math.max(0, 1 - t * t));
    // Snap lebar ke kelipatan piksel → tepi lurus ala pixel art.
    const hw = Math.max(px / 2, Math.round(w / px) * px);
    g.rect(cx - hw, cy + y, hw * 2, px);
  }
}
