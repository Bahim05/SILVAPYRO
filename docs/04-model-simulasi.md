# 04. Model Simulasi: Sinyal Sensor, Rumus, dan Logika Node

Semua angka bertanda **ASUMSI** adalah nilai default simulasi yang tidak tertulis di laporan. Simpan di satu file konfigurasi (`src/core/config.js` dan konstanta yang sama di `tools/config.py`), dan tampilkan di panel "Lihat rumus" dengan label "nilai awal (asumsi simulasi)".

Model fisika di sini sengaja sederhana. Tujuannya menunjukkan pola yang benar secara kualitatif (arah panas, urutan kenaikan, peran kadar air), bukan meniru gambut secara presisi.

## 1. Waktu simulasi (`clock.js`)

- Satuan internal detik. Mulai hari 1 pukul 06:00. Nilai `t` di `scenarios.json` (durasi, `start`, `tc`, `keyMoments`) adalah detik sejak awal simulasi, jadi `t = 0` berarti pukul 06:00.
- Kecepatan: 1x, 60x, 180x, 600x, 1800x. Default 600x (1 jam simulasi = 6 detik nyata).
- Physics dihitung kontinu (fungsi waktu), sedangkan node hanya "membaca" saat bangun sesuai interval duty cycle. Grafik memplot nilai yang dibaca node (titik), plus garis tipis nilai fisik sebenarnya (P1, toggle "tampilkan nilai fisik").

## 2. Udara (SHT40)

- `h` = jam dalam hari (0 sampai 24).
- `Tair = TairMean + TairAmp * sin(2π (h − 9) / 24)` → puncak sekitar pukul 15:00.
- `RH = clamp(RHMean − RHAmp * sin(2π (h − 9) / 24), 25, 100)`.
- Parameter per skenario di `data/scenarios.json`.

## 3. Suhu tanah (DS18B20 10 cm dan 30 cm, termokopel 40 cm)

### 3a. Komponen harian (panas dari atas)

Model gelombang panas teredam (solusi klasik konduksi panas periodik):

- `T_day(z, t) = TsoilMean + SurfAmp * exp(−z / D) * sin(ω t − z / D − φ)`
- `ω = 2π / 86400`, `z` kedalaman dalam meter (positif ke bawah), `φ` diatur supaya puncak permukaan pukul 13:00.
- `D` = kedalaman redaman. Gambut lembap punya difusivitas termal sekitar 1×10⁻⁷ m²/s, sehingga `D = sqrt(2κ/ω) ≈ 0,052 m`. **ASUMSI** `D = 0,052` (bisa dinaikkan sedikit saat gambut kering).
- Akibatnya amplitudo di 10 cm sekitar 15% dari permukaan dan di 30 cm hampir nol. Ini yang membuat T10 bergoyang harian sementara T30 hampir datar, dan ini poin penting untuk dijelaskan di video.
- Gelombang juga terlambat sebesar `z / D` radian. Dengan `D = 0,052`, puncak T10 terlambat sekitar 7,3 jam dari permukaan, jadi T10 memuncak sekitar pukul 20:20 (sekitar 19:20 untuk `D = 0,06`). Waktu dan label `keyMoments` di `scenarios.json` sudah disesuaikan dengan hasil ini.

### 3b. Komponen bara (panas dari bawah)

Bara dimodelkan sebagai sumber panas yang posisinya bergerak:

- Posisi depan bara: kedalaman `zEmber(t)` dan jarak horizontal ke pasak `rEmber(t)`.
- Mulai `zEmber = z0` (misal 0,60 m) dan `rEmber = r0` (misal 0,50 m). Bara merambat dengan kecepatan `v` (default 2 cm/jam, rentang laporan 1 sampai 5 cm/jam) mendekati pasak dan naik ke permukaan:
  - `rEmber(t) = max(0, r0 − v_h * τ)`, `zEmber(t) = max(zMin, z0 − v_z * τ)`, dengan `τ` = waktu sejak bara mulai.
- Kenaikan suhu di titik sensor kedalaman `z`:
  - `dist = sqrt((z − zEmber)² + rEmber²)`
  - `T_ember(z) = TEmberCore * exp(−dist / L)`
  - **ASUMSI** `TEmberCore = 600 °C`, `L = 0,07 m`.
