/** Seed dunia tetap supaya dunia konsisten setiap kali dimuat (persistence menyusul). */
export const WORLD_SEED = 39297;

/** Region awal pemain: kota utama di tengah dunia (32, 32). */
export const START_REGION = { x: 32, y: 32 };

export type RegionBackgroundKey = "grass" | "grassVerticalPath";

/**
 * Override background per region. Region start (32, 32) memakai gambar
 * grass-path-vertical (jalan vertikal di tengah = hub tile 48,48) untuk uji coba
 * apakah jalan di background sudah pas dengan hub/jalan region.
 * Kedua background memakai aset 3072 x 3072 px (grass-3072.jpeg dan
 * grass-path-vertical-3072.jpeg) yang di-fit 1:1 ke region 96 x 96 tile.
 */
export const REGION_BACKGROUND_OVERRIDES: Record<string, RegionBackgroundKey> = {
  region_32_32: "grassVerticalPath",
};

/** Zoom kamera: tile 32 px logis dirender 64 px di layar (tekstur 64 px = 1:1). */
export const CAMERA_ZOOM = 2;

/** Kecepatan gerak pemain dalam tile per detik. */
export const PLAYER_SPEED_TILES_PER_SECOND = 5.5;

/** Kehalusan kamera mengikuti pemain. */
export const CAMERA_LERP = 10;
