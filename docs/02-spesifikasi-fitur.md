# 02. Spesifikasi Fitur

Prioritas: **P0** wajib untuk video, **P1** sangat diinginkan, **P2** kalau sempat.

## F-01 Tampilan 3D node (P0)

- Model 3D procedural dari node SILVAPYRO, dibangun dari primitif Three.js, sesuai desain fisik di `03-komponen.md` bagian "Geometri":
  - Tiang setinggi sekitar 1,2 m.
  - Kotak elektronik IP65 di tiang (bisa "dibuka" dengan slider explode untuk memperlihatkan ESP32, LoRa, MOSFET, baterai, CN3791 di dalamnya).
  - Panel surya di atas kotak, antena LoRa di puncak.
  - SHT40 di dalam radiation shield (tumpukan piringan putih).
  - Inlet sensor CO 10 sampai 30 cm di atas permukaan gambut.
  - Pasak stainless sekitar 40 cm masuk ke tanah, dengan DS18B20 di 10 cm dan 30 cm dan ujung termokopel. Sensor kelembapan ditanam di dekat pasak.
- Penampang tanah gambut yang bisa dilihat dari samping (cutaway): lapisan permukaan, gambut kering, gambut basah, muka air tanah.
- Penanda kedalaman (0, 10, 30, 40 cm) di samping pasak.
- OrbitControls (putar, zoom, geser) dengan batas wajar supaya kamera tidak masuk ke dalam tanah.

## F-02 Daftar komponen dan klik untuk zoom (P0)

- Panel kiri berisi semua komponen dari `data/components.json`, dikelompokkan: **Sensing, Pemrosesan, Komunikasi, Daya, Struktur**.
- Klik item: kamera bergerak halus (tween 0,8 sampai 1,2 detik, easing) ke komponen itu, komponen di-highlight (outline atau glow), komponen lain sedikit diredupkan.
- Klik langsung pada bagian model 3D juga memilih komponen yang sama (raycasting, sinkron dengan panel).
- Hover: tooltip nama komponen.
- Tombol "Kembali ke tampilan utuh".
- Keyboard: panah atas/bawah untuk pindah komponen, Esc untuk kembali.

## F-03 Kartu detail komponen (P0)

Saat komponen dipilih, tampil kartu (inspector) berisi:

- Nama, fungsi dalam satu kalimat.
- Spesifikasi kunci (rentang, akurasi, antarmuka) dari JSON.
- Pin ESP32 yang dipakai.
- Alasan dipilih ("kenapa ini, bukan yang lain").
- Perkiraan harga.
- Nilai live dari komponen itu di simulasi (misalnya DS18B20 30 cm: 27,4 °C, naik 0,3 °C/menit).
- Sumber datasheet (teks referensi, misalnya "Maxim Integrated, 2019").

## F-04 Skenario simulasi (P0)

Panel kanan, pilihan skenario dari `data/scenarios.json`:

1. Normal siang-malam (gambut lembap)
2. Terik matahari (panas dari atas)
3. Gambut mengering (kemarau panjang, tanpa bara)
4. Gangguan asap non-bara (asap kendaraan atau bakar sampah lewat)
5. Bara bawah permukaan (panas dari bawah, CO naik)
6. Bara dekat permukaan (eskalasi sampai suhu melewati 125 °C, termokopel mengambil alih)

- Kontrol: Play/Pause, Reset, kecepatan simulasi (1x, 60x, 180x, 600x, 1800x), lompat ke "momen penting" skenario.
- Waktu simulasi tampil (hari ke-N, jam:menit).
- Saat skenario dipilih, tampil deskripsi singkat 1 sampai 2 kalimat tentang apa yang terjadi dan apa yang seharusnya dilakukan sistem.

## F-05 Pembacaan sensor live (P0)

- Nilai T10, T30, T_termokopel, θ (kadar air), CO, T udara, RH, plus turunan: ΔT10, ΔT30, T30 − T10, laju CO, VPD, PDI.
- Grafik garis waktu (Canvas 2D) untuk suhu tanah (T10 vs T30), CO, θ, dan FHI dengan garis putus-putus di 0,3 dan 0,6.
- Nilai berasal dari physics + noise sensor + EMA (lihat `04-model-simulasi.md`). Tampilkan opsi "tampilkan data mentah vs setelah EMA" (P1).