- Karena bara datang dari bawah, sensor 40 cm (termokopel) dan 30 cm akan naik sebelum 10 cm. Itu perilaku yang harus terlihat.
- `zMin` skenario 5 (Bara bawah permukaan) = 0,44 m supaya bara berhenti tepat di bawah 30 cm: T30 naik maksimal sekitar 81 °C (sekitar 108 °C total), jadi DS18B20 tidak jenuh. Efek jenuh khusus skenario 6, yang `zMin`-nya 0,05 m.
- Urutan yang dihasilkan skenario 5 (dengan `t` sejak 06:00): bara mulai pukul 12:00, T30 naik ≥ 1 °C sekitar pukul 17:30, T10 naik ≥ 1 °C sekitar pukul 22:30, CO mulai naik pukul 00:00 hari ke-2 (lihat bagian 5).

### 3c. Suhu akhir dan batas sensor

- `T(z) = T_day(z) + T_ember(z)`
- DS18B20 menjenuh di 125 °C: jika nilai fisik > 125, tampilkan 125 dengan badge "di luar rentang DS18B20" dan sorot termokopel sebagai sumber utama.
- Termokopel membaca `T(0,40)` dengan noise σ 0,25 °C dan resolusi 0,25 °C.

## 4. Kadar air gambut (θ, m³/m³)

- `θ(t) = θEnd + (θStart − θEnd) * exp(−t / τDry)` per skenario. Normal: hampir tetap.
- Di skenario bara, θ di sekitar probe turun pelan karena panas (`θ −= 0,0005 * max(0, T_ember(0,10) − 5)` per jam, clamp minimal 0,05).
- Muka air tanah visual (cutaway) mengikuti θ musiman (tanpa pengeringan lokal oleh bara, karena bara hanya mengeringkan gambut di sekitarnya, bukan menurunkan muka air seluruh lahan): θ 0,75 → dekat permukaan, θ 0,25 → jauh di bawah. Air di saluran drainase 3D berdiri setinggi muka air ini.
- **ASUMSI** `θJenuh = 0,85`.

## 5. Gas CO (ppm)

- Baseline `CObase` 0,5 sampai 2 ppm.
- Bara: `CO_ember = f_gas(τ) * COEmberMax * exp(−zEmber / 0,25) * exp(−rEmber / 0,6)`. **ASUMSI** `COEmberMax = 150 ppm`. CO naik makin besar saat bara makin dekat permukaan dan pasak.
- `f_gas(τ) = clamp((τ − gasDelay) / gasRamp, 0, 1)` (jika `gasRamp = 0`, `f_gas = 1` saat `τ ≥ gasDelay`). **ASUMSI** faktor sederhana untuk waktu tempuh gas menembus gambut sampai ke inlet. Skenario 5: `gasDelay = 12 jam`, `gasRamp = 4 jam`, sehingga CO naik setelah T30 dan T10. Skenario 6 (lanjutan, gas sudah keluar): `gasDelay = 0`, `gasRamp = 0`.
- Gangguan non-bara: pulsa Gaussian `A * exp(−((t − tc)² / (2 σ²)))`, A 15 sampai 60 ppm, σ 3 sampai 10 menit, beberapa kejadian per hari (lihat skenario). Suhu tanah tidak berubah.
- Respons sensor: low-pass orde satu dengan konstanta waktu 30 detik (laporan: respons ≤ 60 detik).
- Clamp 0 sampai 500 ppm, resolusi 0,1.

## 6. Noise dan filter

| Sinyal | Noise σ | Resolusi |
|---|---|---|
| DS18B20 | 0,10 °C | 0,0625 °C |
| Termokopel | 0,25 °C | 0,25 °C |
| SHT40 suhu | 0,05 °C | 0,01 |
| SHT40 RH | 0,5 % | 0,01 |
| ZE07-CO | 0,3 ppm | 0,1 |
| Soil moisture θ | 0,01 | 0,001 |

- Gunakan PRNG ber-seed (mulberry32 atau sejenis) supaya skenario bisa diulang persis untuk perekaman video.
- EMA per sinyal: `y = α x + (1 − α) y_prev`, **ASUMSI** `α = 0,3`.

## 7. Rumus SILVAPYRO (wajib persis, `formulas.js`)

(1) Tekanan uap jenuh (Tetens, FAO-56, Allen dkk. 1998):

`e_s(T) = 0,6108 · exp(17,27 T / (T + 237,3))` kPa

