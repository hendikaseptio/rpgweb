# Project Darklands

Browser-based Dark Fantasy RPG (inspirasi Stoneshard, tapi identitas, cerita, dan sistem kita sendiri).

## Struktur Proyek

Ini monorepo dengan workspaces:

- `apps/client` - Vite + TypeScript + PixiJS (client game)
- `apps/server` - placeholder (Fastify nanti)
- `packages/` - game-core, renderer, animation, collision, world-generator, asset-manager, entities, gameplay
- `tools/` - asset-pipeline, world-editor
- `assets/` - asset skeleton
- `docs/` - dokumentasi

## Keputusan desain penting

- Pergerakan tile-based: klik di tile untuk menunjuk target gerakan, tombol (arrow) untuk langkah satu tile.
- Combat: turn-based tactical (nanti).
- Dunia: procedural + persistent (nanti).

## Menjalankan

npm install
npm run dev
