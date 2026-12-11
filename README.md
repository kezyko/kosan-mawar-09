# Kosan Mawar Kamar 09 — Hybrid Rust WASM + iPhone OS Web Engine

Fondasi web game *Found-Phone AU Horor Lokal Modern* dengan arsitektur **Hybrid Rust (WASM) + React + TypeScript + Tailwind CSS + Vite**.

## Arsitektur Hybrid
- **`rust-engine/` (Rust → `wasm32-unknown-unknown`, zero-dependency):**
  - `src/crypto.rs`: Enkripsi biner kontainer `KM09` (*anti-spoiler / anti-Inspect Element*), MAC integritas, hash passcode, dan segel save token.
  - `src/state.rs`: Engine state cerita (*flags*, *branching choices*, *sanity/tension*, *endings*, validasi PIN Lockscreen & kunci Notes/Gmail/Safari, redaksi konten terkunci di dalam memori WASM).
  - `src/bin/encrypt_story.rs`: Tool CLI untuk memvalidasi & mengenkripsi `story.json` → `public/data/story.enc`.
- **`src/` (React + TS + Tailwind v4):**
  - Simulasi iPhone OS responsif HP & desktop: **Lockscreen**, **Dynamic Island**, **Home Screen**, **Messages** (chat bercabang), **Notes** (catatan terkunci), **Photos** (hotspot petunjuk), **Calendar & Reminders**, **Gmail** (draft terkunci), **Safari**, dan **Sistem & Save** (3 slot save + auto-save + Galeri Ending).

## Perintah Utama
```bash
# Build Rust WASM + enkripsi mock story + build produksi Vite (dist/)
npm run build

# Jalankan dev server lokal
npm run dev

# Preview hasil build produksi (dist/)
npm run preview

# Enkripsi ulang setelah Cerita & Skenario mengirim story.json final
cargo run --manifest-path rust-engine/Cargo.toml --bin encrypt_story -- <path/to/story.json> public/data/story.enc
```

## Integrasi Divisi Lain
- **Cerita & Skenario:** Struktur skema data-driven mengikuti `data/story.mock.json` & `src/types/story.ts`.
- **Visual & Audio:** Salin aset final ke `public/assets/` lalu referensikan lewat field `wallpaper_image`, `avatar_image`, `image_url`, atau audio di `story.json`.
