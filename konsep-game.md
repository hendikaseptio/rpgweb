Siap bre. Gue mau kita bikin ini sebagai proyek serius: Browser-based Dark Fantasy RPG yang terinspirasi dari Stoneshard, tetapi dengan dunia, identitas visual, cerita, dan sistem gameplay buatan kita sendiri.

Gue akan susun konsepnya seperti dokumen awal pengembangan game (Game Design Document + Technical Architecture). Jadi nantinya bisa menjadi acuan buat OpenCode, GitHub Copilot, atau Antigravity.

GAME CONCEPT — PROJECT DARKLANDS

Working title.

1. Game Overview

Komponen | Konsep
Genre | Dark Fantasy RPG
Perspective | 2D Isometric / Top-down 3/4
Art Style | Detailed Pixel Art
Platform | Web Browser
Technology | TypeScript + PixiJS
Game Mode | Single-player terlebih dahulu
Future Development | Online Multiplayer / MMORPG
World | Procedural + Persistent
Combat | Tactical RPG
Exploration | Open World

Inspirasi utama

Stoneshard

Kita mengambil inspirasi dari:

- Perspektif visual.
- Atmosfer dark fantasy.
- Eksplorasi dunia.
- Detail environment.
- Sistem inventory.
- Pertarungan taktis.
- Dunia yang penuh bahaya.

Namun kita tidak menyalin aset, karakter, cerita, map, atau identitas Stoneshard.

2. Core Gameplay

Ada lima aktivitas utama pemain.

A. Exploration

Pemain menjelajahi dunia yang terdiri dari berbagai biome.

Contohnya:

Biome | Environment
Grassland | Padang rumput, jalan tanah
Forest | Hutan lebat, pohon mati
Swamp | Air berlumpur, pepohonan mati
Graveyard | Kuburan, makam kuno
Ruins | Bangunan hancur
Mountain | Tebing, bebatuan

Setiap biome memiliki:

- Vegetasi berbeda.
- Terrain berbeda.
- Monster berbeda.
- Resource berbeda.
- Loot berbeda.
- Cuaca dan atmosfer berbeda.

B. Combat

Sistem pertarungan menggunakan pendekatan tactical RPG.

Jenis senjata:

- Sword.
- Axe.
- Spear.
- Dagger.
- Bow.
- Staff.

Setiap senjata memiliki karakteristik dan animasi berbeda.

Sistem combat meliputi:

- Basic attack.
- Heavy attack.
- Blocking.
- Dodging.
- Skill.
- Status effect.
- Critical damage.

C. Survival

Pemain perlu memperhatikan:

- Health.
- Stamina.
- Hunger.
- Thirst.
- Temperature.
- Injury.

Misalnya, ketika memasuki swamp, pemain berisiko terkena penyakit atau efek lingkungan tertentu.

D. Looting & Equipment

Equipment mempunyai slot:

text

CHARACTER EQUIPMENT

       [Helmet]
          |
[Weapon] [Armor] [Shield]
          |
       [Gloves]
          |
       [Boots]

Additional:
- Ring
- Amulet
- Backpack


Item memiliki rarity, atribut, durability, dan kemungkinan efek khusus.

E. Quest & Progression

Pemain bisa:

- Menerima quest NPC.
- Menjelajahi dungeon.
- Mengalahkan boss.
- Mengumpulkan resource.
- Membuat equipment.
- Membuka skill baru.

3. World Generation System

Ini salah satu sistem paling penting dalam proyek kita.

Gue ingin dunia menggunakan kombinasi tiga pendekatan.

A. Base World

Dunia utama yang mempunyai struktur tetap.

Misalnya:

- Kota utama.
- Jalan perdagangan.
- Wilayah perbatasan.
- Area aman.
- Wilayah berbahaya.

B. Procedural Locations

Lokasi yang bisa memiliki posisi berbeda berdasarkan seed.

Contoh:

text

WORLD GENERATOR

Seed: 123456

Capital City
    |
    ├── Forest
    |     ├── Ancient Ruins
    |     └── Bandit Camp
    |
    ├── Swamp
    |     └── Abandoned Village
    |
    └── Mountain
          └── Ancient Dungeon


Seed lain bisa menghasilkan lokasi yang berbeda.

C. Dynamic World Events

Event yang muncul selama permainan.

Contoh:

- Ancient Ruins Discovery.
- Monster Invasion.
- Merchant Caravan.
- Bandit Ambush.
- Treasure Hunt.
- World Boss.

Untuk pengembangan MMORPG, event ini nantinya dikelola server agar semua pemain mengalami dunia yang sama.

4. AI Asset Studio

Ini bagian yang akan menghemat banyak pekerjaan visual.

Kita tidak ingin mencari gambar satu per satu selamanya.

Kita akan membangun sistem asset management yang bisa bekerja bersama AI image generator.

Struktur aset

text

assets/
│
├── characters/
│   ├── player/
│   │   ├── idle.png
│   │   ├── walk.png
│   │   ├── attack.png
│   │   └── death.png
│   │
│   └── monsters/
│
├── environment/
│   ├── forest/
│   ├── swamp/
│   ├── graveyard/
│   ├── ruins/
│   └── grassland/
│
├── buildings/
│   ├── houses/
│   ├── ruins/
│   └── castles/
│
├── vegetation/
│   ├── trees/
│   ├── bushes/
│   └── grass/
│
├── props/
│   ├── fences/
│   ├── barrels/
│   ├── crates/
│   └── graves/
│
├── items/
│   ├── weapons/
│   ├── armor/
│   └── potions/
│
└── effects/
    ├── fire/
    ├── magic/
    └── blood/


