# Project Darklands

Browser-based Dark Fantasy RPG (inspirasi Stoneshard, tapi identitas, cerita, dan sistem sendiri).

## Status: Prototype Dunia Prosedural

Yang sudah berjalan:

- **Dunia procedural seed-based**: 64 x 64 region, tiap region 96 x 96 tile (32 px logis), biome Grassland, Forest, Swamp, Mountain, Graveyard, Ruins, dan City (kota utama di tengah dunia). Biome dipilih dari field noise halus supaya batas antar biome menyambung alami.
- **Isi region**: jalan (path) dari tiap koneksi region menuju hub di tengah region (A* dengan noise cost), tanah (dirt) dari noise + area sekitar jalan + clearing hub, sisanya rumput (grass).
- **Background region**: ground memakai gambar **3072 x 3072 px** (`assets/vegetation/grass/grass-3072.jpeg`) yang di-fit 1:1 ke region 96 x 96 tile (3072 x 3072 px logis) dengan tint biome — tidak di-upscale, jadi tajam. Khusus region uji coba `region_32_32` (region start pemain) dipakai `grass-path-vertical-3072.jpeg`; jalan vertikal di tengah gambar jatuh di hub (48,48). Aset 3072 dibuat dari sumber 1024 px (`grass.jpeg` / `grass-path-vertical.jpeg`) yang di-upscale lalu ditambah detail native 3072 (helaian rumput, butiran tanah, bunga) lewat `tools/asset-pipeline/generate_region_background.py`. Tile rumput & tanah transparan (tidak dirender) sehingga background yang terlihat; hanya tile jalan (path) yang digambar di atasnya.
- **Jalan menyambung antar region**: posisi lintasan jalan di border dihitung dari hash border yang sama untuk kedua region, jadi jalan keluar satu region menyambung dengan jalan masuk region sebelahnya.
- **Navigasi region**: panah navigasi ditempatkan di atas tile-tile tepi region (satu panah per tile tepi, hanya pada sisi yang punya koneksi — region 96 x 96 tile berarti 96 panah di tiap sisi yang terhubung). Klik tile tepi yang berpanah untuk pindah region; tombol arrow saat berada di tile paling tepi juga bisa. Pemain spawn di entrance seberang, satu tile ke dalam.
- **World Map (tombol M)**: modal full-screen dengan tombol × untuk menutup. Tiap region punya thumbnail mini (16 x 16 px, dirender dari data tile region: rumput/tanah/jalan + tint biome). Peta dibuka dengan zoom awal 400% terpusat pada posisi pemain, bisa di-zoom in/out (mouse wheel atau tombol + / −), di-pan dengan drag saat ter-zoom, dan tombol Center untuk fokus kembali ke pemain. Fog of war: hanya region yang pernah dilalui pemain yang tampil; region lain (termasuk tetangga yang belum dikunjungi) tetap hitam/Unknown. Hover untuk info region, plus marker posisi pemain. World Map bukan teleport.
- **Karakter sederhana**: klik tile untuk berjalan dengan A* 8 arah (termasuk diagonal, tidak selalu menyiku, dengan jarak octile supaya jalur efisien), tombol arrow untuk langkah satu tile, kamera mengikuti pemain. Saat hover tile, muncul titik-titik preview jalur yang akan dilalui pemain (penanda lebih besar di tile tujuan); di atas tile panah tepi preview disembunyikan karena klik = pindah region.
- **Asset**: background region dari `assets/vegetation/grass/` (`grass.jpeg`, `grass-path-vertical.jpeg`, `stepee.jpeg`); tile ground awalnya diambil lewat asset pipeline (`tools/asset-pipeline/extract_terrain_tiles.py`) menjadi `assets/tiles/` (sekarang dipakai untuk tile path).

Belum termasuk: vegetation obstacle (pohon/semak), POI, combat, inventory, persistence, multiplayer.

## Kontrol

| Input | Aksi |
| --- | --- |
| Hover tile | Preview titik-titik jalur yang akan dilalui |
| Klik tile | Berjalan ke tile tujuan |
| Arrow keys | Langkah 1 tile (di tepi region dengan koneksi = masuk region sebelah) |
| M / tombol WORLD MAP | Buka / tutup World Map |
| Esc / tombol × di World Map | Tutup World Map |
| Klik tile tepi yang ada panahnya | Pindah region |
| World Map: wheel / tombol + − / Center | Zoom in, zoom out, fokus ke pemain |
| World Map: drag | Pan peta saat ter-zoom |

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build client ke apps/client/dist
```

## Asset pipeline

```bash
python3 tools/asset-pipeline/extract_terrain_tiles.py
```

Sumber: `assets/vegetation/grass/grass.png` -> output `assets/tiles/{grass,dirt,path}/*.png` (64 x 64).
Vite menyajikan folder `assets/` repo sebagai public dir (`/tiles/...`).

Background region 3072 x 3072:

```bash
python3 tools/asset-pipeline/generate_region_background.py \
  assets/vegetation/grass/grass.jpeg \
  assets/vegetation/grass/grass-3072.jpeg
python3 tools/asset-pipeline/generate_region_background.py \
  assets/vegetation/grass/grass-path-vertical.jpeg \
  assets/vegetation/grass/grass-path-vertical-3072.jpeg
```

Butuh Python dengan `Pillow` dan `numpy`. Sumber 1024 px tetap disimpan; output 3072 px dipakai game.

## Struktur

```
apps/
  client/                 Vite + TypeScript + PixiJS
    src/
      game/               Game.ts, Player.ts, RegionRenderer.ts, EdgeArrows.ts, PathPreview.ts, config.ts, tileTextures.ts
      ui/                 Hud.ts, WorldMapUI.ts
  server/                 placeholder (Fastify nanti)
packages/
  game-core/              tipe + konstanta dunia (64x64 region, 96x96 tile, 32 px)
  world-generator/        rng, biome, WorldMapGenerator, RegionGenerator, RegionThumbnail, pathfinding (A*)
  renderer/ animation/ collision/ asset-manager/ entities/ gameplay/   (masih kosong)
tools/
  asset-pipeline/         extract_terrain_tiles.py
  world-editor/           placeholder
assets/
  vegetation/grass/       grass.jpeg, grass-path-vertical.jpeg, stepee.jpeg (sumber 1024)
                          grass-3072.jpeg, grass-path-vertical-3072.jpeg (background region 3072)
  tiles/                  grass/, dirt/, path/ (hasil pipeline)
docs/
```

Semua sistem gameplay dipisah dari rendering: `@darklands/world-generator` tidak tahu apa-apa soal PixiJS.

## Dokumen konsep

- `konsep-game.md` - konsep game utama
- `Konsep Combat System.md` - sistem combat turn-based tactical
- `konsep-dunia.md` - world generation & region navigation
