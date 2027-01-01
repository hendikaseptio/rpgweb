# Project Darklands

Browser-based Dark Fantasy RPG (inspirasi Stoneshard, tapi identitas, cerita, dan sistem sendiri).

## Status: Prototype Dunia Prosedural

Yang sudah berjalan:

- **Dunia procedural seed-based**: 64 x 64 region, tiap region 56 x 56 tile (36 px logis), biome Grassland, Forest, Swamp, Mountain, Graveyard, Ruins, dan City (kota utama di tengah dunia). Biome dipilih dari field noise halus supaya batas antar biome menyambung alami.
- **Isi region**: region tidak lagi men-generate tile path/dirt di dalam region. Data region hanya berisi hub di tengah (28,28) dan tile entrance di tengah tiap sisi yang terhubung; seluruh tile tetap bisa dijelajahi.
- **Background region**: ground memakai aset environment `assets/environment/grassland/` (7 gambar 2048 x 2048): `grassland.jpeg` (polos) dan 6 varian jalan 2 arah (`top-down`, `left-right`, `left-down`, `right-down`, `top-left`, `top-right`) — belum ada aset pertigaan/perempatan. Gambar direntangkan menutup region 2016 px (56 tile x 36 px) dengan tint biome. Region memilih background berdasarkan `roadLayout` di world map lewat `BACKGROUND_BY_LAYOUT` (`apps/client/src/game/tileTextures.ts`) tanpa flip/mirror: `none` -> polos, `north-south` -> `top-down`, `east-west` -> `left-right`, `north-west` -> `top-left`, `north-east` -> `top-right`, `south-west` -> `left-down`, `south-east` -> `right-down`.
- **Objek region (vegetasi & batu)**: `RegionObjectGenerator` menaruh pohon (oak / pine / birch, plus varian mati, log, dan akar), semak, berry, dan batu sesuai biome — Forest sengaja padat (90 pohon) sementara Mountain didominasi batu (28). Objek tidak boleh jatuh di atas jalan (dicek lewat ground mask). Render memakai sprite PNG per varian dari `assets/vegetation/trees/` dan `assets/vegetation/bushes/`, di-scale ke `VEGETATION_SIZE_TILES` dengan rasio yang selalu sama seperti aslinya supaya tidak ada sprite ketarik, di-Y-sort berdasarkan kaki objek, sementara collision tetap per tile anchor (visual boleh lebih besar dari 1 tile). Tiap objek punya bayangan komik hitam bertepi piksel yang arah/panjang/opasitasnya mengikuti waktu matahari (`updateSunlight`), dan kanopi menipiskan diri (alpha 0.35) saat pemain berdiri di belakangnya.
- **Jalan ditentukan di world map**: `packages/world-generator/src/RoadNetwork.ts` menghasilkan jaringan jalan world map berupa loop-loop sederhana (tiap region di jalan punya tepat 0 atau 2 sisi jalan, cocok dengan aset yang tersedia). Loop utama selalu melewati region start (32,32) dan ada 14 loop tambahan deterministik. Karena memakai bitmask 4 arah dengan simetri antar tetangga, tidak ada mismatch sisi jalan di border; jalan region yang bersebelahan menyambung. Koneksi travel tetap tersedia di semua sisi dalam batas dunia (jalan boleh tidak dilewati saat berpindah region).
- **Navigasi region**: panah navigasi ditempatkan di atas tile-tile tepi region (satu panah per tile tepi, hanya pada sisi yang punya koneksi — region 56 x 56 tile berarti 56 panah di tiap sisi yang terhubung). Klik tile tepi yang berpanah untuk pindah region; tombol arrow saat berada di tile paling tepi juga bisa. Entrance berada di tengah sisi yang terhubung (sejajar dengan jalan di background); pemain spawn satu tile ke dalam dari entrance.
- **World Map (tombol M)**: modal full-screen dengan tombol × untuk menutup. Tiap region punya thumbnail mini (16 x 16 px) yang menggambar ground berwarna biome + garis jalan dari `region.roadLayout` (tanpa data tile region), sehingga jalan di thumbnail juga menyambung antar region. Peta dibuka dengan zoom awal 400% terpusat pada posisi pemain, bisa di-zoom in/out (mouse wheel atau tombol + / −), di-pan dengan drag saat ter-zoom, dan tombol Center untuk fokus kembali ke pemain. Fog of war: hanya region yang pernah dilalui pemain yang tampil; region lain (termasuk tetangga yang belum dikunjungi) tetap hitam/Unknown. Hover untuk info region, plus marker posisi pemain. World Map bukan teleport.
- **Karakter sederhana**: klik tile untuk berjalan dengan A* 8 arah (termasuk diagonal, tidak selalu menyiku, dengan jarak octile supaya jalur efisien), tombol arrow untuk langkah satu tile, kamera mengikuti pemain. Saat hover tile, muncul titik-titik preview jalur yang akan dilalui pemain (penanda lebih besar di tile tujuan); di atas tile panah tepi preview disembunyikan karena klik = pindah region.
- **Asset**: background region dari `assets/environment/grassland/` (7 JPEG 2048 x 2048: polos + 6 varian jalan 2 arah); vegetasi & batu dari PNG per varian di `assets/vegetation/trees/` (oak, pines, brich) dan `assets/vegetation/bushes/`. Aset lama `assets/vegetation/grass/` dan tile hasil pipeline di `assets/tiles/` tidak dipakai untuk render region.