(2) Vapour Pressure Deficit:

`VPD = e_s(T) · (1 − RH/100)`

(3) Anomali suhu tanah di kedalaman k (10 cm atau 30 cm):

`ΔT_k(t) = T_k(t) − T̄_k,24jam`

`T̄_k,24jam` = rata-rata bacaan 24 jam terakhir **saat baseline tidak beku**. Baseline **dibekukan** (tidak di-update) jika status Siaga atau Darurat **atau** `ΔT_maks ≥ 1,5 °C` (**ASUMSI** `ΔT_beku = 1,5 °C`), dan baru dilepas setelah kedua syarat itu tidak terpenuhi selama minimal 1 jam simulasi. Aturan yang sama persis dipakai di simulator dan di `tools/generate_dataset.py`; di generator, status dihitung dengan `P_bara = 0` (karena model belum ada saat dataset dibuat). Tanpa ini, kenaikan pelan akibat bara ikut terserap ke baseline. Di awal simulasi, isi baseline dengan bacaan "pemanasan" 24 jam yang disimulasikan cepat (warm-up, satu bacaan tiap 15 menit, sama seperti node Aman) supaya ΔT langsung bermakna.

(4) Peat Dryness Index:

`PDI = α (1 − θ/θ_jenuh) + (1 − α) · min(1, VPD / VPD_krit)`

- `α = 0,6` (nilai awal dari laporan)
- `θ/θ_jenuh` di-clamp ke [0, 1]
- **ASUMSI** `VPD_krit = 2,0 kPa`

(5) Fire Hazard Index:

`FHI = w1 · P_bara + w2 · PDI + w3 · min(1, max(0, ΔT_maks / ΔT_krit))`

- `w1 = 0,5`, `w2 = 0,25`, `w3 = 0,25` (nilai awal dari laporan)
- `ΔT_maks = max(ΔT10, ΔT30)`
- `P_bara` = peluang kelas "bara" dari Random Forest
- **ASUMSI** `ΔT_krit = 8 °C`

(6) Arus rata-rata (hanya untuk estimasi baterai):

`Ī = (t_aktif · I_aktif + (T_interval − t_aktif) · I_tidur) / T_interval`

- `t_aktif = 30 s`, `I_aktif = 120 mA`, `I_tidur = 1 mA` (asumsi laporan).
- Aman (900 s): sekitar 5 mA, sekitar 120 mAh/hari. Siaga (180 s): sekitar 21 mA. Darurat: node praktis selalu aktif, sekitar 120 mA.
- Kapasitas 2 x 3.000 mAh paralel = 6.000 mAh, kedalaman pengosongan 80% → 4.800 mAh terpakai. Mode aman sekitar 40 hari tanpa matahari, siaga sekitar 9 hari.
- Panel surya: siang (07:00 sampai 17:00) mengisi; **ASUMSI** arus isi rata-rata 300 mA dikali faktor sinus jam.
- Di simulator: baterai mulai 80% dari kapasitas terpakai (**ASUMSI**), diintegrasikan tiap paling lama 10 menit simulasi dengan arus rata-rata status saat itu dikurangi arus isi surya. Tegangan di paket ilustratif, linear 3,3 sampai 4,2 V (**ASUMSI**). Perkiraan hari tanpa matahari = sisa mAh / (Ī · 24).

### Unit test wajib (`tests/formulas.test.js`)

- `e_s(20) ≈ 2,338 kPa` (toleransi 0,005), `e_s(35) ≈ 5,623 kPa`.
- `VPD(30 °C, 60%) ≈ 1,697 kPa`.
- `PDI(θ = 0,85, VPD = 0)` = 0. `PDI(θ = 0, VPD ≥ 2)` = 1.
- `FHI(P=1, PDI=1, ΔT ≥ 8)` = 1. `FHI(0, 0, ΔT ≤ 0)` = 0.
- Klasifikasi status: FHI 0,29 → Aman, 0,30 → Siaga, 0,59 → Siaga, 0,60 → Darurat.
- Arus rata-rata aman ≈ 4,97 mA.

## 8. Logika node (`core/node/`)

State machine, satu siklus per bangun:

