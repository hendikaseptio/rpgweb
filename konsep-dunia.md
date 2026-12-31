PROJECT DARKLANDS

World Generation & Region Navigation Design

Document: World System Concept
Genre: Dark Fantasy Tactical RPG
Platform: Browser
Rendering: PixiJS
Programming: TypeScript
World Type: Procedural Grid-Based World
Navigation: Directional Region Transition
Combat: Turn-Based Tactical

1. Konsep Utama Dunia

Dunia Darklands terdiri dari kumpulan region yang tersusun dalam grid.

Setiap region merupakan satu wilayah yang mempunyai lingkungan, karakteristik, dan konten tersendiri.

Dunia tidak menggunakan seamless open world.

Sebaliknya, pemain menjelajahi dunia dengan berpindah dari satu region ke region berikutnya melalui tombol panah yang tersedia di tepi map.

Struktur dunia:

text

WORLD
│
├── WORLD MAP
│   ├── Region 0,0
│   ├── Region 0,1
│   ├── Region 0,2
│   └── ...
│
├── REGION SYSTEM
│   ├── Region Coordinates
│   ├── Region Connections
│   ├── Region Biome
│   └── Region State
│
├── LOCAL MAP
│   ├── Ground Tiles
│   ├── Terrain
│   ├── Vegetation
│   ├── Buildings
│   ├── Props
│   └── Entities
│
└── NAVIGATION SYSTEM
    ├── North
    ├── South
    ├── East
    └── West


2. World Map System

Ukuran dunia

Untuk rancangan awal, kita menggunakan:

64 × 64 Region = 4.096 Region.

Setiap region mempunyai koordinat unik.

Contoh:

text

              WORLD MAP

       X0    X1    X2    X3    X4
     ┌─────┬─────┬─────┬─────┬─────┐
 Y0  │ F   │ F   │ F   │ M   │ M   │
     ├─────┼─────┼─────┼─────┼─────┤
 Y1  │ F   │ R   │ F   │ M   │ M   │
     ├─────┼─────┼─────┼─────┼─────┤
 Y2  │ G   │ G   │ C   │ S   │ S   │
     ├─────┼─────┼─────┼─────┼─────┤
 Y3  │ G   │ G   │ F   │ S   │ S   │
     └─────┴─────┴─────┴─────┴─────┘


Keterangan:

Simbol | Biome
F | Forest
G | Grassland
M | Mountain
S | Swamp
R | Ruins
C | City

Ilustrasi di atas hanya sebagian kecil dari keseluruhan dunia.

Data region

Setiap region mempunyai identitas:

json

{
  "id": "region_10_12",
  "coordinates": {
    "x": 10,
    "y": 12
  },
  "biome": "forest",
  "subBiome": "dense_forest",
  "seed": 928173,
  "discovered": false,
  "connections": {
    "north": true,
    "south": true,
    "east": true,
    "west": false
  }
}


Seed digunakan untuk menghasilkan lingkungan yang konsisten.

3. Region System

Setiap satu World Tile merupakan satu region yang dapat dimasuki pemain.

Ukuran awal yang kita tetapkan:

Parameter | Nilai
Region width | 96 tiles
Region height | 96 tiles
Tile size | 32 × 32 px
Map width | 3.072 px
Map height | 3.072 px
Total tiles | 9.216

Artinya satu region mempunyai 9.216 posisi tile.

Ukuran ini merupakan konfigurasi awal yang bisa disesuaikan setelah pengujian gameplay.

Contoh region

text

              FOREST REGION

┌────────────────────────────────┐
│                                │
│  🌳       🌿         🌳        │
│                                │
│       🪨                       │
│                 🌳             │
│                                │
│             🏚️                 │
│                                │
│  🌿                  🌳        │
│                                │
│          🧍                    │
│                                │
└────────────────────────────────┘


Satu region dapat berisi berbagai objek.

Contohnya:

- Ground terrain.
- Pohon.
- Semak.
- Batu.
- Bangunan.
- Reruntuhan.
- Monster.
- NPC.
- Resource.
- Dungeon entrance.

4. Directional Region Navigation

Ini merupakan fitur utama navigasi dunia.

Setiap region mempunyai empat kemungkinan koneksi:

- North.
- South.
- East.
- West.

Tetapi tombol panah tidak selalu ditampilkan.

Panah hanya muncul jika region tujuan tersedia dan dapat dimasuki.

Contoh A: Empat koneksi tersedia

text

                  ▲
                  │
          ┌──────────────┐
          │              │
          │    FOREST    │
      ◀───│              │───▶
          │              │
          └──────────────┘
                  │
                  ▼


Contoh B: Hanya tiga koneksi

