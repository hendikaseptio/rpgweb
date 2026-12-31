/** Jumlah region per sisi dunia (konsep: 64 x 64 region). */
export const WORLD_SIZE = 64;

/**
 * Ukuran satu region dalam tile (prototype: 21 x 21 tile).
 * Region kecil dipilih agar background 1024 px tampil tajam (1024 -> 672 px logical),
 * dan jumlah ganjil membuat hub (10,10) tepat di tengah gambar background.
 */
export const REGION_WIDTH = 21;
export const REGION_HEIGHT = 21;

/** Resolusi logis satu tile dalam pixel dunia (konsep: 32 x 32 px). */
export const TILE_SIZE = 32;