1. `SLEEP`: menunggu timer RTC. MOSFET OFF.
2. `WAKE`: MOSFET ON (catu sensor menyala).
3. `STABILIZE`: tunggu sensor stabil. **ASUMSI** 20 detik (laporan: lamanya akan diukur saat pengujian).
4. `READ`: baca semua sensor + noise, lalu EMA.
5. `COMPUTE`: VPD, ΔT10, ΔT30, laju suhu per menit, T30 − T10, laju CO, PDI. Laju dihitung terhadap bacaan sekitar 15 menit sebelumnya (**ASUMSI** jendela laju 15 menit), bukan terhadap siklus terakhir, supaya nilainya sebanding saat node bangun tiap 15 menit, 3 menit, atau 30 detik.
6. `INFER`: Random Forest → kelas dan peluang.
7. `FHI`: hitung FHI → status Aman / Siaga / Darurat.
8. `ACT`: atur interval tidur (900 / 180 / 30 detik), bekukan atau lepaskan baseline, buzzer dan LED saat Darurat.
9. `SEND`: buat paket LoRa (lihat bagian 9), kirim. Aman: paket heartbeat singkat. Darurat: paket prioritas.
10. Kembali ke `SLEEP`.

Hysteresis kecil untuk turun status: dari Darurat ke Siaga hanya jika FHI < 0,55 dua kali berturut-turut, dari Siaga ke Aman jika FHI < 0,25 dua kali berturut-turut (**ASUMSI**, mencegah status berkedip). Naik status langsung.

Visual: di UI, langkah-langkah ini dianimasikan berurutan sekitar 1,5 detik nyata per siklus walau kecepatan simulasi tinggi, supaya terbaca di video (siklus yang terlalu cepat cukup ditampilkan sebagai counter).

## 9. Jaringan (`network.js`)

- Node N-01 (yang di 3D) sampai N-05 berjajar sepanjang tepi saluran drainase di peta mini, jarak antarnode ilustratif. Gateway "Kantor Desa" di ujung.
- **ASUMSI** jangkauan LoRa ilustratif 1,5 km. Node di luar jangkauan gateway me-relay lewat node tetangga, maksimal 2 hop. Semua node bangun pada time slot yang sama dan membuka listening window beberapa detik (tampilkan sebagai penanda kecil "slot sinkron").
- Paket: `{ id, ts, status, fhi, T10, T30, CO, theta, vbat, hops }`. Ukuran tampil dalam byte (24 byte, heartbeat Aman 12 byte, **ASUMSI**) untuk menegaskan bahwa yang dikirim hanya hasil ringkas.
- Posisi node di peta mini ilustratif (km, gateway di titik nol) ada di `NETWORK.nodes` pada `core/config.js`. N-01 dan N-03 langsung ke gateway; N-02 lewat N-01, N-04 dan N-05 lewat N-03 (2 hop).
- Node bangun pertama kali tepat saat menyala (t = 0), jadi setiap tampilan langsung punya satu siklus.
- Gateway → "Broker MQTT (TLS)" → dashboard dan feed notifikasi. Notifikasi hanya untuk perubahan ke Siaga atau Darurat, plus pemulihan ke Aman.
- Node N-02 sampai N-05 menjalankan skenario Normal, kecuali toggle "Node N-02 ikut membara" aktif (pakai skenario bara dengan jeda 3 jam).

## 10. Pembanding threshold (untuk F-08)

Aturan threshold sederhana yang dibandingkan dengan RF (konstan, tampilkan di UI):

- Alarm jika `ΔT_maks ≥ 2,0 °C` **atau** `CO ≥ 15 ppm`.

Perilaku yang diharapkan pada data sintetis: threshold alarm palsu pada "Terik matahari" (ΔT10 harian bisa melewati 2 °C) dan "Gangguan asap non-bara" (CO pulsa > 15 ppm). RF seharusnya tidak, karena ia melihat kombinasi fitur (misalnya T30 − T10 dan arah panas, CO tanpa kenaikan suhu tanah).

## 11. Perilaku jujur yang tidak boleh "diakali"

- Jangan mengubah bobot atau ambang hanya supaya skenario tampak dramatis. Pada skenario "Gambut mengering", FHI kemungkinan naik ke sekitar 0,25 sampai 0,35 saja (bisa di bawah Siaga). Biarkan apa adanya dan tampilkan catatan: "Bobot FHI masih nilai awal dan akan dikalibrasi dari data kotak uji." Ini justru bahan diskusi yang jujur di video.
