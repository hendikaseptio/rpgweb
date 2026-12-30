Mantap bre. Berarti kita kunci Turn-Based Tactical Combat sebagai sistem pertarungan utama Project Darklands.

Ini juga cocok dengan inspirasi Stoneshard.

1. Konsep Combat System

Pertarungan menggunakan sistem giliran.

Setiap karakter memiliki sejumlah sumber daya:

Status | Fungsi
HP | Darah karakter
Energy | Energi untuk skill
AP (Action Points) | Poin untuk melakukan aksi
Stamina | Biaya aktivitas tertentu
Accuracy | Peluang serangan mengenai target
Evasion | Kemampuan menghindar

Contoh satu giliran:

text

PLAYER TURN
    |
    ├── Move
    ├── Attack
    ├── Use Skill
    ├── Use Item
    └── End Turn
          |
          v
     ENEMY TURN
          |
          ├── Calculate AI
          ├── Move
          ├── Attack
          └── End Turn
                |
                v
           PLAYER TURN


2. Sistem Action Points

Misalnya setiap karakter mendapatkan 100 AP per giliran.

Aksi | Biaya AP
Move 1 tile | 10
Basic Attack | 25
Heavy Attack | 40
Block | 20
Use Potion | 20
Skill | 30–50

Angka ini masih rancangan awal dan bisa kita balancing nanti.

3. Sistem Posisi dan Jarak

Karena game menggunakan perspektif top-down, posisi sangat penting.

Contohnya:

text

    [M] [ ] [ ]
    [ ] [P] [ ]
    [ ] [ ] [ ]


- P = Player
- M = Monster

Setiap pergerakan menggunakan tile/grid atau sistem koordinat yang dipetakan ke grid taktis.

Kita bisa menerapkan:

- Movement range.
- Attack range.
- Line of sight.
- Obstacle collision.
- Flanking.
- Terrain advantage.

4. Monster AI

Monster tidak hanya menyerang secara acak.

Kita buat beberapa behavior:

Behavior | Tindakan
Aggressive | Mendekati dan menyerang
Defensive | Bertahan
Ranged | Menjaga jarak
Ambusher | Menunggu kesempatan
Boss | Menggunakan pola serangan khusus

AI akan menghitung aksi berdasarkan kondisi pemain, jarak, HP, dan lingkungan.

5. Arsitektur Combat System

Kita pisahkan dari rendering.

text

COMBAT SYSTEM
│
├── Turn Manager
│
├── Action Manager
│
├── Movement System
│
├── Attack System
│
├── Damage Calculator
│
├── Status Effect System
│
├── Skill System
│
└── Enemy AI


PixiJS hanya menampilkan animasi dan visual pertarungan.

Combat System yang menentukan apakah serangan berhasil, berapa damage-nya, dan siapa yang mendapat giliran.

6. Keputusan desain yang kita kunci

Komponen | Keputusan
Genre | Dark Fantasy RPG
Platform | Browser
Rendering | PixiJS
Language | TypeScript
Combat | Turn-Based Tactical
World | Procedural
Map | Top-down 2D
Art | Detailed Pixel Art
Asset | AI-generated
Future | MMORPG

Langkah berikutnya

Sebelum kita mulai coding, gue ingin satu hal lagi ditentukan:

Apakah lu ingin pergerakan karakter di luar pertarungan juga menggunakan sistem tile/grid seperti RPG klasik, atau bebas bergerak menggunakan WASD seperti game action RPG?

Ini penting karena kita harus menentukan fondasi movement, collision, dan world coordinate sejak awal.