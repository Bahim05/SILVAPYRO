# 01. Konteks Proyek SILVAPYRO

## Identitas

- Nama: **SILVAPYRO** (Silva = hutan dalam bahasa Latin, Pyro = api dalam bahasa Yunani).
- Judul lengkap: *SILVAPYRO: Sistem Deteksi Dini Kebakaran Bawah Permukaan Lahan Gambut Berbasis TinyML dan LoRa*.
- Tim: Kelompok 18, Kelas D, Departemen Informatika, Fakultas Sains dan Matematika, Universitas Diponegoro, 2026.
- Mata kuliah: Internet of Things. Dosen pengampu: Henri Tantyoko, S.Kom., M.Kom.
- Konteks lomba: kategori IoT Gemastik 2026 (wajib ada unsur AI, embedded system, IoT).
- Jangan menulis nama "SILVAPYRO-AI". Nama resminya hanya SILVAPYRO.

## Masalah

- Gambut terbentuk dari tumpukan sisa tumbuhan, jadi pada dasarnya bahan bakar.
- Ketika lahan gambut dibuka untuk perkebunan, dibuat saluran drainase untuk membuang airnya, sehingga gambut menjadi kering.
- Gambut kering bisa membara di bawah permukaan tanpa nyala api (smoldering). Suhu sekitar 500 sampai 700 °C, merambat pelan sekitar 1 sampai 5 cm per jam.
- Dari atas lahan tampak aman, sehingga satelit dan kamera sering baru menangkap panas setelah api muncul di permukaan. Bara bisa hidup berhari-hari lalu muncul lagi di tempat lain (contoh: Kabupaten Banjar, Kalimantan Selatan, Agustus 2026: api tidak terlihat tetapi asap keluar dari tanah).
- Skala: dari sekitar 24,2 juta hektare gambut Indonesia, 16,4 juta hektare sudah terdegradasi dan rawan terbakar (Pantau Gambut, dikutip Le Roux 2026).
- Smoldering kekurangan oksigen, sehingga menghasilkan banyak CO dan asap tebal.

## Pengguna sasaran

- **Masyarakat Peduli Api (MPA)**: kelompok warga desa yang dibina Manggala Agni (Kementerian Kehutanan) untuk mencegah dan memadamkan karhutla. Sekitar 26.304 anggota.
- Perangkat desa (gateway dipasang di kantor desa atau pos pantau).
- BPBD (melihat peta node dari banyak desa).

## Solusi

Node sensor yang ditancapkan ke tanah gambut:

- Suhu tanah di kedalaman 10 cm dan 30 cm (2x DS18B20). Panas matahari datang dari atas (T10 naik duluan), panas bara datang dari bawah (T30 naik duluan).
- Termokopel K + MAX31855 untuk mengonfirmasi suhu tinggi di atas batas DS18B20 (125 °C).
- Kadar air gambut (capacitive soil moisture, dikalibrasi gravimetri).
- CO dekat permukaan (ZE07-CO elektrokimia, inlet 10 sampai 30 cm di atas gambut).
- Suhu dan RH udara (SHT40) untuk menghitung VPD.
- ESP32 menjalankan Random Forest (TinyML) dengan 4 kelas: **aman, kering rawan, gangguan non-bara, bara**.
- Rumus tambahan PDI (Peat Dryness Index) dan FHI (Fire Hazard Index). FHI menentukan status dan interval tidur node.
- LoRa 923 MHz ke gateway, relay maksimal 2 hop, gateway ke broker MQTT (TLS), dashboard peta dan notifikasi (misalnya bot Telegram).
- Tenaga surya: panel 6 V, charger CN3791, 2x baterai 18650.
- Biaya komponen per node sekitar Rp830.000 sampai Rp1.435.000 (di bawah Rp1,5 juta). Gateway tambahan sekitar Rp300.000 sampai Rp450.000.

## Novelty (pembeda dari karya terdahulu)

| Karya | Yang sudah dilakukan | Yang belum dicakup |
|---|---|---|
| Dryad Silvanet (2021) | Sensor gas tenaga surya, AI di perangkat, mesh LoRaWAN | Sensing di udara, tanpa suhu dan kadar air tanah gambut |
| Kadir dkk. (2019), Riau | LoRaWAN, suhu, kelembapan, gas udara | Hanya udara |
| Lianda dkk. (2024), Bengkalis | Node LoRa surya, suhu dan asap ke BPBD | Bereaksi setelah ada asap |
| TWDS, Fonseka (2025) | TinyML di node, suhu, kelembapan, partikel, TVOC, CO2 | Hutan umum, bukan bara bawah tanah gambut |

Pembeda SILVAPYRO: (1) sensing dari dalam tanah plus kadar air gambut, (2) Random Forest 4 kelas yang membedakan bara dari asap lain, dibandingkan langsung dengan threshold biasa, (3) PDI dan FHI yang mengatur status sekaligus duty cycle.

## Yang nyata vs yang masih rencana (WAJIB dihormati di simulator)

- Belum ada purwarupa fisik yang selesai dan belum ada data kotak uji. Model di simulator dilatih dari **data sintetis** yang dibangkitkan oleh skrip simulator sendiri.
- Bobot FHI (0,5 / 0,25 / 0,25), α = 0,6, dan nilai ambang krit adalah **nilai awal** yang nanti dikalibrasi dari data kotak uji.
- Uji lapangan adalah tahap lanjutan.
- Node memantau titik-titik rawan, bukan seluruh luas lahan. Bara yang jauh dari titik pemasangan masih mungkin terlewat.

Simulator harus mengomunikasikan semua ini dengan jujur (lihat label wajib di `06-desain-ui.md`).
