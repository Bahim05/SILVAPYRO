# 03. Komponen dan Geometri Node

Data lengkap per komponen ada di `data/components.json` (nama, fungsi, spesifikasi, pin, alasan, harga, sumber, sinyal live, `meshId`). File ini menjelaskan cara memakainya dan bentuk 3D-nya.

## Aturan

- Setiap komponen di JSON harus punya mesh 3D dengan `name` sama dengan `meshId`, supaya klik panel dan klik 3D tersambung lewat satu peta id.
- Jangan menambah komponen yang tidak ada di JSON. Kalau perlu objek dekoratif (rumput, semak, saluran drainase), beri nama yang diawali `deco_` dan jangan masukkan ke daftar komponen.
- Teks kartu detail diambil dari JSON, jangan ditulis ulang di kode.

## Tabel pin ESP32 (harus konsisten di kartu detail dan diagram)

| Komponen | Antarmuka | Pin |
|---|---|---|
| LoRa Ra-01SH | SPI | SCK 18, MISO 19, MOSI 23, NSS 5, RST 14, BUSY 26, DIO1 27 |
| MAX31855 | SPI (bus bersama) | SCK 18, MISO 19, CS 15 |
| 2x DS18B20 | 1-Wire, pull-up 4,7 kΩ | GPIO 4 |
| SHT40 | I2C | SDA 21, SCL 22 |
| ZE07-CO | UART2 | RX 16, TX 17 |
| Soil moisture | Analog (ADC1) | GPIO 34 |
| Voltage divider baterai | Analog (ADC1) | GPIO 35 |
| MOSFET catu sensor | Digital | GPIO 25 |
| Buzzer, LED | Digital | GPIO 32, GPIO 33 |

Catatan: pembacaan analog memakai ADC1 karena ADC2 ESP32 tidak bisa dipakai bersamaan dengan Wi-Fi (yang dipakai di gateway).

(P1) Di kartu detail ESP32, tampilkan diagram pin kecil (SVG) yang menyorot pin komponen yang sedang dipilih.

## Geometri 3D (satuan meter, y ke atas, permukaan tanah di y = 0)

Gaya: low-poly bersih dan rapi, bukan realistis. Warna mengikuti token di `06-desain-ui.md`.

- `pole`: silinder r 0,025, tinggi 1,2, berdiri di (0, 0, 0) sampai y 1,2.
- `enclosure`: kotak 0,22 x 0,16 x 0,10 di y sekitar 0,85, menempel di sisi tiang. Tutupnya bisa terbuka. Slider "Buka enklosur" (0 sampai 1) memisahkan tutup dan menggeser isi keluar sedikit (exploded view).
  - Di dalam: `esp32` (papan hijau tua tipis dengan chip), `lora` modul kecil, `mosfet`, `cn3791`, `battery_pack` (dua silinder 18650 berdampingan), `status_led` di sisi depan enklosur (bisa menyala merah berkedip saat darurat).
- `solar_panel`: pelat miring 0,30 x 0,20 di atas tiang, menghadap ke "utara" arah kamera default sedikit.
- `lora_antenna`: batang tipis di puncak tiang, tinggi 0,25.
- `radiation_shield`: tumpukan 5 piringan putih kecil di lengan samping tiang, y sekitar 1,0, berisi SHT40.
- `co_inlet`: pipa pendek dengan corong kecil menghadap ke bawah, ujungnya di y 0,2 (antara 10 dan 30 cm di atas gambut). Saat CO tinggi, animasikan partikel asap halus yang tersedot.
- `stake`: silinder stainless r 0,008 dari y 0 sampai y -0,40.
  - `probe_ds18b20_10`: kapsul kecil di y -0,10.
  - `probe_ds18b20_30`: kapsul kecil di y -0,30.
  - `probe_thermocouple`: ujung runcing di y -0,40 (ujung pasak).
- `soil_moisture`: pelat sensor kapasitif tertanam vertikal di dekat pasak, x 0,12, y -0,05 sampai -0,15.
- Kabel tipis dari probe ke enklosur (dekoratif, `deco_cable`).

## Penampang tanah (`soil.js`)

- Balok tanah 1,6 x 0,9 x 1,6 dengan sisi depan terpotong (cutaway) supaya pasak dan probe terlihat.
- Lapisan: serasah tipis di atas (0 sampai -0,03), gambut kering (warna lebih terang, ketebalan bergantung θ), gambut basah lebih gelap, garis muka air tanah berupa garis tegas dengan zona jenuh air di bawahnya (tanpa garis putus-putus, permintaan user; posisinya turun saat skenario "Gambut mengering"). Potongan dibuat sebagai lubang profil tanah di depan node (dinding belakang lubang memperlihatkan pasak dan probe), dengan pita ukur kedalaman di dinding.
- **Visualisasi panas**: shader atau texture yang memetakan suhu tanah per kedalaman (heatmap halus) di bidang potong. Pada skenario bara, tampilkan "kantong bara" yang berpendar oranye di bawah 30 cm, lalu perlahan naik dan meluas sesuai physics. Pada skenario terik, lapisan atas yang hangat.
- Label kedalaman 0, 10, 30, 40 cm di tepi potongan.
- Dekorasi: rumput atau pakis rendah di permukaan, satu saluran drainase dangkal di kejauhan (`deco_drainage`).

## Kamera fokus (`cameraFocus.js`)

- Setiap komponen punya preset kamera (posisi dan target) yang dihitung dari bounding box mesh plus offset, atau ditulis manual di peta preset supaya hasilnya bagus. Probe bawah tanah dilihat dari depan potongan tanah.
- Tween posisi dan target bersamaan, easing `easeInOutCubic`, 1 detik.
- Highlight: outline (OutlinePass atau mesh tiruan sedikit lebih besar dengan material emisif). Komponen lain opacity 0,35 sampai fokus dilepas.