text

          ┌──────────────┐
          │              │
          │    FOREST    │
      ◀───│              │───▶
          │              │
          └──────────────┘
                  │
                  ▼


Tidak ada panah utara karena tidak tersedia koneksi ke region utara.

Contoh C: Hanya satu koneksi

text

          ┌──────────────┐
          │              │
          │   DUNGEON    │
          │              │
          └──────────────┘
                  │
                  ▼


Aturan navigasi

1. Panah berada di tengah sisi region.
2. Panah hanya muncul jika koneksi tersedia.
3. Panah dapat diklik.
4. Sistem memeriksa validitas region tujuan.
5. Kondisi region sebelumnya disimpan.
6. Region tujuan dimuat.
7. Pemain ditempatkan di sisi masuk yang sesuai.
8. Kamera menyesuaikan posisi.

Contohnya:

text

CURRENT REGION              NEXT REGION

┌────────────────┐          ┌────────────────┐
│                │          │                │
│           🧍   │    →     │ 🧍             │
│                │          │                │
└────────────────┘          └────────────────┘


Pemain keluar melalui timur dan masuk melalui barat.

Posisi vertikal pemain tetap dipertahankan sebisa mungkin, dengan penyesuaian jika titik masuk terhalang objek.

5. World Map Interface (Tombol M)

Pemain dapat menekan tombol M untuk membuka World Map.

World Map merupakan tampilan navigasi dan informasi dunia.

Contoh rancangan UI:

text

┌──────────────────────────────────────────┐
│                 WORLD MAP                │
├──────────────────────────────────────────┤
│                                          │
│  🌲 🌲 🌲 ⛰️ ⛰️ 🏔️                       │
│  🌲 🌲 🏚️ ⛰️ ⛰️ 🏔️                       │
│  🌾 🌾 🏰 🌲 🐊 🐊                       │
│  🌾 🌾 🌲 🌲 🐊 🐊                       │
│  🌾 🪦 🌲 🌲 🐊 🐊                       │
│                                          │
│                 📍                       │
│                                          │
├──────────────────────────────────────────┤
│ LEGEND                                   │
│                                          │
│ Forest | Grassland | Swamp | Mountain    │
│ City | Ruins | Graveyard                │
│                                          │
│ [M] Close Map                            │
└──────────────────────────────────────────┘


Informasi World Map

World Map dapat menampilkan:

Informasi | Keterangan
Player Position | Posisi pemain
Biome | Jenis wilayah
Discovered | Wilayah yang sudah ditemukan
Undiscovered | Wilayah yang belum ditemukan
City | Kota
Village | Desa
Ruins | Reruntuhan
Dungeon | Dungeon
Quest Location | Lokasi quest

Fog of War

Kita menggunakan tiga status eksplorasi:

1. Unknown: Wilayah belum ditemukan.
2. Discovered: Wilayah sudah ditemukan, tetapi belum tentu dikunjungi.
3. Visited: Pemain pernah memasuki wilayah tersebut.

World Map bukan alat teleportasi. Fungsinya untuk melihat dunia dan mengetahui posisi pemain.

6. Biome Generation System

Setiap region mempunyai biome yang menentukan komposisi lingkungannya.

Kita tidak ingin seluruh forest memiliki tampilan identik.

Karena itu, setiap biome memiliki sub-biome.

Biome | Sub-biome
Forest | Dense Forest
Forest | Open Forest
Forest | Ancient Forest
Forest | Dead Forest
Swamp | Deep Swamp
Swamp | Shallow Swamp
Grassland | Open Grassland
Grassland | Rocky Grassland
Mountain | Rocky Mountain
Mountain | Snowy Mountain

Contoh konfigurasi:

json

{
  "biome": "forest",
  "subBiome": "dense_forest",
  "environment": {
    "treeDensity": 0.75,
    "bushDensity": 0.45,
    "rockDensity": 0.20,
    "flowerDensity": 0.10
  }
}


Nilai density adalah parameter distribusi, bukan persentase luas yang harus ditempati secara mutlak.

Biome Composition

Setiap biome menentukan aset yang boleh digunakan.

Biome | Ground | Vegetation | Props
Forest | Grass, Dirt | Trees, Bushes | Rocks
Swamp | Mud, Water | Dead Trees, Reeds | Bones
Graveyard | Dirt, Grass | Dead Trees | Graves
Grassland | Grass, Dirt | Flowers, Bushes | Rocks
Ruins | Stone, Dirt | Dead Grass | Broken Walls
Mountain | Stone, Gravel | Sparse Trees | Boulders

7. Terrain & Asset Generation

Kita memisahkan ground dengan environment objects.

Ini wajib agar procedural generation bisa bekerja dengan fleksibel.

Asset structure

