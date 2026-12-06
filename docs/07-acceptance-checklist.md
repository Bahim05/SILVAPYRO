# 07. Definition of Done

Centang semua item P0 sebelum dianggap siap direkam.

## Teknis

- [ ] `npm install && npm run dev` jalan tanpa error di Chrome.
- [ ] `npm test` lulus (semua tes rumus di `04` bagian 7 dan tes RF di `05`).
- [ ] `python tools/train_rf.py` menghasilkan `rf_model.json`, `rf_metrics.json`, `rf_testcases.json`.
- [ ] 60 fps di 1920 x 1080 pada laptop user saat skenario bara berjalan di 1800x.
- [ ] Tidak ada request jaringan saat runtime (font lokal).
- [ ] Skenario dengan seed sama memberi hasil identik (bisa direkam ulang).

## Arsitektur dan proses

- [ ] Struktur folder sesuai `09-arsitektur-kode.md`.
- [ ] `npm run lint` bersih, termasuk aturan arah lapisan.
- [ ] `core/` tidak mengimpor `three`, `store`, `scene`, `ui`, dan tidak menyentuh DOM.
- [ ] `scene/` dan `ui/` tidak saling mengimpor dan tidak menghitung rumus.
- [ ] Angka hanya di `config.js`, teks UI hanya di `strings.js` dan JSON, nilai desain hanya di `tokens.css`.
- [ ] Tidak ada file di atas sekitar 400 baris.
- [ ] `DESIGN.md` ada dan sesuai `tokens.css`.
- [ ] Semua fase UI sudah melalui pass kritik skill impeccable.
- [ ] Riwayat git per fase.

## Fitur P0

- [ ] Model 3D lengkap: tiang, enklosur (bisa dibuka), panel surya, antena, radiation shield, inlet CO, pasak dengan 3 probe, soil moisture, cutaway tanah dengan label kedalaman.
- [ ] Semua komponen di `components.json` muncul di panel kiri dan punya mesh dengan `meshId` yang cocok.
- [ ] Klik panel atau klik 3D → kamera zoom halus, highlight, kartu detail berisi data JSON + nilai live.
- [ ] Esc / "Lihat utuh" kembali ke tampilan awal.
- [ ] 6 skenario bisa dipilih (klik dan tombol 1 sampai 6), play/pause (spasi), reset, kecepatan, lompat ke momen penting.
- [ ] Skenario "Normal": status Aman sepanjang waktu, T10 bergoyang harian, T30 hampir datar.
- [ ] Skenario "Terik": RF tetap aman, threshold alarm palsu, terlihat di panel AI vs threshold.
- [ ] Skenario "Gambut mengering": θ turun, muka air tanah visual turun, PDI naik, RF memberi kering rawan. Status apa adanya (tidak dipaksa).
- [ ] Skenario "Gangguan non-bara": pulsa CO tanpa kenaikan suhu tanah, RF memberi gangguan non-bara, threshold alarm palsu.
- [ ] Skenario "Bara bawah permukaan": T30 naik sebelum T10, CO naik kemudian, status Aman → Siaga → Darurat, interval tidur berubah 15 menit → 3 menit → 30 detik, baseline beku terlihat, LED dan buzzer (ikon) aktif di Darurat, kantong bara terlihat di cutaway.
- [ ] Skenario "Bara dekat permukaan": DS18B20 menjenuh di 125 °C dengan badge, termokopel tersorot dan membaca suhu tinggi.
- [ ] Gauge FHI dan rincian kontribusi (w1·P_bara, w2·PDI, w3·skor ΔT) sesuai hitungan rumus.
- [ ] Alur state machine node teranimasi.
- [ ] Mode presentasi (`P`).
- [ ] Keterangan "Simulasi" selalu terlihat (penjelasan data sintetis saat hover/klik), termasuk di mode presentasi.

## Fitur P1

- [ ] Jaringan LoRa dengan relay 2 hop, paket bisa diklik, feed notifikasi.
- [ ] Panel daya dan baterai.
- [ ] Tur otomatis.
- [ ] Diagram pin ESP32 di kartu detail.
- [ ] Toggle data mentah vs EMA, toggle nilai fisik.
- [ ] Overlay "Tentang".

## Kualitas isi

- [ ] Tidak ada nama "SILVAPYRO-AI" di mana pun.
- [ ] Tidak ada em dash di teks UI.
- [ ] Semua angka spesifikasi, pin, harga sama dengan `components.json`.
- [ ] Semua nilai asumsi tampil dengan label "asumsi simulasi" di panel Rumus.
- [ ] Teks UI Bahasa Indonesia, istilah teknis umum tetap bahasa Inggris.
- [ ] UI tidak menyerupai gambar referensi (warna, layout, penamaan).
