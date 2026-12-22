# Aset Audio Qari Bawaan Aplikasi

Letakkan file MP3 bacaan **Syaikh Dr. Abdul Muhsin Al-Qasim** pada direktori ini sesuai mode konfigurasi di `src/config/qariAudio.ts`:

- **Mode `per-maqtha` (default):**
  - `public/audio/al-qasim/nawaqid/{id}.mp3` (misal: `nq-01.mp3` s.d. `nq-12.mp3`)
  - `public/audio/al-qasim/qawaid/{id}.mp3` (misal: `qa-01.mp3` s.d. `qa-10.mp3`)
  - `public/audio/al-qasim/ushul/{id}.mp3` (misal: `us-01.mp3` s.d. `us-12.mp3`)
  - `public/audio/al-qasim/arbain/{id}.mp3` (misal: `ar-01.mp3` s.d. `ar-42.mp3`)

- **Mode `single-file`:**
  - `public/audio/al-qasim/nawaqid.mp3`
  - `public/audio/al-qasim/qawaid.mp3`
  - `public/audio/al-qasim/ushul.mp3`
  - `public/audio/al-qasim/arbain.mp3`
  (Segmentasi tiap maqtha' otomatis menggunakan `audioStart` dan `audioEnd` pada data kitab.)