Belum termasuk: POI, combat, inventory, persistence, multiplayer.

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

## Asset pipeline (warisan)

```bash
python3 tools/asset-pipeline/extract_terrain_tiles.py
```

Sumber: `assets/vegetation/grass/grass.png` -> output `assets/tiles/{grass,dirt,path}/*.png` (64 x 64).
**Catatan**: sheet sumber itu sudah tidak ada di repo dan output `assets/tiles/` tidak dipakai renderer saat ini, jadi script ini hanya arsip cara kerja pipeline lama.
Vite menyajikan folder `assets/` repo sebagai public dir (`/environment/grassland/...`, `/vegetation/...`).

## Struktur

```
apps/
  client/                 Vite + TypeScript + PixiJS
    src/
      game/               Game.ts, Player.ts, RegionRenderer.ts, RegionObjectsRenderer.ts, EdgeArrows.ts,
                          PathPreview.ts, DayNightCycle.ts, RainEffect.ts, CloudLayer.ts,
                          tileTextures.ts, vegetationTextures.ts, groundMask.ts, pixelShapes.ts, config.ts
      ui/                 Hud.ts, WorldMapUI.ts
  server/                 placeholder (Fastify nanti)
packages/
  game-core/              tipe + konstanta dunia (64x64 region, 56x56 tile, 36 px)
  world-generator/        rng, biome, WorldMapGenerator, RoadNetwork, RegionGenerator, RegionObjectGenerator,
                          VegetationConfiguration, RegionThumbnail, ground mask, pathfinding (A*)
  renderer/ animation/ collision/ asset-manager/ entities/ gameplay/   (masih kosong)
tools/
  asset-pipeline/         extract_terrain_tiles.py (warisan)
  world-editor/           placeholder
assets/
  environment/grassland/  7 background region (polos + 6 varian jalan 2 arah, 2048 x 2048)
  vegetation/trees/       sprite pohon per varian (oak/, pines/, brich/)
  vegetation/bushes/      sprite semak & berry
  vegetation/grass/       aset lama (tidak dipakai render region)
  tiles/                  grass/, dirt/, path/ (hasil pipeline, tidak dipakai render region)
  characters/ props/ items/ effects/ buildings/   aset lain (belum dipakai render region)
docs/
```

Semua sistem gameplay dipisah dari rendering: `@darklands/world-generator` tidak tahu apa-apa soal PixiJS.

## Dokumen konsep

- `konsep-game.md` - konsep game utama
- `Konsep Combat System.md` - sistem combat turn-based tactical
- `konsep-dunia.md` - world generation & region navigation