text

assets/
│
├── terrain/
│   ├── grass/
│   ├── dirt/
│   ├── mud/
│   ├── stone/
│   ├── gravel/
│   └── water/
│
├── vegetation/
│   ├── trees/
│   ├── bushes/
│   ├── grass/
│   ├── flowers/
│   └── dead_trees/
│
├── buildings/
│   ├── houses/
│   ├── ruins/
│   ├── castles/
│   └── towers/
│
├── props/
│   ├── rocks/
│   ├── fences/
│   ├── graves/
│   ├── barrels/
│   └── crates/
│
├── characters/
│   ├── player/
│   ├── monsters/
│   └── npcs/
│
└── effects/
    ├── weather/
    ├── magic/
    └── combat/


Ground Generation

Ground menggunakan tile 32 × 32 px.

Generator menyusun tile berdasarkan biome.

Misalnya:

text

G G G D G G G G
G G D D G G G G
G G G G G D G G
D G G G G G G G
G G G G D G G G


Keterangan:

- G = Grass.
- D = Dirt.

Environment Placement

Setelah ground selesai, generator menempatkan objek.

text

GROUND
   ↓
TREE PLACEMENT
   ↓
BUSH PLACEMENT
   ↓
ROCK PLACEMENT
   ↓
DECORATION
   ↓
BUILDING & POI


Penempatan harus memperhatikan collision, ruang gerak, dan area khusus.

8. Point of Interest (POI) System

POI adalah lokasi khusus yang memiliki fungsi gameplay.

Contohnya:

- Ancient Ruins.
- Abandoned Village.
- Graveyard.
- Dungeon.
- Bandit Camp.
- Merchant Camp.
- Ancient Shrine.

POI memiliki aturan penempatan sendiri.

Misalnya:

text

FOREST REGION

┌────────────────────────────────┐
│                                │
│ 🌳   🌳     🌳       🌳        │
│                                │
│       🌳                       │
│                                │
│          ┌────────────┐        │
│          │ ANCIENT    │        │
│          │ RUINS      │        │
│          └────────────┘        │
│                                │
│ 🌳          🌿        🌳       │
│                                │
└────────────────────────────────┘


POI harus dibuat terlebih dahulu sebelum dekorasi biasa ditempatkan.

Dengan demikian, pohon atau batu tidak akan menutupi lokasi penting.

Dynamic POI

Kita juga dapat memiliki lokasi yang berubah berdasarkan seed.

Contoh:

Seed A:

- Ruins berada di utara.

Seed B:

- Ruins berada di selatan.

Namun distribusi dan aturan koneksi wilayah tetap masuk akal.

9. Persistent Region System

Ini sangat penting untuk menjaga konsistensi dunia.

Setiap region harus menyimpan perubahan yang dilakukan pemain.

Contohnya:

Pemain memasuki Forest:

- Mengalahkan 5 monster.
- Membuka peti.
- Mengambil resource.
- Menghancurkan objek tertentu.

Kemudian pemain berpindah ke Swamp.

Ketika kembali ke Forest, kondisinya tetap tersimpan.

Region State

json

{
  "regionId": "region_10_12",
  "seed": 928173,
  "state": {
    "visited": true,
    "discovered": true,
    "lastVisited": 1780000000
  },
  "entities": {
    "deadMonsters": [
      "wolf_01",
      "wolf_02"
    ],
    "openedChests": [
      "chest_01"
    ]
  }
}


Kita menyimpan perubahan dunia, bukan harus menyimpan ulang seluruh gambar map.

Map dasar dapat dihasilkan ulang menggunakan seed yang sama.

10. Rendering & Performance

Karena game berjalan di browser, kita perlu mengontrol jumlah objek yang dirender.

Arsitektur rendering:

text

PIX IJS RENDERER
│
├── Ground Layer
│
├── Ground Decoration Layer
│
├── Entity Layer
│
├── Y-Sorting Layer
│   ├── Player
│   ├── Trees
│   ├── NPC
│   └── Monsters
│
├── Foreground Layer
│
├── Weather Layer
│
└── UI Layer


Prinsip performa:

- Hanya satu region gameplay yang aktif.
- Objek di luar viewport tidak perlu dirender.
- Texture atlas digunakan untuk mengurangi overhead rendering.
- Asset loading dilakukan secara terkontrol.
- Region state disimpan secara terpisah.
- World Map menggunakan representasi visual sederhana, bukan seluruh aset gameplay.

11. World Generator Architecture

Pembagian modul yang akan kita gunakan:

text

