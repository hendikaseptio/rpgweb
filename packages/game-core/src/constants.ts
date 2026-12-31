/** Jumlah region per sisi dunia (konsep: 64 x 64 region). */
export const WORLD_SIZE = 64;

/**
 * Ukuran satu region dalam tile.
 * 48x48 dipilih agar lebar jalan di background grassland (2048 px, jalan ~84 px)
 * setara ~2 tile: 84 * 48 / 2048 = ~1.97 tile.
 */
export const REGION_WIDTH = 56;
export const REGION_HEIGHT = 56;

/** Resolusi logis satu tile dalam pixel dunia. */
export const TILE_SIZE = 36;