Metadata setiap aset

Setiap objek mempunyai konfigurasi:

json

{
  "id": "dead_tree_01",
  "category": "vegetation",
  "biome": ["forest", "graveyard"],
  "sprite": "dead_tree_01.png",
  "width": 64,
  "height": 96,
  "anchor": {
    "x": 0.5,
    "y": 0.9
  },
  "collision": {
    "enabled": true,
    "width": 20,
    "height": 12
  },
  "render": {
    "mode": "y_sort"
  }
}


Jadi game tidak perlu menebak fungsi setiap gambar.

5. Custom 2D Game Framework

Karena kita tidak menggunakan Godot atau Unity, kita akan membuat framework sendiri.

Namun fondasinya menggunakan library yang sudah tersedia.

Technology Stack

Layer | Teknologi
Language | TypeScript
Rendering | PixiJS
Physics | Custom Collision + Matter.js bila diperlukan
Animation | Custom Animation Controller
Map Editor | Tiled
Pathfinding | EasyStar.js
State Machine | XState
Audio | Howler.js
Build Tool | Vite
Backend | Node.js + Fastify
Database | PostgreSQL
Multiplayer | Colyseus

Referensi dokumentasi:

- PixiJS Documentation (https://pixijs.com/?utm_source=chatgpt.com)
- TypeScript Documentation (https://www.typescriptlang.org/docs/?utm_source=chatgpt.com)
- Tiled Documentation (https://doc.mapeditor.org/?utm_source=chatgpt.com)
- Colyseus Documentation (https://docs.colyseus.io/?utm_source=chatgpt.com)

Struktur kode

text

darklands/
│
├── apps/
│   ├── client/
│   │   └── src/
│   │
│   └── server/
│       └── src/
│
├── packages/
│   ├── game-core/
│   ├── renderer/
│   ├── animation/
│   ├── collision/
│   ├── world-generator/
│   ├── asset-manager/
│   ├── entities/
│   └── gameplay/
│
├── tools/
│   ├── asset-pipeline/
│   └── world-editor/
│
├── assets/
│
└── docs/
    ├── GDD.md
    ├── ARCHITECTURE.md
    ├── ASSET_GUIDELINES.md
    └── WORLD_GENERATION.md


Struktur ini memisahkan game client, server, sistem inti, dan tools agar proyek mudah dikembangkan.

6. Gameplay Rendering

Kita perlu memperhatikan urutan layer supaya dunia terlihat natural.

text

RENDERING LAYERS

1. Background
2. Ground Terrain
3. Ground Decoration
4. Shadows
5. Characters
6. Buildings
7. Vegetation
8. Foreground Objects
9. Weather Effects
10. UI


Khusus karakter, pohon, dan bangunan, kita menggunakan Y-sorting agar karakter bisa berjalan di depan atau belakang objek.

Collision dan rendering depth harus menjadi dua sistem terpisah.

7. Development Roadmap

Gue tidak ingin kita langsung membuat 50 fitur sekaligus.

Kita bangun dengan milestone.

Tahap | Pekerjaan | Hasil
1 | Core Renderer | Game bisa menampilkan environment
2 | Asset Manager | Semua aset bisa dimuat
3 | Character System | Karakter bergerak dan beranimasi
4 | Collision System | Objek memiliki batas fisik
5 | Environment System | Hutan, swamp, graveyard
6 | World Generator | Dunia procedural
7 | Combat System | Pertarungan
8 | Inventory | Item dan equipment
9 | NPC & Monster | AI dan interaksi
10 | Quest System | Misi dan progression
11 | Multiplayer | Pemain bisa bertemu
12 | World Events | Event bersama

Target milestone pertama: pemain bisa berjalan di sebuah hutan pixel art, mengitari pohon, melewati rerumputan, dan melihat karakter berada di depan atau belakang objek secara natural.

Jangan mulai dari MMORPG.

Buktikan dulu fondasi game-nya.

8. Prinsip Pengembangan yang Harus Kita Pegang

Ada beberapa keputusan arsitektur yang menurut gue penting sejak awal:

1. Semua aset harus memiliki metadata.
2. Sistem rendering tidak boleh bergantung pada gameplay.
3. World generator harus bisa menghasilkan ulang dunia berdasarkan seed.
4. Collision tidak boleh bergantung pada ukuran gambar.
5. Animasi harus memiliki state dan aturan transisi.
6. Gameplay logic harus bisa dipisahkan dari rendering.
7. World state harus bisa disimpan dan dipulihkan.
8. Sistem client harus siap dikembangkan menjadi multiplayer.

Khusus untuk multiplayer, kita nantinya perlu memindahkan otoritas gameplay ke server. Jangan membangun sistem yang sepenuhnya mempercayai client.

9. Rekomendasi tahap pertama

Gue ingin kita membuat satu vertical slice terlebih dahulu.

Bayangkan ketika game dibuka di browser:

- Tampilan dunia berupa hutan dark fantasy.
- Ada jalan tanah.
- Ada pohon besar dan semak.
- Ada reruntuhan kecil.
- Ada karakter pemain.
- Karakter bisa berjalan menggunakan WASD.
- Kamera mengikuti karakter.
- Karakter tidak bisa menembus pohon dan bangunan.
- Karakter bisa berjalan di depan dan belakang pohon.
- Ada animasi idle dan walk.

Belum perlu combat, inventory, quest, atau multiplayer.

Kalau vertical slice ini berhasil, kita sudah punya fondasi teknis yang bisa dikembangkan.