/** Jumlah region per sisi dunia (konsep: 64 x 64 region). */
export const WORLD_SIZE = 64;

/**
 * Ukuran satu region dalam tile.
 * 56x56 dipilih agar lebar jalan di background grassland (2048 px, jalan ~84 px)
 * tetap sekitar 2 tile saat direntangkan ke lebar region (84 * 56 / 2048 = ~2.3 tile).
 */
export const REGION_WIDTH = 56;
export const REGION_HEIGHT = 56;

/** Resolusi logis satu tile dalam pixel dunia. */
export const TILE_SIZE = 36;