world-system/
│
├── world-map/
│   ├── WorldMapGenerator.ts
│   ├── WorldMapManager.ts
│   ├── WorldCoordinates.ts
│   └── FogOfWar.ts
│
├── region/
│   ├── RegionManager.ts
│   ├── RegionGenerator.ts
│   ├── RegionConnection.ts
│   ├── RegionTransition.ts
│   └── RegionPersistence.ts
│
├── biome/
│   ├── BiomeManager.ts
│   ├── BiomeConfiguration.ts
│   └── BiomeDistribution.ts
│
├── terrain/
│   ├── TerrainGenerator.ts
│   ├── TileSelector.ts
│   └── TerrainRules.ts
│
├── environment/
│   ├── VegetationGenerator.ts
│   ├── ObjectPlacement.ts
│   └── EnvironmentRules.ts
│
├── poi/
│   ├── POIGenerator.ts
│   ├── POIPlacement.ts
│   └── POIRegistry.ts
│
└── navigation/
    ├── DirectionalNavigation.ts
    └── NavigationUI.ts


Setiap modul mempunyai tanggung jawab sendiri.

Dengan struktur ini, kita bisa menambahkan biome baru tanpa mengubah sistem navigasi dunia.

12. Development Milestones

Gue menyarankan pengerjaan dalam beberapa tahap.

Milestone | Pekerjaan | Hasil
M1 | World Grid | Dunia 64 × 64
M2 | Region Coordinates | Setiap region memiliki identitas
M3 | Region Connections | Sistem koneksi empat arah
M4 | Directional Navigation | Tombol panah dinamis
M5 | Local Map | Map 96 × 96
M6 | Terrain Generator | Ground procedural
M7 | Environment Generator | Pohon, semak, batu
M8 | Biome System | Forest, swamp, grassland
M9 | POI Generator | Ruins, dungeon, graveyard
M10 | World Map UI | Tombol M
M11 | Fog of War | Sistem eksplorasi
M12 | Persistence | Dunia menyimpan perubahan

Jangan mengerjakan semuanya sekaligus. Kita harus memastikan setiap milestone berjalan sebelum masuk ke tahap berikutnya.

13. Keputusan Desain Final

Berikut spesifikasi yang menjadi acuan awal Project Darklands.

Komponen | Spesifikasi
World Dimension | 64 × 64 Region
Region Dimension | 96 × 96 Tiles
Tile Resolution | 32 × 32 px
Region Count | 4.096
Navigation | North, South, East, West
Navigation UI | Dynamic Directional Arrows
World Map Shortcut | M
Active Gameplay Region | 1
World Generation | Procedural Seed-Based
Biome | Multiple Biomes
Sub-biome | Multiple Variations
POI | Procedural Placement
World Persistence | Enabled
Exploration | Fog of War
Rendering | PixiJS
Language | TypeScript

Catatan teknis: 64 × 64 dan 96 × 96 adalah target desain awal, bukan batas permanen. Kita akan melakukan profiling dan pengujian sebelum mengunci ukuran produksi.

14. Gambaran Pengalaman Bermain

Bayangkan pemain memulai permainan di sebuah kota kecil.

Di sekeliling kota terdapat beberapa region:

- Sebelah utara: Forest.
- Sebelah timur: Swamp.
- Sebelah selatan: Grassland.
- Sebelah barat: Mountain.

Pemain memasuki Forest.

Di tepi map muncul panah berdasarkan koneksi region yang tersedia.

Pemain menjelajahi hutan dan menemukan reruntuhan kuno.

Setelah selesai, pemain kembali ke kota.

Beberapa waktu kemudian, pemain kembali ke Forest dan menemukan perubahan kondisi dunia sesuai sistem event dan persistence.

Kemudian pemain menekan M untuk melihat World Map dan menentukan wilayah berikutnya yang ingin dijelajahi.

Itulah pengalaman eksplorasi yang ingin kita bangun.

Rekomendasi tambahan: jangan jadikan semua 4.096 region harus berisi sesuatu

Gue ingin dunia memiliki ruang kosong dan wilayah liar.

Tidak semua region harus punya kota, dungeon, atau POI.

Sebagian region cukup berisi:

- Hutan.
- Padang rumput.
- Pegunungan.
- Sungai.
- Rawa.
- Jalan perdagangan.

Ini akan membuat kota dan dungeon terasa lebih istimewa.

Selain itu, world generator perlu menggunakan aturan kontinuitas biome supaya perpindahan Forest ke Mountain atau Grassland terasa alami, bukan seperti kumpulan kotak biome acak.

Dengan konsep ini, kita sudah punya fondasi desain World Generation Project Darklands yang bisa diterjemahkan menjadi implementasi TypeScript. Langkah berikutnya adalah membuat prototype World Map dan Region Navigation terlebih dahulu, sebelum membangun generator environment yang lebih kompleks.