## F-06 Mesin keputusan node (P0)

- Visual state machine node: **Tidur → Bangun → Nyalakan sensor (MOSFET) → Stabilisasi → Baca + EMA → Hitung indeks → Inference RF → Hitung FHI → Tentukan status → Kirim LoRa → Tidur**.
- Langkah aktif menyala saat simulasi berjalan (diperlambat secara visual supaya terlihat di video).
- Status: **Aman** (FHI < 0,3, tidur 15 menit), **Siaga** (0,3 ≤ FHI < 0,6, tidur 3 menit, baseline dibekukan), **Darurat** (FHI ≥ 0,6, lapor tiap 30 detik, buzzer dan LED menyala).
- Indikator "Baseline dibekukan" saat status Siaga atau Darurat.
- Kartu hasil AI: kelas prediksi + peluang tiap kelas (bar), P_bara.

## F-07 Rincian FHI (P0)

- Gauge FHI 0 sampai 1 dengan tiga zona warna.
- Rincian kontribusi: w1·P_bara, w2·PDI, w3·skor ΔT, ditampilkan sebagai bar bertumpuk dengan angka.
- Tombol "Lihat rumus" membuka panel berisi rumus (1) sampai (5) dalam bentuk matematika (pakai KaTeX lokal atau HTML/CSS biasa) beserta nilai substitusi saat ini.

## F-08 AI vs threshold (P0)

- Panel pembanding: keputusan Random Forest vs aturan threshold sederhana (lihat `05-ai-random-forest.md`) pada data yang sama, real time.
- Contoh yang wajib terlihat: pada skenario "Terik matahari" threshold suhu bisa alarm palsu, RF tidak; pada "Gangguan asap non-bara" threshold CO bisa alarm palsu, RF tidak.
- Label jujur: "Perbandingan pada data sintetis simulator".

## F-09 Jaringan LoRa (P1)

- Tampilan peta mini (2D, gaya ilustrasi, bukan peta asli) berisi beberapa node berjajar di tepi saluran drainase, satu gateway di kantor desa.
- Paket LoRa sebagai titik yang bergerak dari node ke gateway; node jauh me-relay lewat node tetangga (maks 2 hop).
- Isi paket: ID node, status, FHI, nilai sensor utama, tegangan baterai. Klik paket untuk melihat isinya.
- Feed notifikasi gaya chat (mirip bot Telegram, tapi desain sendiri, tanpa logo Telegram): "Node N-03 status SIAGA, FHI 0,42, Desa ...".
- Node yang aktif di 3D = Node N-01. Node lain berjalan dengan skenario normal kecuali ada toggle "Node N-02 ikut membara".

## F-10 Daya dan baterai (P1)

- Estimasi arus rata-rata sesuai status (rumus di `04`), sisa baterai, perkiraan hari bertahan tanpa matahari.
- Indikator panel surya mengisi (siang) atau tidak (malam).

## F-11 Mode presentasi (P0)

- Tombol atau tombol keyboard `P`: sembunyikan elemen yang tidak perlu, perbesar teks, layout 16:9 rapi untuk direkam.
- Tombol keyboard `1` sampai `6` untuk pindah skenario cepat, spasi untuk play/pause.
- "Tur otomatis" (P1): kamera berkeliling ke setiap komponen selama sekitar 4 detik masing-masing dengan kartu detail, lalu menjalankan skenario bara. Cocok untuk direkam tanpa banyak klik.

## F-12 Halaman/overlay "Tentang" (P1)

- Ringkasan masalah, pembeda (novelty), nama anggota tim (placeholder `[nama]`), dan disclaimer data sintetis.

## Di luar cakupan

- Tidak ada backend, login, database, atau koneksi MQTT sungguhan.
- Tidak ada peta geografis asli atau data SiPongi live.
- Tidak perlu responsif untuk HP; cukup layar laptop 1366 sampai 2560 px lebar.
