# 08. Rencana Kerja Bertahap

Kerjakan per fase. Di akhir setiap fase: jalankan app, cek item terkait di `07`, beri ringkasan singkat ke user, lalu tunggu konfirmasi sebelum lanjut ke fase berikutnya (kecuali user bilang lanjut terus).

## Fase 0: Setup (pendek)

- Scaffold Vite vanilla, pasang `three`, `vitest`, ESLint + Prettier, (opsional) `@tweenjs/tween.js`. `git init`.
- Buat struktur folder sesuai `09-arsitektur-kode.md` (folder dan file kosong dengan komentar tanggung jawab tiap file).
- Pasang aturan ESLint `no-restricted-imports` untuk arah lapisan.
- Muat skill impeccable, jalankan tahap shape dengan brief `06-desain-ui.md`, tulis `DESIGN.md` dan `tokens.css`. Layout kosong tiga kolom + tab bawah dengan placeholder.
- Font lokal.

## Fase 1: Inti perhitungan

- `config.js` (semua konstanta + asumsi), `formulas.js`, `tests/formulas.test.js`. Semua tes lulus.
- `clock.js`, `physics/` (semua skenario), PRNG ber-seed, noise, EMA.
- Debug view sementara: tabel angka dan satu grafik untuk memastikan perilaku tiap skenario sesuai `04` dan `scenarios.json`.

## Fase 2: AI

- `tools/generate_dataset.py`, `tools/train_rf.py` (split per sesi), ekspor JSON dan metrik.
- `rf.js` + tes kecocokan dengan sklearn.
- `core/node/` (state machine) lengkap dengan FHI, status, hysteresis, baseline beku, duty cycle.
- Cek: skenario bara mencapai Siaga lalu Darurat; terik dan non-bara tetap Aman di RF; threshold alarm palsu di keduanya.

## Fase 3: 3D

- `scene.js`, `nodeModel.js` (semua mesh bernama sesuai `meshId`), `soil.js` dengan cutaway, lapisan, muka air, heatmap, kantong bara.
- `cameraFocus.js`: preset kamera, tween, highlight, dim.
- Sinkronkan 3D dengan state (LED, gelombang paket, bara, muka air).

## Fase 4: UI utama

- Muat skill impeccable sebelum mulai. Setiap komponen UI dibangun mengikuti `DESIGN.md`.
- Panel komponen, kartu detail (data JSON + nilai live), panel skenario, gauge FHI + rincian, kartu AI, panel AI vs threshold.
- Tab bawah: grafik sensor, alur node, rumus.
- Mode presentasi dan shortcut keyboard.
- Chip data sintetis.
- Akhiri dengan pass kritik impeccable dan perbaiki temuannya.

## Fase 5: Pelengkap (P1)

- Jaringan LoRa + feed notifikasi, panel daya, tur otomatis, diagram pin, overlay Tentang.

## Fase 6: Poles dan cek akhir

- Pass polish dan harden dengan skill impeccable.
- Rapikan animasi, cek 60 fps, cek kontras, cek semua teks (tanpa em dash, tanpa "SILVAPYRO-AI").
- Cek arsitektur: `npm run lint` bersih, tidak ada pelanggaran arah lapisan, tidak ada angka ajaib di luar `config.js`, tidak ada teks UI di luar `strings.js` dan JSON.
- Jalankan seluruh checklist `07`.
- Tulis `README.md` singkat berisi tabel "peta revisi" dari `09`, dan: cara menjalankan, shortcut, urutan klik yang disarankan untuk merekam video (sekitar 2 menit): tur komponen → skenario Terik (AI vs threshold) → skenario Bara (Aman ke Darurat) → tab Jaringan.
